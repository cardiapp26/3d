// Choice of the two cine views of a round. Pure, no DOM.
//
// For a round with lesions the pair is the one that shows the lesion segments best (project
// foreshortening metric, vessels projected over the lesion) among the standard views of the
// shown system, at least MIN_VIEW_SEPARATION_DEG apart, and only a pair in which every
// significant lesion is visibly narrowed in at least one view is accepted.

import { STANDARD_ANGIO_VIEWS, viewsOfSystem } from '../angio-data.js';
import { viewSeparationDeg } from '../cases/angio-case-score.js';
import { lesionReadouts } from '../virtual/virtual-readout.js';
import { makeLesion } from '../virtual/virtual-lesions.js';
import { lesionVisible } from './quick-visibility.js';
import {
  MIN_VIEW_SEPARATION_DEG, OVERLAP_COST, SECONDARY_VIEW_WEIGHT, SIGNIFICANT_PCT, NORMAL_VIEW_IDS
} from './quick-data.js';

const toView = v => Object.freeze({ id: v.id, alpha: v.alpha, beta: v.beta });
const byAlpha = (a, b) => a.alpha - b.alpha || a.beta - b.beta;

/** Cost of a lesion in a view: foreshortening percent plus a penalty per vessel over it. */
const costOf = row => row.foreshorteningPct + OVERLAP_COST * row.overlaps.length;

/**
 * Per-view readouts of the lesions for each standard view of a system.
 * @param {object} tree generated tree
 * @param {string} system 'left' | 'right'
 * @param {ReadonlyArray<object>} lesions
 * @returns {{view:object, rows:object[]}[]}
 */
export function viewTable(tree, system, lesions) {
  return viewsOfSystem(system).map(view => ({ view, rows: lesionReadouts(tree, system, lesions, view.alpha, view.beta) }));
}

/** Lesions with each eccentric lesion's severe view set to the view of the pair that shows it best. */
function withSevereViews(lesions, a, b) {
  return lesions.map((l, i) => {
    if (l.type !== 'eccentric') return l;
    const best = costOf(a.rows[i]) <= costOf(b.rows[i]) ? a.view : b.view;
    return makeLesion({ ...l, severeAlpha: best.alpha, severeBeta: best.beta });
  });
}

function evaluatePair(tree, system, lesions, a, b) {
  const placed = withSevereViews(lesions, a, b);
  const vessels = tree.both;
  const visibleIn = (entry, i) => {
    const vessel = vessels.find(v => v.id === placed[i].vesselId);
    return lesionVisible(placed[i], entry.rows[i], vessel, vessels, entry.view.alpha, entry.view.beta);
  };
  const ok = placed.every((l, i) => l.pct < SIGNIFICANT_PCT || visibleIn(a, i) || visibleIn(b, i));
  let cost = 0;
  placed.forEach((_, i) => {
    const ca = costOf(a.rows[i]);
    const cb = costOf(b.rows[i]);
    cost += Math.min(ca, cb) + SECONDARY_VIEW_WEIGHT * Math.max(ca, cb);
  });
  return { ok, cost, lesions: placed };
}

/**
 * Best acceptable pair of standard views for a set of lesions.
 * @param {object} tree generated tree
 * @param {string} system 'left' | 'right'
 * @param {ReadonlyArray<object>} lesions placed lesions (at least one)
 * @returns {{views:ReadonlyArray<{id:string, alpha:number, beta:number}>, lesions:object[], cost:number}|null}
 *   views sorted RAO to LAO; null when no pair keeps every significant lesion visible
 */
export function chooseViews(tree, system, lesions) {
  const table = viewTable(tree, system, lesions);
  let best = null;
  for (let i = 0; i < table.length; i++) {
    for (let j = i + 1; j < table.length; j++) {
      if (viewSeparationDeg(table[i].view, table[j].view) < MIN_VIEW_SEPARATION_DEG) continue;
      const r = evaluatePair(tree, system, lesions, table[i], table[j]);
      if (r.ok && (!best || r.cost < best.cost)) best = { ...r, pair: [table[i].view, table[j].view] };
    }
  }
  if (!best) return null;
  return { views: Object.freeze(best.pair.map(toView).sort(byAlpha)), lesions: best.lesions, cost: best.cost };
}

/**
 * Conventional pair of a study without a lesion (RAO caudal with LAO cranial; RAO with LAO for the RCA).
 * @param {string} system
 * @returns {ReadonlyArray<{id:string, alpha:number, beta:number}>}
 */
export function normalViews(system) {
  const ids = NORMAL_VIEW_IDS[system];
  return Object.freeze(ids.map(id => toView(STANDARD_ANGIO_VIEWS.find(v => v.id === id))).sort(byAlpha));
}
