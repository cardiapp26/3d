/*
 * Handbook strips, continued: ep-cases-dx.js reached its size limit, so later
 * strips live here under the same contract (designed synthetic timings,
 * calipers measured from the events, teachingNumbers equal to the measured
 * values, every strip on an existing case and section; text in
 * ep-case-text-dx.js under the same ids; the F48 PAC strip comes from the
 * maneuver model ep-antidromic-pac.js). ep-cases-dx.js appends DX2_DEFS to
 * DX_DEFS, so ep-cases.js registers them with the rest.
 */
import { AH, HV, ev, far, merge, mono, onlyChannels, retroVia, surfaceBeat, svtBeat, pacedBeat, A_INF_PS, CH_CS_FULL } from './ep-beats.js';
import { ref, cal } from './ep-caliper.js';
import { AP_MAP_LABELS, PRE_DELTA, PRE_SEQ, preexcitedPacedBeat } from './ap-ablation-recordings.js';
import { antidromicPac } from './ep-antidromic-pac.js';

const DEFS = [];
const define = (def) => { DEFS.push(def); return def.id; };
const label = (tr, en = tr) => ({ tr, en });
const A_AMP = Object.freeze({ 'his-d': 0.35, 'his-p': 0.6, 'abl-d': 0.3 });
/** Atrial activation at t0 + offset on each channel of the sequence. */
const atrium = (t0, seq) => Object.fromEntries(Object.entries(seq).map(([ch, dt]) => [ch, [ev('A', t0 + dt, A_AMP[ch] ?? 0.8)]]));
/** Far-field CS ventricular signals at v + offset. */
const csFarV = (v, offsets) => Object.fromEntries(Object.entries(offsets).map(([ch, dt]) => [ch, [far('V', v + dt, 0.4, 8)]]));
const CS_V_NODAL = Object.freeze({ 'cs-910': 15, 'cs-78': 17, 'cs-56': 19, 'cs-34': 21, 'cs-12': 23 });

// ---------------------------------------------------------------------------
// Two left-sided pathways (Handbook 8.5A and 8.5C, Tracings 8.5c-iv and 8.5c-v; phase F39). HRA pacing as in the
// AP panel's site ranking (ap-ablation-recordings.js). RF at the first site (local V 10 ms before the delta) blocks
// the first pathway: the initial positive delta deflection in II is lost, the local AV lengthens and the DCS
// stimulus-V goes from 203 to 222 ms (the handbook's values), yet preexcitation persists with early LV signals.
// At a more proximal annular site the local V precedes the delta by 20 ms (handbook) and RF abolishes the delta
// abruptly after the third beat; conduction then runs over the node. Other times are teaching values.
// ---------------------------------------------------------------------------
const CH_TWO_AP = ['ecg-ii', 'ecg-v1', 'hra', 'his-d', 'cs-910', 'cs-56', 'cs-12', 'abl-p', 'abl-d', 'abl-uni'];
const TWO_AP_STIM = Object.freeze([100, 600, 1100, 1600, 2100, 2600]);
/** Pathway 2 alone: delta a little later and without its initial positive deflection in II, DCS V 19 ms later. */
const AP2_ONLY = Object.freeze({ delta: PRE_DELTA + 5, deltaAmp: -0.08, dcsV: 222 });
const AP1_SITE = Object.freeze({ before: { mapV: PRE_DELTA - 10 }, after: { ...AP2_ONLY, mapV: 190 } });
const AP2_MAP_A = 140;   // the proximal site is reached earlier by the atrial wave (teaching value)
const AP2_SITE = Object.freeze({
  before: { ...AP2_ONLY, mapA: AP2_MAP_A, mapV: AP2_ONLY.delta - 20 },
  // Over the node: nodal V (His A + AH + HV) plus 20 ms to the left annulus (teaching value).
  after: { delta: null, mapA: AP2_MAP_A, mapV: PRE_SEQ['his-d'] + 140 + 45 + 20 }
});
const twoApEvents = (site, firstAfter) => onlyChannels(merge(...TWO_AP_STIM.map((s, k) => preexcitedPacedBeat(s, k < firstAfter ? site.before : site.after))), CH_TWO_AP);
export const TWO_AP_STRIPS = Object.freeze({ first: { id: 'ap-two-path-rf1', blockFrom: 2 }, second: { id: 'ap-two-path-rf2', blockFrom: 3 } });

define({
  id: TWO_AP_STRIPS.first.id, caseId: 'ap-left-manifest', section: 'treatment', windowMs: 3000, channels: CH_TWO_AP, channelLabels: AP_MAP_LABELS, rf: true,
  events: twoApEvents(AP1_SITE, TWO_AP_STRIPS.first.blockFrom),
  markers: [{ t: 860, label: label('RF başladı', 'RF on') }, { t: 1100, label: label('1. yol bloğu, delta sürüyor', 'Pathway 1 blocked, delta persists') }],
  calipers: [
    cal('S–V DCS (before)', ref('hra', 'S', 0), ref('cs-12', 'V', 0)),
    cal('S–V DCS (after)', ref('hra', 'S', 3), ref('cs-12', 'V', 3)),
    cal('Map A → V (before)', ref('abl-d', 'A', 0), ref('abl-d', 'V', 0)),
    cal('Map A → V (after)', ref('abl-d', 'A', 3), ref('abl-d', 'V', 3)),
    cal('S–delta (after)', ref('hra', 'S', 3), ref('ecg-ii', 'delta', 3), 'ecg-ii')
  ],
  teachingNumbers: { 'S–V DCS (before)': 203, 'S–V DCS (after)': 222, 'Map A → V (before)': 10, 'Map A → V (after)': 35, 'S–delta (after)': AP2_ONLY.delta }
});

define({
  id: TWO_AP_STRIPS.second.id, caseId: 'ap-left-manifest', section: 'treatment', windowMs: 3000, channels: CH_TWO_AP, channelLabels: AP_MAP_LABELS, rf: true,
  events: twoApEvents(AP2_SITE, TWO_AP_STRIPS.second.blockFrom),
  markers: [{ t: 50, label: label('RF', 'RF') }, { t: 1560, label: label('2. yol bloğu: delta yok', 'Pathway 2 blocked: no delta') }],
  calipers: [
    cal('delta → Map V', ref('ecg-ii', 'delta', 0), ref('abl-d', 'V', 0)),
    cal('Map A → V (before block)', ref('abl-d', 'A', 0), ref('abl-d', 'V', 0)),
    cal('Map A → V (after block)', ref('abl-d', 'A', 3), ref('abl-d', 'V', 3)),
    cal('S–V DCS (after block)', ref('hra', 'S', 3), ref('cs-12', 'V', 3)),
    cal('AH (after block)', ref('his-d', 'A', 3), ref('his-d', 'H', 3)),
    cal('HV (after block)', ref('his-d', 'H', 3), ref('his-d', 'V', 3))
  ],
  teachingNumbers: { 'delta → Map V': -20, 'Map A → V (before block)': 20, 'Map A → V (after block)': 110, 'S–V DCS (after block)': 255, 'AH (after block)': 140, 'HV (after block)': 45 }
});

// ---------------------------------------------------------------------------
// Wide QRS tachycardia that is a left atrial tachycardia with aberrancy (Handbook 9.1, Figures 9a-9b; phase F47).
// One sinus beat, then a run with LBBB aberrancy whose first beat follows an abnormal P upright in II. 1:1 A:V,
// a His before every QRS with an HV of 50 ms (the handbook's value, equal to the sinus HV): VT is ruled out for
// all practical purposes and pre-excitation would shorten the HV. Earliest A on CS 5-6, every CS bipole (10 mm
// apart) within 7 ms and the RA late: a distant source about equidistant from the CS, the high left atrium; the
// handbook's was ablated in the right upper pulmonary vein. CS spread, RA delay, AH and cycle are teaching values.
// ---------------------------------------------------------------------------
const CH_RSPV = ['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'rv'];
const RSPV_HV = 50;
const A_SINUS_RSPV = Object.freeze({ hra: 0, 'his-p': 33, 'his-d': 35, 'cs-78': 52, 'cs-56': 60, 'cs-34': 68, 'cs-12': 75 });
const A_RSPV = Object.freeze({ 'cs-56': 0, 'cs-34': 3, 'cs-78': 5, 'cs-12': 7, 'his-p': 28, 'his-d': 30, hra: 40 });
// Rate-related AH increase during the run (teaching value).
const RSPV_AH = AH + 20;
export const RSPV_AT = Object.freeze({ id: 'wct-rspv-at', sinus: 100, at: Object.freeze([560, 940, 1320, 1700]) });
/**
 * Ventricular activation after the QRS onset (as the bundle branch block strips of ep-cases-dx.js, F23): His-region
 * and RV apex local V, far-field CS V proximal to distal, QRS width. In LBBB the RV apex still activates early over
 * the right bundle and the left ventricle (CS) late. Teaching values.
 */
const VENT_RSPV = Object.freeze({
  narrow: { his: 10, rv: 17, cs: { 'cs-78': 39, 'cs-56': 41, 'cs-34': 43, 'cs-12': 45 }, sigma: 8 },
  lbbb: { his: 10, rv: 15, cs: { 'cs-78': 75, 'cs-56': 80, 'cs-34': 85, 'cs-12': 90 }, sigma: 16 }
});
// The renderer starts a QRS 22 ms per 8 ms of sigma before its peak (ep-cases-dx.js QRS_ONSET_PER_SIGMA).
const QRS_ONSET_PER_SIGMA = 22 / 8;
/** Atrial beat conducted over the node and His, the QRS onset (zero-amplitude 'onset' on II) HV after the H. */
const nodalBeat = (t0, seq, { ah = AH, hv = HV, pattern = 'narrow', pAmp = 0.22 } = {}) => {
  const p = VENT_RSPV[pattern], h = t0 + seq['his-d'] + ah, q = h + hv, peak = q + p.sigma * QRS_ONSET_PER_SIGMA;
  return merge(atrium(t0, seq), csFarV(q, p.cs), {
    'ecg-ii': [mono('P', t0 + 10, pAmp, 10), mono('onset', q, 0, 1), ev('V', peak, 0.9, p.sigma)],
    'ecg-v1': [ev('V', peak, -0.5, p.sigma)],
    'his-p': [ev('H', h, 0.3, 4), ev('V', q + p.his, 0.7, 6)],
    'his-d': [ev('H', h, 0.7, 4), ev('V', q + p.his, 0.9)],
    rv: [ev('V', q + p.rv, 0.9)]
  });
};
define({
  id: RSPV_AT.id, caseId: 'focal-at', section: 'diagnosis', windowMs: 2100, channels: CH_RSPV,
  events: onlyChannels(merge(
    nodalBeat(RSPV_AT.sinus, A_SINUS_RSPV, { hv: RSPV_HV }),
    ...RSPV_AT.at.map((t) => nodalBeat(t, A_RSPV, { ah: RSPV_AH, hv: RSPV_HV, pattern: 'lbbb', pAmp: 0.17 }))
  ), CH_RSPV),
  markers: [{ t: RSPV_AT.sinus, label: label('sinüs', 'sinus') }, { t: RSPV_AT.at[0], label: label("P' (ilk)", "P' (first)") }],
  calipers: [
    cal('HV (sinus)', ref('his-d', 'H', 0), ref('ecg-ii', 'onset', 0), 'his-d'),
    cal('HV (tachycardia)', ref('his-d', 'H', 2), ref('ecg-ii', 'onset', 2), 'his-d'),
    cal('A-A', ref('cs-56', 'A', 2), ref('cs-56', 'A', 3), 'cs-56'),
    cal('HRA → CS 1-2 (sinus)', ref('hra', 'A', 0), ref('cs-12', 'A', 0), 'cs-12'),
    cal('CS 5-6 → CS 1-2 (tachycardia)', ref('cs-56', 'A', 2), ref('cs-12', 'A', 2), 'cs-12'),
    cal('CS 5-6 → HRA (tachycardia)', ref('cs-56', 'A', 2), ref('hra', 'A', 2), 'hra')
  ],
  teachingNumbers: { 'HV (sinus)': RSPV_HV, 'HV (tachycardia)': RSPV_HV, 'A-A': 380, 'HRA → CS 1-2 (sinus)': 75, 'CS 5-6 → CS 1-2 (tachycardia)': 7, 'CS 5-6 → HRA (tachycardia)': 40 }
});

// ---------------------------------------------------------------------------
// AVNRT with bystander pre-excitation over the case's left lateral pathway (Handbook 6.8B, Figure 9c; phase F47).
// Fast-slow form (avnrt-atyp-svt: TCL 380), retrograde over the slow pathway with the proximal CS earliest
// (concentric). The A precedes the next H by the short fast pathway AH, so it reaches the lateral mitral annulus
// in time to conduct down the pathway: the QRS is pre-excited with the H-delta of the sinus strip (ap-lm-sinus,
// 25 ms), the handbook's clue. In typical slow-fast AVNRT the A falls with the V and the pathway finds the
// ventricle refractory (teaching inference). From the fourth beat the pathway blocks (intermittent pathway
// conduction, teaching design): the QRS narrows while A-A, H-H and HA stay the same. A pathway in the circuit
// (antidromic, pathway-to-pathway) could not block without ending the tachycardia. AH 95 and the local pathway
// A-V of 70 ms (as in ap-lm-sinus) are teaching values.
// ---------------------------------------------------------------------------
const CH_BYST = ['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'rv', 'abl-d'];
const A_FAST_SLOW = Object.freeze({ 'cs-910': 0, 'his-p': 13, 'his-d': 15, 'cs-78': 20, 'cs-56': 25, hra: 35, 'cs-34': 35, 'cs-12': 45, 'abl-d': 50 });
export const BYSTANDER = Object.freeze({ id: 'ap-lm-byst-avnrt', tcl: 380, ah: 95, apAv: 70, vDelta: 15, beats: 5, blockFrom: 3, first: 150 });
const CS_V_LEFT = Object.freeze({ 'cs-12': -5, 'cs-34': 0, 'cs-56': 5, 'cs-78': 10, 'cs-910': 15 });
/** One fast-slow AVNRT cycle from its retrograde A at a; over the pathway (pre-excited) or the node only (narrow). */
const bystanderBeat = (a, viaPathway) => {
  const h = a + A_FAST_SLOW['his-d'] + BYSTANDER.ah;
  const ablV = a + A_FAST_SLOW['abl-d'] + BYSTANDER.apAv;
  const delta = ablV + BYSTANDER.vDelta;
  // Fusion: the nodal V lands HV after the H; the QRS starts at the delta when the pathway conducts.
  const v = h + HV;
  return merge(retroVia(atrium(a, A_FAST_SLOW), 'avn-slow'),
    surfaceBeat(v, viaPathway ? { delta, wide: true } : {}),
    csFarV(viaPathway ? delta : v, viaPathway ? CS_V_LEFT : CS_V_NODAL), {
      'his-p': [ev('H', h, 0.3, 4), ev('V', v, 0.7, 6)],
      'his-d': [ev('H', h, 0.7, 4), ev('V', v, 0.9)],
      rv: [ev('V', v - 5, 0.9)],
      'abl-d': [ev('V', viaPathway ? ablV : v + 30, 0.8)]
    });
};
const BYST_A = Array.from({ length: BYSTANDER.beats }, (_, k) => BYSTANDER.first + k * BYSTANDER.tcl);
const BYST_NEXT_A = BYSTANDER.first + BYSTANDER.beats * BYSTANDER.tcl;
define({
  id: BYSTANDER.id, caseId: 'ap-left-manifest', section: 'diagnosis', windowMs: BYST_NEXT_A + 100, channels: CH_BYST,
  events: onlyChannels(merge(...BYST_A.map((a, k) => bystanderBeat(a, k < BYSTANDER.blockFrom)), retroVia(atrium(BYST_NEXT_A, A_FAST_SLOW), 'avn-slow')), CH_BYST),
  markers: [{ t: BYST_A[BYSTANDER.blockFrom] + A_FAST_SLOW['abl-d'], label: label('yolda blok: QRS daralır, A-A aynı', 'pathway block: QRS narrows, A-A unchanged') }],
  calipers: [
    cal('A-A (wide)', ref('cs-910', 'A', 1), ref('cs-910', 'A', 2), 'cs-910'),
    cal('A-A (narrow)', ref('cs-910', 'A', 3), ref('cs-910', 'A', 4), 'cs-910'),
    cal('H-delta', ref('his-d', 'H', 1), ref('ecg-ii', 'delta', 1), 'his-d'),
    cal('HV (narrow)', ref('his-d', 'H', 3), ref('his-d', 'V', 3)),
    cal('HA (wide)', ref('his-d', 'H', 1), ref('his-d', 'A', 2)),
    cal('HA (narrow)', ref('his-d', 'H', 3), ref('his-d', 'A', 4)),
    cal('CS 9-10 → CS 1-2', ref('cs-910', 'A', 1), ref('cs-12', 'A', 1), 'cs-12'),
    cal('ABL A → V (wide)', ref('abl-d', 'A', 1), ref('abl-d', 'V', 1))
  ],
  teachingNumbers: { 'A-A (wide)': 380, 'A-A (narrow)': 380, 'H-delta': 25, 'HV (narrow)': HV, 'HA (wide)': 285, 'HA (narrow)': 285, 'CS 9-10 → CS 1-2': 45, 'ABL A → V (wide)': BYSTANDER.apAv }
});

// ---------------------------------------------------------------------------
// Pathway-to-pathway tachycardia (Handbook 6.8E, Figure 9c; phase F47): down a right free wall pathway (fully
// pre-excited QRS, earliest V on an ablation catheter at the lateral tricuspid annulus) and up the case's left
// lateral pathway (eccentric A, CS 1-2 first). The node takes no active part: the His is reached retrogradely
// after the QRS onset and its wave goes no further (passive). The two pathways are far apart, so each part of
// the circuit has recovered when the wave returns. Keys: atrium and ventricle both obligatory, eccentric A.
// The strip opens on an atrial activation; every interval is a teaching value (the handbook gives none).
// ---------------------------------------------------------------------------
const CH_P2P = CH_BYST;
export const P2P = Object.freeze({ id: 'ap-p2p', tcl: 330, apAv: 70, deltas: Object.freeze([330, 660, 990, 1320]) });
/** Retrograde atrial activation over the left lateral pathway after the delta d (teaching offsets). */
const A_LEFT_RETRO = Object.freeze({ 'cs-12': 140, 'cs-34': 148, 'cs-56': 158, 'cs-78': 168, 'cs-910': 178, 'his-p': 188, 'his-d': 190, hra: 215, 'abl-d': 250 });
const p2pAtria = (d) => retroVia(atrium(d, A_LEFT_RETRO), 'ap-left');
/** Fully pre-excited V from the right free wall pathway: delta at d, ABL (lateral tricuspid annulus) earliest. */
const p2pVentricle = (d) => merge(surfaceBeat(d + 30, { delta: d, wide: true }),
  csFarV(d, { 'cs-910': 60, 'cs-78': 66, 'cs-56': 72, 'cs-34': 78, 'cs-12': 84 }), {
    'abl-d': [ev('V', d - 10, 0.8)],
    rv: [ev('V', d + 25, 0.9)],
    'his-p': [far('V', d + 33, 0.5, 12), ev('H', d + 48, 0.15, 4, { retro: true })],
    'his-d': [far('V', d + 35, 0.6, 12), ev('H', d + 50, 0.3, 4, { retro: true })]
  });
define({
  id: P2P.id, caseId: 'ap-left-manifest', section: 'diagnosis', windowMs: P2P.deltas.at(-1) + A_LEFT_RETRO['abl-d'] + 80, channels: CH_P2P,
  channelLabels: { 'abl-d': 'ABL TA lat' },
  // The impulse view draws the way down on the right free wall and the way back on the case's left lateral pathway.
  antegradeApZone: 'right-free-wall',
  events: onlyChannels(merge(p2pAtria(P2P.deltas[0] - P2P.tcl), ...P2P.deltas.map((d) => merge(p2pVentricle(d), p2pAtria(d)))), CH_P2P),
  calipers: [
    cal('TCL', ref('rv', 'V', 1), ref('rv', 'V', 2), 'rv'),
    cal('delta → CS 1-2 A', ref('ecg-ii', 'delta', 0), ref('cs-12', 'A', 1), 'cs-12'),
    cal('CS 1-2 → CS 9-10', ref('cs-12', 'A', 1), ref('cs-910', 'A', 1), 'cs-910'),
    cal('CS 1-2 → His A', ref('cs-12', 'A', 1), ref('his-d', 'A', 1), 'his-d'),
    cal('delta → H', ref('ecg-ii', 'delta', 0), ref('his-d', 'H', 0), 'his-d'),
    cal('ABL A → V', ref('abl-d', 'A', 0), ref('abl-d', 'V', 0))
  ],
  teachingNumbers: { TCL: P2P.tcl, 'delta → CS 1-2 A': 140, 'CS 1-2 → CS 9-10': 38, 'CS 1-2 → His A': 50, 'delta → H': 50, 'ABL A → V': P2P.apAv }
});

// ---------------------------------------------------------------------------
// Proof of antidromic AVRT by a PAC (Handbook 6.8D, Tracings 6.8d-i and 6.8d-ii; phase F48). The case's
// antidromic tachycardia over its left lateral pathway (TCL 320, as ap-lm-antidromic), built by the maneuver
// model (ep-antidromic-pac.js): a PAC from the ABL at the lateral mitral annulus 35 ms after the expected His A
// leaves the septal A unchanged and advances the next V by 35 ms; RB and distal His before the proximal His.
// The PAC time is a teaching value; the simulator (Maneuvers tab) varies site, timing and pathway.
// ---------------------------------------------------------------------------
export const ANTI_PAC = Object.freeze({ id: 'ap-lm-anti-pac', timing: 35 });
const antiPac = antidromicPac({ variant: 'av', site: 'insertion', timing: ANTI_PAC.timing });
define({
  id: ANTI_PAC.id, caseId: 'ap-left-manifest', section: 'diagnosis', windowMs: antiPac.windowMs, channels: antiPac.channels,
  channelLabels: antiPac.channelLabels, circuit: antiPac.circuit,
  events: antiPac.events, markers: antiPac.markers, calipers: antiPac.calipers,
  teachingNumbers: { TCL: 320, 'A-A (His)': 320, 'V-V': 285, 'RB → H d': 12, 'H d → H p': 4 }
});

/** Recording definitions of the continued handbook strips (appended to DX_DEFS by ep-cases-dx.js). */
// ---------------------------------------------------------------------------
// AF on the standard catheters (Handbook 3.6, Tracing 3.6, p. 68; phase F55): the HRA looks chaotic, the distal CS is
// quite regular (cycle about 150 ms, the handbook's value) with a varying amplitude, the CS bipoles between them lose
// organization from distal to proximal. The His channel shows very small atrial deflections and a small His before
// every QRS (HV 45 ms); the surface shows no organized atrial activity and irregularly irregular QRS complexes. The live
// case 'af-incidental' (ep-live-af.js) runs the same picture. Every interval except the distal CS cycle is a teaching value.
// ---------------------------------------------------------------------------
const CH_AF_CATH = ['ecg-ii', 'ecg-v1', 'hra', 'his-d', 'cs-910', 'cs-56', 'cs-34', 'cs-12', 'rv'];
export const AF_CATHETERS = Object.freeze({ id: 'af-catheters', windowMs: 2400, v: Object.freeze([230, 640, 1150, 1480, 1960, 2330]) });
// Local A trains: first A, the cycle sequence and the amplitude sequence of each bipole (repeated over the window).
const AF_LOCAL = Object.freeze({
  'cs-12': { start: 35, cl: [150, 148, 152, 147, 153, 150, 149, 151, 148, 152, 150, 149, 151, 150, 148], amp: [0.8, 0.45, 0.7, 0.35, 0.85, 0.5, 0.65, 0.4] },
  'cs-34': { start: 50, cl: [146, 160, 141, 158, 150, 165, 138, 155, 162, 144, 151, 157, 140, 160, 149], amp: [0.6, 0.4, 0.55, 0.35, 0.65, 0.45] },
  'cs-56': { start: 70, cl: [135, 172, 150, 128, 180, 145, 165, 132, 175, 155, 140, 168, 150, 160], amp: [0.5, 0.3, 0.45, 0.35, 0.55] },
  'cs-910': { start: 20, cl: [120, 190, 145, 205, 130, 170, 115, 195, 160, 135, 185, 150, 140], amp: [0.45, 0.25, 0.4, 0.3, 0.5] },
  hra: { start: 60, cl: [105, 215, 130, 190, 112, 225, 140, 170, 118, 205, 125, 180, 150, 110, 200], amp: [0.35, 0.15, 0.45, 0.2, 0.3, 0.12, 0.4] },
  'his-d': { start: 45, cl: [140, 175, 120, 190, 155, 130, 185, 145, 165, 125, 180, 150, 160, 135, 170], amp: [0.12, 0.08, 0.15, 0.1] }
});
const afLocal = ([ch, { start, cl, amp }], until) => {
  const list = [];
  for (let t = start, i = 0; t < until; t += cl[i % cl.length], i++) list.push(ev('A', t, amp[i % amp.length], 3));
  return { [ch]: list };
};
// Fibrillatory baseline of lead II: small irregular f waves, no organized P wave.
const AF_F = [0.05, -0.04, 0.06, -0.03, 0.04, -0.05];
const afSurfaceF = (until) => { const list = []; for (let t = 25, i = 0; t < until; t += 110 + ((i * 37) % 70), i++) list.push(mono('f', t, AF_F[i % AF_F.length], 12)); return { 'ecg-ii': list }; };
const afConducted = (v) => merge(surfaceBeat(v), { 'his-d': [ev('H', v - HV, 0.3, 4), far('V', v, 0.6, 8)], rv: [ev('V', v + 5, 0.9)] }, csFarV(v, CS_V_NODAL));

define({
  id: AF_CATHETERS.id, caseId: 'af-pvi', section: 'diagnosis', windowMs: AF_CATHETERS.windowMs, channels: CH_AF_CATH,
  events: onlyChannels(merge(...Object.entries(AF_LOCAL).map((e) => afLocal(e, AF_CATHETERS.windowMs - 20)), afSurfaceF(AF_CATHETERS.windowMs - 20), ...AF_CATHETERS.v.map(afConducted)), CH_AF_CATH),
  // No markers: the diagnosis view asks which channel is regular and which chaotic.
  calipers: [
    cal('CS 1-2 A-A (1)', ref('cs-12', 'A', 3), ref('cs-12', 'A', 4)),
    cal('CS 1-2 A-A (2)', ref('cs-12', 'A', 9), ref('cs-12', 'A', 10)),
    cal('HRA A-A (1)', ref('hra', 'A', 3), ref('hra', 'A', 4)),
    cal('HRA A-A (2)', ref('hra', 'A', 4), ref('hra', 'A', 5)),
    cal('HV', ref('his-d', 'H', 2), ref('his-d', 'V', 2)),
    cal('RR', ref('ecg-ii', 'V', 2), ref('ecg-ii', 'V', 3), 'ecg-ii')
  ],
  teachingNumbers: { 'CS 1-2 A-A (1)': 147, 'CS 1-2 A-A (2)': 152, 'HRA A-A (1)': 190, 'HRA A-A (2)': 112, HV: 45, RR: 330 }
});

// ---------------------------------------------------------------------------
// The response to AV node ablation (Handbook 8.2A, Tracing 8.2a-ii, p. 181; phase F57). Sinus rhythm with RBBB at
// baseline; within seconds of current onset (A) a junctional tachycardia (B) that gradually slows, dissociated from the
// sinus P waves, then a period of Wenckebach AV block (C: AH lengthens, then an A without an H), then complete AV block
// without an escape rhythm (D: P waves only), and ventricular pacing is switched on (E). On the AVNRT case's treatment
// tab beside the inadvertent block of slow pathway ablation; the live case 'af-avj' (ep-live-rf.js) runs the same
// sequence in permanent AF. Time is compressed (in a patient complete block may need 10-20 s or more of RF); every
// interval is a teaching value.
// ---------------------------------------------------------------------------
const CH_AVJ = ['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'rv'];
export const AVJ_ABL = Object.freeze({
  id: 'avj-ablation', windowMs: 9000, sinusCl: 800, firstP: 200, rfOn: 1400, rbbbRv: 35,
  // AH of each sinus P (null: blocked, no H): two baseline beats, two hidden by the junctional rhythm, a Wenckebach
  // cycle (110, 170, dropped, 110 again), then complete block.
  ah: Object.freeze([AH, AH, null, null, 110, 170, null, 110, null, null, null]),
  junctionalH: Object.freeze([1650, 2110, 2590]),
  pacing: Object.freeze([7600, 8400])
});
const AVJ_P = AVJ_ABL.ah.map((_, k) => AVJ_ABL.firstP + k * AVJ_ABL.sinusCl);
/** QRS with RBBB after an H (conducted or junctional): broad, positive in V1, the RV apex reached late. */
const rbbbQrs = (h) => ({ 'ecg-ii': [ev('V', h + HV, 0.9, 16)], 'ecg-v1': [ev('V', h + HV, 0.7, 16)], 'his-p': [ev('H', h, 0.3, 4), ev('V', h + HV, 0.7, 6)], 'his-d': [ev('H', h, 0.7, 4), ev('V', h + HV, 0.9)], rv: [ev('V', h + HV + AVJ_ABL.rbbbRv, 0.9)] });
const avjP = (t0) => ({ 'ecg-ii': [mono('P', t0, 0.22, 10)], hra: [ev('A', t0, 0.9)], 'his-p': [ev('A', t0 + 32, 0.6)], 'his-d': [ev('A', t0 + 35, 0.35)] });
/** RV paced beat: stimulus, local V 10 ms later, a broad QRS negative in V1. */
const rvPaced = (s) => ({ rv: [ev('S', s, 0.5, 2), ev('V', s + 10, 0.9)], 'ecg-ii': [ev('V', s + 40, 0.9, 18)], 'ecg-v1': [ev('V', s + 40, -0.8, 18)], 'his-p': [far('V', s + 35, 0.5, 10)], 'his-d': [far('V', s + 35, 0.6, 10)] });
define({
  id: AVJ_ABL.id, caseId: 'avnrt-typical', section: 'treatment', windowMs: AVJ_ABL.windowMs, channels: CH_AVJ,
  events: onlyChannels(merge(
    ...AVJ_P.map(avjP), ...AVJ_P.flatMap((t, k) => (AVJ_ABL.ah[k] == null ? [] : [rbbbQrs(t + 35 + AVJ_ABL.ah[k])])),
    ...AVJ_ABL.junctionalH.map(rbbbQrs), ...AVJ_ABL.pacing.map(rvPaced)
  ), CH_AVJ),
  markers: [
    { t: AVJ_ABL.rfOn, label: label('A: RF başladı', 'A: current on') },
    { t: AVJ_ABL.junctionalH[0], label: label('B: kavşak taşikardisi', 'B: junctional tachycardia') },
    { t: AVJ_P[4], label: label('C: Wenckebach', 'C: Wenckebach') },
    { t: AVJ_P[8], label: label('D: tam AV blok, kaçış yok', 'D: complete AV block, no escape') },
    { t: AVJ_ABL.pacing[0], label: label('E: V pacing açıldı', 'E: ventricular pacing on') }
  ],
  calipers: [
    cal('PR (baseline)', ref('ecg-ii', 'P', 0), ref('ecg-ii', 'V', 0), 'ecg-ii'),
    cal('H-H (junctional 1)', ref('his-d', 'H', 2), ref('his-d', 'H', 3)),
    cal('H-H (junctional 2)', ref('his-d', 'H', 3), ref('his-d', 'H', 4)),
    cal('AH (Wenckebach 1)', ref('his-d', 'A', 4), ref('his-d', 'H', 5)),
    cal('AH (Wenckebach 2)', ref('his-d', 'A', 5), ref('his-d', 'H', 6)),
    cal('R-R (block to pacing)', ref('ecg-ii', 'V', 7), ref('ecg-ii', 'V', 8), 'ecg-ii')
  ],
  teachingNumbers: { 'PR (baseline)': 35 + AH + HV, 'H-H (junctional 1)': 460, 'H-H (junctional 2)': 480, 'AH (Wenckebach 1)': 110, 'AH (Wenckebach 2)': 170, 'R-R (block to pacing)': 1650 }
});

// ---------------------------------------------------------------------------
// Corrected PPI on the inferior paraseptal pathway (González-Torrecilla 2006, R37): RV apex entrainment of the
// case's orthodromic tachycardia (TCL 380, septal VA 75, AH 260). Pacing at 360 ms reaches the atrium 75 ms later
// than the tachycardia VA; the first return beat crosses the node with 80 ms of extra AV nodal delay. Raw
// PPI-TCL is 150 ms (on the AVNRT side of the 115 ms cutoff), the corrected value 150 - 80 = 70 ms (< 110: ORT).
// Moved here from the SVT tab's worked list (it was eps-cppi there) so the maneuver lives in the Maneuvers tab.
// ---------------------------------------------------------------------------
const CPPI = Object.freeze({ tcl: 380, beats: Object.freeze([100, 480, 860]), stims: Object.freeze([1220, 1580, 1940, 2300]), entrainSa: 75, ahDelay: 80 });
{
  const ahTachy = CPPI.tcl - A_INF_PS['his-d'] - HV;
  const pacedA = Object.fromEntries(Object.entries(A_INF_PS).map(([ch, dt]) => [ch, dt + CPPI.entrainSa]));
  const lastS = CPPI.stims[CPPI.stims.length - 1];
  const returnV = lastS + pacedA['his-d'] + ahTachy + CPPI.ahDelay + HV;
  const after = [0, 1, 2].map((k) => returnV + k * CPPI.tcl);
  define({
    id: 'ap-ips-cppi', caseId: 'ap-inf-paraseptal', section: 'maneuver', maneuver: 'v-overdrive', result: 'valid',
    windowMs: after[2] + 260, channels: CH_CS_FULL,
    events: merge(...CPPI.beats.map((v) => svtBeat(v, A_INF_PS, { ablV: -3 })),
      ...CPPI.stims.map((s) => pacedBeat(s, pacedA)),
      ...after.map((v) => svtBeat(v, A_INF_PS, { ablV: -3 }))),
    markers: [
      { t: CPPI.stims[0], label: label('RV apeks entrainment, 360 ms', 'RV apex entrainment, 360 ms') },
      { t: lastS, label: label('Son RV S', 'Last RV S') }
    ],
    calipers: [
      cal('TCL', ref('rv', 'V', 0), ref('rv', 'V', 1), 'rv'),
      cal('PPI', ref('rv', 'S', 3), ref('rv', 'V', 7), 'rv'),
      cal('AH tachy', ref('his-d', 'A', 0), ref('his-d', 'H', 1)),
      cal('AH return', ref('his-d', 'A', 6), ref('his-d', 'H', 3))
    ],
    teachingNumbers: { TCL: CPPI.tcl, PPI: 530, 'AH tachy': 260, 'AH return': 340 }
  });
}

export const DX2_DEFS = DEFS;
