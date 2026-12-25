// Physical examination panel: finding picker, listening site, chest piece,
// position and breathing, bedside maneuvers on a real time course, a strip of
// phonocardiogram, carotid pulse, JVP and ECG on the shared cardiac clock, the LVOT gauge for dynamic
// obstruction, the model versus textbook response table and the finding card.
// What is drawn and played comes from one examination state (exam-state.js);
// every list comes from the data modules. Sound and tracing are teaching schematics.

import './exam-panel.css';
import { LVOT_THRESHOLDS, MANEUVERS, MANEUVER_IDS, lvotClass, maneuverLevel } from './exam-physiology.js';
import { CHEST_PIECES, POSITIONS, RESPIRATIONS } from './exam-bedside.js';
import { FINDINGS, FINDING_IDS, LISTENING_SITES } from './exam-findings.js';
import { examState } from './exam-state.js';
import { phaseToTime } from './cardiac-cycle.js';
import { createExamAudio, audioSupported } from './exam-audio.js';
import {
  GAUGE_MAX, SAM_SEPTUM_PATH, SAM_VIEWBOX, TEXT, bestPiece, findingWords, fmtNum, heardSound, labelOf,
  listenNotice, maneuverStage, normLang, overriddenNotice, quantizeLevel, responseTable, s2Text, samGeometry
} from './exam-panel-parts.js';
import { COLORS, paintStrip, stripGeometry, stripSummary } from './exam-strip.js';
import { sampleHeardStrip } from './exam-strip-model.js';
import { createNeckCard } from './exam-neck-card.js';

export { responseTable } from './exam-panel-parts.js';
export { sampleExamStrip } from './exam-strip-model.js';

const DEFAULT_FINDING = 'hocm';
const DEFAULT_MANEUVER = 'rest';
const KINDS = ['reference', 'systolic', 'diastolic', 'pericardial'];
// Bedside axes next to the listening site; each is a row of choice buttons.
const AXES = Object.freeze({ piece: CHEST_PIECES, position: POSITIONS, respiration: RESPIRATIONS });
const AXIS_DEFAULTS = Object.freeze({ position: 'supine', respiration: 'normal' });
const SVG_NS = 'http://www.w3.org/2000/svg';
const pct = v => `${((100 * Math.max(0, Math.min(GAUGE_MAX, v))) / GAUGE_MAX).toFixed(2)}%`;

function el(tag, cls, text, props) {
  const node = Object.assign(document.createElement(tag), props);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const textEl = (tag, cls, key) => { const node = el(tag, cls); node.dataset.k = key; return node; };
function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, String(v));
  return node;
}

function buildGauge() {
  const r = { box: el('div', 'exam-lvot'), gauge: el('div', 'exam-gauge', null, { role: 'meter' }) };
  const { obstructive, severe } = LVOT_THRESHOLDS;
  for (const [cls, from, to] of [['is-ok', 0, obstructive], ['is-warn', obstructive, severe], ['is-bad', severe, GAUGE_MAX]]) {
    const zone = el('span', `exam-gauge-zone ${cls}`);
    Object.assign(zone.style, { left: pct(from), width: `calc(${pct(to)} - ${pct(from)})` });
    r.gauge.append(zone);
  }
  const scale = el('div', 'exam-gauge-scale');
  for (const v of [0, obstructive, severe, GAUGE_MAX]) {
    if (v > 0 && v < GAUGE_MAX) { const tick = el('span', 'exam-gauge-tick'); tick.style.left = pct(v); r.gauge.append(tick); }
    const lab = el('span', 'exam-gauge-num', String(v));
    lab.style.left = pct(v);
    scale.append(lab);
  }
  r.rest = el('span', 'exam-gauge-rest');
  r.marker = el('span', 'exam-gauge-marker');
  r.gauge.append(r.rest, r.marker);
  r.reading = el('p', 'exam-lvot-reading');
  r.sam = el('figure', 'exam-sam');
  r.svg = svgEl('svg', { viewBox: SAM_VIEWBOX, class: 'exam-sam-svg', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
  r.samLeaflet = svgEl('path', { class: 'exam-sam-leaflet', fill: 'none' });
  r.samGap = svgEl('line', { class: 'exam-sam-gap' });
  r.samSeptumText = svgEl('text', { x: 6, y: 7, class: 'exam-sam-text is-light' });
  r.samLeafletText = svgEl('text', { x: 236, y: 40, class: 'exam-sam-text', 'text-anchor': 'end' });
  const lvotText = svgEl('text', { x: 20, y: 34, class: 'exam-sam-text' });
  lvotText.textContent = 'LVOT';
  r.svg.append(svgEl('path', { d: SAM_SEPTUM_PATH, class: 'exam-sam-septum' }), svgEl('path', { d: 'M20,40 H92 M87,36 L93,40 L87,44', class: 'exam-sam-flow' }),
    lvotText, r.samGap, r.samLeaflet, r.samSeptumText, r.samLeafletText);
  r.samCaption = el('figcaption', 'exam-sam-caption');
  r.sam.append(r.svg, r.samCaption);
  r.box.append(textEl('h4', 'exam-section-title', 'lvotTitle'), r.gauge, scale, r.reading, r.sam);
  return r;
}

/** Listening sites and the bedside axes (chest piece, position, breathing). */
function buildBedside(r) {
  r.bedside = el('div', 'exam-bedside');
  r.areas = el('div', 'exam-areas');
  r.areaChips = Object.fromEntries(Object.keys(LISTENING_SITES).map(id => {
    const chip = el('button', 'exam-area', null, { type: 'button' });
    chip.dataset.area = id;
    r.areas.append(chip);
    return [id, chip];
  }));
  r.axisRows = {};
  r.axisButtons = {};
  for (const [axis, table] of Object.entries(AXES)) {
    const row = el('div', 'exam-axis', null, { role: 'group' });
    const choices = el('div', 'exam-choices');
    r.axisButtons[axis] = Object.fromEntries(Object.keys(table).map(value => {
      const b = el('button', 'exam-choice', null, { type: 'button' });
      Object.assign(b.dataset, { axis, value });
      choices.append(b);
      return [value, b];
    }));
    row.append(textEl('span', 'exam-axis-label', axis), choices);
    r.axisRows[axis] = row;
  }
  r.bedside.append(textEl('h4', 'exam-section-title', 'areas'), r.areas, ...Object.values(r.axisRows));
}

function buildAudioRow(r) {
  r.audioBox = el('input', null, null, { type: 'checkbox' });
  r.audioLabel = el('label', 'exam-audio');
  r.audioLabel.append(r.audioBox, textEl('span', null, 'sound'));
  r.volume = el('input', 'exam-volume', null, { type: 'range', min: '0', max: '1.5', step: '0.05', value: '1' });
  r.volumeLabel = el('label', 'exam-audio exam-volume-label', null, { hidden: true });
  r.volumeLabel.append(textEl('span', null, 'volume'), r.volume);
  r.labelsBox = el('input', null, null, { type: 'checkbox', checked: true });
  const labels = el('label', 'exam-audio');
  labels.append(r.labelsBox, textEl('span', null, 'labelSounds'));
  r.audioNote = textEl('span', 'exam-audio-note', 'soundNote');
  r.audioNote.hidden = true;
  const row = el('div', 'exam-audio-row');
  row.append(r.audioLabel, r.volumeLabel, labels, r.audioNote);
  return row;
}

function buildDom() {
  const r = { element: el('div', 'exam-panel'), select: el('select', 'exam-select'), badge: el('span', 'exam-badge') };
  r.grade = el('b', 'exam-badge-grade');
  r.badgeLvot = el('span', 'exam-badge-lvot', null, { hidden: true });
  r.badge.append(r.grade, r.badgeLvot);
  const header = el('div', 'exam-header');
  header.append(r.select, r.badge);
  r.maneuvers = el('div', 'exam-maneuvers');
  r.maneuverButtons = Object.fromEntries(MANEUVER_IDS.map(id => {
    const b = el('button', 'exam-maneuver', null, { type: 'button' });
    b.dataset.maneuver = id;
    r.maneuvers.append(b);
    return [id, b];
  }));
  r.progress = el('div', 'exam-progress', null, { hidden: true });
  r.progressTrack = el('div', 'exam-progress-track');
  r.segments = ['ramp', 'hold', 'recover'].map(stage => { const s = el('span', 'exam-progress-seg'); s.dataset.stage = stage; return s; });
  r.progressFill = el('span', 'exam-progress-fill');
  r.progressTrack.append(...r.segments, r.progressFill);
  r.progressLabel = el('span', 'exam-progress-label');
  r.progress.append(r.progressTrack, r.progressLabel);
  r.note = el('p', 'exam-note', null, { hidden: true });
  r.canvasWrap = el('div', 'exam-canvas-wrap');
  r.canvasWrap.append(r.canvas = el('canvas', 'exam-canvas', null, { role: 'img' }));
  const audioRow = buildAudioRow(r);
  r.listen = el('p', 'exam-listen', null, { hidden: true, role: 'status' });
  r.s2 = el('p', 'exam-s2', null, { hidden: true });
  r.hint = el('p', 'exam-hint', null, { hidden: true });
  r.lvot = buildGauge();
  r.tableWrap = el('div', 'exam-table-wrap');
  r.table = el('table', 'exam-table');
  r.tableWrap.append(r.table);
  r.citation = textEl('p', 'exam-citation', 'citation');
  r.card = el('div', 'exam-card');
  buildBedside(r);
  // Two sections share the finding, the bedside controls, the phonocardiogram and the sound:
  // auscultation (finding card) and maneuvers (buttons, LVOT gauge, response table). setSection shows one of them.
  r.groups = { maneuvers: [el('div', 'exam-group exam-group-maneuvers'), el('div', 'exam-group exam-group-maneuvers')], auscultation: [el('div', 'exam-group exam-group-auscultation')] };
  r.groups.maneuvers[0].append(textEl('h4', 'exam-section-title', 'maneuvers'), r.maneuvers);
  r.groups.maneuvers[1].append(r.lvot.box, textEl('h4', 'exam-section-title', 'table'), r.tableWrap, r.citation);
  r.neck = el('div', 'exam-neck-mount');
  r.groups.auscultation[0].append(r.neck, textEl('h4', 'exam-section-title', 'card'), r.card);
  r.element.append(header, r.bedside, r.groups.maneuvers[0], r.progress, r.note, r.canvasWrap, audioRow, r.listen, r.s2, r.hint,
    r.groups.auscultation[0], r.groups.maneuvers[1]);
  return r;
}

/**
 * Create the examination panel inside root.
 * @param {HTMLElement} root empty container provided by the integrator
 * @param {{ lang?: 'tr'|'en', finding?: string, getCycleState?: () => ({ phase: number, bpm: number, rhythm: string, playing: boolean }),
 *   onFindingChange?: (id: string) => void, onManeuverChange?: (id: string) => void, onAreaFocus?: (areaId: string) => void }} options
 */
export function createExamPanel(root, options = {}) {
  if (!root) throw new Error('createExamPanel: root is required');
  const { getCycleState = () => ({}), onFindingChange, onManeuverChange, onAreaFocus } = options;
  let lang = normLang(options.lang);
  const state = {
    findingId: FINDINGS[options.finding] ? options.finding : FINDINGS[DEFAULT_FINDING] ? DEFAULT_FINDING : FINDING_IDS[0],
    maneuverId: DEFAULT_MANEUVER, autoplay: false, startMs: 0, areaId: null,
    piece: 'diaphragm', ...AXIS_DEFAULTS, labels: true, concealed: false
  };
  const ac = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: ac.signal });
  let destroyed = false, rafId = 0, lastCycle = {};
  let cache = { key: '', g: null };
  let memo = { key: '', st: null };
  let ui = { key: '', progressKey: '' };
  const layer = document.createElement('canvas');

  root.textContent = '';
  const refs = buildDom();
  const { element, select, canvas, canvasWrap } = refs;
  root.append(element);
  const audio = createExamAudio({ getParams: audioParams });
  const neck = createNeckCard(refs.neck, { lang, onOpenJvp: options.onOpenJvp });
  if (!audioSupported()) refs.audioLabel.hidden = true;

  const finding = () => FINDINGS[state.findingId];
  const now = () => (globalThis.performance ? performance.now() : Date.now());
  const elapsed = () => (now() - state.startMs) / 1000;
  function currentLevel() {
    if (state.maneuverId === DEFAULT_MANEUVER) return 0;
    return state.autoplay ? maneuverLevel(state.maneuverId, elapsed()) : 1;
  }

  /** The examination state of the current choices; recomputed only when an input changes. */
  function stateAt(level, cs) {
    const bpm = cs.bpm > 0 ? cs.bpm : 72;
    const rhythm = cs.rhythm || 'sinus';
    const key = [state.findingId, state.areaId, state.piece, state.position, state.respiration, state.maneuverId, level, Math.round(bpm * 10), rhythm].join('|');
    if (key !== memo.key) {
      memo = { key, st: examState({
        lesionId: state.findingId, areaId: state.areaId ?? undefined, piece: state.piece, position: state.position,
        respiration: state.respiration, maneuverId: state.maneuverId, level, bpm, rhythm
      }) };
    }
    return memo.st;
  }

  function audioParams() {
    const cs = lastCycle || {};
    const hidden = root.hidden || globalThis.document?.hidden;
    const st = stateAt(quantizeLevel(currentLevel()), cs);
    return {
      findingId: state.findingId, pitch: finding()?.pitch, piece: st.input.piece, physio: st.physio, heard: heardSound(st),
      bpm: st.input.bpm, rhythm: st.input.rhythm, phase: cs.phase, active: !destroyed && !hidden && cs.playing !== false
    };
  }

  function renderFindingOptions() {
    select.disabled = state.concealed;
    // Test yourself: the list must not name the lesion, so it holds one neutral entry.
    if (state.concealed) { select.replaceChildren(el('option', null, TEXT[lang].hiddenCase, { value: '' })); return; }
    select.replaceChildren(...KINDS.map(kind => {
      const group = el('optgroup', null, null, { label: TEXT[lang][kind] });
      group.append(...FINDING_IDS.filter(id => FINDINGS[id].kind === kind)
        .map(id => el('option', null, labelOf(FINDINGS[id].label, lang), { value: id })));
      return group;
    }).filter(g => g.children.length));
    select.value = state.findingId;
  }

  function renderTable() {
    const T = TEXT[lang];
    refs.tableWrap.hidden = refs.citation.hidden = state.concealed;
    if (state.concealed) { refs.table.replaceChildren(); return; }
    const rows = responseTable(state.findingId, lang);
    const head = el('tr');
    for (const k of ['colManeuver', 'colModel', 'colExpected', 'colMatch', 'colLembo']) head.append(el('th', null, T[k], { scope: 'col' }));
    const body = el('tbody');
    for (const row of rows) {
      const tr = el('tr', 'exam-row');
      tr.dataset.maneuver = row.maneuverId;
      tr.classList.toggle('is-active', row.maneuverId === state.maneuverId);
      const match = el('td', `exam-match${row.match === true ? ' is-yes' : row.match === false ? ' is-no' : ''}`,
        row.match === true ? '✓' : row.match === false ? '✗' : '', { title: row.match == null ? '' : row.match ? T.match : T.mismatch });
      const lembo = el('td', 'exam-lembo', row.lembo || '', { title: row.lembo ? [T.lemboTitle, row.lemboNote].filter(Boolean).join('; ') : '' });
      const wrap = text => (text || '').replace(/\//g, '/\u200b');   // let timing words break after the slash
      tr.append(el('td', 'exam-cell-maneuver', row.label), el('td', 'exam-dir', wrap(row.modelText), { title: row.modelTitle }),
        el('td', 'exam-dir', wrap(row.expected)), match, lembo);
      body.append(tr);
    }
    const thead = el('thead');
    thead.append(head);
    refs.table.replaceChildren(thead, body);
    refs.citation.hidden = !rows.some(r => r.lembo);
  }

  function renderCard() {
    const f = finding();
    const T = TEXT[lang];
    if (state.concealed) { refs.card.replaceChildren(el('p', 'exam-teaching', T.hiddenCard)); return; }
    const words = findingWords(f, lang);
    const area = LISTENING_SITES[f.area];
    const rows = [[T.bestHeard, area ? labelOf(area.label, lang) : f.area], [T.radiation, labelOf(f.radiation, lang)],
      [T.timing, words.timing], [T.pitch, words.pitch]];
    refs.card.replaceChildren(...rows.filter(([, v]) => v).map(([k, v]) => {
      const row = el('div', 'exam-card-row');
      row.append(el('span', 'exam-card-label', k), el('span', 'exam-card-value', v));
      return row;
    }), el('p', 'exam-teaching', labelOf(f.teaching, lang)));
  }

  function renderAreas() {
    for (const [id, chip] of Object.entries(refs.areaChips)) {
      const area = LISTENING_SITES[id];
      const full = labelOf(area.label, lang);
      chip.replaceChildren(el('b', 'exam-area-short', area.short), el('span', 'exam-area-name', full.split(' (')[0]));
      chip.title = full;
      chip.classList.toggle('is-finding', !state.concealed && id === finding().area);   // the best site would give the lesion away
      chip.classList.toggle('is-active', id === state.areaId);
      chip.setAttribute('aria-pressed', String(id === state.areaId));
    }
  }

  function renderAxes() {
    for (const [axis, buttons] of Object.entries(refs.axisButtons)) {
      refs.axisRows[axis].setAttribute('aria-label', TEXT[lang][axis]);
      for (const [value, b] of Object.entries(buttons)) {
        b.textContent = labelOf(AXES[axis][value].label, lang);
        b.classList.toggle('is-active', value === state[axis]);
        b.setAttribute('aria-pressed', String(value === state[axis]));
      }
    }
  }

  function renderManeuvers() {
    for (const [id, b] of Object.entries(refs.maneuverButtons)) {
      b.textContent = labelOf(MANEUVERS[id].label, lang);
      b.classList.toggle('is-active', id === state.maneuverId);
      b.setAttribute('aria-pressed', String(id === state.maneuverId));
    }
    for (const tr of refs.table.querySelectorAll('.exam-row')) tr.classList.toggle('is-active', tr.dataset.maneuver === state.maneuverId);
    const note = labelOf(MANEUVERS[state.maneuverId]?.note, lang);
    refs.note.textContent = note;
    refs.note.hidden = !note;
    const { spans, total } = maneuverStage(state.maneuverId, 0);
    refs.progress.hidden = !total;
    if (total) refs.segments.forEach((s, i) => { s.style.flexGrow = String(spans[i]); });
    ui.progressKey = '';
  }

  function updateProgress() {
    if (refs.progress.hidden) return;
    const T = TEXT[lang];
    const t = elapsed();
    const st = maneuverStage(state.maneuverId, state.autoplay ? t : 0);
    const fraction = state.autoplay ? st.fraction : (st.spans[0] + st.spans[1] / 2) / st.total;
    const label = state.autoplay ? `${T.stages[st.stage]} · ${fmtNum(Math.min(t, st.total), lang)} s` : T.stages.fixed;
    const key = `${Math.round(fraction * 400)}|${label}`;
    if (key === ui.progressKey) return;
    ui.progressKey = key;
    refs.progressFill.style.width = `${(fraction * 100).toFixed(2)}%`;
    refs.progressLabel.textContent = label;
  }

  function updateLevelUi(level, st) {
    const key = `${memo.key}|${lang}`;
    if (key === ui.key) return;
    ui.key = key;
    const T = TEXT[lang];
    const f = finding();
    const r = st.murmur;
    const notice = [listenNotice(st, lang), overriddenNotice(st, lang)].filter(Boolean).join(' ');
    refs.listen.textContent = notice;
    refs.listen.hidden = !notice;
    refs.s2.textContent = s2Text(st, lang);
    neck.update(st, lang);
    refs.s2.hidden = !refs.s2.textContent;
    refs.grade.textContent = f.grade ? `${fmtNum(r.grade, lang)}/6` : T.noMurmur;
    refs.badge.title = T.gradeTitle;
    const lv = refs.lvot;
    const gauge = Boolean(f.lvot) && !state.concealed;      // the gauge alone would name the lesion
    lv.box.hidden = !gauge;
    refs.badgeLvot.hidden = !gauge;
    if (!gauge) return;
    const g = Math.round(r.lvotGradient);
    const rest = Math.round(examState({ lesionId: state.findingId }).murmur.lvotGradient);
    const cls = lvotClass(g);
    const ctx = level > 0 && g > rest * 1.05 ? 'provoked' : level > 0 && g < rest * 0.95 ? 'reduced' : 'rest';
    refs.badgeLvot.textContent = `LVOT ${g} mmHg`;
    refs.badgeLvot.dataset.class = cls;
    lv.box.dataset.class = cls;
    lv.marker.style.left = pct(g);
    lv.rest.style.left = pct(rest);
    lv.rest.title = `${T.restMark}: ${rest} mmHg`;
    Object.entries({ 'aria-valuemin': 0, 'aria-valuemax': GAUGE_MAX, 'aria-valuenow': g }).forEach(([k, v]) => lv.gauge.setAttribute(k, String(v)));
    lv.reading.textContent = T.lvotReading(g, T.lvotClass[cls], T.lvotCtx[ctx]);
    lv.gauge.setAttribute('aria-label', lv.reading.textContent);
    const sam = samGeometry(r.lvotGradient);
    lv.samLeaflet.setAttribute('d', sam.leaflet);
    Object.entries(sam.gapLine).forEach(([k, v]) => lv.samGap.setAttribute(k, v.toFixed(1)));
    lv.samSeptumText.textContent = T.samSeptum;
    lv.samLeafletText.textContent = T.samLeaflet;
    lv.samCaption.textContent = T.samCaption;
    lv.svg.setAttribute('aria-label', T.samCaption);
  }

  function renderAll() {
    const T = TEXT[lang];
    element.lang = lang;
    for (const node of element.querySelectorAll('[data-k]')) node.textContent = T[node.dataset.k];
    select.setAttribute('aria-label', T.finding);
    canvas.setAttribute('aria-label', T.canvas);
    refs.audioLabel.title = T.soundNote;
    renderFindingOptions();
    renderTable();
    renderManeuvers();
    renderCard();
    renderAreas();
    renderAxes();
    ui.key = '';
  }

  function drawCanvas(cs, st) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 40 || h < 40) return;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    const { bpm } = st.input;
    const key = [memo.key, state.labels, lang, w, h, dpr].join('|');
    if (key !== cache.key) {
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
      const lctx = layer.getContext('2d');
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const strip = sampleHeardStrip(st, { columns: stripGeometry(w, h).n });
      cache = { key, g: paintStrip(lctx, { w, h, bpm, lang, pitch: finding().pitch, strip, labels: state.labels }) };
      // Text equivalent for readers who do not see the picture: the caption, then what this strip shows.
      canvas.setAttribute('aria-label', `${TEXT[lang].canvas}. ${stripSummary(strip, { lang, bpm })}`);
    }
    if (canvas.width !== layer.width || canvas.height !== layer.height) { canvas.width = layer.width; canvas.height = layer.height; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(layer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const phase = Number.isFinite(cs.phase) ? ((cs.phase % 1) + 1) % 1 : 0;
    const cx = cache.g.left + phaseToTime(phase, bpm) * cache.g.beatW;   // cursor on the first beat
    Object.assign(ctx, { strokeStyle: COLORS.cursor, lineWidth: 1.3 });
    ctx.beginPath(); ctx.moveTo(cx, cache.g.top - 4); ctx.lineTo(cx, h - 3); ctx.stroke();
  }

  /** Redraw; cheap per tick (cached layer + cursor); resamples only when inputs change. */
  function draw(cycleState) {
    if (destroyed) return;
    const cs = cycleState || getCycleState() || {};
    lastCycle = cs;
    const level = quantizeLevel(currentLevel());
    const st = stateAt(level, cs);
    updateProgress();
    updateLevelUi(level, st);
    drawCanvas(cs, st);
    neck.draw(cs);
  }

  function animating() {
    return state.autoplay && state.maneuverId !== DEFAULT_MANEUVER && elapsed() <= maneuverStage(state.maneuverId, 0).total + 0.1;
  }
  function loop() {
    rafId = 0;
    if (destroyed) return;
    draw();
    if (animating()) rafId = requestAnimationFrame(loop);
  }
  function startLoop() {
    if (!rafId && typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(loop);
  }

  function applyManeuver(id, autoplay) {
    state.maneuverId = id;
    state.autoplay = Boolean(autoplay) && id !== DEFAULT_MANEUVER;
    state.startMs = now();
    renderManeuvers();
    draw();
    if (state.autoplay) startLoop();
  }

  function applyFinding(id) {
    // The stethoscope goes to where the finding is best heard, with the chest piece that suits it.
    state.findingId = id;
    state.areaId = FINDINGS[id].area;
    state.piece = bestPiece(id);
    select.value = state.concealed ? '' : id;
    renderTable();
    renderCard();
    renderAreas();
    renderAxes();
    ui.key = '';
    draw();
  }

  on(select, 'change', () => {
    if (!FINDINGS[select.value]) { select.value = state.findingId; return; }
    applyFinding(select.value);
    onFindingChange?.(state.findingId);
    // The finding's own area becomes the focus, in the panel and on the 3D chest.
    onAreaFocus?.(state.areaId);
  });
  const startFromEvent = event => {
    const id = event.target.closest('[data-maneuver]')?.dataset.maneuver;
    if (!MANEUVERS[id]) return;
    applyManeuver(id, true);
    onManeuverChange?.(id);
  };
  on(refs.maneuvers, 'click', startFromEvent);
  on(refs.table, 'click', startFromEvent);
  function applyAxis(axis, value) {
    if (!AXES[axis] || !Object.hasOwn(AXES[axis], value)) return false;
    state[axis] = value;
    renderAxes();
    draw();
    return true;
  }
  /** A choice made by hand wins over a running maneuver that fixes the same axis: the maneuver ends. */
  function chooseAxis(axis, value) {
    if (!applyAxis(axis, value)) return;
    if (!stateAt(1, lastCycle).warnings.some(w => w.axis === axis && w.code === 'overridden')) return;
    applyManeuver(DEFAULT_MANEUVER, false);
    onManeuverChange?.(DEFAULT_MANEUVER);
  }
  function applyArea(id) {
    state.areaId = id;
    renderAreas();
    draw();
  }
  function syncAudio(enabled) {
    refs.audioBox.checked = enabled;
    refs.audioNote.hidden = !enabled;
    refs.volumeLabel.hidden = !enabled;
    return enabled;
  }
  on(refs.bedside, 'click', event => {
    const choice = event.target.closest('[data-axis]');
    if (choice) { chooseAxis(choice.dataset.axis, choice.dataset.value); return; }
    const id = event.target.closest('[data-area]')?.dataset.area;
    if (!Object.hasOwn(LISTENING_SITES, id ?? '')) return;
    applyArea(id);
    onAreaFocus?.(id);
  });
  on(refs.audioBox, 'change', () => syncAudio(audio.setEnabled(refs.audioBox.checked)));
  on(refs.volume, 'input', () => audio.setVolume(Number(refs.volume.value)));
  on(refs.labelsBox, 'change', () => { state.labels = refs.labelsBox.checked; draw(); });
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => draw()) : null;
  observer?.observe(canvasWrap);

  const panel = {
    element,
    draw,
    setLanguage(next) { lang = normLang(next); renderAll(); draw(); },
    setFinding(id) {
      if (!FINDINGS[id]) return false;
      applyFinding(id);
      return true;
    },
    getFinding: () => state.findingId,
    getArea: () => state.areaId,
    setManeuver(id, { autoplay = true } = {}) {
      if (!MANEUVERS[id]) return false;
      applyManeuver(id, autoplay);
      return true;
    },
    getManeuver: () => state.maneuverId,
    setArea(areaId) {
      if (areaId != null && !Object.hasOwn(LISTENING_SITES, areaId)) return false;
      applyArea(areaId ?? null);
      return true;
    },
    /** Chest piece ('diaphragm' | 'bell'), position or breathing (ids of exam-bedside.js). */
    setPiece: value => applyAxis('piece', value),
    setPosition: value => applyAxis('position', value),
    setRespiration: value => applyAxis('respiration', value),
    /** Test yourself: hide everything that names the lesion (list, card, response table, LVOT gauge). */
    setConcealed(value) {
      if (state.concealed === Boolean(value)) return;
      state.concealed = Boolean(value);
      element.classList.toggle('is-concealed', state.concealed);
      renderAll();
      if (!state.concealed) select.value = state.findingId;
      draw();
    },
    /** The examination state last drawn (exam-state.js). */
    getState: () => memo.st,
    getBedside: () => ({ areaId: state.areaId, piece: state.piece, position: state.position, respiration: state.respiration }),
    setHint(text) { refs.hint.textContent = text || ''; refs.hint.hidden = !text; },
    /** Show the auscultation (areas) or the maneuvers (buttons, gauge, table) section. */
    setSection(id) {
      const section = id === 'maneuvers' ? 'maneuvers' : 'auscultation';
      for (const [key, nodes] of Object.entries(refs.groups)) for (const node of nodes) node.hidden = key !== section;
      return section;
    },
    setAudioEnabled(enabled) {
      return syncAudio(audio.setEnabled(Boolean(enabled)));
    },
    destroy() {
      destroyed = true;
      if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      rafId = 0;
      ac.abort();
      observer?.disconnect();
      audio.destroy();
      root.textContent = '';
    }
  };

  state.areaId = finding().area;
  state.piece = bestPiece(state.findingId);
  renderAll();
  draw();
  return panel;
}
