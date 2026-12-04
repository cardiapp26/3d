/*
 * LAO view of the right atrium for the live EP laboratory (ep-live-panel.js): the tricuspid
 * annulus en face with the SVC, IVC, crista terminalis, Eustachian ridge, CS ostium and the HRA,
 * His and CS catheters. During typical flutter the wavefront circles the annulus with its wake,
 * coloured by the limb of the circuit it is in, and lead II beside it is drawn in the same
 * colours (ep-flutter-circuit.js gives the timing), so each part of the F wave shows where the
 * front was. Without a flutter cycle the latest atrial activation is shown at its origin.
 * Frozen strips can replay the last cycles slowly. A reset curve (Handbook 3.4) plots the return
 * cycle of a single extrastimulus against its coupling for the latest atrial pacing site.
 * While the front circles the ring a dashed line along the crista terminalis marks the functional
 * block where the ascending and descending fronts collide (Handbook 3.3A); it is gone in sinus or
 * paced rhythm. A left atrial (perimitral) flutter is not drawn on this ring: the view says so.
 * The CTI line box (Handbook 8.6A) builds the isthmus line site by site during proximal CS pacing:
 * the ABL d electrogram at each stop, the Halo sequence that flips when the last gap closes, then
 * the prompt to pace the low lateral RA; the live block check names the directions shown.
 * Colours live in style.css.
 */
import { CIRCUIT_SEGMENTS, CIRCUIT_SITES, LESION_ANGLE, isRingCircuit, circuitClock, circuitAngle, lastActivation, leadIiTrace, entrainmentAt, blockCheck, pacedSpread, schematicFWave, resetCurve, ppiExtraAt } from './ep-flutter-circuit.js';
import { blockDirections, CTI_LINE, ablEgmAt, HALO_BIPOLES, haloCsPacing, haloOrder, ctiLineStart, ctiLineStep, ctiLineVerdict } from './ep-flutter-circuit.js';

const NS = 'http://www.w3.org/2000/svg';
const MAP = Object.freeze({ w: 300, h: 236, cx: 150, cy: 118, squash: 0.86, rTa: 44, rIn: 52, rMid: 67, rOut: 82 });
const TRACE = Object.freeze({ w: 300, h: 96, mid: 50, mvPx: 120, pad: 6 });
const WAKE = Object.freeze({ share: 0.55, pieces: 28 });     // wake: the part of the cycle behind the front
const HIT_MS = 30;                                           // catheter tip lit this long after its A
const PULSE_MS = 160;                                        // origin pulse of a non-flutter activation
const REPLAY = Object.freeze({ cycles: 2, rate: 0.12 });     // frozen replay: cycles shown, playback speed
// Teaching animation: counterclockwise cycles, then clockwise ones, slowed down; F wave in mV.
const DEMO = Object.freeze({ tcl: 240, cycles: 4, rate: 0.22, fMv: 0.22, blendMs: 90 });
const SPOTS = Object.freeze({ sinus: [330, 100], hra: [CIRCUIT_SITES.hra, MAP.rOut - 4], cs: [CIRCUIT_SITES.csOs, 94], cti: [CIRCUIT_SITES.cti, MAP.rMid], septal: [70, MAP.rIn + 6], left: [60, 128] });
// CS pacing sites on the CS catheter (proximal 9-10 at the ostium); entrainment drawing sizes.
const CS_SITE_INDEX = Object.freeze({ 'cs-prox': 0, 'cs-78': 1, 'cs-56': 2, 'cs-34': 3, 'cs-dist': 4 });
const ENTRAIN = Object.freeze({ wake: 0.3, pulseMs: 90, collideR: 16, collideMs: 70 });
const CS_PATH = Object.freeze([[150, 94], [128, 112], [102, 122], [76, 126], [56, 128]]);
// Reset curve plot: frame, axis padding and the zone of each point (classes from the ring's palette).
const RESET = Object.freeze({ w: 300, h: 120, left: 34, right: 8, top: 16, bottom: 22 });
const RESET_CLASS = Object.freeze({ reset: 'ep-circ-pen seg-roof', late: 'ep-circ-pen seg-cti' });
// Functional block along the crista (inside its anatomical line): arc, radius and look (no style.css rule).
const CRISTA_BLOCK = Object.freeze({ from: 314, to: 218, r: 89, stroke: '#f2f6ff', dash: '5 4' });
// CTI line box: sites along the line (annulus inside, IVC outside), the open-site look, Halo ladder and EGM frames.
const LINE = Object.freeze({ r0: MAP.rIn - 3, r1: MAP.rOut + 9, open: '#7d8ba0' });
const HALO_PLOT = Object.freeze({ w: 300, h: 100, left: 62, right: 10, top: 16, row: 15, from: 60, to: 140 });
const EGM_PLOT = Object.freeze({ w: 300, h: 40, mid: 24, amp: 15 });
const HALO_NAME = Object.freeze({ 'halo-12': 'Halo 1-2', 'halo-56': 'Halo 5-6', 'halo-910': 'Halo 9-10', 'halo-1314': 'Halo 13-14', 'halo-1718': 'Halo 17-18' });
const nextFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : 0);
const cancelFrame = (id) => { if (id && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); };

/** Point at a clock angle (degrees, 0 = 12 o'clock, clockwise) and radius on the map. */
const at = (deg, r) => {
  const a = (deg * Math.PI) / 180;
  return [MAP.cx + r * Math.sin(a), MAP.cy - r * Math.cos(a) * MAP.squash];
};
const fmt = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
/** Points of an arc from angle a to b (either direction) at radius r. */
function arc(a, b, r, step = 3) {
  const n = Math.max(2, Math.ceil(Math.abs(b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n, r));
}

/**
 * @param {Document} doc
 * @param {{ text: () => object }} opts text: the current language's `circuit` texts (ep-live-text.js)
 */
export function createFlutterView(doc, { text }) {
  const svg = (tag, attrs = {}, parent = null) => {
    const n = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (parent) parent.append(n);
    return n;
  };
  const html = (tag, cls = '', attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    return n;
  };

  const element = html('section', 'ep-live-circuit', { 'data-ep-live-circuit-view': '' });
  const head = html('div', 'ep-circ-head');
  const title = html('h4', 'ep-circ-title');
  const replayBtn = html('button', 'ep-circ-replay', { type: 'button', 'data-ep-live-circuit-replay': '' });
  const demoBtn = html('button', 'ep-circ-replay ep-circ-demo', { type: 'button', 'data-ep-live-circuit-demo': '' });
  const resetBtn = html('button', 'ep-circ-replay', { type: 'button', 'data-ep-live-circuit-reset': '', 'aria-pressed': 'false' });
  const lineBtn = html('button', 'ep-circ-replay', { type: 'button', 'data-ep-live-circuit-line': '', 'aria-pressed': 'false' });
  head.append(title, demoBtn, resetBtn, lineBtn, replayBtn);
  const side = html('div', 'ep-circ-side');
  const front = html('p', 'ep-circ-front', { 'data-ep-live-circuit-front': '' });
  const entrainLine = html('p', 'ep-circ-entrain', { 'data-ep-live-circuit-entrain': '', 'aria-live': 'polite' });
  const legend = html('ul', 'ep-circ-legend');
  const note = html('p', 'ep-circ-note');
  const resetBox = html('div', 'ep-circ-resetbox', { 'data-ep-live-circuit-reset-box': '' });
  const resetTitle = html('p', 'ep-circ-note');
  const resetSummary = html('p', 'ep-circ-note', { 'data-ep-live-circuit-reset-summary': '' });
  const resetNote = html('p', 'ep-circ-note');
  resetBox.hidden = true;
  const lineBox = html('div', 'ep-circ-resetbox', { 'data-ep-live-circuit-line-box': '' });
  const lineTitle = html('p', 'ep-circ-note');
  const lineEgm = html('p', 'ep-circ-note', { 'data-ep-live-cti-egm': '' });
  const lineMoves = html('div', 'ep-circ-head');
  const moveBtns = Object.fromEntries(['advance', 'withdraw', 'rf', 'lra', 'restart'].map((k) => [k, html('button', 'ep-circ-replay', { type: 'button', 'data-ep-live-cti': k })]));
  lineMoves.append(...Object.values(moveBtns));
  const lineStatus = html('p', 'ep-circ-entrain', { 'data-ep-live-cti-status': '', 'aria-live': 'polite' });
  const lineNote = html('p', 'ep-circ-note');
  lineBox.hidden = true;
  const body = html('div', 'ep-circ-body');
  element.append(head, body);
  element.hidden = true;       // the panel shows it; the drawing is built the first time it is visible

  // ---- Static anatomy (built once, on first show) ----
  let parts = null;
  function build() {
    if (parts) return parts;
    const map = svg('svg', { viewBox: `0 0 ${MAP.w} ${MAP.h}`, class: 'ep-circ-map', role: 'img' });
    const trace = svg('svg', { viewBox: `0 0 ${TRACE.w} ${TRACE.h}`, class: 'ep-circ-trace', role: 'img' });
    const resetPlot = svg('svg', { viewBox: `0 0 ${RESET.w} ${RESET.h}`, class: 'ep-circ-trace', role: 'img' });
    resetBox.append(resetTitle, resetPlot, resetSummary, resetNote);
    const egmPlot = svg('svg', { viewBox: `0 0 ${EGM_PLOT.w} ${EGM_PLOT.h}`, class: 'ep-circ-trace', role: 'img' });
    const haloPlot = svg('svg', { viewBox: `0 0 ${HALO_PLOT.w} ${HALO_PLOT.h}`, class: 'ep-circ-trace', role: 'img', 'data-ep-live-cti-halo': '' });
    lineBox.append(lineTitle, lineEgm, egmPlot, lineMoves, haloPlot, lineStatus, lineNote);
    side.append(trace, front, entrainLine, resetBox, lineBox, legend, note);
    body.append(map, side);
    const labels = {};
    const label = (key, [x, y], cls = 'ep-circ-label', anchor = 'middle') => { labels[key] = svg('text', { x: x.toFixed(1), y: y.toFixed(1), class: cls, 'text-anchor': anchor }, map); };
    // Opened right atrium: the cut wall around the chamber, the caval veins as tubes.
    const tube = (deg, w) => { const [x0, y0] = at(deg, 96), [x1, y1] = at(deg, 132); svg('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'ep-circ-tube', 'stroke-width': w }, map); };
    tube(332, 26); tube(204, 28);
    svg('ellipse', { cx: MAP.cx, cy: MAP.cy, rx: MAP.rOut + 13, ry: (MAP.rOut + 13) * MAP.squash, class: 'ep-circ-wall' }, map);
    svg('ellipse', { cx: MAP.cx, cy: MAP.cy, rx: MAP.rOut + 4, ry: (MAP.rOut + 4) * MAP.squash, class: 'ep-circ-endo' }, map);
    svg('ellipse', { cx: MAP.cx, cy: MAP.cy, rx: MAP.rMid, ry: MAP.rMid * MAP.squash, class: 'ep-circ-corridor', 'stroke-width': MAP.rOut - MAP.rIn }, map);
    for (const s of CIRCUIT_SEGMENTS) svg('polyline', { points: fmt(arc(s.from, s.to, MAP.rMid)), class: `ep-circ-limb seg-${s.id}` }, map);
    svg('ellipse', { cx: MAP.cx, cy: MAP.cy, rx: MAP.rTa, ry: MAP.rTa * MAP.squash, class: 'ep-circ-ta' }, map);
    // Tricuspid leaflets (septal, anterior, posterior) meeting in the middle.
    for (const deg of [70, 320, 200]) { const [x, y] = at(deg, MAP.rTa - 2); svg('line', { x1: MAP.cx, y1: MAP.cy, x2: x, y2: y, class: 'ep-circ-leaflet' }, map); }
    label('ta', [MAP.cx, MAP.cy + 4], 'ep-circ-label ep-circ-label-ta');
    const vessel = (deg, r, rad, key) => { const [x, y] = at(deg, r); svg('circle', { cx: x, cy: y, r: rad, class: 'ep-circ-vessel' }, map); label(key, [x, y + 3.5]); };
    vessel(332, 104, 14, 'svc');
    vessel(204, 106, 15, 'ivc');
    svg('polyline', { points: fmt(arc(318, 214, 96)), class: 'ep-circ-barrier' }, map);
    label('kt', at(266, 108));
    const cristaBlock = svg('polyline', { points: fmt(arc(CRISTA_BLOCK.from, CRISTA_BLOCK.to, CRISTA_BLOCK.r)), class: 'ep-circ-crista-block', fill: 'none', stroke: CRISTA_BLOCK.stroke, 'stroke-width': 2, 'stroke-dasharray': CRISTA_BLOCK.dash, 'stroke-linecap': 'round', 'data-ep-live-circuit-crista': '' }, map);
    const cristaTitle = svg('title', {}, cristaBlock);
    cristaBlock.style.display = 'none';
    svg('polyline', { points: fmt(arc(194, 158, 95)), class: 'ep-circ-barrier' }, map);
    label('es', at(176, 110));
    const [ox, oy] = at(CIRCUIT_SITES.csOs, 94);
    svg('ellipse', { cx: ox, cy: oy, rx: 6, ry: 4.5, class: 'ep-circ-os' }, map);
    // Catheters: CS from its ostium around the mitral side, His across the septum, HRA on the lateral wall.
    svg('polyline', { points: fmt(CS_PATH.map(([a, r]) => at(a, r))), class: 'ep-circ-cath' }, map);
    const csDots = ['cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12'].map((ch, i) => [ch, svg('circle', { cx: at(...CS_PATH[i])[0], cy: at(...CS_PATH[i])[1], r: 3, class: 'ep-circ-tip' }, map)]);
    label('cs', at(92, 138));
    const [hx, hy] = at(CIRCUIT_SITES.his, MAP.rIn + 4), [hx0, hy0] = at(CIRCUIT_SITES.his, 134);
    svg('line', { x1: hx0, y1: hy0, x2: hx, y2: hy, class: 'ep-circ-cath' }, map);
    const hisTip = svg('circle', { cx: hx, cy: hy, r: 3.5, class: 'ep-circ-tip' }, map);
    label('his', at(CIRCUIT_SITES.his + 8, 126), 'ep-circ-label', 'start');
    const [rx, ry] = at(CIRCUIT_SITES.hra, MAP.rOut - 4), [rx0, ry0] = at(CIRCUIT_SITES.hra + 22, 136);
    svg('line', { x1: rx0, y1: ry0, x2: rx, y2: ry, class: 'ep-circ-cath' }, map);
    const hraTip = svg('circle', { cx: rx, cy: ry, r: 3.5, class: 'ep-circ-tip' }, map);
    label('hra', at(CIRCUIT_SITES.hra + 26, 128), 'ep-circ-label', 'end');
    // Ablation catheter up from the IVC to the mid isthmus (ABL d: the CTI pacing site).
    const [ax, ay] = at(CIRCUIT_SITES.cti, MAP.rMid), [ax0, ay0] = at(212, 140);
    svg('line', { x1: ax0, y1: ay0, x2: ax, y2: ay, class: 'ep-circ-cath ep-circ-abl' }, map);
    const ablTip = svg('circle', { cx: ax, cy: ay, r: 3.5, class: 'ep-circ-tip' }, map);
    label('abl', at(218, 132), 'ep-circ-label', 'end');
    label('septal', [MAP.w - 6, 14], 'ep-circ-side-label', 'end');
    label('lateral', [6, 14], 'ep-circ-side-label', 'start');
    label('lao', [6, MAP.h - 6], 'ep-circ-side-label', 'start');
    // Direction chevrons: counterclockwise (typical) and clockwise sets, one shown at a time.
    const arrows = { ccw: svg('g', { class: 'ep-circ-arrows' }, map), cw: svg('g', { class: 'ep-circ-arrows' }, map) };
    for (const [key, step] of [['ccw', -6], ['cw', 6]]) {
      for (const deg of [105, 8, 268, 172]) {
        const [x, y] = at(deg, MAP.rMid), [x2, y2] = at(deg + step, MAP.rMid);
        const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
        svg('path', { d: 'M-4,-4 L4,0 L-4,4', transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})`, class: 'ep-circ-arrow' }, arrows[key]);
      }
    }
    // The isthmus line: grows from the annulus towards the IVC while RF is on.
    const lesion = svg('line', { class: 'ep-circ-lesion' }, map);
    const lesionMark = svg('text', { class: 'ep-circ-label ep-circ-lesion-label', 'text-anchor': 'middle' }, map);
    const lineG = svg('g', { 'data-ep-live-cti-line': '' }, map);
    const live = svg('g', { class: 'ep-circ-live' }, map);
    parts = { map, trace, resetPlot, egmPlot, haloPlot, lineG, labels, arrows, lesion, lesionMark, live, cristaBlock, cristaTitle, tips: [['his-d', hisTip], ['hra', hraTip], ['abl-d', ablTip], ...csDots] };
    applyText();
    return parts;
  }

  // ---- State ----
  let props = null;            // last update: { events, t, running, tcl }
  let replay = null;           // { to, t, last, raf }: replayed time, its end and the frame
  let shown = { active: false, segment: null, angle: null, origin: null, spot: null };
  let frontText = '';
  let entrainText = '';
  let entrainNow = null;       // entrainment at the painted time (ep-flutter-circuit.js entrainmentAt)
  let blockNow = null;         // block check at the painted time
  let blockText = '';
  let demo = null;             // teaching animation: { t (ms of circuit time), last, raf }
  let resetOn = false;         // reset curve shown
  let resetSite = 'hra';       // its site: the latest atrial pacing site during flutter
  let resetShown = null;       // what the plot shows (test hook)
  let lineOn = false;          // CTI line box shown
  let lineSt = ctiLineStart(); // the line being built (ep-flutter-circuit.js ctiLineStep)
  let checks = {};             // latest live block check from each side, while the isthmus state holds
  let checksBlock = null;      // the isthmus state those checks belong to
  let dirsNow = null;          // block directions shown by those checks

  /** A front's wake: where it was over the last `span` ms, fading backwards (dir -1: an antidromic front). */
  function drawWake(live, phase, tcl, span, cls, dir = 1, way = 'ccw') {
    const pieces = Math.max(2, Math.round((WAKE.pieces * span) / (tcl * WAKE.share)));
    const dt = span / pieces;
    for (let k = pieces; k >= 1; k--) {
      const a = circuitAngle(phase - dir * k * dt, tcl, way), b = circuitAngle(phase - dir * (k - 1) * dt, tcl, way);
      const [x1, y1] = at(a.angle, MAP.rMid), [x2, y2] = at(b.angle, MAP.rMid);
      svg('line', { x1, y1, x2, y2, class: `${cls(b)}`, opacity: (1 - k / (pieces + 1)).toFixed(2) }, live);
    }
  }
  function drawHead(live, angle, cls, mark = false) {
    const [x, y] = at(angle, MAP.rMid);
    svg('circle', { cx: x, cy: y, r: 11, class: `ep-circ-glow ${cls}` }, live);
    svg('circle', { cx: x, cy: y, r: 5.5, class: `ep-circ-head ${cls}`, ...(mark ? { 'data-ep-live-circuit-head': '' } : {}) }, live);
  }
  /** Paced fronts during entrainment, their collisions and the route in from the left atrium. */
  function drawEntrainment(live, ent, tcl) {
    const site = SPOTS[ent.site === 'hra' ? 'hra' : ent.site === 'cti' ? 'cti' : 'cs'];
    const spot = CS_SITE_INDEX[ent.site] != null ? CS_PATH[CS_SITE_INDEX[ent.site]] : site;
    if (ent.stimAge < ENTRAIN.pulseMs) {
      const [x, y] = at(...spot), p = ent.stimAge / ENTRAIN.pulseMs;
      svg('circle', { cx: x, cy: y, r: (5 + 16 * p).toFixed(1), class: 'ep-circ-pulse', opacity: (1 - p).toFixed(2) }, live);
    }
    if (ent.path != null) {
      // Along the CS catheter from the paced bipole to the ostium.
      const i = CS_SITE_INDEX[ent.site], f = i * (1 - ent.path), k = Math.floor(f), w = f - k;
      const a = CS_PATH[k], b = CS_PATH[Math.min(k + 1, CS_PATH.length - 1)];
      const [x, y] = at(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w);
      svg('circle', { cx: x, cy: y, r: 5, class: 'ep-circ-head ep-circ-paced' }, live);
    }
    for (const fr of ent.fronts) {
      const span = Math.min(tcl * ENTRAIN.wake, fr.age);
      if (fr.kind === 'anti') {
        drawWake(live, fr.phase, tcl, span, () => 'ep-circ-wake ep-circ-anti', -1);
        drawHead(live, fr.angle, 'ep-circ-anti');
      } else {
        drawWake(live, fr.phase, tcl, span, (b) => `ep-circ-wake seg-${b.segment}`);
        drawHead(live, fr.angle, `seg-${fr.segment}`, fr.kind !== 'flutter');
      }
    }
    for (const c of ent.collisions) {
      const [x, y] = at(c.angle, MAP.rMid), p = Math.min(1, c.age / ENTRAIN.collideMs);
      svg('circle', { cx: x, cy: y, r: (6 + ENTRAIN.collideR * p).toFixed(1), class: 'ep-circ-collide', opacity: (1 - p).toFixed(2) }, live);
    }
  }

  /** Functional block along the crista: drawn only while a front circles the ring. */
  function showCristaBlock(on) {
    parts.cristaBlock.style.display = on ? '' : 'none';
    shown = { ...shown, cristaBlock: on };
  }

  /** The isthmus line: its length follows the RF time; complete once the lesion is made. */
  function drawLesion() {
    const { lesion, lesionMark } = parts;
    const progress = props.lesion?.progress ?? 0;
    lesion.style.display = progress > 0 ? '' : 'none';
    lesionMark.textContent = props.lesion?.done ? text().labels.lesion : '';
    if (progress <= 0) return;
    const r0 = MAP.rIn - 3, r1 = r0 + (MAP.rOut - MAP.rIn + 12) * Math.min(1, progress);
    const [x0, y0] = at(LESION_ANGLE, r0), [x1, y1] = at(LESION_ANGLE, r1), [lx, ly] = at(LESION_ANGLE, MAP.rTa - 8);
    Object.entries({ x1: x0, y1: y0, x2: x1, y2: y1 }).forEach(([k, v]) => lesion.setAttribute(k, v.toFixed(1)));
    lesion.classList.toggle('is-done', Boolean(props.lesion?.done));
    lesionMark.setAttribute('x', lx.toFixed(1)); lesionMark.setAttribute('y', ly.toFixed(1));
  }

  function drawMap(clock, events, t) {
    const { live, arrows, tips } = parts;
    live.replaceChildren();
    const now = clock(t);
    const way = props.dir === 'cw' ? 'cw' : 'ccw';
    const showArrows = (on) => { arrows.ccw.style.display = on && way === 'ccw' ? '' : 'none'; arrows.cw.style.display = on && way === 'cw' ? '' : 'none'; };
    drawLesion();
    for (const [ch, dot] of tips) {
      const hit = (events[ch] || []).some((e) => e.type === 'A' && e.t <= t && t - e.t < HIT_MS);
      dot.classList.toggle('is-hit', hit);
    }
    if (now) {
      showArrows(true);
      drawWake(live, now.tau, now.tcl, now.tcl * WAKE.share, (b) => `ep-circ-wake seg-${b.segment}`, 1, now.dir);
      drawHead(live, now.angle, `seg-${now.segment}`, true);
      shown = { active: true, segment: now.segment, angle: Math.round(now.angle), origin: 'flutter', spot: 'circuit', entrain: summary(entrainNow) };
      showCristaBlock(true);
      return;
    }
    if (entrainNow && (entrainNow.fronts.length || entrainNow.path != null)) {
      showArrows(true);
      drawEntrainment(live, entrainNow, props.tcl || 240);
      const lead = entrainNow.fronts.filter((f) => f.kind === 'ortho').at(-1);
      shown = { active: false, segment: lead?.segment ?? null, angle: lead ? Math.round(lead.angle) : null, origin: entrainNow.site, spot: 'paced', entrain: summary(entrainNow) };
      showCristaBlock(false);
      return;
    }
    showArrows(false);
    const act = lastActivation(events, t);
    shown = { active: false, segment: null, angle: null, origin: act?.origin ?? null, spot: act?.spot ?? null, entrain: summary(entrainNow), block: blockNow, offRing: act?.origin === 'flutter' && !isRingCircuit(props.dir) };
    showCristaBlock(false);
    // Block check: the paced front goes round both ways and stops at a complete line.
    if (act && (act.spot === 'cs' || act.spot === 'cti') && (act.origin === 'cs-prox' || act.origin === 'cti')) {
      const fronts = pacedSpread(act.origin, t - act.t, { block: Boolean(props.ctiBlock) });
      for (const fr of fronts) {
        const [x, y] = at(fr.angle, MAP.rMid);
        if (fr.blocked) svg('path', { d: `M${x - 6},${y - 6} L${x + 6},${y + 6} M${x + 6},${y - 6} L${x - 6},${y + 6}`, class: 'ep-circ-block' }, live);
        else drawHead(live, fr.angle, 'ep-circ-anti');
      }
      if (fronts.length) return;
    }
    const spot = act && SPOTS[act.spot];
    if (!spot || t - act.t > PULSE_MS) return;
    const [x, y] = at(...spot), p = (t - act.t) / PULSE_MS;
    svg('circle', { cx: x, cy: y, r: (6 + 34 * p).toFixed(1), class: 'ep-circ-pulse', opacity: (1 - p).toFixed(2) }, live);
  }
  const summary = (ent) => (ent ? { site: ent.site, pcl: ent.pcl, fronts: ent.fronts.map((f) => f.kind), collisions: ent.collisions.length, ppi: ent.ppi, ppiTcl: ent.ppiTcl, verdict: ent.verdict, fusion: ent.fusion, pacing: ent.pacing } : null);

  function drawTrace(events, t, tcl) {
    const { trace } = parts;
    trace.replaceChildren();
    const span = (tcl || 240) * 2.5;
    const samples = leadIiTrace(events, t - span, t, 150, { tcl, ppiExtra: props.ppiExtra, dir: props.dir || 'ccw' });
    const x = (s) => TRACE.pad + ((s.t - (t - span)) / span) * (TRACE.w - 2 * TRACE.pad);
    const y = (v) => Math.min(TRACE.h - 2, Math.max(2, TRACE.mid - v * TRACE.mvPx));
    svg('line', { x1: TRACE.pad, y1: TRACE.mid, x2: TRACE.w - TRACE.pad, y2: TRACE.mid, class: 'ep-circ-base' }, trace);
    svg('polyline', { points: fmt(samples.map((s) => [x(s), y(s.full)])), class: 'ep-circ-full' }, trace);
    // The F wave alone, cut where the front changes limb.
    let run = [];
    const flush = (seg) => { if (run.length > 1 && seg) svg('polyline', { points: fmt(run), class: `ep-circ-f seg-${seg}` }, trace); };
    samples.forEach((s, i) => {
      const prev = samples[i - 1];
      if (prev && prev.segment !== s.segment) { run.push([x(s), y(s.f)]); flush(prev.segment); run = []; }
      run.push([x(s), y(s.f)]);
    });
    flush(samples[samples.length - 1].segment);
    const last = samples[samples.length - 1];
    if (last.segment) svg('circle', { cx: x(last), cy: y(last.f), r: 3.5, class: `ep-circ-pen seg-${last.segment}` }, trace);
    const tx = text();
    svg('text', { x: TRACE.pad, y: 12, class: 'ep-circ-label', 'text-anchor': 'start' }, trace).textContent = tx.traceLabel;
  }

  /** Reset curve of the latest atrial pacing site: return cycle against coupling, the zones marked. */
  function drawReset() {
    const on = resetOn && Boolean(props?.ppiExtra);
    resetBox.hidden = !on;
    resetBtn.hidden = !props?.ppiExtra;
    if (!on) { resetShown = null; return; }
    const tx = text(), tcl = props.tcl || 240, extra = ppiExtraAt(props.ppiExtra, resetSite) ?? 0;
    const key = `${resetSite}|${tcl}|${extra}|${tx.resetBtn}`;
    if (resetShown?.key === key) return;
    const curve = resetCurve({ tcl, ppiExtra: extra });
    const plotted = curve.filter((r) => r.returnCycle != null);
    const x0 = curve[0].coupling, y0 = tcl - 10, y1 = Math.max(tcl + 10, ...plotted.map((r) => r.returnCycle + 10));
    const x = (c) => RESET.left + ((c - x0) / (tcl - x0)) * (RESET.w - RESET.left - RESET.right);
    const y = (v) => RESET.h - RESET.bottom - ((v - y0) / (y1 - y0)) * (RESET.h - RESET.top - RESET.bottom);
    const plot = parts.resetPlot, base = RESET.h - RESET.bottom;
    plot.replaceChildren();
    plot.setAttribute('aria-label', tx.resetTitle(tx.sites[resetSite] ?? resetSite));
    const textAt = (str, px, py, anchor = 'middle', cls = 'ep-circ-side-label') => { svg('text', { x: px.toFixed(1), y: py.toFixed(1), class: cls, 'text-anchor': anchor }, plot).textContent = str; };
    svg('line', { x1: RESET.left, y1: base, x2: RESET.w - RESET.right, y2: base, class: 'ep-circ-base' }, plot);
    svg('line', { x1: RESET.left, y1: RESET.top, x2: RESET.left, y2: base, class: 'ep-circ-base' }, plot);
    textAt(String(x0), x(x0), base + 10); textAt(String(tcl), x(tcl), base + 10); textAt(tx.resetAxes.x, (RESET.left + RESET.w) / 2, RESET.h - 2);
    textAt(String(Math.round(y0)), RESET.left - 3, y(y0) + 3, 'end'); textAt(String(Math.round(y1)), RESET.left - 3, y(y1) + 3, 'end'); svg('text', { x: 0, y: 0, class: 'ep-circ-side-label', 'text-anchor': 'middle', transform: `translate(8 ${(RESET.top + base) / 2}) rotate(-90)` }, plot).textContent = tx.resetAxes.y;
    if (plotted.length > 1) svg('polyline', { points: fmt(plotted.map((r) => [x(r.coupling), y(r.returnCycle)])), class: 'ep-circ-full' }, plot);
    for (const r of curve) {
      if (r.returnCycle == null) svg('path', { d: `M${x(r.coupling) - 2.5},${base - 6} l5,5 M${x(r.coupling) + 2.5},${base - 6} l-5,5`, class: 'ep-circ-block' }, plot);
      else svg('circle', { cx: x(r.coupling).toFixed(1), cy: y(r.returnCycle).toFixed(1), r: 2.6, class: RESET_CLASS[r.outcome], 'data-outcome': r.outcome }, plot);
    }
    for (const zone of ['refractory', 'reset', 'late']) {
      const run = curve.filter((r) => r.outcome === zone);
      if (run.length) textAt(tx.resetZones[zone], x((run[0].coupling + run.at(-1).coupling) / 2), RESET.top - 4);
    }
    const reset = curve.filter((r) => r.outcome === 'reset');
    const siteName = tx.sites[resetSite] ?? resetSite;
    resetTitle.textContent = tx.resetTitle(siteName);
    resetSummary.textContent = tx.resetSummary({ siteName, from: reset[0]?.coupling ?? null, to: reset.at(-1)?.coupling ?? null, returnCycle: reset[0]?.returnCycle ?? null });
    resetNote.textContent = tx.resetNote;
    resetShown = { key, site: resetSite, points: curve.length, outcomes: [...new Set(curve.map((r) => r.outcome))], returnCycles: [...new Set(reset.map((r) => r.returnCycle))] };
  }

  // ---- CTI line box (Handbook 8.6A) ----
  const stopR = (pos) => (pos >= CTI_LINE.length ? LINE.r1 + 7 : LINE.r0 + ((pos + 0.5) * (LINE.r1 - LINE.r0)) / CTI_LINE.length);
  /** The line on the map, site by site (burnt ones solid), and the ablation catheter at its stop. */
  function drawLineMap() {
    const { lineG, lesion, lesionMark } = parts;
    lineG.replaceChildren();
    if (!lineOn) return;
    lesion.style.display = 'none'; lesionMark.textContent = '';
    const step = (LINE.r1 - LINE.r0) / CTI_LINE.length;
    CTI_LINE.forEach((_, i) => {
      const [x1, y1] = at(LESION_ANGLE, LINE.r0 + i * step + 1), [x2, y2] = at(LESION_ANGLE, LINE.r0 + (i + 1) * step - 1);
      const done = lineSt.lesions.includes(i);
      svg('line', { x1, y1, x2, y2, ...(done ? { class: 'ep-circ-lesion is-done' } : { stroke: LINE.open, 'stroke-width': 4, 'stroke-dasharray': '1 3' }), 'data-site': i, 'data-done': String(done) }, lineG);
    });
    const [cx, cy] = at(LESION_ANGLE, stopR(lineSt.pos));
    svg('circle', { cx, cy, r: 4, class: 'ep-circ-tip is-hit', 'data-ep-live-cti-tip': '' }, lineG);
  }
  /** ABL d at the stop: an A spike and a V spike scaled to their amplitudes. */
  function drawEgm(egm) {
    const plot = parts.egmPlot, { mid, amp } = EGM_PLOT;
    plot.replaceChildren();
    const spike = (x0, h) => [[x0, mid], [x0 + 4, mid - h * amp], [x0 + 8, mid + h * amp * 0.6], [x0 + 12, mid]];
    const pts = [[6, mid], ...spike(80, egm.a), ...spike(170, egm.v), [EGM_PLOT.w - 6, mid]];
    svg('polyline', { points: fmt(pts), class: 'ep-circ-full' }, plot);
    for (const [x, k] of [[86, 'A'], [176, 'V']]) svg('text', { x, y: EGM_PLOT.h - 2, class: 'ep-circ-side-label', 'text-anchor': 'middle' }, plot).textContent = k;
    svg('text', { x: 6, y: 10, class: 'ep-circ-label', 'text-anchor': 'start' }, plot).textContent = 'ABL d';
  }
  /** Halo activation during proximal CS pacing: now, and the sequence before block once it flipped. */
  function drawHalo(v, tx) {
    const plot = parts.haloPlot, P = HALO_PLOT;
    plot.replaceChildren();
    plot.setAttribute('aria-label', tx.haloTitle);
    const x = (ms) => P.left + ((ms - P.from) / (P.to - P.from)) * (P.w - P.left - P.right);
    const y = (id) => P.top + (HALO_BIPOLES.length - 1 - HALO_BIPOLES.indexOf(id)) * P.row + 4;
    svg('text', { x: 6, y: 10, class: 'ep-circ-label', 'text-anchor': 'start' }, plot).textContent = tx.haloTitle;
    for (const id of HALO_BIPOLES) svg('text', { x: P.left - 6, y: y(id) + 3, class: 'ep-circ-side-label', 'text-anchor': 'end' }, plot).textContent = HALO_NAME[id];
    const draw = (times, cls, opacity) => {
      svg('polyline', { points: fmt(HALO_BIPOLES.map((id) => [x(times[id]), y(id)])), class: 'ep-circ-full', opacity }, plot);
      for (const id of HALO_BIPOLES) svg('circle', { cx: x(times[id]).toFixed(1), cy: y(id), r: 3, class: cls, opacity, 'data-halo': id, 'data-ms': times[id] }, plot);
    };
    if (v.block) draw(haloCsPacing(false), 'ep-circ-pen seg-cti', 0.35);
    draw(v.halo, 'ep-circ-pen seg-lateral', 1);
    const base = P.top + HALO_BIPOLES.length * P.row;
    svg('text', { x: P.w - P.right, y: base + 2, class: 'ep-circ-side-label', 'text-anchor': 'end' }, plot).textContent = tx.haloLegend(v.block);
  }
  /** Status lines of the line: last action, gaps or the flip, the LRA prompt or its result, the AF caveat. */
  function lineStatusText(v, tx) {
    const last = lineSt.last;
    const lastText = !last || last.kind === 'lra' ? '' : typeof tx.last[last.kind] === 'function' ? tx.last[last.kind](last) : tx.last[last.kind];
    const parts2 = [lastText, v.gaps ? tx.gaps(v.gaps) : tx.flip(lineSt.flipAt)];
    if (lineSt.lra) parts2.push(tx.lra(lineSt.lra));
    if (v.verdict === 'cwBlock') parts2.push(tx.lraPrompt);
    if (v.verdict === 'bidirectional') parts2.push(tx.bidirectional, tx.af);
    return parts2.filter(Boolean).join(' ');
  }
  /** The line box belongs to a flutter round the tricuspid annulus, before or after its isthmus line. */
  const lineAvailable = () => Boolean(props?.ppiExtra || props?.ctiBlock) && isRingCircuit(props?.dir);
  function drawLine() {
    const available = lineAvailable();
    lineBtn.hidden = !available;
    lineBox.hidden = !(lineOn && available);
    if (!parts) return;
    if (lineBox.hidden) { parts.lineG.replaceChildren(); return; }
    const tx = text().line, v = ctiLineVerdict(lineSt), egm = ablEgmAt(lineSt.pos);
    lineTitle.textContent = tx.title;
    for (const [k, b] of Object.entries(moveBtns)) b.textContent = tx.moves[k];
    lineEgm.textContent = tx.egm({ pos: lineSt.pos, n: CTI_LINE.length, kindText: tx.kinds[egm.kind], lesioned: lineSt.lesions.includes(lineSt.pos) });
    drawEgm(egm);
    drawHalo(v, tx);
    lineStatus.textContent = lineStatusText(v, tx);
    lineNote.textContent = tx.note;
    drawLineMap();
  }
  for (const [k, b] of Object.entries(moveBtns)) b.addEventListener('click', () => { lineSt = k === 'restart' ? ctiLineStart() : ctiLineStep(lineSt, k); build(); drawLine(); });

  /** Live block check: keep the latest from each side while the isthmus state holds, and name the directions. */
  function trackChecks() {
    const state = Boolean(props.ctiBlock);
    if (state !== checksBlock) { checks = {}; checksBlock = state; }
    if (blockNow?.interval != null) checks = { ...checks, [blockNow.site]: blockNow };
    dirsNow = blockDirections(checks);
  }

  function paint() {
    if (demo) return;          // the teaching animation owns the drawing while it runs
    if (!props || element.hidden) return;
    build();
    const t = replay ? replay.t : props.t;
    const clock = circuitClock(props.events, { tcl: props.tcl, dir: props.dir || 'ccw' });
    entrainNow = entrainmentAt(props.events, t, { tcl: props.tcl || 240, ppiExtra: props.ppiExtra, dir: props.dir || 'ccw' });
    blockNow = blockCheck(props.events, t);
    if (entrainNow) resetSite = entrainNow.site;
    trackChecks();
    drawMap(clock, props.events, t);
    drawReset();
    drawLine();
    drawTrace(props.events, t, clock(t)?.tcl ?? props.tcl);
    const tx = text();
    const site = entrainNow ? tx.sites[entrainNow.site] ?? entrainNow.site : '';
    const segs = props.dir === 'cw' ? tx.segmentsCw : tx.segments;
    if (legendKey !== `${tx.title}|${props.dir === 'cw'}`) buildLegend();
    const next = shown.active ? tx.front(segs[shown.segment])
      : shown.spot === 'paced' ? tx.entraining(site, entrainNow.pcl)
        : shown.offRing ? tx.offRing : tx.noReentry(shown.spot ? tx.origins[shown.spot] ?? tx.origins.other : null);
    if (next !== frontText) { frontText = next; front.textContent = next; }
    const result = entrainNow?.verdict ? tx.entrainResult({ ...entrainNow, siteName: site }) : '';
    const dirs = blockNow?.interval != null ? tx.dirs[dirsNow?.verdict] ?? '' : '';
    const check = blockNow?.interval != null ? [tx.blockCheck({ ...blockNow, siteName: tx.sites[blockNow.site] ?? blockNow.site }), dirs].filter(Boolean).join(' ') : '';
    const line = [result, check].filter(Boolean).join(' ');
    if (line !== entrainText) { entrainText = line; entrainLine.textContent = line; entrainLine.hidden = !line; }
    replayBtn.hidden = props.running || !clock(props.t);
    replayBtn.textContent = replay ? tx.replayStop : tx.replay;
    replayBtn.setAttribute('aria-pressed', String(Boolean(replay)));
  }

  // ---- Teaching animation: typical (counterclockwise) then reverse typical (clockwise) ----
  const demoDir = (t) => (Math.floor(t / (DEMO.tcl * DEMO.cycles)) % 2 ? 'cw' : 'ccw');
  function demoSample(t) {
    const dir = demoDir(t), tau = t % DEMO.tcl;
    let f = schematicFWave(tau, DEMO.tcl, dir);
    // Blend into the new direction's wave so lead II does not jump at the switch.
    const since = t % (DEMO.tcl * DEMO.cycles);
    if (t >= DEMO.tcl * DEMO.cycles && since < DEMO.blendMs) {
      const k = since / DEMO.blendMs;
      f = schematicFWave(tau, DEMO.tcl, dir === 'cw' ? 'ccw' : 'cw') * (1 - k) + f * k;
    }
    return { t, dir, f: DEMO.fMv * f, ...circuitAngle(tau, DEMO.tcl, dir) };
  }
  function paintDemo() {
    build();
    const { live, arrows, trace } = parts;
    const now = demoSample(demo.t), tx = text();
    live.replaceChildren();
    arrows.ccw.style.display = now.dir === 'ccw' ? '' : 'none';
    arrows.cw.style.display = now.dir === 'cw' ? '' : 'none';
    // The wake stays within the current direction, so the switch starts a fresh front.
    const since = demo.t % (DEMO.tcl * DEMO.cycles);
    drawWake(live, demo.t % DEMO.tcl, DEMO.tcl, Math.min(DEMO.tcl * WAKE.share, since), (b) => `ep-circ-wake seg-${b.segment}`, 1, now.dir);
    drawHead(live, now.angle, `seg-${now.segment}`, true);
    showCristaBlock(true);
    trace.replaceChildren();
    const span = DEMO.tcl * 2.5, n = 150;
    const samples = Array.from({ length: n + 1 }, (_, i) => demoSample(Math.max(0, demo.t - span + (span * i) / n)));
    const x = (i) => TRACE.pad + (i / n) * (TRACE.w - 2 * TRACE.pad);
    const y = (v) => Math.min(TRACE.h - 2, Math.max(2, TRACE.mid - v * TRACE.mvPx));
    svg('line', { x1: TRACE.pad, y1: TRACE.mid, x2: TRACE.w - TRACE.pad, y2: TRACE.mid, class: 'ep-circ-base' }, trace);
    let run = [];
    const flush = (seg) => { if (run.length > 1) svg('polyline', { points: fmt(run), class: `ep-circ-f seg-${seg}` }, trace); };
    samples.forEach((sm, i) => {
      const prev = samples[i - 1];
      if (prev && prev.segment !== sm.segment) { run.push([x(i), y(sm.f)]); flush(prev.segment); run = []; }
      run.push([x(i), y(sm.f)]);
    });
    flush(now.segment);
    svg('circle', { cx: x(n), cy: y(now.f), r: 3.5, class: `ep-circ-pen seg-${now.segment}` }, trace);
    svg('text', { x: TRACE.pad, y: 12, class: 'ep-circ-label', 'text-anchor': 'start' }, trace).textContent = tx.traceLabel;
    const segs = now.dir === 'cw' ? tx.segmentsCw : tx.segments;
    const line = tx.demoFront(now.dir, segs[now.segment]);
    if (line !== frontText) { frontText = line; front.textContent = line; }
    demo.dir = now.dir;
    if (legendKey !== `${tx.title}|${now.dir === 'cw'}`) buildLegend();
    entrainLine.hidden = true;
    replayBtn.hidden = true;
    shown = { active: true, segment: now.segment, angle: Math.round(now.angle), origin: 'demo', spot: 'circuit', dir: now.dir, cristaBlock: true };
  }
  function stopDemo() {
    if (!demo) return;
    cancelFrame(demo.raf);
    demo = null;
    demoBtn.textContent = text().demo;
    demoBtn.setAttribute('aria-pressed', 'false');
    frontText = '';
    if (parts) buildLegend();
    paint();
  }
  function startDemo() {
    stopReplay();
    demo = { t: 0, last: null, raf: 0 };
    demoBtn.textContent = text().demoStop;
    demoBtn.setAttribute('aria-pressed', 'true');
    const step = (wall) => {
      if (!demo) return;
      if (!element.isConnected || element.hidden) { stopDemo(); return; }
      if (demo.last != null) demo.t += Math.min(100, wall - demo.last) * DEMO.rate;
      demo.last = wall;
      paintDemo();
      demo.raf = nextFrame(step);
    };
    paintDemo();
    demo.raf = nextFrame(step);
  }
  demoBtn.addEventListener('click', () => (demo ? stopDemo() : startDemo()));

  function stopReplay() {
    if (!replay) return;
    cancelFrame(replay.raf);
    replay = null;
  }
  function startReplay() {
    if (!props) return;
    const tcl = circuitClock(props.events, { tcl: props.tcl })(props.t)?.tcl ?? props.tcl ?? 240;
    replay = { to: props.t, t: props.t - tcl * REPLAY.cycles, last: null, raf: 0 };
    const step = (wall) => {
      if (!replay) return;
      if (!element.isConnected || element.hidden) { stopReplay(); paint(); return; }
      if (replay.last != null) replay.t = Math.min(replay.to, replay.t + (wall - replay.last) * REPLAY.rate);
      replay.last = wall;
      paint();
      if (replay.t >= replay.to) { stopReplay(); paint(); return; }
      replay.raf = nextFrame(step);
    };
    replay.raf = nextFrame(step);
    paint();
  }
  replayBtn.addEventListener('click', () => { if (replay) { stopReplay(); paint(); } else startReplay(); });
  resetBtn.addEventListener('click', () => { resetOn = !resetOn; resetBtn.setAttribute('aria-pressed', String(resetOn)); resetShown = null; paint(); });
  lineBtn.addEventListener('click', () => { lineOn = !lineOn; lineBtn.setAttribute('aria-pressed', String(lineOn)); build(); drawLine(); paint(); });

  /** Legend of the limbs, worded for the circuit's direction. */
  let legendKey = '';
  function buildLegend() {
    const tx = text(), cw = (demo?.dir ?? props?.dir) === 'cw';
    const segs = cw ? tx.segmentsCw : tx.segments;
    legendKey = `${tx.title}|${cw}`;
    const block = html('li', 'ep-circ-legend-block');
    block.append(html('span', 'ep-circ-swatch', { style: `background: repeating-linear-gradient(90deg, ${CRISTA_BLOCK.stroke} 0 5px, transparent 5px 9px)` }), doc.createTextNode(tx.cristaBlock));
    legend.replaceChildren(...CIRCUIT_SEGMENTS.map((s) => {
      const li = html('li', `seg-${s.id}`);
      li.append(html('span', 'ep-circ-swatch'), doc.createTextNode(segs[s.id]));
      return li;
    }), block);
  }

  /** Texts of the built drawing in the current language. */
  function applyText() {
    const tx = text();
    note.textContent = tx.note;
    parts.map.setAttribute('aria-label', tx.aria);
    parts.trace.setAttribute('aria-label', tx.traceAria);
    parts.cristaTitle.textContent = tx.cristaBlockTitle;
    for (const [key, node] of Object.entries(parts.labels)) node.textContent = tx.labels[key] ?? key;
    buildLegend();
    frontText = '';
    entrainText = null;
  }

  function render() {
    title.textContent = text().title;
    demoBtn.textContent = demo ? text().demoStop : text().demo;
    demoBtn.setAttribute('aria-pressed', String(Boolean(demo)));
    resetBtn.textContent = text().resetBtn;
    resetBtn.hidden = !props?.ppiExtra;
    lineBtn.textContent = text().line.btn;
    lineBtn.hidden = !lineAvailable();
    if (!parts) return;
    resetShown = null;
    applyText();
    paint();
  }

  const lineSummary = () => { const v = ctiLineVerdict(lineSt); return { pos: lineSt.pos, egm: ablEgmAt(lineSt.pos).kind, lesions: [...lineSt.lesions], apps: lineSt.apps, flipAt: lineSt.flipAt, verdict: v.verdict, needLra: v.needLra, haloOrder: haloOrder(v.halo), lra: lineSt.lra }; };

  return {
    element,
    render,
    /** New strip state: the events around t (absolute ms), the time shown and whether the monitor runs. */
    update(next) {
      const moved = !props || next.t !== props.t || next.running !== props.running;
      props = next;
      if (moved) stopReplay();
      paint();
    },
    /** Test hook: what is shown. */
    state: () => ({ ...shown, line: lineOn ? lineSummary() : null, dirs: dirsNow, replaying: Boolean(replay), demo: demo ? { t: demo.t, dir: demoDir(demo.t) } : null, visible: !element.hidden, reset: resetShown && { site: resetShown.site, points: resetShown.points, outcomes: resetShown.outcomes, returnCycles: resetShown.returnCycles } }),
    /** Teaching animation: start, stop, or jump to a circuit time (test hook). */
    demo(cmd, t) { if (cmd === 'start' && !demo) startDemo(); else if (cmd === 'stop') stopDemo(); else if (cmd === 'seek' && demo) { demo.t = t; paintDemo(); } },
    /** Replay at once to its end (test hook). */
    replayNow() { startReplay(); if (replay) { replay.t = replay.to; stopReplay(); paint(); } },
    destroy() { stopReplay(); stopDemo(); }
  };
}
