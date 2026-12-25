// One state of the physical examination: lesion, listening area, chest piece,
// breathing, posture and maneuver in; physiology, murmur, heart sounds, S2
// split, pulse and blood pressure out. The panel, the sound and the strips are meant to read only this,
// so they change together. Pure and deterministic, no DOM access.
//
// The listening site and the chest piece change only what is heard (gain and
// audible), not the physiology, the grade or the envelope. All magnitudes are
// teaching weights, not measurements. The S2 split values await expert review.

import { areaGain, murmurAudibility, soundAudibility } from './exam-audibility.js';
import { CHEST_PIECES, POSITIONS, RESPIRATIONS, composePhysio } from './exam-bedside.js';
import { phaseToTime } from './cardiac-cycle.js';
import { FINDINGS, LISTENING_SITES, respondTo } from './exam-findings.js';
import { heartSoundEvents, murmurEnvelope } from './exam-phono.js';
import { linksFor } from './exam-lesion-links.js';
import { MANEUVERS } from './exam-physiology.js';
import { pulseState } from './exam-pulse.js';

const DEFAULT_BPM = 72;
const BPM_RANGE = [30, 200];        // the range of the cardiac clock (cardiac-cycle.js)
const SINGLE_S2_MS = 0.5;           // numerical zero, not a hearing threshold

/** Resolve the raw input: defaults for missing fields, defaults plus a warning for invalid ones. */
function resolveInput(raw) {
  const warnings = [];
  const invalid = axis => warnings.push(Object.freeze({ axis, code: 'invalid' }));
  const pick = (axis, table, fallback) => {
    const value = raw[axis];
    if (value === undefined) return fallback;
    if (Object.hasOwn(table, value)) return value;
    invalid(axis);
    return fallback;
  };
  const number = (axis, fallback, valid) => {
    const value = raw[axis];
    if (value === undefined) return fallback;
    if (Number.isFinite(value) && valid(value)) return value;
    invalid(axis);
    return fallback;
  };
  const lesionId = pick('lesionId', FINDINGS, 'normal');
  const bpm = number('bpm', DEFAULT_BPM, v => v > 0);
  return {
    warnings,
    input: {
      lesionId,
      areaId: pick('areaId', LISTENING_SITES, FINDINGS[lesionId].area),
      piece: pick('piece', CHEST_PIECES, 'diaphragm'),
      position: pick('position', POSITIONS, 'supine'),
      respiration: pick('respiration', RESPIRATIONS, 'normal'),
      maneuverId: pick('maneuverId', MANEUVERS, 'rest'),
      level: Math.max(0, Math.min(1, number('level', 1, () => true))),
      bpm: Math.max(BPM_RANGE[0], Math.min(BPM_RANGE[1], bpm)),
      rhythm: raw.rhythm || 'sinus'
    }
  };
}

const splitOf = events => {
  const at = label => events.find(event => event.label === label).u;
  return at('P2') - at('A2');
};

/**
 * Heart sounds with an S2 split that also narrows. heartSoundEvents only
 * widens the split as right-sided return rises; below rest the same slope is
 * mirrored, down to a single S2.
 */
function soundsWithSplit(lesionId, physio, options) {
  const events = heartSoundEvents(lesionId, physio, options);
  if (physio.rightReturn >= 0) return events;
  const mirrored = heartSoundEvents(lesionId, { ...physio, rightReturn: -physio.rightReturn }, options);
  const split = Math.max(0, 2 * splitOf(events) - splitOf(mirrored));
  const a2 = events.find(event => event.label === 'A2').u;
  return events.map(event => (event.label === 'P2' ? { ...event, u: a2 + split } : event));
}

function s2State(events, bpm) {
  const at = label => phaseToTime(events.find(event => event.label === label).u, bpm);
  const splitMs = (at('P2') - at('A2')) * (60000 / bpm);
  return { splitMs, order: splitMs < SINGLE_S2_MS ? 'single' : 'A2P2' };
}

/**
 * @param {{ lesionId?: string, areaId?: string, piece?: string, position?: string, respiration?: string,
 *   maneuverId?: string, level?: number, bpm?: number, rhythm?: string }} raw
 * @returns {object} frozen { input, physio, murmur, areaGain, sounds, s2, vitals, carotid, links, warnings }. `input` holds the
 *   effective values; `grade` and `envelope` are the murmur at its source, `gain` (0..1) and `audible` what
 *   reaches the ear at this site with this chest piece; `areaGain` is the murmur gain of every site;
 *   `vitals` and `carotid` are the pulse (exam-pulse.js), `links` the lesion's scenarios in other modules;
 *   `warnings` lists { axis, code } with code 'invalid' or 'overridden' (replaced by the maneuver).
 */
export function examState(raw = {}) {
  const { input, warnings } = resolveInput(raw);
  const { lesionId, areaId, piece, maneuverId, level, bpm, rhythm } = input;
  const { overridden, physio: composed, respiration, position } = composePhysio({
    maneuverId, level, respiration: input.respiration, position: input.position
  });
  const physio = Object.freeze(composed);
  const { score, direction, grade, lvotGradient, clickPhase } = respondTo(lesionId, physio);
  const events = soundsWithSplit(lesionId, physio, { rhythm });
  return Object.freeze({
    input: Object.freeze({ ...input, respiration, position }),
    physio,
    murmur: Object.freeze({
      score, direction, grade, lvotGradient, clickPhase,
      ...murmurAudibility(lesionId, grade, areaId, piece),
      envelope: u => murmurEnvelope(lesionId, u, physio, { rhythm })
    }),
    areaGain: Object.freeze(Object.fromEntries(Object.keys(LISTENING_SITES).map(id => [id, areaGain(lesionId, id)]))),
    sounds: Object.freeze(events.map(event => Object.freeze({ ...event, ...soundAudibility(event, areaId, piece) }))),
    s2: Object.freeze(s2State(events, bpm)),
    ...pulseState(lesionId, physio, { bpm }),
    links: linksFor(lesionId),
    warnings: Object.freeze([...warnings, ...overridden.map(axis => Object.freeze({ axis, code: 'overridden' }))])
  });
}
