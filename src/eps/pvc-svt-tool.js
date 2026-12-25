import { PVC_CASES, PVC_CASE_IDS, PVC_RANGE, HIS_WINDOW, pvcTimeline, pvcReading, pvcScan, preexcitationIndex } from './pvc-svt-model.js';
import { PVC_TEXT, PVC_LINKS } from './pvc-svt-text.js';
import { renderMiniEgm, domKit } from './ep-mini-egm.js';

/*
 * PVC-during-SVT workbench: pick a tachycardia, move one RV apex PVC relative
 * to the expected His, and read the next atrial activation on the recording and
 * on a scan of every timing. Logic: pvc-svt-model.js.
 */
const PRESETS = Object.freeze({ late: 20, hr: -25, early: -70 });
const NS = 'http://www.w3.org/2000/svg';

export function createPvcSvtTool(doc, getLang = () => 'tr') {
  const { el, svg, button, list, links } = domKit(doc);
  const T = () => PVC_TEXT[getLang() === 'en' ? 'en' : 'tr'];
  const state = { caseId: 'ortSeptal', s: -25 };
  const root = el('section', 'ep-bench', { 'data-pvc': '' });
  const title = el('h4'), intro = el('p', 'amap-note');
  const how = el('details', 'ep-bench-how'), howSummary = el('summary'), howList = el('ul');
  how.append(howSummary, howList);
  const caseRow = el('div', 'amap-toggles');
  const caseButtons = new Map(PVC_CASE_IDS.map((id) => {
    const b = button('amap-toggle', { 'data-pvc-case': id }, () => { state.caseId = id; render(); });
    caseRow.append(b); return [id, b];
  }));
  const slider = el('label', 'amap-field ep-bench-slider');
  const sName = el('span'), sOut = el('output', '', { 'data-pvc-s-out': '' });
  const sIn = el('input', '', { type: 'range', min: String(PVC_RANGE[0]), max: String(PVC_RANGE[1]), step: '1', 'data-pvc-s': '' });
  sIn.addEventListener('input', () => { state.s = Number(sIn.value); render(); });
  slider.append(sName, sIn, sOut);
  const zone = el('p', 'ep-bench-window', { 'data-pvc-zone': '' });
  const presetRow = el('div', 'amap-toggles');
  const presetButtons = new Map(Object.entries(PRESETS).map(([id, s]) => {
    const b = button('amap-toggle', { 'data-pvc-preset': id }, () => { state.s = s; render(); });
    presetRow.append(b); return [id, b];
  }));
  const recording = svg('mini-egm', { 'data-pvc-egm': '' });
  const caption = el('p', 'amap-note');
  const layout = el('div', 'ep-bench-layout');
  const readout = el('dl', 'amap-readout', { 'data-pvc-readout': '' });
  const side = el('div', 'ep-bench-side');
  const reading = el('p', 'svt-verdict', { role: 'status', 'data-pvc-reading': '' });
  const proves = el('p', 'amap-note', { 'data-pvc-proves': '' });
  const truth = el('p', 'amap-note', { 'data-pvc-truth': '' });
  side.append(reading, proves, truth);
  layout.append(readout, side);
  const scanTitle = el('h5'), scan = svg('ep-bench-figure', { viewBox: '0 0 760 210', 'data-pvc-scan': '' }), scanNote = el('p', 'amap-note');
  const pitTitle = el('h5'), pitList = el('ul', 'ep-bench-pitfalls', { 'data-pvc-pitfalls': '' });
  const source = el('p', 'amap-source');
  root.append(title, intro, how, caseRow, slider, presetRow, zone, recording, caption, layout, scanTitle, scan, scanNote, pitTitle, pitList, source);

  const s = (tag, attrs = {}, text) => {
    const n = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  function drawScan(t) {
    const points = pvcScan(state.caseId);
    const X = (v) => 60 + ((v - PVC_RANGE[0]) / (PVC_RANGE[1] - PVC_RANGE[0])) * 680;
    const Y = (v) => 105 - Math.max(-80, Math.min(80, v)) * 0.9;
    scan.replaceChildren(s('title', {}, t.scanTitle),
      s('rect', { x: X(-HIS_WINDOW), y: 14, width: X(PVC_RANGE[1]) - X(-HIS_WINDOW), height: 180, class: 'ep-scan-hr' }),
      s('text', { x: (X(-HIS_WINDOW) + X(PVC_RANGE[1])) / 2, y: 26, class: 'ep-scan-label' }, t.hisBand),
      s('line', { x1: 60, y1: 105, x2: 740, y2: 105, class: 'ep-scan-axis' }));
    for (let v = -150; v <= 40; v += 50) scan.append(s('text', { x: X(v), y: 204, class: 'ep-scan-tick' }, String(v)));
    for (const p of points) {
      if (!p.value && p.outcome !== 'terminateNoA') continue;
      const h = p.outcome === 'terminateNoA' ? 70 : p.value;
      scan.append(s('rect', { x: X(p.s) - 3, y: Math.min(Y(h), 105), width: 6, height: Math.abs(Y(h) - 105) || 1, class: `ep-scan-bar ${p.outcome}`, 'data-s': String(p.s) }));
    }
    scan.append(s('line', { x1: X(state.s), y1: 12, x2: X(state.s), y2: 196, class: 'ep-scan-cursor', 'data-pvc-cursor': String(state.s) }),
      s('text', { x: 400, y: 190, class: 'ep-scan-tick' }, t.scanAxis));
  }

  function render() {
    const t = T();
    const c = PVC_CASES[state.caseId];
    title.textContent = t.title; intro.textContent = t.intro; howSummary.textContent = t.howTitle; list(howList, t.how);
    for (const [id, b] of caseButtons) { b.textContent = t.cases[id]; b.setAttribute('aria-pressed', String(id === state.caseId)); }
    for (const [id, b] of presetButtons) { b.textContent = t.presets[id]; b.setAttribute('aria-pressed', String(PRESETS[id] === state.s)); }
    const tl = pvcTimeline(state.caseId, state.s);
    const e = tl.effect;
    sIn.value = String(state.s); sName.textContent = t.sLabel; sOut.textContent = t.sOut(state.s, e.coupling);
    zone.textContent = e.hisRefractory ? t.zone.hr : t.zone.early;
    zone.setAttribute('data-status', e.hisRefractory ? 'ok' : 'tooFast');
    renderMiniEgm(doc, recording, {
      title: t.recording, timeLabel: t.time, span: tl.span,
      channels: ['surf', 'atr', 'his', 'rva'].map((id) => ({ id, label: t.channels[id] })),
      events: tl.events,
      bands: [{ from: -HIS_WINDOW, to: 0, label: t.hisBand, tone: 'ok' }],
      markers: [{ t: 0, label: 'H' }],
      calipers: e.advance > 0 || e.delay > 0 ? [{ id: 'shift', ch: 'atr', from: Math.min(tl.marks.aExp, tl.marks.aNext), to: Math.max(tl.marks.aExp, tl.marks.aNext), label: t.change(e.advance, e.delay), active: true }] : []
    });
    recording.setAttribute('data-outcome', e.outcome);
    caption.textContent = t.recording;
    const pi = preexcitationIndex(state.caseId);
    const r = t.readout;
    const rows = [[r.coupling, `${e.coupling} ms`], [r.h1s2, `${e.h1s2} ms`], [r.change, t.change(e.advance, e.delay)], [r.a1a2, e.outcome === 'terminateNoA' ? '-' : `${e.a1a2} ms`], [r.outcome, t.outcomes[e.outcome]], [r.pi, pi ? `${pi.pi} ms` : t.noPi]];
    readout.replaceChildren(...rows.flatMap(([a, b]) => { const dt = el('dt'); dt.textContent = a; const dd = el('dd'); dd.textContent = b; return [dt, dd]; }));
    const rd = pvcReading(e);
    reading.textContent = t.readings[rd.key];
    reading.setAttribute('data-reading', rd.key);
    reading.setAttribute('data-state', rd.proves === 'nothing' ? 'open' : 'single');
    proves.textContent = t.proves[rd.proves];
    truth.textContent = `${t.truth}: ${t.truths[c.truth]}`;
    scanTitle.textContent = t.scanTitle; scanNote.textContent = t.scanNote;
    drawScan(t);
    const pits = ['sequence'];
    if (state.caseId === 'ortLeftLateral') pits.push('farPathway');
    if (state.caseId === 'avnrtNv') pits.push('bystanderNv');
    if (rd.key === 'hrAdvance') pits.push('bystanderAp');
    if (state.caseId === 'at') pits.push('atNone');
    pitTitle.textContent = t.pitfallsTitle;
    pitList.replaceChildren(...pits.map((p) => { const li = el('li', '', { 'data-pvc-pitfall': p }); li.textContent = t.pitfalls[p]; return li; }));
    links(source, t.source, PVC_LINKS);
  }
  render();
  return { element: root, render, getState: () => ({ ...state }), set(patch) { Object.assign(state, patch); render(); } };
}
