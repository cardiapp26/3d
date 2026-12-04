/*
 * Live EP laboratory: a discrete-event conduction model that runs
 * continuously and answers stimuli. Tissues (atrium, AV node fast and slow
 * pathways, His-Purkinje, ventricle, accessory pathway) each keep their last
 * activation time and an effective refractory period; the AV node pathways
 * conduct decrementally in both directions (shorter recovery, longer AH, and
 * a longer VA over the retrograde fast pathway). A wavefront that
 * meets refractory tissue blocks; one that reaches recovered tissue
 * conducts, so echoes and reentry (typical and atypical AVNRT, orthodromic
 * AVRT, PJRT) arise from the timing of the stimuli instead of being
 * scripted. Atrial and ventricular wavefronts also conceal into the
 * pathways they reach. Focal AT, CTI flutter, AF and scar VT start after
 * rapid capture (substrates.js triggers) and run until cardioversion or an
 * RF lesion removes their substrate. Focal AT answers pacing by its mechanism
 * (Handbook 3.2A-B): micro-reentry starts and stops with extrastimuli and is
 * entrained, triggered activity starts with a burst, is not entrained and a
 * second burst accelerates it, an automatic focus fires only on isoproterenol,
 * is suppressed by overdrive and resumes after a shock; sinus node reentry follows the micro-reentry rules
 * from the sinus node region and a sinus tachycardia speeds up and slows gradually (3.1A-C). Captured RV stimuli
 * during VT end it (pace-termination) or, when
 * aggressive, accelerate it (Handbook 7.3D). Three closely coupled RV extrastimuli set off a non-sustained
 * polymorphic run (nonspecific, not VT induction; Handbook 7.2B).
 * Junctional ectopic tachycardia (JET) is an automatic focus
 * that fires the His on its own cycle and is not reset by pacing. Block in
 * the compact node leaves a narrow junctional escape
 * from the His bundle; without a nodal lesion the backup is a wide
 * ventricular escape. Isoproterenol and atropine (DRUGS) rescale the case's
 * timings while given; an adenosine bolus (BOLUS) blocks the AV node for a
 * window and leaves the accessory pathway alone. The atrial and ventricular
 * ERP a stimulus meets shortens at a faster paced drive than 600 ms
 * (restitution, Handbook ch. 2), the retrograde fast pathway ERP lengthens under a
 * fast paced ventricular drive (Handbook 2.4A), and a capture just above the ERP reaches its
 * local electrogram late (latency, Handbook 2.4B). A case with bundle branch
 * refractory periods conducts an early His with aberration or not at all, so the
 * gap phenomenon arises from AV nodal delay (Handbook 2.6A). The adenosine
 * readout lives in ep-live-bolus.js. Designed teaching timings (ms), not
 * patient physiology.
 */
import { ev, far, mono } from './ep-beats.js';
import { ORIGINS, LIVE_CASES, LIVE_SITES, ABLATION_TARGETS, RF_LESION_MS, DRUGS, BOLUS, CTI_ENTRAINED, CTI_BLOCK, RESTITUTION, LATENCY, BUNDLES, RETRO_DRIVE, restitutionErp, captureLatency, bundleErp, retroDriveErp, nextCycle, NO_CYCLE } from './ep-live-substrates.js';
import { idioVtInducible, idioVtDrugStop, triggeredVtTerminated } from './ep-live-vt-idiopathic.js';
import { stimFate } from './ep-live-output.js';   // stimulator output and inhibited pacing (Handbook 1.4A)
import { prng, defaultSeed, AF_SEED_SALT, afOffsets, afSiteStarts, afSiteBeat, afEpisode } from './ep-live-af.js';   // AF per catheter, incidental AF (Handbook 3.6, 1.2A)
import { SP_RF, CRYO, residualSp, rfPlan, rfJunctionalCl, avjNodeFactor, avjStage, stopAvj, createRfHolds } from './ep-live-rf.js';   // RF responses: slow pathway (8.3C), AV junction (8.2A), injury and cryo (8.1B, 8.8A)
export { SP_RF, AVJ_RF, AP_RF, CRYO, ENERGIES, CRYO_TARGETS, rfEnding } from './ep-live-rf.js';
export { LIVE_CASES, LIVE_SITES, ABLATION_TARGETS, RF_LESION_MS, DRUGS, BOLUS, RESTITUTION, LATENCY, BUNDLES, RETRO_DRIVE, restitutionErp, captureLatency, bundleErp, retroDriveErp };
export { readBolus } from './ep-live-bolus.js';
export { liveIntervals } from './ep-live-intervals.js';   // interval readout, its own module
const DRUG_FIELDS = [...new Set(Object.values(DRUGS).flatMap((d) => Object.keys(d)))];
export const LIVE_CHANNELS = Object.freeze(['ecg-i', 'ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'abl-d', 'rv']);
// Handbook 7.2A: a closely coupled RV extrastimulus (within RVR_WINDOW of the ventricular ERP)
// is followed by a repetitive ventricular response: one beat, two when closer than half the
// window, with the paced QRS shape (bundle branch or local reentry). It is not VT induction.
export const RVR_WINDOW = 30;
export const RVR_DELAY = Object.freeze([260, 280]);
const PREEMPTS_RVR = new Set(['avn-ante', 'his', 'ventricle', 'ap-atrial']);
// Handbook 7.2B, Tracing 7.2b: closely coupled extrastimuli can set off non-sustained polymorphic VT, a
// nonspecific finding (not VT induction). Here: `extras` captured RV extrastimuli in a row, each within
// `window` ms of the VERP, give a run of `beats` beats at an irregular `cl` with a beat-to-beat changing
// QRS that stops by itself and does not conduct back (a local run). Teaching values; any heart.
export const PVT = Object.freeze({ window: 30, extras: 3, beats: Object.freeze([4, 8]), cl: Object.freeze([200, 260]) });
// Twisting QRS of the polymorphic run: lead II, I and V1 amplitudes turn through a cycle of six beats.
const pvtQrs = (k) => { const a = (k * Math.PI) / 3; return { lag: 10, sigma: 20, ii: 0.9 * Math.cos(a), i: 0.6 * Math.sin(a), v1: 0.7 * Math.cos(a + 1) }; };
const RV_VH = 70;   // RV apex to the retrograde His over the right bundle (teaching value)
// Paced atrial captures in a row that overdrive-suppress the sinus node (SNRT) or an automatic AT focus.
const OVERDRIVE_RUN = 8;
// Handbook 2.2 (pp. 20-24, Figure 2.2b): sino-atrial conduction takes `sact` ms each way. An atrial wave reaching the node before its next
// discharge resets it, and the next sinus beat reaches the atrium one sinus cycle plus 2 x SACT later (zone of reset); one arriving after the
// discharge meets the sinus impulse outside the node (no reset, full compensatory pause). After warmRun captures in a row (an SNRT train) the
// next cycles stay long (warm x the suppression, halving each beat: TRT). sact 75: Tracing 2.2b. warm, warmRun and the drive weights of the
// suppression (largest at a mid-range drive, fewer paced beats entering the node at the fastest; 600 ms keeps the case value) are teaching values.
export const SINUS_NODE = Object.freeze({ sact: 75, warm: 0.4, warmRun: 20, drive: Object.freeze([[800, 0.7], [600, 1], [500, 1.1], [400, 0.95], [350, 0.85]]) });
/** Weight of the overdrive suppression at a paced drive (linear between SINUS_NODE.drive points; 1 without a steady drive). */
export function suppressionWeight(drive) {
  const pts = SINUS_NODE.drive, i = drive == null ? -2 : pts.findIndex(([cl]) => cl <= drive);
  if (i <= 0) return i === -2 ? 1 : (i === 0 ? pts[0] : pts[pts.length - 1])[1];
  const [[c0, w0], [c1, w1]] = [pts[i - 1], pts[i]];
  return w1 + ((w0 - w1) * (drive - c1)) / (c0 - c1);
}
export const SITE_CHANNEL = Object.freeze({ hra: 'hra', 'cs-prox': 'cs-910', 'cs-78': 'cs-78', 'cs-56': 'cs-56', 'cs-34': 'cs-34', 'cs-dist': 'cs-12', cti: 'abl-d', rv: 'rv' });
const ATRIAL_CHANNELS = ['hra', 'his-p', 'his-d', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'abl-d'];
const CS_PAIRS = ['cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12'];
// Handbook 5.1: the more the pathway beat leads the His-Purkinje one, the more ventricle it takes.
// Full pre-excitation once it leads by PRE_FULL_MS or no His wave is on its way (teaching value).
const PRE_FULL_MS = 80;
// Activation sequence (ORIGINS key) of a flutter by its circuit (flutter.dir); none: typical counterclockwise.
const FLUTTER_SEQUENCE = Object.freeze({ cw: 'flutter-cw', perimitral: 'flutter-atypical' });

/**
 * Activation sequence of an origin. A mid coronary sinus bipole (7-8, 5-6, 3-4)
 * activates its neighbours 10 ms per bipole away, the other structures in
 * between the proximal and the distal CS sequences.
 */
const MID_CS = Object.fromEntries(['cs-78', 'cs-56', 'cs-34'].map((site) => {
  const k = CS_PAIRS.indexOf(site), w = k / (CS_PAIRS.length - 1);
  const a = ORIGINS['cs-prox'], b = ORIGINS['cs-dist'];
  const o = Object.fromEntries(CS_PAIRS.map((ch, i) => [ch, 2 + 10 * Math.abs(i - k)]));
  for (const key of ['his-d', 'his-p', 'hra', 'abl-d', 'avj', 'ap', 'aps', 'p']) o[key] = Math.round(a[key] + (b[key] - a[key]) * w);
  o.pAmp = Math.round((a.pAmp + (b.pAmp - a.pAmp) * w) * 1000) / 1000;
  return [site, Object.freeze({ ...o, w })];
}));
export const originOf = (origin) => ORIGINS[origin] || MID_CS[origin] || null;
// Return beyond the TCL after entrainment (flutter, micro-reentrant AT) at a mid CS bipole: between the proximal and distal values.
const ppiExtraAt = (circuit, site) => circuit.ppiExtra[site] ?? Math.round(circuit.ppiExtra['cs-prox'] + (circuit.ppiExtra['cs-dist'] - circuit.ppiExtra['cs-prox']) * MID_CS[site].w);

// Shortest interval of a ramp (the stimulator's lower S1 limit).
export const RAMP_FLOOR = 200;
/**
 * Stimulus train: S1 × n then the extrastimuli (each coupled to the previous stimulus; 0 or empty = off).
 * ramp > 0: each interval of the S1 train `ramp` ms shorter than the one before, down to RAMP_FLOOR
 * (ramp pacing, an ICD feature: Handbook 7.3D).
 */
export function planTrain({ site, start, s1, n, extras = [], ramp = 0 }) {
  if (!LIVE_SITES.includes(site) || !(s1 > 0) || !(n >= 1)) return [];
  const out = [{ t: start, site }];
  for (let i = 1; i < n; i++) out.push({ t: out[i - 1].t + (ramp > 0 ? Math.max(RAMP_FLOOR, s1 - (i - 1) * ramp) : s1), site });
  let t = out[out.length - 1].t;
  for (const x of extras) {
    if (!(x > 0)) break;
    t += x;
    out.push({ t, site });
  }
  return out;
}

/** Decremental conduction: the delay grows as the tissue's recovery time approaches its ERP. */
const decremental = (base, dec, tau, erp, recovery) => base + dec * Math.exp(-(recovery - erp) / tau);

/**
 * One running heart for a case (its own mutable copy of the case parameters). seed: the PRNG seed (an integer;
 * default per case), so a run is reproducible and another seed gives another fibrillation and AF risk draw.
 * @returns {object} advanceTo, stimulate, stopPacing, cardiovert, rfStart, rfStop, setDrug, events, trim, beats, status, lesions
 */
export function createLiveHeart(caseId = 'normal', { seed = null } = {}) {
  const id = LIVE_CASES[caseId] ? caseId : 'normal';
  const base = JSON.parse(JSON.stringify(LIVE_CASES[id]));
  const p = JSON.parse(JSON.stringify(base));
  p.avBlock = false;
  const drugs = Object.fromEntries(Object.keys(DRUGS).map((d) => [d, false]));
  let bolus = null;   // the latest bolus window: start (ramp in), from-to (nodal block), end (ramp out over)
  // AV nodal refractoriness under a bolus: infinite (block) in the window; on the ramps longer for
  // antegrade conduction only, so a node-dependent tachycardia stops on an antegrade nodal block
  // and its last event is an A (Handbook 6.2A-B).
  // A staged AV junction application (avj, ep-live-rf.js) lengthens the antegrade nodal ERP with the time RF has been on.
  const nodalFactor = (t) => (!bolus || t < bolus.start || t >= bolus.end ? 1 : t >= bolus.from && t < bolus.to ? Infinity : bolus.rampFactor) * avjNodeFactor(avj, t);
  const nodeErp = (erp, t, retro = false) => { const f = nodalFactor(t); return erp * (retro && f !== Infinity ? 1 : f); };
  // Drug-sensitive values from the case's own, for the elements still present (an ablated one stays gone).
  function applyDrugs() {
    for (const path of DRUG_FIELDS) {
      const [obj, key] = path.includes('.') ? path.split('.') : [null, path];
      const target = obj ? p[obj] : p, from = obj ? base[obj] : base;
      if (!target || from?.[key] == null) continue;
      const factor = Object.keys(drugs).reduce((f, d) => f * (drugs[d] ? DRUGS[d][path] ?? 1 : 1), 1);
      target[key] = Math.round(from[key] * factor);
    }
  }
  const seed0 = Number.isInteger(seed) ? seed : defaultSeed(id), rand = prng(seed0), afRand = prng(seed0 ^ AF_SEED_SALT);
  let afEndAt = null;   // a self-terminating AF episode ends then (af-end); null: sustained or none
  const queue = [];
  const log = Object.fromEntries(LIVE_CHANNELS.map((ch) => [ch, []]));
  // The slow pathway keeps both ends: spTop (atrial end), spBottom (lower common
  // pathway end) and spAnte (last antegrade entry, whose wave occupies the
  // pathway for about its conduction time and collides with a retrograde one).
  // sp2: the second, retrograde-only slow limb of slow-slow AVNRT.
  const last = { atrium: -1e9, fp: -1e9, spTop: -1e9, spBottom: -1e9, spAnte: -1e9, sp2: -1e9, his: -1e9, v: -1e9, ap: -1e9, rbb: -1e9, lbb: -1e9 };
  const bundleCycle = { rbb: Infinity, lbb: Infinity };   // each bundle's preceding cycle (BUNDLES)
  const active = { at: false, flutter: false, af: false, vt: false };
  const runs = { a: { lastT: -1e9, count: 0 }, v: { lastT: -1e9, count: 0 } };
  const beats = [];
  const lesions = [];
  let rf = null;   // { target, token, effect, staged, energy, kind, blockAt }
  let avj = null;  // staged AV junction RF: { start, stop } (ep-live-rf.js)
  const holds = createRfHolds(p, applyDrugs);   // reversible effects by target: RF injury, cryo (ep-live-rf.js)
  const rewarmAfter = (done, t) => { const h = done && done.effect === undefined && holds.entry(done.target); if (h && h.energy !== 'rf') schedule(t + CRYO.rewarmMs, 'rf-rewarm', { target: done.target, token: h.token }); };
  let now = 0;
  let lastAtrium = null;
  let pacedRun = 0;
  let snWarm = 0; const sact = () => p.sact ?? SINUS_NODE.sact;   // extra sinus cycle after suppression; SA conduction time
  let lastFlutterCapture = null;   // consecutive paced atrial captures since the last sinus beat
  let closeRun = 0;                // captured RV extrastimuli in a row within PVT.window of the VERP
  let pvtToken = null;             // the polymorphic run in progress (any RV stimulus ends it)
  // Pacing during VT (Handbook 7.3D): captures in a row within the VT's atpCl (atp) and shorter than
  // accelRatio of its cycle (fast); ended / accel once a run reached atpCaptures / accelCaptures.
  const VT_PACE0 = Object.freeze({ atp: 0, fast: 0, ended: false, accel: false });
  let vtPace = VT_PACE0;
  let vtFast = false;              // the VT runs at its accelerated cycle (accelCl) after aggressive pacing
  const vtCl = () => (vtFast ? p.vt.accelCl : p.vt.cl);
  // Focal AT (paceAt): atFast, a triggered focus accelerated by a second burst; atBurst, its captures in a row
  // at most triggerCl apart (-Infinity until the focus fired on its own, so the inducing burst does not count);
  // atWarm, the extra cycle of an automatic focus warming up after overdrive suppression.
  let atFast = false, atBurst = 0, atWarm = 0;
  const atCl = () => (atFast ? p.at.accelCl : p.at.cl);

  const schedule = (t, kind, data = {}) => {
    const item = { t, kind, data };
    let i = queue.length;
    while (i > 0 && queue[i - 1].t > t) i--;
    queue.splice(i, 0, item);
  };
  const unschedule = (kind) => { for (let i = queue.length - 1; i >= 0; i--) if (queue[i].kind === kind) queue.splice(i, 1); };
  const record = (ch, e) => log[ch]?.push(e);
  const ready = (node, t, erp) => t - last[node] >= erp;
  // Steady paced cycle of each chamber (RESTITUTION, nextCycle) and the ERP a stimulus meets at that drive.
  const cycle = { atrium: NO_CYCLE, v: NO_CYCLE };
  const noteCycle = (node, t, kind) => { cycle[node] = nextCycle(cycle[node], t - last[node], kind); };
  const cycleKind = (force, paced) => (force ? 'forced' : paced ? 'paced' : 'other');
  const aErp = () => restitutionErp(p.aErp, cycle.atrium.drive);
  const vErp = () => restitutionErp(p.vErp, cycle.v.drive);

  // Flutter sequence of the case: counterclockwise (typical), clockwise or a left atrial (perimitral) circuit.
  const flutterOffsets = () => ORIGINS[FLUTTER_SEQUENCE[p.flutter?.dir] ?? 'flutter'];
  // Only typical flutter leaves the isthmus orthodromically from a CTI capture (concealed entrainment).
  const typicalFlutter = () => Boolean(p.flutter) && !p.flutter.dir;
  /** Activation sequence of an origin, the long way round once the isthmus is blocked. */
  function sequenceOf(origin) {
    const o = originOf(origin);
    if (!p.ctiBlock || !o) return o;
    if (origin === 'cti') return CTI_BLOCK.fromLateral;
    if (origin === 'sinus' || origin === 'sn-reentry' || origin === 'hra' || origin === 'af') return o;   // the lateral wall is reached from above anyway
    return { ...o, 'abl-d': Math.max(o['abl-d'] ?? 0, o.hra + CTI_BLOCK.lateralDelay) };
  }

  // paced: a stimulator capture, which meets the drive-dependent ERP; latency: a paced capture just above
  // the ERP spreads out late (LATENCY), its refractoriness running from `at`.
  function activateAtrium(at, origin, { force = false, offsets = null, latency = 0, paced = false } = {}) {
    if (!force && !ready('atrium', at, paced ? aErp() : p.aErp)) return false;
    if (!LIVE_SITES.includes(origin)) pacedRun = 0;   // a non-paced activation ends the paced run
    noteCycle('atrium', at, cycleKind(force, paced));
    last.atrium = at;
    const t = at + latency;
    lastAtrium = { t, origin };
    const o = offsets || sequenceOf(origin);
    const amp = origin === 'af' ? 0.3 : null;
    for (const ch of ATRIAL_CHANNELS) {
      if (o[ch] == null) continue;
      record(ch, ev('A', t + o[ch], amp ?? (ch === 'his-d' ? 0.35 : ch === 'his-p' ? 0.6 : 0.75), origin === 'af' ? 3 : 5, { origin }));
    }
    if (o.f != null) record('ecg-ii', mono('F', t + o.f, o.fAmp ?? -0.16, 45));   // flutter F wave (also a concealed CTI capture)
    else if (origin === 'af') record('ecg-ii', mono('f', t + 20, (rand() - 0.5) * 0.08, 12));
    else if (o.p != null) record('ecg-ii', mono('P', t + o.p, o.pAmp, 10));
    if (origin !== 'sinus') resetSinus(t + (o.hra ?? 0));   // another wave resets the sinus node unless it fired first
    // Any other wavefront resets the AT focus; a paced capture is then handled by paceAt.
    if (active.at && origin !== p.at.origin) { unschedule('at-fire'); schedule(t + 40 + atCl(), 'at-fire'); }
    schedule(t + o.avj, 'avn-ante');
    if (p.ap && origin !== p.ap.origin) schedule(t + o[p.ap.insertion], 'ap-atrial');
    return true;
  }

  // Handbook 3.1A: a case with sinusRamp (sinus tachycardia) has a gradual onset and offset: on each discharge its sinus cycle
  // moves that share of the way to the value the drugs set (p.sinusCl); without it the cycle follows the drugs at once.
  let snCl = p.sinusCl;
  const sinusNow = () => { if (p.sinusRamp) snCl = Math.abs(p.sinusCl - snCl) < 5 ? p.sinusCl : Math.round(snCl + (p.sinusCl - snCl) * p.sinusRamp); return p.sinusRamp ? snCl : p.sinusCl; };
  // The sinus cycle; the first ones after overdrive suppression stay long, by a warm-up halving each beat (TRT).
  const sinusCycle = () => { const cl = sinusNow() + snWarm; snWarm = snWarm >= 20 ? Math.round(snWarm / 2) : 0; return cl; };
  // SINUS_NODE: the wave reaches the node SACT after the HRA; after a paced run it recovers late (suppression at the drive: SNRT).
  function resetSinus(atHra) {
    const arrive = atHra + sact(), next = queue.find((q) => q.kind === 'sinus'); unschedule('sinus');
    if (next && next.t - sact() <= arrive) { schedule(next.t + sinusCycle(), 'sinus'); return; }   // fired first: collision, next on time
    const supp = pacedRun >= OVERDRIVE_RUN ? Math.round(p.snSuppression * suppressionWeight(cycle.atrium.drive)) : 0;
    if (pacedRun >= SINUS_NODE.warmRun) snWarm = Math.round(supp * SINUS_NODE.warm);
    schedule(arrive + (p.sinusRamp ? snCl : p.sinusCl) + sact() + supp, 'sinus');
  }

  function avnAnte(t) {
    if (p.avBlock) return;
    // JET: the focus keeps discharging into the node, so atrial waves do not reach the His and the
    // H-H stays the focus cycle (AV dissociation). A teaching simplification of concealment.
    if (p.jet) return;
    const fpReady = ready('fp', t, nodeErp(p.fp.erp, t));
    const spReady = p.sp && ready('spTop', t, nodeErp(p.sp.erp, t));
    let ah, path;
    if (fpReady) {
      ah = decremental(p.fp.ah, p.fp.dec, p.fp.tau, p.fp.erp * avjNodeFactor(avj, t), t - last.fp); path = 'fast';   // Wenckebach under staged RF
      last.fp = t;
      if (spReady) { last.spTop = t; last.spAnte = t; }   // concealed into the slow pathway
    } else if (spReady && p.sp.ante !== false) {   // a retrograde-only slow pathway conducts nothing down
      ah = decremental(p.sp.ah, p.sp.dec, p.sp.tau, p.sp.erp, t - last.spTop); path = 'slow';
      last.spTop = t; last.spAnte = t; last.spBottom = t + ah;
    } else return;   // AV nodal block
    schedule(t + ah, 'his', { aJunction: t, path });
  }

  // Arrival at the lower common pathway and the His, decided at arrival time so
  // that a retrograde wave that got there first (pacing, PVC) blocks both.
  function his(t, data) {
    if (p.avBlock && data.path) return;
    if (!ready('his', t, p.hpsErp)) return;   // His already activated (collision) or refractory
    // Echo: slow down, fast up (typical), fast down, slow up (atypical) or slow down, up a second slow limb (slow-slow).
    // A modified (residual) slow pathway after RF does not turn up the fast pathway (SP_RF).
    if (data.path === 'slow' && !p.sp?.modified && ready('fp', t, nodeErp(p.fp.retroErp, t, true))) fpRetro(t);
    else if (data.path === 'slow' && limbRetroReady(t)) limbRetro(t, true);
    else if (data.path === 'fast' && spRetroReady(t)) spRetro(t);
    // aj: time of the junctional A this His came from (reads PR > PP in continuous pacing);
    // path: the nodal pathway it came down ('fast' | 'slow'), drawn by the ladder diagram.
    const aj = data.aJunction ?? null, path = data.path ?? null;
    record('his-d', ev('H', t, 0.7, 4, { aj, path }));
    record('his-p', ev('H', t, 0.3, 4, { aj, path }));
    last.his = t;
    hisToVentricle(t, { aJunction: aj });
  }

  // Bundle branches of a case with p.bundles (BUNDLES, Handbook 2.6A): each ERP follows that bundle's preceding
  // cycle. A bundle still refractory when the His fires blocks and is reached across the septum later (when it
  // has recovered by then); bbb names the aberrant QRS. No bundles: always conducts, narrow.
  function activateBundle(b, x) { bundleCycle[b] = x - last[b]; last[b] = x; }
  const bundleReady = (b, x) => x - last[b] >= bundleErp(p.bundles[`${b}Erp`], bundleCycle[b]);
  function bundleConduction(t) {
    if (!p.bundles) return { conducts: true, bbb: null };
    const r = bundleReady('rbb', t), l = bundleReady('lbb', t);
    if (!r && !l) return { conducts: false, bbb: null };   // block below the His
    const late = t + BUNDLES.transseptal;
    for (const [b, ok] of [['rbb', r], ['lbb', l]]) if (ok) activateBundle(b, t); else if (bundleReady(b, late)) activateBundle(b, late);
    return { conducts: true, bbb: r && l ? null : r ? 'lbbb' : 'rbbb' };
  }
  /** The His at t sends its wave down the bundles: a QRS after the HV (aberrant or narrow), or block below the His. */
  function hisToVentricle(t, { aJunction = null } = {}) {
    const { conducts, bbb } = bundleConduction(t);
    if (conducts) schedule(t + p.hv, 'ventricle', { origin: 'his', h: t, aJunction, bbb });
  }

  // Retrograde slow-pathway conduction: its lower end recovered and no antegrade wave still in it.
  const spRetroReady = (x) => Boolean(p.sp?.retro) && ready('spBottom', x, nodeErp(p.sp.retroErp, x, true)) && x - last.spAnte >= p.sp.ah + 50;
  function spRetro(x) {
    last.spBottom = x; last.spTop = x + p.sp.retro;
    schedule(x + p.sp.retro, 'atrium', { origin: 'avn-slow' });
  }

  // Retrograde over the second slow limb (slow-slow AVNRT), exiting at the CS ostium. After an
  // antegrade slow-pathway wave the lower common pathway also conceals into the fast pathway
  // (its retrograde conduction fails), which keeps it refractory for the returning A.
  const limbRetroReady = (x) => Boolean(p.sp?.retroLimb) && ready('sp2', x, nodeErp(p.sp.retroLimb.erp, x, true));
  function limbRetro(x, concealFast = false) {
    last.sp2 = x;
    if (concealFast) last.fp = x;
    schedule(x + p.sp.retroLimb.retro, 'atrium', { origin: 'avn-slow' });
  }

  // Retrograde fast-pathway conduction, decremental like the antegrade limb: the
  // closer its recovery comes to the retrograde ERP, the longer the VA.
  function fpRetro(x) {
    const retro = decremental(p.fp.retro, p.fp.retroDec, p.fp.retroTau, p.fp.retroErp, x - last.fp);
    last.fp = x;
    schedule(x + retro, 'atrium', { origin: 'avn-fast' });
  }

  // Retrograde over the AV node from below (paced, VT or junctional beats); the fast pathway's ERP lengthens
  // under a steady paced ventricular drive (RETRO_DRIVE, Handbook 2.4A).
  function avnRetro(hr) {
    if (p.avBlock) return;
    if (ready('fp', hr, retroDriveErp(nodeErp(p.fp.retroErp, hr, true), cycle.v.drive))) {
      if (p.sp && ready('spBottom', hr, p.sp.erp)) last.spBottom = hr;   // concealed from below
      fpRetro(hr);
    } else if (spRetroReady(hr)) spRetro(hr);
    else if (limbRetroReady(hr)) limbRetro(hr);
  }

  // Junctional beat: the His fires, a narrow QRS follows after the HV. Below a compact-node
  // lesion (escape) the block above lets nothing back to the atria; a JET focus conducts
  // retrogradely whenever the node has recovered, so intermittently (Handbook 6.4E).
  function junctionalBeat(t) {
    if (!ready('his', t, p.hpsErp)) return;
    last.his = t;
    record('his-d', ev('H', t, 0.7, 4, { aj: null, path: null }));
    record('his-p', ev('H', t, 0.3, 4, { aj: null, path: null }));
    hisToVentricle(t);
    avnRetro(t);
  }

  // Surface QRS per origin; lead I: positive for a narrow or RV apical (left bundle branch block like)
  // QRS, negative for a left lateral pathway and the left ventricular (scar) VT exit.
  const QRS = {
    his: { lag: 0, sigma: 8, v1: -0.5, i: 0.55 }, rv: { lag: 20, sigma: 16, v1: -0.5, i: 0.7 }, escape: { lag: 20, sigma: 18, v1: -0.5, i: 0.5 },
    ap: { lag: 30, sigma: 16, v1: 0.6, i: -0.45 }, vt: { lag: 15, sigma: 18, v1: 0.8, i: -0.5 },
    rvr: { lag: 0, sigma: 16, v1: -0.5, i: 0.7 },   // paced shape; the RV electrogram sits at QRS onset
    // Aberrant conduction of a His beat (bundles): left bundle branch block, broad QS in V1 and a broad positive
    // lead I; right bundle branch block, broad positive V1. Teaching shapes.
    lbbb: { lag: 0, sigma: 18, v1: -0.8, i: 0.8 }, rbbb: { lag: 0, sigma: 16, v1: 0.7, i: 0.45 }
  };
  const RBBB_RV_MS = 35;   // the RV apex reached late across the septum in right bundle branch block (teaching value)
  // RV apex to the retrograde His (VH, Handbook 2.4 and 4.3B): RV_VH up the right bundle; an RV beat
  // coupled inside the case's rbbRetroErp blocks there and reaches the His rbbDetour ms later
  // through the septum and the left bundle (the VA jump of infra-His delay).
  const rvToHis = (coupling) => RV_VH + (p.rbbRetroErp && coupling < p.rbbRetroErp ? p.rbbDetour : 0);
  // Degree of pre-excitation of a pathway beat at t (0.2-1): its lead over the His-Purkinje beat still on its way.
  function preexcitation(t) {
    const next = queue.map((q) => (q.kind === 'his' && q.data.path ? q.t + p.hv : q.kind === 'ventricle' && q.data.origin === 'his' ? q.t : null)).filter((x) => x != null);
    return next.length ? Math.min(1, Math.max(0.2, (Math.min(...next) - t) / PRE_FULL_MS)) : 1;
  }
  // latency: an RV capture just above the VERP spreads out late (LATENCY), so the V and everything it
  // reaches (His, AV node, pathway) come later; refractoriness and the escape token run from `at`.
  function ventricle(at, { origin, h = null, aJunction = null, beat = 0, latency = 0, paced = false, bbb = null }, force = false) {
    if (!force && !ready('v', at, paced ? vErp() : p.vErp)) return false;
    const coupling = at - last.v;
    noteCycle('v', at, cycleKind(force, paced));
    last.v = at;
    const t = at + latency;
    // ap.qrs: a case's own pre-excited QRS shape; a polymorphic beat its own turn of the axis.
    const q = (origin === 'vt' && p.vt?.qrs) || (origin === 'ap' && p.ap?.qrs) || (origin === 'pvt' && pvtQrs(beat)) || (bbb && QRS[bbb]) || QRS[origin] || QRS.rv;
    const pre = origin === 'ap' ? preexcitation(t) : null;
    if (pre != null) record('ecg-ii', ev('delta', t, 0.1 + 0.3 * pre, 4 + 4.4 * pre, { mono: true, pre: Math.round(pre * 100) / 100 }));
    const sigma = pre != null ? 12 + 6 * pre : q.sigma;   // the more pre-excited, the wider
    record('ecg-ii', ev('V', t + q.lag, q.ii ?? (origin === 'vt' ? -0.8 : 0.9), sigma));
    record('ecg-i', ev('V', t + q.lag, q.i, sigma));
    record('ecg-v1', ev('V', t + q.lag, q.v1, sigma));
    record('rv', ev('V', origin === 'rv' || origin === 'rvr' ? t : t + (origin === 'vt' ? 40 : bbb === 'rbbb' ? RBBB_RV_MS : 5), 0.9, 5, bbb ? { origin, bbb } : { origin }));
    // A beat from below (paced, pre-excited, VT, escape) invades both bundles retrogradely.
    if (p.bundles && origin !== 'his') { activateBundle('rbb', t); activateBundle('lbb', t); }
    const nearHis = origin === 'his';
    record('his-d', far('V', t + (nearHis ? 0 : 25), nearHis ? 0.9 : 0.6, nearHis ? 6 : 10));
    record('his-p', far('V', t + (nearHis ? 0 : 25), 0.5, nearHis ? 6 : 10));
    for (const [ch, dt] of [['cs-910', 15], ['cs-78', 17], ['cs-56', 19], ['cs-34', 21], ['cs-12', 23]]) record(ch, far('V', t + dt, 0.4, 8));
    beats.push({ v: t, h, aJunction, origin, a: lastAtrium });
    // Backup rhythm if nothing else comes: the His fires p.hv before its QRS, so V-V = junctionalCl.
    schedule(t + (p.blockLevel === 'node' ? p.junctionalCl - p.hv : p.escapeCl), 'escape', { token: at });
    // Retrograde into the His and AV node (paced, pre-excited and VT beats; escape beats do not conduct back).
    // A repetitive response or a polymorphic run is modelled as local: it neither conducts back nor re-enters a pathway.
    if (origin === 'rvr' || origin === 'pvt') return true;
    if (origin !== 'his' && origin !== 'escape') schedule(t + (origin === 'rv' ? rvToHis(coupling) : origin === 'vt' ? 40 : 30), 'his-retro', { origin, v: t });
    // ap.retroErp: a retrograde refractory period shorter than the antegrade one (ap.erp), else the same.
    const apRetroErp = p.ap?.retroErp ?? p.ap?.erp;
    if (p.ap && origin !== 'ap' && ready('ap', t, apRetroErp)) {
      const retro = (p.ap.retroDec ? decremental(p.ap.retro, p.ap.retroDec, p.ap.retroTau, apRetroErp, t - last.ap) : p.ap.retro) + (origin === 'rv' ? p.ap.rvDelay ?? 0 : 0);
      last.ap = t;
      schedule(t + retro, 'atrium', { origin: p.ap.origin });
    }
    return true;
  }

  function apAtrial(t) {
    if (!p.ap || !ready('ap', t, p.ap.erp)) return;
    last.ap = t;   // antegrade conduction, or concealment of a retrograde-only pathway
    if (p.ap.ante) schedule(t + p.ap.anteDelay, 'ventricle', { origin: 'ap' });
  }

  // Rapid capture starts the triggered substrates of the case. Couplings are
  // stimulus to stimulus (the programmed intervals), counted on captured stimuli.
  // Handbook 7.3D, pace-termination. A capture within atpCl of the ventricular activation before it (vs:
  // a VT beat or the last paced beat) enters the circuit's excitable gap; atpCaptures of them in a row
  // block it (timed extrastimuli or a burst a little faster than the VT). A capture shorter than
  // accelRatio of the VT cycle is aggressive: accelCaptures of them in a row leave a faster VT instead,
  // even when the same train had already blocked the circuit (more aggressive pacing accelerates rather
  // than terminates). The outcome shows when the VT would next exit after the last capture ('vt-fire').
  // An accelerated VT is no longer ended by pacing in this model (cardioversion). Teaching rule.
  function paceVt(t, vs) {
    const vt = p.vt;
    const atp = vs <= vt.atpCl ? vtPace.atp + 1 : 0;
    const fast = !vtFast && vs < vt.accelRatio * vt.cl ? vtPace.fast + 1 : 0;
    vtPace = { atp, fast, ended: vtPace.ended || (!vtFast && atp >= vt.atpCaptures), accel: vtPace.accel || fast >= vt.accelCaptures };
    unschedule('vt-fire');
    schedule(t + 10 + vtCl() + vt.ppiExtra - 40, 'vt-fire');
  }

  /**
   * A captured atrial stimulus (activation at t, from `site`) during focal AT, by mechanism (Handbook 3.2A-B).
   * runCoupling: stimulus to stimulus; aCoupling: to the atrial activation before it. Teaching rules.
   * Micro-reentry: an extrastimulus coupled at most termCl blocks the circuit; otherwise the capture entrains it
   * and the circuit returns to the pacing site after TCL + ppiExtra (fixed whatever the pacing cycle).
   * Triggered: no entrainment, the first return follows the paced cycle (returnLag after the capture);
   * triggerCount captures in a row at most triggerCl apart accelerate it (Tracing 3.2).
   * Automatic: reset, or after OVERDRIVE_RUN captures suppressed (late first return, then a warm-up).
   */
  function paceAt(t, site, runCoupling, aCoupling) {
    const at = p.at;
    unschedule('at-fire');
    if (at.mech === 'reentry') {
      if (aCoupling <= at.termCl) { active.at = false; at.count = -Infinity; return; }   // the rest of the train does not re-induce it
      schedule(t - 2 + atCl() + ppiExtraAt(at, site) - sequenceOf(at.origin)[SITE_CHANNEL[site]], 'at-fire');
    } else if (at.mech === 'triggered') {
      atBurst = runCoupling <= at.triggerCl ? atBurst + 1 : 1;
      if (atBurst >= at.triggerCount) atFast = true;
      schedule(t + Math.min(atCl(), aCoupling) + at.returnLag, 'at-fire');
    } else {
      atWarm = pacedRun >= OVERDRIVE_RUN ? at.suppress : 0;
      schedule(t + atCl() + 40 + atWarm, 'at-fire');
    }
  }

  function onStim(kind, t, captured, site, vs = Infinity) {
    const run = runs[kind];
    const coupling = t - run.lastT;
    run.lastT = t;
    if (!captured) return;
    // Entrainment: a captured stimulus resets a running macroreentry; the return
    // cycle at the pacing site is the TCL plus the distance to the circuit.
    if (kind === 'a' && active.flutter) {
      unschedule('flutter-fire'); unschedule('flutter-rejoin');
      lastFlutterCapture = { t, site };
      // While the train goes on, the next stimulus captures before the wavefront returns.
      const next = queue.find((q) => q.kind === 'stim' && q.data.site !== 'rv');
      if (!next || next.t >= t + p.flutter.tcl + ppiExtraAt(p.flutter, site)) scheduleFlutterReturn(lastFlutterCapture);
    }
    if (kind === 'v' && active.vt && p.vt?.atpCl != null) paceVt(t, vs);
    if (kind === 'a') pacedRun++;
    if (kind === 'a' && active.at) paceAt(t + 2, site, coupling, vs);
    if (kind === 'a') {
      // No triggerCl (automatic AT): pacing never starts it.
      for (const key of ['at', 'flutter', 'af']) {
        const s = p[key];
        if (!s || active[key]) continue;
        s.count = coupling <= s.triggerCl && coupling >= (s.minCl ?? 0) ? (s.count || 1) + 1 : 1;   // minCl: sinus node reentry window
        if (s.count >= s.triggerCount) {
          active[key] = true;
          if (key === 'at') { atFast = false; atBurst = -Infinity; atWarm = 0; schedule(t + s.cl, 'at-fire'); }
          if (key === 'flutter') schedule(t + s.tcl, 'flutter-fire');
          if (key === 'af') startAf(t);
        }
      }
      if (p.af?.risk && !active.af) { const ep = afEpisode(p.af.risk, coupling, afRand); if (ep) { active.af = true; startAf(t, ep.ms); } }   // Handbook 1.2A iii
    } else if (p.vt && !active.vt) {
      // The rest of a train that just ended the VT does not re-induce it.
      if (t < (run.block ?? -1)) { run.block = t + 1500; run.count = 0; return; }
      run.count = coupling <= p.vt.triggerCl && idioVtInducible(p.vt.mech, drugs) ? run.count + 1 : 0;
      if (run.count >= (p.vt.triggerCount ?? 2)) { active.vt = true; vtFast = false; vtPace = VT_PACE0; schedule(t + p.vt.cl - 40, 'vt-fire'); }
    }
  }

  // Return of the entrained flutter wavefront: TCL + distance to the circuit at the pacing site.
  // From the isthmus the last capture already ran this cycle round the circuit (concealed):
  // only its return into the isthmus is left, then the circuit goes on.
  function scheduleFlutterReturn({ t, site }) {
    const concealed = site === 'cti' && typicalFlutter();
    schedule(t + p.flutter.tcl + ppiExtraAt(p.flutter, site) - flutterOffsets()[SITE_CHANNEL[site]], concealed ? 'flutter-rejoin' : 'flutter-fire');
  }
  const flutterPending = () => queue.some((q) => q.kind === 'flutter-fire' || q.kind === 'flutter-rejoin');

  /** Latest A on a channel at or before t. */
  const lastLocalA = (ch, t) => {
    const list = log[ch] || [];
    for (let i = list.length - 1; i >= 0; i--) if (list[i].type === 'A' && list[i].t <= t) return list[i].t;
    return -Infinity;
  };
  /**
   * Atrial capture from a pacing site. During flutter the site is excitable once its own last
   * activation has recovered (the excitable gap), whatever the rest of the circuit is doing; a
   * capture then takes the parts of the atrium the circuit had not reached yet (their pending
   * activations are dropped). From the isthmus the capture follows the circuit (concealed entrainment).
   */
  function paceAtrium(t, site) {
    const at = t + 2;
    const inCircuit = active.flutter && lastAtrium?.origin === 'flutter';
    if (inCircuit && at - lastLocalA(SITE_CHANNEL[site], at) < aErp()) return false;
    if (inCircuit) {
      for (const ch of ATRIAL_CHANNELS) log[ch] = log[ch].filter((e) => !(e.origin === 'flutter' && e.t > at));
      log['ecg-ii'] = log['ecg-ii'].filter((e) => !(e.type === 'F' && e.t > at + 20));
    }
    const latency = inCircuit ? 0 : captureLatency(at - last.atrium - aErp());
    return activateAtrium(at, site, { force: inCircuit, latency, paced: true, offsets: site === 'cti' && active.flutter && typicalFlutter() ? CTI_ENTRAINED : null });
  }

  function stim(t, site) {
    record(SITE_CHANNEL[site], ev('S', t, 0.5, 2));
    if (site === 'rv') {
      // Only an extrastimulus after a paced beat counts; a first S1 landing just after a sinus QRS does not.
      const prevV = last.v, afterPaced = beats[beats.length - 1]?.origin === 'rv';
      pvtToken = null;   // pacing takes the ventricle: a polymorphic run in progress ends
      const margin = t + 10 - prevV - vErp(), latency = captureLatency(margin);   // the VERP before this beat sets its drive
      const captured = ventricle(t + 10, { origin: 'rv', latency, paced: true });
      closeRun = captured && afterPaced && margin < PVT.window ? closeRun + 1 : 0;
      const rvr = captured && afterPaced && !active.vt && margin < RVR_WINDOW;   // judged before this stimulus can start a VT
      onStim('v', t, captured, site, t + 10 - prevV);
      // A repetitive response or polymorphic run follows the V itself, latency included.
      if (closeRun >= PVT.extras && !active.vt) startPvt(t + 10 + latency);
      else if (rvr) {
        const beats = margin < RVR_WINDOW / 2 ? 2 : 1;
        let at = t + 10 + latency;
        for (let i = 0; i < beats; i++) { at += RVR_DELAY[i]; schedule(at, 'ventricle', { origin: 'rvr' }); }
      }
    }
    else {
      const prevA = last.atrium;
      const captured = paceAtrium(t, site);
      onStim('a', t, captured, site, t + 2 - prevA);
      // A stimulus that did not capture leaves the circuit to return from the last capture.
      if (!captured && active.flutter && lastFlutterCapture && !flutterPending()) scheduleFlutterReturn(lastFlutterCapture);
    }
  }

  // Non-sustained polymorphic run after the captured beat at t (PVT); it replaces any repetitive response.
  function startPvt(t) {
    closeRun = 0;
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].kind === 'ventricle' && queue[i].data.origin === 'rvr') queue.splice(i, 1);
    const [lo, hi] = PVT.beats, [cMin, cMax] = PVT.cl;
    const n = lo + Math.floor(rand() * (hi - lo + 1));
    pvtToken = t;
    let at = t;
    for (let k = 0; k < n; k++) { at += cMin + rand() * (cMax - cMin); schedule(at, 'pvt', { token: t, beat: k }); }
  }

  // AF: the septal stream (af-fire, the AV node and the His channel) and a local generator per catheter (af-site).
  function startAf(t, ms = null) {
    afEndAt = ms == null ? null : t + ms;
    schedule(t + p.af.min, 'af-fire');
    for (const s of afSiteStarts(t, afRand)) schedule(s.t, 'af-site', { ch: s.ch });
    if (afEndAt != null) schedule(afEndAt, 'af-end', { at: afEndAt });
  }

  // Slow pathway lesion (SP_RF): the first one shortens the fast pathway ERP; a case with sp.residual is
  // left with a modified slow pathway, a lesion on that removes it. base keeps drugs scaling the new values.
  let fpShortened = false;
  function slowPathwayLesion() {
    base.sp = base.sp?.residual ? residualSp(base.sp) : null;   // residualSp drops the flag
    if (!fpShortened) { base.fp = { ...base.fp, erp: base.fp.erp - SP_RF.fpErpShortening }; fpShortened = true; }
    p.sp = base.sp ? { ...base.sp } : null;
    p.fp = { ...p.fp };
    applyDrugs();
    return p.sp ? 'sp-modified' : 'sp';
  }

  function lesion(target) {
    let effect = null;
    if (target === 'slow-pathway' && p.sp) effect = slowPathwayLesion();
    else if (target === 'compact-node') { p.avBlock = true; p.blockLevel = 'node'; effect = 'av-block'; }
    else if (target === 'left-lateral' && p.ap?.insertion === 'ap') { p.ap = null; effect = 'ap'; }
    else if (target === 'posteroseptal' && p.ap?.insertion === 'aps') { p.ap = null; effect = 'ap'; }
    else if (target === 'cti') { p.ctiBlock = true; if (p.flutter && p.flutter.ctiDependent !== false) { p.flutter = null; active.flutter = false; effect = 'cti'; } }
    else if (target === 'la-focus' && p.at?.origin === 'la-focus') { p.at = null; active.at = false; effect = 'focus'; }
    else if (target === 'vt-isthmus' && p.vt) { p.vt = null; active.vt = false; effect = 'isthmus'; }
    lesions.push({ target, effect, t: now });
    return effect;
  }

  const handlers = {
    sinus: (t) => { pacedRun = 0; activateAtrium(t, 'sinus'); if (!queue.some((q) => q.kind === 'sinus')) schedule(t + sinusCycle(), 'sinus'); },
    stim: (t, d) => { const fate = stimFate(log[SITE_CHANNEL[d.site]], t, d); if (fate === 'sub') record(SITE_CHANNEL[d.site], ev('S', t, 0.5, 2)); else if (fate === 'pace') stim(t, d.site); },   // sub: below threshold; inhibit: sensed
    atrium: (t, d) => activateAtrium(t, d.origin),
    'avn-ante': (t) => avnAnte(t),
    'ap-atrial': (t) => apAtrial(t),
    his: (t, d) => his(t, d),
    ventricle: (t, d) => {
      // A conducted or reentrant beat already on its way down takes precedence over a repetitive response.
      if (d.origin === 'rvr' && queue.some((q) => PREEMPTS_RVR.has(q.kind) && (q.kind !== 'ventricle' || q.data.origin !== 'rvr'))) return;
      ventricle(t, d);
    },
    'his-retro': (t, d) => {
      if (!ready('his', t, p.hpsErp)) return;
      last.his = t;
      // Retrograde His after a VT or an RV paced beat (v: its ventricular activation, for VH and HA).
      // The RV one is small: in patients it is often buried in the local V until it moves out.
      if (d.origin === 'vt') { record('his-d', ev('H', t, 0.45, 4, { retro: true, v: d.v })); record('his-p', ev('H', t, 0.2, 4, { retro: true, v: d.v })); }
      if (d.origin === 'rv') { record('his-d', ev('H', t, 0.3, 4, { retro: true, v: d.v })); record('his-p', ev('H', t, 0.15, 4, { retro: true, v: d.v })); }
      avnRetro(t);
    },
    escape: (t, d) => {
      if (last.v !== d.token) return;
      if (p.blockLevel === 'node') junctionalBeat(t);
      else ventricle(t, { origin: 'escape' });
    },
    // A polymorphic beat fires on its own cycle (forced: the run is faster than the VERP allows a paced beat).
    pvt: (t, d) => { if (pvtToken === d.token) ventricle(t, { origin: 'pvt', beat: d.beat }, true); },
    'at-fire': (t) => {
      if (!active.at || !p.at) return;
      if (atBurst < 0) atBurst = 0;   // the focus fired on its own: a later burst counts
      activateAtrium(t, p.at.origin);
      atWarm = atWarm >= 20 ? Math.round(atWarm / 2) : 0;   // warm-up after overdrive suppression
      schedule(t + atCl() + atWarm, 'at-fire');
    },
    // JET focus: entrance block, so paced or retrograde waves neither reset nor stop it; a discharge
    // that finds the His refractory is simply lost and the cycle goes on.
    'jet-fire': (t) => { if (!p.jet) return; junctionalBeat(t); schedule(t + p.jet.cl, 'jet-fire'); },
    'flutter-fire': (t) => { if (!active.flutter || !p.flutter) return; activateAtrium(t, 'flutter', { force: true, offsets: flutterOffsets() }); schedule(t + p.flutter.tcl, 'flutter-fire'); },
    'flutter-rejoin': (t) => {
      if (!active.flutter || !p.flutter) return;
      record('abl-d', ev('A', t + flutterOffsets()['abl-d'], 0.75, 5, { origin: 'flutter' }));
      schedule(t + p.flutter.tcl, 'flutter-fire');
    },
    'af-fire': (t) => { if (!active.af || !p.af) return; activateAtrium(t, 'af', { force: true, offsets: afOffsets(rand, ATRIAL_CHANNELS) }); schedule(t + p.af.min + rand() * (p.af.max - p.af.min), 'af-fire'); },
    'af-site': (t, d) => { if (!active.af) return; const b = afSiteBeat(d.ch, afRand); record(d.ch, ev('A', t, b.amp, 3, { origin: 'af' })); schedule(t + b.next, 'af-site', d); },
    'af-recur': (t) => permanentAf(t),
    'af-end': (t, d) => { if (active.af && afEndAt === d.at) { active.af = false; afEndAt = null; } },   // self-terminated; the sinus node is due
    // The circuit keeps its cycle; a beat finding the ventricle refractory (a capture beat) does not exit.
    // After pacing (Handbook 7.3D): the circuit blocked (ended) and the rest of the train does not
    // re-induce it, or aggressive captures left it faster (accel).
    'vt-fire': (t) => {
      if (!active.vt || !p.vt) return;
      // Adenosine terminates triggered VT directly (Handbook 7.4B): the cAMP-dependent focus stops.
      if (p.vt.mech === 'triggered' && triggeredVtTerminated(bolus, t)) { active.vt = false; runs.v.block = t + 1500; runs.v.count = 0; return; }
      const { ended, accel } = vtPace;
      vtPace = VT_PACE0;
      if (accel) vtFast = true;
      else if (ended) { active.vt = false; runs.v.block = t + 1500; runs.v.count = 0; return; }
      ventricle(t, { origin: 'vt' }); schedule(t + vtCl(), 'vt-fire');
    },
    // Accelerated junctional beats while RF heats the slow pathway region or the AV junction (rfJunctionalCl).
    junctional: (t, d) => {
      const cl = rf && rf.token === d.token && !p.avBlock ? rfJunctionalCl(rf, t) : null;
      if (cl == null) return;
      const fire = ready('his', t, p.hpsErp);
      if (fire) { last.his = t; record('his-d', ev('H', t, 0.7, 4)); record('his-p', ev('H', t, 0.3, 4)); hisToVentricle(t); avnRetro(t); }
      schedule((fire || !rf.staged ? t : last.his) + cl, 'junctional', d);   // a staged focus is reset by a conducted His
    },
    'rf-lesion': (t, d) => { if (rf && rf.token === d.token) { holds.release(rf.target); rf.effect = lesion(rf.target); } },
    'rf-effect': (t, d) => { if (rf?.token === d.token && holds.take(rf.target, d.token, rf.energy)) rf.blockAt = t; },
    'rf-rewarm': (t, d) => { if (holds.entry(d.target)?.token === d.token && rf?.target !== d.target) holds.release(d.target); }
  };

  // Permanent AF (af.permanent) runs from the start and returns recurMs after a shock.
  const permanentAf = (t) => { if (p.af?.permanent) { active.af = true; startAf(t); } };
  permanentAf(0);
  schedule(200, 'sinus');
  if (p.jet) schedule(200 + p.jet.cl, 'jet-fire');

  return {
    caseId: id, seed: seed0,
    now: () => now,
    advanceTo(t) {
      while (queue.length && queue[0].t <= t) {
        const item = queue.shift();
        now = item.t;
        handlers[item.kind](item.t, item.data);
      }
      now = Math.max(now, t);
    },
    stimulate(list) { for (const s of list) if (s.t >= now && LIVE_SITES.includes(s.site)) schedule(s.t, 'stim', { site: s.site, sub: Boolean(s.sub), demand: s.demand ?? 0 }); },
    /** Cancel stimuli still to come (or only those after time `after`). */
    stopPacing(after = -Infinity) {
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].kind === 'stim' && queue[i].t > after) queue.splice(i, 1);
      if (active.flutter && lastFlutterCapture && !flutterPending() && !queue.some((q) => q.kind === 'stim' && q.data.site !== 'rv')) scheduleFlutterReturn(lastFlutterCapture);
    },
    /** DC shock: every tissue depolarized; reentry and triggered rhythms end, an automatic focus (AT, JET) resumes. */
    cardiovert(t) {
      queue.length = 0;
      for (const k of Object.keys(last)) last[k] = t;
      active.flutter = active.af = active.vt = false;
      if (p.at?.mech !== 'automatic') active.at = false;
      atWarm = 0; snWarm = 0;
      rewarmAfter(rf, t); rf = null; avj = stopAvj(avj, t);
      if (p.af?.permanent) schedule(t + p.af.recurMs, 'af-recur');
      record('ecg-i', ev('DC', t, 1.2, 3)); record('ecg-ii', ev('DC', t, 1.6, 3)); record('ecg-v1', ev('DC', t, -1.4, 3));
      schedule(t + 900, 'sinus');
      if (active.at) schedule(t + p.at.cl + 300, 'at-fire');
      if (p.jet) schedule(t + p.jet.cl + 300, 'jet-fire');
    },
    /** Start RF or cryo (energy of ENERGIES) at a target; its plan (ep-live-rf.js rfPlan) times the reversible effect and the lesion. */
    rfStart(target, t, energy = 'rf') {
      const plan = ABLATION_TARGETS.includes(target) ? rfPlan(target, p, energy, holds.entry(target)) : null;
      if (!plan) return null;
      rf = { target, token: t, effect: undefined, staged: plan.staged, energy, kind: plan.kind, blockAt: null };
      avj = plan.staged ? Object.freeze({ start: t, stop: null }) : stopAvj(avj, t);
      if (plan.lesionMs != null) schedule(t + plan.lesionMs, 'rf-lesion', { token: t });
      if (plan.effectAt != null) schedule(t + plan.effectAt, 'rf-effect', { token: t });
      if (plan.junctionalAt != null) schedule(t + plan.junctionalAt, 'junctional', { token: t });
      return rf.token;
    },
    /** Stop RF (at t, default the model time); a staged application stopped early fades (AVJ_RF.recoverMs), a cryo effect rewarms (CRYO.rewarmMs). */
    rfStop(t = now) { const done = rf; rf = null; avj = done?.staged && done.effect === undefined ? stopAvj(avj, t) : avj; rewarmAfter(done, t); return done; },
    /** The 30-minute observation (Handbook 8.1B): every reversible effect not under an application recovers; returns those targets. */
    observe() { const back = holds.targets().filter((k) => rf?.target !== k); back.forEach(holds.release); return back; },
    /** Give (on) or stop a drug of DRUGS; effective from the next activation. */
    setDrug(name, on) {
      if (!(name in drugs)) return false;
      drugs[name] = Boolean(on);
      applyDrugs();
      // An automatic AT focus is brought out by isoproterenol (Handbook 3.2B) and stops when it is stopped.
      if (p.at?.mech === 'automatic' && active.at !== drugs.iso) {
        active.at = drugs.iso; atWarm = 0; unschedule('at-fire');
        if (active.at) schedule(now + p.at.cl, 'at-fire');
      }
      // Idiopathic VT drug response (Handbook 7.4B-C): triggered VT stops without iso or on a beta-blocker;
      // fascicular VT stops on verapamil. Scar VT is unaffected.
      if (active.vt && p.vt?.mech && idioVtDrugStop(p.vt.mech, drugs)) {
        active.vt = false; vtFast = false; vtPace = VT_PACE0; unschedule('vt-fire'); runs.v.block = now + 1500; runs.v.count = 0;
      }
      return true;
    },
    drugs: () => ({ ...drugs }),
    /** Give a bolus drug of BOLUS at time t; returns its window (a new bolus replaces the last), or null. */
    giveBolus(name, t) {
      const b = BOLUS[name];
      if (!b) return null;
      const start = t + b.onset, from = start + b.ramp, to = from + b.block;
      bolus = Object.freeze({ name, t, start, from, to, end: to + b.ramp, rampFactor: b.rampFactor });
      return bolus;
    },
    bolus: () => bolus,
    /** Atrial and ventricular ERP now (drugs and restitution) with the steady drive of each chamber (null: none yet). */
    refractory: () => ({ aErp: aErp(), vErp: vErp(), aDrive: cycle.atrium.drive, vDrive: cycle.v.drive }),
    /** Current value of a drug-sensitive parameter ('sinusCl', 'fp.retroErp' ...), or null. */
    param(path) { const [a, b] = path.split('.'); const v = b ? p[a]?.[b] : p[a]; return v ?? null; },
    rf: () => (rf ? { ...rf } : null),
    /** Stage of the staged AV junction application at the model time (ep-live-rf.js avjStage), 'block' once complete, or null. */
    avjStage: () => (avj && p.avBlock ? 'block' : avjStage(avj, now)),
    events(from, to) {
      return Object.fromEntries(Object.entries(log).map(([ch, list]) => [ch, list.filter((e) => e.t >= from && e.t <= to)]));
    },
    trim(t) {
      for (const list of Object.values(log)) { let i = 0; while (i < list.length && list[i].t < t) i++; if (i) list.splice(0, i); }
      while (beats.length && beats[0].v < t) beats.shift();
    },
    beats: () => beats.slice(),
    lesions: () => lesions.slice(),
    /** Running rhythms and remaining substrate elements. */
    status: () => ({
      avBlock: p.avBlock,
      held: holds.targets(), sp: Boolean(p.sp), spModified: Boolean(p.sp?.modified), ap: Boolean(p.ap), at: Boolean(p.at), flutter: Boolean(p.flutter), vt: Boolean(p.vt), jet: Boolean(p.jet),
      atActive: active.at, atAccelerated: active.at && atFast, flutterActive: active.flutter, afActive: active.af, afSustained: active.af && afEndAt == null, vtActive: active.vt, vtAccelerated: active.vt && vtFast, ctiBlock: Boolean(p.ctiBlock)
    })
  };
}
