// URL hash state of the virtual coronary page. Pure, no DOM.
//
// Format (hash, so the page does not reload and ?lang= stays free):
//   #seed=<base36>&sys=left|right|both&a=<LAO+/RAO->&b=<CRA+/CAU->&route=femoral|radial
//    &l=<lesion>~<lesion>&seg=0|1&main=0|1   (seed=ref selects the hand-made reference anatomy)
//   lesion = <vesselId>_<position %>_<grade %>_<type code>[_<severe alpha>_<severe beta>]
//   type codes: c concentric, e eccentric (with its severe view), b bifurcation, o occlusion.

import { clampAngles } from './virtual-camera.js';
import { makeLesion, LESION_TYPES } from './virtual-lesions.js';
import { normaliseSeed } from './virtual-rng.js';

export const SYSTEMS = Object.freeze(['left', 'right', 'both']);
export const ROUTES = Object.freeze(['femoral', 'radial']);
const TYPE_CODES = Object.freeze({ concentric: 'c', eccentric: 'e', bifurcation: 'b', occlusion: 'o' });
const CODE_TYPES = Object.freeze(Object.fromEntries(Object.entries(TYPE_CODES).map(([k, v]) => [v, k])));
const VESSEL_ID = /^[A-Za-z][A-Za-z0-9]{0,11}$/;
const MAX_LESIONS = 12;
/** Defaults: LAO 45 / CAU 35 (spider) on the left system. */
export const DEFAULT_VIEW = Object.freeze({ system: 'left', alpha: 45, beta: -35, route: 'femoral', labels: true, mainOnly: false });

function encodeLesion(l) {
  const parts = [l.vesselId, Math.round(l.posFraction * 100), l.pct, TYPE_CODES[l.type] || 'c'];
  if (l.type === 'eccentric') parts.push(l.severeAlpha, l.severeBeta);
  return parts.join('_');
}

function decodeLesion(token) {
  const [vesselId, pos, pct, code, sa, sb] = String(token).split('_');
  if (!VESSEL_ID.test(vesselId || '')) return null;
  const type = CODE_TYPES[code];
  if (!LESION_TYPES.includes(type)) return null;
  const posN = Number(pos);
  const pctN = Number(pct);
  if (!Number.isFinite(posN) || !Number.isFinite(pctN)) return null;
  return makeLesion({ vesselId, posFraction: posN / 100, pct: pctN, type, severeAlpha: Number(sa) || 0, severeBeta: Number(sb) || 0 });
}

/**
 * Hash string of a page state.
 * @param {{seed:number|null, reference:boolean, system:string, alpha:number, beta:number, route:string,
 *   lesions:ReadonlyArray<object>, labels:boolean, mainOnly:boolean}} state
 * @returns {string} starting with '#'
 */
export function encodeVirtualHash(state) {
  const p = new URLSearchParams();
  p.set('seed', state.reference ? 'ref' : normaliseSeed(state.seed).toString(36));
  p.set('sys', state.system);
  p.set('a', String(Math.round(state.alpha)));
  p.set('b', String(Math.round(state.beta)));
  if (state.route !== DEFAULT_VIEW.route) p.set('route', state.route);
  if (state.lesions.length) p.set('l', state.lesions.map(encodeLesion).join('~'));
  if (!state.labels) p.set('seg', '0');
  if (state.mainOnly) p.set('main', '1');
  return `#${p.toString()}`;
}

/**
 * Page state from a hash (invalid or missing parts fall back to the defaults; lesions are
 * validated against the tree later by the page).
 * @param {string} hash
 * @returns {{seed:number|null, reference:boolean, system:string, alpha:number, beta:number, route:string,
 *   lesions:object[], labels:boolean, mainOnly:boolean}}
 */
export function decodeVirtualHash(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#\/?/, ''));
  const seedText = p.get('seed');
  const reference = seedText === 'ref';
  const parsed = seedText && !reference && /^[0-9a-z]{1,7}$/.test(seedText) ? parseInt(seedText, 36) : null;
  const seed = Number.isFinite(parsed) ? normaliseSeed(parsed) : null;
  const system = SYSTEMS.includes(p.get('sys')) ? p.get('sys') : DEFAULT_VIEW.system;
  const angles = clampAngles(p.has('a') ? p.get('a') : DEFAULT_VIEW.alpha, p.has('b') ? p.get('b') : DEFAULT_VIEW.beta);
  const route = ROUTES.includes(p.get('route')) ? p.get('route') : DEFAULT_VIEW.route;
  const tokens = (p.get('l') || '').split('~').filter(Boolean).slice(0, MAX_LESIONS);
  const lesions = tokens.map(decodeLesion).filter(Boolean);
  return { seed, reference, system, ...angles, route, lesions, labels: p.get('seg') !== '0', mainOnly: p.get('main') === '1' };
}
