// Junctional tachycardia (JT, "JET") vs typical AVNRT: two atrial maneuvers.
// Sources (checked on PubMed):
//  - Fan R et al. Heart Rhythm 2011;8:840-4: atrial overdrive pacing slightly faster than the
//    TCL; after the last paced beat A-H-H-A identified JT (8/8) and A-H-A identified AVNRT
//    (14/14); 2 AVNRT were terminated by the pacing.
//  - Wang L et al. J Interv Card Electrophysiol 2016;47:293-8: post-pacing VA minus tachycardia VA
//    < 22.55 ms was specific for AVNRT, > 294.9 ms for JT, except rare AVNRT with a double
//    ventricular response.
//  - Padanilam BJ et al. JACC 2008;52:1711-7: a PAC timed to His refractoriness that perturbs
//    the next His shows AVNRT; a PAC that advances the His right after it without ending the
//    tachycardia shows JT. Specificity 100%; sensitivity for AVNRT 61%.
// Times are teaching values (ms) shaped to these results.

import { PACING_WINDOW } from './sava-model.js';

export const WANG = Object.freeze({ avnrtMax: 22.55, jtMin: 294.9 });
const HV = 45;
const FAST_AH = 80;          // PAC over the fast pathway
const SEPTUM = 15;           // HRA PAC to the septal atrium

/* tcl, ha: His to retrograde A; ahPace: AH at the last paced beat; double: dual AV response. */
export const JET_CASES = Object.freeze({
  avnrt: Object.freeze({ truth: 'avnrt', tcl: 390, ha: 50, ahPace: 345 }),
  jt: Object.freeze({ truth: 'jt', tcl: 400, ha: 60, ahPace: 130, warmUp: 25 }),
  avnrtDouble: Object.freeze({ truth: 'avnrt', tcl: 390, ha: 50, ahPace: 345, double: 55 })
});
export const JET_CASE_IDS = Object.freeze(Object.keys(JET_CASES));
export const PAC_RANGE = Object.freeze([-150, 40]);
export const PAC_ZONES = Object.freeze({ early: -100, hisRefractory: -20 });

/** Zone of a PAC at `p` ms relative to the expected His. */
export function pacZone(p) {
  if (p >= PAC_ZONES.hisRefractory) return 'hisRefractory';
  if (p <= PAC_ZONES.early) return 'early';
  return 'middle';
}

/** Overdrive pacing at `fasterBy` ms below the TCL. */
export function overdrive(id, fasterBy) {
  const c = JET_CASES[id];
  if (!c) throw new Error(`unknown JET case ${id}`);
  const pcl = c.tcl - fasterBy;
  const vaT = c.ha - HV;
  const valid = fasterBy >= PACING_WINDOW[0] && fasterBy <= PACING_WINDOW[1];
  if (!valid) {
    const reason = fasterBy < PACING_WINDOW[0] ? 'tooSlow' : c.truth === 'avnrt' ? 'terminated' : 'avBlock';
    return { id, pcl, fasterBy, valid, reason, vaT, vaP: null, diff: null, response: null };
  }
  const ah = c.ahPace + Math.round(fasterBy * (c.truth === 'avnrt' ? 0.5 : 0.3));
  const hLast = ah;                       // last paced A at time 0
  let response, aFirst, hs;
  if (c.truth === 'jt') {
    const hFocus = hLast + c.tcl + c.warmUp;
    hs = [hLast, hFocus]; aFirst = hFocus + c.ha; response = 'AHHA';
  } else if (c.double) {
    const hFast = c.double;               // the same A over the fast and then the slow pathway
    hs = [hFast, hLast]; aFirst = hLast + c.ha; response = 'AHHA';
  } else {
    hs = [hLast]; aFirst = hLast + c.ha; response = 'AHA';
  }
  const lastV = hs[0] + HV;               // last captured V (the first V after the last paced A)
  const vaP = aFirst - lastV;
  const diff = vaP - vaT;
  return { id, pcl, fasterBy, valid, reason: null, vaT, vaP, diff, response, hs, aFirst, ah };
}

/** Reading of an overdrive result: { key, verdict } with verdict 'avnrt' | 'jt' | 'none'. */
export function overdriveReading(r) {
  if (!r.valid) return { key: r.reason, verdict: 'none' };
  if (r.diff < WANG.avnrtMax) return { key: 'aha', verdict: 'avnrt' };
  if (r.diff > WANG.jtMin) return { key: 'ahha', verdict: 'jt' };
  return { key: 'grey', verdict: 'none' };
}

/** A PAC from the HRA at `p` ms relative to the expected His. */
export function pacEffect(id, p) {
  const c = JET_CASES[id];
  if (!c) throw new Error(`unknown JET case ${id}`);
  const zone = pacZone(p);
  let outcome = 'none', hNow = null, shift = 0;
  if (zone === 'early') {
    hNow = p + SEPTUM + FAST_AH;          // His right after the PAC, over the fast pathway
    outcome = c.truth === 'jt' ? 'advanceContinue' : 'terminate';
  } else if (zone === 'hisRefractory' && c.truth === 'avnrt') {
    // The PAC enters the slow pathway before the circuit's own wave (at about +30 ms).
    const lead = 30 - (p + SEPTUM);
    if (lead > 0) {
      shift = p < -5 ? Math.round(8 + 1.5 * (-5 - p)) : -Math.round(0.6 * lead);
      outcome = Math.abs(shift) >= 8 ? (shift > 0 ? 'delayNext' : 'advanceNext') : 'none';
      if (outcome === 'none') shift = 0;
    }
  }
  return { id, p, zone, outcome, hNow, shift, nextH: c.tcl + shift };
}

/** Reading of a PAC: { key, verdict }. */
export function pacReading(e) {
  if (e.outcome === 'advanceContinue') return { key: 'advanceContinue', verdict: 'jt' };
  if (e.outcome === 'advanceNext' || e.outcome === 'delayNext') return { key: 'perturbNext', verdict: 'avnrt' };
  if (e.outcome === 'terminate') return { key: 'terminate', verdict: 'none' };
  if (e.zone === 'middle') return { key: 'middle', verdict: 'none' };
  return { key: e.zone === 'hisRefractory' ? 'hrNone' : 'none', verdict: 'none' };
}

function beatEvents(ev, h, ha, tone = '') {
  ev.push({ ch: 'surf', t: h + HV, kind: 'qrs', width: 80 }, { ch: 'his', t: h, kind: 'H', tone }, { ch: 'his', t: h + HV + 4, kind: 'V', amp: 0.8 });
  if (ha !== null) ev.push({ ch: 'hra', t: h + ha + 20, kind: 'A' }, { ch: 'his', t: h + ha, kind: 'A', amp: 0.5 });
}

/** Recording of overdrive pacing: three paced beats, the stop and two return beats. */
export function overdriveTimeline(id, fasterBy) {
  const c = JET_CASES[id];
  const r = overdrive(id, fasterBy);
  const ev = [];
  const pcl = r.pcl;
  const ah = r.valid ? r.ah : c.ahPace;
  for (let k = 3; k >= 0; k -= 1) {
    const a = -k * pcl;
    ev.push({ ch: 'hra', t: a, kind: 'S' }, { ch: 'hra', t: a + 4, kind: 'A', tone: 'paced' }, { ch: 'his', t: a + SEPTUM + 5, kind: 'A', amp: 0.5, tone: 'paced' });
    if (k > 0) beatEvents(ev, a + ah, null);
  }
  if (!r.valid) return { events: ev, span: [-3 * pcl - 40, 2 * c.tcl], result: r, marks: {} };
  r.hs.forEach((h, i) => beatEvents(ev, h, i === r.hs.length - 1 ? c.ha : null, i === r.hs.length - 1 && r.response === 'AHHA' ? 'alert' : ''));
  const h2 = r.hs[r.hs.length - 1] + c.tcl;
  beatEvents(ev, h2, c.ha);
  return { events: ev, span: [-2 * pcl - 40, h2 + 160], result: r, marks: { lastV: r.hs[0] + HV, aFirst: r.aFirst } };
}

/** Recording of one PAC: two tachycardia beats, the PAC and what follows. */
export function pacTimeline(id, p) {
  const c = JET_CASES[id];
  const e = pacEffect(id, p);
  const ev = [];
  [-2 * c.tcl, -c.tcl].forEach((h) => beatEvents(ev, h, c.ha));
  ev.push({ ch: 'hra', t: p, kind: 'S' }, { ch: 'hra', t: p + 4, kind: 'A', tone: 'early' }, { ch: 'his', t: p + SEPTUM, kind: 'A', amp: 0.5, tone: 'early' });
  if (e.outcome === 'terminate') {
    beatEvents(ev, e.hNow, null, 'early');
    return { events: ev, span: [-2 * c.tcl - 40, c.tcl + 120], effect: e };
  }
  if (e.outcome === 'advanceContinue') beatEvents(ev, e.hNow, null, 'early');
  else beatEvents(ev, 0, e.zone === 'hisRefractory' ? null : c.ha);   // the PAC has taken the atrium
  // The junctional focus keeps its own cycle; AVNRT continues from the reset slow pathway.
  beatEvents(ev, e.nextH, c.ha, e.shift ? (e.shift < 0 ? 'early' : 'alert') : '');
  beatEvents(ev, e.nextH + c.tcl, c.ha);
  return { events: ev, span: [-2 * c.tcl - 40, e.nextH + c.tcl + 120], effect: e };
}
