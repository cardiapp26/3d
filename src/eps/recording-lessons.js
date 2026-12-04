/**
 * Guided lessons of the EGM recording laboratory, in the order of Haq et al.,
 * Electrogram recording (IPEJ 2026): chain, filters, noise, unipolar, bipolar,
 * spacing/orientation, omnipolar, near-field discrimination. Two lessons follow
 * the Handbook, section 1.4B: surface vs intracardiac bands (Tracing 1.4b-i)
 * and filter artifacts (Tracing 1.4b-ii).
 * Each lesson fixes a clean teaching baseline, shows only its own traces and
 * controls, and lists experiment steps whose completion is read from the
 * simulated state and metrics (never from a click alone, except "observe").
 * Text lives in recording-text.js under the same lesson ids.
 */
import { EVENT_MS, filterSignal } from './recording-model.js';

const span = (r, key, from, to) => {
  const values = r.traces[key];
  if (!values) return null;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < r.times.length; i++) {
    const t = r.times[i];
    if (t < from || t > to) continue;
    if (values[i] < lo) lo = values[i];
    if (values[i] > hi) hi = values[i];
  }
  return Number.isFinite(hi - lo) ? hi - lo : null;
};
const SHARP = [EVENT_MS - 24, EVENT_MS - 12];
const LOCAL = [EVENT_MS - 30, EVENT_MS + 45];
const DEEP = [EVENT_MS + 75, EVENT_MS + 125];

/** Unipolar shape: an initial positive deflection before the steepest downstroke. */
function morphology(r, key) {
  const values = r.traces[key];
  let minIndex = -1, min = Infinity, max = -Infinity;
  for (let i = 0; i < r.times.length; i++) {
    if (r.times[i] < LOCAL[0] || r.times[i] > LOCAL[1]) continue;
    if (values[i] < min) { min = values[i]; minIndex = i; }
  }
  if (minIndex < 0) return null;
  const base = values[r.times.findIndex((t) => t >= LOCAL[0])];
  for (let i = 0; i <= minIndex; i++) if (r.times[i] >= LOCAL[0]) max = Math.max(max, values[i]);
  const depth = base - min, rise = max - base;
  if (!(depth > 0.05)) return null;
  return rise > 0.15 * depth ? 'rS' : 'QS';
}

/** Metric definitions: value from (result, state), unit and decimals. */
export const METRICS = {
  clippedPercent: { get: (r) => r.metrics.clippedPercent, unit: '%', digits: 2 },
  adcStep: { get: (r) => r.meta.adcStep * 1000, unit: 'µV', digits: 2 },
  levels: { get: (r, s) => 2 ** s.bits, unit: '', digits: 0 },
  nyquist: { get: (r, s) => s.sampleRate / 2, unit: 'Hz', digits: 0 },
  rawPp: { get: (r) => r.metrics.rawPp, unit: 'mV', digits: 2 },
  filteredPp: { get: (r) => r.metrics.filteredPp, unit: 'mV', digits: 2 },
  sharpRaw: { get: (r, s) => s.scenario === 'purkinje' ? span(r, 'raw', ...SHARP) : null, unit: 'mV', digits: 2 },
  sharpFiltered: { get: (r, s) => s.scenario === 'purkinje' ? span(r, 'filtered', ...SHARP) : null, unit: 'mV', digits: 2 },
  rawLat: { get: (r) => r.metrics.rawLat, unit: 'ms', digits: 1 },
  filteredLat: { get: (r) => r.metrics.filteredLat, unit: 'ms', digits: 1 },
  latShift: { get: (r) => r.metrics.latShift, unit: 'ms', digits: 1 },
  noiseRms: { get: (r) => r.metrics.noiseRms, unit: 'mV', digits: 3 },
  morphRaw: { get: (r) => morphology(r, 'raw'), unit: '' },
  morphFiltered: { get: (r) => morphology(r, 'filtered'), unit: '' },
  u1Pp: { get: (r) => span(r, 'u1', ...LOCAL), unit: 'mV', digits: 2 },
  u2Pp: { get: (r) => span(r, 'u2', ...LOCAL), unit: 'mV', digits: 2 },
  bipolarPp: { get: (r) => span(r, 'bipolar', ...LOCAL), unit: 'mV', digits: 2 },
  lagMs: { get: (r) => Math.abs(r.geometry.lagMs), unit: 'ms', digits: 1 },
  deepUni: { get: (r, s) => s.scenario === 'deep' ? span(r, 'u1', ...DEEP) : null, unit: 'mV', digits: 2 },
  deepBi: { get: (r, s) => s.scenario === 'deep' ? span(r, 'bipolar', ...DEEP) : null, unit: 'mV', digits: 2 },
  bxPp: { get: (r) => r.meta.omniAvailable ? span(r, 'fieldX', ...LOCAL) : null, unit: 'mV', digits: 2 },
  byPp: { get: (r) => r.meta.omniAvailable ? span(r, 'fieldY', ...LOCAL) : null, unit: 'mV', digits: 2 },
  virtualPp: { get: (r) => r.meta.omniAvailable ? span(r, 'virtual', ...LOCAL) : null, unit: 'mV', digits: 2 },
  omniPp: { get: (r) => r.meta.omniAvailable ? span(r, 'omni', ...LOCAL) : null, unit: 'mV', digits: 2 },
  direction: { get: (r) => r.meta.omniAvailable ? omniAngle(r) : null, unit: '°', digits: 0 },
  farU1: { get: (r) => span(r, 'far', 0, 600), unit: 'mV', digits: 2 },
  tripolarPp: { get: (r) => span(r, 'tripolar', ...LOCAL), unit: 'mV', digits: 2 },
  multipolarPp: { get: (r) => span(r, 'multipolar', ...LOCAL), unit: 'mV', digits: 2 },
  // Handbook filter-artifact readouts (null outside their scenario).
  hisRaw: { get: (r) => r.metrics.hisRaw, unit: '%', digits: 0 },
  hisFiltered: { get: (r) => r.metrics.hisFiltered, unit: '%', digits: 0 },
  ringing: { get: (r) => r.metrics.ringing, unit: 'mV', digits: 2 },
  stimWidthRaw: { get: (r) => r.metrics.stimWidthRaw, unit: 'ms', digits: 1 },
  stimWidth: { get: (r) => r.metrics.stimWidth, unit: 'ms', digits: 1 },
  aWidth: { get: (r) => r.metrics.aWidth, unit: 'ms', digits: 1 },
  // Handbook surface vs intracardiac band readouts (null outside the strip lesson).
  pKept: { get: (r) => r.metrics.pKept, unit: '%', digits: 0 },
  tKept: { get: (r) => r.metrics.tKept, unit: '%', digits: 0 },
  surfaceR: { get: (r) => r.metrics.surfaceR, unit: '', digits: 2 },
  slowShare: { get: (r) => r.metrics.slowShare, unit: '%', digits: 0 }
};

/* ----- Handbook 1.4B, Tracing 1.4b-i: one sinus beat on surface and intracardiac channels ----- */

const STRIP_FS = 2000;
const STRIP_TIMES = Object.freeze(Array.from({ length: 600 * STRIP_FS / 1000 + 1 }, (_, i) => i * 1000 / STRIP_FS));
/** Filter presets of Tracing 1.4b-i as [HPF, LPF] Hz per channel group. The book text gives intracardiac LPF about 500 Hz; the tracing uses 400. */
export const BAND_PRESETS = Object.freeze({
  wide: Object.freeze({ surface: [0.05, 400], intracardiac: [0.05, 400] }),
  hp30: Object.freeze({ surface: [30, 400], intracardiac: [30, 400] }),
  split: Object.freeze({ surface: [0.05, 200], intracardiac: [30, 400] })
});
export const BAND_PRESET_IDS = Object.keys(BAND_PRESETS);
// Teaching values (mV, ms), not patient data: P 110 ms, AH 55, HV 45, QRS onset about 220, T peak 470.
// Surface P and T are slow Gaussians; QRS is q, R, s Gaussians. Intracardiac local deflections are sharp
// biphasic potentials (sigma 2.5 ms); each channel also carries slow far-field and repolarization waves.
const SURFACE = Object.freeze({
  I: { p: 0.08, q: -0.05, r: 0.6, s: -0.1, t: 0.2 },
  II: { p: 0.15, q: -0.05, r: 1.0, s: -0.15, t: 0.3 },
  V1: { p: 0.08, q: 0, r: 0.25, s: -0.9, t: 0.1 }
});
const INTRACARDIAC = Object.freeze({
  HRA: { local: [[85, 1.5]], slow: [[100, 0.5, 25], [245, -0.3, 30]] },
  hisD: { local: [[125, 0.4], [178, 0.15], [232, 0.8]], slow: [[245, 0.6, 30], [470, 0.4, 45]] },
  hisP: { local: [[122, 1.0], [178, 0.08], [234, 0.5]], slow: [[245, 0.5, 30], [470, 0.3, 45]] },
  RV: { local: [[240, 2.0]], slow: [[248, 1.0, 25], [470, 0.8, 45]] }
});
export const STRIP_CHANNELS = Object.freeze([...Object.keys(SURFACE), ...Object.keys(INTRACARDIAC)]);
const gauss = (t, at, w) => Math.exp(-0.5 * ((t - at) / w) ** 2);
const biphasic = (t, at, w = 2.5) => { const x = (t - at) / w; return -x * Math.exp(0.5 - 0.5 * x * x); };
const wave = (fn) => STRIP_TIMES.map(fn);
const sum = (...parts) => parts[0].map((_, i) => parts.reduce((s, p) => s + p[i], 0));
const peak = (a) => Math.max(...a) - Math.min(...a);
function correlation(a, b) {
  const n = a.length, ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n;
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < n; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2; }
  return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0;
}
/** Linear components of each channel: surface P, QRS, T; intracardiac local and slow. */
const STRIP_PARTS = Object.freeze({
  ...Object.fromEntries(Object.entries(SURFACE).map(([key, c]) => [key, {
    group: 'surface',
    p: wave((t) => c.p * gauss(t, 110, 24)),
    qrs: wave((t) => c.q * gauss(t, 228, 6) + c.r * gauss(t, 245, 9) + c.s * gauss(t, 265, 9)),
    t: wave((t) => c.t * gauss(t, 470, 40))
  }])),
  ...Object.fromEntries(Object.entries(INTRACARDIAC).map(([key, c]) => [key, {
    group: 'intracardiac',
    local: wave((t) => c.local.reduce((s, [at, a]) => s + a * biphasic(t, at), 0)),
    slow: wave((t) => c.slow.reduce((s, [at, a, w]) => s + a * gauss(t, at, w), 0))
  }]))
});

/**
 * Filters the strip with one preset (same causal filters as the recording chain).
 * Metrics come from the linear parts: P and T kept in lead II, the worst surface
 * shape correlation with the raw lead, and the largest intracardiac share of
 * slow components relative to the local deflections.
 */
export function simulateBands(options = {}) {
  const preset = BAND_PRESETS[options.preset] ? options.preset : 'split';
  const bands = BAND_PRESETS[preset];
  const filter = (values, group) => filterSignal(values, { fs: STRIP_FS, hp: bands[group][0], lp: bands[group][1] });
  const raw = {}, traces = {}, surfaceR = [], slowShare = [];
  for (const [key, part] of Object.entries(STRIP_PARTS)) {
    raw[key] = part.group === 'surface' ? sum(part.p, part.qrs, part.t) : sum(part.local, part.slow);
    traces[key] = filter(raw[key], part.group);
    if (part.group === 'surface') surfaceR.push(correlation(traces[key], raw[key]));
    else slowShare.push(peak(filter(part.slow, part.group)) / peak(filter(part.local, part.group)) * 100);
  }
  const lead = STRIP_PARTS.II;
  const metrics = {
    pKept: peak(filter(lead.p, 'surface')) / peak(lead.p) * 100,
    tKept: peak(filter(lead.t, 'surface')) / peak(lead.t) * 100,
    surfaceR: Math.min(...surfaceR),
    slowShare: Math.max(...slowShare)
  };
  const warnings = [
    ...(metrics.pKept < 10 ? ['surface-pt-lost'] : []),
    ...(metrics.slowShare > 10 ? ['intracardiac-slow'] : [])
  ];
  const groups = Object.fromEntries(Object.entries(STRIP_PARTS).map(([key, part]) => [key, part.group]));
  return { kind: 'bands', state: { preset }, bands, times: STRIP_TIMES, groups, raw, traces, metrics, warnings };
}

/** Reconstructed maximal direction folded into the 0–180° virtual-bipole range. */
export function omniAngle(r) {
  const d = ((r.geometry.direction % 180) + 180) % 180;
  return Math.round(d);
}

/** Every metric by default; a lesson with its own simulator passes only its keys. */
export function computeMetrics(result, state, keys = Object.keys(METRICS)) {
  const out = {};
  for (const key of keys) {
    const value = METRICS[key].get(result, state);
    out[key] = value === undefined ? null : value;
  }
  return out;
}

const QUIET = { mains: 0, mismatch: 0, notch: 0, contact: 1, gain: 1, bits: 12, antiAlias: true, virtualAngle: 0 };

export const LESSONS = [
  {
    id: 'chain', diagram: 'pipeline', extra: 'adc',
    traces: ['raw', 'sampled', 'filtered'],
    controls: ['gain', 'bits', 'sampleRate', 'antiAlias'],
    scenarios: ['purkinje', 'passing'],
    base: { ...QUIET, scenario: 'purkinje', recordingType: 'unipolar', sampleRate: 2000, hp: 0.5, lp: 500 },
    metrics: ['clippedPercent', 'adcStep', 'levels', 'nyquist', 'rawPp', 'filteredPp'],
    warnings: ['clipping', 'aliasing', 'bandwidth-limited'],
    steps: [
      { apply: { gain: 16 }, done: (s, m) => m.clippedPercent > 0 },
      { apply: { display: 1 }, done: (s, m) => s.display <= 1 && m.clippedPercent > 0 },
      { apply: { gain: 1, bits: 8 }, done: (s, m) => s.bits === 8 && m.clippedPercent === 0 },
      { apply: { bits: 12, sampleRate: 250, antiAlias: false }, done: (s) => s.sampleRate <= 250 && !s.antiAlias }
    ]
  },
  {
    id: 'filter', diagram: 'pipeline', extra: 'spectrum',
    traces: ['raw', 'filtered'],
    controls: ['hp', 'lp'],
    scenarios: ['purkinje', 'passing'],
    base: { ...QUIET, scenario: 'purkinje', recordingType: 'unipolar', sampleRate: 4000, hp: 0.5, lp: 500 },
    metrics: ['rawPp', 'filteredPp', 'sharpRaw', 'sharpFiltered', 'rawLat', 'filteredLat', 'latShift'],
    warnings: [],
    lat: true,
    steps: [
      { apply: { hp: 30 }, done: (s) => s.hp >= 30 && s.lp >= 500 },
      { apply: { hp: 100 }, done: (s) => s.hp >= 100 },
      { apply: { hp: 16, lp: 120 }, done: (s) => s.hp === 16 && s.lp === 120 },
      { apply: { hp: 16, lp: 500 }, done: (s, m, done) => done.has(2) && s.hp === 16 && s.lp >= 500 }
    ]
  },
  {
    id: 'noise', diagram: 'amplifier', extra: null, checklist: true,
    traces: ['u1', 'u2', 'raw', 'filtered'],
    controls: ['mains', 'mismatch', 'notch'],
    scenarios: ['passing'],
    base: { ...QUIET, scenario: 'passing', recordingType: 'bipolar', angle: 0, spacing: 3, mains: 0.3, sampleRate: 2000, hp: 16, lp: 500 },
    metrics: ['noiseRms', 'rawPp', 'filteredPp'],
    warnings: ['reference-imbalance'],
    steps: [
      { apply: { mismatch: 0.6 }, done: (s) => s.mismatch >= 0.5 },
      { apply: { notch: 60 }, done: (s) => s.notch === 60 && s.mismatch > 0 && s.mains > 0 },
      { apply: { notch: 50 }, done: (s) => s.notch === 50 && s.mismatch > 0 && s.mains > 0 },
      { apply: { notch: 0, mismatch: 0 }, done: (s, m, done) => done.has(0) && s.notch === 0 && s.mismatch === 0 }
    ]
  },
  {
    // Handbook 1.4B, Tracing 1.4b-i: one beat on I, II, V1, HRA, His d/p and RV under three
    // filter presets. Surface needs 0.05 Hz HPF for P and T; intracardiac needs 30 Hz HPF.
    id: 'bands', diagram: 'none', extra: null, strip: true, simulate: simulateBands,
    traces: STRIP_CHANNELS,
    controls: ['preset'],
    scenarios: ['sinus-strip'],
    base: { scenario: 'sinus-strip', preset: 'split', display: 1, zoom: 1 },
    metrics: ['pKept', 'tKept', 'surfaceR', 'slowShare'],
    warnings: ['surface-pt-lost', 'intracardiac-slow'],
    steps: [
      { apply: { preset: 'wide' }, done: (s, m) => s.preset === 'wide' && m.slowShare > 20 },
      { apply: { preset: 'hp30' }, done: (s, m) => s.preset === 'hp30' && m.pKept < 10 && m.tKept < 10 && m.surfaceR < 0.5 },
      { apply: { preset: 'split' }, done: (s, m, done) => done.has(1) && s.preset === 'split' && m.surfaceR >= 0.98 && m.pKept >= 95 && m.slowShare < 5 }
    ]
  },
  {
    // Handbook 1.4B, Tracing 1.4b-ii: a notch buries the small His in ringing;
    // a 20 Hz LPF turns the atrial pacing stimulus into an EGM-like deflection.
    id: 'artifacts', diagram: 'pipeline', extra: null,
    traces: ['raw', 'filtered'],
    controls: ['notch', 'lp', 'hp'],
    scenarios: ['his-hum', 'paced-atrium'],
    base: { ...QUIET, scenario: 'his-hum', recordingType: 'unipolar', mains: 0.01, sampleRate: 4000, hp: 30, lp: 500, display: 1, zoom: 2 },
    metrics: ['hisRaw', 'hisFiltered', 'ringing', 'stimWidthRaw', 'stimWidth', 'aWidth'],
    warnings: ['notch-ringing', 'stimulus-like-egm'],
    steps: [
      { apply: { scenario: 'his-hum', notch: 0, lp: 500, display: 0.5 }, observe: true },
      { apply: { scenario: 'his-hum', notch: 50 }, done: (s, m) => s.scenario === 'his-hum' && s.notch > 0 && m.hisFiltered < 0.3 * m.hisRaw },
      { apply: { scenario: 'paced-atrium', notch: 0, lp: 20, display: 0.5 }, done: (s, m) => s.scenario === 'paced-atrium' && m.stimWidth > 15 },
      { apply: { scenario: 'paced-atrium', notch: 0, lp: 500 }, done: (s, m, done) => done.has(2) && s.scenario === 'paced-atrium' && s.notch === 0 && s.lp >= 240 }
    ]
  },
  {
    id: 'unipolar', diagram: 'tissue', extra: 'derivative',
    traces: ['raw', 'filtered'],
    controls: ['hp'],
    scenarios: ['passing', 'focus', 'breakthrough'],
    base: { ...QUIET, scenario: 'passing', recordingType: 'unipolar', sampleRate: 2000, hp: 0.5, lp: 500 },
    metrics: ['morphRaw', 'morphFiltered', 'rawLat', 'filteredLat', 'rawPp', 'filteredPp'],
    warnings: [],
    lat: true,
    steps: [
      { apply: { scenario: 'passing', playing: true }, observe: true },
      { apply: { scenario: 'focus' }, done: (s) => s.scenario === 'focus' },
      { apply: { scenario: 'breakthrough' }, done: (s) => s.scenario === 'breakthrough' },
      { apply: { scenario: 'passing', hp: 30 }, done: (s) => s.scenario === 'passing' && s.hp >= 30 }
    ]
  },
  {
    id: 'bipolar', diagram: 'tissue', extra: null,
    traces: ['u1', 'u2', 'bipolar'],
    controls: ['contact'],
    scenarios: ['passing'],
    base: { ...QUIET, scenario: 'passing', angle: 0, spacing: 3, mains: 0.12 },
    metrics: ['u1Pp', 'u2Pp', 'bipolarPp', 'lagMs'],
    warnings: ['contact'],
    steps: [
      { apply: {}, observe: true },
      { apply: { contact: 0 }, done: (s) => s.contact <= 0.1 },
      { apply: { contact: 0.5 }, done: (s) => s.contact >= 0.3 && s.contact <= 0.7 }
    ]
  },
  {
    id: 'spacing', diagram: 'tissue', extra: 'orientation',
    traces: ['u1', 'u2', 'bipolar'],
    controls: ['angle', 'spacing'],
    scenarios: ['passing', 'deep'],
    base: { ...QUIET, scenario: 'passing', angle: 0, spacing: 3 },
    metrics: ['u1Pp', 'bipolarPp', 'lagMs', 'deepUni', 'deepBi'],
    warnings: [],
    steps: [
      { apply: { scenario: 'passing', angle: 90 }, done: (s) => s.scenario === 'passing' && s.angle >= 85 && s.angle <= 95 },
      { apply: { scenario: 'passing', angle: 0, spacing: 10 }, done: (s) => s.scenario === 'passing' && s.angle <= 10 && s.spacing >= 8 },
      { apply: { scenario: 'deep', angle: 0, spacing: 2 }, done: (s) => s.scenario === 'deep' && s.spacing <= 2.5 && s.angle <= 30 },
      { apply: { scenario: 'deep', angle: 0, spacing: 10 }, done: (s) => s.scenario === 'deep' && s.spacing >= 8 && s.angle <= 30 }
    ]
  },
  {
    id: 'omni', diagram: 'tissue', extra: 'loop',
    traces: ['fieldX', 'fieldY', 'virtual', 'omni'],
    controls: ['angle', 'virtualAngle'],
    scenarios: ['passing', 'collision', 'focus'],
    base: { ...QUIET, scenario: 'passing', angle: 70, spacing: 3 },
    metrics: ['bxPp', 'byPp', 'virtualPp', 'omniPp', 'direction'],
    warnings: ['planar-assumption', 'collision', 'nonplanar-source'],
    steps: [
      { apply: {}, observe: true },
      { apply: { virtualAngle: 'omni' }, done: (s, m) => m.omniPp > 0 && m.virtualPp >= 0.97 * m.omniPp },
      { apply: { angle: 10 }, done: (s) => s.scenario === 'passing' && Math.abs(s.angle - 70) >= 30 },
      { apply: { scenario: 'collision' }, done: (s) => s.scenario === 'collision' }
    ]
  },
  {
    id: 'nearfield', diagram: 'tissue', extra: 'spectrum',
    traces: ['u1', 'far', 'multipolar', 'tripolar'],
    controls: ['spacing'],
    scenarios: ['passing', 'shared-local', 'purkinje'],
    base: { ...QUIET, scenario: 'passing', recordingType: 'unipolar', angle: 0, spacing: 3, sampleRate: 2000, hp: 0.5, lp: 500 },
    metrics: ['u1Pp', 'farU1', 'tripolarPp', 'multipolarPp'],
    warnings: ['shared-local-loss'],
    steps: [
      { apply: { scenario: 'passing' }, observe: true },
      { apply: { scenario: 'shared-local' }, done: (s) => s.scenario === 'shared-local' },
      { apply: { scenario: 'purkinje' }, done: (s) => s.scenario === 'purkinje' }
    ]
  }
];

export const LESSON_IDS = LESSONS.map((l) => l.id);
export const lessonById = (id) => LESSONS.find((l) => l.id === id) || LESSONS[0];
