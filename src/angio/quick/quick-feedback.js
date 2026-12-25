// Feedback of a checked round: true findings, the learner's answer, and one note per lesion on
// which of the two views shows it better (project foreshortening metric). Pure, no DOM.

import { lesionReadouts } from '../virtual/virtual-readout.js';
import { angleLabel } from '../virtual/virtual-camera.js';
import { apparentPct } from './quick-visibility.js';
import { textOf } from './quick-text.js';
import { OVERLAP_COST, SIGNIFICANT_PCT, SHORT_NAMES } from './quick-data.js';

const langIndex = lang => (lang === 'tr' ? 0 : 1);

/** Foreshortening plus a penalty per vessel over the lesion (same cost as the view choice). */
const costOf = row => row.foreshorteningPct + OVERLAP_COST * row.overlaps.length;

/**
 * Display name and AHA number of a segment.
 * @param {object} tree
 * @param {string} vesselId
 * @param {string} lang
 * @returns {{aha:number|string, name:string, territory:string}}
 */
export function segmentInfo(tree, vesselId, lang) {
  const vessel = tree.both.find(v => v.id === vesselId);
  const short = SHORT_NAMES[vesselId];
  return {
    aha: vessel ? vessel.ahaSegment : '',
    name: short ? short[langIndex(lang)] : (vessel ? (lang === 'tr' ? vessel.nameTr : vessel.nameEn) : vesselId),
    territory: vessel ? vessel.territory : 'lad'
  };
}

function lesionNotes(round, lesion, rows, angles, lang) {
  const tx = textOf(lang);
  const seg = segmentInfo(round.tree, lesion.vesselId, lang).name;
  const [ra, rb] = rows;
  const names = [tx.viewName(0, angleLabel(angles[0].alpha, angles[0].beta)), tx.viewName(1, angleLabel(angles[1].alpha, angles[1].beta))];
  const notes = [];
  const diff = costOf(ra) - costOf(rb);
  if (Math.abs(diff) < OVERLAP_COST) {
    notes.push(tx.noteSimilar(seg, names[0], ra.foreshorteningPct, names[1], rb.foreshorteningPct));
  } else {
    const best = diff < 0 ? 0 : 1;
    const bestRow = rows[best];
    const otherRow = rows[1 - best];
    notes.push(tx.noteBetter(seg, names[best], bestRow.foreshorteningPct, names[1 - best], otherRow.foreshorteningPct));
    if (otherRow.rating === 'severe') notes.push(tx.noteSevere(names[1 - best]));
  }
  rows.forEach((row, i) => { if (row.overlaps.length) notes.push(tx.noteOverlap(names[i], row.overlaps.length)); });
  if (lesion.type === 'eccentric') {
    const vessel = round.tree.both.find(v => v.id === lesion.vesselId);
    const pa = apparentPct(lesion, vessel, round.tree.both, angles[0].alpha, angles[0].beta);
    const pb = apparentPct(lesion, vessel, round.tree.both, angles[1].alpha, angles[1].beta);
    if (Math.abs(pa - pb) >= 10) notes.push(tx.noteEccentric(names[0], pa, names[1], pb));
  }
  return notes;
}

/**
 * Feedback of a checked round.
 * @param {{round:object, answer:{answeredNone:boolean, findings:{vesselId:string, grade:number}[]}, result:object,
 *   angles:ReadonlyArray<{alpha:number, beta:number}>, lang:string}} input angles are the CURRENT angles of the two panes
 * @returns {{verdict:string, truth:object[], yours:object[], notes:string[]}}
 */
export function buildFeedback({ round, answer, result, angles, lang }) {
  const tx = textOf(lang);
  const truth = round.lesions.map(l => {
    const info = segmentInfo(round.tree, l.vesselId, lang);
    return { vesselId: l.vesselId, aha: info.aha, name: info.name, pct: l.pct, type: l.type, typeLabel: tx.types[l.type], significant: l.pct >= SIGNIFICANT_PCT };
  });
  const yours = answer.answeredNone ? [] : answer.findings.map(f => {
    const info = segmentInfo(round.tree, f.vesselId, lang);
    const m = result.lesions.find(l => l.vesselId === f.vesselId);
    const state = !m ? 'fp' : m.significant && !m.gradeOk ? 'grade' : m.overcalled ? 'grade' : 'ok';
    return { vesselId: f.vesselId, aha: info.aha, name: info.name, grade: f.grade, state, stateLabel: tx.state[state] };
  });
  const notes = [];
  const rowsOf = angle => lesionReadouts(round.tree, round.system, round.lesions, angle.alpha, angle.beta);
  const rowsA = rowsOf(angles[0]);
  const rowsB = rowsOf(angles[1]);
  round.lesions.forEach((lesion, i) => {
    if (lesion.pct < SIGNIFICANT_PCT) {
      notes.push(tx.noteMild(segmentInfo(round.tree, lesion.vesselId, lang).name, lesion.pct));
    } else {
      notes.push(...lesionNotes(round, lesion, [rowsA[i], rowsB[i]], angles, lang));
    }
  });
  if (round.significantCount === 0) notes.unshift(tx.noteNormal);
  return { verdict: result.verdict, truth, yours, notes };
}
