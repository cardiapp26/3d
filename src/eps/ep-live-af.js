/*
 * Atrial fibrillation of the live EP laboratory (ep-live-model.js), kept apart so the model stays small.
 *
 * Handbook 3.6 (Tracing 3.6, p. 68): on the standard catheters AF looks chaotic in some places, such as the
 * high right atrium, and quite organized elsewhere: the distal coronary sinus is fairly regular, with a cycle
 * length of about 150 ms and a varying amplitude. That is compatible with a driver (focus or circuit) as well
 * as with self-sustained multiple wavelet AF whose local organization follows anatomy (3.6A-B). Here each
 * catheter outside the His channel runs its own AF cycle generator (AF_SITES); the His channel keeps the
 * septal stream that also bombards the AV node, so a small His deflection precedes every conducted QRS.
 *
 * Handbook 1.2A iii (p. 4): AF may complicate up to 10% of EP studies for SVT; it usually self-terminates,
 * but a sustained episode may prevent completion of the procedure and need cardioversion. A case with
 * af.risk draws an AF episode only on aggressive atrial stimulation (afEpisode), from a seeded PRNG so the
 * same stimuli on the same seed always give the same result (createLiveHeart(caseId, { seed })).
 */

/** Small deterministic PRNG (mulberry32): the only source of randomness of the live heart. */
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
// Default seed of a case (the value used before the seed option existed) and the offset of the AF stream.
export const defaultSeed = (caseId) => caseId.length * 7919 + 17;
export const AF_SEED_SALT = 0x9e3779b9;

/**
 * Local AF cycle per catheter: cl (mean, ms), jitter (half-width of a uniform spread, ms) and the amplitude
 * range. Distal CS about 150 ms and regular with a varying amplitude, HRA chaotic (Tracing 3.6); the bipoles
 * in between lose organization from distal to proximal CS and on towards the right atrium. Only the two
 * anchors come from the handbook; the gradient between them and every number are teaching values.
 */
export const AF_SITES = Object.freeze({
  'cs-12': Object.freeze({ cl: 150, jitter: 8, amp: Object.freeze([0.35, 0.85]) }),
  'cs-34': Object.freeze({ cl: 152, jitter: 14, amp: Object.freeze([0.3, 0.75]) }),
  'cs-56': Object.freeze({ cl: 156, jitter: 22, amp: Object.freeze([0.25, 0.65]) }),
  'cs-78': Object.freeze({ cl: 160, jitter: 32, amp: Object.freeze([0.2, 0.6]) }),
  'cs-910': Object.freeze({ cl: 163, jitter: 42, amp: Object.freeze([0.2, 0.55]) }),
  'abl-d': Object.freeze({ cl: 165, jitter: 52, amp: Object.freeze([0.15, 0.5]) }),
  hra: Object.freeze({ cl: 165, jitter: 60, amp: Object.freeze([0.12, 0.5]) })
});
const SITE_CHANNELS = Object.keys(AF_SITES);
const between = (rand, [lo, hi]) => lo + rand() * (hi - lo);

/**
 * Offsets of one septal AF wavefront (AV junction, pathway insertions, every atrial channel), drawn in the order
 * the model always drew them so a case's ventricular response is unchanged; the channels with their own
 * generator are then left out (null), so they show only their local cycle.
 */
export function afOffsets(rand, channels) {
  const o = { avj: 20 + rand() * 40, ap: 10 + rand() * 50, aps: 10 + rand() * 50, p: null };
  for (const ch of channels) o[ch] = rand() * 70;
  for (const ch of SITE_CHANNELS) o[ch] = null;
  return o;
}

/** First local activation of every site generator after AF starts at t: within one local cycle. */
export const afSiteStarts = (t, rand) => SITE_CHANNELS.map((ch) => ({ ch, t: t + 20 + rand() * AF_SITES[ch].cl }));

/** One local activation on a site channel: its amplitude and the interval to the next one. */
export function afSiteBeat(ch, rand) {
  const s = AF_SITES[ch];
  return { amp: Math.round(between(rand, s.amp) * 100) / 100, next: s.cl - s.jitter + rand() * 2 * s.jitter };
}

/**
 * Incidental AF on aggressive atrial stimulation (Handbook 1.2A iii). risk: { cl, p, sustained, selfEnd }:
 * a captured atrial stimulus coupled less than cl ms to the one before starts AF with probability p; the
 * episode is sustained (until cardioversion) with probability `sustained`, otherwise it ends by itself after
 * selfEnd[0]-selfEnd[1] ms. Nothing happens at longer couplings. Returns null or { sustained, ms }.
 */
export function afEpisode(risk, coupling, rand) {
  if (!risk || !(coupling < risk.cl) || !(rand() < risk.p)) return null;
  const sustained = rand() < risk.sustained;
  return { sustained, ms: sustained ? null : Math.round(between(rand, risk.selfEnd)) };
}

/** Cycle length statistics of a list of activation times: count of cycles, mean and standard deviation (ms). */
export function cycleStats(times) {
  const cl = times.slice(1).map((t, i) => t - times[i]);
  if (!cl.length) return { n: 0, mean: null, sd: null };
  const mean = cl.reduce((a, b) => a + b, 0) / cl.length;
  const sd = Math.sqrt(cl.reduce((a, b) => a + (b - mean) ** 2, 0) / cl.length);
  return { n: cl.length, mean: Math.round(mean * 10) / 10, sd: Math.round(sd * 10) / 10 };
}
