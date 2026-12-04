/*
 * Interval readout of the live EP laboratory (moved out of ep-live-model.js, which re-exports it): PP, RR, AH, HV
 * and VA of the latest complete beat, read from the recorded events. Designed teaching timings (ms).
 */
import { LIVE_SITES } from './ep-live-substrates.js';

/** Intervals of the latest complete beat, read from the events (ms; null when not present). */
export function liveIntervals(events) {
  const of = (ch, type) => (events[ch] || []).filter((e) => e.type === type);
  const times = (ch, type) => of(ch, type).map((e) => e.t);
  const lastPair = (list) => (list.length >= 2 ? Math.round(list[list.length - 1] - list[list.length - 2]) : null);
  const hisA = times('his-d', 'A'), hisV = times('his-d', 'V'), rvV = times('rv', 'V');
  const lastV = hisV[hisV.length - 1];
  // A retrograde His (after its own V) is never the H of an HV.
  const hEvent = of('his-d', 'H').filter((h) => !h.retro && lastV != null && h.t <= lastV && lastV - h.t < 150).pop();
  const hBefore = hEvent?.t;
  // A His that no atrial wavefront brought down (junctional escape or junctional beat: no aj) has no AH.
  const conducted = hEvent?.aj != null;
  const aBefore = conducted ? hisA.filter((a) => a <= hBefore && hBefore - a < 450).pop() : undefined;
  const prevV = hisV[hisV.length - 2];
  // A sinus or paced A after a V is dissociated from it (AV block, VT), never its VA.
  const notAntegrade = (e) => e.origin !== 'sinus' && !LIVE_SITES.includes(e.origin);
  const aAfterPrev = of('his-d', 'A').filter(notAntegrade).map((e) => e.t)
    .filter((a) => prevV != null && a > prevV && (lastV == null || a < lastV)).shift();
  return {
    pp: lastPair(times('hra', 'A')),
    rr: lastPair(rvV),
    ah: aBefore != null ? Math.round(hBefore - aBefore) : null,
    hv: hBefore != null ? Math.round(lastV - hBefore) : null,
    // VA only for an A that follows the V closely enough to be its retrograde (or tachycardia) A.
    va: aAfterPrev != null && lastV != null && aAfterPrev - prevV < 0.7 * (lastV - prevV) ? Math.round(aAfterPrev - prevV) : null
  };
}
