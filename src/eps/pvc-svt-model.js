// A single RV apex PVC during SVT: when it falls relative to the expected His,
// what it does to the next atrial activation, the pre-excitation index and the
// diagnostic reading. Sources (checked on PubMed):
//  - Miles WM et al. Circulation 1986;74:493-500: pre-excitation index (PI) = TCL minus the
//    longest V1V2 that pre-excites the atrium; small with septal pathways, larger with left
//    free wall pathways; the rare AVNRT that pre-excites has a PI in the upper free wall range.
//  - Shah AN et al. Heart Rhythm 2022;19:1836-40: a PVC more than 35 ms ahead of the His is an
//    early PVC; A1A2 <= H1S2 + 35 ms (an "AP response") was 100% specific for a pathway.
//  - Onuki K et al. J Cardiovasc Electrophysiol 2024;35:2254-7: a His-refractory PVC can end
//    AVNRT without atrial capture when a concealed nodoventricular pathway is a bystander.
// Times are teaching values (ms) shaped to these results; the expected His is time 0.

export const HIS_WINDOW = 35;          // stimulus no more than 35 ms before the His: His refractory
const HV = 45, RVA_V = 55;             // expected surface V and local RVA V after the His
const RB_TO_HIS = 40;                  // retrograde RVA -> His over the right bundle
const NODAL_ADVANCE = 0.5;             // AVNRT reset over the His: half of the extra prematurity

/*
 * Cases: tcl, va (surface V to A), pathway: { d: RVA -> pathway (ms), vAp: tachycardia V at the
 * pathway (ms after the His), decrement: extra AP conduction per ms advanced, blockAt: advance
 * that blocks the pathway } or null, nv: bystander nodoventricular pathway.
 */
export const PVC_CASES = Object.freeze({
  avnrt: Object.freeze({ truth: 'avnrt', tcl: 360, va: 5, pathway: null }),
  ortSeptal: Object.freeze({ truth: 'ort', tcl: 340, va: 95, pathway: Object.freeze({ d: 30, vAp: 45, decrement: 0, blockAt: Infinity }) }),
  ortLeftLateral: Object.freeze({ truth: 'ort', tcl: 330, va: 125, pathway: Object.freeze({ d: 105, vAp: 80, decrement: 0, blockAt: Infinity }) }),
  pjrt: Object.freeze({ truth: 'ort', tcl: 440, va: 230, pathway: Object.freeze({ d: 30, vAp: 48, decrement: 1.5, blockAt: 45 }) }),
  at: Object.freeze({ truth: 'at', tcl: 380, va: 160, pathway: null }),
  avnrtNv: Object.freeze({ truth: 'avnrt', tcl: 350, va: 5, pathway: null, nv: true })
});
export const PVC_CASE_IDS = Object.freeze(Object.keys(PVC_CASES));
export const PVC_RANGE = Object.freeze([-160, 40]);   // stimulus time relative to the expected His

/**
 * Effect of a PVC delivered at `s` ms relative to the expected His.
 * Returns { s, hisRefractory, coupling, h1s2, advance, delay, aNext, outcome, apResponse }.
 * outcome: 'none' | 'advance' | 'delay' | 'terminateNoA' | 'terminateAfterA'.
 */
export function pvcEffect(id, s) {
  const c = PVC_CASES[id];
  if (!c) throw new Error(`unknown PVC case ${id}`);
  const hisRefractory = s >= -HIS_WINDOW;
  const aExp = HV + c.va;
  const coupling = c.tcl + s - RVA_V;                 // V1V2 at the RVA
  const h1s2 = c.tcl + s;                             // previous His to the stimulus
  // Over the His and the AV node: only an early PVC gets there before the anterograde wave.
  const nodal = c.truth === 'at' || hisRefractory ? 0 : NODAL_ADVANCE * (-HIS_WINDOW - s);
  let advance = nodal, delay = 0, outcome = 'none';
  const p = c.pathway;
  if (p) {
    const ahead = p.vAp - (s + p.d);                  // how much earlier the PVC reaches the pathway
    if (ahead > 0) {
      if (ahead >= p.blockAt) outcome = 'terminateNoA';
      else if (p.decrement > 0) { delay = Math.round(ahead * (p.decrement - 1)); outcome = 'delay'; }
      else advance = Math.max(advance, ahead);
    }
  }
  if (c.nv && hisRefractory && s <= 10) outcome = 'terminateNoA';
  advance = Math.round(advance);
  if (outcome === 'none' && advance > 0) outcome = advance > 55 && c.truth === 'ort' ? 'terminateAfterA' : 'advance';
  const a1a2 = c.tcl - advance + delay;
  // Shah 2022: for an early PVC, A1A2 <= H1S2 + 35 ms establishes a pathway.
  const apResponse = !hisRefractory && advance > 0 && a1a2 <= h1s2 + HIS_WINDOW;
  return { s, hisRefractory, coupling, h1s2, advance, delay, a1a2, aNext: aExp - advance + delay, outcome, apResponse };
}

/** Pre-excitation index: TCL minus the longest coupling (1 ms steps) that advances the atrium; null if none (a delay or block is not pre-excitation). */
export function preexcitationIndex(id) {
  const c = PVC_CASES[id];
  for (let s = PVC_RANGE[1]; s >= PVC_RANGE[0] - 60; s -= 1) {
    const e = pvcEffect(id, s);
    if (e.outcome === 'advance' || e.outcome === 'terminateAfterA') return { pi: c.tcl - e.coupling, coupling: e.coupling, s };
  }
  return null;
}

/** Reading of one PVC: { key, proves } where key names the text and proves what it establishes. */
export function pvcReading(e) {
  if (e.hisRefractory) {
    if (e.outcome === 'advance' || e.outcome === 'terminateAfterA') return { key: 'hrAdvance', proves: 'pathway' };
    if (e.outcome === 'delay') return { key: 'hrDelay', proves: 'participates' };
    if (e.outcome === 'terminateNoA') return { key: 'hrTerminate', proves: 'participates' };
    return { key: 'hrNone', proves: 'nothing' };
  }
  if (e.outcome === 'terminateNoA') return { key: 'earlyTerminate', proves: 'participates' };
  if (e.outcome === 'delay') return { key: 'earlyDelay', proves: 'participates' };
  if (e.apResponse) return { key: 'earlyApResponse', proves: 'pathway' };
  if (e.advance > 0) return { key: 'earlyAdvance', proves: 'nothing' };
  return { key: 'earlyNone', proves: 'nothing' };
}

/** Advance (+) or delay (-) of the next A for every stimulus time, for the scan chart. */
export function pvcScan(id, step = 5) {
  const out = [];
  for (let s = PVC_RANGE[0]; s <= PVC_RANGE[1]; s += step) {
    const e = pvcEffect(id, s);
    out.push({ s, value: e.outcome === 'delay' ? -e.delay : e.advance, outcome: e.outcome });
  }
  return out;
}

/** Event list for ep-mini-egm.js: two beats, the PVC beat, then two beats or termination. */
export function pvcTimeline(id, s) {
  const c = PVC_CASES[id];
  const e = pvcEffect(id, s);
  const ev = [];
  const beat = (h) => {
    ev.push({ ch: 'surf', t: h + HV, kind: 'qrs', width: 80 }, { ch: 'his', t: h, kind: 'H' }, { ch: 'his', t: h + HV + 4, kind: 'V', amp: 0.8 }, { ch: 'rva', t: h + RVA_V, kind: 'V' });
  };
  const atrium = (t, tone = '') => { ev.push({ ch: 'atr', t, kind: 'A', tone }, { ch: 'his', t: t + 6, kind: 'A', amp: 0.5, tone }); };
  const h0 = -2 * c.tcl;
  [h0, h0 + c.tcl].forEach((h) => { beat(h); atrium(h + HV + c.va); });
  // The PVC beat: the anterograde His still fires when the PVC came after it was refractory.
  ev.push({ ch: 'rva', t: s, kind: 'S' }, { ch: 'rva', t: s + 8, kind: 'V', tone: 'paced' }, { ch: 'surf', t: s + 4, kind: 'qrs', width: 140, tone: 'paced' });
  if (s > -RB_TO_HIS) ev.push({ ch: 'his', t: 0, kind: 'H' });
  const aNext = HV + c.va - e.advance + e.delay;
  const tone = e.advance > 0 ? 'early' : e.delay > 0 ? 'alert' : '';
  if (e.outcome !== 'terminateNoA') atrium(aNext, tone);
  const ended = e.outcome === 'terminateNoA' || e.outcome === 'terminateAfterA';
  if (!ended) {
    // The circuit continues from the reset atrium (AVNRT / ORT) or the focus (AT).
    const shift = c.truth === 'at' ? 0 : aNext - (HV + c.va);
    [c.tcl, 2 * c.tcl].forEach((h) => { beat(h + shift); atrium(h + shift + HV + c.va); });
  }
  return { events: ev, span: [h0 - 40, 2 * c.tcl + 120], effect: e, marks: { aExp: HV + c.va, aNext, ended } };
}
