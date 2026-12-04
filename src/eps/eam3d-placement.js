/*
 * Four-wire catheter placement exercise of the 3D EAM workstation (Handbook 1.3A-B, p. 6-8): fluoroscopic
 * projections (PA and LAO 30), candidate positions of each catheter and its pass rules. A catheter passes
 * when both its anatomic rule (where the tip or the landmark bipole lies) and its signal rule (what the
 * bipolar electrogram shows there) hold. Pure functions; the card (eam3d-placement-card.js) draws and drags.
 */
import { ANCHORS, PLACEMENT_CATHETERS, PLACEMENT_SITES, SPINE, VENOUS_ENTRY } from './eam3d-anatomy.js';
import { ATLAS_CONDUCTION } from '../ecg/ecg-atlas-conduction.js';

const LAO_RAD = Math.PI / 6;
// Rule tolerances in atlas units (teaching values; the atlas is about 4-5 cm per unit).
export const PLACEMENT_TOLERANCE = Object.freeze({ hraToJunction: 0.3, hisToBundle: 0.2, rvToApex: 0.25, csToSpineBorder: 0.1 });

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);

/**
 * Fluoroscopic projection of an atlas point, as the image is shown (patient's left on the viewer's right):
 * PA looks straight through the chest; LAO 30 turns the image intensifier 30 degrees to the patient's left,
 * so anterior structures move left on the screen and the spine moves right.
 * @returns {[number, number]} screen x (right positive) and y (up positive) in atlas units
 */
export function projectFluoro([x, y, z], view = 'pa') {
  if (view !== 'lao30') return [x, y];
  return [x * Math.cos(LAO_RAD) - z * Math.sin(LAO_RAD), y];
}

/** Lateral borders and vertical span of the vertebral column in a projection (screen x, atlas units). */
export function spineBand(view = 'pa') {
  const [cx] = projectFluoro([SPINE.centerX, 0, SPINE.centerZ], view);
  const half = view === 'lao30' ? SPINE.halfWidth * Math.cos(LAO_RAD) + SPINE.halfDepth * Math.sin(LAO_RAD) : SPINE.halfWidth;
  return { left: cx - half, right: cx + half, top: SPINE.top, bottom: SPINE.bottom, landmarkX: view === 'pa' ? SPINE.borderX : null };
}

/** A catheter position by id (or its standard one). */
export function siteOf(catheterId, siteId) {
  const spec = PLACEMENT_SITES[catheterId];
  if (!spec) return null;
  return spec.sites.find((s) => s.id === siteId) || spec.sites.find((s) => s.id === spec.standard);
}

/**
 * The bipole the rules read: the first two electrodes of the list, which is the distal bipole of the
 * quadripolar catheters (tip first) and the proximal CS 9-10 of the CS (listed from the os outwards).
 */
export const ruleBipole = (site) => mid(site.electrodes[0], site.electrodes[1]);

/** Tip electrode of a catheter at a position: the first of the list, for the CS the last (distal CS 1). */
export const tipOf = (catheterId, site) => (catheterId === 'cs' ? site.electrodes[site.electrodes.length - 1] : site.electrodes[0]);

/** Distance from a point to the nearest His bundle sample past the AV node (the penetrating and branching bundle). */
const toHis = (p) => Math.min(...ATLAS_CONDUCTION.his.slice(1).map((h) => dist(p, h)));

// Anatomic rules (Handbook 1.3B).
const ANATOMY = Object.freeze({
  // HRA: tip on the lateral RA wall near the SVC/RA junction (the sinus node lies there), not up in the SVC.
  hra: (site) => { const tip = site.electrodes[0]; return dist(tip, ANCHORS.sa) <= PLACEMENT_TOLERANCE.hraToJunction && tip[1] <= ANCHORS.sa[1] + 0.05 && tip[0] <= ANCHORS.sa[0] + 0.15; },
  // His: straddling the superior tricuspid annulus, the distal bipole over the His bundle.
  his: (site) => toHis(ruleBipole(site)) <= PLACEMENT_TOLERANCE.hisToBundle,
  // CS: in the PA projection the proximal bipole overlies the lateral border of the vertebral bodies.
  cs: (site) => Math.abs(projectFluoro(ruleBipole(site), 'pa')[0] - SPINE.borderX) <= PLACEMENT_TOLERANCE.csToSpineBorder,
  // RVA: tip as close as possible to the right ventricular apex.
  rv: (site) => dist(site.electrodes[0], ANCHORS.rvApex) <= PLACEMENT_TOLERANCE.rvToApex
});

// Signal rules on the bipolar electrogram (relative amplitudes 0..1).
const SIGNAL = Object.freeze({
  // Sharp, large atrial electrogram without a ventricular one: satisfactory sensing and pacing.
  hra: ({ a, v }) => a >= 0.6 && v <= 0.2,
  // A clear His electrogram between atrial and ventricular ones.
  his: ({ a, h, v }) => a >= 0.3 && h >= 0.3 && v >= 0.3,
  // Inside the CS along the mitral annulus: left atrial and left ventricular electrograms together.
  cs: ({ a, v }) => a >= 0.3 && v >= 0.3,
  // Large ventricular electrogram without an atrial one.
  rv: ({ a, v }) => v >= 0.6 && a <= 0.1
});

/** Pass rules of one catheter at a position: { anatomy, signal, pass }. */
export function evaluatePlacement(catheterId, siteId) {
  const site = siteOf(catheterId, siteId);
  if (!site) return { anatomy: false, signal: false, pass: false };
  const anatomy = ANATOMY[catheterId](site);
  const signal = SIGNAL[catheterId](site.egm);
  return { anatomy, signal, pass: anatomy && signal };
}

/** Rules of the four catheters at their positions, and how many pass. */
export function evaluateAll(positions) {
  const results = Object.fromEntries(PLACEMENT_CATHETERS.map((id) => [id, evaluatePlacement(id, positions[id])]));
  return { results, passed: PLACEMENT_CATHETERS.filter((id) => results[id].pass).length };
}

/** Starting positions of the exercise (each off target). */
export const startPositions = () => Object.fromEntries(PLACEMENT_CATHETERS.map((id) => [id, PLACEMENT_SITES[id].start]));

/** Position of a catheter whose tip projects nearest to a screen point in a view (drag and drop). */
export function nearestSite(catheterId, view, [sx, sy]) {
  const spec = PLACEMENT_SITES[catheterId];
  if (!spec) return null;
  const d2 = (s) => { const [px, py] = projectFluoro(tipOf(catheterId, s), view); return (px - sx) ** 2 + (py - sy) ** 2; };
  return spec.sites.reduce((best, s) => (d2(s) < d2(best) ? s : best)).id;
}

/** The next (+1) or previous (-1) position in the catheter's list, clamped at the ends. */
export function stepSite(catheterId, siteId, delta) {
  const sites = PLACEMENT_SITES[catheterId].sites;
  const i = Math.max(0, sites.findIndex((s) => s.id === siteId));
  return sites[Math.max(0, Math.min(sites.length - 1, i + delta))].id;
}

/** Venous route of a catheter: the CS may come from above (subclavian or jugular) or from a femoral vein. */
export const routeOf = (catheterId, csRoute = 'superior') => (catheterId === 'cs' ? csRoute : 'femoral');

/**
 * Projected shaft and electrodes of a catheter: the shaft runs from its venous entry to the proximal
 * electrode (one quadratic curve), then through the electrodes (listed proximal first) to the tip.
 */
export function catheterPath(catheterId, siteId, view, csRoute = 'superior') {
  const site = siteOf(catheterId, siteId);
  const entry = VENOUS_ENTRY[routeOf(catheterId, csRoute)];
  const ordered = catheterId === 'cs' ? site.electrodes : [...site.electrodes].reverse();
  const proximal = ordered[0];
  const bend = [entry[0], proximal[1] + (entry[1] > 0 ? 0.35 : -0.35), (entry[2] + proximal[2]) / 2];
  const p = (pt) => projectFluoro(pt, view);
  return { entry: p(entry), bend: p(bend), electrodes: ordered.map(p), tip: p(tipOf(catheterId, site)), landmark: p(ruleBipole(site)) };
}
