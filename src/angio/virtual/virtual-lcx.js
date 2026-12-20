// Circumflex system of the procedural generator: the LCx in the left AV groove, obtuse
// marginals, a sinus node artery when it arises from the LCx, and in left or co-dominance the
// posterolateral branch, posterior descending artery and AV node artery. Pure, no DOM.

import { grooveT, surfaceRadius, fromHeart, toHeart, posteriorGroove, LANDMARKS } from './virtual-surface.js';
import { intramuralPath } from './virtual-path.js';
import { makeVessel, splitTrunk, segmentAt, sizeTakeoffs, indexAtAzimuth } from './virtual-build.js';
import { spread, trunk, branch, CAL, LCX_END, OM_THETA, marginalNodes, lcxNodes } from './virtual-left.js';

const DEG = Math.PI / 180;
/** Height (t) a dominant PDA reaches: shorter when the LAD wraps the apex (designed). */
const PDA_END_T = Object.freeze({ wrap: 0.8, noWrap: 0.92 });
/** Arc over which the LCx leaves the aortic root zone for the groove (model units). */
const FREE_ARC = Object.freeze({ fromLeftMain: 0.35, fromOstium: 0.55 });

/**
 * AV node artery: a short intramural branch from the crux up into the base of the septum.
 * @param {object} rng
 * @param {{parent:string, origin:'rca'|'lcx', start:number[], takeoff:number}} spec takeoff: trunk calibre at the crux
 * @returns {object}
 */
export function avNodeArtery(rng, { parent, origin, start, takeoff }) {
  const h = toHeart(start);
  const sept = (LANDMARKS.SEPTUM + 180) * DEG;
  const at = (dt, f) => fromHeart(sept, h.t - dt, f * surfaceRadius(sept, h.t - dt));
  const points = intramuralPath({ start, points: [at(0.06, 0.85), at(0.15, 0.66), at(0.23, 0.5)], rng, tortAmp: 0.008 });
  return makeVessel({ id: 'AVNA', parent, origin, points, caliberMm: Math.min(spread(rng, CAL.avna), 0.85 * takeoff), course: 'intramural', takeoffCaliberMm: takeoff });
}

/**
 * Posterior descending artery down the posterior interventricular groove from the crux.
 * @param {object} rng
 * @param {object} anat
 * @param {{parent:string, origin:'rca'|'lcx', start:number[], caliber:number, takeoff:number}} spec
 * @returns {object}
 */
export function posteriorDescending(rng, anat, { parent, origin, start, caliber, takeoff }) {
  const t0 = toHeart(start).t;
  const tEnd = anat.ladWrap ? PDA_END_T.wrap : PDA_END_T.noWrap;
  const ts = [0.25, 0.5, 0.75, 1].map(k => t0 + (tEnd - t0) * k);
  const nodes = ts.map(t => ({ theta: posteriorGroove(t) / DEG + rng.jitter(2.5), t }));
  return branch(rng, anat, { id: 'PDA', parent, origin, start, nodes, caliber, takeoff });
}

function leftPosterolateral(rng, anat, { parent, start, caliber, takeoff }) {
  const h = toHeart(start);
  const th = h.theta / DEG;
  const nodes = [{ theta: th - 2, t: h.t + 0.12 }, { theta: th - 6 + rng.jitter(3), t: h.t + 0.3 }, { theta: th - 8 + rng.jitter(4), t: Math.min(0.8, h.t + 0.5) }];
  return branch(rng, anat, { id: 'PLB', parent, origin: 'lcx', start, nodes, caliber, takeoff });
}

function lcxSinusNode(rng, anat, { parent, start, takeoff }) {
  const g = th => grooveT(th * DEG);
  // Over the roof of the left atrium, behind the aorta, to the superior vena cava junction.
  const nodes = [
    { theta: -12, t: g(-12) - 0.2 }, { theta: 25, t: g(25) - 0.42 }, { theta: 70, t: -0.62 },
    { theta: 115, t: -0.8 }, { theta: 150 + rng.jitter(6), t: -0.86 }
  ];
  return branch(rng, anat, { id: 'SNA', parent, origin: 'lcx', start, nodes, caliber: Math.min(spread(rng, CAL.sna), 0.85 * takeoff), takeoff });
}

function marginalTakeoffs(rng, anat, pts, endTheta) {
  const out = [];
  for (let k = 0; k < anat.marginals; k++) {
    const theta = rng.range(...OM_THETA[k]);
    if (k > 0 && theta > endTheta - 6) break;
    const prev = out.length ? out[out.length - 1].index + 3 : 4;
    out.push({ kind: 'OM', k, index: Math.max(prev, indexAtAzimuth(pts, theta)), caliberMm: spread(rng, CAL.om[k]) });
  }
  return out;
}

function posteriorTakeoffs(rng, anat, pts, last) {
  if (anat.dominance === 'right') return [];
  const plbTheta = anat.dominance === 'left' ? rng.range(76, 90) : LCX_END.co[0] - 8;
  const plb = { kind: 'PLB', index: Math.min(last - 3, indexAtAzimuth(pts, plbTheta, last - 12)), caliberMm: spread(rng, CAL.plb) };
  return anat.dominance === 'left' ? [plb, { kind: 'PDA', index: last, caliberMm: spread(rng, CAL.pda) }] : [plb];
}

function lcxTrunk(rng, anat, start, parent, marginalsEnd) {
  const dominant = anat.dominance !== 'right';
  const caliber = spread(rng, anat.dominance === 'left' ? CAL.lcxDominant : anat.dominance === 'co' ? (CAL.lcxDominant + CAL.lcxNonDominant) / 2 : CAL.lcxNonDominant);
  const [a, b] = LCX_END[anat.dominance];
  const endTheta = dominant ? rng.range(a, b) : Math.max(rng.range(a, b), marginalsEnd);
  const startTheta = Math.max(LANDMARKS.LEFT_MAIN_BIFURCATION, toHeart(start).theta / DEG + 6);
  const pts = trunk(rng, anat, start, lcxNodes(rng, startTheta, endTheta), caliber, parent ? FREE_ARC.fromLeftMain : FREE_ARC.fromOstium);
  return { pts, caliber, endTheta };
}

/**
 * Builds the circumflex and its branches.
 * @param {object} rng
 * @param {object} anat sampled anatomy
 * @param {number[]} start bifurcation point (or the LCx ostium when the left main is absent)
 * @param {string|null} parent 'LMCA' or null
 * @returns {object[]}
 */
export function buildCircumflex(rng, anat, start, parent) {
  const lastOm = OM_THETA[Math.max(0, anat.marginals - 1)][1] + 8;
  const { pts, caliber, endTheta } = lcxTrunk(rng, anat, start, parent, lastOm);
  const last = pts.length - 1;
  const { spans, takeoffs } = sizeTakeoffs(pts.length, caliber, [...marginalTakeoffs(rng, anat, pts, endTheta), ...posteriorTakeoffs(rng, anat, pts, last)]);
  const pEnd = takeoffs[0].index;
  const { vessels, ranges } = splitTrunk(pts, spans, [{ id: 'pLCx', end: pEnd }, { id: 'dLCx' }], { parent, surfaceFromArc: parent ? FREE_ARC.fromLeftMain : FREE_ARC.fromOstium });
  const branches = takeoffs.map(b => {
    const segParent = segmentAt(ranges, b.index);
    const startPt = pts[b.index];
    const sized = { parent: segParent, start: startPt, caliber: b.caliberMm, takeoff: b.takeoffCaliberMm };
    if (b.kind === 'PDA') return posteriorDescending(rng, anat, { ...sized, origin: 'lcx' });
    if (b.kind === 'PLB') return leftPosterolateral(rng, anat, sized);
    const size = rng.range(0.85, 1.1) * (1 - b.k * 0.1);
    return branch(rng, anat, { id: `OM${b.k + 1}`, parent: segParent, start: startPt, nodes: marginalNodes(rng, toHeart(startPt), size), caliber: b.caliberMm, takeoff: b.takeoffCaliberMm });
  });
  const extra = [];
  if (anat.dominance === 'left') extra.push(avNodeArtery(rng, { parent: segmentAt(ranges, last), origin: 'lcx', start: pts[last], takeoff: spans[last - 1] }));
  const snaAt = Math.min(3, vessels[0].points.length - 2);
  if (anat.snaOrigin === 'lcx') extra.push(lcxSinusNode(rng, anat, { parent: 'pLCx', start: pts[snaAt], takeoff: spans[snaAt - 1] }));
  return [...vessels, ...branches, ...extra];
}
