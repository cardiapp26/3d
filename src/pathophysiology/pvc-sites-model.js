// PVC sites on a frontal view of the ventricles. The ECG, the axis and the QRS width come from the
// EPS workbook model (src/eps/ves-loc-model.js); here each site gets a place on the drawing and a
// spread over it that lasts as long as its QRS.
import { VES_REGIONS, vesEcg, vesFrontalAxis, vesRegion } from '../eps/ves-loc-model.js';
import { buildMesh, nearestCell, pathPoints, spread } from './activation-mesh.js';
import { WINDOW_MS, waves } from './rhythm-ecg.js';

export const PVC_VIEW = Object.freeze({ width: 520, height: 400 });
/** Outline of both ventricles from the front; the outflow tract ends at the pulmonary valve. */
export const VENTRICLES_FRONT = 'M262 90C282 82 304 80 324 84C330 100 336 110 352 118C404 132 440 178 450 236C458 290 446 336 418 352C388 362 350 354 318 348C262 340 206 336 170 322C144 312 134 286 142 256C150 222 172 190 206 170C232 154 250 128 262 90Z';
const MESH_REGION = 'ventricles';
export const FRONT = buildMesh({ radius: 6, regions: [{ id: MESH_REGION, outline: pathPoints(VENTRICLES_FRONT), holes: [] }] });

/** Place of each site on the drawing; `deep` sites lie behind the front wall and are drawn dashed. */
export const PVC_PLACES = Object.freeze({
  'rvot-septal': { at: [276, 122], deep: true }, 'rvot-free': { at: [308, 106], deep: false },
  'lvot-cusp': { at: [262, 158], deep: true }, 'lv-summit': { at: [343, 130], deep: false },
  'para-his': { at: [240, 200], deep: true }, tricuspid: { at: [187, 306], deep: true },
  mitral: { at: [362, 161], deep: true }, crux: { at: [230, 325], deep: true },
  'papillary-al': { at: [388, 207], deep: true }, 'papillary-pm': { at: [370, 314], deep: true },
  fascicle: { at: [290, 276], deep: true }, moderator: { at: [246, 286], deep: true }
});
export const PVC_IDS = Object.freeze(VES_REGIONS.map(r => r.id));
const centre = FRONT.cells.reduce(([x, y], c) => [x + c.x / FRONT.cells.length, y + c.y / FRONT.cells.length], [0, 0]);
/** Mean direction of the spread on the drawing in degrees, 0 = towards lead I, +90 = down. */
export function spreadAngle(id) {
  const [x, y] = PVC_PLACES[id].at;
  return (Math.atan2(centre[1] - y, centre[0] - x) * 180) / Math.PI;
}

const lastTime = map => Math.max(...map.times.filter(Number.isFinite));
const seedAt = ([x, y], t) => ({ cell: nearestCell(FRONT, x, y, MESH_REGION), t, source: null });
const PURKINJE = [[[300, 226], 0], [[284, 268], 6], [[252, 292], 12], [[392, 318], 12], [[424, 236], 18], [[196, 262], 22]];
const sinusMap = spread(FRONT, PURKINJE.map(([at, t]) => seedAt(at, t)), { speed: 1.9, region: MESH_REGION });

const pvcMaps = new Map();
function pvcMap(id) {
  if (!pvcMaps.has(id)) {
    const seeds = [seedAt(PVC_PLACES[id].at, 0)], reach = lastTime(spread(FRONT, seeds, { speed: 1, region: MESH_REGION }));
    pvcMaps.set(id, spread(FRONT, seeds, { speed: reach / vesRegion(id).width, region: MESH_REGION }));
  }
  return pvcMaps.get(id);
}

/** Sinus beats every 720 ms; the PVC comes early, the next sinus P is blocked and the pause is fully compensatory. */
export const TIMELINE = Object.freeze({ cycle: 720, sinus: Object.freeze([180, 900, 2340]), pvc: 1380, blocked: 1620 });
const PR_MS = 160;
export function pvcBeats(id) {
  return [...TIMELINE.sinus.map(t => ({ t, map: sinusMap })), { t: TIMELINE.pvc, map: pvcMap(id) }];
}

const FADE_MS = 90; // the recorded beat stops inside a late T wave; let it reach the baseline
/** Value of a lead of the PVC, t in ms from the start of its QRS (zero outside the recorded beat). */
export function pvcLead(id, lead) {
  const ecg = vesEcg(id), values = ecg.leads[lead];
  return t => {
    const f = (t - ecg.from) / ecg.step, i = Math.floor(f);
    if (i < 0 || i >= values.length - 1) return 0;
    const left = ecg.from + (values.length - 1) * ecg.step - t, fade = left < FADE_MS ? (1 - Math.cos((Math.PI * left) / FADE_MS)) / 2 : 1;
    return fade * (values[i] + (values[i + 1] - values[i]) * (f - i));
  };
}
const P_II = [[-PR_MS + 50, 19, 0.16]], QRS_II = [[12, 6, -0.08], [40, 10, 1], [64, 8, -0.16], [250, 40, 0.24]];
/** Lead II over the whole window: sinus beats, the PVC and the blocked sinus P wave. */
export function rhythmLead(id) {
  const ectopic = pvcLead(id, 'II'), all = [-WINDOW_MS, 0, WINDOW_MS];
  return t => all.reduce((sum, w) => sum
    + TIMELINE.sinus.reduce((s, v) => s + waves(t - w - v, P_II) + waves(t - w - v, QRS_II), 0)
    + waves(t - w - TIMELINE.blocked, P_II) + ectopic(t - w - TIMELINE.pvc), 0);
}
export { vesFrontalAxis as pvcAxis };
