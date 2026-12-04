// Wide QRS tachycardia algorithm model (wct-dx-panel.js), after the handbook's
// Figure 9c (ch. 9, p. 234-235) and the "Is it VT?" rules (Handbook 7.3A, p. 159).
// Wide QRS (>120 ms) has three branches: SVT with aberrant conduction (the narrow
// QRS list, read by atrial activation), pre-excited tachycardia (accessory pathway
// in the circuit or a bystander) and VT. Each finding excludes, favors or (Fig 9c
// dagger) makes certain a mechanism. A teaching tool, not a patient decision aid.

/** Candidates by Fig 9c branch; the pre-excited branch split as the figure does. */
export const FAMILIES = Object.freeze({
  aberrant: Object.freeze(['atAb', 'avnrtAb', 'avrtAb', 'jtAb']),
  circuit: Object.freeze(['antidromic', 'p2p', 'nvnf']),
  bystander: Object.freeze(['atByst', 'avnrtByst']),
  vt: Object.freeze(['vt'])
});
export const FAMILY_IDS = Object.freeze(Object.keys(FAMILIES));
export const MECHANISMS = Object.freeze(FAMILY_IDS.flatMap((f) => FAMILIES[f]));
export const familyOf = (id) => FAMILY_IDS.find((f) => FAMILIES[f].includes(id)) ?? null;

/**
 * Fig 9c footnote marks as printed: '*' very likely if AV dissociation (atrial
 * tachycardia), '**' impossible if AV dissociation (accessory pathway or ventricle
 * obligatory), '†' certain if VA dissociation (VT). AVNRT and junctional
 * tachycardia carry no mark.
 */
export const FOOTNOTES = Object.freeze({ atAb: '*', avrtAb: '**', antidromic: '**', p2p: '**', nvnf: '**', atByst: '*', vt: '†' });
const marked = (mark) => MECHANISMS.filter((id) => FOOTNOTES[id] === mark);
export const VERY_LIKELY = Object.freeze(marked('*'));
export const IMPOSSIBLE = Object.freeze(marked('**'));
export const CERTAIN = Object.freeze(marked('†'));

/**
 * Fig 9c activation boxes (with the wide QRS lists of p. 234). Concentric: AT near
 * the AV node, AVNRT, septal AVRT and junctional tachycardia with aberrancy; antidromic,
 * pathway-to-pathway and nodoventricular/nodofascicular reentry; bystander AT and
 * AVNRT; VT with VA conduction. Eccentric: AT or AVRT with aberrancy, pathway-to-pathway
 * reentry, bystander AT, VT.
 */
export const ACTIVATION = Object.freeze({
  concentric: MECHANISMS,
  eccentric: Object.freeze(['atAb', 'avrtAb', 'p2p', 'atByst', 'vt'])
});

const PREEXCITED = [...FAMILIES.circuit, ...FAMILIES.bystander];
const ATRIAL = ['atAb', 'atByst'];
const without = (list, keep) => list.filter((id) => !keep.includes(id));

/**
 * Finding groups in reading order (Handbook 9.1: the surface ECG first, then the
 * intracardiac records, then maneuvers). Each option: { excludes, favors, certain }.
 */
export const GROUPS = Object.freeze([
  { id: 'qrs', step: 'ecg', options: {
    // Handbook 7.3A: aberrancy is usually a typical bundle branch block; atypical QRS supports VT (not proof).
    typicalBbb: { favors: FAMILIES.aberrant },
    // Handbook 6.8B: a QRS like the pre-excited sinus QRS is the clue to bystander pre-excitation.
    sinusPreexcited: { favors: FAMILIES.bystander },
    // Handbook 6.8C: antidromic AVRT is fully pre-excited; the antegrade limb is a pathway in the
    // other in-circuit forms too (teaching inference).
    fullyPreexcited: { favors: FAMILIES.circuit },
    atypical: { favors: ['vt'] }
  } },
  { id: 'av', step: 'ep', options: {
    // 1:1 VA conduction does not exclude VT (Fig 9c: VT with VA conduction is concentric).
    oneToOne: {},
    aMoreV: { excludes: IMPOSSIBLE, favors: VERY_LIKELY },
    // A bystander pathway needs an atrial beat before every V (teaching inference); the
    // unmarked AVNRT (upper common pathway block, 6.4C) and junctional tachycardia (6.4E) stay as rare exceptions.
    vMoreA: { excludes: [...IMPOSSIBLE, ...ATRIAL, 'avnrtByst'], certain: CERTAIN }
  } },
  { id: 'activation', step: 'ep', options: {
    concentric: { excludes: without(MECHANISMS, ACTIVATION.concentric) },
    eccentric: { excludes: without(MECHANISMS, ACTIVATION.eccentric) }
  } },
  { id: 'his', step: 'ep', options: {
    // Handbook Fig 9b (p. 232): His before every QRS with a normal HV rules out VT "for all
    // practical purposes"; pre-excitation shortens the HV. Bundle branch reentry is the exception (7.4D).
    hvSinus: { excludes: [...PREEXCITED, 'vt'] },
    // Handbook p. 234: absent H or short HV means VT, pre-excitation or an inappropriate His recording site.
    hvShort: { favors: ['vt', ...PREEXCITED] },
    hvShortVerified: { excludes: FAMILIES.aberrant, favors: ['vt', ...PREEXCITED] }
  } },
  // Handbook 7.3A: the three supportive clues; none is proof.
  { id: 'induction', step: 'maneuver', options: {
    ventricleOnly: { favors: ['vt'] },
    atrium: {}
  } },
  { id: 'adeno', step: 'maneuver', options: {
    noResponse: { favors: ['vt'] },
    // Handbook 7.4B: RVOT VT terminating with adenosine is the rule.
    terminates: {},
    // Handbook p. 233 and 6.8B: AV block with the tachycardia continuing dissociates the ventricles.
    avBlock: { excludes: ['vt', ...IMPOSSIBLE], favors: VERY_LIKELY }
  } },
  { id: 'dissoc', step: 'maneuver', options: {
    // Handbook 7.3A: atria dissociated by pacing, tachycardia unaffected: VT, with rare exceptions
    // (junctional tachycardia is unaffected by atrial pacing, 6.4E).
    atria: { excludes: [...IMPOSSIBLE, ...ATRIAL, 'avnrtByst'], certain: CERTAIN },
    // Handbook 6.8B and 6.4D: ventricles dissociated from the tachycardia exclude VT and ventricular participation.
    ventricles: { excludes: ['vt', ...IMPOSSIBLE] }
  } }
]);

export const GROUP_IDS = Object.freeze(GROUPS.map((g) => g.id));
export const optionIds = (groupId) => Object.keys(GROUPS.find((g) => g.id === groupId)?.options ?? {});

const reasonsFor = (selection, kind) => GROUPS.flatMap((group) => {
  const option = selection[group.id];
  const ids = option ? group.options[option]?.[kind] ?? [] : [];
  return ids.map((id) => ({ id, group: group.id, option }));
});
const pick = (refs, id) => refs.filter((r) => r.id === id).map(({ group, option }) => ({ group, option }));

/**
 * Selection: { groupId: optionId }. Status per mechanism: 'certain' (Fig 9c dagger; it
 * outweighs an exclusion, e.g. bundle branch reentry with a His before every V),
 * 'excluded', 'favored' or 'possible'. Returns the mechanisms with their reasons, the
 * survivors, `certain` (the proven mechanism or null) and `conflict` when nothing survives.
 */
export function evaluate(selection = {}) {
  const [ex, fav, cert] = ['excludes', 'favors', 'certain'].map((kind) => reasonsFor(selection, kind));
  const mechanisms = MECHANISMS.map((id) => {
    const excludedBy = pick(ex, id);
    const favoredBy = pick(fav, id);
    const certainBy = pick(cert, id);
    const status = certainBy.length ? 'certain' : excludedBy.length ? 'excluded' : favoredBy.length ? 'favored' : 'possible';
    return { id, family: familyOf(id), status, excludedBy, favoredBy, certainBy };
  });
  const remaining = mechanisms.filter((m) => m.status !== 'excluded').map((m) => m.id);
  const certain = mechanisms.find((m) => m.status === 'certain') ?? null;
  return {
    mechanisms,
    remaining,
    certain: certain?.id ?? null,
    overridden: Boolean(certain?.excludedBy.length),
    conflict: remaining.length === 0,
    single: remaining.length === 1 ? remaining[0] : null
  };
}
