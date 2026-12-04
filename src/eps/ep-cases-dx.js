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
  AH, A_LEFT_LAT, A_TYPICAL, CH_CS_FULL, CH_SVT, HV, atrialPacedBeat, ev, merge, mono, onlyChannels, pacedBeat, paraHisBeat, retroHis, retroVia, sinusBeat, svtBeat, svtRun, withRva
} from './ep-beats.js';
import { ref, cal } from './ep-caliper.js';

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

/** Recording definitions of the handbook strips (merged into the catalog by ep-cases.js). */
export const DX_DEFS = DEFS;
