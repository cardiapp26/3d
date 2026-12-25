// What reaches the ear at a listening site through a chest piece: a 0..1 gain
// for murmurs and for each heart sound. It never changes the physiology or the
// Levine grade of the lesion, only what is heard. Pure, no DOM access.
//
// All gains are teaching weights without a source; expert review is pending.

import { FINDINGS, LISTENING_SITES } from './exam-findings.js';

const RADIATED_GAIN = 0.7;          // a site the murmur radiates to
const NEIGHBOR_GAIN = 0.4;          // next to the best site, no named radiation
const MISMATCH_GAIN = 0.5;          // the other chest piece suits this pitch
const MIN_HEARD_GRADE = 1;          // below Levine grade 1 nothing is heard
const MIN_HEARD_AMP = 0.15;         // same idea for heart sounds (relative loudness)

// Adjacent areas of the precordium. The carotids and the axilla are reached
// only by named radiation (radiatesTo), never by being close.
const NEIGHBORS = Object.freeze({
  aortic: ['pulmonic', 'erb'],
  pulmonic: ['aortic', 'erb'],
  erb: ['aortic', 'pulmonic', 'tricuspid'],
  tricuspid: ['erb', 'mitral'],
  mitral: ['tricuspid']
});

// Chest piece each murmur pitch needs; pitches not listed pass through both.
const PITCH_PIECE = Object.freeze({ low: 'bell', high: 'diaphragm' });

// Heart sounds: the chest piece they need (S1 is heard with both) and how well
// each site carries them; a missing site carries nothing. S3 and S4 are the
// left-sided ones, the only kind in the findings table.
const SOUND_SITES = Object.freeze({
  S1: { gain: { aortic: 0.6, pulmonic: 0.6, erb: 0.8, tricuspid: 0.9, mitral: 1, axilla: 0.5, carotid: 0.4 } },
  A2: { piece: 'diaphragm', gain: { aortic: 1, pulmonic: 0.9, erb: 0.9, tricuspid: 0.7, mitral: 0.7, axilla: 0.4, carotid: 0.6 } },
  P2: { piece: 'diaphragm', gain: { pulmonic: 1, erb: 0.6, tricuspid: 0.4, aortic: 0.3, mitral: 0.2 } },
  S3: { piece: 'bell', gain: { mitral: 1, tricuspid: 0.4 } },
  S4: { piece: 'bell', gain: { mitral: 1, tricuspid: 0.4 } },
  OS: { piece: 'diaphragm', gain: { mitral: 1, tricuspid: 0.8, erb: 0.6, pulmonic: 0.3, aortic: 0.3 } },
  C: { piece: 'diaphragm', gain: { mitral: 1, tricuspid: 0.7, erb: 0.4 } },
  EC: { piece: 'diaphragm', gain: { pulmonic: 1, erb: 0.6, aortic: 0.3, tricuspid: 0.3 } },
  K: { piece: 'diaphragm', gain: { tricuspid: 1, mitral: 0.9, erb: 0.5 } }
});

function requireSite(siteId) {
  if (!Object.hasOwn(LISTENING_SITES, siteId)) throw new RangeError(`Unknown listening site: ${siteId}`);
}

const pieceFactor = (needed, piece) => {
  if (piece !== 'bell' && piece !== 'diaphragm') throw new RangeError(`Unknown chest piece: ${piece}`);
  return !needed || needed === piece ? 1 : MISMATCH_GAIN;
};

/** How well a finding's murmur reaches a listening site (0..1, 1 at its own area). */
export function areaGain(findingId, siteId) {
  const finding = FINDINGS[findingId];
  if (!finding) throw new RangeError(`Unknown finding: ${findingId}`);
  requireSite(siteId);
  if (siteId === finding.area) return 1;
  if (finding.localized) return 0;
  if (finding.radiatesTo?.includes(siteId)) return RADIATED_GAIN;
  return NEIGHBORS[finding.area].includes(siteId) ? NEIGHBOR_GAIN : 0;
}

/** How well a chest piece passes a murmur of this pitch (0..1). */
export const pieceGain = (pitch, piece) => pieceFactor(PITCH_PIECE[pitch], piece);

/** Murmur as heard: combined gain, and whether grade times gain reaches Levine grade 1. */
export function murmurAudibility(findingId, grade, siteId, piece) {
  const gain = areaGain(findingId, siteId) * pieceGain(FINDINGS[findingId].pitch, piece);
  return { gain, audible: grade * gain >= MIN_HEARD_GRADE };
}

/** One heart sound event (exam-phono.js) as heard. */
export function soundAudibility({ label, amp }, siteId, piece) {
  requireSite(siteId);
  const sound = SOUND_SITES[label];
  if (!sound) throw new RangeError(`Unknown heart sound: ${label}`);
  const gain = (sound.gain[siteId] || 0) * pieceFactor(sound.piece, piece);
  return { gain, audible: amp * gain >= MIN_HEARD_AMP };
}
