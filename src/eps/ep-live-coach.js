/*
 * Teaching coach of the live EP laboratory: reads what just happened (a
 * decremental extrastimulus run, a drug given or stopped, a run after slow
 * pathway ablation, a gap in conduction) and returns notes
 * that name the finding and the next step, as an attending would at the
 * console. Pure functions; the wording lives in ep-live-text.js (coach) and
 * the panel keeps the last notes. Teaching heuristics on the designed model,
 * not a diagnostic rule.
 */

export const COACH_MAX = 5;
const NODAL = new Set(['avn-fast', 'avn-slow']);
const SP_EFFECTS = new Set(['sp', 'sp-modified']);   // ep-live-model.js lesion effects of slow pathway RF
const SYNC_MARGIN_MS = 40;   // a drive cycle this close to the sinus cycle competes with it
// Teaching values (the handbook gives no numbers): a concentric return this much longer than the first
// concentric VA reads as late (Handbook 5.2C); an initiating AH this much longer than the AH at the
// longest coupling of the run reads as obvious prolongation (Handbook 6.1; AT adds only a few ms).
const LATE_VA_MS = 40;
const OBVIOUS_AH_MS = 20;

/** Which drug to try next for a weak retrograde limb, or null when both are on. */
const nextDrug = (drugs = {}) => (!drugs.iso ? 'iso' : !drugs.atropine ? 'atropine' : null);

/**
 * AH of the extrastimulus that started a tachycardia in an atrial run (Handbook 6.1), against the first
 * AH of the run (its longest coupling): ah, ref, refCoupling, rise and obvious. Null for a ventricular
 * run and for an induction on the first drive (the train itself may have started it, as in focal AT).
 */
function onsetAh(rows) {
  const i = rows.findIndex((r) => r.sustained);
  const row = rows[i];
  const ref = i > 0 ? rows.slice(0, i).find((r) => r.capture && r.ah != null) : null;
  if (!ref || row.ventricular || row.ah == null) return null;
  const rise = row.ah - ref.ah;
  return { ah: row.ah, ref: ref.ah, refCoupling: ref.coupling, rise, obvious: rise >= OBVIOUS_AH_MS };
}

/**
 * Loss of pre-excitation on the extrastimulus that started a tachycardia (Handbook 5.4): the delta was
 * there on the drive before (lastAt) and gone on this one (lostAt), so the S2 blocked antegradely in the
 * pathway, went down the node and came back up the pathway. Null otherwise; needs rows from markJumps.
 */
function deltaOnset(rows) {
  const i = rows.findIndex((r) => r.sustained);
  if (i < 1 || !rows[i].deltaLost) return null;
  return { lostAt: rows[i].coupling, lastAt: rows[i - 1].coupling };
}

/**
 * Retrograde sequence segments of an RV run (summarizeProgrammed sequence) with the concentric returns
 * marked late against the first concentric VA (Handbook 5.2A-C); null without a change of sequence.
 */
function sequenceNote(sum) {
  const segs = sum.sequence || [];
  if (segs.length < 2) return null;
  const baseVa = segs.find((s) => s.seq === 'concentric')?.va ?? null;
  const segments = segs.map((s, i) => ({ ...s, late: i > 0 && s.seq === 'concentric' && baseVa != null && s.va != null && s.va - baseVa >= LATE_VA_MS }));
  return { key: 'vaSequence', segments, baseVa, label: sum.label, vaBlock: sum.vaBlock };
}

/**
 * Atrial run after a slow pathway lesion without echo or induction (Handbook 8.3C): 'postAblationSmooth'
 * (no jump; AV nodal block at `block`, to compare with the pre-ablation jump) or 'postAblationResidual'
 * (residual jump; acceptable once non-inducible on isoproterenol: onIso). Null otherwise.
 */
function postAblation(sum, lesions, drugs) {
  if (!lesions.some((l) => l.target === 'slow-pathway' && SP_EFFECTS.has(l.effect)) || sum.echo != null) return null;
  const common = { label: sum.label, block: sum.nodeErp, onIso: Boolean(drugs.iso) };
  return sum.jump != null ? { key: 'postAblationResidual', coupling: sum.jump, ...common } : { key: 'postAblationSmooth', ...common };
}

/**
 * Notes after a programmed run.
 * @param {object[]} rows drive readouts (ep-live-stim.js analyzeDrive, marked by markJumps)
 * @param {object} sum summarizeProgrammed(rows)
 * @param {{ drugs?: object, s1?: number, sinusCl?: number, lesions?: object[] }} ctx lesions: heart.lesions()
 * @returns {{ key: string }[]}
 */
export function notesAfterRun(rows, sum, { drugs = {}, s1 = null, sinusCl = null, lesions = [] } = {}) {
  if (!rows?.length || !sum) return [];
  const notes = [];
  const onDrug = Object.values(drugs).some(Boolean);
  // The first drive did not capture: the train runs slower than the sinus node.
  if (!rows[0].capture && !rows[0].sustained && s1 != null && sinusCl != null && s1 >= sinusCl - SYNC_MARGIN_MS) {
    notes.push({ key: 'syncS1', s1, sinusCl });
  }
  if (sum.induced != null) {
    notes.push({ key: onDrug ? 'inducedOnDrug' : 'induced', coupling: sum.induced, label: sum.label, onset: onsetAh(rows), delta: deltaOnset(rows) });
    return notes;
  }
  if (sum.ventricular) {
    const first = rows.find((r) => r.capture);
    const retro = rows.find((r) => r.retro)?.retro ?? null;
    const seq = sequenceNote(sum);
    if (first && first.va == null) notes.push({ key: 'noVa', drug: nextDrug(drugs) });
    else if (seq) notes.push(seq);
    // Handbook 4.3: a retrograde VA jump read at the retrograde His; infra-His delay is the commoner cause.
    else if (sum.jump != null && sum.jumpSite === 'his-purkinje') notes.push({ key: 'vaJumpHps', coupling: sum.jump, label: sum.label });
    else if (sum.jump != null && sum.jumpSite === 'nodal') notes.push({ key: 'vaJumpDual', coupling: sum.jump, label: sum.label, earliest: sum.jumpEarliest, echo: sum.echo });
    else if (retro === 'ap-left') notes.push({ key: 'vaEccentric', vaBlock: sum.vaBlock });
    else if (retro === 'ap-ps') notes.push({ key: 'vaSeptalAp', vaBlock: sum.vaBlock });
    else if (NODAL.has(retro)) notes.push({ key: 'vaNodal', vaBlock: sum.vaBlock });
    return notes;
  }
  if (!rows.some((r) => r.capture)) return notes;
  // Handbook 2.5C, 2.6A: aberration, then a narrow QRS at a shorter S1S2, is named a gap after the run's main note
  // (with an atrial gap of the same run). An atrial gap alone (conduction back after AV nodal block, from capture
  // latency just above the AERP) is common in this model and is named only in the rows and the summary.
  const gap = sum.gaps?.some((g) => g.kind === 'his-purkinje') ? { key: 'gap', gaps: sum.gaps, label: sum.label } : null;
  const post = postAblation(sum, lesions, drugs);
  if (post) notes.push(post);
  else if (sum.echo != null) notes.push({ key: 'echoOnly', coupling: sum.echo, label: sum.label, drug: nextDrug(drugs) });
  else if (sum.jump != null) notes.push({ key: 'jumpOnly', coupling: sum.jump, label: sum.label, drug: nextDrug(drugs) });
  else if (sum.reason === 'erp' || sum.reason === 'limit') notes.push({ key: 'noDual' });
  return gap ? [...notes, gap] : notes;
}

/** Note for a drug given (on) or stopped, with the sinus cycle it leaves. */
export const noteForDrug = (drug, on, sinusCl) => ({ key: on ? 'drugOn' : 'drugOff', drug, sinusCl });

const sameNote = (a, b) => a.key === b.key && a.drug === b.drug;

/** Coach log with the new notes first; an older copy of the same note is dropped. */
export function addNotes(log, notes, max = COACH_MAX) {
  const fresh = notes.filter(Boolean);
  if (!fresh.length) return log;
  return [...fresh, ...log.filter((old) => !fresh.some((n) => sameNote(n, old)))].slice(0, max);
}
