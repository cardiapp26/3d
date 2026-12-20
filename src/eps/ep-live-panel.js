/*
 * Live EP recording system: a continuously sweeping multichannel monitor
 * driven by the conduction model (ep-live-model.js), with a programmable
 * stimulator (any CS bipole, HRA or RV; S1 × N, S2-S4, burst, ramp, pace and pause,
 * continuous pacing, decremental extrastimulus runs read drive by drive with
 * ep-live-stim.js), a live heart rate, DC cardioversion,
 * freeze and review of the last 30 s (slider or page by page), sweep speed,
 * per-channel gain, pacing artifacts that saturate the paced bipole, interval
 * readout and calipers with a time and peak-to-peak reading, isoproterenol and
 * atropine with a coach commenting on each run (ep-live-coach.js), an adenosine bolus read
 * when its AV nodal block wears off (readBolus: last event, retrograde route, pre-excitation), RF or cryo ablation at a chosen catheter-tip target (ep-live-ablation-ui.js), and a
 * hidden-case diagnosis quiz with expert hints. The strip is drawn by
 * drawEgm on the visible window.
 */
import { drawEgm, timeAtX, channelAtY } from './ep-egm.js';
import { withStimArtifacts } from './ep-waveform.js';
import { EP_CHANNELS } from './ep-cases.js';
import { LIVE_CASES, LIVE_CHANNELS, LIVE_SITES, DRUGS, RF_LESION_MS, createLiveHeart, planTrain, liveIntervals, readBolus } from './ep-live-model.js';
import { LIVE_AUTO_INTERVALS, liveCalipers } from './ep-live-intervals.js';
import { notesAfterRun, noteForDrug, addNotes } from './ep-live-coach.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from './ep-live-text.js';
import {
  tclBefore, atrialCycle, hisPvcTime, analyzeHisPvc, overdriveStart, planOverdrive, atriumEntrained, analyzeOverdrive,
  interpretOverdrive, interpretSite, analyzeVaLinking, gradeRefractory
} from './ep-live-maneuvers.js';
import { planProgrammed, placeDrive, planStart, sensedStart, continuousStep, analyzeDrive, driveEnds, markJumps, summarizeProgrammed, analyzeVtPacing, STIM_DEFAULTS, STIM_RANGE } from './ep-live-stim.js';
import { createProtocolBox } from './ep-live-protocols.js';
import { createOutputBox } from './ep-live-output-ui.js';
import { createGuideBox } from './ep-live-protocol-guide.js';
import { CALIPER_SNAP_MS, SATURATION_MV, noCaliper, snapTime, placeCaliper, peakToPeak } from './ep-user-caliper.js';
import { readFlag, writeFlag } from './view-prefs.js';
import { buildLadder, drawLadder, LADDER_STYLE } from './ep-ladder.js';
import { stripLinks, shiftLinks } from './ep-strip-links.js';
import { createFlutterView } from './ep-flutter-view.js';
import { createNodalSchematic, nodalPresetFor } from './ep-nodal-schematic.js';
import { entrainmentAt } from './ep-flutter-circuit.js';
import { createVt12Box } from './ep-live-vt12.js';
import { createAblationBox } from './ep-live-ablation-ui.js';
import { createPrepCards } from './ep-live-prep-ui.js';
import { createLiveCaseList } from './ep-live-case-list.js';

const PX_PER_MM = 3.78;            // CSS pixels per millimetre (96 dpi)
const STOP_CHECK_MS = 3000, INDUCED_RR_MS = 520;   // a rate above about 115/min 3 s after pacing stopped
const SPEEDS = [25, 50, 100], RATES = [0.25, 0.5, 1, 2, 4];   // sweep (mm/s) and playback speed
const REVIEW_MS = 30000;           // frozen history that can be scrolled back (30 s)
const KEEP_MS = 45000;             // event memory kept by the model
const CONT_AHEAD_MS = 2000;        // continuous pacing: stimuli scheduled this far ahead
const GAINS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];   // display gain steps per channel
const AUTO_LABEL = Object.freeze({ hv: 'HV', ah: 'AH', va: 'VA', rr: 'RR', pp: 'PP' });
const readAutoIntervals = () => Object.fromEntries(LIVE_AUTO_INTERVALS.map((k) => [k, readFlag(`auto-${k}`, globalThis.localStorage, k === 'hv')]));
const CHANNEL_LABEL = Object.fromEntries(EP_CHANNELS.map((ch) => [ch.id, ch.label]));
const DRUG_IDS = Object.keys(DRUGS), noDrugs = () => Object.fromEntries(DRUG_IDS.map((d) => [d, false]));
const BOLUS_READ_MS = 1500;   // the bolus is read this long after its effect is over
const BOLUS_NOTE = { terminated: 'bolusEnded', continues: 'bolusGoesOn', sinus: 'bolusSinus', retro: 'bolusRetro', preexcitation: 'bolusPre', 'av-block': 'bolusAvBlock' };
// Animation frame helpers that also load outside a browser (unit tests).
const nextFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : 0);
const cancelFrame = (id) => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); };

export function createLivePanel(doc, { getLang = () => 'tr', onOpenEam3d } = {}) {
  const el = (tag, cls, attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const L = () => (getLang() === 'en' ? 'en' : 'tr');
  const T = () => LIVE_TEXT[L()];
  const caseText = (id) => LIVE_CASE_TEXT[id][L()];
  const state = { caseId: 'avnrt-typical', active: false, running: true, speed: 25, rate: 1, back: 0, frozenAt: null, pauseAt: null, caliperOn: false, caliper: noCaliper(), status: '', waves: readFlag('waves'), ladder: readFlag('ladder'), links: readFlag('links'), circuit: false, autoIntervals: readAutoIntervals(),
    hidden: false, quizOpen: false, answer: null, showHints: false,
    maneuver: null, maneuverText: '',
    prog: null, progRows: [], progSummary: null, cont: null, gains: {}, gainCh: 'all', caliperCh: null, drugs: noDrugs(), coach: [], bolus: null };
  let heart = createLiveHeart(state.caseId);
  let simNow = 0, lastWall = null, raf = 0, lastTrim = 0, drawn = null;

  const root = el('section', 'ep-live', { 'data-ep-live': '' });
  const caseRow = el('label', 'ep-case'); const caseName = el('span'); const caseSelect = el('select', '', { 'data-ep-live-case': '' });
  caseRow.append(caseName, caseSelect);
  // Hidden case, diagnosis quiz and hints.
  const caseBar = el('div', 'ep-pace-actions ep-live-casebar');
  const surpriseBtn = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-surprise': '' });
  const diagnoseBtn = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-diagnose': '' });
  const hintsBtn = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-hints': '' });
  const open3dBtn = el('button', 'ep-pace-retry eam3d-bridge-btn', { type: 'button', 'data-open-eam3d': 'live' });
  open3dBtn.addEventListener('click', () => {
    const mapCase = {
      'avnrt-typical': 'avnrt',
      'avnrt-atypical': 'avnrt',
      'ort-ll': 'avrt-left',
      'pjrt': 'avrt-left',
      'wpw': 'avrt-left',
      'focal-at': 'atrial-scar-flutter',
      'flutter-cti': 'flutter-typical',
      'scar-vt': 'vt-ischemic'
    }[state.caseId] || 'avnrt';
    if (typeof onOpenEam3d === 'function') onOpenEam3d({ scenario: mapCase, mapMode: 'live', rail: 'case' });
  });
  caseBar.append(surpriseBtn, diagnoseBtn, hintsBtn, open3dBtn);
  const quiz = el('section', 'ep-pace ep-live-quiz', { 'data-ep-live-quiz': '' });
  const quizQ = el('p', 'ep-pace-title');
  const quizChoices = el('div', 'ep-pace-answers', { role: 'group' });
  const quizResult = el('p', 'ep-pace-result', { 'aria-live': 'polite' });
  quiz.append(quizQ, quizChoices, quizResult);
  const hintsBox = el('ul', 'ep-live-hints', { 'data-ep-live-hint-list': '' });
  // Reading cards for before a run: preparation, sedation, PVS (ep-live-prep-ui.js, Handbook 1.2B, 2.1C, ch. 7); they close the console.
  const prep = createPrepCards(doc, { el, text: () => T().prep });
  const canvas = el('canvas', 'ep-live-canvas', { role: 'img' });
  const bar = el('div', 'ep-view');
  const runBtn = el('button', 'ep-size', { type: 'button', 'data-ep-live-run': '' });
  const speedSel = el('select', '', { 'data-ep-live-speed': '' });
  const review = el('input', '', { type: 'range', min: '0', max: String(REVIEW_MS), step: '50', 'data-ep-live-review': '' });
  const calBtn = el('button', 'ep-size', { type: 'button', 'data-ep-live-caliper': '' });
  const rateSel = el('select', '', { 'data-ep-live-rate': '' });
  const wavesBtn = el('button', 'ep-size', { type: 'button', 'data-ep-live-waves': '' });
  const ladderBtn = el('button', 'ep-size', { type: 'button', 'data-ep-live-ladder': '' });
  const linksBtn = el('button', 'ep-size', { type: 'button', 'data-ep-live-links': '' });
  const circuitBtn = el('button', 'ep-size', { type: 'button', 'data-ep-live-circuit': '' });
  const pageBtns = ['first', 'prev', 'next', 'last'].map((dir) => el('button', '', { type: 'button', 'data-ep-live-page': dir }));
  const pageAt = el('span', 'ep-live-page-at', { 'data-ep-live-page-at': '' });
  bar.append(runBtn, speedSel, rateSel, pageBtns[0], pageBtns[1], review, pageBtns[2], pageBtns[3], pageAt, calBtn, wavesBtn, ladderBtn, linksBtn, circuitBtn);
  // Display gain of one channel (or all), as the amplitude keys of a recording system.
  const tools = el('div', 'ep-view ep-live-tools');
  const gainLabel = el('span');
  const gainSel = el('select', '', { 'data-ep-live-gain-ch': '' });
  const gainDown = el('button', '', { type: 'button', 'data-ep-live-gain': 'down' });
  const gainVal = el('output', 'ep-live-gain-val', { 'data-ep-live-gain-val': '' });
  const gainUp = el('button', '', { type: 'button', 'data-ep-live-gain': 'up' });
  const autoSep = el('span', 'ep-live-sep', { 'aria-hidden': 'true' });
  const autoLabel = el('span');
  const autoGroup = el('span', 'ep-live-auto-group', { role: 'group', 'data-ep-live-auto-group': '' });
  const autoBtns = Object.fromEntries(LIVE_AUTO_INTERVALS.map((k) => {
    const b = el('button', '', { type: 'button', 'data-ep-live-auto': k });
    b.textContent = AUTO_LABEL[k];
    autoGroup.append(b);
    return [k, b];
  }));
  tools.append(gainLabel, gainSel, gainDown, gainVal, gainUp, autoSep, autoLabel, autoGroup);
  // Ladder diagram under the strip, on the same time axis.
  const ladderCanvas = el('canvas', 'ep-live-ladder', { role: 'img', 'data-ep-live-ladder-canvas': '' });
  const readout = el('p', 'ep-live-readout', { 'data-ep-live-intervals': '' });
  const info = el('p', 'ep-live-info', { 'aria-live': 'polite' });

  const stimBox = el('section', 'ep-pace ep-live-stim');
  const stimTitle = el('h4', 'ep-pace-title');
  const fieldLabels = [];
  const field = (key, input) => { const l = el('label', 'ep-pace-field'); const s = el('span'); fieldLabels.push([s, key]); l.append(s, input); return l; };
  const num = (key, value, min, max) => el('input', '', { type: 'number', min: String(min), max: String(max), step: '10', value: String(value), 'data-ep-live-stim': key });
  const siteSel = el('select', '', { 'data-ep-live-stim': 'site' });
  const inputs = {
    s1: num('s1', 600, 200, 1500), n: num('n', 8, 0, 20), s2: num('s2', 370, 0, 1000), s3: num('s3', 0, 0, 1000), s4: num('s4', 0, 0, 1000),
    step: num('step', STIM_DEFAULTS.step, 1, 50), limit: num('limit', STIM_DEFAULTS.limit, STIM_RANGE.limit[0], 600), rest: num('rest', STIM_DEFAULTS.rest, 1, 10)
  };
  inputs.n.step = '1'; inputs.step.step = '1'; inputs.rest.step = '0.5';
  const grid = el('div', 'ep-live-grid');
  grid.append(field('site', siteSel), field('s1', inputs.s1), field('n', inputs.n), field('S2', inputs.s2), field('S3', inputs.s3), field('S4', inputs.s4),
    field('step', inputs.step), field('limit', inputs.limit), field('rest', inputs.rest));
  const actions = el('div', 'ep-pace-actions');
  const button = (key, cls) => { const b = el('button', cls, { type: 'button', 'data-ep-live-action': key }); actions.append(b); return b; };
  const paceBtn = button('pace', 'ep-pace-deliver'), burstBtn = button('burst', 'ep-pace-retry'), rampBtn = button('ramp', 'ep-pace-retry'), pausePaceBtn = button('pace-pause', 'ep-pace-retry'),
    progBtn = button('prog', 'ep-pace-retry'), contBtn = button('continuous', 'ep-pace-retry'), stopBtn = button('stop', 'ep-pace-retry'), shockBtn = button('shock', 'ep-pace-retry ep-live-shock');
  const hint = el('p', 'ep-pace-note');
  const progList = el('ol', 'ep-live-protocol-rows', { 'data-ep-live-prog-rows': '' });
  const progSum = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-prog-summary': '' });
  // Output, threshold test, pacing mode, step direction and long-short preset (ep-live-output-ui.js, Handbook 1.4A, 2.7C).
  const output = createOutputBox(doc, { el, option: (v, txt) => option(v, txt), text: () => T().out, sites: () => T().sites, heart: () => heart, now: () => simNow, site: () => siteSel.value,
    s1: () => Number(inputs.s1.value), wake: () => { if (!state.running) freeze(false); }, stopAll: () => stopAllPacing(), setExtras: ({ s2, s3 }) => { inputs.s2.value = String(s2); inputs.s3.value = String(s3); } });
  // The pacing buttons sit right under the settings they use; output and sensing (threshold, mode) follow them.
  stimBox.append(stimTitle, grid, actions, hint, progList, progSum, output.element);
  // Drugs and the coach's notes on each run.
  const drugBox = el('section', 'ep-pace ep-live-drugs');
  const drugTitle = el('h4', 'ep-pace-title');
  const drugActions = el('div', 'ep-pace-actions');
  const drugBtns = DRUG_IDS.map((id) => { const b = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-drug': id }); drugActions.append(b); return b; });
  const bolusBtn = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-bolus': 'adenosine' });
  drugActions.append(bolusBtn);
  const coachList = el('ul', 'ep-live-hints ep-live-coach', { 'data-ep-live-coach': '', 'aria-live': 'polite' });
  const coachEmpty = el('p', 'ep-pace-note');
  drugBox.append(drugTitle, drugActions, coachList, coachEmpty);
  // Ablation console: target, RF or cryo, the 30-minute observation (ep-live-ablation-ui.js, Handbook 8.1B, 8.5D, 8.8A).
  const ablation = createAblationBox(doc, { el, option: (v, txt) => option(v, txt), text: T, lang: L, heart: () => heart, now: () => simNow, wake: () => { if (!state.running) freeze(false); } });
  // Maneuvers during tachycardia.
  const manBox = el('section', 'ep-pace ep-live-maneuvers');
  const manTitle = el('h4', 'ep-pace-title');
  const manActions = el('div', 'ep-pace-actions');
  const manButtons = ['his-pvc', 'v-od', 'a-od'].map((id) => { const b = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-maneuver': id }); manActions.append(b); return b; });
  const manResult = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-maneuver-result': '' });
  manBox.append(manTitle, manActions, manResult);
  // Automated protocols (ep-live-protocols.js).
  const protocols = createProtocolBox(doc, { el, option: (v, txt) => option(v, txt), text: T, heart: () => heart, now: () => simNow, site: () => siteSel.value,
    drugs: () => state.drugs, wake: () => { if (!state.running) freeze(false); } });
  // Guided minimum diagnostic study (ep-live-protocol-guide.js, Handbook pp. 51-52): order choice, six steps, results sheet.
  const guide = createGuideBox(doc, { el, text: T, heart: () => heart, now: () => simNow, caseId: () => state.caseId, wake: () => { if (!state.running) freeze(false); } });
  // Induced VT: 12-lead snapshot, V1 terminal name and comparison with the clinical VT (ep-live-vt12.js, Handbook 7.3).
  const vt12 = createVt12Box(doc, { lang: L, text: () => T().vt12, read: () => ({ vtActive: heart.status().vtActive, rr: liveIntervals(heart.events(simNow - 2500, simNow)).rr }) });
  // Workstation layout: the case list on the left (wide screens), the monitor in the middle; the console beside it
  // starts with the case and the stimulator (settings and pacing buttons together), then maneuvers, drugs,
  // protocols and RF; the reading cards (preparation, sedation, PVS) close it.
  const monitor = el('div', 'ep-live-monitor');
  // LAO view of the right atrium: the flutter circuit with lead II in the same colours.
  const circuitView = createFlutterView(doc, { text: () => ({ ...T().circuit, sites: T().sites }) });
  const nodalSchematic = createNodalSchematic(doc);
  monitor.append(bar, tools, canvas, ladderCanvas, readout, info);
  const deck = el('aside', 'ep-live-console');
  deck.append(caseRow, caseBar, circuitView.element, nodalSchematic.element, quiz, hintsBox, stimBox, manBox, drugBox, protocols.element, guide.element, ablation.element, vt12.element, prep.element);
  // Cases in a grouped list on the left, as in the Diagnosis, Maneuvers and Treatment tabs (ep-live-case-list.js).
  const caseList = createLiveCaseList(doc, { ids: Object.keys(LIVE_CASES), onCase: (id) => setCase(id) });
  root.append(caseList.element, monitor, deck);

  const spanMs = () => {
    const plot = Math.max(200, (canvas.clientWidth || 800) - 64);
    return (plot / (state.speed * PX_PER_MM)) * 1000;
  };
  const viewEnd = () => (state.running ? simNow : state.frozenAt - state.back);

  function setCase(id, { hidden = false } = {}) {
    state.caseId = LIVE_CASES[id] ? id : 'normal';
    heart = createLiveHeart(state.caseId);
    simNow = 0; lastTrim = 0; state.back = 0; state.caliper = noCaliper(); state.caliperCh = null; state.status = '';
    Object.assign(state, { hidden, quizOpen: false, answer: null, showHints: false, maneuver: null, maneuverText: '', prog: null, progRows: [], progSummary: null, cont: null, drugs: noDrugs(), coach: [], bolus: null, vtPace: null }); vt12.reset(); protocols.reset(); guide.reset(); output.reset(); ablation.reset();
    advance(2500);   // open on a few sinus beats
    if (!state.running) state.frozenAt = simNow;
    render();
  }

  /** Advance the simulation by ms (also the test hook; the animation loop calls it per frame). */
  function advance(ms) {
    simNow += ms;
    heart.advanceTo(simNow);
    if (state.pauseAt != null && simNow >= state.pauseAt) { state.pauseAt = null; freeze(true); }
    if (simNow - lastTrim > 5000) { heart.trim(simNow - KEEP_MS); lastTrim = simNow; }
    tickManeuver();
    protocols.tick();
    guide.tick(); output.tick();
    tickProgrammed();
    topUpContinuous();
    tickBolus();
    ablation.tick();   // a completed lesion ends the application and reports its effect
  }

  // ---- Adenosine bolus: given now, read by the coach once its AV nodal block has worn off ----
  function giveBolus() { state.bolus = heart.giveBolus('adenosine', simNow); state.coach = addNotes(state.coach, [{ key: 'bolusGiven', drug: 'adenosine' }]); renderDrugs(); }
  function tickBolus() {
    const b = state.bolus;
    if (!b || simNow < b.end + BOLUS_READ_MS) return;
    const r = readBolus(heart.events(b.start - 3000, simNow), b);
    state.bolus = null;
    state.coach = addNotes(state.coach, [{ ...r, key: BOLUS_NOTE[r.kind], drug: 'adenosine' }]);
    renderDrugs();
  }

  // ---- Maneuvers ----
  const recent = () => heart.events(simNow - 12000, simNow);
  function startManeuver(kind) {
    const t = T(), ev = recent();
    const tcl = tclBefore(ev, simNow);
    if (kind !== 'a-od' && (tcl == null || tcl > 600)) { state.maneuverText = t.needTachy; renderManeuver(); return; }
    if (!state.running) freeze(false);
    if (kind === 'his-pvc') {
      const at = hisPvcTime(ev, simNow);
      if (at == null) { state.maneuverText = t.needTachy; renderManeuver(); return; }
      heart.stimulate([{ t: at, site: 'rv' }]);
      state.maneuver = { kind, stim: at, tcl, from: simNow - 6000, readyAt: at + 3 * tcl + 300 };
    } else if (kind === 'v-od') {
      const stims = planOverdrive({ site: 'rv', start: overdriveStart(ev, simNow, 'rv', tcl, 30), tcl, offset: 30, n: 30 });
      heart.stimulate(stims);
      state.maneuver = { kind, stims, tcl, cl: stims[1].t - stims[0].t, from: simNow - 6000, cut: null, readyAt: Infinity };
    } else {
      const site = siteSel.value === 'rv' ? 'hra' : siteSel.value;
      const acl = atrialCycle(ev, site, simNow);
      if (acl == null || acl > 600) { state.maneuverText = t.needTachy; renderManeuver(); return; }
      const stims = planOverdrive({ site, start: overdriveStart(ev, simNow, site, acl, 20), tcl: acl, offset: 20, n: 12 });
      heart.stimulate(stims);
      state.maneuver = { kind, stims, tcl: acl, from: simNow - 6000, readyAt: stims[stims.length - 1].t + 5 * acl + 600 };
    }
    state.maneuverText = t.maneuverRunning;
    renderManeuver();
  }

  function tickManeuver() {
    const m = state.maneuver;
    if (!m) return;
    if (m.kind === 'v-od' && m.cut == null) {
      // Pace until the atrium follows the pacing cycle, then two more beats.
      if (atriumEntrained(heart.events(m.from, simNow), m.stims, simNow)) m.cut = simNow + 2 * m.cl - 10;
      else if (simNow > m.stims[m.stims.length - 1].t) m.cut = Infinity;
      if (m.cut != null) { heart.stopPacing(m.cut); m.readyAt = Math.min(m.cut, m.stims[m.stims.length - 1].t) + 4 * m.tcl + 600; }
    }
    if (simNow < m.readyAt) return;
    const t = T(), ev = heart.events(m.from, simNow);
    if (m.kind === 'his-pvc') {
      const r = analyzeHisPvc(ev, m.stim);
      state.maneuverText = r ? t.pvc[r.result](r.delta, r) : t.verdict.notCaptured;
    } else {
      const delivered = m.stims.filter((x) => x.t <= (m.cut ?? Infinity));
      const r = analyzeOverdrive(ev, delivered);
      // Atria dissociated from the tachycardia (Handbook 7.3A): the VA after pacing is the tachycardia's own, not a linking test.
      const va = m.kind === 'a-od' && r && r.captured && !r.terminated && !r.atriaDissociated && !heart.status().flutterActive ? analyzeVaLinking(ev, delivered) : null;
      let verdict;
      if (!r || !r.captured) verdict = t.verdict.notCaptured;
      else if (r.sinus) verdict = t.verdict.sinusSuppressed;   // Handbook 3.1A: suppressed, not terminated
      else if (r.terminated) verdict = t.verdict.terminated;
      else if (m.kind === 'v-od' && (r.entrained || r.dissociated)) verdict = t.verdict[interpretOverdrive(r) || 'indeterminate'];
      else if (m.kind === 'v-od') verdict = `${t.verdict.notEntrained} ${t.verdict[interpretSite(r)] || ''}`;
      else if (r.atriaDissociated) verdict = t.verdict.atriaDissociated;
      else {
        const siteVerdict = t.verdict[interpretSite(r)] || '';
        const vaVerdict = va?.verdict === 'linked' ? t.verdict.vaLinked : va?.verdict === 'unlinked' ? t.verdict.vaUnlinked : '';
        verdict = [siteVerdict, vaVerdict].filter(Boolean).join(' ');
      }
      const line = r ? `${t.overdrive(r)}${va && va.deltaVa != null ? ` · ${t.vaLink(va)}` : ''}` : '';
      state.maneuverText = line ? `${line}. ${verdict}` : verdict;
      if (m.kind === 'a-od' && r?.captured && !r.terminated && !r.sinus) noteEntrainment();
    }
    state.maneuver = null;
    renderManeuver();
  }

  /** Atrial overdrive during flutter: the coach names the classic entrainment criteria met (Handbook 3.4). */
  function noteEntrainment() {
    const ring = entrainmentAt(heart.events(simNow - 15000, simNow), simNow, { tcl: heart.param('flutter.tcl'), ppiExtra: heart.param('flutter.ppiExtra'), dir: heart.param('flutter.dir') });
    if (!ring?.verdict) return;
    state.coach = addNotes(state.coach, [{ key: 'entrainCriteria', site: ring.site, pcl: ring.pcl, met: ring.criteria.met, concealed: ring.criteria.concealed }]);
    renderDrugs();
  }

  // ---- Programmed extrastimuli (decremental) and continuous pacing ----
  const stimSettings = () => ({
    site: siteSel.value, s1: inputs.s1.value, n: inputs.n.value, extras: ['s2', 's3', 's4'].map((k) => inputs[k].value),
    step: inputs.step.value, limit: inputs.limit.value, rest: inputs.rest.value, dir: output.values().dir
  });
  // A drive's S1 train synced to the rhythm, or for S1 count 0 its extrastimuli coupled to the next sensed beat (sensed S2).
  function nextDrive() {
    const pr = state.prog, plan = pr.plans[pr.index];
    const start = planStart(plan, heart.events(simNow - 4000, simNow), simNow, heart.param('sinusCl'));
    if (start == null) { finishProgrammed('stopped'); state.status = T().out.noSensed; render(); return; }
    const d = placeDrive(plan, start);
    pr.drive = d;
    heart.stimulate(output.apply(d.stims));
  }
  function startProgrammed() {
    const plans = planProgrammed(stimSettings());
    if (!plans.length) { state.status = T().needExtra; render(); return; }
    stopAllPacing();
    if (!state.running) freeze(false);
    state.prog = { plans, index: 0, drive: null };
    state.progRows = []; state.progSummary = null;
    nextDrive();
    if (state.prog) state.status = T().progRunning;
    render();
  }
  function finishProgrammed(reason = null) {
    if (!state.prog) return;
    state.progSummary = gradeRefractory(summarizeProgrammed(state.progRows, { reason }), { drive: state.prog.plans[0]?.sensed ? null : state.prog.plans[0]?.s1 ?? null, drugs: state.drugs });
    // A step-up run reads the tissue ERP only (no coach notes); a sensed S2 has no S1 drive.
    const first = state.prog.plans[0];
    if (reason !== 'stopped' && !first?.up) {
      const ctx = { drugs: state.drugs, s1: first && !first.sensed ? first.s1 : null, sinusCl: heart.param('sinusCl'), lesions: heart.lesions() };
      state.coach = addNotes(state.coach, notesAfterRun(markJumps(state.progRows), state.progSummary, ctx));
    }
    state.prog = null;
    renderProgrammed();
    renderDrugs();
  }
  function tickProgrammed() {
    const pr = state.prog;
    if (!pr || !pr.drive || simNow < pr.drive.end) return;
    const row = analyzeDrive(heart.events((pr.drive.sensed ? pr.drive.start - 300 : pr.drive.stims[0].t) - 100, pr.drive.end), pr.drive);   // a sensed S2 reads its sensed beat too
    state.progRows.push(row);
    pr.index++;
    if (driveEnds(row) || pr.index >= pr.plans.length) finishProgrammed();
    else { nextDrive(); renderProgrammed(); }
  }
  function startContinuous() {
    const cl = Math.max(200, Math.min(1500, Number(inputs.s1.value) || 600));
    stopAllPacing();
    if (!state.running) freeze(false);
    state.cont = { site: siteSel.value, cl, next: simNow + 300, mode: output.values().mode, sensed: -Infinity };
    topUpContinuous();
    state.status = T().contOn(T().sites[state.cont.site], cl) + T().out.contMode[state.cont.mode];
    render();
  }
  // Fixed or inhibited (ep-live-stim.js continuousStep): an inhibited pacer restarts its timing from a sensed beat.
  function topUpContinuous() {
    if (!state.cont) return;
    const step = continuousStep(state.cont, heart.events(simNow - state.cont.cl - 1000, simNow), simNow, { ahead: CONT_AHEAD_MS });
    if (step.cancelAfter != null) heart.stopPacing(step.cancelAfter);
    state.cont = step.cont;
    if (step.stims.length) heart.stimulate(output.apply(step.stims));
  }
  // A new S1 during continuous pacing applies from the next stimulus.
  function retuneContinuous() {
    const c = state.cont, cl = Number(inputs.s1.value);
    if (!c || !(cl >= 200 && cl <= 1500)) return;
    heart.stopPacing(simNow);
    const delivered = c.next - c.cl * Math.ceil((c.next - simNow) / c.cl);   // the last stimulus already given
    state.cont = { ...c, cl, next: Math.max(delivered + cl, simNow + 1) };
    topUpContinuous();
    state.status = T().contOn(T().sites[c.site], cl) + T().out.contMode[c.mode];
    render();
  }
  function stopAllPacing() {
    heart.stopPacing(); output.cancel();
    state.cont = null; state.vtPace = null;
    if (state.prog) finishProgrammed('stopped');
  }

  // ---- Review page by page, arrow keys, drag/wheel and display gain ----
  const maxBack = () => {
    const refEnd = state.running ? simNow : state.frozenAt;
    return Math.max(0, Math.min(REVIEW_MS, Math.round(refEnd - spanMs())));
  };
  function syncReviewBar() {
    const t = T();
    const oldest = maxBack();
    if (!state.running && state.back > oldest) state.back = oldest;
    review.disabled = state.running;
    review.max = String(oldest);
    review.value = String(Math.max(0, oldest - state.back));
    pageBtns[0].disabled = pageBtns[1].disabled = !state.running && (oldest === 0 || state.back >= oldest);
    pageBtns[2].disabled = pageBtns[3].disabled = state.running || state.back === 0;
    pageAt.textContent = state.running ? '' : t.pageAt(state.back / 1000);
    canvas.classList?.toggle('is-pannable', !state.running && !state.caliperOn);
  }
  function setBack(ms, { autoFreeze = false } = {}) {
    if (state.running) {
      if (!autoFreeze) return;
      freeze(true);
    }
    const oldest = maxBack();
    state.back = Math.round(Math.max(0, Math.min(oldest, ms)));
    state.caliper = noCaliper();
    syncReviewBar();
    draw();
  }
  function page(dir) {
    if (state.running) freeze(true);
    const span = spanMs(), oldest = maxBack();
    const to = dir === 'first' ? oldest : dir === 'last' ? 0 : state.back + (dir === 'prev' ? span : -span);
    setBack(to);
  }
  const gainOf = (ch) => state.gains[ch] ?? 1;
  function stepGain(dir) {
    const chs = state.gainCh === 'all' ? LIVE_CHANNELS : [state.gainCh];
    const at = (g) => GAINS.reduce((best, v, i) => (Math.abs(v - g) < Math.abs(GAINS[best] - g) ? i : best), 0);
    const next = {};
    for (const ch of chs) next[ch] = GAINS[Math.max(0, Math.min(GAINS.length - 1, at(gainOf(ch)) + dir))];
    state.gains = { ...state.gains, ...next };
    render();
  }
  /** Peak-to-peak amplitude between the calipers on the measured channel (model mV), or null. */
  function caliperAmp() {
    const { a, b } = state.caliper, ch = state.caliperCh;
    if (a == null || b == null || a === b || !ch) return null;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    return peakToPeak({ events: withStimArtifacts(heart.events(lo - 1500, hi + 500), LIVE_CHANNELS), t0: 0 }, ch, lo, hi);
  }

  function freeze(flag) {
    state.running = !flag;
    state.frozenAt = flag ? simNow : null;
    state.back = 0;
    if (!flag) state.caliper = noCaliper();
    lastWall = null;
    render();
    if (state.running && state.active) loop();
  }

  function deliver(kind) {
    const s1 = Number(inputs.s1.value), n = Number(inputs.n.value), ramp = kind === 'ramp' ? Number(inputs.step.value) : 0;
    const extras = kind === 'burst' || ramp ? [] : ['s2', 's3', 's4'].map((k) => Number(inputs[k].value) || 0);
    const used = extras.filter((x) => x > 0), usedText = used.map((x, i) => `S${i + 2} ${x}`).join(', ');
    // S1 count 0 with extrastimuli: they follow the next sensed beat (sensed S2, Handbook 1.4A).
    const sensedAt = n === 0 && used.length ? sensedStart(heart.events(simNow - 4000, simNow), simNow, siteSel.value, heart.param('sinusCl'), used[0]) : null;
    if (n === 0 && used.length && sensedAt == null) { state.status = T().out.noSensed; render(); return; }
    const train = output.apply(sensedAt != null ? planTrain({ site: siteSel.value, start: sensedAt + used[0], s1, n: 1, extras: used.slice(1) }) : planTrain({ site: siteSel.value, start: simNow + 300, s1, n, extras, ramp }));
    if (!train.length) return;
    stopAllPacing();
    if (!state.running) freeze(false);
    heart.stimulate(train);
    state.status = T().delivered(sensedAt != null ? T().out.sensedLabel(T().sites[siteSel.value], usedText) : `${T().sites[siteSel.value]} S1 ${s1} × ${n}${ramp ? T().rampTag(ramp) : ''}${used.length ? ` + ${usedText}` : ''}`) + (train.every((x) => x.sub) ? T().out.subDelivered : '');
    state.vtPace = heart.status().vtActive && siteSel.value === 'rv' ? train : null; state.stopCheckAt = state.vtPace ? train[train.length - 1].t + 2500 : null;   // Handbook 7.3D: read a train given during VT
    state.pauseAt = kind === 'pace-pause' ? train[train.length - 1].t + 1600 : null;
    render();
  }

  paceBtn.addEventListener('click', () => deliver('pace')); pausePaceBtn.addEventListener('click', () => deliver('pace-pause'));
  burstBtn.addEventListener('click', () => deliver('burst')); rampBtn.addEventListener('click', () => deliver('ramp'));
  progBtn.addEventListener('click', () => {
    if (!state.prog) { startProgrammed(); return; }
    heart.stopPacing();
    finishProgrammed('stopped');
  });
  contBtn.addEventListener('click', () => { if (state.cont) { stopAllPacing(); state.status = T().stopped; state.stopCheckAt = simNow + STOP_CHECK_MS; render(); } else startContinuous(); });
  inputs.s1.addEventListener('change', retuneContinuous);
  stopBtn.addEventListener('click', () => { stopAllPacing(); state.pauseAt = null; state.status = T().stopped; state.stopCheckAt = simNow + STOP_CHECK_MS; render(); });
  shockBtn.addEventListener('click', () => { if (!state.running) freeze(false); state.cont = null; if (state.prog) finishProgrammed('stopped'); heart.cardiovert(simNow + 50); state.stopCheckAt = null; state.vtPace = null; state.status = T().shocked; render(); });
  runBtn.addEventListener('click', () => freeze(state.running));
  pageBtns.forEach((b) => b.addEventListener('click', () => page(b.getAttribute('data-ep-live-page'))));
  gainSel.addEventListener('change', () => { state.gainCh = gainSel.value; render(); });
  gainDown.addEventListener('click', () => stepGain(-1));
  gainUp.addEventListener('click', () => stepGain(1));
  for (const k of LIVE_AUTO_INTERVALS) {
    autoBtns[k].addEventListener('click', () => {
      state.autoIntervals = { ...state.autoIntervals, [k]: !state.autoIntervals[k] };
      writeFlag(`auto-${k}`, state.autoIntervals[k]);
      render();
    });
  }
  speedSel.addEventListener('change', () => { state.speed = Number(speedSel.value) || 25; render(); });
  review.addEventListener('input', () => {
    const oldest = maxBack();
    setBack(oldest - Number(review.value));
  });
  const EDIT_FIELD = 'textarea, select, input:not([type=range]), [contenteditable=""], [contenteditable="true"]';
  doc.addEventListener?.('keydown', (event) => {
    if (!state.active || state.running || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target?.closest?.(EDIT_FIELD)) return;
    const step = event.shiftKey ? spanMs() : Math.max(200, spanMs() * 0.25);
    if (event.key === 'ArrowLeft') { event.preventDefault(); setBack(state.back + step); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); setBack(state.back - step); }
    else if (event.key === 'Home') { event.preventDefault(); setBack(maxBack()); }
    else if (event.key === 'End') { event.preventDefault(); setBack(0); }
  });
  canvas.addEventListener?.('wheel', (event) => {
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (state.running && !horizontal) return;
    const delta = horizontal ? event.deltaX : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    const pxPerMs = drawn?.plotW ? drawn.plotW / Math.max(1, drawn.to - drawn.from) : 0.25;
    setBack(state.back - delta / Math.max(0.05, pxPerMs), { autoFreeze: true });
  }, { passive: false });
  let panStart = null, panned = false;
  canvas.addEventListener?.('pointerdown', (event) => {
    if (state.running || state.caliperOn || !drawn || event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    if (event.clientX - rect.left < drawn.plotLeft) return;
    panStart = { x: event.clientX, back: state.back, msPerPx: (drawn.to - drawn.from) / Math.max(1, drawn.plotW) };
    panned = false;
    canvas.setPointerCapture?.(event.pointerId);
    canvas.classList?.add('is-panning');
  });
  canvas.addEventListener?.('pointermove', (event) => {
    if (!panStart) return;
    const dx = event.clientX - panStart.x;
    if (Math.abs(dx) > 3) panned = true;
    if (panned) setBack(panStart.back + dx * panStart.msPerPx);
  });
  const endPan = () => {
    if (!panStart) return;
    panStart = null;
    canvas.classList?.remove('is-panning');
  };
  canvas.addEventListener?.('pointerup', endPan);
  canvas.addEventListener?.('pointercancel', endPan);
  calBtn.addEventListener('click', () => { state.caliperOn = !state.caliperOn; state.caliper = noCaliper(); render(); });
  wavesBtn.addEventListener('click', () => { state.waves = !state.waves; writeFlag('waves', state.waves); render(); });
  ladderBtn.addEventListener('click', () => { state.ladder = !state.ladder; writeFlag('ladder', state.ladder); render(); });
  linksBtn.addEventListener('click', () => { state.links = !state.links; writeFlag('links', state.links); render(); });
  circuitBtn.addEventListener('click', () => { state.circuit = !state.circuit; render(); });
  caseSelect.addEventListener('change', () => { if (LIVE_CASES[caseSelect.value]) setCase(caseSelect.value); });
  surpriseBtn.addEventListener('click', () => {
    const ids = Object.keys(LIVE_CASES).filter((id) => id !== state.caseId);
    setCase(ids[Math.floor(Math.random() * ids.length)], { hidden: true });
  });
  diagnoseBtn.addEventListener('click', () => { state.quizOpen = !state.quizOpen; renderQuiz(); });
  hintsBtn.addEventListener('click', () => { state.showHints = !state.showHints; renderQuiz(); });
  quizChoices.addEventListener('click', (event) => {
    const id = event.target.closest?.('[data-ep-live-answer]')?.getAttribute('data-ep-live-answer');
    if (!id || state.answer) return;
    state.answer = { choice: id, correct: id === state.caseId };
    state.hidden = false;
    state.showHints = true;
    render();
  });
  drugBtns.forEach((b, i) => b.addEventListener('click', () => {
    const id = DRUG_IDS[i], on = !state.drugs[id];
    heart.setDrug(id, on);
    state.drugs = { ...state.drugs, [id]: on };
    state.coach = addNotes(state.coach, [noteForDrug(id, on, heart.param('sinusCl'))]);
    renderDrugs();
  }));
  bolusBtn.addEventListener('click', giveBolus);
  manButtons.forEach((b, i) => b.addEventListener('click', () => startManeuver(['his-pvc', 'v-od', 'a-od'][i])));
  rateSel.addEventListener('change', () => { state.rate = Number(rateSel.value) || 1; });
  canvas.addEventListener('click', (event) => {
    if (panned) { panned = false; return; }
    if (!drawn) return;
    const rect = canvas.getBoundingClientRect();
    // A click on a channel name picks that channel for the gain keys.
    if (event.clientX - rect.left < drawn.plotLeft) {
      const picked = channelAtY(event.clientY - rect.top, drawn);
      if (picked) { state.gainCh = picked; render(); }
      return;
    }
    if (!state.caliperOn) return;
    const local = timeAtX(event.clientX - rect.left, drawn);
    if (local == null) return;
    const from = viewEnd() - spanMs();
    const ch = channelAtY(event.clientY - rect.top, drawn);
    const radius = Math.max(CALIPER_SNAP_MS, (6 * (drawn.to - drawn.from)) / drawn.plotW);
    const t = snapTime({ events: heart.events(from + local - radius, from + local + radius) }, from + local, ch ? [ch] : LIVE_CHANNELS, radius);
    state.caliper = placeCaliper(state.caliper, t);
    if (ch) state.caliperCh = ch;
    render();
  });

  // Pacing stops at once, but a rhythm it induced (SVT, flutter, AF, VT) goes on by itself: say so
  // when, a few seconds later, the rate is still fast, so a running tachycardia is not read as pacing.
  function checkAfterStop() {
    if (state.stopCheckAt == null || simNow < state.stopCheckAt) return;
    state.stopCheckAt = null;
    const vtRead = state.vtPace && analyzeVtPacing(heart.events(state.vtPace[0].t - 3000, simNow), state.vtPace); state.vtPace = null;
    if (vtRead) { state.status = T().vtPace(vtRead); render(); return; }
    const iv = liveIntervals(heart.events(simNow - 2500, simNow)), rr = iv.rr ?? iv.pp;
    const sinus = (heart.events(simNow - 2500, simNow).hra || []).filter((e) => e.type === 'A').at(-1)?.origin === 'sinus';   // a sinus tachycardia (Handbook 3.1A)
    if (rr != null && rr < INDUCED_RR_MS) { state.status = T()[sinus ? 'stoppedSinus' : 'stoppedRhythm'](Math.round(60000 / rr)); render(); }
  }

  // The calipers in window time, with the time and amplitude reading drawn in the shaded box.
  function caliperView(from) {
    const { a, b } = state.caliper;
    const view = { a: a == null ? null : a - from, b: b == null ? null : b - from };
    if (a == null || b == null) return view;
    const amp = caliperAmp();
    const row = LIVE_CHANNELS.indexOf(state.caliperCh);
    const mv = amp == null ? '' : amp >= SATURATION_MV ? ` · ≥ ${SATURATION_MV} mV` : ` · ${amp.toFixed(2)} mV`;
    return { ...view, row: row >= 0 ? row : null, label: `${Math.abs(b - a)} ms${mv}` };
  }

  /** The isthmus line for the ring: grows while RF runs at the CTI, complete after the lesion. */
  function lesionState() {
    const rf = heart.rf();
    if (heart.status().ctiBlock) return { progress: 1, done: true };
    if (rf?.target === 'cti') return { progress: Math.min(1, (simNow - rf.token) / RF_LESION_MS), done: false };
    return null;
  }

  function draw() {
    checkAfterStop();
    const span = spanMs(), end = viewEnd(), from = end - span;
    const raw = heart.events(from - 500, end + 80);   // earlier events: ladder lines entering from the left edge
    const shifted = Object.fromEntries(Object.entries(raw).map(([ch, list]) => [ch, list.map((e) => ({ ...e, t: e.t - from }))]));
    const events = withStimArtifacts(shifted, LIVE_CHANNELS);
    const local = state.caliperOn ? caliperView(from) : null;
    // The ladder names the mechanism of a hidden case: it waits for the answer
    // (on the channels the activations are still joined, without the conduction lines).
    const locked = state.hidden && !state.answer;
    const ladder = (state.ladder && !locked) || state.links ? buildLadder(raw, { until: end }) : null;
    let links = null;
    if (state.links) {
      links = shiftLinks(stripLinks(raw, ladder), -from);
      if (locked) links = { ...links, conduction: [] };
    }
    const autoCals = liveCalipers(events, state.autoIntervals, { from: 0, to: span });
    drawn = drawEgm(canvas, { id: 'live', channels: LIVE_CHANNELS, windowMs: span, t0: from, events, calipers: autoCals, markers: [] }, { lang: getLang(), channels: LIVE_CHANNELS, caliper: local, waves: state.waves, links, linkStyles: LADDER_STYLE, gains: state.gains, clip: true }) || drawn;
    const ladderOn = state.ladder && !locked;
    ladderCanvas.hidden = !ladderOn;
    // Built on the absolute event times (a His names its junctional A by absolute time).
    if (ladderOn && drawn) drawLadder(ladderCanvas, ladder, { ...drawn, from: drawn.from + from, to: drawn.to + from }, { lang: L() });
    // The circuit view names the mechanism too: hidden until a hidden case is answered.
    circuitView.element.hidden = !state.circuit || locked;
    if (!circuitView.element.hidden) circuitView.update({ events: heart.events(end - 10000, end + 1), t: end, running: state.running, tcl: heart.param('flutter.tcl'), ppiExtra: heart.param('flutter.ppiExtra'), dir: heart.param('flutter.dir'), ctiBlock: heart.status().ctiBlock, lesion: lesionState() });
    const iv = liveIntervals(heart.events(end - 2500, end));
    const t = T(), f = (v) => (v == null ? t.none : `${v} ms`);
    const rr = iv.rr ?? iv.pp;
    readout.textContent = `${t.hr} ${rr ? `${Math.round(60000 / rr)}/${t.perMin}` : t.none} · ${t.intervals}: PP ${f(iv.pp)} · RR ${f(iv.rr)} · AH ${f(iv.ah)} · HV ${f(iv.hv)} · VA ${f(iv.va)}`;
  }

  const option = (value, text) => { const o = doc.createElement('option'); o.value = value; o.textContent = text; return o; };

  function renderQuiz() {
    const t = T();
    surpriseBtn.textContent = t.surprise;
    diagnoseBtn.textContent = t.diagnose;
    diagnoseBtn.setAttribute('aria-pressed', String(state.quizOpen));
    hintsBtn.textContent = t.hints;
    hintsBtn.setAttribute('aria-pressed', String(state.showHints));
    quiz.hidden = !state.quizOpen;
    quizQ.textContent = t.question;
    quizChoices.replaceChildren(...Object.keys(LIVE_CASES).map((id) => {
      const b = el('button', '', { type: 'button', 'data-ep-live-answer': id });
      b.textContent = caseText(id).name;
      if (state.answer) b.setAttribute('aria-pressed', String(id === state.answer.choice));
      if (state.answer && id === state.caseId) b.className = 'is-correct';
      return b;
    }));
    quizResult.textContent = !state.answer ? '' : state.answer.correct ? t.correct : t.wrong(caseText(state.caseId).name);
    hintsBox.hidden = !state.showHints;
    hintsBox.replaceChildren(...caseText(state.caseId).hints.map((h) => { const li = el('li'); li.textContent = h; return li; }));
  }

  function renderManeuver() {
    const t = T();
    manTitle.textContent = t.maneuvers;
    manButtons[0].textContent = t.hisPvc; manButtons[1].textContent = t.vOverdrive; manButtons[2].textContent = t.aOverdrive;
    for (const b of manButtons) b.disabled = Boolean(state.maneuver);
    manResult.textContent = state.maneuverText;
  }

  function renderProgrammed() {
    const t = T();
    progBtn.textContent = state.prog ? t.progStop : t.progStart;
    progBtn.setAttribute('aria-pressed', String(Boolean(state.prog)));
    contBtn.textContent = state.cont ? t.contStop : t.contStart;
    contBtn.setAttribute('aria-pressed', String(Boolean(state.cont)));
    progList.replaceChildren(...markJumps(state.progRows).map((r) => { const li = el('li'); li.textContent = `${r.sensed ? t.out.sensedTag : ''}${t.progRow(r)}${r.sensedOk === false ? t.out.sensedMissed : ''}`; return li; }));
    progList.hidden = !state.progRows.length;
    progSum.textContent = state.progSummary ? (state.progSummary.stepUp ? t.out.stepUpSum(state.progSummary) : t.progSum(state.progSummary)) : state.prog ? t.progRunning : '';
  }

  function renderDrugs() {
    const t = T();
    drugTitle.textContent = t.drugTitle;
    drugBtns.forEach((b, i) => { b.textContent = t.drugs[DRUG_IDS[i]]; b.setAttribute('aria-pressed', String(state.drugs[DRUG_IDS[i]])); });
    Object.assign(bolusBtn, { textContent: t.bolus, title: t.bolusTitle });
    bolusBtn.setAttribute('aria-pressed', String(Boolean(state.bolus)));
    coachList.replaceChildren(...state.coach.map((n) => { const li = el('li'); li.textContent = t.coach[n.key](n); return li; }));
    coachList.hidden = !state.coach.length;
    coachEmpty.textContent = state.coach.length ? '' : t.coachEmpty;
  }

  function render() {
    const t = T(), lang = L();
    caseName.textContent = t.caseLabel;
    open3dBtn.textContent = lang === 'en' ? '3D map' : '3B harita';
    caseSelect.replaceChildren(...(state.hidden ? [option('hidden', t.hidden)] : []), ...Object.keys(LIVE_CASES).map((id) => option(id, caseText(id).name)));
    caseSelect.value = state.hidden ? 'hidden' : state.caseId;
    caseList.render({ lang, name: (id) => caseText(id).name, active: state.hidden ? null : state.caseId });
    renderQuiz(); vt12.render(); prep.render();
    ablation.render();
    renderManeuver();
    protocols.render();
    guide.render();
    renderProgrammed(); output.render();
    renderDrugs();
    rateSel.replaceChildren(...RATES.map((v) => option(String(v), v === 0.25 ? '¼×' : v === 0.5 ? '½×' : `${v}×`)));
    rateSel.value = String(state.rate);
    rateSel.setAttribute('aria-label', t.rate);
    siteSel.replaceChildren(...LIVE_SITES.map((id) => { const o = doc.createElement('option'); o.value = id; o.textContent = t.sites[id]; return o; }));
    siteSel.value = siteSel.dataset.value || 'hra';
    speedSel.replaceChildren(...SPEEDS.map((v) => { const o = doc.createElement('option'); o.value = String(v); o.textContent = `${v} mm/s`; return o; }));
    speedSel.value = String(state.speed);
    speedSel.setAttribute('aria-label', t.speed);
    runBtn.textContent = state.running ? t.run : t.resume;
    runBtn.setAttribute('aria-pressed', String(!state.running));
    review.setAttribute('aria-label', t.review);
    const pageText = { first: ['«', t.pageFirst], prev: ['‹', t.pagePrev], next: ['›', t.pageNext], last: ['»', t.pageLast] };
    for (const b of pageBtns) { const [sym, name] = pageText[b.getAttribute('data-ep-live-page')]; b.textContent = sym; b.title = name; b.setAttribute('aria-label', name); }
    syncReviewBar();
    gainLabel.textContent = t.gain;
    gainLabel.title = t.gainHint;
    gainSel.replaceChildren(option('all', t.gainAll), ...LIVE_CHANNELS.map((ch) => option(ch, CHANNEL_LABEL[ch] || ch)));
    gainSel.value = state.gainCh;
    gainSel.setAttribute('aria-label', t.gain);
    gainDown.textContent = '−'; gainDown.setAttribute('aria-label', t.gainDown);
    gainUp.textContent = '+'; gainUp.setAttribute('aria-label', t.gainUp);
    const shownGain = state.gainCh === 'all' ? (new Set(LIVE_CHANNELS.map(gainOf)).size === 1 ? gainOf(LIVE_CHANNELS[0]) : null) : gainOf(state.gainCh);
    gainVal.textContent = shownGain == null ? '×…' : `×${shownGain}`;
    autoLabel.textContent = t.autoIntervals;
    autoLabel.title = t.autoIntervalsHint;
    autoGroup.setAttribute('aria-label', t.autoIntervals);
    for (const k of LIVE_AUTO_INTERVALS) autoBtns[k].setAttribute('aria-pressed', String(Boolean(state.autoIntervals[k])));
    calBtn.textContent = t.calipers;
    calBtn.setAttribute('aria-pressed', String(state.caliperOn));
    wavesBtn.textContent = t.waves;
    wavesBtn.setAttribute('aria-pressed', String(state.waves));
    ladderBtn.textContent = t.ladder;
    ladderBtn.disabled = state.hidden && !state.answer;
    ladderBtn.title = ladderBtn.disabled ? t.ladderLocked : '';
    ladderBtn.setAttribute('aria-pressed', String(state.ladder && !ladderBtn.disabled));
    ladderCanvas.setAttribute('aria-label', t.ladderLabel);
    linksBtn.textContent = t.links;
    linksBtn.title = t.linksTitle;
    linksBtn.setAttribute('aria-pressed', String(state.links));
    circuitBtn.textContent = t.circuitBtn;
    circuitBtn.disabled = state.hidden && !state.answer;
    circuitBtn.title = circuitBtn.disabled ? t.ladderLocked : t.circuitHint;
    circuitBtn.setAttribute('aria-pressed', String(state.circuit && !circuitBtn.disabled));
    circuitView.render();
    nodalSchematic.update(state.hidden && !state.answer ? null : nodalPresetFor({ caseId: state.caseId }), lang);
    stimTitle.textContent = t.stim;
    for (const [span, key] of fieldLabels) span.textContent = t[key] || key;
    paceBtn.textContent = t.pace; burstBtn.textContent = t.burst; rampBtn.textContent = t.ramp; pausePaceBtn.textContent = t.pacePause; stopBtn.textContent = t.stop; shockBtn.textContent = t.shock; shockBtn.title = t.prep.shockTip;
    hint.textContent = t.hint;
    const amp = state.caliperOn ? caliperAmp() : null;
    info.textContent = state.caliperOn ? `${t.caliperRead(state.caliper)}${amp == null ? '' : ` · ${t.amp(CHANNEL_LABEL[state.caliperCh] || state.caliperCh, amp)}`}` : !state.running ? t.frozen : state.status;
    canvas.setAttribute('aria-label', lang === 'en' ? 'Live electrogram monitor' : 'Canlı elektrogram monitörü');
    draw();
  }
  siteSel.addEventListener('change', () => { siteSel.dataset.value = siteSel.value; output.render(); });

  function loop() {
    cancelFrame(raf);
    const step = (wall) => {
      if (!state.active || !state.running) return;
      if (lastWall != null) advance(Math.min(100, wall - lastWall) * state.rate);
      lastWall = wall;
      draw();
      raf = nextFrame(step);
    };
    raf = nextFrame(step);
  }

  setCase(state.caseId);
  return {
    element: root,
    render,
    setActive(flag) {
      state.active = Boolean(flag);
      if (state.active) { state.waves = readFlag('waves'); state.ladder = readFlag('ladder'); state.links = readFlag('links'); state.autoIntervals = readAutoIntervals(); }   // the lesson strips may have changed the shared choices
      root.hidden = !state.active;
      lastWall = null;
      if (state.active) { render(); if (state.running) loop(); } else cancelFrame(raf);
    },
    /** Test hooks: deterministic stepping without the animation loop. */
    advance(ms) {
      // In 100 ms slices, as the animation loop does (maneuvers check the strip between slices).
      for (let done = 0; done < ms; done += 100) advance(Math.min(100, ms - done));
      if (!state.running) { state.frozenAt = simNow; state.back = 0; syncReviewBar(); }
      draw();
    },
    maneuverText: () => state.maneuverText,
    vt12: () => vt12.state(), setClinicalVt: (id) => vt12.setClinical(id),
    protocol: () => protocols.state(),
    guide: () => guide.state(),
    circuit: () => circuitView.state(),
    replayCircuit: () => circuitView.replayNow(),
    circuitDemo: (cmd, t) => circuitView.demo(cmd, t),
    coach: () => ({ drugs: { ...state.drugs }, notes: state.coach.map((n) => ({ ...n })), sinusCl: heart.param('sinusCl'), bolus: state.bolus }),
    programmed: () => ({ running: Boolean(state.prog), rows: markJumps(state.progRows), summary: state.progSummary, continuous: state.cont ? { ...state.cont } : null }),
    output: () => output.state(),
    ablation: () => ablation.state(),
    getState: () => ({ caseId: state.caseId, hidden: state.hidden, answer: state.answer, running: state.running, speed: state.speed, now: simNow, rfOn: ablation.state().rfOn, caliper: state.caliperOn ? { ...state.caliper, ch: state.caliperCh, amp: caliperAmp() } : null, waves: state.waves, ladder: state.ladder, links: state.links,
      autoIntervals: { ...state.autoIntervals }, back: state.back, maxBack: maxBack(), gains: { ...state.gains }, gainCh: state.gainCh }),
    status: () => heart.status(),
    intervals: () => liveIntervals(heart.events(viewEnd() - 2500, viewEnd())),
    setCase
  };
}
