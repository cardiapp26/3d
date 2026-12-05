/*
 * Fixed anatomy and lab set-up of the 3D EAM workstation (pure data, no physiology):
 * scenario and view lists, default tissue levers, anchor points, the six catheters with their
 * electrodes, the 26 polygraph channels, pacing sites, the predefined RF ablation lines, and the
 * candidate catheter positions, vertebral column and venous entries of the four-wire placement exercise.
 * Coordinates live in the normalized 3D atlas frame (see eam3d-model.js).
 */
import { ATLAS_CONDUCTION as C } from '../ecg/ecg-atlas-conduction.js';

export const EAM3D_SCENARIOS = Object.freeze([
  'avnrt',
  'sinus',
  'flutter-typical',
  'atrial-scar-flutter',
  'ra-incisional-flutter',
  'avrt-left',
  'vt-ischemic',
  'pvc-rvot',
  'af'
]);

export const EAM3D_MAP_MODES = Object.freeze(['live', 'lat', 'voltage', 'phase']);
export const EAM3D_WALL_LAYERS = Object.freeze(['all', 'endo', 'mid', 'epi', 'hide-epi']);
export const EAM3D_VIEWS = Object.freeze(['ap', 'rao30', 'lao30', 'pa', 'xray']);
export const EAM3D_SURVEY_RUNS = Object.freeze([10, 100, 1000]);

export const DEFAULT_LEVERS = Object.freeze({
  raVisible: true,
  laVisible: true,
  highDensityAtria: false,
  atrialCv: 0.90,
  atrialRestitution: 1.00,
  rateAdaptation: 0.80,
  afRemodelling: 0.00,
  ventriclesVisible: true,
  wallLayer: 'all',
  highDensityVentricles: false,
  vtStudyMesh: false,
  ventricularCv: 0.61,
  ventricularRestitution: 1.00,
  showConduction: true,
  conductionParticipates: true,
  myocardiumOpacity: 42,
  conductionOpacity: 70
});

// 3D anchor coordinates in the normalized atlas frame.
export const ANCHORS = Object.freeze({
  sa: C.sa,
  avn: C.avn,
  hisStart: C.his[0],
  hisEnd: C.his[C.his.length - 1],
  csOstium: [-0.74, -0.18, -0.22],
  ctiMid: [-0.92, -0.58, -0.05],
  tvCenter: [-0.62, -0.05, 0.22],
  mvCenter: [0.18, 0.02, -0.25],
  rvApex: C.purkinjeRv[C.purkinjeRv.length - 1],
  lvApex: C.purkinjeLaf[C.purkinjeLaf.length - 1],
  rvotSeptum: [-0.18, 0.72, 0.62],
  lvInferolateralScar: [0.76, -0.36, -0.34],
  laRoofMid: [-0.18, 1.08, -0.56],
  mitralIsthmus: [0.34, 0.14, -0.58],
  laPosterior: [-0.12, 0.35, -0.82],
  // Lateral RA atriotomy scar (Handbook 3.5D, 8.68): a vertical incision on the RA free wall, its
  // ends on the endocardial surface of the atlas RA; the IVC orifice sits at the RA floor.
  raAtriotomyTop: [-1.56, 0.50, 0.12],
  raAtriotomyBottom: [-1.58, -0.30, 0.02],
  ivcOrifice: [-1.18, -1.10, -0.28],
  // Narrow corridor between the lower end of the scar and the IVC: the circuit's isthmus.
  raScarIvcGap: [-1.52, -0.66, -0.08]
});

// 3D Catheter trajectories and electrode positions.
function arcRing(center, rx, ry, rz, count, startDeg, endDeg, tiltZ = 0.18) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    const u = count > 1 ? i / (count - 1) : 0;
    const rad = ((startDeg + (endDeg - startDeg) * u) * Math.PI) / 180;
    pts.push([
      Number((center[0] + rx * Math.cos(rad)).toFixed(3)),
      Number((center[1] + ry * Math.sin(rad)).toFixed(3)),
      Number((center[2] + rz * Math.sin(rad * 0.7) + tiltZ * Math.cos(rad)).toFixed(3))
    ]);
  }
  return pts;
}

const DUO_ELECTRODES = Object.freeze(
  arcRing([-0.98, 0.05, 0.22], 0.56, 0.68, 0.26, 20, -145, 145, 0.15)
);

const CS_ELECTRODES = Object.freeze([
  [-0.72, -0.16, -0.22], [-0.62, -0.17, -0.28],
  [-0.46, -0.15, -0.36], [-0.34, -0.13, -0.41],
  [-0.18, -0.09, -0.47], [-0.05, -0.05, -0.50],
  [0.10, 0.01, -0.52],   [0.21, 0.06, -0.51],
  [0.32, 0.14, -0.47],   [0.41, 0.22, -0.42]
]);

const HRA_ELECTRODES = Object.freeze([
  [-1.02, 1.18, 0.18],
  [-0.96, 1.02, 0.22],
  [-0.91, 0.86, 0.25],
  [-0.86, 0.72, 0.26]
]);

const HIS_ELECTRODES = Object.freeze([
  [-0.44, 0.32, 0.24],
  [-0.54, 0.28, 0.17],
  [-0.63, 0.22, 0.10],
  [-0.71, 0.14, 0.04]
]);

const RV_ELECTRODES = Object.freeze([
  [0.22, -0.92, 1.12],
  [0.14, -0.80, 0.98],
  [0.05, -0.66, 0.84],
  [-0.06, -0.52, 0.70]
]);

/** Build the 16 electrodes of the 4x4 High-Density Mapping Grid around a 3D focus point. */
export function buildHdGridElectrodes(center = ANCHORS.lvInferolateralScar) {
  const electrodes = [];
  const spacing = 0.065;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      electrodes.push([
        Number((center[0] + (col - 1.5) * spacing).toFixed(3)),
        Number((center[1] + (row - 1.5) * spacing).toFixed(3)),
        Number((center[2] + 0.04).toFixed(3))
      ]);
    }
  }
  return electrodes;
}

export const EAM3D_CATHETERS = Object.freeze({
  duo: { id: 'duo', color: '#38bdf8', radius: 0.018, electrodes: DUO_ELECTRODES },
  cs: { id: 'cs', color: '#e879f9', radius: 0.017, electrodes: CS_ELECTRODES },
  hra: { id: 'hra', color: '#facc15', radius: 0.017, electrodes: HRA_ELECTRODES },
  his: { id: 'his', color: '#4ade80', radius: 0.017, electrodes: HIS_ELECTRODES },
  rv: { id: 'rv', color: '#fb923c', radius: 0.018, electrodes: RV_ELECTRODES },
  grid: { id: 'grid', color: '#a855f7', radius: 0.013, electrodes: buildHdGridElectrodes() }
});

const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

// 26 live polygraph channels of the recording screen. `electrodes` are the indices of the
// two poles of each bipole on its catheter, so the 3D map can flash exactly that pair.
export const EAM3D_CHANNELS = Object.freeze([
  { id: 'II', label: 'II', color: '#f1f5f9', kind: 'surface', catheter: null, pos: [0, 0, 0] },
  { id: 'V1', label: 'V1', color: '#f1f5f9', kind: 'surface', catheter: null, pos: [0, 0, 0] },
  ...Array.from({ length: 10 }, (_, idx) => {
    const pair = 10 - idx; // 19-20 down to 1-2
    const e0 = DUO_ELECTRODES[(pair - 1) * 2];
    const e1 = DUO_ELECTRODES[(pair - 1) * 2 + 1];
    return {
      id: `duo-${pair * 2 - 1}-${pair * 2}`,
      label: `DUO ${pair * 2 - 1}-${pair * 2}`,
      color: '#38bdf8',
      kind: 'atrial',
      catheter: 'duo',
      electrodes: [(pair - 1) * 2, (pair - 1) * 2 + 1],
      pos: midpoint(e0, e1)
    };
  }),
  ...Array.from({ length: 5 }, (_, idx) => {
    const pair = 5 - idx; // 9-10 down to 1-2
    const e0 = CS_ELECTRODES[(5 - pair) * 2];
    const e1 = CS_ELECTRODES[(5 - pair) * 2 + 1];
    return {
      id: `cs-${pair * 2 - 1}-${pair * 2}`,
      label: `CS ${pair * 2 - 1}-${pair * 2}`,
      color: '#e879f9',
      kind: 'cs',
      catheter: 'cs',
      electrodes: [(5 - pair) * 2, (5 - pair) * 2 + 1],
      pos: midpoint(e0, e1)
    };
  }),
  { id: 'hra-d', label: 'HRA d', color: '#facc15', kind: 'atrial', catheter: 'hra', electrodes: [0, 1], pos: midpoint(HRA_ELECTRODES[0], HRA_ELECTRODES[1]) },
  { id: 'hra-p', label: 'HRA p', color: '#facc15', kind: 'atrial', catheter: 'hra', electrodes: [2, 3], pos: midpoint(HRA_ELECTRODES[2], HRA_ELECTRODES[3]) },
  { id: 'his-d', label: 'His d', color: '#4ade80', kind: 'his', catheter: 'his', electrodes: [0, 1], pos: midpoint(HIS_ELECTRODES[0], HIS_ELECTRODES[1]) },
  { id: 'his-p', label: 'His p', color: '#4ade80', kind: 'his', catheter: 'his', electrodes: [2, 3], pos: midpoint(HIS_ELECTRODES[2], HIS_ELECTRODES[3]) },
  { id: 'grid-a12', label: 'Grid A1-A2', color: '#a855f7', kind: 'grid', catheter: 'grid', electrodes: [0, 1], offset: [0, 0, 0], pos: ANCHORS.lvInferolateralScar },
  { id: 'grid-a23', label: 'Grid A2-A3', color: '#a855f7', kind: 'grid', catheter: 'grid', electrodes: [1, 2], offset: [0.06, 0, 0], pos: [ANCHORS.lvInferolateralScar[0] + 0.06, ANCHORS.lvInferolateralScar[1], ANCHORS.lvInferolateralScar[2]] },
  { id: 'grid-a34', label: 'Grid A3-A4', color: '#a855f7', kind: 'grid', catheter: 'grid', electrodes: [2, 3], offset: [0.12, 0, 0], pos: [ANCHORS.lvInferolateralScar[0] + 0.12, ANCHORS.lvInferolateralScar[1], ANCHORS.lvInferolateralScar[2]] },
  { id: 'rv-d', label: 'RV d', color: '#fb923c', kind: 'ventricular', catheter: 'rv', electrodes: [0, 1], pos: midpoint(RV_ELECTRODES[0], RV_ELECTRODES[1]) },
  { id: 'rv-p', label: 'RV p', color: '#fb923c', kind: 'ventricular', catheter: 'rv', electrodes: [2, 3], pos: midpoint(RV_ELECTRODES[2], RV_ELECTRODES[3]) }
]);

export const PACING_CHANNELS = Object.freeze([
  { id: 'rv-d', label: 'RV d', chamber: 'rv', pos: midpoint(RV_ELECTRODES[0], RV_ELECTRODES[1]) },
  { id: 'hra-d', label: 'HRA d', chamber: 'ra', pos: midpoint(HRA_ELECTRODES[0], HRA_ELECTRODES[1]) },
  { id: 'cs-9-10', label: 'CS 9-10', chamber: 'ra', pos: midpoint(CS_ELECTRODES[0], CS_ELECTRODES[1]) },
  { id: 'cs-1-2', label: 'CS 1-2', chamber: 'la', pos: midpoint(CS_ELECTRODES[8], CS_ELECTRODES[9]) },
  { id: 'duo-9-10', label: 'DUO 9-10', chamber: 'ra', pos: midpoint(DUO_ELECTRODES[8], DUO_ELECTRODES[9]) },
  { id: 'grid-a12', label: 'Grid A1-A2', chamber: 'lv', pos: ANCHORS.lvInferolateralScar }
]);

// Predefined 3D ablation lines and lesion sets.
export const EAM3D_ABLATION_LINES = Object.freeze({
  'slow-pathway': {
    id: 'slow-pathway',
    chamber: 'ra',
    lengthMm: 11,
    terminates: ['avnrt'],
    points: [[-0.72, -0.14, -0.16], [-0.68, -0.06, -0.10], [-0.64, 0.02, -0.04], [-0.60, 0.08, 0.01]]
  },
  'cti-line': {
    id: 'cti-line',
    chamber: 'ra',
    lengthMm: 28,
    terminates: ['flutter-typical'],
    points: [[-0.76, -0.44, 0.08], [-0.84, -0.54, 0.01], [-0.94, -0.64, -0.08], [-1.04, -0.76, -0.18]]
  },
  'la-anterior-roof': {
    id: 'la-anterior-roof',
    chamber: 'la',
    lengthMm: 24,
    terminates: ['atrial-scar-flutter'],
    points: [[-0.45, 1.05, -0.48], [-0.24, 1.12, -0.52], [-0.02, 1.10, -0.54], [0.22, 1.02, -0.50]]
  },
  'mitral-isthmus': {
    id: 'mitral-isthmus',
    chamber: 'la',
    lengthMm: 31,
    terminates: ['atrial-scar-flutter', 'avrt-left'],
    points: [[0.26, 0.42, -0.62], [0.32, 0.26, -0.56], [0.36, 0.12, -0.49], [0.40, -0.02, -0.42]]
  },
  'posterior-box': {
    id: 'posterior-box',
    chamber: 'la',
    lengthMm: 38,
    terminates: ['af'],
    points: [[-0.42, 0.65, -0.78], [-0.12, 0.68, -0.84], [0.18, 0.64, -0.80], [0.22, 0.25, -0.78], [-0.38, 0.24, -0.76]]
  },
  'vt-isthmus-dechannel': {
    id: 'vt-isthmus-dechannel',
    chamber: 'lv',
    lengthMm: 19,
    terminates: ['vt-ischemic'],
    points: [[0.64, -0.28, -0.32], [0.72, -0.34, -0.35], [0.81, -0.40, -0.36], [0.89, -0.46, -0.34]]
  },
  // From the lower end of the atriotomy scar to the IVC: closes the corridor between two fixed
  // obstacles (Handbook 8.68). The CTI line does not cross this circuit. 30 mm is a teaching value.
  'scar-ivc-line': {
    id: 'scar-ivc-line',
    chamber: 'ra',
    lengthMm: 30,
    terminates: ['ra-incisional-flutter'],
    points: [[-1.58, -0.30, 0.02], [-1.53, -0.62, -0.08], [-1.42, -0.90, -0.18], [-1.18, -1.10, -0.28]]
  },
  'rvot-focus': {
    id: 'rvot-focus',
    chamber: 'rv',
    lengthMm: 8,
    terminates: ['pvc-rvot'],
    points: [[-0.22, 0.70, 0.60], [-0.18, 0.73, 0.63], [-0.14, 0.75, 0.61]]
  }
});

// ---- Four-wire catheter placement under fluoroscopy (Handbook 1.3A-B, Figures 1.3b-i and 1.3b-ii) ----
// Candidate positions of each diagnostic catheter, its venous access and the bipolar electrogram it records
// there (relative amplitudes 0..1, teaching values): `egm` is the distal bipole, for the CS the proximal one
// (CS 9-10), whose position the landmark rule reads. The list order is the order of the Previous / Next buttons. The standard positions reuse the workstation's
// catheters, except the RV apex (the workstation's RV catheter lies near the moderator band).
export const FLUORO_VIEWS = Object.freeze(['pa', 'lao30']);
export const PLACEMENT_CATHETERS = Object.freeze(['hra', 'his', 'cs', 'rv']);
export const CS_ROUTES = Object.freeze(['superior', 'femoral']);

const shifted = (pts, [dx, dy, dz]) => Object.freeze(pts.map(([x, y, z]) => [x + dx, y + dy, z + dz].map((v) => Number(v.toFixed(3)))));
/** Four electrodes from the tip towards `toward`, `step` apart (atlas units). */
function quadFrom(tip, toward, step) {
  const d = toward.map((v, i) => v - tip[i]);
  const n = Math.hypot(...d) || 1;
  return Object.freeze([0, 1, 2, 3].map((k) => tip.map((v, i) => Number((v + (d[i] / n) * step * k).toFixed(3)))));
}
// CS course from the RA through the os along the posterior AV groove (two RA points, the ten standard
// electrodes, then the great cardiac vein): a CS position is ten consecutive points of it.
const CS_TRACK = Object.freeze([[-1.02, -0.26, -0.02], [-0.86, -0.21, -0.14], ...CS_ELECTRODES, [0.50, 0.31, -0.36], [0.57, 0.40, -0.30]]);
const csAt = (k) => Object.freeze(CS_TRACK.slice(k, k + 10));
const RV_TOWARD = [-0.30, -0.30, 0.55];

export const PLACEMENT_SITES = Object.freeze({
  hra: Object.freeze({
    standard: 'svc-ra-junction',
    start: 'low-lateral',
    sites: Object.freeze([
      { id: 'low-lateral', electrodes: shifted(HRA_ELECTRODES, [-0.08, -0.75, -0.02]), egm: { a: 0.9, h: 0, v: 0.15 } },
      { id: 'svc-ra-junction', electrodes: HRA_ELECTRODES, egm: { a: 0.9, h: 0, v: 0.05 } },
      { id: 'svc', electrodes: shifted(HRA_ELECTRODES, [0.04, 0.55, -0.10]), egm: { a: 0.2, h: 0, v: 0 } },
      { id: 'high-septal', electrodes: shifted(HRA_ELECTRODES, [0.50, -0.30, -0.20]), egm: { a: 0.85, h: 0, v: 0.1 } }
    ])
  }),
  his: Object.freeze({
    standard: 'superior-ta',
    start: 'atrial',
    sites: Object.freeze([
      { id: 'atrial', electrodes: shifted(HIS_ELECTRODES, [-0.36, 0, -0.18]), egm: { a: 0.9, h: 0.1, v: 0.1 } },
      { id: 'superior-ta', electrodes: HIS_ELECTRODES, egm: { a: 0.5, h: 0.5, v: 0.6 } },
      { id: 'ventricular', electrodes: shifted(HIS_ELECTRODES, [0.25, -0.12, 0.18]), egm: { a: 0.1, h: 0.1, v: 1 } },
      { id: 'inferior-ta', electrodes: shifted(HIS_ELECTRODES, [-0.12, -0.42, -0.18]), egm: { a: 0.6, h: 0, v: 0.5 } }
    ])
  }),
  cs: Object.freeze({
    standard: 'os-at-spine',
    start: 'shallow',
    sites: Object.freeze([
      { id: 'shallow', electrodes: csAt(0), egm: { a: 0.8, h: 0, v: 0.1 } },
      { id: 'os-at-spine', electrodes: csAt(2), egm: { a: 0.7, h: 0, v: 0.5 } },
      { id: 'deep', electrodes: csAt(4), egm: { a: 0.6, h: 0, v: 0.6 } }
    ])
  }),
  rv: Object.freeze({
    standard: 'apex',
    start: 'mid',
    sites: Object.freeze([
      { id: 'inflow', electrodes: quadFrom([-0.25, -0.40, 0.55], [-0.62, -0.05, 0.22], 0.12), egm: { a: 0.35, h: 0, v: 0.8 } },
      { id: 'mid', electrodes: quadFrom([0.45, -0.85, 0.95], RV_TOWARD, 0.15), egm: { a: 0, h: 0, v: 1 } },
      { id: 'apex', electrodes: quadFrom([0.90, -1.24, 0.86], RV_TOWARD, 0.15), egm: { a: 0, h: 0, v: 1 } },
      { id: 'rvot', electrodes: quadFrom([-0.10, 0.66, 0.66], [-0.30, -0.10, 0.55], 0.15), egm: { a: 0.05, h: 0, v: 0.9 } }
    ])
  })
});

// Vertebral bodies behind the heart (teaching geometry). Placed so that in the PA projection the proximal CS
// bipole of the standard position (CS 9-10, near the os) overlies their lateral border (Handbook 1.3B). The
// handbook does not name the side; the usual lab picture is used: the os sits on the patient's left border
// of the spine, femoral catheters climb over its right half and the heart lies mostly to the left.
const CS_PROXIMAL_X = (CS_ELECTRODES[0][0] + CS_ELECTRODES[1][0]) / 2;
export const SPINE = Object.freeze({ halfWidth: 0.45, halfDepth: 0.38, centerX: Number((CS_PROXIMAL_X - 0.45).toFixed(3)), centerZ: -1.45, top: 1.9, bottom: -1.9, body: 0.5, disc: 0.12, borderX: Number(CS_PROXIMAL_X.toFixed(3)) });
// Venous entry of the shafts: femoral catheters come up through the IVC, superior ones down through the SVC.
export const VENOUS_ENTRY = Object.freeze({ femoral: Object.freeze([-1.10, -1.95, -0.22]), superior: Object.freeze([-1.00, 1.95, -0.05]) });
