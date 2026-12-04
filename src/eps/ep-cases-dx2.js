/*
 * Handbook strips, continued: ep-cases-dx.js reached its size limit, so later
 * strips live here under the same contract (designed synthetic timings,
 * calipers measured from the events, teachingNumbers equal to the measured
 * values, every strip on an existing case and section; text in
 * ep-case-text-dx.js under the same ids). ep-cases-dx.js appends DX2_DEFS to
 * DX_DEFS, so ep-cases.js registers them with the rest.
 */
import { merge, onlyChannels } from './ep-beats.js';
import { ref, cal } from './ep-caliper.js';
import { AP_MAP_LABELS, PRE_DELTA, PRE_SEQ, preexcitedPacedBeat } from './ap-ablation-recordings.js';

const DEFS = [];
const define = (def) => { DEFS.push(def); return def.id; };
const label = (tr, en = tr) => ({ tr, en });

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

/** Recording definitions of the continued handbook strips (appended to DX_DEFS by ep-cases-dx.js). */
export const DX2_DEFS = DEFS;
