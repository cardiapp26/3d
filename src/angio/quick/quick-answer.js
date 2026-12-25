// Draft answer of the quiz: pure reducers over an immutable draft. No DOM.
// A draft is either "no significant lesion" or one or two slots, each with a segment and a grade.

import { GRADE_BUCKETS } from './quick-data.js';

/** Most lesions an answer can report. */
export const MAX_SLOTS = 2;

const emptySlot = () => Object.freeze({ vesselId: null, grade: null });

/** Empty draft. */
export const EMPTY_DRAFT = Object.freeze({ none: false, slots: Object.freeze([emptySlot()]), active: 0 });

const freezeSlots = slots => Object.freeze(slots.map(s => Object.freeze({ ...s })));
const withSlot = (draft, patch) => Object.freeze({
  ...draft, none: false, slots: freezeSlots(draft.slots.map((s, i) => (i === draft.active ? { ...s, ...patch } : s)))
});

/**
 * Toggles "no significant lesion" (turning it on clears the slots).
 * @param {object} draft
 * @returns {object}
 */
export const toggleNone = draft => (draft.none ? EMPTY_DRAFT : Object.freeze({ ...EMPTY_DRAFT, none: true }));

/**
 * Sets the segment of the active slot; a segment already used by the other slot is ignored.
 * @param {object} draft
 * @param {string} vesselId
 * @returns {object}
 */
export function pickSegment(draft, vesselId) {
  if (draft.slots.some((s, i) => i !== draft.active && s.vesselId === vesselId)) return draft;
  return withSlot(draft, { vesselId });
}

/**
 * Sets the grade of the active slot.
 * @param {object} draft
 * @param {number} grade one of GRADE_BUCKETS
 * @returns {object}
 */
export const pickGrade = (draft, grade) => (GRADE_BUCKETS.includes(grade) ? withSlot(draft, { grade }) : draft);

/** Opens a second slot (at most MAX_SLOTS) and makes it active. */
export function addSlot(draft) {
  if (draft.none || draft.slots.length >= MAX_SLOTS) return draft;
  return Object.freeze({ ...draft, slots: freezeSlots([...draft.slots, emptySlot()]), active: draft.slots.length });
}

/** Removes a slot (the last remaining slot is emptied instead). */
export function removeSlot(draft, index) {
  if (draft.slots.length <= 1) return EMPTY_DRAFT;
  const slots = draft.slots.filter((_, i) => i !== index);
  return Object.freeze({ ...draft, slots: freezeSlots(slots), active: Math.min(draft.active, slots.length - 1) });
}

/** Makes a slot the active one. */
export const activateSlot = (draft, index) => (index >= 0 && index < draft.slots.length ? Object.freeze({ ...draft, active: index }) : draft);

const slotDone = s => Boolean(s.vesselId) && s.grade !== null;

/**
 * Can the answer be checked: "none", or every opened slot complete.
 * @param {object} draft
 * @returns {boolean}
 */
export const isComplete = draft => draft.none || (draft.slots.length > 0 && draft.slots.every(slotDone));

/**
 * Answer in the shape quick-score.js reads.
 * @param {object} draft a complete draft
 * @returns {{answeredNone:boolean, findings:{vesselId:string, grade:number}[]}}
 */
export function toAnswer(draft) {
  if (draft.none) return { answeredNone: true, findings: [] };
  return { answeredNone: false, findings: draft.slots.filter(slotDone).map(s => ({ vesselId: s.vesselId, grade: s.grade })) };
}
