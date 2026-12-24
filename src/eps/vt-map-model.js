// Scar VT functional mapping: four teaching models. Sources (checked on PubMed):
//  - DeEP: Jackson N et al. Circ Arrhythm Electrophysiol 2015;8:1433-42 (DeEPs more specific than
//    late potentials for the diastolic pathway; mechanism: conduction velocity restitution and
//    zigzag conduction in scar channels); Porta-Sánchez A et al. JACC EP 2018;4:307-15 (specificity
//    for the isthmus 0.97 vs 0.82 for late potentials, sensitivity about 0.6 for both).
//  - Termination without global propagation (TWGP): Katsume Y et al. JACC EP 2024;10:2545-53 (the
//    stimulus fell immediately before or with the QRS; a marker of an isthmus that other substrate
//    markers missed); Bogun F et al. Heart Rhythm 2006;3:20-6 (at concealed entrainment sites,
//    matching stimulus-QRS and EGM-QRS intervals discriminated better than termination without
//    global capture).
//  - Hidden substrate: de Riva M et al. JACC EP 2018;4:316-27 (RV extrastimulus unmasks near-field
//    potentials with evoked delay at sites of normal sinus voltage); Hutchinson MD et al. Circ
//    Arrhythm Electrophysiol 2011;4:49-55 (LV endocardial unipolar normal > 8.27 mV; low unipolar
//    lies opposite epicardial low bipolar voltage).
//  - Voltage fidelity: Beheshti M et al. Comput Biol Med 2018;102:449-57 (bipolar amplitude rises
//    with spacing and plateaus near 4 mm in healthy tissue; in diseased tissue it rises without a
//    plateau and depends more on the wavefront angle; intramural scar is harder to separate with
//    small spacing).
// Numbers are teaching values shaped to these results, not measured data.

/* ---------- DeEP ---------- */
export const DEEP = Object.freeze({ s1: 600, couplingRange: Object.freeze([240, 500]), threshold: 10 });
export const DEEP_SITES = Object.freeze({
  isthmus: Object.freeze({ lp: 150, k: 55, block: 250, role: 'isthmus' }),
  isthmusQuiet: Object.freeze({ lp: 120, k: 5, block: 0, role: 'isthmus' }),
  bystander: Object.freeze({ lp: 140, k: 7, block: 0, role: 'bystander' }),
  border: Object.freeze({ lp: 45, k: 3, block: 0, role: 'border' })
});
export const DEEP_SITE_IDS = Object.freeze(Object.keys(DEEP_SITES));

/** Stimulus-to-potential interval after the drive (S1) and after the extrastimulus (S2). */
export function deep(id, coupling) {
  const s = DEEP_SITES[id];
  if (!s) throw new Error(`unknown DeEP site ${id}`);
  const [lo, hi] = DEEP.couplingRange;
  const f = Math.max(0, (hi - coupling) / (hi - lo));
  const blocked = coupling < s.block;
  const delay = blocked ? null : Math.round(s.k * f * f);
  const isLate = s.lp >= 100;
  const isDeep = isLate && (blocked || delay >= DEEP.threshold);
  return { id, coupling, s1Lp: s.lp, s2Lp: blocked ? null : s.lp + delay, delay, blocked, isLate, isDeep, role: s.role };
}

/** Reading of a DeEP test against the true role: 'tp' | 'fn' | 'tn' | 'notLate'. */
export function deepReading(r) {
  if (!r.isLate) return 'notLate';
  if (r.isDeep) return r.role === 'isthmus' ? 'tp' : 'fp';
  return r.role === 'isthmus' ? 'fn' : 'tn';
}

export function deepTimeline(id, coupling) {
  const r = deep(id, coupling);
  const ev = [];
  const pace = (t, tone) => {
    ev.push({ ch: 'rva', t, kind: 'S' }, { ch: 'surf', t: t + 10, kind: 'qrs', width: 150, tone: 'paced' }, { ch: 'map', t: t + 30, kind: 'far', amp: 1.3 });
    return tone;
  };
  pace(-DEEP.s1); pace(0); pace(coupling);
  ev.push({ ch: 'map', t: -DEEP.s1 + r.s1Lp, kind: 'lp' }, { ch: 'map', t: r.s1Lp, kind: 'lp' });
  if (!r.blocked) ev.push({ ch: 'map', t: coupling + r.s2Lp, kind: 'lp', tone: r.isDeep ? 'alert' : 'early' });
  return { events: ev, span: [-DEEP.s1 - 60, coupling + 320], result: r };
}

/* ---------- Termination without global propagation ---------- */
export const TWGP = Object.freeze({ tcl: 450, range: Object.freeze([-220, 40]), window: Object.freeze([-45, 5]) });
export const TWGP_SITES = Object.freeze({
  isthmus: Object.freeze({ egm: -110, kind: 'frac', windows: Object.freeze([[-45, 5, 'twgp'], [-200, -120, 'concealed']]) }),
  bystander: Object.freeze({ egm: -140, kind: 'frac', windows: Object.freeze([[-210, 5, 'localOnly']]) }),
  outerLoop: Object.freeze({ egm: -30, kind: 'V', windows: Object.freeze([[-210, -70, 'globalReset']]) }),
  remote: Object.freeze({ egm: 40, kind: 'V', windows: Object.freeze([[-210, -90, 'globalOnly']]) })
});
export const TWGP_SITE_IDS = Object.freeze(Object.keys(TWGP_SITES));

/** One stimulus during VT at `t` ms relative to the VT QRS onset. */
export function twgp(id, t) {
  const s = TWGP_SITES[id];
  if (!s) throw new Error(`unknown TWGP site ${id}`);
  const hit = s.windows.find(([a, b]) => t >= a && t <= b);
  const outcome = hit ? hit[2] : 'noCapture';
  const terminated = outcome === 'twgp';
  const pacedQrs = outcome === 'globalReset' || outcome === 'globalOnly';
  const stimQrs = outcome === 'concealed' ? -s.egm : null;   // equals EGM-QRS at an isthmus
  return { id, t, outcome, terminated, pacedQrs, stimQrs, egmQrs: -s.egm, inWindow: t >= TWGP.window[0] && t <= TWGP.window[1] };
}

export function twgpTimeline(id, t) {
  const s = TWGP_SITES[id];
  const r = twgp(id, t);
  const ev = [];
  const vtBeat = (q, tone = '') => {
    ev.push({ ch: 'surf', t: q, kind: 'qrs', width: 160, tone }, { ch: 'map', t: q + s.egm, kind: s.kind, width: 60, amp: s.kind === 'frac' ? 1.4 : 1 });
  };
  vtBeat(-TWGP.tcl); vtBeat(0);
  ev.push({ ch: 'map', t, kind: 'S' });
  if (r.outcome === 'twgp') {
    ev.push({ ch: 'surf', t: 700, kind: 'qrs', width: 90, tone: 'muted' });
  } else if (r.outcome === 'concealed') {
    ev.push({ ch: 'surf', t: t + r.stimQrs, kind: 'qrs', width: 160, tone: 'early' });
    vtBeat(t + r.stimQrs + TWGP.tcl);
  } else if (r.pacedQrs) {
    ev.push({ ch: 'surf', t: t + 20, kind: 'qrs', width: 190, tone: 'paced' });
    vtBeat(r.outcome === 'globalReset' ? t + 20 + TWGP.tcl : TWGP.tcl);
  } else {
    vtBeat(TWGP.tcl);
  }
  return { events: ev, span: [-TWGP.tcl - 60, 820], result: r };
}

/* ---------- Hidden substrate ---------- */
export const UNI_NORMAL = 8.27;     // LV endocardial unipolar, Hutchinson 2011
export const BIP_CUTS = Object.freeze({ scar: 0.5, normal: 1.5 });
export const HIDDEN_RHYTHMS = Object.freeze(['sinus', 'rv', 'rve']);
const FAR_END = 95;                  // end of the far-field component after local activation onset
export const HIDDEN_SITES = Object.freeze({
  healthy: Object.freeze({ bip: 6.2, uni: 11.4, near: null, truth: 'normal' }),
  hidden: Object.freeze({ bip: 2.3, uni: 9.6, near: Object.freeze({ sinus: 35, rv: 60, rve: 150 }), truth: 'hidden' }),
  epicardial: Object.freeze({ bip: 3.1, uni: 6.1, near: null, truth: 'epicardial' }),
  overt: Object.freeze({ bip: 0.35, uni: 3.6, near: Object.freeze({ sinus: 120, rv: 135, rve: 190 }), truth: 'overt' })
});
export const HIDDEN_SITE_IDS = Object.freeze(Object.keys(HIDDEN_SITES));

export function hiddenSubstrate(id, rhythm) {
  const s = HIDDEN_SITES[id];
  if (!s) throw new Error(`unknown site ${id}`);
  const near = s.near ? s.near[rhythm] : null;
  const visible = near !== null && near > FAR_END + 10;
  const bipClass = s.bip < BIP_CUTS.scar ? 'scar' : s.bip < BIP_CUTS.normal ? 'border' : 'normal';
  const uniLow = s.uni < UNI_NORMAL;
  let reading;
  if (bipClass !== 'normal') reading = visible ? 'overtLp' : 'lowVoltage';
  else if (visible) reading = rhythm === 'rve' ? 'unmasked' : 'nearVisible';
  else if (uniLow) reading = 'uniLow';
  else reading = s.near ? 'masked' : 'normal';
  return { id, rhythm, bip: s.bip, uni: s.uni, bipClass, uniLow, near, visible, reading, truth: s.truth };
}

export function hiddenTimeline(id, rhythm) {
  const r = hiddenSubstrate(id, rhythm);
  const ev = [];
  const paced = rhythm !== 'sinus';
  const beats = rhythm === 'rve' ? [0, 500, 780] : [0, 500, 1000];
  beats.forEach((b, i) => {
    if (paced) ev.push({ ch: 'surf', t: b - 10, kind: 'S' });
    const last = i === beats.length - 1;
    const near = HIDDEN_SITES[id].near?.[rhythm === 'rve' && !last ? 'rv' : rhythm];
    ev.push({ ch: 'surf', t: b, kind: 'qrs', width: paced ? 150 : 90, tone: paced ? 'paced' : '' },
      { ch: 'map', t: b + 25, kind: 'far', amp: Math.min(1.6, 0.4 + r.bip / 4) });
    if (near != null) ev.push({ ch: 'map', t: b + 25 + near, kind: 'lp', amp: 1.2, tone: last && rhythm === 'rve' ? 'alert' : '' });
  });
  return { events: ev, span: [-60, beats[2] + 320], result: r };
}

/* ---------- Voltage fidelity ---------- */
export const TISSUES = Object.freeze(['healthy', 'thinScar', 'intramural', 'channel']);
export const ELECTRODES = Object.freeze({ micro: 1, standard: 3.5 });

/** Bipolar peak-to-peak amplitude (mV) for a tissue, spacing (mm), wavefront angle (deg) and tip size (mm). */
export function bipolarVpp(tissue, spacing, angle, tip = ELECTRODES.standard) {
  const c = Math.abs(Math.cos((angle * Math.PI) / 180));
  const healthy = 5.2 * (1 - Math.exp(-spacing / 1.6)) * (0.8 + 0.2 * c);
  switch (tissue) {
    case 'healthy': return round2(healthy);
    case 'thinScar': return round2(0.17 * spacing * (0.25 + 0.75 * c));
    case 'intramural': return round2(healthy * (0.55 + 0.4 * Math.exp(-spacing / 2)));
    case 'channel': {
      const view = spacing + tip;                      // field of view: spacing plus tip size
      return round2((0.15 + 1.25 * Math.min(1, 2.5 / view)) * (0.3 + 0.7 * c));
    }
    default: throw new Error(`unknown tissue ${tissue}`);
  }
}
function round2(v) { return Math.round(v * 100) / 100; }

export function voltageClass(v) { return v < BIP_CUTS.scar ? 'scar' : v < BIP_CUTS.normal ? 'border' : 'normal'; }

/** Truth class of each tissue, and whether the map reading misleads. */
export const TISSUE_TRUTH = Object.freeze({ healthy: 'normal', thinScar: 'border', intramural: 'abnormal', channel: 'channel' });
export function voltageReading(tissue, spacing, angle, tip) {
  const v = bipolarVpp(tissue, spacing, angle, tip);
  const cls = voltageClass(v);
  let key = 'ok';
  if (tissue === 'healthy' && cls !== 'normal') key = 'falseLow';
  else if (tissue === 'thinScar' && cls === 'scar') key = 'angleOrSpacingLow';
  else if (tissue === 'intramural' && cls === 'normal') key = 'intramuralMissed';
  else if (tissue === 'channel' && cls === 'scar') key = 'channelHidden';
  return { tissue, spacing, angle, tip, v, cls, key };
}

/** Curve of amplitude against spacing (1–8 mm) for the chart. */
export function spacingCurve(tissue, angle, tip) {
  const out = [];
  for (let s = 1; s <= 8; s += 0.5) out.push({ s, v: bipolarVpp(tissue, s, angle, tip) });
  return out;
}
