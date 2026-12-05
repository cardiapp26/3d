/*
 * AF mapping teaching model (pure). A 48 x 48 mm sheet of atrial muscle
 * simulated as an excitable medium (Barkley; the Bär-Eiswirth variant for
 * spiral breakup; Barkley's semi-implicit step). Two scenarios: a stable
 * rotor beside a fibrotic patch (staggered non-conducting septa in less
 * excitable tissue: the patch follows the rotor 2:1 in its middle, and at its
 * border the electrode straddles septa and records double potentials), and
 * multiple wavelets with short-lived, wandering rotors. From three seconds of
 * activity the model reads what AF mapping systems read, all from one
 * unipolar-like electrogram per site (the downstroke of activation averaged
 * over the electrode): its amplitude (no signal below a noise floor), its
 * deflections above a detection threshold and their mean interval (CFE-mean;
 * CFAE below 120 ms), the dominant frequency (DF, 3-12 Hz) of the rectified
 * signal and its regularity, and the phase. The true phase singularities (PS)
 * come from the full state of the medium; the mapped ones from the Hilbert
 * phase of the signals at the electrodes, on the full grid or on a 64-pole
 * basket (8 x 8, 6 mm apart), optionally with half the electrodes out of
 * contact (their signal interpolated). Ablation turns pixels into lesions and
 * the run continues from the same moment. In the multiple wavelet scenario
 * the refractory period (ERP) and the conduction velocity (CV) can be changed
 * from that same moment too: the wavelength (CV x ERP) sets how many wavelets
 * the sheet holds, and with too few AF dies out (Handbook 3.6A).
 * After Cardiac Mapping 5th ed. (Wiley 2019), chapters 38 (rotor mapping),
 * 52 (electrogram-based mapping, CFAE and DF) and 53 (phase mapping).
 * Schematic medium; the numbers are the model's own.
 */

export const N = 48;                     // pixels per side, 1 mm each
export const FRAME_MS = 2;               // ms between stored frames
export const RECORD_MS = 3000;
export const LEVEL = 65535;               // stored u and v: 0..LEVEL over 0..1
export const FRAMES = RECORD_MS / FRAME_MS;
export const RESOLUTIONS = Object.freeze(['full', 'basket', 'basketPoor']);
export const CFAE_MS = 120;
// Electrogram units: the remote tissue of the rotor scenario peaks at about 0.13.
export const THRESHOLD = 0.01;            // a deflection must reach this (about 8 % of remote tissue), as a CFE algorithm's sensitivity
export const NOISE = 0.005;               // below this peak the site has no signal (DF, CFE-mean and phase are not computed)
const ACTIVE_U = 0.2;                     // a pixel whose u never reaches this is silent (it only follows its neighbours electrotonically)
const BASKET = { first: 3, step: 6, count: 8 };
const DT = 0.02;
const ELECTRODE = 1.5;                   // electrode radius (pixels)
const DF_BAND = [3, 12];                 // Hz (above it, the harmonic of a fractionated beat)

const key = (x, y) => y * N + x;
export const pixelOf = (k) => [k % N, Math.floor(k / N)];
const hash = (x, y, s = 0) => { let h = Math.imul(x * 374761393 + y * 668265263 + s * 1442695041, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

/**
 * Fibrotic patch: non-conducting septa 1 mm wide along the fibres (columns
 * every other millimetre), each a run of `len` mm broken by `gap` mm, the
 * runs of neighbouring septa staggered like bricks. A wave along the fibres
 * runs in the corridors; across them it zig-zags through the gaps.
 */
function septa([x0, y0, x1, y1], { spacing, len, gap }) {
  const out = [];
  for (let i = 0, x = x0 + 1; x <= x1 - 1; i++, x += spacing) {
    const offset = i % 2 ? Math.floor((len + gap) / 2) : 0;
    for (let y = y0; y <= y1; y++) if ((y - y0 + offset) % (len + gap) < len) out.push(key(x, y));
  }
  return out;
}

const PATCH_B = 0.12;   // less excitable, longer refractory tissue in the fibrotic patch: fibrillatory conduction

/** Per-pixel excitability (b) of a scenario, or null when uniform. */
function excitability(s) {
  if (!s.patch) return null;
  const out = new Float32Array(N * N).fill(s.medium.b);
  const [x0, y0, x1, y1] = s.patch.rect;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out[key(x, y)] = s.patch.b;
  return out;
}

export const SCENARIOS = Object.freeze({
  rotor: {
    medium: { eps: 0.02, a: 0.75, b: 0.02, breakup: false, dx: 0.3 }, msPerUnit: 40, warmup: 60,
    start: { x: 20, y: 22 }, patch: { rect: [31, 6, 45, 40], b: PATCH_B }, fibrosis: septa([31, 6, 45, 40], { spacing: 2, len: 5, gap: 1 }),
    // fibrosis: the patch border (double potentials across a septum); block: the middle of the patch (2:1 conduction).
    sites: { fibrosis: [40, 7], block: [37, 22], periphery: [7, 7] }
  },
  wavelets: {
    medium: { eps: 0.07, a: 0.84, b: 0.07, breakup: true, dx: 1.0 }, msPerUnit: 28, warmup: 140,
    start: { x: 24, y: 24 }, fibrosis: [], sites: { centre: [24, 24], edge: [6, 6] }, levers: true
  }
});

// ---- substrate levers (Handbook 3.6A) --------------------------------------------
// ERP and CV as multiples of the medium's own. Scaling time by f (ms per unit) and
// space by f (mm per unit) multiplies the ERP by f at the same CV; scaling space by g
// multiplies the CV by g. On the fixed 1 mm grid both shrink dx, so the wavelength
// (CV x ERP) grows against the 48 mm sheet. Teaching steps, chosen so that the
// sheet holds AF at the baseline and loses it from 1.6 x ERP or 1.25 x CV.
export const ERP_SCALES = Object.freeze([0.8, 1, 1.25, 1.6, 2]);
export const CV_SCALES = Object.freeze([0.8, 1, 1.25]);
export const BASE_SUBSTRATE = Object.freeze({ erp: 1, cv: 1 });
const substrateKey = (sub) => `${sub.erp}x${sub.cv}`;

/** The medium and time scale of a scenario with a substrate ({ erp, cv } multiples); only scenarios with levers change. */
function scaled(id, sub = BASE_SUBSTRATE) {
  const s = SCENARIOS[id];
  if (!s.levers) return { m: s.medium, msPerUnit: s.msPerUnit };
  return { m: { ...s.medium, dx: s.medium.dx / (sub.erp * sub.cv) }, msPerUnit: s.msPerUnit * sub.erp };
}

// ---- simulation ---------------------------------------------------------------
const cache = new Map();
const cached = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };

function neighbours(blocked) {
  const list = [];
  for (let k = 0; k < N * N; k++) {
    const [x, y] = pixelOf(k);
    list.push([x > 0 ? k - 1 : -1, x < N - 1 ? k + 1 : -1, y > 0 ? k - N : -1, y < N - 1 ? k + N : -1].filter((m) => m >= 0 && !blocked[m]));
  }
  return list;
}

/** Integrate the medium for a number of time units from a state (u, v); blocked pixels stay at rest. */
function integrate(m, u, v, blocked, units, onStep, bOf = null) {
  const nb = neighbours(blocked), lap = new Float32Array(N * N), h2 = m.dx * m.dx;
  const steps = Math.round(units / DT);
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < N * N; k++) {
      if (blocked[k]) { lap[k] = 0; continue; }
      const list = nb[k];
      let sum = 0;
      for (let i = 0; i < list.length; i++) sum += u[list[i]];
      lap[k] = (sum - list.length * u[k]) / h2;
    }
    for (let k = 0; k < N * N; k++) {
      if (blocked[k]) { u[k] = 0; v[k] = 0; continue; }
      // Diffusion explicit, reaction with Barkley's semi-implicit step (stable at dt = eps).
      const uu = Math.min(1, Math.max(0, u[k] + DT * lap[k])), th = (v[k] + (bOf ? bOf[k] : m.b)) / m.a, r = (DT / m.eps) * (uu - th);
      u[k] = uu < th ? uu / (1 - r * (1 - uu)) : (uu + r * uu) / (1 + r * uu);
      const g = m.breakup ? (uu < 1 / 3 ? 0 : uu <= 1 ? 1 - 6.75 * uu * (uu - 1) ** 2 : 1) : uu;
      v[k] += DT * (g - v[k]);
    }
    if (onStep) onStep(s);
  }
}

/** Broken wavefront whose free end becomes the rotor tip near the start point. */
function initial(s) {
  const u = new Float32Array(N * N), v = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = key(x, y);
    if (x < s.start.x && y < s.start.y) u[k] = 1;
    if (x < s.start.x && y >= s.start.y) v[k] = s.medium.a / 2 + 0.3;
  }
  return { u, v };
}

/**
 * Three seconds of activity: u and v at every pixel every FRAME_MS (bytes,
 * 16-bit, 0..LEVEL over 0..1: an 8-bit step is coarse enough to show as
 * noise in the derivative), after a warm-up. lesions: pixel keys ablated at the
 * start of the recording (the AF state before them is the same).
 */
export function simulate(id, lesions = [], substrate = BASE_SUBSTRATE) {
  const sub = SCENARIOS[id].levers ? substrate : BASE_SUBSTRATE;
  const simKey = `${id}|${substrateKey(sub)}|${[...lesions].sort((a, b) => a - b).join(',')}`;
  return cached(`sim|${simKey}`, () => {
    const s = SCENARIOS[id], { m, msPerUnit } = scaled(id, sub);
    const blocked = new Uint8Array(N * N);
    for (const k of s.fibrosis) blocked[k] = 1;
    const start = warm(id);
    const u = Float32Array.from(start.u), v = Float32Array.from(start.v);
    for (const k of lesions) { blocked[k] = 1; u[k] = 0; v[k] = 0; }
    const U = new Uint16Array(FRAMES * N * N), V = new Uint16Array(FRAMES * N * N);
    const prevU = Float32Array.from(u), prevV = Float32Array.from(v);
    let frame = 0;
    const toLevel = (x) => Math.max(0, Math.min(LEVEL, Math.round(x * LEVEL)));
    // a: weight of the state after the step against the one before it.
    const store = (a) => {
      for (let k = 0; k < N * N; k++) { U[frame * N * N + k] = toLevel(prevU[k] + a * (u[k] - prevU[k])); V[frame * N * N + k] = toLevel(prevV[k] + a * (v[k] - prevV[k])); }
      frame++;
    };
    store(1);
    // A solver step (DT x msPerUnit: 0.8 ms in the rotor) does not divide FRAME_MS: taking the state
    // of the step that first passes a frame time would space the frames 2.4 and 1.6 ms apart in
    // turn, and the electrogram (a time derivative) would alternate by half. Interpolate instead.
    const msPerStep = DT * msPerUnit, units = ((FRAMES - 1) * FRAME_MS) / msPerUnit;
    integrate(m, u, v, blocked, units + DT, (step) => {
      while (frame < FRAMES && frame * FRAME_MS <= (step + 1) * msPerStep) store((frame * FRAME_MS - step * msPerStep) / msPerStep);
      prevU.set(u); prevV.set(v);
    }, excitability(s));
    while (frame < FRAMES) store(1);
    return { id, key: simKey, substrate: sub, U, V, blocked, lesions: new Set(lesions) };
  });
}

/** The state after the warm-up at the baseline substrate (shared by every run of a scenario: levers and lesions act from the same moment). */
function warm(id) {
  return cached(`warm|${id}`, () => {
    const s = SCENARIOS[id];
    const blocked = new Uint8Array(N * N);
    for (const k of s.fibrosis) blocked[k] = 1;
    const { u, v } = initial(s);
    integrate(s.medium, u, v, blocked, s.warmup, null, excitability(s));
    return { u, v };
  });
}

// ---- signals -----------------------------------------------------------------------
/** u of one pixel over the recording (0..1). */
export function trace(sim, k) {
  const out = new Float32Array(FRAMES);
  for (let f = 0; f < FRAMES; f++) out[f] = sim.U[f * N * N + k] / LEVEL;
  return out;
}

/** Pixels under an electrode centred on (x, y). */
function footprint(x, y) {
  const out = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const px = x + dx, py = y + dy;
    if (px < 0 || py < 0 || px >= N || py >= N || Math.hypot(dx, dy) > ELECTRODE) continue;
    out.push(key(px, py));
  }
  return out;
}

/**
 * Unipolar-like electrogram at (x, y): minus the rate of rise of activation,
 * averaged over the electrode (so asynchronous activation under it, as in
 * fibrosis, gives several deflections). Arbitrary units, one value per frame.
 */
export function electrogram(sim, [x, y]) {
  return cached(`egm|${sim.key}|${x},${y}`, () => {
    const cells = footprint(x, y).filter((k) => !sim.blocked[k]);
    const out = new Float32Array(FRAMES);
    if (!cells.length) return out;
    for (const k of cells) {
      const u = trace(sim, k);
      for (let f = 1; f < FRAMES; f++) out[f] -= Math.max(0, u[f] - u[f - 1]) / cells.length;
    }
    return out;
  });
}

/** Deflection times (ms): local minima that reach the detection threshold, at least 20 ms apart. */
export function deflections(egm, threshold = THRESHOLD) {
  const out = [];
  for (let f = 1; f < FRAMES - 1; f++) {
    if (egm[f] > -threshold || egm[f] > egm[f - 1] || egm[f] > egm[f + 1]) continue;
    const t = f * FRAME_MS;
    if (out.length && t - out[out.length - 1] < 20) { if (egm[f] < egm[out[out.length - 1] / FRAME_MS]) out[out.length - 1] = t; continue; }
    out.push(t);
  }
  return out;
}

/** Mean interval between deflections (CFE-mean, ms); null with fewer than 3. */
export function cfeMean(times) {
  if (times.length < 3) return null;
  return (times[times.length - 1] - times[0]) / (times.length - 1);
}

// ---- spectrum ----------------------------------------------------------------------
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const a = i + j, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

/**
 * Dominant frequency (Hz) of an electrogram: rectified, smoothed, Hann
 * window, the largest peak in 3-12 Hz; regularity index = share of the band
 * power within 0.75 Hz of it. spectrum: [Hz, power] for drawing.
 */
export function dominantFrequency(egm) {
  const size = 2048;
  const re = new Float64Array(size), im = new Float64Array(size);
  const sm = 10;   // +-20 ms: the components of one fractionated beat merge
  const smooth = new Float64Array(FRAMES);
  for (let f = 0; f < FRAMES; f++) {
    let s = 0;
    for (let d = -sm; d <= sm; d++) s += Math.abs(egm[Math.min(FRAMES - 1, Math.max(0, f + d))]);
    smooth[f] = s / (2 * sm + 1);
  }
  // Remove the mean before the window: removing it after leaves a windowed offset, a large peak below 1 Hz.
  const mean = smooth.reduce((a, b) => a + b, 0) / FRAMES;
  for (let f = 0; f < FRAMES; f++) re[f] = (smooth[f] - mean) * (0.5 - 0.5 * Math.cos((2 * Math.PI * f) / (FRAMES - 1)));
  fft(re, im);
  const hzPerBin = 1000 / FRAME_MS / size;
  const spectrum = [];
  let peak = 0, peakAt = 0, band = 0;
  for (let i = 1; i < size / 2; i++) {
    const hz = i * hzPerBin;
    if (hz > 25) break;
    const p = re[i] * re[i] + im[i] * im[i];
    spectrum.push([hz, p]);
    if (hz < DF_BAND[0] || hz > DF_BAND[1]) continue;
    band += p;
    if (p > peak) { peak = p; peakAt = hz; }
  }
  const near = spectrum.filter(([hz]) => Math.abs(hz - peakAt) <= 0.75).reduce((s, [, p]) => s + p, 0);
  return { df: peak ? Math.round(peakAt * 100) / 100 : null, regularity: band ? near / band : 0, spectrum };
}

/** Largest deflection of an electrogram (its most negative value, as a positive number). */
export function peakOf(egm) {
  let p = 0;
  for (let f = 0; f < egm.length; f++) if (-egm[f] > p) p = -egm[f];
  return p;
}

/** The median peak of the sheet's electrograms (every 3 mm): the reference for a site's amplitude. */
export function typicalPeak(sim) {
  return cached(`typ|${sim.key}`, () => {
    const peaks = [];
    for (let y = 4; y < N - 2; y += 3) for (let x = 4; x < N - 2; x += 3) peaks.push(peakOf(electrogram(sim, [x, y])));
    peaks.sort((a, b) => a - b);
    return peaks[Math.floor(peaks.length / 2)];
  });
}

/**
 * Everything a mapping system reads at one site, from the same electrogram,
 * so the numbers agree with the trace: the peak and its share of the sheet's
 * typical one, no signal below NOISE (then no DF, deflections or CFE-mean), the
 * deflections that reach THRESHOLD, CFE-mean and CFAE, DF and regularity,
 * and deflections per beat (deflections / (DF x 3 s): 1 a single potential,
 * about 2 double potentials, 0 a signal under the threshold).
 */
export function reading(sim, site) {
  return cached(`read|${sim.key}|${site[0]},${site[1]}`, () => {
    const egm = electrogram(sim, site);
    const peak = peakOf(egm), remote = typicalPeak(sim);
    const silent = peak < NOISE;
    const times = silent ? [] : deflections(egm);
    const spec = dominantFrequency(egm);
    const df = silent ? null : spec.df;
    const cfe = cfeMean(times);
    return {
      egm, peak, amplitude: remote ? peak / remote : 0, silent, times, cfe, cfae: cfe != null && cfe < CFAE_MS,
      df, regularity: silent ? 0 : spec.regularity, spectrum: spec.spectrum,
      perBeat: df ? times.length / (df * RECORD_MS / 1000) : null
    };
  });
}

// ---- phase -------------------------------------------------------------------------
const wrap = (d) => d - 2 * Math.PI * Math.round(d / (2 * Math.PI));

/** Hilbert phase (radians, -pi..pi) of a signal, one value per frame. */
export function hilbertPhase(signal) {
  const size = 2048;
  const re = new Float64Array(size), im = new Float64Array(size);
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  for (let f = 0; f < FRAMES; f++) re[f] = signal[f] - mean;
  fft(re, im);
  for (let i = 1; i < size / 2; i++) { re[i] *= 2; im[i] *= 2; }
  for (let i = size / 2 + 1; i < size; i++) { re[i] = 0; im[i] = 0; }
  // inverse via conjugation
  for (let i = 0; i < size; i++) im[i] = -im[i];
  fft(re, im);
  const out = new Float32Array(FRAMES);
  for (let f = 0; f < FRAMES; f++) out[f] = Math.atan2(-im[f] / size, re[f] / size);
  return out;
}

/**
 * Blank the phase (NaN) where its signal is quiet: a range of u under QUIET
 * within +-150 ms (resting tissue after AF ends, for example). The Hilbert
 * phase of a flat signal is noise, not a position in a cycle.
 */
const QUIET = 0.05, QUIET_CHUNK = 25, QUIET_SPAN = 3;   // chunks of 50 ms, +-3 chunks
function blankQuiet(signal, phase) {
  const chunks = Math.ceil(FRAMES / QUIET_CHUNK), lo = new Float32Array(chunks).fill(Infinity), hi = new Float32Array(chunks).fill(-Infinity);
  for (let f = 0; f < FRAMES; f++) { const c = Math.floor(f / QUIET_CHUNK); if (signal[f] < lo[c]) lo[c] = signal[f]; if (signal[f] > hi[c]) hi[c] = signal[f]; }
  for (let c = 0; c < chunks; c++) {
    let a = Infinity, b = -Infinity;
    for (let d = Math.max(0, c - QUIET_SPAN); d <= Math.min(chunks - 1, c + QUIET_SPAN); d++) { a = Math.min(a, lo[d]); b = Math.max(b, hi[d]); }
    if (b - a < QUIET) for (let f = c * QUIET_CHUNK; f < Math.min(FRAMES, (c + 1) * QUIET_CHUNK); f++) phase[f] = NaN;
  }
  return phase;
}

/** True phase of every pixel at a frame from the state of the medium (u, v); NaN in blocked tissue. */
export function truePhase(sim, frame) {
  const out = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) {
    if (sim.blocked[k]) { out[k] = NaN; continue; }
    out[k] = Math.atan2(sim.V[frame * N * N + k] / LEVEL - 0.25, sim.U[frame * N * N + k] / LEVEL - 0.4);
  }
  return out;
}

/** Phase singularities on a lattice of phases (w x h, row-major): plaquettes with a net winding of +-2 pi. */
export function singularities(phase, w, h) {
  const out = [];
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const c = [phase[y * w + x], phase[y * w + x + 1], phase[(y + 1) * w + x + 1], phase[(y + 1) * w + x]];
    if (c.some(Number.isNaN)) continue;
    const s = wrap(c[1] - c[0]) + wrap(c[2] - c[1]) + wrap(c[3] - c[2]) + wrap(c[0] - c[3]);
    if (Math.abs(s) > Math.PI) out.push({ x: x + 0.5, y: y + 0.5, sign: Math.sign(s) });
  }
  return out;
}

/** True PS (pixel coordinates) at a frame. */
export function truePs(sim, frame) {
  return singularities(truePhase(sim, frame), N, N);
}

/** Electrode positions (pixels) of a resolution, and those out of contact. */
export function electrodes(resolution) {
  if (resolution === 'full') return { points: null, lost: new Set() };
  const points = [];
  for (let j = 0; j < BASKET.count; j++) for (let i = 0; i < BASKET.count; i++) points.push([BASKET.first + i * BASKET.step, BASKET.first + j * BASKET.step]);
  const lost = new Set();
  if (resolution === 'basketPoor') points.forEach(([x, y], i) => { if (hash(x, y, 11) < 0.5) lost.add(i); });
  return { points, lost };
}

/**
 * Mapped phase: the Hilbert phase of the activation signal at each
 * electrode (every pixel at 'full'), all frames. Electrodes out of contact
 * take the circular mean of their in-contact neighbours (interpolation).
 * Returns { w, h, phases: Float32Array per lattice point, at(x, y) -> pixel }.
 */
export function mappedPhase(sim, resolution) {
  return cached(`ph|${sim.key}|${resolution}`, () => {
    const { points, lost } = electrodes(resolution);
    if (!points) {
      // Silent tissue has no phase of its own: the Hilbert phase of its electrotonic ripple would be noise.
      const phases = [];
      for (let k = 0; k < N * N; k++) { const t = sim.blocked[k] || silentPixel(sim, k) ? null : trace(sim, k); phases.push(t && blankQuiet(t, hilbertPhase(t))); }
      return { w: N, h: N, phases, step: 1, first: 0 };
    }
    const signal = (x, y) => { const cells = footprint(x, y).filter((k) => !sim.blocked[k]); const out = new Float32Array(FRAMES); for (const k of cells) { const t = trace(sim, k); for (let f = 0; f < FRAMES; f++) out[f] += t[f] / cells.length; } return out; };
    const phases = points.map(([x, y], i) => { if (lost.has(i)) return null; const t = signal(x, y); return blankQuiet(t, hilbertPhase(t)); });
    const w = BASKET.count;
    // Out of contact: interpolate from the in-contact neighbours (circular mean).
    const filled = phases.map((p, i) => {
      if (p) return p;
      const [ix, iy] = [i % w, Math.floor(i / w)];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => [ix + dx, iy + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < w).map(([a, b]) => phases[b * w + a]).filter(Boolean);
      const out = new Float32Array(FRAMES);
      for (let f = 0; f < FRAMES; f++) { let c = 0, s = 0, n = 0; for (const q of nb) if (!Number.isNaN(q[f])) { c += Math.cos(q[f]); s += Math.sin(q[f]); n++; } out[f] = n ? Math.atan2(s, c) : NaN; }
      return out;
    });
    return { w, h: w, phases: filled, step: BASKET.step, first: BASKET.first };
  });
}

/** Whether a pixel never activates during the recording (u stays below ACTIVE_U). */
export function silentPixel(sim, k) {
  const limit = ACTIVE_U * LEVEL;
  for (let f = 0; f < FRAMES; f++) if (sim.U[f * N * N + k] >= limit) return false;
  return true;
}

/** Mapped PS at a frame, in pixel coordinates. */
export function mappedPs(sim, resolution, frame) {
  const m = mappedPhase(sim, resolution);
  const lattice = m.phases.map((p) => (p ? p[frame] : NaN));
  return singularities(lattice, m.w, m.h).map((p) => ({ ...p, x: m.first + p.x * m.step, y: m.first + p.y * m.step }));
}

/** Mean position of the true PS over the recording (the rotor core region), with its spread (mm); null without PS. */
export function rotorCore(sim) {
  return cached(`core|${sim.key}`, () => {
    const ps = [];
    for (let f = 0; f < FRAMES; f += 10) ps.push(...truePs(sim, f));
    if (!ps.length) return null;
    const x = ps.reduce((s, p) => s + p.x, 0) / ps.length, y = ps.reduce((s, p) => s + p.y, 0) / ps.length;
    const spread = Math.sqrt(ps.reduce((s, p) => s + (p.x - x) ** 2 + (p.y - y) ** 2, 0) / ps.length);
    return { x, y, spread, perFrame: ps.length / Math.ceil(FRAMES / 10) };
  });
}

/**
 * PS statistics over the recording (every tenth frame): mean true PS,
 * mean mapped PS, the share of mapped PS within 6 mm of a true PS, and the
 * share of frames where the true PS were all seen.
 */
export function psStats(sim, resolution) {
  return cached(`pss|${sim.key}|${resolution}`, () => {
    let t = 0, m = 0, matched = 0, frames = 0;
    for (let f = 50; f < FRAMES - 50; f += 10) {
      const truth = truePs(sim, f), mapped = mappedPs(sim, resolution, f);
      t += truth.length; m += mapped.length; frames++;
      matched += mapped.filter((p) => truth.some((q) => Math.hypot(p.x - q.x, p.y - q.y) <= 6)).length;
    }
    return { truePs: t / frames, mappedPs: m / frames, precision: m ? matched / m : null };
  });
}

// ---- maps ---------------------------------------------------------------------------
/** Per-site readings on a coarse lattice (every 3 mm): DF, regularity, CFE-mean, CFAE, deflections, no signal. */
export function siteMaps(sim) {
  return cached(`maps|${sim.key}`, () => {
    const out = [];
    for (let y = 4; y < N - 2; y += 3) for (let x = 4; x < N - 2; x += 3) {
      const r = reading(sim, [x, y]);
      out.push({ x, y, df: r.df, regularity: r.regularity, cfe: r.cfe, cfae: r.cfae, beats: r.times.length, silent: r.silent, perBeat: r.perBeat });
    }
    return out;
  });
}

/** Whether the medium is still active at the end of the recording (AF persists). */
export function persists(sim) {
  let active = 0;
  for (let f = FRAMES - 100; f < FRAMES; f++) for (let k = 0; k < N * N; k++) if (sim.U[f * N * N + k] > LEVEL / 2) { active++; break; }
  return active > 50;
}

/** Time (ms) after which no tissue is activated any more, or null when AF lasts to the end. */
export function activityEnd(sim) {
  if (persists(sim)) return null;
  for (let f = FRAMES - 1; f >= 0; f--) for (let k = 0; k < N * N; k++) if (sim.U[f * N * N + k] > LEVEL / 2) return (f + 1) * FRAME_MS;
  return 0;
}

/** Mean number of true PS (wavelet ends) per frame over a time window (ms). */
export function meanPs(sim, [from, to] = [0, RECORD_MS]) {
  let n = 0, frames = 0;
  for (let f = Math.round(from / FRAME_MS); f < Math.min(FRAMES, Math.round(to / FRAME_MS)); f += 10) { n += truePs(sim, f).length; frames++; }
  return frames ? n / frames : 0;
}

/** Plane wave from the left edge (one or two stimuli, coupling in time units): activation times (units) at x = 10 and x = 40, row 24. */
function planeWave(m, coupling) {
  const u = new Float32Array(N * N), v = new Float32Array(N * N), blocked = new Uint8Array(N * N);
  const hit = { 10: [], 40: [] }, up = { 10: false, 40: false }, every = Math.round(0.1 / DT);
  const stim = () => { for (let y = 0; y < N; y++) for (let x = 0; x < 3; x++) u[key(x, y)] = 1; };
  stim();
  const span = (coupling ?? 0) + 40 * m.dx / 1.2 + 4;   // time units: a front crosses 40 pixels in about 20 dx (the medium's speed is about 2 units of space per unit of time)
  integrate(m, u, v, blocked, span, (step) => {
    if (coupling != null && step === Math.round(coupling / DT)) stim();
    if (step % every) return;
    for (const x of [10, 40]) { const on = u[key(x, 24)] > 0.5; if (on && !up[x]) hit[x].push(step * DT); up[x] = on; }
  });
  return hit;
}

/**
 * Conduction velocity (mm/ms), refractory period (ms, the shortest S1-S2 that
 * still propagates across the sheet) and wavelength (CV x ERP, mm) of a
 * scenario's medium with a substrate, measured with plane waves on the sheet.
 */
export function mediumProperties(id, substrate = BASE_SUBSTRATE) {
  const sub = SCENARIOS[id].levers ? substrate : BASE_SUBSTRATE;
  return cached(`props|${id}|${substrateKey(sub)}`, () => {
    const { m, msPerUnit } = scaled(id, sub);
    const one = planeWave(m, null);
    const cv = 30 / ((one[40][0] - one[10][0]) * msPerUnit);
    let lo = 0.5, hi = 10;   // time units: blocked at lo, conducts at hi
    while (hi - lo > 0.05) { const c = (lo + hi) / 2; if (planeWave(m, c)[40].length >= 2) hi = c; else lo = c; }
    const erp = hi * msPerUnit;
    return { cv, erp, wavelength: cv * erp, perSide: N / (cv * erp) };
  });
}

/** Ablation lesions: a disc (radius in mm) around a point, or a line between two points (2 mm wide). */
export function disc([cx, cy], radius) {
  const out = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - cx, y - cy) <= radius) out.push(key(x, y));
  return out;
}
export function line([x0, y0], [x1, y1]) {
  const out = new Set(), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const px = Math.round(x) + dx, py = Math.round(y) + dy; if (px >= 0 && py >= 0 && px < N && py < N) out.add(key(px, py)); }
  }
  return [...out];
}

export const ABLATIONS = Object.freeze(['none', 'core', 'line', 'cfae']);

/**
 * Lesions of an ablation choice: a disc on the rotor core (from the baseline PS), a line from it to
 * the left edge, or CFAE-guided: a 2 mm spot on every site of the baseline CFE-mean map that is CFAE.
 */
export function ablationLesions(id, kind) {
  if (kind === 'none') return [];
  const base = simulate(id), core = rotorCore(base);
  const c = core && core.perFrame < 2 ? [Math.round(core.x), Math.round(core.y)] : [N / 2, N / 2];
  if (kind === 'core') return disc(c, 4);
  if (kind === 'line') return line(c, [0, c[1]]);
  return [...new Set(siteMaps(base).filter((m) => m.cfae).flatMap((m) => disc([m.x, m.y], 1.5)))];
}

/** Result of a run: 'terminated', 'organized' (regular reentry without a PS in tissue) or 'persists'. */
export function outcome(sim) {
  if (!persists(sim)) return 'terminated';
  const core = rotorCore(sim);
  const egm = electrogram(sim, [7, 7]);
  return (!core || core.perFrame < 0.1) && dominantFrequency(egm).regularity > 0.8 ? 'organized' : 'persists';
}

/** Whether a pixel lies in the scenario's fibrotic patch. */
export function inPatch(id, [x, y]) {
  const r = SCENARIOS[id].patch?.rect;
  return Boolean(r) && x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
}
