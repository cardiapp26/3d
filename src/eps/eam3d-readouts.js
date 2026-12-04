/*
 * Text readouts of the 3D EAM workstation (pure, no DOM): the rhythm line of the monitor, the stimulator
 * output of the selected pacing channel and the verdict line under the stimulator.
 * The stimulator delivers constant-current pulses; its output is conventionally set at twice the diastolic
 * threshold measured at each site, with thresholds quoted at a 2 ms pulse width (Handbook 1.4A, p. 10). The
 * site thresholds are the live laboratory's teaching values (ep-live-output.js).
 */
import { OUTPUT_DEFAULTS, thresholdAt, twiceThreshold } from './ep-live-output.js';
import { PACING_CHANNELS } from './eam3d-anatomy.js';

// Live-lab threshold site of each pacing channel. DUO 9-10 lies on the RA wall around the tricuspid annulus;
// the live lab's CTI value stands in for it.
const THRESHOLD_SITE = Object.freeze({ 'rv-d': 'rv', 'hra-d': 'hra', 'cs-9-10': 'cs-prox', 'cs-1-2': 'cs-dist', 'duo-9-10': 'cti' });
// The HD Grid paces at the LV scar border: diseased myocardium may need a higher threshold (Handbook 1.4A).
// 3.0 mA at 2 ms, above the usual ventricular limit of 2 mA, is a teaching value.
const DISEASED_THRESHOLD_MA = 3.0;
const DISEASED_CHANNELS = new Set(['grid-a12']);

/**
 * Output of a pacing channel: its diastolic threshold at 2 ms and the set output (twice the threshold).
 * @returns {{ channelId: string, label: string, threshold: number, ma: number, pw: number, diseased: boolean }}
 */
export function stimOutput(channelId) {
  const ch = PACING_CHANNELS.find((c) => c.id === channelId) || PACING_CHANNELS[0];
  const pw = OUTPUT_DEFAULTS.pw;
  const diseased = DISEASED_CHANNELS.has(ch.id);
  const threshold = diseased ? DISEASED_THRESHOLD_MA : thresholdAt(THRESHOLD_SITE[ch.id], pw);
  return { channelId: ch.id, label: ch.label, threshold, ma: twiceThreshold(threshold), pw, diseased };
}

/** Atrial cycle and ventricular rate of a rhythm; they differ in 2:1 flutter and in AF. */
export function rhythmLine(spec, t) {
  const bpm = Math.round(60000 / Math.max(120, spec.vTcl));
  if (spec.irregularV) {
    return `${t.polygraph.atrial} ${t.polygraph.cl} ${spec.tcl} ms · ${t.polygraph.ventricular} ~${bpm} ${t.polygraph.bpm} (${t.polygraph.irregular})`;
  }
  if (spec.avRatio > 1) {
    return `${t.polygraph.atrial} ${t.polygraph.cl} ${spec.tcl} ms · ${t.polygraph.ventricular} ${bpm} ${t.polygraph.bpm} (${spec.avRatio}:1)`;
  }
  return `${t.polygraph.cl} ${spec.tcl} ms · ${bpm} ${t.polygraph.bpm}`;
}

/** Outcome of the last maneuver, or the map mode and the stimulator output while nothing was delivered. */
export function stimVerdictText({ t, result, mapMode, channelId }) {
  if (!result || !result.summaryCode) return `${t.mapModes[mapMode]} · ${t.stim.output(stimOutput(channelId))}`;
  const verdict = t.stim.verdicts[result.summaryCode];
  return typeof verdict === 'function' ? verdict(result.ppi, result.ppiMinusTcl) : String(result.summaryCode);
}
