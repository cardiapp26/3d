/**
 * Dials of the generic temporary pacing box (cied/#/temp): allowed values, stepping and the
 * emergency asynchronous setting. Sensitivity in mV (a smaller number is more sensitive), output
 * in mA. Generic ranges, not those of one product.
 */
import { MODES, pacesA, pacesV, sensesA, sensesV } from './tp-model.mjs';

const range = (from, to, step) => Object.freeze(Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step));

/** Allowed values of each dial, in stepping order. */
export const DIALS = Object.freeze({
  mode: MODES,
  rate: range(30, 180, 5),
  aOut: range(0, 20, 1),
  vOut: range(0, 25, 1),
  aSens: Object.freeze([0.2, 0.3, 0.4, 0.5, 0.8, 1, 1.5, 2, 3, 5, 10]),
  vSens: Object.freeze([0.5, 0.8, 1, 1.5, 2, 3, 4, 5, 8, 10, 20]),
  av: range(50, 300, 10),
  pvarp: range(150, 500, 10)
});
export const DIAL_IDS = Object.freeze(Object.keys(DIALS));

const USES = Object.freeze({
  mode: () => true, rate: (m) => m !== 'ODO', aOut: pacesA, vOut: pacesV, aSens: sensesA, vSens: sensesV,
  av: (m) => pacesA(m) && pacesV(m), pvarp: (m) => m === 'DDD' || m === 'DDI' || m === 'ODO'
});
/** Does the programmed mode use this dial? */
export const dialUsed = (id, mode) => USES[id](mode);

/** Can the dial move one step in `dir` (-1 or 1)? */
export const canStep = (settings, id, dir) => DIALS[id][DIALS[id].indexOf(settings[id]) + dir] !== undefined;

/** New settings with one dial moved by one step (unchanged at the end of its range). */
export function stepDial(settings, id, dir) {
  const value = DIALS[id][DIALS[id].indexOf(settings[id]) + dir];
  return value === undefined ? settings : Object.freeze({ ...settings, [id]: value });
}

/** Emergency key: asynchronous dual chamber pacing at full output. */
export const EMERGENCY = Object.freeze({ mode: 'DOO', rate: 80, aOut: 20, vOut: 25 });
export const emergencySettings = (settings) => Object.freeze({ ...settings, ...EMERGENCY });
