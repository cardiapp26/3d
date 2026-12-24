// Ablation biophysics: three teaching models. Sources (checked on PubMed):
//  - Lesion depth: Im SI et al. JACC EP 2022;8:722-31 (swine infarct: in scar, PFA 6.1 ± 1.7 mm vs
//    RF 3.8 ± 1.7 mm); Kawamura I et al. Circ Arrhythm Electrophysiol 2023;16:e011369 (PFA depth at
//    the infarct border 5.9 mm vs healthy 5.7 mm; sustained VA in 2.1% of ungated and 0% of gated
//    applications).
//  - AV node: Shen C et al. Heart Rhythm 2025;22:1682-92 (PFA slow pathway modification: transient AV
//    block in 17.5%, sites 7.7 vs 11.3 mm from the largest His; slow junctional rhythm in 80%,
//    contact-force dependent; AH delay preceded the block); Zeng R et al. JACC EP 2024;10:82-92
//    (pilot: no AV block, closest site 6.5 ± 2.5 mm from the His).
//  - Impedance: García-Bolao I et al. JACC EP 2022;8:595-604 (local impedance drop predicts durable
//    block better than generator drop; optimal 16.9 Ω anterior/superior, 14.2 Ω posterior/inferior;
//    starting LI ≥ 110 Ω helps); Gunawardene M et al. Europace 2019;21:i34-42 (LI drop about 2.15 times
//    the generator drop; baseline LI lower in low-voltage tissue and blood pool).
// Values are teaching values shaped to these results, not device output.

/* ---------- Lesion depth ---------- */
export const ENERGIES = Object.freeze(['rf', 'pfa']);
export const DEPTH_TISSUES = Object.freeze(['healthy', 'scar']);
// Mean and SD (mm). RF in healthy tissue is a teaching value for comparison (not from Im 2022).
const DEPTH = Object.freeze({
  pfa: Object.freeze({ healthy: [5.7, 1.3], scar: [6.0, 1.4] }),
  rf: Object.freeze({ healthy: [5.5, 1.5], scar: [3.8, 1.7] })
});
export const WALL = 12;   // LV wall shown in the cross-section (mm)

/** Lesion depth and whether it reaches a surviving bundle at `target` mm. */
export function lesion(energy, tissue, target) {
  const d = DEPTH[energy]?.[tissue];
  if (!d) throw new Error(`unknown lesion ${energy}/${tissue}`);
  const [mean, sd] = d;
  const reach = target <= mean - sd ? 'likely' : target <= mean + sd ? 'variable' : 'unlikely';
  return { energy, tissue, mean, sd, target, reach, width: energy === 'pfa' ? 11 : 8 };
}

export function gatingRisk(gated) { return gated ? 0 : 2.1; }   // % sustained VA per application (Kawamura 2023)

/* ---------- AV node ---------- */
export const AVN = Object.freeze({ blockMean: 7.7, safeMean: 11.3, pilotMin: 2.0, pilotMean: 6.5 });
/** Response to PFA (or RF) at `distance` mm from the largest His with low or moderate contact force. */
export function avNode(energy, distance, force) {
  const junctional = energy === 'pfa' ? force === 'moderate' ? 'slow' : 'none' : 'accelerated';
  let risk;
  if (distance <= 9) risk = 'high';
  else if (distance < 10.5) risk = 'intermediate';
  else risk = 'low';
  const ahDelay = energy === 'pfa' && risk === 'high';
  return { energy, distance, force, junctional, risk, ahDelay };
}
export function avReading(r) {
  if (r.energy === 'rf') return r.risk === 'low' ? 'rfLow' : 'rfNear';
  if (r.risk === 'high') return 'pfaNear';
  if (r.risk === 'intermediate') return 'pfaMid';
  return r.junctional === 'slow' ? 'pfaSjr' : 'pfaNoSjr';
}

/* ---------- Impedance ---------- */
export const LI_TARGET = Object.freeze({ anterior: 16.9, posterior: 14.2 });
export const LI_BASE = Object.freeze({ healthy: 120, lowVoltage: 96, poorContact: 92 });
export const GI_RATIO = 2.15;
const FORCE = Object.freeze({ low: 0.45, good: 1 });

/** Local and generator impedance course for one RF application. */
export function impedance(site, region, force, seconds) {
  const base = LI_BASE[site];
  if (base === undefined || !LI_TARGET[region] || !FORCE[force]) throw new Error('unknown impedance input');
  const contact = site === 'poorContact' ? 0.25 : FORCE[force];
  const plateau = Math.max(0, 0.55 * (base - 80) * contact);
  const at = (t) => plateau * (1 - Math.exp(-t / 4));
  const drop = Math.round(at(seconds) * 10) / 10;
  const curve = [];
  for (let t = 0; t <= 30; t += 1) curve.push({ t, li: base - at(t), gi: 105 - at(t) / GI_RATIO });
  const target = LI_TARGET[region];
  return { site, region, force, seconds, base, drop, giDrop: Math.round((drop / GI_RATIO) * 10) / 10, target, reached: drop >= target, plateau: Math.round(plateau * 10) / 10, curve };
}
export function impedanceReading(r) {
  if (r.reached) return 'reached';
  if (r.plateau < r.target) return r.site === 'poorContact' ? 'noContact' : r.site === 'lowVoltage' ? 'lowBase' : 'lowForce';
  return 'wait';
}
