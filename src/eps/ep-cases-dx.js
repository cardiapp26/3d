/*
 * Handbook strips of the case catalog (research/EPS_KITAP_BOSLUK_PLANI.md,
 * "Şerit konvansiyonu"): ep-cases.js and ep-case-text.js are full, so new
 * strips live here and their text in ep-case-text-dx.js under the same ids.
 * Same contract as ep-cases.js: designed synthetic timings on one millisecond
 * timeline, calipers measured from the events, teachingNumbers equal to the
 * measured values, every strip attached to an existing case and section.
 * ep-cases.js only registers DX_DEFS. Interval values are teaching values
 * unless a comment quotes the handbook tracing.
 */
import {
  AH, A_LEFT_LAT, A_TYPICAL, CH_CS_FULL, CH_LEGACY, CH_SVT, FLUTTER_CCW, HV, atrialPacedBeat, ev, far, flutterRun, junctionalBeat, merge, mono, onlyChannels, pacedBeat, paraHisBeat, retroHis, retroVia, sinusBeat, surfaceBeat, svtBeat, svtRun, withRva
} from './ep-beats.js';
import { ref, cal } from './ep-caliper.js';
import { ORIGINS } from './ep-live-substrates.js';
import { DX2_DEFS } from './ep-cases-dx2.js';

const DEFS = [];
const define = (def) => { DEFS.push(def); return def.id; };
/** Offsets relative to the earliest A, moved to absolute times after a stimulus or V. */
const shiftBy = (offsets, base) => Object.fromEntries(Object.entries(offsets).map(([ch, dt]) => [ch, base + dt]));
const label = (tr, en = tr) => ({ tr, en });

// ---------------------------------------------------------------------------
// His extrasystole in a manifest left free wall pathway (Handbook 5.1C,
// Tracing 5.1c): a narrow QRS preceded by a His deflection that no atrial
// impulse precedes; it conducts over the His-Purkinje system only, the atria
// depolarize at about the same time, and the next sinus beat is pre-excited.
// Normalization of the QRS with such a beat is the proof that the abnormal QRS
// is pre-excitation. Sinus beats as ap-lm-sinus (H-delta 25 ms).
// ---------------------------------------------------------------------------
const CH_HIS_ES = ['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'cs-910', 'cs-12', 'abl-d'];
const manifestSinus = (t0) => sinusBeat(t0, { delta: t0 + 140, ablV: 125, ablA: 55 });
// Retrograde A over the node after the His beat's V: the atria fire with the QRS (teaching offsets).
const HIS_ES_A = { 'his-p': 8, 'his-d': 10, 'cs-910': 16, 'cs-12': 38, 'abl-d': 40, hra: 50 };
const HIS_ES_H = 1400;
define({
  id: 'his-extrasystole', caseId: 'ap-left-manifest', section: 'diagnosis', windowMs: 2400, channels: CH_HIS_ES,
  events: merge(
    manifestSinus(100), manifestSinus(800),
    // Over the normal system the left lateral base (ABL) activates late in the QRS, not before a delta.
    retroVia(onlyChannels(svtBeat(HIS_ES_H + 45, HIS_ES_A, { ablV: 30 }), CH_HIS_ES), 'avn-fast'),
    manifestSinus(2050)
  ),
  markers: [{ t: HIS_ES_H, label: label('H (önünde A yok)', 'H (no A before it)') }],
  calipers: [
    cal('H-delta', ref('his-d', 'H', 0), ref('ecg-ii', 'delta', 0), 'his-d'),
    cal('HV (His ES)', ref('his-d', 'H', 2), ref('his-d', 'V', 2)),
    cal('H-A (His ES)', ref('his-d', 'H', 2), ref('his-d', 'A', 2))
  ],
  teachingNumbers: { 'H-delta': 25, 'HV (His ES)': 45, 'H-A (His ES)': 55 }
});

// ---------------------------------------------------------------------------
// Para-Hisian pacing with the RV apex catheter (Handbook 5.7, Tracing 5.7):
// S1S1 500, beats 1 and 4 lose His capture (wide QRS, long stimulus to RV
// apex), beats 2 and 3 capture the His (narrow QRS, early apex). The proximal
// CS is earliest throughout and S-A (125 ms in the tracing) barely changes:
// a septal pathway; the handbook's was ablated midseptally. The 5 ms change
// and the RV apex times are teaching values.
// ---------------------------------------------------------------------------
const PH_STIMS = [150, 650, 1150, 1650];
const PH_CAPTURE = [false, true, true, false];
const A_MIDSEPTAL = { 'cs-910': 0, 'his-p': 8, 'his-d': 10, 'cs-56': 20, hra: 30, 'cs-12': 40 };
const PH_SA = Object.freeze({ his: 120, rv: 125 });
define({
  id: 'ph-parahis-rva', caseId: 'ap-parahisian', section: 'maneuver', maneuver: 'para-his', result: 'valid',
  windowMs: 1950, channels: withRva(CH_SVT),
  events: merge(...PH_STIMS.map((s, i) => paraHisBeat(s, shiftBy(A_MIDSEPTAL, PH_CAPTURE[i] ? PH_SA.his : PH_SA.rv), PH_CAPTURE[i]))),
  markers: PH_STIMS.map((t, i) => ({ t, label: PH_CAPTURE[i] ? label('S: His+RV') : label('S: yalnız RV', 'S: RV only') })),
  calipers: [
    cal('S-A (RV)', ref('rv', 'S', 0), ref('cs-910', 'A', 0), 'cs-910'),
    cal('S-A (His+RV)', ref('rv', 'S', 1), ref('cs-910', 'A', 1), 'cs-910'),
    cal('S-RVA (RV)', ref('rv', 'S', 0), ref('rva', 'V', 0), 'rva'),
    cal('S-RVA (His+RV)', ref('rv', 'S', 1), ref('rva', 'V', 1), 'rva')
  ],
  teachingNumbers: { 'S-A (RV)': 125, 'S-A (His+RV)': 120, 'S-RVA (RV)': 85, 'S-RVA (His+RV)': 40 }
});

// ---------------------------------------------------------------------------
// VA jump from infra-His delay (Handbook 4.3B, Tracing 4.3b: S1S1 600,
// S1S2 320): the retrograde His (H1) sits just after the paced V on the
// drive and moves out after the extrastimulus. The VA increase is in V2H2
// (retrograde right bundle block, transseptal route up the left bundle), not
// in H2A2 (node). VH 70 to 160 and HA 55 to 60 are teaching values, VH as in
// the live lab's retro-infrahis substrate; the handbook gives no numbers.
// ---------------------------------------------------------------------------
const VX_S1 = [150, 750, 1350];
const VX_S2 = 1670;
// Concentric retrograde sequence after the His A (fast pathway exit).
const A_CONCENTRIC = { 'his-p': -2, 'his-d': 0, 'cs-910': 10, hra: 25, 'cs-56': 25, 'cs-12': 40 };
const rvExtraBeat = (s, vh, ha) => {
  const h = s + 10 + vh;   // pacedBeat draws the RV V 10 ms after the stimulus
  return merge(pacedBeat(s, shiftBy(A_CONCENTRIC, h + ha - s)), retroHis(h));
};
define({
  id: 'v-extra-infrahis', caseId: 'avnrt-typical', section: 'maneuver', maneuver: 'v-extra', result: 'valid',
  windowMs: 2150, channels: CH_SVT,
  events: retroVia(merge(...VX_S1.map((s) => rvExtraBeat(s, 70, 55)), rvExtraBeat(VX_S2, 160, 60)), 'avn-fast'),
  markers: [
    ...VX_S1.map((t) => ({ t, label: label('S1: 600 ms') })),
    { t: VX_S2, label: label('S2: 320 ms') }
  ],
  calipers: [
    cal('VA (S1)', ref('rv', 'V', 2), ref('his-d', 'A', 2), 'his-d'),
    cal('VA (S2)', ref('rv', 'V', 3), ref('his-d', 'A', 3), 'his-d'),
    cal('VH (S1)', ref('rv', 'V', 2), ref('his-d', 'H', 2), 'his-d'),
    cal('VH (S2)', ref('rv', 'V', 3), ref('his-d', 'H', 3), 'his-d'),
    cal('HA (S1)', ref('his-d', 'H', 2), ref('his-d', 'A', 2)),
    cal('HA (S2)', ref('his-d', 'H', 3), ref('his-d', 'A', 3))
  ],
  teachingNumbers: { 'VA (S1)': 125, 'VA (S2)': 220, 'VH (S1)': 70, 'VH (S2)': 160, 'HA (S1)': 55, 'HA (S2)': 60 }
});

// ---------------------------------------------------------------------------
// Two-for-one response (Handbook 4.1D, Tracing 4.1d: S1S1 500, S1S2 410):
// one atrial extrastimulus conducts down the fast pathway (H2 V2) and, after
// the lower node recovers, down the slow pathway (H2' V2'); the second
// response returns up the fast pathway as a single atrial echo. Rare. The
// AH values (120 and 320 ms) are teaching values.
// ---------------------------------------------------------------------------
const TFO_S1 = [100, 600, 1100];
const TFO_S2 = 1510;
const TFO_AH = Object.freeze({ fast: 120, slow: 320 });
const tfoSlowV = TFO_S2 + 40 + TFO_AH.slow + 45;   // His A 40 ms after the stimulus, HV 45 ms
define({
  id: 'two-for-one', caseId: 'avnrt-typical', section: 'maneuver', maneuver: 'a-extra', result: 'valid',
  windowMs: 2200, channels: CH_SVT,
  events: onlyChannels(merge(
    ...TFO_S1.map((s) => atrialPacedBeat(s, AH)),
    atrialPacedBeat(TFO_S2, TFO_AH.fast),
    // H2' V2' with the echo A (fast pathway, His-region VA 30 ms as the typical echo).
    svtBeat(tfoSlowV, A_TYPICAL)
  ), CH_SVT),
  markers: [
    ...TFO_S1.map((t) => ({ t, label: label('S1: 500 ms') })),
    { t: TFO_S2, label: label('S2: 410 ms') },
    { t: tfoSlowV - 45, label: label("H2'") }
  ],
  calipers: [
    cal('AH (S1)', ref('his-d', 'A', 2), ref('his-d', 'H', 2)),
    cal('A2H2', ref('his-d', 'A', 3), ref('his-d', 'H', 3)),
    cal("A2H2'", ref('his-d', 'A', 3), ref('his-d', 'H', 4)),
    cal("V2-V2'", ref('his-d', 'V', 3), ref('his-d', 'V', 4)),
    cal('VA (echo)', ref('his-d', 'V', 4), ref('his-d', 'A', 4))
  ],
  teachingNumbers: { 'AH (S1)': AH, A2H2: 120, "A2H2'": 320, "V2-V2'": 200, 'VA (echo)': 30 }
});

// ---------------------------------------------------------------------------
// Onset and termination (Handbook 6.1-6.2, phase F21). Each strip names its
// svt-dx finding (svtDx: { group: option }); termination strips declare the
// last visible event (lastEvent) and carry a last-event caliper on the His
// channel that ends on it: 'V-A (last)' when an A is last, 'A-V (last)' when
// a V is last. The tachycardia then stops and sinus rhythm resumes.
// ---------------------------------------------------------------------------
export const LAST_EVENT_CALIPER = Object.freeze({ A: 'V-A (last)', V: 'A-V (last)' });
/** Atrial sequences from the earliest A: sinus as sinusBeat, the crista AT as at-svt (A_CRISTAL less its VA). */
const A_SINUS = Object.freeze({ hra: 0, 'his-p': 33, 'his-d': 35, 'cs-910': 45, 'cs-56': 60, 'cs-12': 75 });
const A_SINUS_FULL = Object.freeze({ ...A_SINUS, 'cs-78': 52, 'cs-34': 68, 'abl-d': 78 });
const A_CRISTA = Object.freeze({ hra: 0, 'his-p': 23, 'his-d': 25, 'cs-910': 35, 'cs-56': 50, 'cs-12': 70 });
// Handbook 6.1C: the AT AH increase is "trivial" and rate-related; 8 ms is a teaching value. The smaller P' is the subtle morphology change.
const AT_AH = AH + 8;
const P_AMP = Object.freeze({ sinus: 0.22, at: 0.15 });
const A_AMP = Object.freeze({ 'his-d': 0.35, 'his-p': 0.6, 'abl-d': 0.3 });
/** Atrial beat at t0 with the given sequence, conducted over the node (AH, HV) with a narrow QRS. */
const conductedBeat = (t0, offsets, ah, { pAmp = P_AMP.sinus, ablV = null } = {}) => merge(
  svtBeat(t0 + offsets['his-d'] + ah + HV, {}, { ablV }),
  Object.fromEntries(Object.entries(offsets).map(([ch, dt]) => [ch, [ev('A', t0 + dt, A_AMP[ch] ?? 0.8)]])),
  { 'ecg-ii': [mono('P', t0 + 10, pAmp, 10)] }
);
const atBeat = (t0) => conductedBeat(t0, A_CRISTA, AT_AH, { pAmp: P_AMP.at });
const sinusMarker = (t) => ({ t, label: label('sinüs', 'sinus') });

// AT onset (Handbook 6.1C, Tracing 6.1c): two sinus beats, then the first P' with a slightly
// changed sequence (HRA still first, CS ostium earlier) and only a trivial AH increase.
const ONSET_SINUS = [100, 800];
const ONSET_AT = [1200, 1600, 2000];
define({
  id: 'at-onset', caseId: 'focal-at', section: 'diagnosis', windowMs: 2400, channels: CH_SVT, svtDx: { onset: 'noAhJump' },
  events: onlyChannels(merge(...ONSET_SINUS.map((t) => conductedBeat(t, A_SINUS, AH)), ...ONSET_AT.map(atBeat)), CH_SVT),
  markers: [...ONSET_SINUS.map((t) => ({ t, label: label('P') })), { t: ONSET_AT[0], label: label("P' (ilk)", "P' (first)") }],
  calipers: [
    cal('AH (P)', ref('his-d', 'A', 1), ref('his-d', 'H', 1)),
    cal("AH (P')", ref('his-d', 'A', 2), ref('his-d', 'H', 2)),
    cal("P-P'", ref('hra', 'A', 1), ref('hra', 'A', 2), 'hra'),
    cal("A-A (P')", ref('hra', 'A', 2), ref('hra', 'A', 3), 'hra'),
    cal('HRA-CS 9-10 (P)', ref('hra', 'A', 1), ref('cs-910', 'A', 1), 'cs-910'),
    cal("HRA-CS 9-10 (P')", ref('hra', 'A', 2), ref('cs-910', 'A', 2), 'cs-910')
  ],
  teachingNumbers: { 'AH (P)': AH, "AH (P')": AT_AH, "P-P'": 400, "A-A (P')": 400, 'HRA-CS 9-10 (P)': 45, "HRA-CS 9-10 (P')": 35 }
});

// Typical AVNRT ends with slow pathway block (Handbook 6.2A, Tracing 6.2a): the retrograde A is last.
const TERM_TYP_VS = [150, 510, 870, 1230];
const TERM_TYP_SINUS = 1950;
define({
  id: 'avnrt-term-a', caseId: 'avnrt-typical', section: 'diagnosis', windowMs: 2300, channels: CH_SVT,
  lastEvent: 'A', svtDx: { ending: 'nonPrematureA' },
  events: onlyChannels(merge(svtRun(TERM_TYP_VS, A_TYPICAL), conductedBeat(TERM_TYP_SINUS, A_SINUS, AH)), CH_SVT),
  markers: [sinusMarker(TERM_TYP_SINUS)],
  calipers: [
    cal('TCL', ref('his-d', 'V', 1), ref('his-d', 'V', 2)),
    cal(LAST_EVENT_CALIPER.A, ref('his-d', 'V', 3), ref('his-d', 'A', 3))
  ],
  teachingNumbers: { TCL: 360, [LAST_EVENT_CALIPER.A]: 30 }
});

// Left free wall AVRT ends with AV nodal block (Handbook 6.2B, Tracing 6.2b): the eccentric
// retrograde A is last, and the next sinus beat is pre-excited (as ap-lm-sinus, H-delta 25 ms).
const TERM_AVRT_VS = [150, 490, 830, 1170];
const TERM_AVRT_SINUS = 1850;
define({
  id: 'ap-lm-term-a', caseId: 'ap-left-manifest', section: 'diagnosis', windowMs: 2250, channels: CH_HIS_ES,
  lastEvent: 'A', svtDx: { ending: 'nonPrematureA' },
  events: onlyChannels(merge(retroVia(svtRun(TERM_AVRT_VS, A_LEFT_LAT, { ablV: -5 }), 'ap-left'), manifestSinus(TERM_AVRT_SINUS)), CH_HIS_ES),
  markers: [sinusMarker(TERM_AVRT_SINUS)],
  calipers: [
    cal('TCL', ref('his-d', 'V', 1), ref('his-d', 'V', 2)),
    cal(LAST_EVENT_CALIPER.A, ref('his-d', 'V', 3), ref('his-d', 'A', 3)),
    cal('H-delta', ref('his-d', 'H', 4), ref('ecg-ii', 'delta', 0), 'his-d')
  ],
  teachingNumbers: { TCL: 340, [LAST_EVENT_CALIPER.A]: 120, 'H-delta': 25 }
});

// AT with 1:1 conduction ends with a conducted beat (Handbook 6.2D, Tracing 6.2d): the V is last,
// then a sinus P with a different sequence. The handbook's left AT changed the sequence completely;
// this crista focus changes it only slightly.
const TERM_AT = [100, 500, 900, 1300];
const TERM_AT_SINUS = 2100;
define({
  id: 'at-term-v', caseId: 'focal-at', section: 'diagnosis', windowMs: 2450, channels: CH_SVT,
  lastEvent: 'V', svtDx: { ending: 'qrs' },
  events: onlyChannels(merge(...TERM_AT.map(atBeat), conductedBeat(TERM_AT_SINUS, A_SINUS, AH)), CH_SVT),
  markers: [sinusMarker(TERM_AT_SINUS)],
  calipers: [
    cal("A-A (P')", ref('hra', 'A', 1), ref('hra', 'A', 2), 'hra'),
    cal(LAST_EVENT_CALIPER.V, ref('his-d', 'A', 3), ref('his-d', 'V', 3)),
    cal("HRA-CS 9-10 (P')", ref('hra', 'A', 3), ref('cs-910', 'A', 3), 'cs-910'),
    cal('HRA-CS 9-10 (P)', ref('hra', 'A', 4), ref('cs-910', 'A', 4), 'cs-910')
  ],
  teachingNumbers: { "A-A (P')": 400, [LAST_EVENT_CALIPER.V]: AT_AH + HV, "HRA-CS 9-10 (P')": 35, 'HRA-CS 9-10 (P)': 45 }
});

// Uncommon: AVRT ends with block in the pathway (Handbook 6.2C, Figure 6.2c): the last beat has no
// retrograde A, so the V is last. Concealed left lateral pathway as ap-ll-svt.
const TERM_LL_VS = [150, 510, 870];
const TERM_LL_LAST = 1230;
const TERM_LL_SINUS = 1900;
define({
  id: 'ap-ll-term-v', caseId: 'ap-left-lateral', section: 'diagnosis', windowMs: 2250, channels: CH_CS_FULL,
  lastEvent: 'V', svtDx: { ending: 'qrs' },
  events: onlyChannels(merge(
    retroVia(svtRun(TERM_LL_VS, A_LEFT_LAT, { ablV: -5 }), 'ap-left'),
    svtBeat(TERM_LL_LAST, {}, { ablV: -5 }),
    conductedBeat(TERM_LL_SINUS, A_SINUS_FULL, AH, { ablV: -5 })
  ), CH_CS_FULL),
  markers: [sinusMarker(TERM_LL_SINUS)],
  calipers: [
    cal('TCL', ref('his-d', 'V', 1), ref('his-d', 'V', 2)),
    cal('VA', ref('cs-12', 'V', 2), ref('cs-12', 'A', 2), 'cs-12'),
    cal(LAST_EVENT_CALIPER.V, ref('his-d', 'A', 2), ref('his-d', 'V', 3))
  ],
  teachingNumbers: { TCL: 360, VA: 32, [LAST_EVENT_CALIPER.V]: 240 }
});

// ---------------------------------------------------------------------------
// Cycle length variation during tachycardia (Handbook 6.3, Tracings 6.3a-b,
// phase F22). On the His channel: HH k (H to the next H), AA k (from the first
// A after each of those two H's: the subsequent AA) and HA k (H to the next A).
// In AVRT and typical AVNRT the wobble is in the antegrade AV nodal limb (AH):
// the HA stays fixed and each HH predicts the subsequent AA, which proves that
// the AV node is in the circuit. In atrial tachycardia the AA changes come
// first: the HA varies and the AA only approximately predicts the subsequent
// HH. A node-dependent tachycardia can still vary its HA with His-Purkinje
// disease or a decremental retrograde pathway (Handbook 6.7C).
// ---------------------------------------------------------------------------
const round2 = (x) => Math.round(x * 100) / 100;
/** Pearson correlation of [x, y] pairs (two decimals), or null with fewer than three pairs or no spread. */
function pearson(pairs) {
  if (pairs.length < 3) return null;
  const mean = (i) => pairs.reduce((s, p) => s + p[i], 0) / pairs.length;
  const [mx, my] = [mean(0), mean(1)];
  const sum = (f) => pairs.reduce((s, [x, y]) => s + f(x - mx, y - my), 0);
  const den = Math.sqrt(sum((dx) => dx * dx) * sum((dx, dy) => dy * dy));
  return den ? round2(sum((dx, dy) => dx * dy) / den) : null;
}
const firstAfter = (times, t) => times.find((x) => x > t);
/** [lead interval, interval between the first follow events after each lead event] for consecutive lead events. */
const subsequentPairs = (lead, follow) => lead.slice(1).flatMap((t, i) => {
  const a = firstAfter(follow, lead[i]), b = firstAfter(follow, t);
  return a != null && b != null ? [[t - lead[i], b - a]] : [];
});

/**
 * Cycle length variation read from the events of one channel (default the His
 * channel): HH with the subsequent AA, AA with the subsequent HH, every HA,
 * the HA range and the two correlations. Antegrade His deflections only.
 */
export function cycleLengthVariation(recording, ch = 'his-d') {
  const list = recording.events[ch] || [];
  const times = (type) => list.filter((e) => e.type === type && !e.retro).map((e) => e.t).sort((x, y) => x - y);
  const hs = times('H'), as = times('A');
  const hhAa = subsequentPairs(hs, as), aaHh = subsequentPairs(as, hs);
  const ha = hs.flatMap((h) => { const a = firstAfter(as, h); return a != null ? [a - h] : []; });
  return Object.freeze({
    hhAa, aaHh, ha, haRange: ha.length ? Math.max(...ha) - Math.min(...ha) : 0,
    hhToAa: pearson(hhAa), aaToHh: pearson(aaHh)
  });
}

/** Paired HH k / AA k and HA k calipers on the His channel; the first A after H k is A k + lag. */
function clCalipers(beats, lag) {
  const out = [];
  for (let k = 0; k < beats; k++) {
    if (k + 1 + lag < beats) out.push(cal(`HH ${k + 1}`, ref('his-d', 'H', k), ref('his-d', 'H', k + 1)), cal(`AA ${k + 1}`, ref('his-d', 'A', k + lag), ref('his-d', 'A', k + 1 + lag)));
    if (k + lag < beats) out.push(cal(`HA ${k + 1}`, ref('his-d', 'H', k), ref('his-d', 'A', k + lag)));
  }
  return out;
}
const clNumbers = (hh, aa, ha) => Object.fromEntries([...hh.flatMap((v, k) => [[`HH ${k + 1}`, v], [`AA ${k + 1}`, aa[k]]]), ...ha.map((v, k) => [`HA ${k + 1}`, v])]);
const cumulative = (start, steps) => steps.reduce((out, d) => [...out, out.at(-1) + d], [start]);

// AVRT with cycle length variation (Handbook 6.3A, Tracing 6.3a): HH and HA as the tracing
// (HA 165-175 ms); the AH alternates, probably fast and slow AV nodal conduction. Concealed left
// lateral pathway as ap-ll-svt, its sequence moved so the His-channel HA is 170 ms.
const CL_AVRT = Object.freeze({ hh: [320, 430, 320, 315, 430, 315], ha: [170, 170, 170, 170, 165, 175, 175] });
const clAvrtH = cumulative(200, CL_AVRT.hh);
define({
  id: 'avrt-cl-var', caseId: 'ap-left-lateral', section: 'diagnosis', windowMs: 2700, channels: CH_CS_FULL,
  events: onlyChannels(retroVia(merge(...clAvrtH.map((h, k) => svtBeat(h + HV, shiftBy(A_LEFT_LAT, CL_AVRT.ha[k] - HV - A_LEFT_LAT['his-d']), { ablV: -5 }))), 'ap-left'), CH_CS_FULL),
  markers: [],
  calipers: clCalipers(clAvrtH.length, 0),
  teachingNumbers: clNumbers(CL_AVRT.hh, CL_AVRT.hh.map((v, k) => v + CL_AVRT.ha[k + 1] - CL_AVRT.ha[k]), CL_AVRT.ha)
});

// Low right atrial AT near the CS ostium (Handbook 6.3B and 6.7A, Tracings 6.3b): proximal CS
// earliest, inverted P in II, long RP. The AA varies first and the AH follows it only a little
// (shorter cycle, slightly longer AH), so the HA varies by up to 38 ms as the tracing; the AA
// and AH values themselves are teaching values.
const CL_AT = Object.freeze({ aa: [420, 440, 440, 410, 408, 435, 425], ah: [100, 100, 96, 96, 102, 102, 97, 99] });
const A_CSOS = Object.freeze({ 'cs-910': 0, 'his-p': 18, 'his-d': 20, 'cs-56': 25, 'cs-12': 45, hra: 50 });
const P_INVERTED = -0.15;
const clAtA = cumulative(60, CL_AT.aa);
define({
  id: 'at-csos', caseId: 'focal-at', section: 'diagnosis', windowMs: 3400, channels: CH_SVT,
  events: onlyChannels(merge(...clAtA.map((t, k) => conductedBeat(t, A_CSOS, CL_AT.ah[k], { pAmp: P_INVERTED }))), CH_SVT),
  markers: [],
  calipers: clCalipers(clAtA.length, 1),
  teachingNumbers: clNumbers(
    CL_AT.aa.slice(0, -1).map((v, k) => v + CL_AT.ah[k + 1] - CL_AT.ah[k]),
    CL_AT.aa.slice(1),
    CL_AT.aa.map((v, k) => v - CL_AT.ah[k])
  )
});

/** The cycle length variation pair (Handbook 6.3): fixed HA in AVRT, varying HA in a CS ostium AT. */
export const CL_VARIATION_PAIR = Object.freeze(['avrt-cl-var', 'at-csos']);

// ---------------------------------------------------------------------------
// Bundle branch block during AVRT over a left lateral pathway (Handbook 6.5,
// Tracings 6.5b-c, phase F23). Each beat is built from its QRS onset q, the
// earliest ventricular activation: a zero-amplitude 'onset' marker on lead II
// sits where the renderer starts the QRS (22 ms per 8 ms of QRS sigma before
// its peak), so the true VA (QRS onset to the earliest A, distal CS) and the
// local CS VA (CS 1-2 V to its A) can both be measured. With LBBB the CS
// (left ventricular) signals come late, so the local VA is short while the
// true VA is long. The H sits HV 45 ms before the QRS onset; RR = (distal CS
// A to His A) + AH + HV + VA, so with an unchanged AH the RR follows the VA.
// ---------------------------------------------------------------------------
const CH_BBB = CH_CS_FULL.filter((ch) => ch !== 'abl-d');
/** Left lateral retrograde sequence from the earliest A (A_LEFT_LAT less its distal CS VA). */
const A_LL_EARLIEST = Object.freeze({ 'cs-12': 0, 'cs-34': 15, 'cs-56': 30, 'cs-78': 45, 'cs-910': 60, 'his-p': 63, 'his-d': 65, hra: 85 });
const CS_ORDER = ['cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12'];
/**
 * Ventricular activation by conduction pattern, in ms after the QRS onset (teaching values): RV apex
 * and His-region local V, the far-field CS V from proximal to distal, the surface QRS width (sigma)
 * and its V1 polarity (QS in LBBB, upright in RBBB).
 */
const VENT = Object.freeze({
  narrow: { rv: 17, his: 10, cs: [37, 39, 41, 43, 45], sigma: 8, v1: -0.5 },
  lbbb: { rv: 15, his: 10, cs: [70, 75, 80, 85, 90], sigma: 16, v1: -0.5 },
  rbbb: { rv: 70, his: 20, cs: [37, 39, 41, 43, 45], sigma: 16, v1: 0.5 }
});
const QRS_ONSET_PER_SIGMA = 22 / 8;
/**
 * One AVRT beat from its QRS onset q: H at q - HV, ventricular activation by pattern, retrograde A
 * over the left lateral pathway with the given VA from the QRS onset. pvc: a late-coupled RV
 * extrastimulus 10 ms before the QRS onset, after the H (His refractory); it fuses with the
 * conducted beat and leaves that beat's activation and A as they were.
 */
function bbbAvrtBeat(q, pattern, va, { pvc = false } = {}) {
  const p = VENT[pattern], peak = q + p.sigma * QRS_ONSET_PER_SIGMA, h = q - HV;
  return merge(
    { 'ecg-ii': [mono('onset', q, 0, 1), ev('V', peak, 0.9, p.sigma)], 'ecg-v1': [ev('V', peak, p.v1, p.sigma)] },
    { 'his-p': [ev('H', h, 0.3, 4), ev('V', q + p.his, 0.7, 6)], 'his-d': [ev('H', h, 0.7, 4), ev('V', q + p.his, 0.9)] },
    { rv: pvc ? [ev('S', q - 10, 0.5, 2), ev('V', q, 0.9)] : [ev('V', q + p.rv, 0.9)] },
    Object.fromEntries(CS_ORDER.map((ch, i) => [ch, [far('V', q + p.cs[i], 0.4, 8)]])),
    Object.fromEntries(Object.entries(A_LL_EARLIEST).map(([ch, dt]) => [ch, [ev('A', q + va + dt, 0.7)]]))
  );
}
/** Successive QRS onsets: each next one follows the A of the previous beat by (CS A to His A) + AH + HV. */
const bbbOnsets = (q0, beats, ah) => beats.reduce((out, b, i) => (i ? [...out, out.at(-1) + beats[i - 1].va + A_LL_EARLIEST['his-d'] + ah + HV] : out), [q0]);
const bbbRun = (q0, beats, ah) => {
  const qs = bbbOnsets(q0, beats, ah);
  return Object.freeze({ qs, events: onlyChannels(retroVia(merge(...beats.map((b, i) => bbbAvrtBeat(qs[i], b.pattern, b.va, b))), 'ap-left'), CH_BBB) });
};
/** RR, true VA, local CS VA and AH calipers of beat k (suffix names the pattern). */
const bbbCalipers = (k, suffix) => [
  cal(`RR${suffix}`, ref('ecg-ii', 'onset', k), ref('ecg-ii', 'onset', k + 1), 'ecg-ii'),
  cal(`VA QRS${suffix}`, ref('ecg-ii', 'onset', k), ref('cs-12', 'A', k), 'cs-12'),
  cal(`VA CS 1-2${suffix}`, ref('cs-12', 'V', k), ref('cs-12', 'A', k), 'cs-12'),
  cal(`AH${suffix}`, ref('his-d', 'A', k), ref('his-d', 'H', k + 1))
];
const PVC_LABEL = label('S (PVC)');

// LBBB (Handbook 6.5B, Tracing 6.5b): VA 120 and RR 325 with LBBB; after a PVC the LBBB is gone,
// VA 100 and RR 305 (both from the tracing). AH 95 ms and the CS V times are teaching values.
// The 20 ms VA rise of this left free wall pathway is under the 35 ms (Kerr) threshold: the svt-dx
// finding is the slight prolongation, whose text says the threshold is a guide, not a rule.
const LBBB_AH = 95;
const LBBB_BEATS = [
  ...Array.from({ length: 4 }, () => ({ pattern: 'lbbb', va: 120 })),
  { pattern: 'lbbb', va: 120, pvc: true },
  ...Array.from({ length: 3 }, () => ({ pattern: 'narrow', va: 100 }))
];
const lbbbRun = bbbRun(150, LBBB_BEATS, LBBB_AH);
define({
  id: 'avrt-lbbb', caseId: 'ap-left-lateral', section: 'diagnosis', windowMs: 2650, channels: CH_BBB, svtDx: { bbb: 'vaSlight' },
  events: lbbbRun.events,
  markers: [{ t: lbbbRun.qs[4] - 10, label: PVC_LABEL }],
  calipers: [...bbbCalipers(1, ' (LBBB)'), ...bbbCalipers(6, '')],
  teachingNumbers: {
    'RR (LBBB)': 325, 'VA QRS (LBBB)': 120, 'VA CS 1-2 (LBBB)': 30, 'AH (LBBB)': LBBB_AH,
    RR: 305, 'VA QRS': 100, 'VA CS 1-2': 55, AH: LBBB_AH
  }
});

// RBBB (Handbook 6.5C, Tracing 6.5c): RR 330 before and after a single ventricular extrastimulus
// removes the RBBB (from the tracing); VA 100 and AH 120 ms are teaching values.
const RBBB_AH = 120;
const RBBB_BEATS = [
  ...Array.from({ length: 4 }, () => ({ pattern: 'rbbb', va: 100 })),
  { pattern: 'rbbb', va: 100, pvc: true },
  ...Array.from({ length: 3 }, () => ({ pattern: 'narrow', va: 100 }))
];
const rbbbRun = bbbRun(150, RBBB_BEATS, RBBB_AH);
define({
  id: 'avrt-rbbb', caseId: 'ap-left-lateral', section: 'diagnosis', windowMs: 2700, channels: CH_BBB, svtDx: { bbb: 'noChange' },
  events: rbbbRun.events,
  markers: [{ t: rbbbRun.qs[4] - 10, label: PVC_LABEL }],
  calipers: [...bbbCalipers(1, ' (RBBB)'), ...bbbCalipers(6, '')],
  teachingNumbers: {
    'RR (RBBB)': 330, 'VA QRS (RBBB)': 100, 'VA CS 1-2 (RBBB)': 55, 'AH (RBBB)': RBBB_AH,
    RR: 330, 'VA QRS': 100, 'VA CS 1-2': 55, AH: RBBB_AH
  }
});

/** The bundle branch block pair (Handbook 6.5): ipsilateral LBBB lengthens VA and RR, contralateral RBBB does not. */
export const BBB_PAIR = Object.freeze(['avrt-lbbb', 'avrt-rbbb']);

// ---------------------------------------------------------------------------
// Typical AVNRT with 2:1 block below the node (Handbook 6.4C, Tracing 6.4c):
// every H is followed by the retrograde A (HA constant), alternate H have no
// V, so H-H = TCL and V-V = 2 x TCL; the P of the blocked beat lies about
// midway between the QRS complexes, the other is buried in the QRS. TCL
// 360 ms as the typical AVNRT strips (teaching value).
// ---------------------------------------------------------------------------
const AVNRT_21_TCL = 360;
const AVNRT_21_H = Array.from({ length: 7 }, (_, k) => 150 + k * AVNRT_21_TCL);
/** Blocked beat: H and the retrograde A only (no V on any channel). */
const infraHisBlockedBeat = (h) => merge(
  { 'his-p': [ev('H', h, 0.3, 4)], 'his-d': [ev('H', h, 0.7, 4)] },
  Object.fromEntries(Object.entries(A_TYPICAL).map(([ch, dt]) => [ch, [ev('A', h + HV + dt, 0.7)]]))
);
define({
  id: 'avnrt-2to1', caseId: 'avnrt-typical', section: 'diagnosis', windowMs: 2600, channels: CH_SVT, svtDx: { av: 'aMoreV' },
  events: onlyChannels(merge(...AVNRT_21_H.map((h, k) => (k % 2 ? infraHisBlockedBeat(h) : svtBeat(h + HV, A_TYPICAL)))), CH_SVT),
  markers: AVNRT_21_H.filter((_, k) => k % 2).map((t) => ({ t, label: label('H (V yok)', 'H (no V)') })),
  calipers: [
    cal('HV', ref('his-d', 'H', 0), ref('his-d', 'V', 0)),
    cal('HA (V)', ref('his-d', 'H', 0), ref('his-d', 'A', 0)),
    cal('HA (no V)', ref('his-d', 'H', 1), ref('his-d', 'A', 1)),
    cal('H-H', ref('his-d', 'H', 1), ref('his-d', 'H', 2)),
    cal('V-V', ref('rv', 'V', 1), ref('rv', 'V', 2), 'rv'),
    cal('A-A', ref('hra', 'A', 2), ref('hra', 'A', 3), 'hra')
  ],
  teachingNumbers: { 'H-H': AVNRT_21_TCL, 'V-V': 2 * AVNRT_21_TCL, HV, 'HA (V)': HV + A_TYPICAL['his-d'], 'HA (no V)': HV + A_TYPICAL['his-d'], 'A-A': AVNRT_21_TCL }
});

// ---------------------------------------------------------------------------
// Entrainment of typical flutter with progressive fusion (Handbook 3.4,
// Tracing 3.4): incremental pacing from the low lateral RA at 210, 200, 190,
// 180 and 170 ms, then OFF. The surface wave is stable at each cycle length
// (constant fusion) and shifts from the flutter wave towards the purely paced
// P as the cycle shortens (progressive fusion); the last entrained cycle has
// the flutter sequence (criterion 1). The 240 ms TCL, three beats per step and
// the 10 ms return beyond the TCL (PPI 250) are teaching values; the handbook
// gives only the pacing cycles.
// Ring logic of ep-flutter-circuit.js: each capture joins the circuit
// FLP_EXTRA / 2 ms after its stimulus; a channel takes the earlier of the
// previous orthodromic wave and the new antidromic one, so the antidromic
// paced front reaches (TCL - PCL) / 2 ms up the lateral wall before it
// collides. The surface share of the paced P is fusionFraction() of the ring
// (not importable here: ep-egm.js imports ep-cases.js), pinned by
// test-ep-flutter-circuit.mjs.
// ---------------------------------------------------------------------------
const FLP_TCL = 240, FLP_EXTRA = 10, FLP_ERP = 160, FLP_SITE = 'halo-34';
const FLP_STEPS = Object.freeze([210, 200, 190, 180, 170]);
const FLP_PER_STEP = 3, FLP_WINDOW = 4200, FLP_F_AMP = -0.16, FLP_P_AMP = -0.14;
const CH_FLP = ['ecg-ii', 'hra', 'his-d', 'cs-910', 'cs-12', 'halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12', 'abl-d', 'rv'];
const FLP_D = FLP_EXTRA / 2;
const flpShare = (pcl) => Math.round(((FLP_TCL - pcl + FLP_EXTRA) / (FLP_TCL - FLP_ERP + FLP_EXTRA)) * 100) / 100;
/** Time from the circuit at the pacing site to each channel, forward round the circuit (0 < fwd <= TCL). */
const flpFwd = (ch) => ((((FLUTTER_CCW[ch] - FLUTTER_CCW[FLP_SITE] - 1) % FLP_TCL) + FLP_TCL) % FLP_TCL) + 1;
const FLP_ATRIAL = CH_FLP.filter((ch) => FLUTTER_CCW[ch] != null && ch !== FLP_SITE);
// The site's electrogram sits FLP_D from the circuit: a wave passing its circuit point at p reaches it at p + TCL + FLP_D.
const flpWave = (p) => ({ ...Object.fromEntries(FLP_ATRIAL.map((ch) => [ch, p + flpFwd(ch)])), [FLP_SITE]: p + FLP_TCL + FLP_D });
const FLP_LOCAL_A = 60 + FLP_TCL + FLUTTER_CCW[FLP_SITE] + FLP_D;   // local flutter A before the first stimulus
const FLP_STIMS = [FLP_LOCAL_A + FLP_STEPS[0]];
FLP_STEPS.forEach((pcl) => { for (let j = 0; j < FLP_PER_STEP; j++) FLP_STIMS.push(FLP_STIMS.at(-1) + pcl); });
/** Circuit pass times at the site: the last flutter wave, then each capture. */
const FLP_PASS = [FLP_LOCAL_A - FLP_D, ...FLP_STIMS.map((s) => s + FLP_D)];
/** Atrial activation per cycle: { times per channel, F time and share of the paced P }. */
const flpCycles = () => {
  const before = [2, 1].map((n) => ({ times: flpWave(FLP_PASS[0] - n * FLP_TCL), f: FLP_PASS[0] - n * FLP_TCL + flpFwd('cs-910') + 120, share: 0 }));
  const paced = FLP_STIMS.map((s, k) => {
    const prev = flpWave(FLP_PASS[k]), p = FLP_PASS[k + 1];
    const times = Object.fromEntries(FLP_ATRIAL.map((ch) => [ch, Math.min(prev[ch], p + FLP_TCL - flpFwd(ch))]));
    return { times: { ...times, [FLP_SITE]: s + 2 }, f: FLP_PASS[k] + flpFwd('cs-910') + 120, p: s + 30, share: flpShare(p - FLP_PASS[k]) };
  });
  const last = FLP_PASS.at(-1);
  const after = [0, 1, 2].map((n) => ({ times: flpWave(last + n * FLP_TCL), f: last + n * FLP_TCL + flpFwd('cs-910') + 120, share: 0 }));
  return [...before, ...paced, ...after];
};
/** One cycle's events: atrial electrograms, the fused surface wave and, every second cycle, the conducted QRS. */
const flpCycleEvents = (c, i) => {
  const atrial = Object.fromEntries(Object.entries(c.times).map(([ch, t]) => [ch, [ev('A', t, ch === 'abl-d' ? 0.35 : 0.6)]]));
  const surface = { 'ecg-ii': [...(c.share < 1 ? [mono('F', c.f, FLP_F_AMP * (1 - c.share), 45)] : []), ...(c.share > 0 ? [mono('P', c.p, FLP_P_AMP * c.share, 18)] : [])] };
  if (i % 2) return merge(atrial, surface);
  const v = c.times['his-d'] + AH + HV;
  const qrs = surfaceBeat(v);
  return merge(atrial, surface, { 'ecg-ii': qrs['ecg-ii'] }, { rv: [ev('V', v - 5, 0.9)], 'his-d': [ev('H', v - HV, 0.6, 4), far('V', v, 0.5, 8)] });
};
const FLP_EVENTS = (() => {
  const all = merge(...flpCycles().map(flpCycleEvents), { [FLP_SITE]: FLP_STIMS.map((s) => ev('S', s, 0.5, 2)) });
  return Object.fromEntries(Object.entries(all).map(([ch, list]) => [ch, list.filter((e) => e.t >= 20 && e.t <= FLP_WINDOW - 20)]));
})();
const FLP_RETURN = FLP_STIMS.at(-1) + FLP_TCL + FLP_EXTRA;
const flpA = (t) => FLP_EVENTS[FLP_SITE].filter((e) => e.type === 'A' && e.t < t).length;
const flpPclCalipers = FLP_STEPS.map((pcl, i) => cal(`PCL ${pcl}`, ref(FLP_SITE, 'S', FLP_PER_STEP * i + 1), ref(FLP_SITE, 'S', FLP_PER_STEP * i + 2)));
define({
  id: 'flutter-entrain-fusion', caseId: 'flutter-cti', section: 'maneuver', maneuver: 'entrain-criteria', result: 'valid',
  windowMs: FLP_WINDOW, channels: CH_FLP,
  events: FLP_EVENTS,
  markers: [
    ...FLP_STEPS.map((pcl, i) => ({ t: FLP_STIMS[FLP_PER_STEP * i], label: label(i ? `${pcl}` : `S ${pcl} (LLRA)`) })),
    { t: FLP_STIMS.at(-1) + FLP_STEPS.at(-1), label: label('KAPALI', 'OFF') }
  ],
  calipers: [
    ...flpPclCalipers,
    cal('PPI', ref(FLP_SITE, 'S', FLP_STIMS.length - 1), ref(FLP_SITE, 'A', flpA(FLP_RETURN))),
    cal('TCL', ref(FLP_SITE, 'A', flpA(FLP_RETURN)), ref(FLP_SITE, 'A', flpA(FLP_RETURN) + 1))
  ],
  teachingNumbers: { ...Object.fromEntries(FLP_STEPS.map((pcl) => [`PCL ${pcl}`, pcl])), PPI: FLP_TCL + FLP_EXTRA, TCL: FLP_TCL },
  catheters: ['halo']
});
/** Tracing 3.4 strip parameters, for the test that pins its fusion to the ring's fusionFraction. */
export const FLUTTER_FUSION_STRIP = Object.freeze({ id: 'flutter-entrain-fusion', site: FLP_SITE, tcl: FLP_TCL, ppiExtra: FLP_EXTRA, erp: FLP_ERP, steps: FLP_STEPS, perStep: FLP_PER_STEP, stims: Object.freeze([...FLP_STIMS]) });

// ---------------------------------------------------------------------------
// Entrainment criterion 3 (Handbook 3.4, Fig 3.4d): interruption of typical
// flutter with block to a recording site, followed by activation of the same
// site from a different direction. Schematic strip on the same ring as the
// Tracing 3.4 strip (FLUTTER_CCW, TCL 240), paced from the high RA. R is the
// CS ostium (CS 9-10), the septal exit of the isthmus (the zone of slow
// conduction): during flutter and entrainment the wave emerging from the
// isthmus reaches it before the His (up the septum). HRA 220 ms entrains
// (three beats). The first beat at 180 ms is too premature for the isthmus:
// its orthodromic limb meets the refractory tail of its predecessor there and
// its antidromic limb collides with the head of that predecessor in the
// septum, so the circuit stops and no wave reaches CS 9-10 on this cycle. The
// next beat is purely paced: down the septum, the His before CS 9-10 (the
// opposite direction). Pacing stops and sinus rhythm follows. Teaching values
// (the handbook gives no numbers for Fig 3.4d): this case's isthmus
// refractory period of 190 ms (longer than the 160 ms of the rest of the
// circuit, ep-flutter-circuit.js pacingOutcome), the 220 and 180 ms cycles,
// the 20 ms return beyond the TCL from the HRA (as the live flutter case).
// ---------------------------------------------------------------------------
const FLB_SITE = 'hra', FLB_EXTRA = 20, FLB_SLOW_ERP = 190, FLB_R = 'cs-910', FLB_REF = 'his-d';
const FLB_ENTRAIN = 220, FLB_FAST = 180, FLB_N_ENTRAIN = 3, FLB_N_FAST = 2, FLB_WINDOW = 2600, FLB_P_AMP = 0.14;
const CH_FLB = ['ecg-ii', 'hra', 'his-d', 'cs-910', 'halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12', 'abl-d', 'rv'];
const FLB_D = FLB_EXTRA / 2;
const FLB_RING = CH_FLB.filter((ch) => FLUTTER_CCW[ch] != null && ch !== FLB_SITE);
const flbFwd = (ch) => ((((FLUTTER_CCW[ch] - FLUTTER_CCW[FLB_SITE] - 1) % FLP_TCL) + FLP_TCL) % FLP_TCL) + 1;
/** The isthmus starts beyond Halo 1-2: the blocked beat's orthodromic limb reaches the channels up to there. */
const FLB_CTI_ENTRY = flbFwd('halo-12');
const flbShare = (pcl) => Math.round(((FLP_TCL - pcl + FLB_EXTRA) / (FLP_TCL - FLP_ERP + FLB_EXTRA)) * 100) / 100;
const flbRing = (fn) => Object.fromEntries(FLB_RING.map((ch) => [ch, fn(flbFwd(ch), ch)]));
const FLB_LOCAL_A = 60 + FLP_TCL + FLUTTER_CCW[FLB_SITE] + FLB_D;
const FLB_STIMS = [FLB_LOCAL_A + FLB_ENTRAIN];
for (let k = 1; k < FLB_N_ENTRAIN + FLB_N_FAST; k++) FLB_STIMS.push(FLB_STIMS.at(-1) + (k < FLB_N_ENTRAIN ? FLB_ENTRAIN : FLB_FAST));
/** Circuit pass of each capture at the site; before them the last flutter wave. */
const FLB_PASS0 = FLB_LOCAL_A - FLB_D, flbPass = (k) => FLB_STIMS[k] + FLB_D;
const FLB_BLOCKED = FLB_N_ENTRAIN, FLB_PURE = FLB_N_ENTRAIN + 1;
const flbF = (cs) => cs + 120;   // the F wave follows the CS ostium A as in flutterRun
/** Atrial cycles: { times per channel, f (F wave time) and share of the paced P, p (P time) }. */
const flbCycles = () => {
  const flutter = [2, 1].map((n) => { const p = FLB_PASS0 - n * FLP_TCL; return { times: { ...flbRing((fwd) => p + fwd), [FLB_SITE]: p + FLP_TCL + FLB_D }, f: flbF(p + flbFwd(FLB_R)), share: 0 }; });
  // Entrained captures and the blocked one: the previous orthodromic wave against this capture's antidromic limb.
  const paced = FLB_STIMS.slice(0, FLB_PURE).map((s, k) => {
    const prev = k ? flbPass(k - 1) : FLB_PASS0, p = flbPass(k);
    return { times: { ...flbRing((fwd) => Math.min(prev + fwd, p + FLP_TCL - fwd)), [FLB_SITE]: s + 2 }, f: flbF(prev + flbFwd(FLB_R)), p: s + 30, share: flbShare(p - prev) };
  });
  // The blocked beat's orthodromic limb stops at the isthmus entry (no surface wave of its own).
  const pb = flbPass(FLB_BLOCKED);
  const tail = { times: Object.fromEntries(FLB_RING.filter((ch) => flbFwd(ch) <= FLB_CTI_ENTRY).map((ch) => [ch, pb + flbFwd(ch)])), share: null };
  // Purely paced: both limbs from the site, no circuit left to collide with.
  const pp = flbPass(FLB_PURE);
  const pure = { times: { ...flbRing((fwd) => pp + Math.min(fwd, FLP_TCL - fwd)), [FLB_SITE]: FLB_STIMS[FLB_PURE] + 2 }, p: FLB_STIMS[FLB_PURE] + 30, share: 1 };
  return { beats: [...flutter, ...paced, pure], tail };
};
const flbBeatEvents = (c, i) => {
  const atrial = Object.fromEntries(Object.entries(c.times).map(([ch, t]) => [ch, [ev('A', t, ch === 'abl-d' ? 0.35 : 0.6)]]));
  const surface = { 'ecg-ii': [...(c.share < 1 ? [mono('F', c.f, -0.16 * (1 - c.share), 45)] : []), ...(c.share > 0 ? [mono('P', c.p, FLB_P_AMP * c.share, 18)] : [])] };
  if (i % 2) return merge(atrial, surface);
  const v = c.times['his-d'] + AH + HV;
  return merge(atrial, surface, { 'ecg-ii': surfaceBeat(v)['ecg-ii'] }, { rv: [ev('V', v - 5, 0.9)], 'his-d': [ev('H', v - HV, 0.6, 4), far('V', v, 0.5, 8)] });
};
const FLB_SINUS = FLB_STIMS.at(-1) + 700;
// Sinus beat after the interruption; the Halo records the high-to-low lateral wall (teaching offsets).
const flbSinus = merge(onlyChannels(sinusBeat(FLB_SINUS), CH_FLB), Object.fromEntries(['halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12'].map((ch, i) => [ch, [ev('A', FLB_SINUS + 20 + 15 * i, 0.6)]])));
const FLB_EVENTS = (() => {
  const { beats, tail } = flbCycles();
  const tailEvents = Object.fromEntries(Object.entries(tail.times).map(([ch, t]) => [ch, [ev('A', t, 0.6)]]));
  const all = merge(...beats.map(flbBeatEvents), tailEvents, flbSinus, { [FLB_SITE]: FLB_STIMS.map((s) => ev('S', s, 0.5, 2)) });
  return Object.fromEntries(Object.entries(all).map(([ch, list]) => [ch, list.filter((e) => e.t >= 20 && e.t <= FLB_WINDOW - 20)]));
})();
const flbOcc = (ch, type, t) => FLB_EVENTS[ch].filter((e) => e.type === type && e.t < t).length;
const flbFirstAfter = (ch, t) => FLB_EVENTS[ch].find((e) => e.type === 'A' && e.t > t).t;
const FLB_R_BEFORE = flbFirstAfter(FLB_R, FLB_STIMS[FLB_BLOCKED - 1]), FLB_R_AFTER = flbFirstAfter(FLB_R, FLB_STIMS[FLB_PURE]);
const flbS = (k) => ref(FLB_SITE, 'S', k);
define({
  id: 'flutter-entrain-block', caseId: 'flutter-cti', section: 'maneuver', maneuver: 'entrain-criteria', result: 'valid',
  windowMs: FLB_WINDOW, channels: CH_FLB,
  events: FLB_EVENTS,
  markers: [
    { t: FLB_STIMS[0], label: label(`S ${FLB_ENTRAIN} (HRA)`) },
    { t: FLB_STIMS[FLB_BLOCKED], label: label(`${FLB_FAST}`) },
    { t: flbPass(FLB_BLOCKED) + flbFwd(FLB_R), label: label('CS 9-10 blok', 'CS 9-10 block') },
    { t: FLB_STIMS.at(-1) + FLB_FAST, label: label('KAPALI', 'OFF') },
    { t: FLB_SINUS, label: label('Sinüs', 'Sinus') }
  ],
  calipers: [
    cal(`PCL ${FLB_ENTRAIN}`, flbS(0), flbS(1)),
    cal(`PCL ${FLB_FAST}`, flbS(FLB_BLOCKED), flbS(FLB_PURE)),
    cal('S-R', flbS(FLB_BLOCKED - 1), ref(FLB_R, 'A', flbOcc(FLB_R, 'A', FLB_R_BEFORE))),
    cal('R-R', ref(FLB_R, 'A', flbOcc(FLB_R, 'A', FLB_R_BEFORE)), ref(FLB_R, 'A', flbOcc(FLB_R, 'A', FLB_R_AFTER))),
    cal("S-R'", flbS(FLB_PURE), ref(FLB_R, 'A', flbOcc(FLB_R, 'A', FLB_R_AFTER)))
  ],
  teachingNumbers: { [`PCL ${FLB_ENTRAIN}`]: FLB_ENTRAIN, [`PCL ${FLB_FAST}`]: FLB_FAST, 'S-R': 175, 'R-R': 270, "S-R'": 85 },
  catheters: ['halo']
});
/** Criterion 3 strip parameters, for the test that reads it with the ring's localBlockCriterion and pacingOutcome. */
export const FLUTTER_BLOCK_STRIP = Object.freeze({
  id: 'flutter-entrain-block', site: FLB_SITE, record: FLB_R, ref: FLB_REF, tcl: FLP_TCL, ppiExtra: FLB_EXTRA, erp: FLP_ERP, slowErp: FLB_SLOW_ERP,
  entrainCl: FLB_ENTRAIN, fastCl: FLB_FAST, stims: Object.freeze([...FLB_STIMS]), blocked: FLB_BLOCKED, pure: FLB_PURE
});

// ---------------------------------------------------------------------------
// Double potentials along the crista terminalis in typical flutter (Handbook
// 3.3A-B, Tracing 3.3): the distal Halo poles in the low right atrium straddle
// the crista, the line of functional block where the ascending (posterior) and
// descending (lateral) fronts collide. Besides the main lateral potential they
// record a smaller, earlier one from the ascending front crossing the posterior
// RA to the crista. The front is delayed between the low RA and the His while
// it crosses the slow isthmus. The block is functional: once RF on the isthmus
// ends the flutter, sinus beats descend the lateral wall with single
// potentials. Teaching values (the handbook gives no numbers): the gap of the
// early component (35 ms on Halo 3-4, 55 ms on Halo 1-2, wider low on the
// crista) and its amplitude.
// ---------------------------------------------------------------------------
const CRISTA_GAP = Object.freeze({ 'halo-34': 35, 'halo-12': 55 });
const CRISTA_EARLY_AMP = 0.22, CRISTA_CYCLES = 4, CRISTA_T0 = 60, CRISTA_WINDOW = 2900;
const CH_CRISTA = ['ecg-ii', 'hra', 'his-d', 'cs-910', 'cs-12', 'halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12', 'rv'];
const CRISTA_FLUTTER_END = CRISTA_T0 + CRISTA_CYCLES * FLP_TCL;
const CRISTA_SINUS = Object.freeze([CRISTA_FLUTTER_END + 700, CRISTA_FLUTTER_END + 1450]);
const CRISTA_EARLY = Object.fromEntries(Object.entries(CRISTA_GAP).map(([ch, gap]) => [ch,
  Array.from({ length: CRISTA_CYCLES }, (_, k) => ev('A', CRISTA_T0 + k * FLP_TCL + FLUTTER_CCW[ch] - gap, CRISTA_EARLY_AMP))]));
// Sinus beats: the Halo records the lateral wall from high to low, one potential per bipole (teaching offsets as flbSinus).
const cristaSinus = (t0) => merge(onlyChannels(sinusBeat(t0), CH_CRISTA), Object.fromEntries(['halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12'].map((ch, i) => [ch, [ev('A', t0 + 20 + 15 * i, 0.6)]])));
const CRISTA_EVENTS = merge(onlyChannels(flutterRun(CRISTA_T0, FLP_TCL, CRISTA_CYCLES), CH_CRISTA), CRISTA_EARLY, ...CRISTA_SINUS.map(cristaSinus));
const cristaSinusIdx = 2 * CRISTA_CYCLES;   // first sinus A on a double-potential channel
define({
  id: 'flutter-crista-dp', caseId: 'flutter-cti', section: 'diagnosis', windowMs: CRISTA_WINDOW, channels: CH_CRISTA,
  events: CRISTA_EVENTS,
  markers: [
    { t: CRISTA_FLUTTER_END - 20, label: label('RF (CTI): flutter sonlandı', 'RF (CTI): flutter ends') },
    ...CRISTA_SINUS.map(sinusMarker)
  ],
  calipers: [
    cal('TCL', ref('halo-910', 'A', 0), ref('halo-910', 'A', 1)),
    cal('DP Halo 3-4', ref('halo-34', 'A', 0), ref('halo-34', 'A', 1), 'halo-34'),
    cal('DP Halo 1-2', ref('halo-12', 'A', 0), ref('halo-12', 'A', 1), 'halo-12'),
    cal('Halo 1-2 → His', ref('halo-12', 'A', 1), ref('his-d', 'A', 1), 'his-d'),
    cal('Halo 9-10 → 1-2 (sinus)', ref('halo-910', 'A', CRISTA_CYCLES), ref('halo-12', 'A', cristaSinusIdx), 'halo-12')
  ],
  teachingNumbers: { TCL: FLP_TCL, 'DP Halo 3-4': CRISTA_GAP['halo-34'], 'DP Halo 1-2': CRISTA_GAP['halo-12'], 'Halo 1-2 → His': FLP_TCL + FLUTTER_CCW['his-d'] - FLUTTER_CCW['halo-12'], 'Halo 9-10 → 1-2 (sinus)': 60 },
  catheters: ['halo']
});
/** Crista strip parameters, for the test that finds the double potentials only during flutter. */
export const FLUTTER_CRISTA_STRIP = Object.freeze({ id: 'flutter-crista-dp', channels: Object.freeze(Object.keys(CRISTA_GAP)), flutterEnd: CRISTA_FLUTTER_END, sinus: CRISTA_SINUS, tcl: FLP_TCL });

// ---------------------------------------------------------------------------
// True atypical flutter (Handbook 3.5C, Tracing 3.5): cycle 250 ms (slowed by
// amiodarone; most atypical flutters are under 200 ms), ill-defined P waves
// without a sawtooth, a variable ventricular response. Its path cannot be told
// from the tracing, but it is not typical counterclockwise flutter: the His A
// follows the high RA. The atrial sequence is the live laboratory's atypical
// (perimitral) one (ORIGINS['flutter-atypical']: CS distal to proximal, HRA,
// then His); the conduction ratios and the F wave are teaching values.
// ---------------------------------------------------------------------------
const ATF_TCL = 250, ATF_CYCLES = 11, ATF_T0 = 40, ATF_WINDOW = 2900;
const ATF_CONDUCTED = Object.freeze([0, 2, 5, 7, 10]);   // 2:1, 3:1, 2:1, 3:1: a variable response
const ATF_SEQ = Object.freeze(Object.fromEntries(['cs-12', 'cs-56', 'cs-910', 'hra', 'his-d'].map((ch) => [ch, ORIGINS['flutter-atypical'][ch]])));
const CH_ATF = ['ecg-ii', 'hra', 'his-d', 'cs-910', 'cs-56', 'cs-12', 'rv'];
const atfCycle = (k) => {
  const base = ATF_T0 + k * ATF_TCL;
  const atrial = Object.fromEntries(Object.entries(ATF_SEQ).map(([ch, dt]) => [ch, [ev('A', base + dt, ch === 'his-d' ? 0.35 : 0.6)]]));
  const f = { 'ecg-ii': [mono('F', base + ORIGINS['flutter-atypical'].f, ORIGINS['flutter-atypical'].fAmp, 30)] };
  if (!ATF_CONDUCTED.includes(k)) return merge(atrial, f);
  const v = base + ATF_SEQ['his-d'] + AH + HV;
  return merge(atrial, f, { 'ecg-ii': surfaceBeat(v)['ecg-ii'] }, { rv: [ev('V', v - 5, 0.9)], 'his-d': [ev('H', v - HV, 0.6, 4), far('V', v, 0.5, 8)] });
};
const ATF_EVENTS = (() => {
  const all = merge(...Array.from({ length: ATF_CYCLES }, (_, k) => atfCycle(k)));
  return Object.fromEntries(Object.entries(all).map(([ch, list]) => [ch, list.filter((e) => e.t <= ATF_WINDOW - 20)]));
})();
const atfRr = ATF_CONDUCTED.slice(1, 3).map((k, i) => (k - ATF_CONDUCTED[i]) * ATF_TCL);
define({
  id: 'flutter-atypical-his', caseId: 'flutter-cti', section: 'diagnosis', windowMs: ATF_WINDOW, channels: CH_ATF,
  events: ATF_EVENTS,
  calipers: [
    cal('TCL', ref('hra', 'A', 1), ref('hra', 'A', 2)),
    cal('HRA → His A', ref('hra', 'A', 1), ref('his-d', 'A', 1), 'his-d'),
    cal('CS 1-2 → CS 9-10', ref('cs-12', 'A', 1), ref('cs-910', 'A', 1), 'cs-910'),
    cal('RR 1', ref('rv', 'V', 0), ref('rv', 'V', 1), 'rv'),
    cal('RR 2', ref('rv', 'V', 1), ref('rv', 'V', 2), 'rv')
  ],
  teachingNumbers: { TCL: ATF_TCL, 'HRA → His A': ATF_SEQ['his-d'] - ATF_SEQ.hra, 'CS 1-2 → CS 9-10': ATF_SEQ['cs-910'] - ATF_SEQ['cs-12'], 'RR 1': atfRr[0], 'RR 2': atfRr[1] }
});
/** Tracing 3.5 strip parameters, for the test that compares its sequence with typical flutter. */
export const ATYPICAL_FLUTTER_STRIP = Object.freeze({ id: 'flutter-atypical-his', tcl: ATF_TCL, sequence: ATF_SEQ, conducted: ATF_CONDUCTED });

// Warning signs during slow pathway RF (Handbook 8.3B, Tracings 8.3b-ii/iii; phase F36). Junctional rhythm with
// 1:1 VA marks a good site; a non-conducted atrial complex (A without H or V) suggests injury to the node itself,
// which may become permanent unless RF stops at once. Catheter irritation can give atrial ectopy (earliest
// proximal CS, A before V) not to be read as junctional beats (V first, then the A). Teaching intervals.
const RF_JUNCT = Object.freeze({ h: [100, 600], blockedA: 1100, rfOff: 1250, sinus: 1900 });
/** Sinus A on every atrial channel with no H or V after it: blocked in the node. */
const blockedSinusA = (t0) => merge({ 'ecg-ii': [mono('P', t0 + 10, P_AMP.sinus, 10)] },
  Object.fromEntries(Object.entries({ ...A_SINUS, 'abl-d': 48 }).map(([ch, dt]) => [ch, [ev('A', t0 + dt, A_AMP[ch] ?? 0.8)]])));
const rfOffMarker = (t) => ({ t, label: label('RF kapatıldı', 'RF off') });
define({
  id: 'junctional-av-block', caseId: 'avnrt-typical', section: 'treatment', windowMs: 2500, channels: CH_LEGACY, rf: true,
  events: onlyChannels(merge(...RF_JUNCT.h.map((h) => junctionalBeat(h)), blockedSinusA(RF_JUNCT.blockedA), sinusBeat(RF_JUNCT.sinus)), CH_LEGACY),
  markers: [{ t: RF_JUNCT.blockedA, label: label('A, H ve V yok', 'A, no H or V') }, rfOffMarker(RF_JUNCT.rfOff)],
  calipers: [
    cal('H-H (junctional)', ref('his-d', 'H', 0), ref('his-d', 'H', 1)),
    cal('VA (junctional)', ref('his-d', 'V', 0), ref('his-d', 'A', 0)),
    cal('A-A (sinus)', ref('hra', 'A', 2), ref('hra', 'A', 3), 'hra'),
    cal('AH (RF off)', ref('his-d', 'A', 3), ref('his-d', 'H', 2))
  ],
  teachingNumbers: { 'H-H (junctional)': 500, 'VA (junctional)': 70, 'A-A (sinus)': RF_JUNCT.sinus - RF_JUNCT.blockedA, 'AH (RF off)': AH }
});

// Tracing 8.3b-iii: RF midway between the CS ostium and the His. Two atrial ectopic beats from catheter
// irritation (proximal CS earliest, the ablation catheter close behind, A before V), then rapid junctional
// beats (V before A), the second with VA block: stop RF (retrograde fast pathway injury).
const PAC_SEQ = Object.freeze({ 'cs-910': 0, 'abl-d': 4, 'his-p': 18, 'his-d': 20, 'cs-12': 45, hra: 50 });
const PAC_AH = AH + 20, RF_PAC = Object.freeze({ pac: [100, 520], h: [900, 1250], rfOff: 1420, sinus: 1700 });
define({
  id: 'rf-pac-mimic', caseId: 'avnrt-typical', section: 'treatment', windowMs: 2200, channels: CH_LEGACY, rf: true,
  events: onlyChannels(merge(
    ...RF_PAC.pac.map((t) => conductedBeat(t, PAC_SEQ, PAC_AH, { pAmp: P_INVERTED, ablV: 5 })),
    junctionalBeat(RF_PAC.h[0]), junctionalBeat(RF_PAC.h[1], { vaBlock: true }), conductedBeat(RF_PAC.sinus, A_SINUS_FULL, AH, { ablV: 5 })
  ), CH_LEGACY),
  markers: [...RF_PAC.pac.map((t) => ({ t, label: label('atriyal ektopi', 'atrial ectopy') })), { t: RF_PAC.h[1] + HV, label: label('V, retrograd A yok', 'V, no retrograde A') }, rfOffMarker(RF_PAC.rfOff)],
  calipers: [
    cal('CS 9-10 → His A (ectopy)', ref('cs-910', 'A', 0), ref('his-d', 'A', 0), 'his-d'),
    cal('A-V (ectopy)', ref('his-d', 'A', 0), ref('his-d', 'V', 0)),
    cal('V-A (junctional)', ref('his-d', 'V', 2), ref('his-d', 'A', 2)),
    cal('H-H (junctional)', ref('his-d', 'H', 2), ref('his-d', 'H', 3))
  ],
  teachingNumbers: { 'CS 9-10 → His A (ectopy)': PAC_SEQ['his-d'], 'A-V (ectopy)': PAC_AH + HV, 'V-A (junctional)': 70, 'H-H (junctional)': RF_PAC.h[1] - RF_PAC.h[0] }
});

/** Recording definitions of the handbook strips with the continued ones of ep-cases-dx2.js (merged into the catalog by ep-cases.js). */
export const DX_DEFS = [...DEFS, ...DX2_DEFS];
