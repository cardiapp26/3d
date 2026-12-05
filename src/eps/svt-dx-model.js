// SVT diagnostic algorithm model (svt-dx-panel.js): each finding of the
// narrow QRS tachycardia work-up removes (excludes) or supports (favors)
// mechanisms. The rules follow the Kardiyopedi SVT lecture series: the five
// "excluding and diagnosing" EP findings, the RP/PR split, the response to
// carotid massage or adenosine, and the P wave morphology. Nothing here is
// a patient-level decision aid: it teaches which finding closes which door.

export const MECHANISMS = Object.freeze(['avnrtTyp', 'avnrtAtyp', 'avrt', 'avrtSlow', 'at', 'sinusTach', 'snrt', 'flutter', 'jet', 'fascVt']);
/**
 * Outside the SVT list (handbook ch. 9, p. 234-235): a rare VT that mimics
 * SVT. It joins the candidates only when a finding favors it (His absent,
 * after the V or with an HV shorter than sinus); otherwise it stays 'outside'.
 */
export const OUTSIDE = Object.freeze(['fascVt']);
/** The narrow QRS (SVT) candidate list. */
export const LISTED = Object.freeze(MECHANISMS.filter((id) => !OUTSIDE.includes(id)));

const AVNRT = ['avnrtTyp', 'avnrtAtyp'];
const AVRT = ['avrt', 'avrtSlow'];
const SINUS = ['sinusTach', 'snrt'];
const ATRIAL = ['at', ...SINUS, 'flutter'];
const without = (list, keep) => list.filter((id) => !keep.includes(id));
// Junctional ectopic tachycardia (Handbook 6.4E, ch. 9 p. 234-235): an automatic focus in the AV
// node excites the His-Purkinje system from above; it conducts to the atria intermittently or not at
// all (so usually V >= A) and activates them concentrically, retrogradely. Figure 9c gives it no
// AV dissociation footnote: A > V needs block below the focus (as in AVNRT with 2:1 infra-His
// block), rare, so A > V leaves it open (teaching inference).
const JET = ['jet'];

/**
 * Finding groups, in reading order. `step` is the stage of the work-up:
 * 'ecg' (surface ECG), 'drug' (carotid massage / adenosine), 'ep' (EP study).
 * Each option: { excludes, favors } mechanism ids.
 */
export const GROUPS = Object.freeze([
  { id: 'av', step: 'ecg', options: {
    oneToOne: {},
    aMoreV: { excludes: AVRT },
    // Handbook 6.4C-E: as a rule atria dissociated from the tachycardia mean neither AVNRT nor AVRT
    // (AVNRT with upper common pathway block is extremely rare, so it stays possible, not favored).
    vMoreA: { excludes: [...AVRT, ...ATRIAL], favors: JET }
  } },
  { id: 'pseudo', step: 'ecg', options: {
    present: { favors: ['avnrtTyp'] },
    absent: {}
  } },
  { id: 'rp', step: 'ecg', options: {
    short: { excludes: ['avnrtAtyp', 'avrtSlow'] },
    long: { excludes: ['avnrtTyp', 'avrt'] }
  } },
  { id: 'va', step: 'ep', options: {
    lt70: { excludes: [...AVRT, 'avnrtAtyp'] },
    gt70: { excludes: ['avnrtTyp'] }
  } },
  { id: 'adeno', step: 'drug', options: {
    terminatesP: { excludes: ATRIAL },
    terminatesQRS: {},
    blockPersists: { excludes: AVRT }
  } },
  { id: 'waves', step: 'drug', requires: { adeno: 'blockPersists' }, options: {
    sawtooth: { excludes: without(MECHANISMS, ['flutter']) },
    // Handbook ch. 3: an isoelectric baseline argues against typical saw-tooth flutter
    // but does not exclude a macroreentrant (atypical) flutter, so it only favors AT/SNRT.
    isoelectric: { favors: ['at', ...SINUS] }
  } },
  { id: 'pwave', step: 'drug', options: {
    negInferior: { excludes: SINUS },
    differs: { excludes: SINUS, favors: ['at'] },
    sinusLike: { excludes: [...AVNRT, ...AVRT, ...JET], favors: SINUS }
  } },
  { id: 'activation', step: 'ep', options: {
    superiorInferior: { excludes: [...AVNRT, ...AVRT, ...JET] },
    // Handbook ch. 9 (Fig 9c): concentric narrow = AT near the node, AVNRT, septal AVRT;
    // eccentric narrow = AT or AVRT only; junctional tachycardia is concentric. Sinus mechanisms start high in the HRA.
    concentric: { excludes: [...SINUS, 'flutter'] },
    eccentric: { excludes: [...AVNRT, ...SINUS, 'flutter', ...JET] }
  } },
  { id: 'his', step: 'ep', options: {
    hvSinus: {},
    hvShort: { excludes: LISTED, favors: OUTSIDE }
  } },
  // A junctional focus survives atria running on their own (dissociated): JET stays (Handbook 6.4E).
  { id: 'aaPr', step: 'ep', options: {
    aaConstRpVariable: { excludes: [...AVNRT, ...AVRT] }
  } },
  // Handbook 6.5: if bundle branch block lengthens the VA (from the QRS onset) or the cycle
  // length, that bundle and an ipsilateral pathway are in the circuit. Free wall pathways
  // usually rise by 50 ms or more (Kerr: 35 ms); a slight rise points to a septal pathway
  // (anteroseptal with RBBB, posteroseptal with LBBB), but it still proves participation.
  { id: 'bbb', step: 'ep', options: {
    vaPlus30: { excludes: [...AVNRT, ...ATRIAL, ...JET], favors: AVRT },
    vaSlight: { excludes: [...AVNRT, ...ATRIAL, ...JET], favors: AVRT },
    noChange: {}
  } },
  // Handbook 6.1 (Tracings 6.1a-c): the mode of onset is often the most important clue.
  // Typical AVNRT needs a critical AH prolongation (fast pathway block, slow pathway
  // conduction); AVRT starts when a beat blocks in the pathway and returns over it; AT
  // starts with a trivial, rate-related AH increase and a first P' unlike the sinus P.
  // Onset without obvious AH prolongation makes AVNRT and AVRT very unlikely. A first P' conducted
  // with an AH is an atrial onset; junctional focus beats have no AH (teaching inference from 6.4E).
  { id: 'onset', step: 'ep', options: {
    ahJump: { favors: ['avnrtTyp'] },
    apBlock: { favors: AVRT },
    noAhJump: { excludes: [...AVNRT, ...AVRT, ...SINUS, ...JET], favors: ['at'] }
  } },
  // Handbook 6.2: AV node-dependent tachycardias usually end with an A (nodal block);
  // AT with 1:1 conduction usually ends with a conducted V. A V last does not separate:
  // pathway block in AVRT and retrograde nodal block in AVNRT also end with a V.
  { id: 'ending', step: 'ep', options: {
    nonPrematureA: { excludes: ATRIAL },
    qrs: {}
  } }
]);

export const GROUP_IDS = Object.freeze(GROUPS.map((g) => g.id));
export const optionIds = (groupId) => Object.keys(GROUPS.find((g) => g.id === groupId)?.options ?? {});

/** A group is open once the findings it requires are chosen. */
export function groupEnabled(group, selection = {}) {
  return Object.entries(group.requires ?? {}).every(([id, option]) => selection[id] === option);
}

/**
 * Selection: { groupId: optionId }. Returns every mechanism with its status
 * ('possible' | 'favored' | 'excluded' | 'outside': not yet in the SVT list)
 * and the reasons ({ group, option }),
 * the list of survivors, and `conflict` when the findings exclude everything
 * (an inconsistent set of findings, or a rhythm outside this list).
 */
export function evaluate(selection = {}) {
  const status = new Map(MECHANISMS.map((id) => [id, { id, status: 'possible', excludedBy: [], favoredBy: [] }]));
  for (const group of GROUPS) {
    const option = selection[group.id];
    if (!option || !groupEnabled(group, selection)) continue;
    const effect = group.options[option];
    if (!effect) continue;
    for (const id of effect.excludes ?? []) status.get(id).excludedBy.push({ group: group.id, option });
    for (const id of effect.favors ?? []) status.get(id).favoredBy.push({ group: group.id, option });
  }
  const mechanisms = [...status.values()].map((m) => ({
    ...m,
    status: m.excludedBy.length ? 'excluded' : m.favoredBy.length ? 'favored' : OUTSIDE.includes(m.id) ? 'outside' : 'possible'
  }));
  const remaining = mechanisms.filter((m) => m.status === 'possible' || m.status === 'favored').map((m) => m.id);
  return { mechanisms, remaining, conflict: remaining.length === 0, single: remaining.length === 1 ? remaining[0] : null };
}
