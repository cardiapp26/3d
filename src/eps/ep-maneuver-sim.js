import {
  AH, HV, A_TYPICAL, A_ATYPICAL, A_LEFT_LAT, A_INF_PS, A_PJRT, A_NODAL_PACED, CH_SVT, CH_CS_FULL,
  ev, merge, svtBeat, sinusBeat, pacedBeat, paraHisBeat, retroHis, PARAHIS_NODAL_SHIFT, PARAHIS_S_RVA, PARAHIS_PACE_SITE, withRva
} from './ep-beats.js';
import { ref, cal, measure } from './ep-cases.js';
import { ANTIDROMIC_MODELS, ANTIDROMIC_VARIANTS, PAC_SITES, PAC_RANGE, PAC_DEFAULT_TIMING, antidromicPac, antidromicBaseline } from './ep-antidromic-pac.js';

export { ANTIDROMIC_MODELS, ANTIDROMIC_VARIANTS, PAC_SITES, PAC_RANGE, PAC_MIN_READ, readPacResponse } from './ep-antidromic-pac.js';

/*
 * Interactive maneuver model (research/ELEKTROFIZYOLOJIK_ANATOMI_GELISTIRME_RAPORU.md,
 * section 15: "etkileşimli manevra akışı"). The learner picks the maneuver,
 * the pacing site and the timing or cycle length; simulate() returns a
 * recording in the catalog's shape plus capture / refractoriness /
 * entrainment feedback and a result state. It is a pure function: the same
 * choices always give the same recording (reproducible state). An invalid
 * precondition never yields a diagnostic result. All numbers are designed
 * teaching values, not measured intervals or thresholds.
 */

const A_PARAHIS_SVT = { 'his-p': 73, 'his-d': 75, 'cs-910': 93, hra: 90, 'cs-56': 107, 'cs-12': 125 };
const A_CRISTAL = { hra: 190, 'his-d': 215, 'his-p': 213, 'cs-910': 225, 'cs-56': 240, 'cs-12': 260 };
const NODAL_RETRO = { 'his-d': 140, 'his-p': 138, 'cs-910': 150, 'cs-56': 170, 'cs-12': 185, hra: 160 };
// Low right atrial AT near the CS ostium (Handbook 6.7A): proximal CS earliest, long RP (A 255 ms after
// the V at TCL 420, so A-V 165 ms: His A 20, AH 100, HV 45). Teaching values, sequence as ep-cases-dx.js at-csos.
const A_CSOS_AT = { 'cs-910': 255, 'his-p': 273, 'his-d': 275, 'cs-56': 280, 'cs-12': 300, hra: 305 };

/**
 * Tachycardia models per case. pull: how far a His-refractory PVC advances
 * the next A (0 = no pathway in the circuit; negative = delay over a
 * decremental pathway). ppiTcl: PPI - TCL after RV overdrive from each site.
 * sa: stimulus to His-d A during pacing. response: after overdrive.
 * paraHis: 'extranodal' for septal pathways, 'nodal' otherwise. mechanism: only for a hidden task
 * case with no catalog entry (ep-task.js), so its recordings name their mechanism (ladder, impulse).
 */
export const SIM_CASES = Object.freeze({
  'avnrt-typical': { tcl: 360, a: A_TYPICAL, pull: 0, ppiTcl: { 'rv-apex': 150, 'rv-base': 185 }, sa: 150, response: 'VAV', paraHis: 'nodal', channels: CH_SVT },
  'avnrt-atypical': { tcl: 380, a: A_ATYPICAL, pull: 0, ppiTcl: { 'rv-apex': 140, 'rv-base': 175 }, sa: 310, response: 'VAV', paraHis: 'nodal', channels: CH_SVT },
  'ap-left-lateral': { tcl: 360, a: A_LEFT_LAT, pull: 25, ppiTcl: { 'rv-apex': 110, 'rv-base': 105 }, sa: 190, response: 'VAV', paraHis: 'nodal', channels: CH_CS_FULL, ablV: -5 },
  'ap-inf-paraseptal': { tcl: 380, a: A_INF_PS, pull: 20, ppiTcl: { 'rv-apex': 90, 'rv-base': 70 }, sa: 130, response: 'VAV', paraHis: 'extranodal', channels: CH_CS_FULL, ablV: -3 },
  'ap-parahisian': { tcl: 330, a: A_PARAHIS_SVT, pull: 15, ppiTcl: { 'rv-apex': 80, 'rv-base': 60 }, sa: 130, response: 'VAV', paraHis: 'extranodal', channels: CH_SVT },
  // A slowly conducting (decremental) retrograde pathway can be masked by nodal conduction in para-Hisian pacing (report section 7).
  pjrt: { tcl: 420, a: A_PJRT, pull: -15, ppiTcl: { 'rv-apex': 100, 'rv-base': 85 }, sa: 260, response: 'VAV', paraHis: 'nodal', channels: CH_SVT },
  'focal-at': { tcl: 400, a: A_CRISTAL, pull: 0, ppiTcl: { 'rv-apex': 0, 'rv-base': 0 }, sa: 175, response: 'AAV', paraHis: 'nodal', channels: CH_SVT },
  // The CS ostium AT: the long RP mimic of atypical AVNRT and PJRT (Handbook 6.7A); A-A-V separates it.
  'focal-at-csos': { tcl: 420, a: A_CSOS_AT, pull: 0, ppiTcl: { 'rv-apex': 0, 'rv-base': 0 }, sa: 175, response: 'AAV', paraHis: 'nodal', channels: CH_SVT, mechanism: 'focal-at' }
});

/*
 * Differential ventricular pacing in sinus rhythm (Handbook 5.6A-C, Tracing 5.6), not entrainment.
 * seq: retrograde atrial sequence (re-zeroed to its earliest A, the same from every site);
 * sa: stimulus to earliest A from each site. Without a pathway an RV base stimulus has to reach
 * the apex before it enters the His-Purkinje system, so its S-A is longer (base - apex 35 ms is
 * a teaching value; the handbook gives no number). A right-sided or inferior paraseptal pathway
 * is reached more directly from the base: same or shorter S-A (140 vs 100 ms, Tracing 5.6). LV
 * pacing accentuates a left-sided pathway. The CS-ostium-earliest pair (atypical AVNRT with a
 * posterior nodal exit, inferior paraseptal pathway) differs only in this S-A comparison. Values
 * other than Tracing 5.6 are teaching values.
 */
const withoutAbl = (a) => Object.fromEntries(Object.entries(a).filter(([ch]) => ch !== 'abl-d'));
export const DIFF_PACE_SITES = Object.freeze(['rv-apex', 'rv-base', 'lv']);
export const DIFF_PACE_CASES = Object.freeze({
  'avnrt-typical': { seq: A_NODAL_PACED, sa: { 'rv-apex': 140, 'rv-base': 175, lv: 180 } },
  'avnrt-atypical': { seq: A_ATYPICAL, sa: { 'rv-apex': 200, 'rv-base': 235, lv: 240 } },
  'ap-left-lateral': { seq: withoutAbl(A_LEFT_LAT), sa: { 'rv-apex': 150, 'rv-base': 145, lv: 95 } },
  'ap-inf-paraseptal': { seq: withoutAbl(A_INF_PS), sa: { 'rv-apex': 140, 'rv-base': 100, lv: 150 } },
  'ap-parahisian': { seq: A_PARAHIS_SVT, sa: { 'rv-apex': 110, 'rv-base': 90, lv: 130 } },
  pjrt: { seq: A_PJRT, sa: { 'rv-apex': 230, 'rv-base': 200, lv: 245 } },
  'focal-at': { seq: A_NODAL_PACED, sa: { 'rv-apex': 140, 'rv-base': 175, lv: 180 } },
  'focal-at-csos': { seq: A_NODAL_PACED, sa: { 'rv-apex': 140, 'rv-base': 175, lv: 180 } }
});
/** LV S-A at least this much shorter than RV apex reads as an accentuated left pathway (teaching value). */
export const LV_ACCENT_MS = 30;
const DIFF_PACE_CL = 600;   // drive cycle of Tracing 5.6
const DIFF_SITE_NAMES = Object.freeze({ 'rv-apex': ['RV apeks', 'RV apex'], 'rv-base': ['RV bazal', 'RV base'], lv: ['LV', 'LV'] });
const DIFF_SITE_KEYS = Object.freeze({ 'rv-apex': 'apex', 'rv-base': 'base', lv: 'LV' });

export const SIM_MANEUVERS = Object.freeze(['his-pvc', 'v-overdrive', 'para-his', 'diff-v-pace', 'pvc-scan']);
/*
 * Antidromic AVRT (Handbook 6.8D): its own maneuver list. The PAC from near the pathway's atrial insertion
 * (ep-antidromic-pac.js) is the only maneuver offered on the manifest pathway case; a PAC asked of a case
 * that is not antidromic, or another maneuver asked of the antidromic case, gives a not diagnostic state.
 */
export const ANTIDROMIC_SIM_CASES = Object.freeze(['ap-left-manifest']);
export const ANTIDROMIC_MANEUVERS = Object.freeze(['pac-antidromic']);
/** Whether the maneuver panel serves this case. */
export const simSupports = (caseId) => Object.hasOwn(SIM_CASES, caseId) || ANTIDROMIC_SIM_CASES.includes(caseId);
/** Maneuvers offered for a case (empty for a case the simulator does not model). */
export const simManeuvers = (caseId) => (ANTIDROMIC_SIM_CASES.includes(caseId) ? ANTIDROMIC_MANEUVERS : Object.hasOwn(SIM_CASES, caseId) ? SIM_MANEUVERS : []);
/** Tachycardia cycle of a case as the panel heading shows it (the antidromic case: its AV pathway model). */
export const simTcl = (caseId) => (ANTIDROMIC_SIM_CASES.includes(caseId) ? ANTIDROMIC_MODELS.av.tcl : (SIM_CASES[caseId] || SIM_CASES['avnrt-typical']).tcl);
/*
 * Ventricular overdrive variant of AVNRT with block in the lower common pathway (Handbook 6.4D,
 * Tracing 6.4d): the paced wavefronts collide with the tachycardia's below the AV node, so the
 * ventricle is paced faster than the TCL while the A on HRA, His and CS keeps the tachycardia cycle
 * (A-A = TCL, not PCL) and the tachycardia runs on after the burst. It excludes AVRT (the ventricle is
 * not in the circuit) but fits AVNRT or AT. Offered for the AVNRT cases; 'standard' elsewhere.
 */
export const SIM_VOD_VARIANTS = Object.freeze(['standard', 'lcp-block']);
export const VOD_VARIANT_CASES = Object.freeze(['avnrt-typical', 'avnrt-atypical']);
const LCP_BURST = 6;   // stimuli of the dissociating burst (teaching value: enough to walk the paced V through the A cycle)
export const SIM_SITES = Object.freeze(['rv-apex', 'rv-base']);
export const SIM_PARAHIS_OUTPUTS = Object.freeze(['standard', 'direct-a', 'pure-his']);
/** His-PVC timing: stimulus relative to the His (H) of the target beat, ms. */
export const HIS_PVC_RANGE = Object.freeze({ min: -80, max: 50, step: 5 });
/**
 * Earliest His-refractory stimulus. An RV apical PVC needs time to reach the
 * His, so up to about 50 ms before the expected H it still cannot conduct
 * retrogradely over the His (handbook ch. 6, footnote p. 135-136). The H must
 * stay where it was: a PVC that moves the H is not His-refractory.
 */
export const HIS_PVC_EARLIEST = -50;
/** A PVC later than this after the H meets refractory ventricle (no capture). */
const PVC_LATEST = HV - 10;
/** Share of the A advance taken back by the longer AH of the next beat (teaching value). */
export const PVC_AH_COMPENSATION = 0.7;

/*
 * PVC scan and pre-excitation index (Handbook 6.6C, Tracing 6.6c; Miles 1986, R36). Single PVCs during
 * tachycardia, the coupling to the last tachycardia V shortened from TCL-10 in 10 ms steps. PEI = TCL minus
 * the coupling of the latest (longest coupled) RV apical PVC that still advances the A. The farther the
 * circuit from the stimulus, the more prematurity it needs: from the RV apex about 50 ms to cross the
 * septum to a left-sided circuit. With RV pacing PEI > 75 ms suggests a left free wall pathway, < 45 ms a
 * septal pathway, values between a right free wall pathway; PEI > 120 ms can advance the A even in AVNRT
 * (His and retrograde fast pathway fully excitable). Per case and site: the least prematurity that changes
 * the A (null: never, focal AT). Teaching values inside the handbook bands: left lateral 75 from the RV apex
 * (so the H-30 His-refractory PVC, prematurity 75, still advances it; the scan finds PEI 80), 50 ms less
 * from the LV; septal 20; AVNRT 125 from either site (the handbook gives no LV value for AVNRT).
 */
export const PVC_SCAN = Object.freeze({ minPrem: 10, maxPrem: 160, step: 10 });
export const PVC_SCAN_SITES = Object.freeze(['rv-apex', 'lv']);
export const PEI_BANDS = Object.freeze({ septal: 45, leftFreeWall: 75, avnrt: 120 });
export const PVC_SCAN_CASES = Object.freeze({
  'avnrt-typical': { 'rv-apex': 125, lv: 125, via: 'his' },
  'avnrt-atypical': { 'rv-apex': 125, lv: 125, via: 'his' },
  'ap-left-lateral': { 'rv-apex': 75, lv: 25, via: 'pathway' },
  'ap-inf-paraseptal': { 'rv-apex': 20, lv: 40, via: 'pathway' },
  'ap-parahisian': { 'rv-apex': 20, lv: 40, via: 'pathway' },
  // Decremental pathway: a PVC that reaches it delays the A (as model.pull in the His-refractory PVC).
  pjrt: { 'rv-apex': 20, lv: 40, via: 'decremental' },
  'focal-at': null,
  'focal-at-csos': null
});
/** A reached circuit advances the A by at least this much, then 1:1 with the prematurity (constant S-A, teaching value). */
const SCAN_MARGIN = 10;
/** RV apex to His (Handbook ch. 6 footnote): a PVC more than HV + 50 ms premature reaches the His before its H. */
const SCAN_HIS_REACH = 50;

/** Reading of an RV apical PEI by the handbook bands (Handbook 6.6C). */
export function peiReading(pei) {
  if (pei > PEI_BANDS.avnrt) return 'peiAvnrtRange';
  if (pei > PEI_BANDS.leftFreeWall) return 'peiLeftFreeWall';
  return pei < PEI_BANDS.septal ? 'peiSeptal' : 'peiRightFreeWall';
}

/** A change (ms, positive = advance) caused by a PVC of this prematurity from this site. */
function scanPull(caseId, site, prem) {
  const m = PVC_SCAN_CASES[caseId];
  const thr = m?.[site];
  if (thr == null || prem < thr) return 0;
  return m.via === 'decremental' ? SIM_CASES[caseId].pull : prem - thr + SCAN_MARGIN;
}

const shifted = (offsets, dt) => Object.fromEntries(Object.entries(offsets).map(([ch, t]) => [ch, t + dt]));
/** Window after the last tachycardia V: room for the latest A of a long RP model (at least `base`). */
const tail = (model, base = 260) => Math.max(base, Math.max(...Object.values(model.a)) + 15);

/** Default choices for a case (a valid starting point for each maneuver). */
export function defaultChoices(caseId, maneuver = 'his-pvc') {
  const id = simSupports(caseId) ? caseId : 'avnrt-typical';
  const offered = simManeuvers(id);
  const m = offered.includes(maneuver) ? maneuver : offered[0];
  const tcl = simTcl(id), pac = m === 'pac-antidromic';
  return { caseId: id, maneuver: m, site: pac ? 'insertion' : 'rv-apex', timing: pac ? PAC_DEFAULT_TIMING : 15, pcl: tcl - 30, output: 'standard', coupling: tcl - PVC_SCAN.minPrem, variant: pac ? 'av' : 'standard' };
}

/** Stable key of a choice set (the reproducible state). */
export function choiceKey(c) {
  return [c.caseId, c.maneuver, c.site, c.timing, c.pcl, c.output, c.coupling, c.variant].join('|');
}

function hisPvc(model, timing) {
  const v1 = 150, tcl = model.tcl, options = { ablV: model.ablV ?? null };
  const v3 = v1 + 2 * tcl;
  const h3 = v3 - HV;
  const s = h3 + timing;
  const base = merge(svtBeat(v1, model.a, options), svtBeat(v1 + tcl, model.a, options));
  const markers = [{ t: s, label: { tr: `S (H${timing >= 0 ? '+' : ''}${timing} ms)`, en: `S (H${timing >= 0 ? '+' : ''}${timing} ms)` } }];
  const calipers = [cal('TCL', ref('his-d', 'V', 0), ref('his-d', 'V', 1)), cal('A-A', ref('his-d', 'A', 1), ref('his-d', 'A', 2))];
  if (timing > PVC_LATEST) {
    // Ventricle already refractory: the stimulus does not capture; the tachycardia runs on.
    const events = merge(base, svtBeat(v3, model.a, options), svtBeat(v3 + tcl, model.a, options), { rv: [ev('S', s, 0.5, 2)] });
    return { events, markers, calipers, windowMs: v3 + tcl + tail(model), feedback: { capture: false, hisRefractory: true }, result: 'invalidCapture', reason: 'pvcNoCapture' };
  }
  if (timing < HIS_PVC_EARLIEST) {
    // Too early: the PVC can reach and advance the His, so any A change is uninterpretable.
    const pull = 20;
    const events = merge(base, { rv: [ev('S', s, 0.5, 2), ev('V', s + 8, 0.9)] },
      svtBeat(v3 + tcl - pull, model.a, options),
      Object.fromEntries(Object.entries(model.a).map(([ch, dt]) => [ch, [ev('A', v3 + dt - pull, ch === 'abl-d' ? 0.35 : 0.7)]])),
      { 'his-d': [ev('H', v3 - HV - pull, 0.7, 4), ev('V', v3 - pull + 5, 0.9)] });
    return { events, markers, calipers, windowMs: v3 + tcl + tail(model), feedback: { capture: true, hisRefractory: false }, result: 'insufficientEvidence', reason: 'hisNotRefractory' };
  }
  // Valid His-refractory PVC: the committed H and V of this beat stay; the A moves by `pull`.
  // The AV node meets the advanced A earlier and lengthens the next AH (handbook ch. 6,
  // p. 135-136), so the next V advances less than the A did.
  const pull = model.pull;
  const comp = pull > 0 ? Math.round(pull * PVC_AH_COMPENSATION) : 0;
  const events = merge(base, svtBeat(v3, {}, options),
    Object.fromEntries(Object.entries(model.a).map(([ch, dt]) => [ch, [ev('A', v3 + dt - pull, ch === 'abl-d' ? 0.35 : 0.7)]])),
    { rv: [ev('S', s, 0.5, 2)] }, svtBeat(v3 + tcl - pull + comp, model.a, options));
  calipers.push(cal('V-V', ref('his-d', 'V', 2), ref('his-d', 'V', 3)));
  const reason = pull > 0 ? 'aAdvanced' : pull < 0 ? 'aDelayed' : 'aUnchanged';
  return { events, markers, calipers, windowMs: v3 + tcl + tail(model), feedback: { capture: true, hisRefractory: true }, result: 'valid', reason };
}

/*
 * Lower common pathway block (Handbook 6.4D): two conducted tachycardia beats, then a burst whose first
 * V comes just before the next tachycardia V. During the burst every tachycardia beat still makes its A
 * (the circuit is untouched) but neither its H nor its V: the wavefronts collide below the node. The first
 * tachycardia beat at least one PCL after the last stimulus conducts again. A-A is read on the proximal
 * CS between two A's inside the burst.
 */
function lcpDissociation(model, pcl, site) {
  const tcl = model.tcl, v0 = 150, options = { ablV: model.ablV ?? null };
  const s0 = v0 + 2 * tcl - 40;
  const stims = Array.from({ length: LCP_BURST }, (_, i) => s0 + i * pcl);
  const last = stims[LCP_BURST - 1];
  const resume = Math.ceil((last + pcl - v0) / tcl);   // first tachycardia beat conducted after the burst
  const atria = (v) => Object.fromEntries(Object.entries(model.a).map(([ch, dt]) => [ch, [ev('A', v + dt, ch === 'abl-d' ? 0.35 : 0.7)]]));
  const blocked = Array.from({ length: resume - 2 }, (_, k) => atria(v0 + (k + 2) * tcl));
  const conducted = [0, 1, resume, resume + 1].map((k) => svtBeat(v0 + k * tcl, model.a, options));
  const events = merge(...conducted, ...blocked, ...stims.map((t) => pacedBeat(t, {})));
  const csA = events['cs-910'].filter((e) => e.type === 'A');
  const k = csA.findIndex((e) => e.t > stims[1]);
  const markers = stims.map((t, i) => ({ t, label: { tr: i ? 'S' : `S (${site === 'rv-base' ? 'RV bazal' : 'RV apeks'}, ${pcl} ms)`, en: i ? 'S' : `S (${site === 'rv-base' ? 'RV base' : 'RV apex'}, ${pcl} ms)` } }));
  return {
    events, markers,
    calipers: [
      cal('TCL', ref('his-d', 'V', 0), ref('his-d', 'V', 1)),
      cal('PCL', ref('rv', 'S', 0), ref('rv', 'S', 1), 'rv'),
      cal('A-A', ref('cs-910', 'A', k), ref('cs-910', 'A', k + 1))
    ],
    windowMs: v0 + (resume + 1) * tcl + tail(model), feedback: { capture: true, entrained: false, persists: true }, result: 'valid', reason: 'vDissociated'
  };
}

function overdrive(model, pcl, site, variant = 'standard') {
  const tcl = model.tcl, n = 4, s0 = 200;
  const stims = Array.from({ length: n }, (_, i) => s0 + i * pcl);
  const last = stims[n - 1];
  const markers = stims.map((t, i) => ({ t, label: { tr: i ? 'S' : `S (${site === 'rv-base' ? 'RV bazal' : 'RV apeks'}, ${pcl} ms)`, en: i ? 'S' : `S (${site === 'rv-base' ? 'RV base' : 'RV apex'}, ${pcl} ms)` } }));
  const tachy = (from, count) => merge(...Array.from({ length: count }, (_, k) => svtBeat(from + k * tcl, model.a, { ablV: model.ablV ?? null })));
  if (pcl >= tcl) {
    // Not faster than the tachycardia: no entrainment is possible; stimuli fall in refractory tissue.
    const events = merge(tachy(150, 5), { rv: stims.map((t) => ev('S', t, 0.5, 2)) });
    return { events, markers, calipers: [cal('TCL', ref('his-d', 'V', 1), ref('his-d', 'V', 2))], windowMs: 150 + 4 * tcl + tail(model), feedback: { capture: false, entrained: false }, result: 'insufficientEvidence', reason: 'notFaster' };
  }
  // The circuit is shielded from the ventricle: faster pacing neither entrains nor terminates it.
  if (variant === 'lcp-block') return lcpDissociation(model, pcl, site);
  // Retrograde A during pacing: nodal for AVNRT and AT, over the pathway for AVRT.
  const retro = model.response === 'AAV' || model.pull === 0 ? shifted(NODAL_RETRO, model.sa - NODAL_RETRO['his-d'])
    : shifted(model.a, model.sa - model.a['his-d']);
  if (pcl < tcl - 70) {
    // Too fast: the train terminates the tachycardia; sinus follows, nothing to read.
    const events = merge(...stims.map((t) => pacedBeat(t, retro)), sinusBeat(last + 650));
    return { events, markers, calipers: [cal('PCL', ref('rv', 'S', 0), ref('rv', 'S', 1), 'rv')], windowMs: last + 650 + 500, feedback: { capture: true, entrained: false }, result: 'insufficientEvidence', reason: 'terminated' };
  }
  const paced = merge(...stims.map((t) => pacedBeat(t, retro)));
  if (model.response === 'AAV') {
    // Focal AT: after the last retrograde A the focus fires its own A (earliest channel first) before any V.
    const firstA = last + model.sa + (tcl - 60);
    const a0 = Math.min(...Object.values(model.a));
    const events = merge(paced, Object.fromEntries(Object.entries(model.a).map(([ch, dt]) => [ch, [ev('A', firstA + dt - a0, 0.7)]])),
      { 'his-d': [ev('H', firstA + 90 + AH, 0.7, 4), ev('V', firstA + 90 + AH + HV, 0.9)], rv: [ev('V', firstA + 90 + AH + HV - 5, 0.9)] });
    return {
      events, markers,
      calipers: [cal('S-A', ref('rv', 'S', n - 1), ref('his-d', 'A', n - 1), 'his-d')],
      windowMs: firstA + 90 + AH + HV + 260, feedback: { capture: true, entrained: true }, result: 'valid', reason: 'AAV'
    };
  }
  // V-A-V: the last paced beat conducts to the atrium, then the circuit returns to the RV.
  const ppi = tcl + model.ppiTcl[site];
  const vReturn = last + ppi;
  const events = merge(paced, svtBeat(vReturn + 5, model.a, { ablV: model.ablV ?? null }), svtBeat(vReturn + 5 + tcl, model.a, { ablV: model.ablV ?? null }));
  return {
    events, markers,
    calipers: [
      cal('PPI', ref('rv', 'S', n - 1), ref('rv', 'V', n), 'rv'),
      cal('TCL', ref('his-d', 'V', n), ref('his-d', 'V', n + 1)),
      cal('SA', ref('rv', 'S', n - 1), ref('his-d', 'A', n - 1), 'his-d'),
      cal('VA', ref('his-d', 'V', n), ref('his-d', 'A', n), 'his-d')
    ],
    windowMs: vReturn + tcl + 5 + tail(model, 295), feedback: { capture: true, entrained: true }, result: 'valid', reason: 'VAV'
  };
}

function paraHis(model, output) {
  const nodalA = { 'his-d': 100, 'his-p': 98, 'cs-910': 110, hra: 120, 'cs-12': 145 };
  const extraA = shifted(model.a, 60 - model.a['his-d']);
  const markers = (a, b) => [{ t: 150, label: a }, { t: 750, label: b }];
  const pair = { tr: 'S: His+RV yakalama', en: 'S: His+RV capture' }, rvOnly = { tr: 'S: yalnız RV yakalama', en: 'S: RV-only capture' };
  if (output === 'direct-a') {
    const a = { 'his-d': 12, 'his-p': 10, 'cs-910': 35, hra: 45, 'cs-12': 70 };
    return {
      events: merge(paraHisBeat(150, a, true), paraHisBeat(750, a, false)),
      markers: markers({ tr: 'S: A + His + RV', en: 'S: A + His + RV' }, { tr: 'S: A + RV', en: 'S: A + RV' }),
      calipers: [cal('S-A', ref('rv', 'S', 0), ref('his-d', 'A', 0), 'his-d')], windowMs: 1400,
      feedback: { capture: true, directA: true }, result: 'invalidCapture', reason: 'directA'
    };
  }
  if (output === 'pure-his') {
    // His captured without local RV myocardium: the V-capture condition fails.
    const events = merge(paraHisBeat(150, nodalA, true), { rv: [ev('S', 750, 0.5, 2, { site: PARAHIS_PACE_SITE })], rva: [ev('V', 750 + PARAHIS_S_RVA.his, 0.9)], 'his-d': [ev('H', 752, 0.6, 4), ev('V', 797, 0.9)] }, { 'ecg-ii': [ev('V', 797, 0.9, 8)] });
    return {
      events, markers: markers(pair, { tr: 'S: yalnız His (RV yok)', en: 'S: His only (no RV)' }),
      calipers: [cal('S-A (His+RV)', ref('rv', 'S', 0), ref('his-d', 'A', 0), 'his-d')], windowMs: 1400,
      feedback: { capture: true, rvCapture: false }, result: 'insufficientEvidence', reason: 'pureHis'
    };
  }
  const extranodal = model.paraHis === 'extranodal';
  const a1 = extranodal ? extraA : nodalA;
  const a2 = extranodal ? extraA : shifted(nodalA, PARAHIS_NODAL_SHIFT);
  return {
    events: merge(paraHisBeat(150, a1, true), paraHisBeat(750, a2, false)),
    markers: markers(pair, rvOnly),
    calipers: [
      cal('S-A (His+RV)', ref('rv', 'S', 0), ref('his-d', 'A', 0), 'his-d'), cal('S-A (RV)', ref('rv', 'S', 1), ref('his-d', 'A', 1), 'his-d'),
      cal('S-RVA (His+RV)', ref('rv', 'S', 0), ref('rva', 'V', 0), 'rva'), cal('S-RVA (RV)', ref('rv', 'S', 1), ref('rva', 'V', 1), 'rva')
    ],
    windowMs: 1400, feedback: { capture: true, rvCapture: true, directA: false }, result: 'valid', reason: extranodal ? 'extranodal' : 'nodal'
  };
}

// One PVC of the scan: two tachycardia beats, then the PVC `prem` ms before the third V. The A of that
// beat moves by scanPull; the AV node lengthens the next AH after an advanced A (as in hisPvc).
function pvcScan(caseId, model, site, coupling) {
  const v1 = 150, tcl = model.tcl, options = { ablV: model.ablV ?? null };
  const v3 = v1 + 2 * tcl, prem = tcl - coupling, s = v3 - prem;
  const pull = scanPull(caseId, site, prem);
  const comp = pull > 0 ? Math.round(pull * PVC_AH_COMPENSATION) : 0;
  const hisRefractory = prem <= HV + SCAN_HIS_REACH;
  const atria = Object.fromEntries(Object.entries(model.a).map(([ch, dt]) => [ch, [ev('A', v3 + dt - pull, ch === 'abl-d' ? 0.35 : 0.7)]]));
  const his = hisRefractory ? { 'his-d': [ev('H', v3 - HV, 0.7, 4)], 'his-p': [ev('H', v3 - HV, 0.3, 4)] } : retroHis(s + SCAN_HIS_REACH);
  const events = merge(svtBeat(v1, model.a, options), svtBeat(v1 + tcl, model.a, options), pacedBeat(s, {}), his, atria,
    svtBeat(v3 + tcl - pull + comp, model.a, options));
  const siteName = site === 'lv' ? ['LV', 'LV'] : ['RV apeks', 'RV apex'];
  const markers = [{ t: s, label: { tr: `S (${siteName[0]}, V-S ${coupling} ms)`, en: `S (${siteName[1]}, V-S ${coupling} ms)` } }];
  const calipers = [cal('TCL', ref('his-d', 'V', 0), ref('his-d', 'V', 1)), cal('V-S', ref('his-d', 'V', 1), ref('rv', 'S', 0), 'rv'), cal('A-A', ref('his-d', 'A', 1), ref('his-d', 'A', 2))];
  const latest = pull > 0 && (prem - PVC_SCAN.step < PVC_SCAN.minPrem || scanPull(caseId, site, prem - PVC_SCAN.step) === 0);
  const reason = pull < 0 ? 'scanDelayed' : pull === 0 ? 'scanNoAdvance' : !latest ? 'scanAdvanced' : site === 'lv' ? 'peiLv' : peiReading(prem);
  return {
    events, markers, calipers, windowMs: v3 + tcl + tail(model), feedback: { capture: true, hisRefractory, aAdvanced: pull > 0 },
    result: 'valid', reason, ...(latest ? { pei: prem } : {})
  };
}

/** The scan from TCL-10 down: each step's prematurity and A change, and the PEI (null without advancement). */
export function peiScan(caseId, site = 'rv-apex') {
  const tcl = (SIM_CASES[caseId] || SIM_CASES['avnrt-typical']).tcl;
  const steps = [];
  for (let prem = PVC_SCAN.minPrem; prem <= PVC_SCAN.maxPrem; prem += PVC_SCAN.step) {
    const r = simulate({ caseId, maneuver: 'pvc-scan', site, coupling: tcl - prem });
    const m = simMeasures(r);
    steps.push({ prematurity: m.TCL - m['V-S'], coupling: m['V-S'], aChange: m.TCL - m['A-A'], reason: r.reason });
  }
  const first = steps.find((st) => st.aChange > 0);
  return { steps, pei: first ? first.prematurity : null };
}

/** Reading of differential pacing from the three S-A values. */
export function diffPaceReading(sa) {
  if (sa.lv <= sa['rv-apex'] - LV_ACCENT_MS) return 'diffLeftPathway';
  return sa['rv-base'] <= sa['rv-apex'] ? 'diffPathway' : 'diffNodal';
}

// One paced beat from each site, the last beat of a 600 ms drive at that site; the stimulus is
// drawn on the pacing row (rv) whichever ventricle is paced, and the marker names the site.
function diffPace(caseId) {
  const d = DIFF_PACE_CASES[caseId] || DIFF_PACE_CASES['avnrt-typical'];
  const first = Math.min(...Object.values(d.seq));
  const seq = shifted(d.seq, -first);
  const earliest = Object.keys(seq).find((ch) => seq[ch] === 0);
  const beats = DIFF_PACE_SITES.map((site, i) => ({ site, s: 150 + i * DIFF_PACE_CL }));
  const events = merge(...beats.map(({ site, s }) => pacedBeat(s, shifted(seq, d.sa[site]))));
  const markers = beats.map(({ site, s }) => ({ t: s, label: { tr: `S (${DIFF_SITE_NAMES[site][0]})`, en: `S (${DIFF_SITE_NAMES[site][1]})` } }));
  const calipers = beats.map(({ site }, i) => cal(`S-A ${DIFF_SITE_KEYS[site]}`, ref('rv', 'S', i), ref(earliest, 'A', i), earliest));
  const windowMs = beats.at(-1).s + Math.max(...Object.values(d.sa)) + Math.max(...Object.values(seq)) + 150;
  return { events, markers, calipers, windowMs, feedback: { capture: true, sameSequence: true }, result: 'valid', reason: diffPaceReading(d.sa) };
}

/**
 * Deliver a maneuver.
 * @param {{ caseId: string, maneuver: string, site?: string, timing?: number, pcl?: number, output?: string, coupling?: number, variant?: string }} choices
 * @returns {object} frozen recording (catalog shape) with feedback, result, reason and choices
 */
export function simulate(choices) {
  const c = { ...defaultChoices(choices.caseId, choices.maneuver), ...choices };
  if (c.maneuver === 'pac-antidromic' || ANTIDROMIC_SIM_CASES.includes(c.caseId)) return deepFreeze(antidromicRecording(c));
  const model = SIM_CASES[c.caseId] || SIM_CASES['avnrt-typical'];
  const timing = Math.max(HIS_PVC_RANGE.min, Math.min(HIS_PVC_RANGE.max, Math.round(Number(c.timing) || 0)));
  const pcl = Math.max(200, Math.min(700, Math.round(Number(c.pcl) || model.tcl - 30)));
  const site = (c.maneuver === 'pvc-scan' ? PVC_SCAN_SITES : SIM_SITES).includes(c.site) ? c.site : 'rv-apex';
  const coupling = Math.max(model.tcl - PVC_SCAN.maxPrem, Math.min(model.tcl - PVC_SCAN.minPrem, Math.round(Number(c.coupling) || model.tcl - PVC_SCAN.minPrem)));
  const variant = c.maneuver === 'v-overdrive' && VOD_VARIANT_CASES.includes(c.caseId) && SIM_VOD_VARIANTS.includes(c.variant) ? c.variant : 'standard';
  const out = c.maneuver === 'v-overdrive' ? overdrive(model, pcl, site, variant)
    : c.maneuver === 'para-his' ? paraHis(model, SIM_PARAHIS_OUTPUTS.includes(c.output) ? c.output : 'standard')
      : c.maneuver === 'diff-v-pace' ? diffPace(c.caseId)
        : c.maneuver === 'pvc-scan' ? pvcScan(SIM_CASES[c.caseId] ? c.caseId : 'avnrt-typical', model, site, coupling)
          : hisPvc(model, timing);
  const recording = {
    id: `sim:${choiceKey({ ...c, timing, pcl, site, coupling, variant })}`, caseId: c.caseId, section: 'maneuver', maneuver: c.maneuver,
    channels: c.maneuver === 'para-his' ? withRva(model.channels) : model.channels, markers: out.markers, calipers: out.calipers, windowMs: out.windowMs, events: out.events,
    result: out.result, reason: out.reason, feedback: out.feedback, choices: { ...c, timing, pcl, site, coupling, variant }, teachingNumbers: {}, simulated: true,
    ...(out.pei != null ? { pei: out.pei } : {}),
    ...(model.mechanism ? { mechanism: model.mechanism } : {})
  };
  return deepFreeze(recording);
}

// The tachycardia of a case that is not antidromic, unpaced: the PAC criterion has nothing to test there.
function notAntidromic(caseId) {
  const model = SIM_CASES[caseId] || SIM_CASES['avnrt-typical'], options = { ablV: model.ablV ?? null };
  const events = merge(...[0, 1, 2].map((k) => svtBeat(150 + k * model.tcl, model.a, options)));
  return {
    events, markers: [], calipers: [cal('TCL', ref('his-d', 'V', 0), ref('his-d', 'V', 1))], windowMs: 150 + 2 * model.tcl + tail(model),
    channels: model.channels, feedback: { antidromic: false }, result: 'insufficientEvidence', reason: 'pacNotAntidromic'
  };
}

/** Recording of the antidromic maneuver, or the not diagnostic state of a choice set that cannot test it. */
function antidromicRecording(c) {
  const timing = Math.max(PAC_RANGE.min, Math.min(PAC_RANGE.max, Math.round(Number(c.timing) || 0)));
  const site = PAC_SITES.includes(c.site) ? c.site : 'insertion';
  const variant = ANTIDROMIC_VARIANTS.includes(c.variant) ? c.variant : 'av';
  const fixed = { ...c, timing, site, variant };
  const antidromic = ANTIDROMIC_SIM_CASES.includes(c.caseId);
  const out = !antidromic ? notAntidromic(c.caseId)
    : c.maneuver !== 'pac-antidromic' ? { ...antidromicBaseline(variant), feedback: { antidromic: true }, result: 'insufficientEvidence', reason: 'antidromicPacOnly' }
      : antidromicPac({ variant, site, timing });
  const { events, markers, calipers, windowMs, channels, feedback, result, reason, vAdvance, septalAdvance, prematurity, ...extra } = out;
  return {
    id: `sim:${choiceKey(fixed)}`, caseId: c.caseId, section: 'maneuver', maneuver: c.maneuver, channels, markers, calipers, windowMs, events,
    result, reason, feedback, choices: fixed, teachingNumbers: {}, simulated: true, ...extra,
    ...(vAdvance != null ? { pac: { vAdvance, septalAdvance, ...(prematurity != null ? { prematurity } : {}) } } : {})
  };
}

/** Measured values of a simulated recording, by caliper label. */
export function simMeasures(recording) {
  return Object.fromEntries(recording.calipers.map((c) => [c.label, measure(recording, c)]));
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}
