/*
 * Interval readout and automatic strip calipers of the live EP laboratory (moved out of ep-live-model.js,
 * which re-exports liveIntervals): PP, RR, AH, HV and VA of the latest complete beat, read from the recorded
 * events. Designed teaching timings (ms).
 */
import { LIVE_SITES } from './ep-live-substrates.js';
import { ref, cal } from './ep-caliper.js';

export const LIVE_AUTO_INTERVALS = Object.freeze(['hv', 'ah', 'va', 'rr', 'pp']);

const notAntegrade = (e) => e.origin !== 'sinus' && !LIVE_SITES.includes(e.origin);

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

/**
 * Automatic strip calipers (cal/ref pairs for drawEgm) for the selected intervals
 * on the latest complete beat inside [from, to] (same shifted time axis as `events`).
 * @param {Record<string, object[]>} events shifted window events passed to drawEgm
 * @param {Record<string, boolean>} selected enabled keys from LIVE_AUTO_INTERVALS
 * @param {{ from?: number, to?: number }} [window] visible window bounds (ms)
 */
export function liveCalipers(events, selected, { from = 0, to = Infinity } = {}) {
  if (!events || !selected) return [];
  const on = (k) => Boolean(selected[k]);
  if (!LIVE_AUTO_INTERVALS.some(on)) return [];
  const inWin = (x) => x.e.t >= from && x.e.t <= to;
  // Match resolveRef's indexing (every event of `type` on `ch`) so occ points at the exact same event.
  const indexed = (ch, type) => (events[ch] || []).filter((e) => e.type === type).map((e, occ) => ({ e, occ }));
  const hisA = indexed('his-d', 'A'), hisH = indexed('his-d', 'H'), hisV = indexed('his-d', 'V');
  const visV = hisV.filter(inWin);
  const out = [];
  let hisCount = 0;

  // Latest visible V that carries an antegrade His inside the window.
  let hvV = null, hvH = null;
  for (let i = visV.length - 1; i >= 0; i--) {
    const v = visV[i];
    const h = hisH.filter((x) => inWin(x) && !x.e.retro && x.e.t <= v.e.t && v.e.t - x.e.t < 150).pop();
    if (h) { hvV = v; hvH = h; break; }
  }
  if (on('hv') && hvV && hvH) {
    out.push(cal('HV', ref('his-d', 'H', hvH.occ), ref('his-d', 'V', hvV.occ), 'his-d'));
    hisCount += 1;
  }

  if (on('ah')) {
    const ahCandidates = hvH?.e.aj != null ? [hvH] : hisH.filter((x) => inWin(x) && !x.e.retro && x.e.aj != null).reverse();
    for (const h of ahCandidates) {
      const a = hisA.filter((x) => inWin(x) && x.e.t <= h.e.t && h.e.t - x.e.t < 450).pop();
      if (a) {
        out.push(cal('AH', ref('his-d', 'A', a.occ), ref('his-d', 'H', h.occ), 'his-d'));
        hisCount += 1;
        break;
      }
    }
  }

  if (on('va')) {
    const retroA = hisA.filter((x) => inWin(x) && notAntegrade(x.e));
    for (let i = visV.length - 1; i >= 0; i--) {
      const v = visV[i];
      const nextV = hisV[v.occ + 1];
      const limit = nextV ? Math.min(nextV.e.t, v.e.t + 0.7 * (nextV.e.t - v.e.t)) : v.e.t + 450;
      const a = retroA.find((x) => x.e.t > v.e.t && x.e.t < limit);
      if (a) {
        // Place VA on His p when His d already carries both HV and AH so brackets never collide.
        out.push(cal('VA', ref('his-d', 'V', v.occ), ref('his-d', 'A', a.occ), hisCount >= 2 ? 'his-p' : 'his-d'));
        break;
      }
    }
  }

  if (on('rr')) {
    const visRv = indexed('rv', 'V').filter(inWin);
    if (visRv.length >= 2) {
      const a = visRv[visRv.length - 2], b = visRv[visRv.length - 1];
      out.push(cal('RR', ref('rv', 'V', a.occ), ref('rv', 'V', b.occ), 'rv'));
    }
  }

  if (on('pp')) {
    const visHra = indexed('hra', 'A').filter(inWin);
    if (visHra.length >= 2) {
      const a = visHra[visHra.length - 2], b = visHra[visHra.length - 1];
      out.push(cal('PP', ref('hra', 'A', a.occ), ref('hra', 'A', b.occ), 'hra'));
    }
  }

  return out;
}
