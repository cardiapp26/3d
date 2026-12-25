// Bedside axes of the physical examination that are independent of the
// maneuver: breathing, posture and the chest piece. composePhysio adds them to
// a maneuver (exam-physiology.js) so they can be combined, e.g. left lateral
// after exercise. Pure, no DOM access.

import { MANEUVERS, physiologyOf } from './exam-physiology.js';

const axis = (id, en, tr, delta = {}) => Object.freeze({ id, label: Object.freeze({ en, tr }), delta: Object.freeze(delta) });

// Held breaths and the left lateral position reuse the maneuver of the same
// name, so each magnitude is written once. `normal` is tidal breathing.
export const RESPIRATIONS = Object.freeze({
  normal: axis('normal', 'Normal breathing', 'Normal solunum'),
  'exp-hold': axis('exp-hold', 'Held expiration', 'Ekspiryumda tutma', physiologyOf('expiration')),
  'insp-hold': axis('insp-hold', 'Held inspiration', 'İnspiryumda tutma', physiologyOf('inspiration'))
});

// baseProximity: how close the base of the heart is to the chest wall. Only
// positions set it; like proximity it is a relative teaching weight.
export const POSITIONS = Object.freeze({
  supine: axis('supine', 'Supine', 'Sırtüstü'),
  'left-lateral': axis('left-lateral', 'Left lateral decubitus', 'Sol lateral dekübit', physiologyOf('left_lateral')),
  'sitting-forward': axis('sitting-forward', 'Sitting, leaning forward', 'Oturur, öne eğilmiş', { baseProximity: 1 })
});

// The chest piece changes what is audible, not the physiology.
export const CHEST_PIECES = Object.freeze({
  diaphragm: axis('diaphragm', 'Diaphragm', 'Diyafram'),
  bell: axis('bell', 'Bell', 'Çan')
});

// Maneuvers that themselves fix the breathing or the posture. The axis then
// returns to its default, so the effect is neither counted twice nor combined
// with a state the patient cannot be in.
const FIXES_RESPIRATION = new Set(['inspiration', 'expiration', 'valsalva_strain', 'valsalva_release']);
const FIXES_POSITION = new Set(['left_lateral', 'stand', 'squat', 'leg_raise']);

const addDeltas = (...deltas) => {
  const keys = new Set(deltas.flatMap(d => Object.keys(d)));
  return Object.fromEntries([...keys].map(key => [key, deltas.reduce((sum, d) => sum + (d[key] || 0), 0)]));
};

/**
 * Physiologic state of a maneuver combined with breathing and posture. Every
 * term is linear in the determinants, so the derived lvSize adds up as well.
 * @returns {{ physio: object, respiration: string, position: string, overridden: string[] }}
 *   the effective axes, and the names of the axes the maneuver replaced
 */
export function composePhysio({ maneuverId = 'rest', level = 1, respiration = 'normal', position = 'supine' } = {}) {
  const effRespiration = FIXES_RESPIRATION.has(maneuverId) || !RESPIRATIONS[respiration] ? 'normal' : respiration;
  const effPosition = FIXES_POSITION.has(maneuverId) || !POSITIONS[position] ? 'supine' : position;
  const overridden = [
    ...(RESPIRATIONS[respiration] && effRespiration !== respiration ? ['respiration'] : []),
    ...(POSITIONS[position] && effPosition !== position ? ['position'] : [])
  ];
  const maneuver = physiologyOf(MANEUVERS[maneuverId] ? maneuverId : 'rest', level);
  return {
    physio: addDeltas(maneuver, RESPIRATIONS[effRespiration].delta, POSITIONS[effPosition].delta),
    respiration: effRespiration,
    position: effPosition,
    overridden
  };
}
