// Slow pathway mapping in the triangle of Koch: a teaching model of what the
// ablation catheter records where its tip sits (koch-sp-panel.js draws it,
// ep-landmarks.js moves the 3D tip). Not a clinical algorithm.
//
// Site coordinates (both 0..1), shared with the 3D triangle:
//   u: height from the base (CS ostium level, 0) to the apex (compact AV node and His, 1)
//   v: across the base from the tendon of Todaro side (0) through the CS ostium (0.5)
//      to the septal tricuspid hinge (1)
// Rules (classic anatomic slow pathway approach, Kardiyopedi AVNRT lecture;
// Jackman et al. 1992; Haissaguerre et al. 1992): the target lies low in the
// septal isthmus between the CS ostium and the tricuspid annulus, where the
// distal bipole records a small, often fractionated atrial signal and a
// large ventricular one (A:V about 1:2 to 1:5) without a His potential.
// Moving up toward the apex brings the compact node, the fast pathway input
// and a His potential (AV block risk); moving toward the annulus loses the A,
// toward the Todaro side the A grows.
// Local potentials (Handbook 4.4B, Tracings 4.4a/b): near the CS ostium (site X)
// a sharp A and a low frequency, low amplitude slow pathway (SP) potential;
// slightly more anterior (Y) the SP potential becomes more discrete, even if
// smaller, while the A is less well defined; further anterior (Z) neither SP
// nor His potential (about the compact AV node). SP potentials come before the
// His; beyond the His position a right bundle branch (RB) potential.
// Second mode, AV junction ablation (Handbook 8.2A): A and V of comparable
// amplitude with a just visible His, about 1 cm back from the best His site.

export const DEFAULT_SITE = Object.freeze({ u: 0.18, v: 0.775 });
/** AV junction ablation target: A:V about 1:1 and a small His, below the best His site (teaching site). */
export const AVJ_SITE = Object.freeze({ u: 0.64, v: 0.66 });
export const MODES = Object.freeze(['sp', 'avj']);
export const ZONES = Object.freeze(['target', 'atrial', 'ventricular', 'cs', 'mid', 'fast', 'his', 'rb']);
export const AVJ_ZONES = Object.freeze(['avjTarget', 'hisBest', 'avjOff', 'rb']);
export const DANGER_ZONES = Object.freeze(['fast', 'his', 'rb']);
/** Local potential readings (Handbook 4.4B): sites X, Y, Z and beyond the His. */
export const POTENTIALS = Object.freeze(['spBroad', 'spDiscrete', 'node', 'rb']);
const CS_OS = Object.freeze({ u: 0.04, v: 0.5 });
const RATIO_ATRIAL = 0.5;
const RATIO_VENTRICULAR = 0.15;

const clamp01 = x => Math.min(1, Math.max(0, x));

export function clampSite({ u, v }) {
  if (!Number.isFinite(u) || !Number.isFinite(v)) throw new RangeError('Site needs finite u and v');
  return { u: clamp01(u), v: clamp01(v) };
}

// SP morphology with height (teaching values): the SP sharpens from broad (about
// 30 ms, site X) to discrete (about 8 ms, site Y) between u 0.06 and 0.24 and gets
// a little smaller; where it is present the local A widens (less well defined).
function spMorphology(u, slowPotential) {
  const sharpen = clamp01((u - 0.06) / 0.18);
  const spWidth = 30 - 22 * sharpen;
  const spKind = slowPotential < 0.35 ? 'none' : spWidth > 19 ? 'broad' : 'discrete';
  return { spWidth, spAmp: slowPotential * (0.34 - 0.1 * sharpen), aWidth: 12 + 10 * sharpen * slowPotential, spKind };
}

/** Signal amplitudes (0..1, relative) recorded by the distal ablation bipole at a site, with SP morphology. */
export function siteSignals(site) {
  const { u, v } = clampSite(site);
  // Higher in the triangle the bipole sees more atrial septum (fast pathway side).
  const atrial = Math.min(1, 1 - 0.95 * v + 0.3 * u);
  const ventricular = 0.1 + 0.9 * v ** 0.7;
  // Beyond the His (apex, ventricular side of the hinge): RB potential, the His itself smaller.
  const rb = clamp01((u - 0.78) / 0.1) * clamp01((v - 0.88) / 0.06);
  const his = clamp01((u - 0.5) / 0.35) ** 1.5 * clamp01(0.3 + v) * (1 - 0.5 * rb);
  // Slow pathway potential: strongest over the isthmus target, still present down at the CS ostium level, gone by mid height.
  const su = u < DEFAULT_SITE.u ? 0.25 : 0.15;
  const slowPotential = Math.exp(-(((u - DEFAULT_SITE.u) / su) ** 2) - (((v - DEFAULT_SITE.v) / 0.2) ** 2));
  return { atrial, ventricular, his, rb, slowPotential, ratio: atrial / ventricular, ...spMorphology(u, slowPotential) };
}

/** Local potential reading at a site (POTENTIALS) or null when none of them applies. */
export function localPotential(site) {
  const s = clampSite(site), sig = siteSignals(s);
  if (sig.rb >= 0.25) return 'rb';
  if (sig.spKind !== 'none') return sig.spKind === 'broad' ? 'spBroad' : 'spDiscrete';
  return s.u >= 0.4 && sig.his <= 0.08 ? 'node' : null;
}

export function siteZone(site) {
  const { u, v } = clampSite(site);
  const { ratio, rb } = siteSignals({ u, v });
  if (rb >= 0.25) return 'rb';
  if (u >= 0.68) return 'his';
  if (u >= 0.5 && v < 0.5) return 'fast';
  if (u >= 0.45) return 'mid';
  if (Math.hypot(u - CS_OS.u, v - CS_OS.v) < 0.1) return 'cs';
  if (ratio > RATIO_ATRIAL) return 'atrial';
  if (ratio < RATIO_VENTRICULAR) return 'ventricular';
  return 'target';
}

/** A:V as "1:n" (n rounded to one decimal), the way the ratio is read at the bedside. */
export function ratioLabel(ratio) {
  if (!(ratio > 0)) return '0';
  return ratio >= 1 ? `${(ratio).toFixed(1)}:1` : `1:${(1 / ratio).toFixed(1)}`;
}

/** AV junction ablation zones (Handbook 8.2A): best His, the target just below it, beyond the His, elsewhere. */
export function avjZone(site) {
  const { his, rb, ratio } = siteSignals(site);
  if (rb >= 0.25) return 'rb';
  if (his >= 0.5) return 'hisBest';
  return his > 0.03 && ratio >= 0.6 && ratio <= 1.6 ? 'avjTarget' : 'avjOff';
}

export function assessSite(site, mode = 'sp') {
  const s = clampSite(site);
  const signals = siteSignals(s);
  const avj = mode === 'avj';
  const zone = avj ? avjZone(s) : siteZone(s);
  return { site: s, mode: avj ? 'avj' : 'sp', zone, danger: !avj && DANGER_ZONES.includes(zone), potential: localPotential(s), ...signals, ratioText: ratioLabel(signals.ratio) };
}

// RF response at the tip (seconds of energy at one site). Slow pathway mode (Handbook 8.3B):
// 1:1 junctional rhythm within a few seconds marks a good site; too high (mid zone) the node
// itself is injured, first as non-conducted atrial complexes that recover if RF stops at once,
// then permanent block if it goes on; VA block at the fast pathway input; block at the His.
// AV junction mode (Handbook 8.2A, Tracing 8.2a-ii): junctional tachycardia, Wenckebach, then
// complete block; the book gives "10-20 s or more", so the stage times below are teaching values.
export const RF_STEP_S = 5;
export const RF_STAGES = Object.freeze(['idle', 'junctional', 'noJunctional', 'intermittent', 'permanent', 'recovered', 'vaBlock', 'complete',
  'avjJunctional', 'wenckebach', 'avjComplete', 'avjRecovered', 'noBlock', 'notTarget']);
const RF_PERMANENT_S = 10;
const RF_AVJ = Object.freeze({ wenckebach: 10, complete: 15 });

function rfRunning(mode, zone, seconds) {
  if (zone === 'rb') return 'notTarget';
  if (mode === 'avj') {
    if (zone === 'avjOff') return 'noBlock';
    return seconds >= RF_AVJ.complete ? 'avjComplete' : seconds >= RF_AVJ.wenckebach ? 'wenckebach' : 'avjJunctional';
  }
  if (zone === 'target') return 'junctional';
  if (zone === 'mid') return seconds >= RF_PERMANENT_S ? 'permanent' : 'intermittent';
  if (zone === 'fast') return 'vaBlock';
  return zone === 'his' ? 'complete' : 'noJunctional';
}

/** RF stage after `seconds` of energy at a zone; `stopped` once the operator stops it (recovery if block was not yet permanent). */
export function rfCourse(mode, zone, seconds, stopped = false) {
  if (!(seconds > 0)) return 'idle';
  const stage = rfRunning(mode === 'avj' ? 'avj' : 'sp', zone, seconds);
  if (!stopped) return stage;
  return stage === 'intermittent' ? 'recovered' : ['avjJunctional', 'wenckebach'].includes(stage) ? 'avjRecovered' : stage;
}

/** Bilinear map onto a triangle: base from the Todaro corner through the CS ostium to the hinge corner, then up to the apex. */
export function sitePoint(site, { todaro, csOs, hinge, apex }, lerp) {
  const { u, v } = clampSite(site);
  const base = v <= 0.5 ? lerp(todaro, csOs, v * 2) : lerp(csOs, hinge, v * 2 - 1);
  return lerp(base, apex, u);
}
