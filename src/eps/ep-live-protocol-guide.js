/*
 * Guided minimum diagnostic EP study of the live laboratory (Handbook ch. 2, "Minimum protocol for diagnostic
 * electrophysiology studies", pp. 51-52): six steps on the (possibly hidden) substrate, each filling its line of a
 * results sheet. 1) basic intervals (rhythm, cycle length, PA, AH, HV, QRS; QT is not modelled); 2) SNRT at 800-350 ms
 * (maximum CSNRT); 3) RV extrastimuli to refractoriness at drives of 600 and 400 ms (VERP, retrograde ERP); 4)
 * incremental ventricular pacing to the VA Wenckebach point or 300 ms (VA WCL); 5) HRA extrastimuli at 600 and 400 ms
 * (AV nodal ERP and FRP, AERP); 6) incremental atrial pacing to the AV Wenckebach point or 300 ms (AV WCL, AH or HV).
 * The learner first picks the order from the clinical stem: ventricular studies first in suspected SVT or atrial
 * arrhythmia (atrial pacing induces SVT and AF more readily; absent VA rules out AVRT and AVNRT early), atrial studies
 * first in suspected VT. A tachycardia induced by a step is ended by a DC shock so the study can go on (teaching
 * shortcut). The steps reuse the protocol engines of ep-live-maneuvers.js and ep-live-stim.js.
 */
import { planProtocol, analyzeStep, summarizeProtocol, ERP_DRIVES, AVBCL_PLAN, gradeRange } from './ep-live-maneuvers.js';
import { planProgrammed, placeDrive, driveStart, analyzeDrive, summarizeProgrammed } from './ep-live-stim.js';
import { liveIntervals } from './ep-live-model.js';

export const GUIDE_STEPS = Object.freeze(['intervals', 'snrt', 'vext', 'vabcl', 'aext', 'avbcl']);
// The handbook's list is ventricular first; atrial first swaps the two pairs. Intervals and SNRT open both.
export const GUIDE_ORDERS = Object.freeze({ v: GUIDE_STEPS, a: Object.freeze(['intervals', 'snrt', 'aext', 'avbcl', 'vext', 'vabcl']) });
// Handbook ch. 9 p. 236, conduction intervals (expected values, not cut-offs).
export const INTERVAL_RANGE = Object.freeze({ pa: Object.freeze([25, 55]), ah: Object.freeze([55, 125]), hv: Object.freeze([35, 55]) });
// Extrastimuli (steps 3 and 5, RV apex and HRA): an eight-beat drive, S2 from just below the drive down in 10 ms steps to
// refractoriness (teaching values; the handbook gives no start). An S2 well below the drive at 400 ms could already meet
// the retrograde ERP and read as no VA.
export const EXTRA = Object.freeze({ n: 8, s2: Object.freeze({ 600: 400, 400: 380 }), step: 10, limit: 200, rest: 2 });
// Pause after each step before the rhythm is read; four or more beats faster than about 115/min then (as ep-live-panel.js
// INDUCED_RR_MS) are an induced tachycardia, ended by a shock, after which the study waits `recover`. Teaching values.
export const GUIDE_TIMING = Object.freeze({ settle: 3000, recover: 3000, inducedRr: 520 });

// Clinical stem of each live case (none names the substrate): suspected SVT, atrial arrhythmia, a pre-excited ECG,
// suspected VT or a bradyarrhythmia.
export const GUIDE_STEM = Object.freeze({
  'wpw-left': 'ap', 'ort-manifest-ps': 'ap', 'at-focal': 'atrial', 'at-microreentry': 'atrial', 'at-automatic': 'atrial',
  'flutter-cti': 'atrial', 'flutter-cw': 'atrial', 'flutter-atypical': 'atrial', 'vt-scar': 'vt', 'vt-scar-va': 'vt',
  'vt-rvot': 'vt', 'vt-fascicular': 'vt', 'sinus-node-disease': 'brady', 'hps-disease': 'brady'
});
export const stemOf = (caseId) => GUIDE_STEM[caseId] ?? 'svt';
// Order the handbook sets per stem; null: it sets none (the minimum protocol evolved for SVT).
export const STEM_ORDER = Object.freeze({ svt: 'v', atrial: 'v', ap: 'v', vt: 'a', brady: null });

/** Feedback on the order chosen for a stem: 'right', 'wrong' or 'either', with the handbook's order. */
export function orderFeedback(stem, choice) {
  const recommended = STEM_ORDER[stem] ?? null;
  return { stem, choice, recommended, verdict: recommended == null ? 'either' : choice === recommended ? 'right' : 'wrong' };
}

/** Sub-runs of an order: the extrastimulus steps run at each drive of ERP_DRIVES. */
export const guidePhases = (order) => (GUIDE_ORDERS[order] || GUIDE_STEPS).flatMap((step) => (step === 'vext' || step === 'aext' ? ERP_DRIVES.map((s1) => ({ step, s1 })) : [{ step }]));

const of = (events, ch, type) => (events[ch] || []).filter((e) => e.type === type);
const shiftStep = (s, dt) => ({ ...s, stims: s.stims.map((x) => ({ ...x, t: x.t + dt })), end: s.end + dt });

/** Rhythm, cycle length, PA, AH, HV and QRS of the last beats (Handbook p. 51 step 1, graded against p. 236). */
export function readIntervals(events, status, { jet = false } = {}) {
  const iv = liveIntervals(events);
  const rhythm = status.vtActive ? 'vt' : status.flutterActive ? 'flutter' : status.afActive ? 'af' : status.atActive ? 'at' : jet ? 'junctional' : 'sinus';
  // PA of the last sinus beat already recorded on the His catheter (the newest HRA A may not have reached it yet).
  const sinusA = (ch) => of(events, ch, 'A').filter((a) => a.origin === 'sinus').map((a) => a.t);
  const hisA = sinusA('his-d'), pair = sinusA('hra').reverse().map((h) => [h, hisA.find((t) => t >= h && t < h + 150)]).find(([, x]) => x != null);
  const pa = rhythm === 'sinus' && pair ? Math.round(pair[1] - pair[0]) : null;
  const v = of(events, 'rv', 'V').at(-1);
  const delta = v ? of(events, 'ecg-ii', 'delta').some((d) => d.t <= v.t && v.t - d.t < 200) : false;
  const qrs = !v ? null : v.origin === 'ap' || delta ? 'preexcited' : v.bbb ? v.bbb : v.origin === 'his' ? 'narrow' : 'wide';
  const cl = rhythm === 'vt' || rhythm === 'junctional' ? iv.rr : iv.pp ?? iv.rr;
  const grade = (k, x) => ({ value: x, grade: gradeRange(x, INTERVAL_RANGE[k]) });
  return { rhythm, cl, rr: iv.rr, pa: grade('pa', pa), ah: grade('ah', iv.ah), hv: grade('hv', iv.hv), qrs };
}

const cycles = (xs) => xs.slice(1).map((x, i) => x - xs[i]);
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const inducedAt = (rows, key) => rows.filter((r) => r.induced).map((r) => ({ at: r[key], cl: r.induced.cl, wide: r.induced.wide }));

/** RV extrastimuli: summarizeProgrammed with noVa (no captured S2 conducted back), vaToErp (all did) and the inductions. */
function summarizeVext(rows) {
  const captured = rows.filter((r) => r.capture);
  return { ...summarizeProgrammed(rows), noVa: captured.length > 0 && captured.every((r) => r.va == null), vaToErp: captured.length > 0 && captured.every((r) => r.va != null), inducedAt: inducedAt(rows, 'coupling') };
}

/**
 * HRA extrastimuli (Handbook 2.3, 2.5): AERP (first S2 without capture), AV nodal ERP (His-catheter A1A2 of the first S2
 * blocked in the node; a pre-excited beat is not nodal block), AV nodal FRP (the shortest H1H2 once the node has blocked),
 * the AH jump, the echo and the inductions.
 */
function summarizeAext(rows) {
  const s = summarizeProgrammed(rows), h1h2 = rows.filter((r) => r.capture && !r.sustained && r.h1h2 != null).map((r) => r.h1h2);
  return { aerp: s.erp, avnErp: s.nodeErpA1A2 ?? s.nodeErp, avnErpS2: s.nodeErp, avnFrp: s.nodeErp != null && h1h2.length ? Math.min(...h1h2) : null,
    jump: s.jump, echo: s.echo, preexcited: rows.some((r) => r.delta), inducedAt: inducedAt(rows, 'coupling') };
}

/** VA absent at every completed ventricular study: both RV extrastimulus drives or incremental ventricular pacing. */
export function vaAbsent(results) {
  const ext = Object.values(results.vext || {}), studies = [...ext, results.vabcl].filter(Boolean);
  return (ext.length === ERP_DRIVES.length || Boolean(results.vabcl)) && studies.every((x) => x.summary.noVa);
}

/** Anything induced in a step: during it (inducedAt) or still running after it (induced). */
const anyInduced = (x) => Boolean(x && (x.induced || x.summary.inducedAt?.length));

/** Add-on maneuvers the handbook lists for the stem (p. 52), and those the findings call for. */
export function guideAddOns(stem, results) {
  const ext = Object.values(results.aext || {}).map((x) => x.summary), vx = Object.values(results.vext || {}).map((x) => x.summary);
  const dual = ext.some((s) => s.jump != null || s.echo != null) || results.avbcl?.summary.jump != null;
  const induced = [...Object.values(results.aext || {}), ...Object.values(results.vext || {}), results.snrt, results.avbcl, results.vabcl].some(anyInduced);
  const eccentric = vx.some((s) => s.sequence?.some((g) => g.seq === 'eccentric')) || results.vabcl?.summary.sequence === 'eccentric';
  const noVa = vaAbsent(results);
  const keys = [
    (stem === 'brady' || results.snrt?.summary.abnormal) && 'sact',
    stem === 'vt' && 'vt',
    (stem === 'svt' || stem === 'atrial' || stem === 'ap' || noVa) && 'iso',
    (stem === 'svt' || stem === 'atrial' || (dual && !induced)) && 'multiAtrial',
    (stem === 'ap' || eccentric) && 'otherSites'
  ];
  return { keys: keys.filter(Boolean), dualNotInduced: dual && !induced, noVa, induced };
}

/**
 * The study on a live heart (createLiveHeart): tick(t) after every simulation slice. state(): status ('running',
 * 'done', 'stopped'), the current phase, the results per step (vext and aext per drive) and the notes ('noVa').
 * A tachycardia induced during an extrastimulus or SNRT step is shocked and the step goes on; one running after an
 * incremental pacing step is shocked before the next step.
 */
export function createGuideRun({ heart, order = 'v', jet = false }) {
  const phases = guidePhases(order);
  const results = { vext: {}, aext: {} };
  let pi = 0, cur = null, status = 'running', waitUntil = -Infinity, settling = null, baseFast = false;
  const notes = [];
  const recent = (t) => heart.events(t - 3000, t);

  function plan(p, t) {
    const start = t + 500, sinusCl = heart.param('sinusCl');
    if (p.step === 'snrt') return planProtocol('snrt', { start, site: 'hra', sinusCl });
    if (p.step === 'vabcl' || p.step === 'avbcl') return planProtocol(p.step, { start, site: 'hra' });
    return planProgrammed({ site: p.step === 'vext' ? 'rv' : 'hra', s1: p.s1, n: EXTRA.n, extras: [EXTRA.s2[p.s1]], step: EXTRA.step, limit: EXTRA.limit, rest: EXTRA.rest });
  }
  const programmed = () => cur.step === 'vext' || cur.step === 'aext';
  // A step is placed when it is delivered, one drive cycle after the last spontaneous activation of the paced chamber
  // (ep-live-stim.js driveStart), so a train does not open with a premature beat of its own; a continuous plan moves as one.
  function deliver(t) {
    const s = cur.steps[cur.index], ev = recent(t);
    if (programmed()) cur.steps[cur.index] = placeDrive(s, driveStart(ev, t, s.site, s.s1));
    else if (!s.continuous) cur.steps[cur.index] = shiftStep(s, driveStart(ev, t, s.stims[0].site, s.cl) - s.stims[0].t);
    else if (cur.index === 0) { const dt = driveStart(ev, t, s.stims[0].site, s.cl) - s.stims[0].t; cur.steps = cur.steps.map((x) => shiftStep(x, dt)); }
    const placed = cur.steps[cur.index];
    if (!placed.continuous) heart.stimulate(placed.stims);
    else if (cur.index === 0) heart.stimulate(cur.steps.flatMap((x) => x.stims));
  }
  function begin(t) {
    const p = phases[pi];
    if (!p) { status = 'done'; return; }
    if (p.step === 'intervals') {
      results.intervals = readIntervals(recent(t), heart.status(), { jet });
      baseFast = results.intervals.rr != null && results.intervals.rr < GUIDE_TIMING.inducedRr;
      pi++;
      return;
    }
    // Handbook p. 51: a drive no faster than the resting rhythm does not overdrive it (a shorter cycle is needed then).
    // Incremental pacing starts slightly faster than the resting rhythm: not run when its first cycle is not.
    const baseCl = results.intervals?.cl, first = p.s1 ?? (p.step === 'vabcl' || p.step === 'avbcl' ? AVBCL_PLAN.start : null);
    if (first != null && baseCl != null && first >= baseCl) {
      const entry = { rows: [], summary: { skipped: 'noOverdrive', baseCl, first }, induced: null, s1: p.s1 ?? null };
      if (p.s1 != null) results[p.step] = { ...results[p.step], [p.s1]: entry }; else results[p.step] = entry;
      pi++;
      return;
    }
    cur = { ...p, steps: plan(p, t), index: 0, rows: [], pending: false };
    deliver(t);
  }
  // A tachycardia running now: four or more unpaced beats since `from`, the last three cycles under inducedRr (not when the
  // baseline rhythm is that fast), or a running AT (not the baseline rhythm), flutter, AF or VT.
  function tachycardia(t, from) {
    const st = heart.status(), ev = heart.events(from, t);
    const vs = of(ev, 'rv', 'V').filter((e) => e.t > from && e.origin !== 'rv');
    const cl = cycles(vs.map((e) => e.t)).slice(-3);
    const fast = !baseFast && cl.length === 3 && cl.every((c) => c < GUIDE_TIMING.inducedRr);
    if (!fast && !(st.vtActive || st.flutterActive || st.afActive || (st.atActive && results.intervals?.rhythm !== 'at'))) return null;
    const v = vs.at(-1);
    return { cl: cl.length ? Math.round(median(cl)) : null, wide: Boolean(v && (v.origin !== 'his' || v.bbb)) };
  }
  function shock(t) { heart.stopPacing(); heart.cardiovert(t + 50); waitUntil = t + GUIDE_TIMING.recover; }
  // Activations of the paced chamber during the drive (after its second S1, before the S2) that are neither paced nor sinus.
  function foreignDuring(s) {
    const [from, to] = [s.stims[1]?.t ?? s.stims[0].t, s.stims[s.stims.length - 1].t];
    const own = s.site === 'rv' ? of(heart.events(from, to), 'rv', 'V') : of(heart.events(from, to), 'hra', 'A');
    return own.filter((e) => e.t > from && e.t < to && e.origin !== s.site && e.origin !== 'sinus').length;
  }
  function analyze(t) {
    const s = cur.steps[cur.index], last = s.stims[s.stims.length - 1].t;
    if (programmed()) {
      const row = analyzeDrive(heart.events(s.stims[0].t - 100, s.end), s);
      if (baseFast || !row.sustained) return { ...row, sustained: false };
      // Three or more foreign beats during the drive: the drive train itself started the tachycardia, not the S2.
      return { ...row, induced: tachycardia(t, last + 60) ?? { cl: null, wide: false }, driveInduced: foreignDuring(s) >= 3 };
    }
    const row = analyzeStep(cur.step, heart.events(s.stims[0].t - 3000, t), s);
    return cur.step === 'snrt' ? { ...row, induced: tachycardia(t, last + 60) } : row;
  }
  const ends = (row) => (programmed() ? !row.capture || row.driveInduced : Boolean(row.block));
  function summarize() {
    if (programmed()) {
      const rows = cur.rows.filter((r) => !r.driveInduced), drive = cur.rows.find((r) => r.driveInduced);
      return { ...(cur.step === 'vext' ? summarizeVext(rows) : summarizeAext(rows)), driveInduced: drive ? drive.induced : null };
    }
    const sum = summarizeProtocol(cur.step, cur.rows, { sinusCl: heart.param('sinusCl') });
    if (cur.step === 'snrt') return { ...sum, inducedAt: inducedAt(cur.rows, 'cl') };
    return cur.step === 'avbcl' ? { ...sum, preexcited: cur.rows.some((r) => r.pre > 0) } : sum;
  }
  function finish(t) {
    const entry = { rows: cur.rows, summary: summarize(), induced: null, s1: cur.s1 ?? null };
    if (cur.s1 != null) results[cur.step] = { ...results[cur.step], [cur.s1]: entry }; else results[cur.step] = entry;
    settling = entry;
    // Handbook p. 52: with ventricular studies first, absent VA makes AVRT and AVNRT very unlikely at an early stage.
    if ((cur.step === 'vext' || cur.step === 'vabcl') && !notes.some((n) => n.key === 'noVa') && vaAbsent(results)) notes.push({ key: 'noVa', after: cur.step, stepIndex: GUIDE_ORDERS[order].indexOf(cur.step) + 1 });
    cur = null;
    pi++;
    waitUntil = Math.max(waitUntil, t + GUIDE_TIMING.settle);
  }
  function settle(t) {
    const entry = settling;
    settling = null;
    const tachy = tachycardia(t, t - 2500);
    if (tachy) { entry.induced = tachy; shock(t); }
  }
  function read(t) {
    const row = analyze(t);
    cur.rows.push(row);
    cur.index++;
    if (row.induced) shock(t);
    if (ends(row) || cur.index >= cur.steps.length) {
      if (cur.steps[0].continuous || programmed()) heart.stopPacing();
      finish(t);
    } else if (row.induced) cur.pending = true;
    else deliver(t);
  }
  function tick(t) {
    if (status !== 'running' || t < waitUntil) return false;
    if (settling) { settle(t); return true; }
    if (!cur) { begin(t); return true; }
    if (cur.pending) { cur.pending = false; deliver(t); return true; }
    if (t < cur.steps[cur.index].end) return false;
    read(t);
    return true;
  }
  return {
    tick,
    stop() { if (status === 'running') { status = 'stopped'; heart.stopPacing(); } },
    state: () => ({
      status, order, results, notes: notes.slice(), phase: cur ? { step: cur.step, s1: cur.s1 ?? null, rows: cur.rows.length } : null,
      stepIndex: Math.max(0, GUIDE_ORDERS[order].indexOf(cur?.step ?? phases[Math.min(pi, phases.length - 1)]?.step)),
      done: GUIDE_STEPS.filter((s) => (s === 'vext' || s === 'aext' ? Object.keys(results[s]).length === ERP_DRIVES.length : results[s] != null))
    })
  };
}

/**
 * Results sheet: one line per step (pending ones flagged), the notes and the add-ons (t: LIVE_TEXT[lang].guide).
 * Every line of a finished study has a value or the reason it has none.
 */
export function guideSheet(t, stem, st) {
  const lines = GUIDE_STEPS.map((step) => ({ step, done: st.done.includes(step), text: st.done.includes(step) ? t.sheet[step](st.results) : t.pending }));
  const addOns = st.status === 'done' ? guideAddOns(stem, st.results) : null;
  return { lines, notes: st.notes.map((n) => t.notes[n.key](n)), addOns: addOns ? addOns.keys.map((k) => t.addOns[k](addOns)) : [] };
}

/**
 * Console box: the stem, the order choice with its feedback, the six-step checklist and the results sheet.
 * io: el, text (LIVE_TEXT of the language), heart, now, caseId, wake (resume a frozen monitor).
 */
export function createGuideBox(doc, { el, text, heart, now, caseId, wake }) {
  let choice = null, run = null, message = '';
  const box = el('section', 'ep-pace ep-live-guide', { 'data-ep-live-guide': '' });
  const title = el('h4', 'ep-pace-title');
  const intro = el('p', 'ep-pace-note');
  const stem = el('p', 'ep-pace-note', { 'data-ep-live-guide-stem': '' });
  const question = el('p', 'ep-pace-note');
  const actions = el('div', 'ep-pace-actions');
  const orderBtns = ['v', 'a'].map((o) => el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-guide-order': o }));
  const runBtn = el('button', 'ep-pace-deliver', { type: 'button', 'data-ep-live-guide-run': '' });
  actions.append(...orderBtns, runBtn);
  const feedback = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-guide-feedback': '' });
  const steps = el('ol', 'ep-live-protocol-rows', { 'data-ep-live-guide-steps': '' });
  const status = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-guide-status': '' });
  const sheetTitle = el('h5', 'ep-pace-title');
  const sheet = el('ul', 'ep-live-protocol-rows', { 'data-ep-live-guide-sheet': '', style: 'max-height: none' });   // the whole page, unscrolled
  const notes = el('p', 'ep-pace-result', { 'data-ep-live-guide-notes': '' });
  const addOnTitle = el('h5', 'ep-pace-title');
  const addOns = el('ul', 'ep-live-hints', { 'data-ep-live-guide-addons': '' });
  box.append(title, intro, stem, question, actions, feedback, steps, status, sheetTitle, sheet, notes, addOnTitle, addOns);

  const li = (txt, attrs = {}) => { const n = el('li', '', attrs); n.textContent = txt; return n; };
  function start() {
    if (!choice) { message = text().guide.chooseFirst; render(); return; }
    wake();
    heart().stopPacing();
    run = createGuideRun({ heart: heart(), order: choice, jet: Boolean(heart().param('jet')) });
    run.tick(now());
    render();
  }
  function tick() {
    if (!run || run.state().status !== 'running') return;
    if (run.tick(now())) render();
  }
  function render() {
    const t = text().guide, s = stemOf(caseId()), st = run?.state() ?? null;
    title.textContent = t.title; intro.textContent = t.intro;
    stem.textContent = `${t.stemLabel}: ${t.stems[s]}`;
    question.textContent = t.orderQ;
    orderBtns.forEach((b) => { const o = b.getAttribute('data-ep-live-guide-order'); b.textContent = t.order[o]; b.setAttribute('aria-pressed', String(choice === o)); b.disabled = st?.status === 'running'; });
    runBtn.textContent = st?.status === 'running' ? t.stop : t.start;
    runBtn.setAttribute('aria-pressed', String(st?.status === 'running'));
    feedback.textContent = choice ? t.feedback(orderFeedback(s, choice)) : message;
    const order = GUIDE_ORDERS[st?.order ?? choice ?? 'v'];
    steps.replaceChildren(...order.map((id, i) => {
      const state = !st ? 'pending' : st.done.includes(id) ? 'done' : st.status === 'running' && st.stepIndex === i ? 'running' : 'pending';
      return li(`${t.steps[id].name} (${t.state[state]}): ${t.steps[id].measures}`, { 'data-ep-live-guide-step': id, 'data-state': state });
    }));
    status.textContent = !st ? '' : st.status === 'running' ? t.running(st.stepIndex + 1, order.length, t.steps[order[st.stepIndex]].name) : st.status === 'done' ? t.done : t.stopped;
    const page = st ? guideSheet(t, s, st) : null;
    sheetTitle.textContent = t.sheetTitle; sheetTitle.hidden = sheet.hidden = !page;
    sheet.replaceChildren(...(page ? page.lines.map((l) => li(`${t.steps[l.step].name}: ${l.text}`, { 'data-ep-live-guide-line': l.step, 'data-done': String(l.done) })) : []));
    notes.textContent = page ? page.notes.join(' ') : '';
    addOnTitle.textContent = t.addOnsTitle; addOnTitle.hidden = addOns.hidden = !page?.addOns.length;
    addOns.replaceChildren(...(page ? page.addOns.map((a) => li(a)) : []));
  }
  orderBtns.forEach((b) => b.addEventListener('click', () => { choice = b.getAttribute('data-ep-live-guide-order'); message = ''; render(); }));
  runBtn.addEventListener('click', () => { if (run?.state().status === 'running') { run.stop(); render(); } else start(); });

  return {
    element: box, tick, render,
    reset() { if (run) run.stop(); run = null; choice = null; message = ''; },
    state: () => (run ? { ...run.state(), choice } : { status: 'idle', choice, results: null, notes: [], done: [] })
  };
}
