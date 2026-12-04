/*
 * Adenosine bolus readout of the live EP laboratory (moved out of ep-live-model.js, which re-exports it):
 * what the AV nodal block window of a bolus (ep-live-model.js giveBolus) showed, read from the recorded
 * events. Handbook 5.1B, 5.2C, 6.2. Teaching heuristics on the designed model.
 */
import { LIVE_SITES } from './ep-live-substrates.js';

const BOLUS_TACHY_RR = 520;   // a ventricular cycle below this (about 115/min) counts as a tachycardia
const isTachyA = (e) => e.type === 'A' && e.origin !== 'sinus' && !LIVE_SITES.includes(e.origin);
/** First atrial activation on the His channel within `max` ms after t (its origin tells the retrograde route). */
const aAfter = (events, t, max) => (events['his-d'] || []).find((e) => e.type === 'A' && e.t > t && e.t - t <= max) || null;
/** Delta wave reading: its degree (0-1) and H-delta (delta onset minus His; negative: H after the delta), null without an H. */
function deltaReading(events, d) {
  const h = (events['his-d'] || []).filter((e) => e.type === 'H' && Math.abs(e.t - d.t) < 80).sort((a, b) => Math.abs(a.t - d.t) - Math.abs(b.t - d.t))[0];
  return { pre: d.pre ?? null, hDelta: h ? Math.round(d.t - h.t) : null };
}

/** A tachycardia running when the bolus came: its last cycle, or null. Paced beats do not count. */
function tachyBefore(vs, win) {
  const before = vs.filter((v) => v.t < win.start && v.t >= win.start - 3000).map((v) => v.t);
  const rr = before.slice(1).map((t, i) => t - before[i]);
  return rr.length >= 2 && rr.every((x) => x < BOLUS_TACHY_RR) ? rr[rr.length - 1] : null;
}

/**
 * A sinus tachycardia before the bolus (Handbook 3.1A): every A of the last 3 s sinus, conducted 1:1 to narrow QRS.
 * It is not AV node dependent: the sinus P waves go on through the block, never 'terminated'.
 */
function sinusBefore(events, win, vs) {
  const inPre = (e) => e.t >= win.start - 3000 && e.t < win.start;
  const as = (events['his-d'] || []).filter((e) => e.type === 'A' && inPre(e)), pre = vs.filter(inPre);
  return as.length >= 2 && as.every((e) => e.origin === 'sinus') && pre.every((v) => v.origin === 'his') && Math.abs(as.length - pre.length) <= 1;
}

/** Tachycardia through the bolus: went on with more A than V in the block, or stopped (and on which event). */
function readTachy(events, win, vs, tcl) {
  const inBlock = (e) => e.t >= win.from && e.t < win.to;
  if (sinusBefore(events, win, vs)) {
    const aBlock = (events['his-d'] || []).filter((e) => e.type === 'A' && e.origin === 'sinus' && inBlock(e)).length;
    return { kind: 'sinus', tcl: Math.round(tcl), aBlock, vBlock: vs.filter(inBlock).length };
  }
  const aBlock = (events['his-d'] || []).filter((e) => isTachyA(e) && inBlock(e)).length;
  const vBlock = vs.filter(inBlock).length;
  if (aBlock >= 2 && aBlock > vBlock) return { kind: 'continues', tcl: Math.round(tcl), aBlock, vBlock };
  const ts = vs.map((v) => v.t).filter((t) => t >= win.start - 3000);
  let i = 0;
  while (i + 1 < ts.length && ts[i + 1] - ts[i] < 1.4 * tcl) i++;
  const lastV = ts[i];
  const lastA = (events['his-d'] || []).some((e) => isTachyA(e) && e.t > lastV && e.t - lastV < 0.9 * tcl);
  return { kind: 'terminated', tcl: Math.round(tcl), last: lastA ? 'A' : 'V', at: Math.round(lastV) };
}

/**
 * What an adenosine bolus showed (Handbook 5.1B, 5.2C, 6.2), read from the events from at least
 * 3 s before its start to its end: 'terminated' (last: the last visible tachycardia event, 'A' or
 * 'V'), 'continues' (the tachycardia went on through AV nodal block), 'sinus' (a sinus tachycardia: the
 * sinus P waves went on through the block, aBlock / vBlock), 'retro' (retrograde origin of
 * the paced ventricular beats before and during the block, null: VA block), 'preexcitation' (delta
 * degree and H-delta before and at the largest delta in the block) or 'av-block' (longest RR).
 */
export function readBolus(events, win) {
  const vs = (events.rv || []).filter((e) => e.type === 'V' && e.origin !== 'rv' && e.origin !== 'rvr');
  const tcl = tachyBefore(vs, win);
  if (tcl != null) return readTachy(events, win, vs, tcl);
  const paced = (events.rv || []).filter((e) => e.type === 'V' && e.origin === 'rv');
  const pacedBlock = paced.filter((e) => e.t >= win.from && e.t < win.to);
  if (pacedBlock.length) {
    const prior = paced.filter((e) => e.t < win.start).pop();
    const route = (v) => aAfter(events, v.t, 350)?.origin ?? null;
    return { kind: 'retro', before: prior ? route(prior) : null, during: route(pacedBlock[pacedBlock.length - 1]) };
  }
  const deltas = (events['ecg-ii'] || []).filter((e) => e.type === 'delta');
  const dBefore = deltas.filter((e) => e.t < win.start).pop();
  const dBlock = deltas.filter((e) => e.t >= win.from && e.t < win.to).sort((a, b) => (b.pre ?? 0) - (a.pre ?? 0))[0];
  if (dBefore && dBlock) {
    const b = deltaReading(events, dBefore), d = deltaReading(events, dBlock);
    return { kind: 'preexcitation', preBefore: b.pre, preDuring: d.pre, hdBefore: b.hDelta, hdDuring: d.hDelta };
  }
  const all = (events.rv || []).filter((e) => e.type === 'V' && e.t >= win.start - 1000 && e.t <= win.end).map((e) => e.t);
  const pause = all.length > 1 ? Math.max(...all.slice(1).map((t, i) => t - all[i])) : null;
  return { kind: 'av-block', pause: pause != null ? Math.round(pause) : null };
}
