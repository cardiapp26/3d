/*
 * Point-by-point RF ablation on the 3D map (pure, no DOM). Each lesion sits on
 * one of the predefined lines (EAM3D_ABLATION_LINES) at a position along it in
 * mm, with a small sideways drift that grows when contact is poor.
 *
 * Teaching approximations, not device data:
 * - lesion index from contact force, power and time, with the exponents of the
 *   published force-power-time index: 10.4 * (sum CF^0.68 * P^1.63 * dt)^0.35;
 * - depth about index / 95 mm, wider and shallower at 50 W short applications;
 * - a line blocks when the gaps between lesions that reach the wall are all
 *   <= 6 mm and the first and last lesions sit within 3 mm of its ends;
 *   a lesion reaching 75% of the wall blocks while fresh (oedema) but only a
 *   full-thickness lesion still blocks after the 20-minute wait;
 * - safety: oesophageal temperature on the posterior LA wall, the compact AV
 *   node above the slow pathway, steam pop at high force and power;
 * - tip and generator (Handbook 8.1B-C, 8.8A): 4 mm, 8 mm or irrigated tip,
 *   power or temperature control (60 C), normal or low blood flow; a tip that
 *   overheats its interface (100 C) chars, impedance rises and the generator cuts
 *   off; a non-irrigated tip has a steady-state depth ceiling (50 C isotherm);
 *   optional pectinate ridges across the CTI need a deeper lesion.
 */
import { EAM3D_ABLATION_LINES } from './eam3d-model.js';

export const RF_POWERS = Object.freeze([30, 35, 40, 50]);
export const RF_SPACINGS_MM = Object.freeze([4, 5, 6, 8]);
export const RF_FORCE_RANGE = Object.freeze({ min: 0, max: 40, low: 10, high: 30 });
export const RF_MAX_GAP_MM = 6;
export const RF_END_TOLERANCE_MM = 3;
export const RF_LINE_RADIUS_MM = 3;
export const RF_ACUTE_FRACTION = 0.75;
export const RF_MAX_SECONDS = 60;
export const RF_HPSD_MAX_SECONDS = 20;
export const RF_BASE_TEMP_C = 36.8;
export const RF_ESOPHAGUS_LIMIT_C = 39;

/** Tissue along each line: wall thickness (mm), lesion index target, nearby structure at risk. */
export const RF_LINE_TISSUE = Object.freeze({
  'slow-pathway': { wallMm: 3, target: [350, 450], hazard: 'avnode' },
  'cti-line': { wallMm: 4.5, target: [450, 550], hazard: 'none' },
  'la-anterior-roof': { wallMm: 3.5, target: [400, 500], hazard: 'none' },
  'mitral-isthmus': { wallMm: 4.5, target: [450, 550], hazard: 'circumflex' },
  'posterior-box': { wallMm: 2.5, target: [300, 400], hazard: 'esophagus' },
  'vt-isthmus-dechannel': { wallMm: 6, target: [500, 600], hazard: 'none' },
  // Lateral RA free wall below an atriotomy scar (teaching values, like the other lines).
  'scar-ivc-line': { wallMm: 3.5, target: [400, 500], hazard: 'none' },
  'rvot-focus': { wallMm: 4, target: [400, 500], hazard: 'none' }
});

/**
 * Pectinate ridges across the subeustachian isthmus (Handbook 8.8A: an 8 mm tip makes full-thickness
 * lesions across them "where a 4-mm tip may fail"). Crest positions, crest width and wall are teaching
 * values; the book gives none. Off unless the console's ridged-isthmus option is on.
 */
export const RF_RIDGES = Object.freeze({
  'cti-line': Object.freeze({ crestsMm: Object.freeze([12, 22]), halfWidthMm: 1.5, wallMm: 6.5 })
});

// ---- Tip, generator mode and blood flow (Handbook 8.1B-C, 8.8A) --------------------
export const RF_TIPS = Object.freeze(['4mm', '8mm', 'irrigated']);
export const RF_MODES = Object.freeze(['power', 'temperature']);
/** Servo target of temperature control: "a typical setting might be 60 C" (Handbook 8.1C). */
export const RF_TARGET_TEMP_C = 60;
/** Interface temperature of gas formation and char (Handbook 8.1C keeps the interface below 100 C). */
export const RF_CHAR_C = 100;
const BLOOD_C = 37;
/** Approach to steady state: "between 5 and 20 s" (Handbook 8.1B); the time constant is a teaching value. */
const HEAT_TAU_S = 4;
/** The tip sensor reads below the interface (Handbook 8.1C); this gain is a teaching value. */
const INTERFACE_GAIN = 1.8;
/** Blood cooling at a low-flow site (venous structure) against normal flow: teaching value. */
export const RF_LOW_FLOW_COOLING = 0.35;
/** Impedance rise at a char cut-off (ohm): teaching value. */
const CUTOFF_DZ = 40;

/**
 * Per tip, teaching values anchored on the book:
 * riseCPerW: measured tip rise per watt at steady state in normal flow (4 mm: 30 W reaches the typical 60 C);
 * ceilMm at refW: steady-state lesion depth (4 mm: 30 W gives 4-5 mm, Handbook 8.1C; 8 mm: up to four times
 * the volume, so the cube root of 4 times the depth, Handbook 8.8A; its 50 W reference is a model choice).
 * The irrigated tip keeps the index model with no ceiling and no cut-off (the book says only that
 * irrigation cools further and makes larger lesions).
 */
export const RF_TIP_SPECS = Object.freeze({
  '4mm': Object.freeze({ riseCPerW: (RF_TARGET_TEMP_C - BLOOD_C) / 30, ceilMm: 4.5, refW: 30, irrigated: false }),
  '8mm': Object.freeze({ riseCPerW: 0.4, ceilMm: Math.round(4.5 * Math.cbrt(4) * 10) / 10, refW: 50, irrigated: false }),
  irrigated: Object.freeze({ riseCPerW: 0, ceilMm: Infinity, refW: 50, irrigated: true })
});

const INDEX_SCALE = 10.4;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;

export const lineTissue = (lineId) => RF_LINE_TISSUE[lineId] || RF_LINE_TISSUE['cti-line'];
export const hasRidges = (lineId) => Boolean(RF_RIDGES[lineId]);

/** Wall (mm) under sMm: a ridge crest when the ridged isthmus is on, else the line's wall. */
export function wallAt(lineId, sMm, ridged = false, reachMm = null) {
  const ridge = ridged ? RF_RIDGES[lineId] : null;
  const reach = reachMm ?? ridge?.halfWidthMm;
  return ridge && ridge.crestsMm.some((c) => Math.abs(sMm - c) <= reach) ? ridge.wallMm : lineTissue(lineId).wallMm;
}

/** Target index range at sMm, scaled to the local wall (a ridge crest needs a deeper lesion). */
export function targetAt(lineId, sMm, ridged = false) {
  const tissue = lineTissue(lineId);
  const k = wallAt(lineId, sMm, ridged) / tissue.wallMm;
  return tissue.target.map((v) => Math.round(v * k));
}

const tipSpec = (tip) => RF_TIP_SPECS[tip] || RF_TIP_SPECS.irrigated;
const heatFraction = (t) => 1 - Math.exp(-Math.max(0, t) / HEAT_TAU_S);

/** Measured tip rise per watt at this site: less blood cooling at a low-flow site. */
export const risePerW = (tip, lowFlow = false) => tipSpec(tip).riseCPerW / (lowFlow ? RF_LOW_FLOW_COOLING : 1);

/** Generator output after t s: the set power, or less in temperature mode once the tip nears 60 C. */
export function generatorPower({ tip, mode, lowFlow, powerW }, t) {
  if (tipSpec(tip).irrigated || mode !== 'temperature') return powerW;
  const heat = risePerW(tip, lowFlow) * heatFraction(t);
  return heat > 0 ? Math.min(powerW, (RF_TARGET_TEMP_C - BLOOD_C) / heat) : powerW;
}

/** Tip sensor and electrode-tissue interface temperatures (C) after t s at deliveredW. */
export function tipTemperatures(tip, lowFlow, deliveredW, t) {
  if (tipSpec(tip).irrigated) {
    const c = 33.5 + 0.09 * deliveredW + 2 * (1 - Math.exp(-t / 5));
    return { tipC: c, interfaceC: c };
  }
  const tipC = BLOOD_C + deliveredW * risePerW(tip, lowFlow) * heatFraction(t);
  return { tipC, interfaceC: BLOOD_C + INTERFACE_GAIN * (tipC - BLOOD_C) };
}

/** Steady-state depth ceiling (mm) of a non-irrigated tip at a mean delivered power. */
export function depthCeiling(tip, meanW) {
  const spec = tipSpec(tip);
  return spec.irrigated ? Infinity : spec.ceilMm * Math.cbrt(clamp(meanW / spec.refW, 0, 1));
}

/** First line that ends the scenario, or the CTI line. */
export function defaultLineFor(scenarioId) {
  const hit = Object.values(EAM3D_ABLATION_LINES).find((line) => line.terminates.includes(scenarioId));
  return hit ? hit.id : 'cti-line';
}

/** Dose rate of one second of RF at this contact force (g) and power (W). */
export const doseRate = (forceG, powerW) => Math.pow(Math.max(0, forceG), 0.68) * Math.pow(Math.max(0, powerW), 1.63);
export const indexFromDose = (dose) => (dose > 0 ? INDEX_SCALE * Math.pow(dose, 0.35) : 0);

/** Seconds of steady contact needed to reach an index. */
export function secondsToIndex(index, forceG, powerW) {
  const rate = doseRate(forceG, powerW);
  return rate > 0 ? Math.pow(index / INDEX_SCALE, 1 / 0.35) / rate : Infinity;
}

/**
 * Lesion depth and width (mm) for an index; 50 W short (irrigated) lesions are wider for their depth.
 * ceilMm caps the depth at a non-irrigated tip's steady state.
 */
export function lesionGeometry(index, powerW, { ceilMm = Infinity, hpsd = powerW >= 50 } = {}) {
  const depthMm = Math.min(index / 95, ceilMm);
  return { depthMm: round1(depthMm), diameterMm: round1(depthMm * (hpsd ? 2 : 1.6) + 1) };
}

/** Contact force with breathing (4 s) and heartbeat (0.8 s) around the set value. */
export function liveForce(targetG, tSec) {
  const swing = 1 + 0.22 * Math.sin((2 * Math.PI * tSec) / 0.8) + 0.12 * Math.sin((2 * Math.PI * tSec) / 4);
  return Math.max(0, targetG * swing);
}

/** Deterministic pseudo-random number in [0, 1) for a seed. */
function seeded(seed) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Sideways drift (mm) of the tip during one application: larger with poor contact. */
export function driftMm(forceG, seed) {
  const sigma = forceG < 5 ? 2.5 : forceG < RF_FORCE_RANGE.low ? 1.2 : forceG <= RF_FORCE_RANGE.high ? 0.5 : 0.4;
  const u1 = Math.max(1e-6, seeded(seed * 2 + 1));
  const u2 = seeded(seed * 2 + 2);
  const normal = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return round1(clamp(normal * sigma, -5, 5));
}

// ---- Geometry on the 3D atlas ------------------------------------------------

function polyline(lineId) {
  const pts = EAM3D_ABLATION_LINES[lineId].points;
  const lengths = [0];
  for (let i = 1; i < pts.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  }
  return { pts, lengths, total: lengths[lengths.length - 1] };
}

/** Atlas units per mm along a line. */
export const unitsPerMm = (lineId) => polyline(lineId).total / EAM3D_ABLATION_LINES[lineId].lengthMm;

/** Atlas point at sMm along the line, offsetMm to its side. */
export function pointOnLine(lineId, sMm, offsetMm = 0) {
  const { pts, lengths, total } = polyline(lineId);
  const upm = total / EAM3D_ABLATION_LINES[lineId].lengthMm;
  const u = clamp(sMm * upm, 0, total);
  let i = 1;
  while (i < pts.length - 1 && lengths[i] < u) i++;
  const a = pts[i - 1], b = pts[i];
  const seg = lengths[i] - lengths[i - 1] || 1;
  const f = (u - lengths[i - 1]) / seg;
  const p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f);
  const tan = [0, 1, 2].map((k) => (b[k] - a[k]) / seg);
  // Side direction: tangent x view axis (z), or x y when the line runs along z.
  let side = [tan[1], -tan[0], 0];
  if (Math.hypot(...side) < 0.2) side = [0, tan[2], -tan[1]];
  const n = Math.hypot(...side) || 1;
  return p.map((v, k) => Number((v + (side[k] / n) * offsetMm * upm).toFixed(4)));
}

// ---- One application ---------------------------------------------------------

/**
 * Start an application at sMm on the line. tip, mode, lowFlow and ridged default to the irrigated tip in
 * power control at a normal-flow site on a smooth wall (the console's original behaviour).
 * @returns {object} delivery state for stepDelivery()
 */
export function startDelivery({ lineId, sMm, powerW, forceG, seed = 1, autoStop = true, esophagusC = RF_BASE_TEMP_C, maxSeconds = null,
  tip = 'irrigated', mode = 'power', lowFlow = false, ridged = false }) {
  const line = EAM3D_ABLATION_LINES[lineId];
  const s = clamp(sMm, 0, line.lengthMm);
  const irrigated = tipSpec(tip).irrigated;
  return Object.freeze({
    lineId,
    sMm: s,
    offsetMm: driftMm(forceG, seed),
    powerW,
    forceG,
    autoStop,
    maxSeconds: maxSeconds ?? (irrigated && powerW >= 50 ? RF_HPSD_MAX_SECONDS : RF_MAX_SECONDS),
    seed,
    tip: RF_TIP_SPECS[tip] ? tip : 'irrigated',
    mode: mode === 'temperature' ? 'temperature' : 'power',
    lowFlow: Boolean(lowFlow),
    target: targetAt(lineId, s, ridged),
    t: 0,
    dose: 0,
    forceSum: 0,
    energy: 0,
    cf: forceG,
    deliveredW: powerW,
    tipC: tipTemperatures(tip, lowFlow, powerW, 0).tipC,
    index: 0,
    baseZ: Math.round(112 + 8 * Math.sin(seed * 1.7 + sMm)),
    esophagusC,
    junctional: false,
    stopReason: null
  });
}

/** Why an application stops now, or null. */
function stopReasonFor(d, { t, index, deliveredW, interfaceC, esophagusC }) {
  const tissue = lineTissue(d.lineId);
  const length = EAM3D_ABLATION_LINES[d.lineId].lengthMm;
  const nearNode = tissue.hazard === 'avnode' && d.sMm > 0.75 * length;
  if ((d.forceG >= 30 && deliveredW >= 40 && t >= 15) || index >= d.target[1] + 300) return 'pop';
  if (interfaceC >= RF_CHAR_C) return 'impedance';
  if (esophagusC >= RF_ESOPHAGUS_LIMIT_C) return 'esophagus';
  if (nearNode && t >= 3) return 'avblock';
  if (d.autoStop && index >= d.target[0] + (d.target[1] - d.target[0]) / 2) return 'target';
  if (t >= d.maxSeconds) return 'max';
  return null;
}

/** Advance an application by dtSec of RF; returns the next state (stopped once stopReason is set). */
export function stepDelivery(d, dtSec) {
  if (d.stopReason || !(dtSec > 0)) return d;
  const tissue = lineTissue(d.lineId);
  const t = d.t + dtSec;
  const cf = liveForce(d.forceG, t);
  const deliveredW = generatorPower(d, t);
  const { tipC, interfaceC } = tipTemperatures(d.tip, d.lowFlow, deliveredW, t);
  const dose = d.dose + doseRate(cf, deliveredW) * dtSec;
  const index = indexFromDose(dose);
  const length = EAM3D_ABLATION_LINES[d.lineId].lengthMm;
  const esophagusC = tissue.hazard === 'esophagus' ? d.esophagusC + 0.0022 * deliveredW * dtSec : d.esophagusC;
  const junctional = tissue.hazard === 'avnode' && t >= 3 && d.sMm >= 0.2 * length;
  const stopReason = stopReasonFor(d, { t, index, deliveredW, interfaceC, esophagusC });
  return Object.freeze({
    ...d, t, cf, dose, forceSum: d.forceSum + cf * dtSec, energy: d.energy + deliveredW * dtSec,
    deliveredW, tipC, index, esophagusC, junctional, stopReason
  });
}

export const stopDelivery = (d) => (d.stopReason ? d : Object.freeze({ ...d, stopReason: 'user' }));

/** Mean delivered power (W) of an application so far. */
const meanPower = (d) => (d.t > 0 ? d.energy / d.t : d.deliveredW);

/** Live readouts of an application: impedance fall (rise at a char cut-off), tip temperature, lesion size. */
export function deliveryReadout(d) {
  const dZ = d.stopReason === 'pop' ? -25 : d.stopReason === 'impedance' ? -CUTOFF_DZ : Math.min(18, d.index / 32);
  const irrigated = tipSpec(d.tip).irrigated;
  const geo = lesionGeometry(d.index, d.powerW, { ceilMm: depthCeiling(d.tip, meanPower(d)), hpsd: irrigated && d.powerW >= 50 });
  return {
    t: round1(d.t),
    cf: Math.round(d.cf),
    z: Math.round(d.baseZ - dZ),
    dZ: Math.round(dZ),
    tipC: round1(d.tipC),
    deliveredW: Math.round(d.deliveredW),
    index: Math.round(d.index),
    ...geo,
    esophagusC: round1(d.esophagusC)
  };
}

/** The lesion an application leaves. */
export function finishDelivery(d, id) {
  const r = deliveryReadout(d);
  return Object.freeze({
    id,
    lineId: d.lineId,
    sMm: round1(d.sMm),
    offsetMm: d.offsetMm,
    powerW: d.powerW,
    deliveredW: Math.round(meanPower(d)),
    tip: d.tip,
    forceG: d.t > 0 ? Math.round(d.forceSum / d.t) : d.forceG,
    seconds: r.t,
    index: r.index,
    depthMm: r.depthMm,
    diameterMm: r.diameterMm,
    dZ: r.dZ,
    pop: d.stopReason === 'pop',
    cutoff: d.stopReason === 'impedance',
    stopReason: d.stopReason,
    aged: false,
    pos: pointOnLine(d.lineId, d.sMm, d.offsetMm)
  });
}

/** Run a whole application at once (tests, demo lines). */
export function deliverAtOnce(opts, id, dtSec = 0.1) {
  let d = startDelivery(opts);
  while (!d.stopReason) d = stepDelivery(d, dtSec);
  return { lesion: finishDelivery(d, id), delivery: d };
}

// ---- Line continuity ---------------------------------------------------------

/** Fraction of the wall a lesion must reach: 75% while fresh, the full wall after the wait. */
const wallFraction = (lesion) => (lesion.aged ? 1 : RF_ACUTE_FRACTION);

/** Depth (mm) a lesion needs where it sits (a ridge crest when the ridged isthmus is on). */
export const depthNeeded = (lesion, { ridged = false } = {}) => wallAt(lesion.lineId, lesion.sMm, ridged) * wallFraction(lesion);

/** 'durable' | 'acute' | 'weak' for a lesion's depth against the wall under it. */
export function lesionGrade(lesion, { ridged = false } = {}) {
  const wall = wallAt(lesion.lineId, lesion.sMm, ridged);
  if (lesion.depthMm >= wall) return 'durable';
  if (!lesion.aged && lesion.depthMm >= wall * RF_ACUTE_FRACTION) return 'acute';
  return 'weak';
}

/**
 * Ridge crests no lesion closes: a crest needs a lesion within half the allowed spacing that reaches
 * the ridge wall, so stepping past a crest with shallow lesions leaves it open.
 */
function openCrests(lineId, onLine, ridged) {
  const ridge = ridged ? RF_RIDGES[lineId] : null;
  if (!ridge) return [];
  const half = RF_MAX_GAP_MM / 2;
  const closes = (c) => onLine.some((l) => Math.abs(l.sMm - c) <= half && l.depthMm >= ridge.wallMm * wallFraction(l));
  return ridge.crestsMm.filter((c) => !closes(c)).map((c) => ({ fromMm: c - ridge.halfWidthMm, toMm: c + ridge.halfWidthMm }));
}

/** Sorted gaps with overlapping ones joined. */
function mergeGaps(gaps) {
  return [...gaps].sort((a, b) => a.fromMm - b.fromMm).reduce((out, g) => {
    const prev = out[out.length - 1];
    return prev && g.fromMm <= prev.toMm
      ? [...out.slice(0, -1), { fromMm: prev.fromMm, toMm: Math.max(prev.toMm, g.toMm) }]
      : [...out, { ...g }];
  }, []);
}

/** Gaps, coverage and block of one line from its lesions; { ridged } adds the CTI pectinate ridges. */
export function evaluateLine(lineId, lesions, { ridged = false } = {}) {
  const length = EAM3D_ABLATION_LINES[lineId].lengthMm;
  const onLine = lesions.filter((l) => l.lineId === lineId && Math.abs(l.offsetMm) <= RF_LINE_RADIUS_MM);
  const good = onLine.filter((l) => l.depthMm >= depthNeeded(l, { ridged })).sort((a, b) => a.sMm - b.sMm);
  // A gap is the stretch no lesion covers (each covers half the allowed spacing on either side).
  const half = RF_MAX_GAP_MM / 2;
  const gaps = [];
  if (!good.length) {
    gaps.push({ fromMm: 0, toMm: length });
  } else {
    if (good[0].sMm > RF_END_TOLERANCE_MM) gaps.push({ fromMm: 0, toMm: Math.max(0, good[0].sMm - half) });
    for (let i = 1; i < good.length; i++) {
      const a = good[i - 1], b = good[i];
      if (Math.hypot(b.sMm - a.sMm, b.offsetMm - a.offsetMm) > RF_MAX_GAP_MM) {
        const mid = (a.sMm + b.sMm) / 2;
        gaps.push({ fromMm: Math.min(a.sMm + half, mid), toMm: Math.max(b.sMm - half, mid) });
      }
    }
    const last = good[good.length - 1];
    if (length - last.sMm > RF_END_TOLERANCE_MM) gaps.push({ fromMm: Math.min(length, last.sMm + half), toMm: length });
  }
  const allGaps = mergeGaps([...gaps, ...openCrests(lineId, onLine, ridged)]);
  let covered = 0, reach = 0;
  for (const l of good) {
    const from = Math.max(reach, l.sMm - RF_MAX_GAP_MM / 2, 0);
    const to = Math.min(length, l.sMm + RF_MAX_GAP_MM / 2);
    if (to > from) covered += to - from;
    reach = Math.max(reach, to);
  }
  return {
    lineId,
    lengthMm: length,
    complete: allGaps.length === 0,
    gaps: allGaps.map((g) => ({ fromMm: round1(g.fromMm), toMm: round1(g.toMm) })),
    coveragePct: Math.round((100 * covered) / length),
    lesions: onLine.length,
    good: good.length,
    weak: onLine.length - good.length,
    missed: lesions.filter((l) => l.lineId === lineId).length - onLine.length
  };
}

/** Lines whose lesions block conduction now. */
export function blockedLines(lesions, anatomy = {}) {
  const ids = [...new Set(lesions.map((l) => l.lineId))];
  return new Set(ids.filter((id) => evaluateLine(id, lesions, anatomy).complete));
}

/** The 20-minute wait: oedema settles, every lesion is judged on full thickness. */
export const ageLesions = (lesions) => lesions.map((l) => (l.aged ? l : Object.freeze({ ...l, aged: true })));

/**
 * Lesions every 5 mm at the middle of the target index (the demo "complete line", irrigated tip);
 * with { ridged } the lesions within reach of a ridge crest get the deeper crest target.
 */
export function idealLesions(lineId, firstId = 1, { ridged = false } = {}) {
  const { lengthMm } = EAM3D_ABLATION_LINES[lineId];
  const tissue = lineTissue(lineId);
  const powerW = tissue.hazard === 'esophagus' ? 50 : 35;
  const forceG = 15;
  const positions = [];
  for (let s = Math.min(2, lengthMm / 2); s < lengthMm - 2; s += 5) positions.push(s);
  positions.push(Math.max(positions[positions.length - 1] ?? 0, lengthMm - 2));
  return [...new Set(positions)].map((s, k) => {
    const index = ((tissue.target[0] + tissue.target[1]) / 2) * (wallAt(lineId, s, ridged, RF_MAX_GAP_MM / 2) / tissue.wallMm);
    return Object.freeze({
      id: firstId + k, lineId, sMm: round1(s), offsetMm: 0, powerW, forceG, seconds: round1(secondsToIndex(index, forceG, powerW)),
      index: Math.round(index), ...lesionGeometry(index, powerW), dZ: Math.round(Math.min(18, index / 32)), pop: false, stopReason: 'target', aged: false,
      pos: pointOnLine(lineId, s, 0)
    });
  });
}
