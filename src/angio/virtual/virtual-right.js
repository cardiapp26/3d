// Right coronary system of the procedural generator: RCA in the right AV groove (C shape or
// shepherd's crook), conus and sinus node branches, right ventricular branches, acute marginal,
// and in right or co-dominance the PDA, AV node artery and (right dominance) the posterolateral
// branch beyond the crux. Pure, no DOM. Calibres in mm are designed teaching values.

import { grooveT, toHeart, LANDMARKS } from './virtual-surface.js';
import { makeVessel, splitTrunk, segmentAt, sizeTakeoffs, indexAtAzimuth } from './virtual-build.js';
import { spread, trunk, branch } from './virtual-left.js';
import { avNodeArtery, posteriorDescending } from './virtual-lcx.js';

const DEG = Math.PI / 180;
/** Right coronary ostium in the right sinus (the reference tree's RCA origin). */
export const RIGHT_OSTIUM = Object.freeze([0.48, 1.04, 0.44]);
const CAL = Object.freeze({ rca: { right: 3.9, co: 3.4, left: 2.6 }, conus: 1.3, sna: 1.2, rv: [1.3, 1.1], am: 1.8, pda: 2.2, plb: 2.1 });
/** RCA end azimuth (unwrapped degrees; the crux is LANDMARKS.CRUX - 360) by dominance (designed). */
const RCA_END = Object.freeze({ right: LANDMARKS.CRUX - 360, co: LANDMARKS.CRUX - 360, left: -215 });
/** Proximal / mid RCA boundary: halfway from the ostium to the acute margin (designed). */
const PROX_MID_THETA = (LANDMARKS.RCA_OSTIUM + LANDMARKS.ACUTE_MARGIN) / 2;

const g = th => grooveT(th * DEG);

function rcaNodes(rng, anat) {
  const end = RCA_END[anat.dominance] + (anat.dominance === 'left' ? rng.jitter(8) : 0);
  const crook = anat.rcaShape === 'shepherdsCrook'
    ? [{ theta: -124, t: g(-124) - 0.34 }, { theta: -134, t: g(-134) - 0.3 }, { theta: -142, t: g(-142) - 0.1 }]
    : [{ theta: -138 + rng.jitter(2), t: g(-138) + 0.03 }];
  const nodes = [...crook];
  for (let th = -158; th > end + 8; th -= 18) {
    const jt = th + rng.jitter(3);
    nodes.push({ theta: jt, t: g(jt) + 0.03 + rng.jitter(0.015) });
  }
  nodes.push({ theta: end, t: g(end) + 0.02 });
  return nodes;
}

function conus(rng, anat, { start, parent, separate, takeoff }) {
  const nodes = [{ theta: -118 + rng.jitter(4), t: -0.23 }, { theta: -103 + rng.jitter(4), t: -0.17 }, { theta: -90 + rng.jitter(4), t: -0.1 }, { theta: -80 + rng.jitter(4), t: -0.03 }];
  const caliber = takeoff ? Math.min(spread(rng, CAL.conus), 0.85 * takeoff) : spread(rng, CAL.conus);
  const points = trunk(rng, anat, start, nodes, caliber, separate ? 0.25 : 0);
  return makeVessel({ id: 'Conus', parent: separate ? null : parent, points, caliberMm: caliber, surfaceFromArc: separate ? 0.25 : 0, separateOstium: separate, takeoffCaliberMm: takeoff });
}

function rcaSinusNode(rng, anat, { start, parent, caliber, takeoff }) {
  const nodes = [{ theta: -138, t: g(-138) - 0.18 }, { theta: -152, t: g(-152) - 0.36 }, { theta: -166, t: -0.6 }, { theta: -178, t: -0.72 }];
  return branch(rng, anat, { id: 'SNA', parent, origin: 'rca', start, nodes, caliber, takeoff });
}

function rvBranch(rng, anat, { id, start, parent, caliber, takeoff }) {
  const h = toHeart(start);
  const th = h.theta / DEG;
  const nodes = [{ theta: th + 12, t: h.t + 0.1 }, { theta: th + 26 + rng.jitter(4), t: h.t + 0.28 }, { theta: th + 36 + rng.jitter(5), t: Math.min(0.75, h.t + 0.44) }];
  return branch(rng, anat, { id, parent, start, nodes, caliber, takeoff });
}

function acuteMarginal(rng, anat, { start, parent, caliber, takeoff }) {
  const h = toHeart(start);
  const th = h.theta / DEG;
  const nodes = [{ theta: th + 4, t: h.t + 0.15 }, { theta: th + 11 + rng.jitter(3), t: h.t + 0.32 }, { theta: th + 18 + rng.jitter(4), t: Math.min(0.72, h.t + 0.46) }, { theta: th + 23 + rng.jitter(4), t: Math.min(0.82, h.t + 0.56) }];
  return branch(rng, anat, { id: 'AM', parent, start, nodes, caliber, takeoff });
}

function rightPosterolateral(rng, anat, { start, parent, takeoff }) {
  const endTheta = rng.range(58, 78);
  const nodes = [{ theta: 96, t: g(96) + 0.02 }, { theta: 84, t: g(84) + 0.02 }, { theta: endTheta, t: g(endTheta) + 0.03 },
    { theta: endTheta - 4, t: g(endTheta) + 0.16 }, { theta: endTheta - 6 + rng.jitter(3), t: g(endTheta) + 0.32 }];
  return branch(rng, anat, { id: 'PLB', parent, origin: 'rca', start, nodes, caliber: Math.min(spread(rng, CAL.plb), 0.85 * takeoff), takeoff });
}

function rcaTakeoffs(rng, anat, pts) {
  const last = pts.length - 1;
  const at = th => indexAtAzimuth(pts, th);
  const out = [{ kind: 'AM', index: at(LANDMARKS.ACUTE_MARGIN), caliberMm: spread(rng, CAL.am) }];
  if (!anat.conusSeparate) out.push({ kind: 'Conus', index: 2, caliberMm: CAL.conus });
  if (anat.snaOrigin === 'rca') out.push({ kind: 'SNA', index: anat.conusSeparate ? 2 : 4, caliberMm: spread(rng, CAL.sna) });
  const rvThetas = [rng.range(-150, -146), rng.range(-168, -160)];
  for (let k = 0; k < anat.rvBranches; k++) out.push({ kind: 'RV', k, index: at(rvThetas[k]), caliberMm: spread(rng, CAL.rv[k]) });
  if (anat.dominance !== 'left') out.push({ kind: 'PDA', index: last, caliberMm: spread(rng, CAL.pda) });
  return dedupe(out);
}

function dedupe(takeoffs) {
  const used = new Set();
  return takeoffs.map(b => {
    let i = b.index;
    while (used.has(i)) i++;
    used.add(i);
    return { ...b, index: i };
  });
}

function rcaBranch(rng, anat, b, pts, ranges) {
  const sized = { parent: segmentAt(ranges, b.index), start: pts[b.index], caliber: b.caliberMm, takeoff: b.takeoffCaliberMm };
  if (b.kind === 'AM') return acuteMarginal(rng, anat, sized);
  if (b.kind === 'Conus') return conus(rng, anat, { ...sized, separate: false });
  if (b.kind === 'SNA') return rcaSinusNode(rng, anat, sized);
  if (b.kind === 'PDA') return posteriorDescending(rng, anat, { ...sized, origin: 'rca' });
  return rvBranch(rng, anat, { ...sized, id: `RV${b.k + 1}` });
}

/**
 * Builds the right coronary system.
 * @param {object} rng
 * @param {object} anat sampled anatomy
 * @returns {{vessels:object[], extras:object[]}} extras: vessels not filled by a selective RCA injection (separate conus ostium)
 */
export function buildRightSystem(rng, anat) {
  const caliber = spread(rng, CAL.rca[anat.dominance]);
  const freeArc = anat.rcaShape === 'shepherdsCrook' ? 0.9 : 0.3;
  const pts = trunk(rng, anat, RIGHT_OSTIUM, rcaNodes(rng, anat), caliber, freeArc);
  const last = pts.length - 1;
  const { spans, takeoffs } = sizeTakeoffs(pts.length, caliber, rcaTakeoffs(rng, anat, pts));
  const am = takeoffs.find(b => b.kind === 'AM').index;
  const pEnd = Math.min(am - 3, indexAtAzimuth(pts, PROX_MID_THETA));
  const { vessels, ranges } = splitTrunk(pts, spans, [{ id: 'pRCA', end: pEnd }, { id: 'mRCA', end: am }, { id: 'dRCA' }], { surfaceFromArc: freeArc });
  const branches = takeoffs.map(b => rcaBranch(rng, anat, b, pts, ranges));
  if (anat.dominance !== 'left') {
    const takeoff = spans[last - 1];
    branches.push(avNodeArtery(rng, { parent: 'dRCA', origin: 'rca', start: pts[last], takeoff }));
    if (anat.dominance === 'right') branches.push(rightPosterolateral(rng, anat, { start: pts[last], parent: 'dRCA', takeoff }));
  }
  const extras = anat.conusSeparate ? [conus(rng, anat, { start: RIGHT_OSTIUM.map((x, i) => x + [-0.07, 0.03, 0.05][i]), separate: true })] : [];
  return { vessels: [...vessels, ...branches], extras };
}
