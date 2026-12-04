import { ev, far, merge, surfaceBeat } from './ep-beats.js';
import { ref, cal } from './ep-caliper.js';

/*
 * Atrial premature contraction (PAC) during antidromic AVRT (Handbook 6.8D, Tracings 6.8d-i and 6.8d-ii;
 * phase F48). The counterpart of the PVC that advances the atrium in orthodromic AVRT (Handbook 6.6): if a
 * PAC advances the ventricle more than it advances the His or the atrium near the node, or advances the
 * ventricle while the atrium near the node is unchanged, the ventricle can only have been advanced over an
 * accessory pathway. A PAC from near the pathway's atrial insertion, delivered when the septal A is already
 * committed, tests this; a PAC from the atrium near the node advances the septal A at least as much as the V
 * and cannot. Two antegrade limbs: the case's left lateral AV pathway (the V advances by the local
 * prematurity) and an atriofascicular pathway at the right atrial free wall (Tracing 6.8d-ii: 70 ms of
 * prematurity, 35 ms of V advance, slow rate-dependent conduction). Retrograde His-Purkinje activation: the
 * right bundle (RB) and distal His before the proximal His. The RV apex is late against the QRS with an AV
 * pathway (Tracing 6.8c) and very early with an atriofascicular one (insertion into the distal right
 * bundle). Pure functions of the choices; every offset below is a teaching value unless the handbook gives it.
 * Kept apart from ep-maneuver-sim.js so the catalog strip (ep-cases-dx2.js) can use it without an import cycle.
 */

export const ANTIDROMIC_VARIANTS = Object.freeze(['av', 'atriofascicular']);
/** PAC sites: near the pathway's atrial insertion (ablation catheter) or the atrium near the AV node (His region). */
export const PAC_SITES = Object.freeze(['insertion', 'septal']);
/** PAC time relative to the expected septal (His channel) A of the target cycle, ms. */
export const PAC_RANGE = Object.freeze({ min: -60, max: 90, step: 5 });
export const PAC_DEFAULT_TIMING = 20;
/** Smallest advance read as a change: below it the beat-to-beat variation could explain it (teaching value). */
export const PAC_MIN_READ = 10;
const V0 = 150;   // QRS (peak) of the first beat on the strip
const SITE_CHANNEL = Object.freeze({ insertion: 'abl-d', septal: 'his-p' });
export const ANTIDROMIC_CHANNELS = Object.freeze(['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'rb', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'rv', 'abl-d']);

/*
 * a: retrograde atrial activation after the QRS (over the node, concentric, His A first). fromInsertion:
 * conduction time from the pathway's atrial insertion to each atrial site (the septum-to-insertion time both
 * ways). v: ventricular activation against the QRS. conduction: V advance per ms of local prematurity.
 * maxPrem: beyond this prematurity the pathway blocks and the tachycardia ends.
 */
export const ANTIDROMIC_MODELS = Object.freeze({
  // The case's left lateral AV pathway (ap-lm-antidromic: TCL 320, delta 30 ms before the QRS, ABL V first).
  // Lateral mitral annulus A 70 ms after the His A; local pathway A-V 70 ms (as ap-lm-sinus).
  av: Object.freeze({
    tcl: 320, conduction: 1, maxPrem: 90, label: 'ABL MA lat',
    a: Object.freeze({ 'his-d': 140, 'his-p': 138, 'cs-910': 150, 'cs-78': 160, hra: 160, 'cs-56': 170, 'cs-34': 178, 'cs-12': 185, 'abl-d': 210 }),
    fromInsertion: Object.freeze({ 'abl-d': 0, 'cs-12': 15, 'cs-34': 25, 'cs-56': 40, 'cs-78': 50, 'cs-910': 60, 'his-p': 68, 'his-d': 70, hra: 95 }),
    v: Object.freeze({ delta: -30, rv: -5, abl: -40, rb: 20, hisD: 32, hisP: 36, cs: Object.freeze({ 'cs-12': -26, 'cs-34': -18, 'cs-56': -10, 'cs-78': -2, 'cs-910': 6 }) })
  }),
  // Atriofascicular pathway, right atrial free wall near the lateral tricuspid annulus (Tracing 6.8d-ii): no
  // slurred delta, RV apex at the QRS onset, long A-V. Lateral RA A 60 ms after the His A, so a PAC 70 ms
  // premature there reaches the septum after its A (the handbook's His A unaffected). TCL 360 (teaching value).
  atriofascicular: Object.freeze({
    tcl: 360, conduction: 0.5, maxPrem: 100, label: 'ABL TA lat', antegradeApZone: 'right-free-wall', mechanism: 'mahaim-antidromic',
    a: Object.freeze({ 'his-d': 110, 'his-p': 108, 'cs-910': 118, 'cs-78': 128, 'cs-56': 138, hra: 140, 'cs-34': 146, 'cs-12': 153, 'abl-d': 170 }),
    fromInsertion: Object.freeze({ 'abl-d': 0, hra: 25, 'his-p': 58, 'his-d': 60, 'cs-910': 70, 'cs-78': 80, 'cs-56': 90, 'cs-34': 98, 'cs-12': 105 }),
    v: Object.freeze({ delta: null, rv: -45, abl: null, rb: -25, hisD: -15, hisP: -11, cs: Object.freeze({ 'cs-910': 15, 'cs-78': 18, 'cs-56': 20, 'cs-34': 23, 'cs-12': 25 }) })
  })
});

/** Conduction time from a PAC site to each atrial channel: the His region paces the septum first. */
const siteDistances = (m, site) => (site === 'septal'
  ? Object.fromEntries(Object.entries(m.a).map(([ch, dt]) => [ch, Math.max(0, dt - m.a['his-d'])]))
  : m.fromInsertion);

/** Fully pre-excited ventricle at QRS v, then retrograde RB, distal and proximal His (flagged retro). */
function ventricle(m, v) {
  const x = m.v;
  return merge(
    surfaceBeat(v, { delta: x.delta == null ? null : v + x.delta, wide: true }),
    Object.fromEntries(Object.entries(x.cs).map(([ch, dt]) => [ch, [far('V', v + dt, 0.45, 10)]])),
    {
      rv: [ev('V', v + x.rv, 0.9)],
      rb: [ev('RB', v + x.rb, 0.45, 3), ev('V', v + x.rv + 8, 0.7, 7)],
      'his-d': [far('V', v + 18, 0.6, 12), ev('H', v + x.hisD, 0.45, 4, { retro: true })],
      'his-p': [far('V', v + 16, 0.5, 12), ev('H', v + x.hisP, 0.3, 4, { retro: true })],
      ...(x.abl != null ? { 'abl-d': [ev('V', v + x.abl, 0.8)] } : {})
    });
}

const atria = (times) => Object.fromEntries(Object.entries(times).map(([ch, t]) => [ch, [ev('A', t, ch === 'his-d' || ch === 'abl-d' ? 0.35 : 0.7)]]));
const naturalA = (m, v) => Object.fromEntries(Object.entries(m.a).map(([ch, dt]) => [ch, v + dt]));
const beat = (m, v) => merge(ventricle(m, v), atria(naturalA(m, v)));

/** Reading of a captured PAC by the handbook rule (6.8D), from the V and septal A advances in ms. */
export function readPacResponse({ vAdvance, septalAdvance }) {
  if (vAdvance < PAC_MIN_READ) return { result: 'insufficientEvidence', reason: 'pacTooLate' };
  if (septalAdvance === 0) return { result: 'valid', reason: 'pacSeptalFixed' };
  if (vAdvance - septalAdvance >= PAC_MIN_READ) return { result: 'valid', reason: 'pacVMoreThanA' };
  return { result: 'insufficientEvidence', reason: 'pacSeptalAdvance' };
}

const calipersOf = (withVV) => [
  cal('TCL', ref('rv', 'V', 0), ref('rv', 'V', 1), 'rv'),
  cal('A-A (His)', ref('his-d', 'A', 1), ref('his-d', 'A', 2), 'his-d'),
  ...(withVV ? [cal('V-V', ref('rv', 'V', 2), ref('rv', 'V', 3), 'rv')] : []),
  cal('RB → H d', ref('rb', 'RB', 1), ref('his-d', 'H', 1), 'his-d'),
  cal('H d → H p', ref('his-d', 'H', 1), ref('his-p', 'H', 1), 'his-p')
];
const extras = (m) => ({ channelLabels: { 'abl-d': m.label }, circuit: 'antidromic', ...(m.antegradeApZone ? { antegradeApZone: m.antegradeApZone, mechanism: m.mechanism } : {}) });
const lastEventTime = (events) => Math.max(...Object.values(events).flat().map((e) => e.t));

/** The tachycardia alone (no stimulus): five beats of the variant. */
export function antidromicBaseline(variant = 'av') {
  const m = ANTIDROMIC_MODELS[variant] || ANTIDROMIC_MODELS.av;
  const events = merge(...Array.from({ length: 5 }, (_, k) => beat(m, V0 + k * m.tcl)));
  return {
    events, markers: [], calipers: calipersOf(true), windowMs: lastEventTime(events) + 60, channels: ANTIDROMIC_CHANNELS, ...extras(m)
  };
}

/**
 * One PAC in the third cycle, `timing` ms after the expected septal A. Returns the strip (events, markers,
 * calipers, window, channels), the feedback, the result and reason, and the measured advances.
 */
export function antidromicPac({ variant = 'av', site = 'insertion', timing = PAC_DEFAULT_TIMING } = {}) {
  const m = ANTIDROMIC_MODELS[variant] || ANTIDROMIC_MODELS.av;
  const where = PAC_SITES.includes(site) ? site : 'insertion';
  const tcl = m.tcl, v2 = V0 + 2 * tcl, s = v2 + m.a['his-d'] + timing;
  const siteCh = SITE_CHANNEL[where];
  const stim = { [siteCh]: [ev('S', s, 0.5, 2)] };
  const sign = timing >= 0 ? '+' : '';
  const markers = [{ t: s, label: where === 'septal' ? { tr: `S (His bölgesi, His A${sign}${timing} ms)`, en: `S (His region, His A${sign}${timing} ms)` } : { tr: `S (${m.label}, His A${sign}${timing} ms)`, en: `S (${m.label}, His A${sign}${timing} ms)` } }];
  const common = { markers, channels: ANTIDROMIC_CHANNELS, ...extras(m) };
  const before = merge(beat(m, V0), beat(m, V0 + tcl));
  // The PAC must come before the site's own activation in this cycle; after it the local atrium is refractory.
  if (s >= v2 + m.a[siteCh === 'his-p' ? 'his-d' : 'abl-d']) {
    const events = merge(before, beat(m, v2), beat(m, v2 + tcl), beat(m, v2 + 2 * tcl), stim);
    return { ...common, events, calipers: calipersOf(true), windowMs: lastEventTime(events) + 60, feedback: { atrialCapture: false, persists: true }, result: 'invalidCapture', reason: 'pacNoCapture', vAdvance: 0, septalAdvance: 0 };
  }
  const dist = siteDistances(m, where);
  const a2 = Object.fromEntries(Object.entries(m.a).map(([ch, dt]) => [ch, Math.min(v2 + dt, s + dist[ch])]));
  const prematurity = v2 + m.a['abl-d'] - a2['abl-d'];
  const septalAdvance = v2 + m.a['his-d'] - a2['his-d'];
  if (prematurity > m.maxPrem) {
    // Too premature for the pathway: block in the antegrade limb ends the tachycardia (no next V).
    const events = merge(before, ventricle(m, v2), atria(a2), stim);
    return { ...common, events, calipers: calipersOf(false), windowMs: lastEventTime(events) + 250, feedback: { atrialCapture: true, persists: false }, result: 'insufficientEvidence', reason: 'pacPathwayBlock', vAdvance: 0, septalAdvance };
  }
  const vAdvance = Math.round(prematurity * m.conduction);
  const v3 = v2 + tcl - vAdvance;
  const events = merge(before, ventricle(m, v2), atria(a2), beat(m, v3), beat(m, v3 + tcl), stim);
  const reading = readPacResponse({ vAdvance, septalAdvance });
  return {
    ...common, events, calipers: calipersOf(true), windowMs: lastEventTime(events) + 60,
    feedback: { atrialCapture: true, septalFixed: septalAdvance === 0, vAdvanced: vAdvance >= PAC_MIN_READ, persists: true },
    ...reading, vAdvance, septalAdvance, prematurity
  };
}
