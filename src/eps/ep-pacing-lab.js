import { HV, ev, far, mono, merge, A_TYPICAL, A_LEFT_LAT, A_INF_PS } from './ep-beats.js';
import { ref, cal, measure } from './ep-cases.js';
import { SIM_CASES } from './ep-maneuver-sim.js';
import { AVRT_LOCALIZATIONS } from './svt-avrt-localizations.js';

/*
 * Atrial pacing and preexcitation laboratory (research/EASY_ECG_EP_OZGUN_GELISTIRME_RAPORU.md,
 * phase A; source matrix and storyboard: research/EP_ATRIYAL_PACING_KAYNAK_STORYBOARD.md).
 * The learner sets the drive (S1 x N), an optional extrastimulus (S2) and the
 * pacing site; deliverPacing() runs a beat-by-beat model and returns a
 * recording in the catalog's shape. AV nodal conduction time depends on the
 * recovery time (His to the next atrial input), so decrement, Wenckebach and
 * the AH jump of dual pathways come out of the model, not out of a lookup.
 * The accessory pathway conducts without decrement until its refractory
 * period. A single echo is modeled after the test beat only; no sustained
 * tachycardia. Measurements are read from the events. Pure and deterministic;
 * every number is a designed teaching value, not a measured interval.
 * Handbook ch. 5 (5.1A, 5.5, 5.8B): catalog cases with a pathway also offer
 * comparison substrates (latent left lateral, right free wall, posteroseptal,
 * rate-dependent atrioventricular and atriofascicular) and the tricuspid
 * annular (Halo) pacing sites used to find the shortest stimulus-to-delta.
 */

export const PACE_SITES = Object.freeze(['hra', 'cs-prox', 'cs-dist', 'halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12']);
export const PACE_MODES = Object.freeze(['extra', 'incremental']);
export const PACE_COUNTS = Object.freeze([4, 6, 8]);
export const PACE_RANGE = Object.freeze({ s1: Object.freeze({ min: 300, max: 700, step: 10 }), s2: Object.freeze({ min: 180, max: 500, step: 10 }) });
/** Answers to "which route conducted the test beat?". */
export const PACE_ANSWERS = Object.freeze(['avn', 'avn-slow', 'ap', 'fusion', 'none']);

/**
 * A stimulus closer than this to the previous captured one finds refractory atrium. A single value is a
 * simplification of this lab: the atrial ERP shortens at a faster drive (Handbook 2.5A; the live lab models it,
 * ep-live-substrates.js RESTITUTION).
 */
export const ATRIAL_ERP = 200;
/** Critical AH for a single slow-fast echo in this model (source P6: echoes follow a critical AH). */
export const ECHO_AH = 210;
const AP_V_DELAY = 40;       // atrial end to ventricular end of the pathway, non-decremental (P9)
const AP_ERP = 270;          // antegrade refractory period at the atrial end (P11)
const AP_RETRO_ERP = 250;    // retrograde recovery after the pathway's last activation
const V_TO_ANNULUS = 15;     // normal ventricular activation reaching the pathway's ventricular end
const DELTA_SPAN = 120;      // lead of the pathway V over the normal V giving full preexcitation (P10)
const START = 200;

const HALO = Object.freeze(['halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12']);
const CS = Object.freeze(['cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12']);
const ATRIAL_BASE = Object.freeze(['hra', 'his-p', 'his-d', ...CS]);
const ATRIAL = Object.freeze([...ATRIAL_BASE, ...HALO]);
const SITE_CHANNEL = Object.freeze({ hra: 'hra', 'cs-prox': 'cs-910', 'cs-dist': 'cs-12', ...Object.fromEntries(HALO.map((ch) => [ch, ch])) });
const SITE_LABEL = Object.freeze({
  hra: { tr: 'HRA', en: 'HRA' }, 'cs-prox': { tr: 'CS proksimal', en: 'proximal CS' }, 'cs-dist': { tr: 'CS distal', en: 'distal CS' },
  ...Object.fromEntries(HALO.map((ch, i) => { const pair = `Halo ${9 - 2 * i}-${10 - 2 * i}`; return [ch, { tr: pair, en: pair }]; }))
});
/**
 * Stimulus to local atrial activation on each channel, per pacing site (ms).
 * Halo 9-10 sits at the high anterolateral, 1-2 at the low lateral tricuspid
 * annulus next to the CTI (ep-cases.js); the spread from Halo 5-6 follows the
 * right lateral retrograde sequence of svt-avrt-localizations.js.
 */
const SITE_A = Object.freeze({
  hra: Object.freeze({ hra: 5, 'his-p': 38, 'his-d': 40, 'cs-910': 50, 'cs-78': 58, 'cs-56': 65, 'cs-34': 73, 'cs-12': 80, 'halo-910': 15, 'halo-78': 25, 'halo-56': 35, 'halo-34': 45, 'halo-12': 55 }),
  'cs-prox': Object.freeze({ 'cs-910': 5, 'cs-78': 14, 'cs-56': 22, 'his-d': 25, 'his-p': 27, 'cs-34': 30, 'cs-12': 38, hra: 55, 'halo-12': 52, 'halo-34': 61, 'halo-56': 68, 'halo-78': 65, 'halo-910': 58 }),
  'cs-dist': Object.freeze({ 'cs-12': 5, 'cs-34': 14, 'cs-56': 22, 'cs-78': 30, 'cs-910': 38, 'his-p': 58, 'his-d': 60, hra: 85, 'halo-12': 85, 'halo-34': 95, 'halo-56': 100, 'halo-78': 95, 'halo-910': 88 }),
  'halo-910': Object.freeze({ 'halo-910': 5, 'halo-78': 17, hra: 20, 'halo-56': 30, 'halo-34': 42, 'halo-12': 52, 'his-p': 40, 'his-d': 42, 'cs-910': 60, 'cs-78': 70, 'cs-56': 80, 'cs-34': 92, 'cs-12': 102 }),
  'halo-78': Object.freeze({ 'halo-78': 5, 'halo-910': 17, 'halo-56': 17, hra: 28, 'halo-34': 30, 'halo-12': 40, 'his-p': 42, 'his-d': 44, 'cs-910': 57, 'cs-78': 67, 'cs-56': 77, 'cs-34': 89, 'cs-12': 99 }),
  'halo-56': Object.freeze({ 'halo-56': 5, 'halo-78': 17, 'halo-34': 19, 'halo-910': 30, 'halo-12': 35, hra: 39, 'his-p': 43, 'his-d': 45, 'cs-910': 53, 'cs-78': 63, 'cs-56': 73, 'cs-34': 85, 'cs-12': 95 }),
  'halo-34': Object.freeze({ 'halo-34': 5, 'halo-56': 17, 'halo-12': 17, 'halo-78': 30, 'halo-910': 42, hra: 48, 'his-p': 46, 'his-d': 48, 'cs-910': 45, 'cs-78': 55, 'cs-56': 65, 'cs-34': 77, 'cs-12': 87 }),
  'halo-12': Object.freeze({ 'halo-12': 5, 'halo-34': 17, 'halo-56': 30, 'halo-78': 42, 'halo-910': 54, hra: 58, 'cs-910': 35, 'cs-78': 45, 'cs-56': 55, 'cs-34': 67, 'cs-12': 77, 'his-p': 47, 'his-d': 49 })
});
/**
 * AV nodal pathways, tried in order: AH = ahMin + gain * exp(-(RT - rtMin) / tau)
 * while RT (His to the next His-region A) is at least rtMin (P1). Dual
 * physiology: the fast pathway blocks first, the slow one takes over (P5).
 */
const NODES = Object.freeze({
  single: Object.freeze([{ path: 'avn', rtMin: 150, ahMin: 75, gain: 150, tau: 100 }]),
  dual: Object.freeze([{ path: 'fast', rtMin: 230, ahMin: 78, gain: 40, tau: 60 }, { path: 'slow', rtMin: 140, ahMin: 170, gain: 120, tau: 70 }]),
  // Teaching node fitted to Handbook Tracing 5.8 (HRA S1S1 600: AH 63 ms; S2 300: AH 93 ms).
  brisk: Object.freeze([{ path: 'avn', rtMin: 150, ahMin: 61, gain: 77, tau: 100 }])
});
// Far-field ventricular timing over the His-Purkinje system (CS and Halo bipoles).
const NODAL_FAR_V = Object.freeze({ 'cs-910': 15, 'cs-78': 17, 'cs-56': 19, 'cs-34': 21, 'cs-12': 23, ...Object.fromEntries(HALO.map((ch) => [ch, 30])) });

const atrialOnly = (offsets) => Object.freeze(Object.fromEntries(Object.entries(offsets).filter(([ch]) => ATRIAL.includes(ch))));

/**
 * Pathway geometry: schematic zone, ventricular activation after the pathway
 * V (His-d V, RV apex, far field per bipole) and the fully preexcited QRS
 * amplitude in II and V1 (the sign gives the delta polarity). Teaching values.
 */
const LEFT_FREE_WALL = Object.freeze({
  zone: 'left-free-wall', qrs: Object.freeze({ ii: 0.9, v1: 0.5 }),
  v: Object.freeze({ his: 40, rv: 55, 'cs-12': 5, 'cs-34': 10, 'cs-56': 15, 'cs-78': 20, 'cs-910': 25 })
});
const RIGHT_FREE_WALL_V = Object.freeze({ his: 30, rv: 25, 'cs-910': 35, 'cs-78': 45, 'cs-56': 55, 'cs-34': 62, 'cs-12': 70, 'halo-56': 5, 'halo-78': 10, 'halo-34': 10, 'halo-910': 15, 'halo-12': 15 });
const RIGHT_FREE_WALL = Object.freeze({ zone: 'right-lateral', qrs: Object.freeze({ ii: 0.7, v1: -0.9 }), v: RIGHT_FREE_WALL_V });
const POSTEROSEPTAL = Object.freeze({
  zone: 'inferior-paraseptal', qrs: Object.freeze({ ii: -0.6, v1: -0.3 }),
  v: Object.freeze({ his: 20, rv: 30, 'cs-910': 5, 'cs-78': 15, 'cs-56': 25, 'cs-34': 35, 'cs-12': 45, 'halo-12': 15, 'halo-34': 22, 'halo-56': 30, 'halo-78': 36, 'halo-910': 42 })
});
// Handbook 5.8B: annular insertion, axis by site (horizontal here), RV apex about 20 ms after the delta onset.
const AV_DECREMENTAL = Object.freeze({ zone: 'right-lateral', qrs: Object.freeze({ ii: 0.5, v1: -0.7 }), v: RIGHT_FREE_WALL_V });
// Handbook 5.8B: insertion into the right bundle near the RV apex, LBBB-like QRS with a left axis, RV apex earliest.
const ATRIOFASCICULAR = Object.freeze({
  zone: 'right-lateral', qrs: Object.freeze({ ii: -0.6, v1: -0.9 }),
  v: Object.freeze({ his: 30, rv: -5, 'cs-910': 40, 'cs-78': 50, 'cs-56': 60, 'cs-34': 68, 'cs-12': 75, ...Object.fromEntries(HALO.map((ch) => [ch, 35])) })
});
const RIGHT_LATERAL_RETRO = AVRT_LOCALIZATIONS.find((l) => l.id === 'avrt-right-lateral').offsets;
/** Decremental pathway delay: base + gain * exp(-(recovery - rtMin) / tau), fitted to Tracing 5.8 (S-delta 142 to 155 ms). */
const DECREMENT = Object.freeze({ gain: 23, rtMin: 250, tau: 100 });

/**
 * Substrate per catalog case: AV nodal model, optional accessory pathway
 * (antegrade or concealed, atrial insertion channel, retrograde sequence
 * relative to the His-d V, geometry), optional slow-fast echo sequence.
 */
export const PACING_CASES = Object.freeze({
  'avnrt-typical': Object.freeze({ node: 'dual', echo: atrialOnly(A_TYPICAL) }),
  'focal-at': Object.freeze({ node: 'single' }),
  'ap-left-lateral': Object.freeze({ node: 'single', ap: Object.freeze({ antegrade: false, insertion: 'cs-12', retro: atrialOnly(SIM_CASES['ap-left-lateral'].a), zone: 'left-free-wall' }) }),
  'ap-inf-paraseptal': Object.freeze({ node: 'single', ap: Object.freeze({ antegrade: false, insertion: 'cs-910', retro: atrialOnly(SIM_CASES['ap-inf-paraseptal'].a), zone: 'inferior-paraseptal' }) }),
  'ap-parahisian': Object.freeze({ node: 'single', ap: Object.freeze({ antegrade: false, insertion: 'his-d', retro: atrialOnly(SIM_CASES['ap-parahisian'].a), zone: 'mid-paraseptal' }) }),
  'ap-left-manifest': Object.freeze({ node: 'single', ap: Object.freeze({ antegrade: true, insertion: 'cs-12', retro: atrialOnly(A_LEFT_LAT), ...LEFT_FREE_WALL }) })
});

/**
 * Comparison substrates offered beside a catalog case (Handbook 5.1A, 5.5,
 * 5.8B). atrialLag: the latent pathway's atrial end lies 55 ms beyond CS 1-2
 * (teaching value), so from the HRA the node wins. Decremental pathways
 * conduct antegradely only (retro null), with the Tracing 5.8 node.
 */
export const VARIANT_SUBSTRATES = Object.freeze({
  'ap-left-latent': Object.freeze({ node: 'single', ap: Object.freeze({ antegrade: true, insertion: 'cs-12', atrialLag: 55, retro: atrialOnly(A_LEFT_LAT), ...LEFT_FREE_WALL }) }),
  'ap-right-free-wall': Object.freeze({ node: 'single', halo: true, ap: Object.freeze({ antegrade: true, insertion: 'halo-56', retro: atrialOnly(RIGHT_LATERAL_RETRO), ...RIGHT_FREE_WALL }) }),
  'ap-posteroseptal': Object.freeze({ node: 'single', ap: Object.freeze({ antegrade: true, insertion: 'cs-910', retro: atrialOnly(A_INF_PS), ...POSTEROSEPTAL }) }),
  'ap-av-decremental': Object.freeze({ node: 'brisk', halo: true, ap: Object.freeze({ antegrade: true, insertion: 'halo-56', decrement: Object.freeze({ ...DECREMENT, base: 101 }), retro: null, ...AV_DECREMENTAL }) }),
  'ap-atriofascicular': Object.freeze({ node: 'brisk', halo: true, ap: Object.freeze({ antegrade: true, insertion: 'halo-910', decrement: Object.freeze({ ...DECREMENT, base: 121 }), retro: null, ...ATRIOFASCICULAR }) })
});
const CASE_VARIANTS = Object.freeze({
  'ap-left-lateral': Object.freeze(['ap-left-latent']),
  'ap-left-manifest': Object.freeze(['ap-left-latent', 'ap-right-free-wall', 'ap-posteroseptal', 'ap-av-decremental', 'ap-atriofascicular'])
});

/** Substrates selectable for a catalog case: the case itself first, then its comparison substrates. */
export function pacingVariants(caseId) {
  return PACING_CASES[caseId] ? [caseId, ...(CASE_VARIANTS[caseId] || [])] : [];
}

/** Substrate of normalized choices. */
const substrateOf = (c) => (c.variant !== c.caseId && VARIANT_SUBSTRATES[c.variant]) || PACING_CASES[c.caseId];

const clamp = (value, { min, max, step }) => Math.max(min, Math.min(max, Math.round((Number(value) || min) / step) * step));

/** Default choices: an extrastimulus protocol from the HRA, on the case's own substrate. */
export function defaultPacing(caseId) {
  const id = PACING_CASES[caseId] ? caseId : 'focal-at';
  return { caseId: id, variant: id, mode: 'extra', site: 'hra', s1: 600, count: 6, s2: 400 };
}

/** Normalized choices (valid ranges; S2 never beyond the drive cycle; a substrate offered for the case). */
export function normalizePacing(choices) {
  const c = { ...defaultPacing(choices?.caseId), ...choices };
  const caseId = PACING_CASES[c.caseId] ? c.caseId : 'focal-at';
  const s1 = clamp(c.s1, PACE_RANGE.s1);
  return {
    caseId,
    variant: pacingVariants(caseId).includes(c.variant) ? c.variant : caseId,
    mode: PACE_MODES.includes(c.mode) ? c.mode : 'extra',
    site: PACE_SITES.includes(c.site) ? c.site : 'hra',
    s1,
    count: PACE_COUNTS.includes(Number(c.count)) ? Number(c.count) : 6,
    s2: Math.min(clamp(c.s2, PACE_RANGE.s2), s1)
  };
}

/** Stable key of a choice set (the reproducible state). */
export function pacingKey(c) {
  const n = normalizePacing(c);
  return [n.caseId, n.variant, n.mode, n.site, n.s1, n.count, n.mode === 'extra' ? n.s2 : '-'].join('|');
}

const insertionA = (site, ap) => SITE_A[site][ap.insertion] + (ap.atrialLag || 0);
const apDelay = (ap, recovery) => (ap.decrement
  ? Math.round(ap.decrement.base + ap.decrement.gain * Math.exp(-(recovery - ap.decrement.rtMin) / ap.decrement.tau))
  : AP_V_DELAY);

/** Ventricular activation times of a beat: first V, His-d V, RV apex and far field per bipole. */
function ventricularTimes(beat, ap) {
  const vN = beat.vN ?? Infinity, vAp = beat.vAp ?? Infinity;
  const v = ap?.v || LEFT_FREE_WALL.v;
  // A bipole the geometry does not list is reached 40 ms after the pathway V (matters when the node blocks).
  const at = (nodal, key) => Math.min(nodal, vAp + (v[key] ?? 40));
  return { first: Math.min(vN, vAp), his: at(vN, 'his'), rv: at(vN - 5, 'rv'), far: Object.fromEntries(Object.entries(NODAL_FAR_V).map(([ch, d]) => [ch, at(vN + d, ch)])) };
}

/** Recorder channels: the Halo bipoles join for an annular pacing site or a right-sided substrate. */
function channelsFor(site, sub) {
  const halo = HALO.includes(site) || Boolean(sub.halo);
  return ['ecg-ii', 'ecg-v1', ...ATRIAL_BASE, ...(halo ? HALO : []), 'rv'];
}

function conductNode(kind, rt) {
  for (const p of NODES[kind]) {
    if (rt >= p.rtMin) return { path: p.path, ah: Math.round(p.ahMin + p.gain * Math.exp(-(rt - p.rtMin) / p.tau)) };
  }
  return null;
}

/** Beat-by-beat conduction of a stimulus train. */
function runBeats(stimuli, site, sub) {
  const beats = [];
  let lastCapture = -Infinity, lastH = -Infinity, apLast = -Infinity;
  for (const s of stimuli) {
    const beat = { s, captured: s - lastCapture >= ATRIAL_ERP };
    beats.push(beat);
    if (!beat.captured) continue;
    lastCapture = s;
    const a = SITE_A[site];
    const route = conductNode(sub.node, s + a['his-d'] - lastH);
    if (route) {
      beat.route = route.path;
      beat.ah = route.ah;
      beat.h = s + a['his-d'] + route.ah;
      beat.vN = beat.h + HV;
      lastH = beat.h;
    }
    if (sub.ap) {
      beat.apBefore = apLast;
      const aIns = s + insertionA(site, sub.ap);
      if (sub.ap.antegrade && aIns - apLast >= AP_ERP) {
        beat.vAp = aIns + apDelay(sub.ap, aIns - apLast);
        apLast = aIns;
      } else if (beat.vN != null && sub.ap.retro) {
        // The ventricular wavefront enters the pathway retrogradely (concealed when the atrium is refractory);
        // an antegrade-only (decremental) pathway is not entered.
        apLast = Math.max(apLast, beat.vN + V_TO_ANNULUS);
      }
    }
    const vN = beat.vN ?? Infinity, vAp = beat.vAp ?? Infinity;
    if (Number.isFinite(Math.min(vN, vAp))) {
      const lead = vN - vAp;
      beat.f = !Number.isFinite(vAp) ? 0 : lead === Infinity ? 1 : Math.max(0, Math.min(1, lead / DELTA_SPAN));
    }
  }
  return beats;
}

/** Single echo after the test beat: slow-fast over the node, or orthodromic over the pathway. */
function echoOf(beat, site, sub) {
  if (!beat.captured || beat.vN == null) return null;
  if (sub.echo && beat.route === 'slow' && beat.ah >= ECHO_AH) return { kind: 'avn', offsets: sub.echo };
  const ap = sub.ap;
  if (ap?.retro && beat.vAp == null && ap.retro[ap.insertion] != null) {
    const apRecovered = beat.vN + V_TO_ANNULUS - beat.apBefore >= AP_RETRO_ERP;
    const atriumRecovered = beat.vN + ap.retro[ap.insertion] - (beat.s + insertionA(site, ap)) >= ATRIAL_ERP;
    if (apRecovered && atriumRecovered) return { kind: 'ap', offsets: ap.retro };
  }
  return null;
}

function surface(vN, vAp, f, p, qrs = LEFT_FREE_WALL.qrs) {
  const ii = [mono('P', p, 0.22, 10)];
  const v1 = [];
  if (f > 0) {
    // Preexcited: the slurred onset starts at the pathway V; the QRS moves from the normal amplitude toward the
    // pathway's fully preexcited one (a left free wall pathway gives a positive delta in V1, a right-sided one a negative).
    const peak = Math.min(vN, vAp + 45);
    const sigma = f >= 0.5 ? 14 : 9;
    const toward = (normal, pre) => normal + f * (pre - normal);
    ii.push(mono('delta', vAp + 5, Math.sign(qrs.ii) * (0.12 + 0.2 * f), 7), ev('V', peak, toward(0.9, qrs.ii), sigma));
    v1.push(mono('delta', vAp + 5, Math.sign(qrs.v1) * (0.1 + 0.15 * f), 7), ev('V', peak, toward(-0.5, qrs.v1), sigma));
  } else {
    ii.push(ev('V', vN, 0.9, 8));
    v1.push(ev('V', vN, -0.5, 8));
  }
  return { 'ecg-ii': ii, 'ecg-v1': v1 };
}

function beatEvents(beat, site, shift, ap) {
  const t = (x) => x - shift;
  const parts = [{ [SITE_CHANNEL[site]]: [ev('S', t(beat.s), 0.5, 2)] }];
  if (!beat.captured) return merge(...parts);
  const a = SITE_A[site];
  for (const ch of ATRIAL) parts.push({ [ch]: [ev('A', t(beat.s + a[ch]), ch === 'his-d' ? 0.35 : ch === 'his-p' ? 0.6 : 0.8)] });
  if (beat.h != null) parts.push({ 'his-d': [ev('H', t(beat.h), 0.75, 4)], 'his-p': [ev('H', t(beat.h), 0.35, 4)] });
  if (beat.f == null) {
    parts.push({ 'ecg-ii': [mono('P', t(beat.s + 15), 0.22, 10)] });
    return merge(...parts);
  }
  const vt = ventricularTimes(beat, ap);
  parts.push({
    'his-d': [ev('V', t(vt.his), 0.9)], 'his-p': [ev('V', t(vt.his), 0.7, 6)],
    rv: [ev('V', t(vt.rv), 0.9)],
    hra: [far('V', t(vt.first + 10), 0.22)]
  });
  for (const [ch, at] of Object.entries(vt.far)) parts.push({ [ch]: [far('V', t(at), 0.45, 7)] });
  parts.push(surface(t(beat.vN ?? Infinity), t(beat.vAp ?? Infinity), beat.f, t(beat.s + 15), ap?.qrs));
  return merge(...parts);
}

/** Correct answer for the test beat, or null when the stimulus did not capture. */
function answerOf(beat) {
  if (!beat.captured) return null;
  if (beat.f == null) return 'none';
  if (beat.vAp != null && (beat.vN == null || beat.f >= 1)) return 'ap';
  if (beat.vAp != null && beat.f > 0) return 'fusion';
  return beat.route === 'slow' ? 'avn-slow' : 'avn';
}

function reasonOf(test, beats, sub, mode) {
  if (!test.captured) return 'noCapture';
  // Nodal block within the train (an A without H), also when a pathway still conducts the V.
  if (mode === 'incremental' && beats.some((b) => b.captured && b.h == null)) return 'wenckebach';
  if (test.f == null) return 'block';
  if (test.echo === 'avn') return 'echoAvn';
  if (test.echo === 'ap') return sub.ap?.antegrade ? 'apRefractoryEcho' : 'echoAp';
  const previous = beats[beats.length - 2];
  if (sub.ap?.antegrade && test.vAp == null && previous?.vAp != null) return 'apRefractory';
  if (test.vAp != null && test.f > 0 && sub.ap.decrement) return 'decremental';
  if (test.vAp != null && test.f >= 1) return 'maximal';
  if (test.vAp != null && test.f > 0) return 'fusion';
  // The pathway conducted, but its V came after the nodal one: no delta (latent preexcitation, Handbook 5.1A).
  if (test.vAp != null) return 'latent';
  if (test.route === 'slow') return 'slowPathway';
  return sub.ap && !sub.ap.antegrade ? 'concealed' : 'conducted';
}

/** Occurrence index of an event of `type` on `ch` at time t (for caliper references). */
function occAt(events, ch, type, t) {
  return (events[ch] || []).filter((e) => e.type === type).findIndex((e) => Math.abs(e.t - t) < 0.5);
}

function calipersFor(events, shown, c, stimCh, ap) {
  const out = [];
  const h = (beat) => beat.h - shown.shift;
  const add = (label, a, b, row) => { if (a.occ >= 0 && b.occ >= 0) out.push(cal(label, a, b, row)); };
  const hisA = (beat) => ref('his-d', 'A', occAt(events, 'his-d', 'A', beat.s + SITE_A[c.site]['his-d'] - shown.shift));
  const hisH = (beat) => ref('his-d', 'H', occAt(events, 'his-d', 'H', h(beat)));
  const stim = (beat) => ref(stimCh, 'S', occAt(events, stimCh, 'S', beat.s - shown.shift));
  const delta = (beat) => ref('ecg-ii', 'delta', occAt(events, 'ecg-ii', 'delta', beat.vAp + 5 - shown.shift));
  const hisV = (beat) => ref('his-d', 'V', occAt(events, 'his-d', 'V', ventricularTimes(beat, ap).his - shown.shift));
  const rvV = (beat) => ref('rv', 'V', occAt(events, 'rv', 'V', ventricularTimes(beat, ap).rv - shown.shift));
  const preexcited = (beat) => beat.vAp != null && beat.f > 0;
  const beats = shown.beats;
  const test = beats[beats.length - 1];
  if (c.mode === 'extra') {
    const drive = beats[beats.length - 2];
    add('S1-S2', stim(drive), stim(test), stimCh);
    if (drive.h != null) add('AH (S1)', hisA(drive), hisH(drive), 'his-d');
    if (test.h != null) add('AH (S2)', hisA(test), hisH(test), 'his-d');
    if (test.h != null && test.f != null) add('HV (S2)', hisH(test), hisV(test), 'his-d');
    if (preexcited(test) && test.h != null) add('H-delta (S2)', hisH(test), delta(test), 'his-d');
    // Handbook Tracing 5.8: the S1 and S2 stimulus-to-delta side by side (a decremental pathway lengthens it).
    if (preexcited(drive)) add('S-delta (S1)', stim(drive), delta(drive), 'ecg-ii');
    if (preexcited(test)) add('S-delta (S2)', stim(test), delta(test), 'ecg-ii');
    // Handbook 5.8B: the RV apex against the delta onset separates an atriofascicular from an atrioventricular insertion.
    if (preexcited(test) && ap?.decrement) add('delta-RV (S2)', delta(test), rvV(test), 'rv');
  } else {
    add('PCL', stim(beats[0]), stim(beats[1]), stimCh);
    const conducted = beats.filter((b) => b.h != null);
    if (conducted.length) add('AH (1)', hisA(conducted[0]), hisH(conducted[0]), 'his-d');
    // The longest AH of the train (before a block, or at steady state when 1:1).
    const longest = conducted.reduce((best, b) => (best && best.ah >= b.ah ? best : b), null);
    if (longest && longest !== conducted[0]) add('AH (max)', hisA(longest), hisH(longest), 'his-d');
    if (preexcited(test)) add('S-delta', stim(test), delta(test), 'ecg-ii');
  }
  return out;
}

/**
 * Deliver a pacing protocol.
 * @param {{ caseId: string, mode?: 'extra'|'incremental', site?: string, s1?: number, count?: number, s2?: number }} choices
 * @returns {object} frozen recording (catalog shape) with lab 'pacing', test beat summary, result and reason
 */
export function deliverPacing(choices) {
  const c = normalizePacing(choices);
  const sub = substrateOf(c);
  const channels = channelsFor(c.site, sub);
  const drive = Array.from({ length: c.count }, (_, i) => START + i * c.s1);
  const stimuli = c.mode === 'extra' ? [...drive, drive[drive.length - 1] + c.s2] : drive;
  const beats = runBeats(stimuli, c.site, sub);
  const testBeat = beats[beats.length - 1];
  const echo = echoOf(testBeat, c.site, sub);
  // Extrastimulus: show the last two drive beats and S2; incremental: the whole train.
  const shownBeats = c.mode === 'extra' ? beats.slice(-3) : beats;
  const shift = shownBeats[0].s - 150;
  const shown = { beats: shownBeats, shift };
  // The drive beat before the window can still end inside it (late H, V): draw what falls after t = 0.
  const before = c.mode === 'extra' ? beats.slice(-4, -3) : [];
  const parts = [...before, ...shownBeats].map((b) => beatEvents(b, c.site, shift, sub.ap));
  // 6: the window ends after the last H or V of the shown beats.
  let last = Math.max(...shownBeats.map((b) => Math.max(b.h != null ? b.h + 60 : -Infinity,
    b.f != null ? Math.min(b.vN ?? Infinity, b.vAp ?? Infinity) + 60 : b.s + 120)));
  if (echo) {
    const echoEvents = Object.fromEntries(Object.entries(echo.offsets).map(([ch, dt]) => [ch, [ev('A', testBeat.vN + dt - shift, ch === 'his-d' ? 0.35 : 0.7)]]));
    parts.push(echoEvents);
    last = Math.max(last, testBeat.vN + Math.max(...Object.values(echo.offsets)));
  }
  const events = Object.fromEntries(Object.entries(merge(...parts)).filter(([ch]) => channels.includes(ch))
    .map(([ch, list]) => [ch, list.filter((e) => e.t >= 0)]).filter(([, list]) => list.length));
  const stimCh = SITE_CHANNEL[c.site];
  const site = SITE_LABEL[c.site];
  const markers = shownBeats.map((b, i) => {
    const isS2 = c.mode === 'extra' && i === shownBeats.length - 1;
    const first = i === 0;
    const tr = isS2 ? `S2 ${c.s2} ms` : first ? `S1 ${c.s1} ms × ${c.count} (${site.tr})` : 'S1';
    const en = isS2 ? `S2 ${c.s2} ms` : first ? `S1 ${c.s1} ms × ${c.count} (${site.en})` : 'S1';
    return { t: b.s - shift, label: { tr, en } };
  });
  const test = {
    captured: testBeat.captured,
    conducted: testBeat.f != null,
    route: testBeat.route || null,
    ah: testBeat.ah ?? null,
    // The pathway contributed to the QRS (a pathway V after the nodal one gives no delta).
    ap: testBeat.vAp != null && testBeat.f > 0,
    preexcitation: testBeat.f ?? null,
    echo: echo?.kind || null,
    // Earliest atrial channel of the echo (concentric: His; eccentric: the pathway's atrial end).
    echoFirst: echo ? Object.entries(echo.offsets).reduce((best, e) => (e[1] < best[1] ? e : best))[0] : null,
    answer: answerOf(testBeat)
  };
  const recording = {
    id: `pace:${pacingKey(c)}`, caseId: c.caseId, section: 'maneuver', lab: 'pacing',
    maneuver: c.mode === 'extra' ? 'a-extra' : 'a-incremental',
    channels, markers, calipers: calipersFor(events, shown, c, stimCh, sub.ap), windowMs: Math.round(last - shift + 180), events,
    result: test.captured ? 'valid' : 'invalidCapture', reason: reasonOf({ ...testBeat, echo: test.echo }, beats, sub, c.mode),
    feedback: { capture: test.captured, avConduction: test.conducted, preexcitation: Boolean(test.ap && test.preexcitation > 0), echo: Boolean(test.echo) },
    test, choices: c, teachingNumbers: {}, simulated: true
  };
  return deepFreeze(recording);
}

/** Measured values of a pacing recording, by caliper label. */
export function pacingMeasures(recording) {
  return Object.fromEntries(recording.calipers.map((c) => [c.label, measure(recording, c)]));
}

/**
 * Grade an answer against the test beat: 'correct', 'partial' (AV node for a
 * slow-pathway beat: right, but less specific), 'incorrect', or 'unavailable'
 * when the stimulus did not capture.
 */
export function gradePacingAnswer(recording, answer) {
  const key = recording?.test?.answer;
  if (!key) return 'unavailable';
  if (answer === key) return 'correct';
  if (key === 'avn-slow' && answer === 'avn') return 'partial';
  return 'incorrect';
}

/**
 * Two extrastimulus recordings of the same drive, site, case and substrate,
 * S2 10 ms apart, both conducted over the node: the AH change measured from
 * the events. jump: at least 50 ms (source P7). dSdelta: the stimulus-to-delta
 * change when both S2 beats are preexcited, else null. Null when the pair is
 * not comparable.
 */
export function compareExtrastimuli(previous, next) {
  const p = previous?.choices, n = next?.choices;
  if (!p || !n || p.mode !== 'extra' || n.mode !== 'extra') return null;
  if (p.caseId !== n.caseId || p.variant !== n.variant || p.site !== n.site || p.s1 !== n.s1 || p.count !== n.count || p.s2 === n.s2) return null;
  const ahP = pacingMeasures(previous)['AH (S2)'], ahN = pacingMeasures(next)['AH (S2)'];
  if (ahP == null || ahN == null) return null;
  const dS2 = n.s2 - p.s2, dAH = ahN - ahP;
  const sdP = pacingMeasures(previous)['S-delta (S2)'], sdN = pacingMeasures(next)['S-delta (S2)'];
  return { dS2, dAH, jump: dS2 === -10 && dAH >= 50, dSdelta: sdP == null || sdN == null ? null : sdN - sdP };
}

/**
 * Schematic conduction routes of the test beat (shown after the learner
 * answers) and the substrate's zone. A pathway outside the left free wall is
 * drawn on its zone ('ap@<zone>'); the orthodromic loop is drawn for the left
 * free wall only.
 */
export function pacingScene(recording) {
  const test = recording?.test;
  const zone = recording?.choices ? substrateOf(normalizePacing(recording.choices)).ap?.zone || null : null;
  if (!test?.conducted) return { paths: [], circuit: null, zone };
  const paths = [];
  if (test.route) paths.push('avn');
  if (test.ap) paths.push(zone && zone !== 'left-free-wall' ? `ap@${zone}` : 'ap');
  return { paths, circuit: test.echo === 'ap' && zone === 'left-free-wall' ? 'orthodromic' : null, zone };
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}
