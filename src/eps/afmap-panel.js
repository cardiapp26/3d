import { N, FRAMES, FRAME_MS, CFAE_MS, LEVEL, THRESHOLD, RESOLUTIONS, ABLATIONS, SCENARIOS, ERP_SCALES, CV_SCALES, simulate, ablationLesions, outcome, activityEnd, meanPs, mediumProperties, reading, typicalPeak, truePs, mappedPs, mappedPhase, psStats, rotorCore, siteMaps, electrodes } from './afmap-model.js';
import { COLORS } from './amap-model.js';
import { AFMAP_TEXT } from './afmap-text.js';

/*
 * AF mapping panel (the AF mapping tab): the atrial sheet of
 * afmap-model.js as a playable activation or phase map (true PS as white
 * rings, the PS found at the chosen electrode resolution as yellow crosses,
 * basket electrodes as dots), or as the DF and CFE-mean maps; the fibrotic
 * patch as a dashed frame with its septa as thin lines; the catheter tip
 * (click or arrow keys to move). Beside the map, the catheter's electrogram
 * over three seconds with the detection threshold and the counted
 * deflections, and below it the power spectrum with the DF. Every number at
 * the catheter comes from one reading of that electrogram (afmap-model.js
 * reading()), so the trace, the counts, CFE-mean, DF and the verdict agree.
 * The side column holds the controls, the reading at the catheter and over
 * the sheet, the ablation outcome and the lesson. In the multiple wavelet
 * scenario two more controls change the ERP and the CV from the start of the
 * recording; the reading adds the wavelength (CV x ERP) and whether AF ends
 * (Handbook 3.6A).
 */

const BG = '#0b101b', MUTED = '#9fabc7', NO_DATA = '#1e2a48', LESION = '#7f1d1d', SEPTUM = 'rgba(8, 12, 22, 0.9)', CATHETER = '#f8fafc';
const PLAY_STEP = 2;   // frames per animation tick
const START_FRAME = 600;   // mid recording, away from the edges of the Hilbert window
const PIVOT_MM = 1.5;      // the catheter is on the pivot when this close to the mean PS
const CORE_MM = 6;         // the rotor core region

// A cyclic colour wheel: -pi and +pi share a colour, so no false edge appears where the phase wraps.
const phaseColor = (p) => `hsl(${Math.round(((p + Math.PI) / (2 * Math.PI)) * 360) % 360}, 85%, 55%)`;
const activationColor = (u) => { const v = Math.max(0, Math.min(1, u)); return `rgb(${Math.round(30 + 225 * v)}, ${Math.round(40 + 190 * v)}, ${Math.round(45 + 30 * v)})`; };
const scaleColor = (f) => COLORS[Math.max(0, Math.min(COLORS.length - 1, Math.floor(f * COLORS.length)))];
const fmt = (x, digits) => x.toFixed(digits);

export function createAfMappingPanel(doc, { getLang = () => 'tr', onOpenEam3d } = {}) {
  const el = (tag, cls, attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const T = () => AFMAP_TEXT[getLang() === 'en' ? 'en' : 'tr'];
  const state = { scenario: 'rotor', map: 'phase', resolution: 'full', ablation: 'none', erp: 1, cv: 1, site: null, frame: START_FRAME, playing: false, truth: true, active: false };

  const root = el('section', 'amap afmap', { 'data-afmap': '' });
  const view = el('div', 'amap-view afmap-view');
  const stage = el('div', 'afmap-stage');
  const mapBox = el('div', 'afmap-mapbox');
  const mapCanvas = el('canvas', 'afmap-canvas', { role: 'img', tabindex: '0', 'data-afmap-map': '' });
  mapBox.append(mapCanvas);
  const signals = el('div', 'afmap-signals');
  const traceCanvas = el('canvas', 'afmap-egm', { role: 'img', 'data-afmap-trace': '' });
  const spectrumCanvas = el('canvas', 'afmap-spectrum', { role: 'img', 'data-afmap-spectrum': '' });
  signals.append(traceCanvas, spectrumCanvas);
  stage.append(mapBox, signals);
  const timeRow = el('div', 'amap-toggles afmap-time');
  const playBtn = el('button', 'amap-toggle', { type: 'button', 'data-afmap-play': '' });
  const slider = el('input', '', { type: 'range', min: '0', max: String(FRAMES - 1), step: '1', 'data-afmap-time': '' });
  const clock = el('span', 'amap-legend-times');
  timeRow.append(playBtn, slider, clock);
  const legend = el('div', 'amap-legend', { 'data-afmap-legend': '' });
  view.append(stage, timeRow, legend);

  const side = el('aside', 'amap-side');
  const heading = el('h3', 'amap-title');
  const intro = el('p', 'amap-note');
  const field = (labelKey, control) => { const l = el('label', 'amap-field'); const s = el('span'); s.dataset.key = labelKey; l.append(s, control); return l; };
  const select = (name) => el('select', '', { [`data-afmap-${name}`]: '' });
  const sel = { scenario: select('scenario'), map: select('map'), resolution: select('resolution'), ablation: select('ablation'), erp: select('erp'), cv: select('cv'), site: select('site') };
  const leverFields = [field('erp', sel.erp), field('cv', sel.cv)];
  const truthBtn = el('button', 'amap-toggle afmap-check', { type: 'button', 'data-afmap-truth': '' });
  const toggles = el('div', 'amap-toggles');
  toggles.append(truthBtn);
  const mapNote = el('p', 'amap-warn', { 'data-afmap-mapnote': '' });
  const verdict = el('p', 'amap-verdict', { 'aria-live': 'polite', 'data-afmap-verdict': '' });
  const readout = el('dl', 'amap-readout', { 'data-afmap-readout': '' });
  const ablationNote = el('p', 'amap-note', { 'data-afmap-ablation-text': '' });
  const lesson = el('div', 'amap-lesson afmap-lesson');
  const truth = el('p', 'amap-truth');
  const bridge = el('p', 'amap-note afmap-bridge');
  const bridgeText = el('span');
  const open3dBtn = el('button', 'amap-toggle eam3d-bridge-btn', { type: 'button', 'data-open-eam3d': 'afmap' });
  open3dBtn.addEventListener('click', () => {
    if (typeof onOpenEam3d === 'function') onOpenEam3d({ scenario: 'af', mapMode: 'phase', rail: 'map' });
  });
  bridge.append(bridgeText, open3dBtn);
  const source = el('p', 'amap-source');
  side.append(heading, intro, field('scenario', sel.scenario), field('map', sel.map), field('resolution', sel.resolution), field('ablation', sel.ablation), ...leverFields, field('site', sel.site),
    toggles, mapNote, verdict, readout, ablationNote, lesson, truth, bridge, source);
  root.append(view, side);

  const option = (value, text) => { const o = doc.createElement('option'); o.value = value; o.textContent = text; return o; };
  /** The rotor's pivot (mean PS of the baseline run), or null with many PS. */
  const pivotOf = (id) => { const core = rotorCore(simulate(id)); return core && core.perFrame < 2 ? [Math.round(core.x), Math.round(core.y)] : null; };
  /** Named sites: the rotor core region (3 mm beside the pivot) and the pivot first, then the scenario's own. */
  const sites = () => { const p = pivotOf(state.scenario); return { ...(p ? { core: [p[0] + 3, p[1]], pivot: p } : {}), ...SCENARIOS[state.scenario].sites }; };
  const defaultSite = () => Object.values(sites())[0];
  const base = () => mediumProperties(state.scenario);

  sel.scenario.addEventListener('change', () => { state.scenario = sel.scenario.value; state.ablation = 'none'; state.erp = 1; state.cv = 1; state.site = null; state.frame = START_FRAME; render(); });
  sel.map.addEventListener('change', () => { state.map = sel.map.value; render(); });
  sel.resolution.addEventListener('change', () => { state.resolution = sel.resolution.value; render(); });
  sel.ablation.addEventListener('change', () => { state.ablation = sel.ablation.value; render(); });
  for (const name of ['erp', 'cv']) sel[name].addEventListener('change', () => { state[name] = Number(sel[name].value); state.frame = 0; render(); });
  sel.site.addEventListener('change', () => { const p = sites()[sel.site.value]; if (p) { state.site = p; render(); } });
  truthBtn.addEventListener('click', () => { state.truth = !state.truth; render(); });
  slider.addEventListener('input', () => { state.frame = Number(slider.value); drawOnly(); });
  playBtn.addEventListener('click', () => { state.playing = !state.playing; if (state.playing) tick(); render(); });

  let layout = null;
  mapCanvas.addEventListener('click', (e) => {
    if (!layout || typeof mapCanvas.getBoundingClientRect !== 'function') return;
    const r = mapCanvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left - layout.ox) / layout.cs), y = Math.floor((e.clientY - r.top - layout.oy) / layout.cs);
    if (x >= 0 && y >= 0 && x < N && y < N) { state.site = [x, y]; render(); }
  });
  mapCanvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault?.();
    const [x, y] = state.site;
    state.site = [Math.min(N - 1, Math.max(0, x + step[0])), Math.min(N - 1, Math.max(0, y + step[1]))];
    render();
  });

  // Playback: a few frames per animation tick, looping.
  function tick() {
    if (!state.playing || !state.active) { state.playing = false; return; }
    state.frame = (state.frame + PLAY_STEP) % FRAMES;
    drawOnly();
    globalThis.requestAnimationFrame?.(tick);
  }

  const levers = () => Boolean(SCENARIOS[state.scenario].levers);
  const changed = () => levers() && (state.erp !== 1 || state.cv !== 1);

  function compute() {
    const substrate = levers() ? { erp: state.erp, cv: state.cv } : undefined;
    const sim = simulate(state.scenario, ablationLesions(state.scenario, state.ablation), substrate);
    if (!state.site) state.site = defaultSite();
    const maps = siteMaps(sim), dfs = maps.map((m) => m.df).filter((v) => v != null);
    return {
      sim, r: reading(sim, state.site), maps, dfRange: dfs.length ? { lo: Math.min(...dfs), hi: Math.max(...dfs) } : null, typical: typicalPeak(sim),
      stats: psStats(sim, state.resolution), core: rotorCore(sim), result: state.ablation === 'none' && !changed() ? null : outcome(sim),
      medium: levers() ? mediumProperties(state.scenario, substrate) : null, end: activityEnd(sim)
    };
  }
  let last = null;

  function canvasContext(canvas) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!(width >= 2) || !(height >= 2) || typeof canvas.getContext !== 'function') return null;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, width, height);
    return { ctx, width, height };
  }

  /** Mapped phase at a pixel: nearest lattice point (basket) or the pixel itself; NaN without a signal. */
  function phaseAt(m, x, y, f) {
    if (m.step === 1) return m.phases[y * N + x] ? m.phases[y * N + x][f] : NaN;
    const i = Math.min(m.w - 1, Math.max(0, Math.round((x - m.first) / m.step))), j = Math.min(m.h - 1, Math.max(0, Math.round((y - m.first) / m.step)));
    return m.phases[j * m.w + i][f];
  }

  /** Colour of a conducting pixel on the activation or phase map. */
  function tissueColor(sim, m, x, y, f) {
    if (!m) return activationColor(sim.U[f * N * N + y * N + x] / LEVEL);
    const p = phaseAt(m, x, y, f);
    return Number.isNaN(p) ? NO_DATA : phaseColor(p);
  }

  /** Septa: each half of the cell takes its conducting neighbour's colour, then a thin line along the septum. */
  function drawSepta(ctx, sim, colorOf, { ox, oy, cs }) {
    const w = Math.max(1.5, cs * 0.3);
    for (let k = 0; k < N * N; k++) {
      if (!sim.blocked[k] || sim.lesions.has(k)) continue;
      const x = k % N, y = Math.floor(k / N), px = ox + x * cs, py = oy + y * cs;
      if (colorOf) {
        ctx.fillStyle = x > 0 && !sim.blocked[k - 1] ? colorOf(x - 1, y) : BG; ctx.fillRect(px, py, cs / 2, cs);
        ctx.fillStyle = x < N - 1 && !sim.blocked[k + 1] ? colorOf(x + 1, y) : BG; ctx.fillRect(px + cs / 2, py, cs / 2, cs);
      }
      ctx.fillStyle = SEPTUM; ctx.fillRect(px + (cs - w) / 2, py, w, cs);
    }
  }

  function drawMap(c) {
    const cv = canvasContext(mapCanvas);
    if (!cv) return;
    const { ctx, width, height } = cv;
    const cs = Math.max(2, Math.floor((Math.min(width, height) - 8) / N));
    const ox = Math.floor((width - cs * N) / 2), oy = Math.floor((height - cs * N) / 2);
    layout = { cs, ox, oy };
    const { sim } = c, f = state.frame, s = SCENARIOS[state.scenario];
    const cx = (x) => ox + (x + 0.5) * cs, cy = (y) => oy + (y + 0.5) * cs;
    if (state.map === 'activation' || state.map === 'phase') {
      const m = state.map === 'phase' ? mappedPhase(sim, state.resolution) : null;
      const colorOf = (x, y) => tissueColor(sim, m, x, y, f);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const k = y * N + x;
        if (sim.blocked[k] && !sim.lesions.has(k)) continue;   // septa below
        ctx.fillStyle = sim.lesions.has(k) ? LESION : colorOf(x, y);
        ctx.fillRect(ox + x * cs, oy + y * cs, cs, cs);
      }
      drawSepta(ctx, sim, colorOf, layout);
    } else {
      // DF / CFE-mean on the 3 mm lattice; sites without a value stay dark.
      const lo = c.dfRange?.lo ?? 0, hi = c.dfRange?.hi ?? 1;
      ctx.fillStyle = NO_DATA; ctx.fillRect(ox, oy, cs * N, cs * N);
      for (const site of c.maps) {
        const v = state.map === 'df' ? site.df : site.cfe;
        if (v == null) continue;
        ctx.fillStyle = state.map === 'df' ? scaleColor(1 - (v - lo) / (hi - lo || 1)) : (v < CFAE_MS ? COLORS[0] : scaleColor(0.2 + 0.8 * Math.min(1, (v - CFAE_MS) / 120)));
        ctx.fillRect(ox + (site.x - 1.5) * cs, oy + (site.y - 1.5) * cs, cs * 3, cs * 3);
      }
      for (let k = 0; k < N * N; k++) if (sim.lesions.has(k)) { ctx.fillStyle = LESION; ctx.fillRect(ox + (k % N) * cs, oy + Math.floor(k / N) * cs, cs, cs); }
      drawSepta(ctx, sim, null, layout);
    }
    // The fibrotic patch: a dashed frame.
    if (s.patch) {
      const [x0, y0, x1, y1] = s.patch.rect;
      ctx.save(); ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.strokeRect(ox + x0 * cs - 1, oy + y0 * cs - 1, (x1 - x0 + 1) * cs + 2, (y1 - y0 + 1) * cs + 2);
      ctx.restore();
    }
    if (state.map === 'phase') {
      if (state.truth) for (const p of truePs(sim, f)) {
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(11, 16, 27, 0.8)'; ctx.beginPath(); ctx.arc(cx(p.x - 0.5), cy(p.y - 0.5), cs * 1.6, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      }
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
      for (const p of mappedPs(sim, state.resolution, f)) {
        const px = cx(p.x - 0.5), py = cy(p.y - 0.5), r = cs * 1.1;
        ctx.beginPath(); ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r); ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r); ctx.stroke();
      }
    }
    // Basket electrodes: in contact (white) or not (red).
    const { points, lost } = electrodes(state.resolution);
    if (points) points.forEach(([x, y], i) => { ctx.beginPath(); ctx.arc(cx(x), cy(y), Math.max(2, cs * 0.45), 0, Math.PI * 2); ctx.fillStyle = lost.has(i) ? '#ef4444' : '#f8fafc'; ctx.fill(); });
    drawCatheter(ctx, cx(state.site[0]), cy(state.site[1]), cs);
    // Scale bar: 1 cm.
    ctx.strokeStyle = MUTED; ctx.fillStyle = MUTED; ctx.lineWidth = 2; ctx.font = '11px ui-monospace, monospace';
    ctx.beginPath(); ctx.moveTo(ox + 6, oy + cs * N - 8); ctx.lineTo(ox + 6 + cs * 10, oy + cs * N - 8); ctx.stroke();
    ctx.fillText('1 cm', ox + 10 + cs * 10, oy + cs * N - 4);
    mapCanvas.setAttribute('aria-label', `${T().heading}: ${T().maps[state.map]}`);
  }

  /** The catheter: a filled tip (the electrode, 3 mm) with its shaft, unlike the hollow PS ring. */
  function drawCatheter(ctx, x, y, cs) {
    const r = Math.max(4, cs * 0.9), dx = cs * 4;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = BG; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y - dx); ctx.stroke();
    ctx.strokeStyle = CATHETER; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = CATHETER; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = BG; ctx.stroke();
    ctx.restore();
  }

  function drawTrace(c) {
    const cv = canvasContext(traceCanvas);
    if (!cv) return;
    const { ctx, width, height } = cv, tt = T(), { r } = c;
    const x0 = 10, w = width - 20, top = 26, bottom = height - 20;
    ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = MUTED; ctx.textAlign = 'left';
    ctx.fillText(tt.traceTitle(state.site[0], state.site[1]), x0, 15);
    // One gain for the sheet (its typical site), so a small signal, as at the pivot, looks small.
    const span = Math.max(0.02, c.typical * 1.1, r.peak);
    const base = top + 10, gain = (bottom - 16 - base) / span;
    const x = (ms) => x0 + (ms / (FRAMES * FRAME_MS)) * w;
    ctx.strokeStyle = 'rgba(159,171,199, 0.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, base); ctx.lineTo(x0 + w, base); ctx.stroke();
    // Detection threshold.
    const ty = base + THRESHOLD * gain;
    ctx.save(); ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x0, ty); ctx.lineTo(x0 + w, ty); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.3; ctx.beginPath();
    r.egm.forEach((v, f) => { const yy = base - v * gain; if (f === 0) ctx.moveTo(x(f * FRAME_MS), yy); else ctx.lineTo(x(f * FRAME_MS), yy); });
    ctx.stroke();
    // Its label over the trace, on a backing.
    const tw = ctx.measureText(tt.threshold).width;
    ctx.fillStyle = BG; ctx.fillRect(x0 + w - tw - 6, ty + 2, tw + 6, 14);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.95)'; ctx.textAlign = 'right'; ctx.fillText(tt.threshold, x0 + w - 3, ty + 13); ctx.textAlign = 'left';
    // Counted deflections: ticks under the trace.
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
    for (const t of r.times) { ctx.beginPath(); ctx.moveTo(x(t), bottom - 12); ctx.lineTo(x(t), bottom - 3); ctx.stroke(); }
    if (r.silent) { ctx.fillStyle = '#fca5a5'; ctx.fillText(tt.noSignal, x0, bottom - 16); }
    // Playback cursor.
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x(state.frame * FRAME_MS), top); ctx.lineTo(x(state.frame * FRAME_MS), bottom); ctx.stroke();
    ctx.fillStyle = MUTED;
    for (let ms = 0, step = w < 480 ? 1000 : 500; ms <= FRAMES * FRAME_MS; ms += step) {
      ctx.textAlign = ms === 0 ? 'left' : ms === FRAMES * FRAME_MS ? 'right' : 'center';
      ctx.fillText(ms === FRAMES * FRAME_MS ? `${ms} ms` : String(ms), x(ms), height - 5);
    }
    ctx.textAlign = 'left';
    traceCanvas.setAttribute('aria-label', tt.traceTitle(state.site[0], state.site[1]));
  }

  function drawSpectrum(c) {
    const cv = canvasContext(spectrumCanvas);
    if (!cv) return;
    const { ctx, width, height } = cv, tt = T(), { r } = c;
    const x0 = 10, w = width - 20, top = 24, bottom = height - 20, maxHz = 20;
    const x = (hz) => x0 + (hz / maxHz) * w;
    ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = MUTED; ctx.textAlign = 'left';
    ctx.fillText(tt.spectrumTitle, x0, 15);
    // The DF band.
    ctx.fillStyle = 'rgba(96, 165, 250, 0.08)'; ctx.fillRect(x(3), top, x(12) - x(3), bottom - top);
    ctx.strokeStyle = 'rgba(159,171,199, 0.3)'; ctx.strokeRect(x0, top, w, bottom - top);
    if (r.silent || ended(c)) { ctx.fillStyle = '#fca5a5'; ctx.fillText(r.silent ? tt.noSignal : tt.readout.afOver, x0 + 8, top + 18); }
    else {
      // Scaled to the largest power from 1 Hz up (below it, the slow envelope of the recording).
      const pts = r.spectrum.filter(([hz]) => hz <= maxHz);
      const pmax = Math.max(...pts.filter(([hz]) => hz >= 1).map(([, p]) => p)) || 1;
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 1.4; ctx.beginPath();
      pts.forEach(([hz, p], i) => { const px = x(hz), py = bottom - Math.min(1, p / pmax) * (bottom - top - 6); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.stroke();
      if (r.df) {
        const px = x(r.df);
        ctx.save(); ctx.strokeStyle = '#facc15'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px, bottom); ctx.stroke(); ctx.restore();
        ctx.fillStyle = '#facc15'; const label = `DF ${fmt(r.df, 2)} Hz`;
        ctx.textAlign = px + 90 > x0 + w ? 'right' : 'left'; ctx.fillText(label, px + (ctx.textAlign === 'right' ? -4 : 4), top + 13); ctx.textAlign = 'left';
      }
    }
    ctx.fillStyle = MUTED;
    for (let hz = 0; hz <= maxHz; hz += 5) { ctx.textAlign = hz === 0 ? 'left' : hz === maxHz ? 'right' : 'center'; ctx.fillText(hz === maxHz ? `${hz} Hz` : String(hz), x(hz), height - 5); }
    ctx.textAlign = 'left';
    spectrumCanvas.setAttribute('aria-label', tt.spectrumTitle);
  }

  function renderLegend(c) {
    const lg = T().legend;
    const text = el('span', 'amap-legend-times');
    text.textContent = state.map === 'df' ? lg.df(c.dfRange ? fmt(c.dfRange.lo, 1) : '-', c.dfRange ? fmt(c.dfRange.hi, 1) : '-') : lg[state.map];
    const sw = state.map === 'phase' ? Array.from({ length: 7 }, (_, i) => phaseColor(-Math.PI + (i * 2 * Math.PI) / 6)) : state.map === 'activation' ? [0, 0.25, 0.5, 0.75, 1].map(activationColor) : COLORS;
    const extra = el('span', 'amap-legend-times');
    extra.textContent = SCENARIOS[state.scenario].patch ? `${lg.catheter} · ${lg.patch}` : lg.catheter;
    legend.replaceChildren(...sw.map((color) => { const s = el('span', 'amap-swatch'); s.style.background = color; return s; }), text, extra);
  }

  /** Whether AF ended during the recording (the substrate levers): the 3 s measures do not apply. */
  const ended = (c) => c.end != null;

  /** Deflections per beat in words: under the threshold, single, partly double, double or fractionated. */
  function perBeatKind(perBeat) {
    if (perBeat == null) return null;
    if (perBeat < 0.5) return 'none';
    if (perBeat < 1.25) return 'single';
    if (perBeat < 1.75) return 'partly';
    return perBeat < 2.25 ? 'double' : 'fractionated';
  }

  /** The catheter's verdict, from the reading at it (one point each). */
  function siteVerdict(c) {
    const v = T().verdicts, { r } = c, [sx, sy] = state.site;
    const rotor = c.core && c.core.perFrame < 2 ? c.core : null, dist = rotor ? Math.hypot(sx - rotor.x, sy - rotor.y) : Infinity;
    const rotorDf = c.dfRange?.hi ?? null;
    if (r.silent) return [v.silent, 'poor'];
    if (c.medium && c.result === 'terminated') return [v.leverEnded, 'good'];
    if (changed() && c.medium.wavelength < base().wavelength) return [v.leverShort, 'close'];
    if (state.scenario === 'wavelets') return [v.wavelets, 'close'];
    if (rotor && dist <= PIVOT_MM + rotor.spread) return [v.pivot(Math.round(r.amplitude * 100)), 'good'];
    if (r.cfae) return [perBeatKind(r.perBeat) === 'double' ? v.doublePotentials : v.cfaeSite, 'poor'];
    if (r.df && rotorDf && r.df < rotorDf - 0.5) return [v.slowed, 'close'];
    if (rotor && dist <= CORE_MM) return [v.rotorCore, 'good'];
    return [v.driven, 'good'];
  }

  function renderReading(c) {
    const tt = T(), rt = tt.readout, { r } = c;
    const row = (label, value) => { const dt = el('dt'); dt.textContent = label; const dd = el('dd'); dd.textContent = value; return [dt, dd]; };
    const group = (label) => { const dt = el('dt', 'amap-readout-group'); dt.textContent = label; return [dt]; };
    // No signal, or AF ended within the recording: a 3 s DF or CFE-mean would describe a mix of AF and rest.
    const none = r.silent ? rt.noSignal : ended(c) ? rt.afOver : null;
    const kind = perBeatKind(r.perBeat);
    const items = [
      ...group(rt.siteGroup(state.site[0], state.site[1])),
      ...row(rt.amplitude, `${Math.round(r.amplitude * 100)} %`),
      ...row(rt.beats, r.silent ? none : String(r.times.length)),
      ...row(rt.perBeat, none ?? (r.perBeat == null ? rt.noSignal : `${fmt(r.perBeat, 1)} · ${rt.kinds[kind]}`)),
      ...row(rt.cfe, none ?? (r.cfe ? `${Math.round(r.cfe)} ms` : rt.cfeNone)),
      ...row(rt.cfae, none ?? (r.cfae ? rt.yes : rt.no)),
      ...row(rt.df, none ?? (r.df ? `${fmt(r.df, 2)} Hz` : rt.noSignal)),
      ...row(rt.regularity, none ?? fmt(r.regularity, 2)),
      ...group(rt.sheetGroup),
      ...row(rt.dfRange, c.dfRange ? `${fmt(c.dfRange.lo, 2)}-${fmt(c.dfRange.hi, 2)} Hz` : none),
      ...row(rt.truePs, fmt(c.stats.truePs, 1)),
      ...row(rt.mappedPs, fmt(c.stats.mappedPs, 1)),
      ...row(rt.precision, c.stats.precision == null ? '-' : `${Math.round(c.stats.precision * 100)} %`)
    ];
    if (c.core && c.core.perFrame < 2) items.push(...row(rt.core, `${Math.round(c.core.x)}, ${Math.round(c.core.y)} mm`), ...row(rt.spread, `${fmt(c.core.spread, 1)} mm`));
    if (c.medium) {
      const m = c.medium;
      items.push(...row(rt.erp, `${Math.round(m.erp)} ms`), ...row(rt.cv, `${fmt(m.cv, 3)} mm/ms`), ...row(rt.wavelength, `${fmt(m.wavelength, 1)} mm`), ...row(rt.perSide, fmt(m.perSide, 1)), ...row(rt.psStart, fmt(meanPs(c.sim, [0, 500]), 1)));
    }
    if (c.result) items.push(...row(state.ablation === 'none' ? rt.substrate : rt.outcome, tt.outcomes[c.result]));
    if (c.medium && c.end != null) items.push(...row(rt.afEnd, `${c.end} ms`));
    readout.replaceChildren(...items);
    const [text, level] = siteVerdict(c);
    verdict.textContent = text;
    verdict.dataset.level = level;
    const falsePs = state.resolution !== 'full' && c.stats.precision != null && c.stats.precision < 0.5;
    mapNote.textContent = falsePs ? tt.verdicts.falsePs : '';
    mapNote.hidden = !falsePs;
    ablationNote.textContent = tt.ablationText[state.ablation];
  }

  /** A lesson: one paragraph, or a lead sentence and numbered steps. */
  function renderLesson(text) {
    if (!Array.isArray(text)) { const p = el('p'); p.textContent = text; lesson.replaceChildren(p); return; }
    const [lead, ...steps] = text, p = el('p'), ol = el('ol');
    p.textContent = lead;
    ol.replaceChildren(...steps.map((step) => { const li = el('li'); li.textContent = step; return li; }));
    lesson.replaceChildren(p, ol);
  }

  function drawOnly() {
    if (!last) return;
    slider.value = String(state.frame);
    clock.textContent = `${T().time}: ${state.frame * FRAME_MS} ms`;
    drawMap(last);
    drawTrace(last);
    drawSpectrum(last);
  }

  function render() {
    const tt = T(), s = SCENARIOS[state.scenario];
    heading.textContent = tt.heading;
    intro.textContent = tt.intro;
    for (const span of side.querySelectorAll?.('[data-key]') || []) span.textContent = tt[span.dataset.key];
    sel.scenario.replaceChildren(...Object.keys(SCENARIOS).map((id) => option(id, tt.scenarios[id].name)));
    sel.scenario.value = state.scenario;
    sel.map.replaceChildren(...Object.keys(tt.maps).map((id) => option(id, tt.maps[id])));
    sel.map.value = state.map;
    sel.resolution.replaceChildren(...RESOLUTIONS.map((id) => option(id, tt.resolutions[id])));
    sel.resolution.value = state.resolution;
    sel.ablation.replaceChildren(...ABLATIONS.filter((id) => id !== 'cfae' || s.patch).map((id) => option(id, tt.ablations[id])));
    sel.ablation.value = state.ablation;
    for (const f of leverFields) f.hidden = !levers();
    if (levers()) {
      const b = base();
      sel.erp.replaceChildren(...ERP_SCALES.map((k) => option(String(k), tt.leverOption(k, `${Math.round(b.erp * k)} ms`))));
      sel.cv.replaceChildren(...CV_SCALES.map((k) => option(String(k), tt.leverOption(k, `${(b.cv * k).toFixed(3)} mm/ms`))));
      sel.erp.value = String(state.erp); sel.cv.value = String(state.cv);
    }
    const c = compute();
    last = c;
    const named = sites();
    sel.site.replaceChildren(option('', tt.sitePick), ...Object.keys(named).map((id) => option(id, tt.sites[id])));
    const hit = Object.entries(named).find(([, p]) => p[0] === state.site[0] && p[1] === state.site[1]);
    sel.site.value = hit ? hit[0] : '';
    playBtn.textContent = state.playing ? tt.pause : tt.play;
    playBtn.setAttribute('aria-pressed', String(state.playing));
    timeRow.hidden = !(state.map === 'activation' || state.map === 'phase');
    truthBtn.textContent = tt.truth;
    truthBtn.setAttribute('aria-pressed', String(state.truth));
    truthBtn.hidden = state.map !== 'phase';
    bridgeText.textContent = tt.bridge.text;
    open3dBtn.textContent = tt.bridge.button;
    renderLesson(tt.scenarios[state.scenario].lesson);
    truth.textContent = tt.scenarios[state.scenario].truth;
    source.textContent = tt.source;
    renderLegend(c);
    renderReading(c);
    drawOnly();
    return c;
  }

  // Redraw when the canvases change size (first layout, window, panel width).
  if (typeof globalThis.ResizeObserver === 'function') {
    let pending = false;
    const observer = new globalThis.ResizeObserver(() => {
      if (!state.active || pending) return;
      pending = true;
      globalThis.requestAnimationFrame(() => { pending = false; if (state.active) drawOnly(); });
    });
    observer.observe(mapCanvas); observer.observe(traceCanvas); observer.observe(spectrumCanvas);
  }

  return {
    element: root,
    render,
    setActive(flag) {
      state.active = Boolean(flag);
      root.hidden = !state.active;
      if (state.active) render(); else state.playing = false;
    },
    /** Test hooks. */
    set(patch) { Object.assign(state, patch); return render(); },
    getState: () => ({ ...state })
  };
}
