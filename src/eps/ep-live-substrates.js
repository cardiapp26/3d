/*
 * Substrates of the live EP laboratory (ep-live-model.js): activation
 * sequences per origin and the tissue parameters of each case. Designed
 * teaching timings (ms), not patient physiology or localization rules.
 */

// Atrial activation sequences: channel A times after the origin fires;
// avj: arrival at the AV junction; ap / aps: arrival at the left lateral /
// posteroseptal pathway insertion; p: surface P onset, pAmp: its polarity.
const SINUS_SEQUENCE = Object.freeze({ hra: 0, 'his-p': 32, 'his-d': 35, 'cs-910': 45, 'cs-78': 55, 'cs-56': 63, 'cs-34': 72, 'cs-12': 80, 'abl-d': 62, avj: 35, ap: 75, aps: 40, p: 0, pAmp: 0.22 });
export const ORIGINS = Object.freeze({
  sinus: SINUS_SEQUENCE,
  // Sinus node reentry (Handbook 3.1C, Tracing 3.1): earliest A in the sinus node region, so the P wave and the atrial
  // activation sequence are those of sinus rhythm.
  'sn-reentry': SINUS_SEQUENCE,
  hra: { hra: 2, 'his-p': 34, 'his-d': 37, 'cs-910': 47, 'cs-78': 57, 'cs-56': 65, 'cs-34': 74, 'cs-12': 82, 'abl-d': 64, avj: 37, ap: 77, aps: 42, p: 4, pAmp: 0.22 },
  'cs-prox': { 'cs-910': 2, 'cs-78': 12, 'his-d': 18, 'his-p': 20, 'cs-56': 22, 'cs-34': 32, 'cs-12': 42, hra: 55, 'abl-d': 12, avj: 15, ap: 40, aps: 5, p: 6, pAmp: -0.14 },
  'cs-dist': { 'cs-12': 2, 'cs-34': 12, 'cs-56': 22, 'cs-78': 32, 'cs-910': 42, 'his-d': 55, 'his-p': 57, hra: 80, 'abl-d': 52, avj: 55, ap: 5, aps: 45, p: 10, pAmp: 0.12 },
  // Retrograde over the fast pathway: His first, concentric; HRA usually 30 ms or more after the His A (handbook ch. 2, p. 31).
  'avn-fast': { 'his-d': 0, 'his-p': -2, 'cs-910': 10, 'cs-78': 18, 'cs-56': 26, 'cs-34': 36, 'cs-12': 46, hra: 35, 'abl-d': 18, avj: 0, ap: 45, aps: 10, p: 5, pAmp: -0.15 },
  // Retrograde over the slow pathway: CS ostium first, still concentric.
  'avn-slow': { 'cs-910': 0, 'cs-78': 10, 'his-p': 13, 'his-d': 15, 'cs-56': 20, 'cs-34': 30, 'cs-12': 40, hra: 50, 'abl-d': 6, avj: 0, ap: 45, aps: 3, p: 5, pAmp: -0.15 },
  // Retrograde over a left lateral pathway: distal CS first, eccentric.
  'ap-left': { 'cs-12': 0, 'cs-34': 14, 'cs-56': 28, 'cs-78': 42, 'cs-910': 56, 'his-d': 62, 'his-p': 64, hra: 85, 'abl-d': 66, avj: 62, ap: 0, aps: 55, p: 10, pAmp: -0.15 },
  // Retrograde over a posteroseptal pathway: CS ostium first.
  'ap-ps': { 'cs-910': 0, 'cs-78': 12, 'his-d': 12, 'his-p': 14, 'cs-56': 22, 'cs-34': 32, 'cs-12': 42, hra: 40, 'abl-d': 8, avj: 5, ap: 45, aps: 0, p: 5, pAmp: -0.18 },
  // Left atrial focus (left superior pulmonary vein region): distal CS early, high RA late.
  'la-focus': { 'cs-12': 10, 'cs-34': 18, 'cs-56': 28, 'cs-78': 38, 'cs-910': 48, 'his-d': 55, 'his-p': 57, hra: 70, 'abl-d': 60, avj: 55, ap: 15, aps: 50, p: 0, pAmp: 0.2 },
  // Counterclockwise CTI flutter, timed from the CS ostium (the septal exit of the isthmus): the
  // front climbs the septum to the His, CS proximal to distal spreads into the left atrium,
  // the front crosses anterior to the SVC to the high lateral RA, descends the lateral wall and
  // returns through the slow isthmus (abl-d: catheter at the mid isthmus); f: the lead II F
  // nadir, as the free wall starts its craniocaudal activation. ep-flutter-circuit.js draws the
  // same timing on the LAO ring.
  flutter: { 'cs-910': 0, 'cs-78': 10, 'cs-56': 20, 'cs-34': 30, 'cs-12': 40, 'his-d': 62, 'his-p': 64, hra: 137, 'abl-d': 205, avj: 50, ap: 40, aps: 0, f: 122, p: null, pAmp: 0 },
  // Clockwise (reverse typical) flutter, timed from the His A: the front descends the septum to
  // the CS ostium, crosses the isthmus septal to lateral, climbs the lateral wall to the high RA
  // and returns over the roof; CS proximal to distal into the left atrium. fAmp: broad positive
  // F waves in II (negative in V1).
  'flutter-cw': { 'his-d': 0, 'his-p': 2, 'cs-910': 62, 'cs-78': 72, 'cs-56': 82, 'cs-34': 92, 'cs-12': 102, 'abl-d': 97, hra: 165, avj: 30, ap: 102, aps: 62, f: 175, fAmp: 0.14, p: null, pAmp: 0 },
  // True atypical (perimitral) flutter, timed from the distal CS (Handbook 3.5C, Tracing 3.5): the front
  // runs round the mitral annulus clockwise in LAO, distal to proximal along the CS, then up the septal
  // left atrium and across Bachmann's bundle; the right atrium is activated passively, from the roof down,
  // so the His A follows the HRA (in typical counterclockwise flutter it comes first) and the isthmus
  // (abl-d) is reached last. f/fAmp: an ill-defined, low F wave without a sawtooth. Teaching timings;
  // the handbook cannot tell the path of its flutter from the tracing and gives no intracardiac times.
  'flutter-atypical': { 'cs-12': 0, 'cs-34': 14, 'cs-56': 28, 'cs-78': 42, 'cs-910': 56, hra: 105, 'his-p': 135, 'his-d': 137, 'abl-d': 160, avj: 125, ap: 0, aps: 56, f: 110, fAmp: 0.05, p: null, pAmp: 0 },
  // Pacing from the ablation catheter at the mid isthmus: inferior septal origin, negative P in II.
  cti: { 'abl-d': 2, 'cs-910': 16, 'cs-78': 26, 'his-d': 40, 'his-p': 42, 'cs-56': 36, 'cs-34': 46, 'cs-12': 56, hra: 72, avj: 30, ap: 56, aps: 14, p: 8, pAmp: -0.16 }
});

export const FLUTTER_TCL = 240;
/**
 * After a complete isthmus line (bidirectional block) the paced wave goes the long way round:
 * from the CS ostium it climbs the septum, crosses the roof and descends the lateral wall, so
 * ABL d on the lateral side of the line is reached after the high RA; from ABL d it climbs the
 * lateral wall and comes down the septum to the CS ostium last.
 */
export const CTI_BLOCK = Object.freeze({
  lateralDelay: 70,   // ABL d this long after the high RA for a septal or left atrial origin
  fromLateral: Object.freeze({ 'abl-d': 2, hra: 45, 'his-p': 108, 'his-d': 110, 'cs-910': 140, 'cs-78': 150, 'cs-56': 160, 'cs-34': 170, 'cs-12': 180, avj: 110, ap: 180, aps: 140, p: 8, pAmp: 0.12 })
});
/**
 * A capture from the isthmus during flutter: the paced front leaves the isthmus the same way
 * the circuit does (orthodromic), the antidromic one is lost inside it, so the atria and the F
 * wave follow the flutter sequence (concealed entrainment), shifted to the catheter's position.
 */
export const CTI_ENTRAINED = Object.freeze(Object.fromEntries(Object.entries(ORIGINS.flutter).map(([k, v]) => {
  const shift = FLUTTER_TCL - ORIGINS.flutter['abl-d'] + 2;
  if (k === 'abl-d') return [k, 2];
  return [k, typeof v === 'number' && !['pAmp'].includes(k) ? v + shift : v];
})));

// Handbook ch. 2 (2.5A, p. 39): the ERP and FRP of every tissue depend on the drive cycle, so they are measured
// at two drive cycles at least (600 and 400 ms). Atrial and ventricular ERP here: ERP x (1 + k x (drive - ref) / ref)
// for a drive shorter than ref; a longer one (sinus rhythm) keeps the case's own value, so every value measured
// at S1 600 is unchanged. The drive is the steady cycle of the stimulator train in that chamber: `steady` paced
// cycles in a row within `tolerance` ms of each other (the S1 train), never an extrastimulus; a sinus, conducted
// or retrograde activation ends it. The shorter ERP decides capture by the stimulator, which is what an ERP
// measurement reads; spontaneous, conducted and reentrant wavefronts keep the case's ERP, so the designed
// arrhythmia timings do not change (a teaching simplification). k, ref and the steady rule are teaching values:
// the handbook gives no slope. AV nodal and His-Purkinje refractoriness stay drive independent here, except the
// retrograde fast pathway under a paced ventricular drive (RETRO_DRIVE).
export const RESTITUTION = Object.freeze({ k: 0.15, ref: 600, steady: 3, tolerance: 10 });
/** Atrial or ventricular ERP at a drive cycle (RESTITUTION): shorter only for a drive under the reference cycle. */
export const restitutionErp = (erp, drive) => {
  const { k, ref } = RESTITUTION;
  return drive != null && drive < ref ? Math.round(erp * (1 + (k * (drive - ref)) / ref)) : erp;
};
// Handbook 2.4A (Tracing 2.4a-iv, p. 35): the refractoriness of the retrograde conduction system can vary markedly
// with the basic cycle length (the same patient conducted an RV S2 of 260 ms back to the atria at drive 600 and
// blocked at 360 ms at drive 500). Here the retrograde fast pathway ERP lengthens under a steady paced ventricular
// drive shorter than ref (the RESTITUTION steady rule): retroErp x (1 + k x (ref - drive) / ref), the opposite of
// muscle. Only the readiness gate uses it (the HA decrement keeps the case's ERP), so incremental ventricular
// pacing lengthens the HA and then blocks without a classic Wenckebach run (Handbook 2.7B, Tracing 2.7b: 1:1 at 320,
// VA WCL 300), and the VA WCL of the normal case falls at 330 ms, above its single-extrastimulus retrograde ERP
// (300 ms at drive 600). k is a teaching value: the handbook gives no slope; every drive 600 value is unchanged.
export const RETRO_DRIVE = Object.freeze({ k: 0.27, ref: 600 });
/** Retrograde fast pathway ERP under a paced ventricular drive (RETRO_DRIVE): longer only for a drive under ref. */
export const retroDriveErp = (erp, drive) => {
  const { k, ref } = RETRO_DRIVE;
  return drive != null && drive < ref ? Math.round(erp * (1 + (k * (ref - drive)) / ref)) : erp;
};
export const NO_CYCLE = Object.freeze({ cl: null, count: 0, drive: null });
/**
 * Steady-cycle state of a chamber after an activation `cl` ms after the one before (RESTITUTION). kind 'paced':
 * a stimulator capture extends the run of equal cycles, which sets the drive once `steady` long; 'forced' (flutter,
 * AF, a polymorphic run): the run breaks, the drive stays; 'other' (sinus, conducted, retrograde): no paced drive.
 */
export function nextCycle(c, cl, kind) {
  if (kind === 'other') return NO_CYCLE;
  if (kind === 'forced') return Object.freeze({ ...c, cl: null, count: 0 });
  const count = c.cl != null && Math.abs(cl - c.cl) <= RESTITUTION.tolerance ? c.count + 1 : 1;
  return Object.freeze({ cl, count, drive: count >= RESTITUTION.steady ? cl : c.drive });
}
// Handbook 2.4B and 2.5A (Tracing 2.4b, pp. 37-39): just above a tissue's ERP the extrastimulus captures with a
// delay to the local electrogram (latency): S2V2 > S1V1 and V1V2 > S1S2, so the coupling that reaches the
// conduction system is longer than S1S2 (S1S2 220 gave V1V2 of at least 270, which still conducted to the
// atria). Latency = l0 x exp(-(coupling - ERP) / tau) for a coupling less than `window` ms above the ERP, none
// above. Teaching values: with a 10 ms decrement exactly one captured step, the one just above the measured ERP
// (S2 = ERP + 10), shows marked latency, at least 40 ms. The handbook's tracing starts latency much higher (80 ms
// above the ERP: VRRP 280, VERP 200); a wider window would also delay the retrograde His of the RV S2 250 that
// induces orthodromic AVRT in the earlier teaching cases (the His would recover and block the circuit). The
// tissue under the electrode is excited at the stimulus, so its refractoriness runs from the stimulus; the
// delay is in the spread out of it, and everything the wave reaches (His, AV node, pathway) is reached later.
export const LATENCY = Object.freeze({ l0: 80, tau: 15, window: 10 });
/** Capture latency (LATENCY, ms) of a stimulus `margin` ms past the tissue's ERP: 0 outside the window. */
export const captureLatency = (margin) => (margin >= 0 && margin < LATENCY.window ? Math.round(LATENCY.l0 * Math.exp(-margin / LATENCY.tau)) : 0);

// Handbook 2.6A (pp. 43-44, Tracing 2.6a): the bundle branches of a case with `bundles` have their own ERP
// (rbbErp, lbbErp: the values at a preceding cycle of `ref` ms). A bundle still refractory when the His fires
// blocks: the QRS takes the other bundle's (aberrant) shape and the blocked bundle is reached across the septum
// `transseptal` ms later; both refractory is block below the His. Each bundle's ERP follows its own preceding
// cycle (the handbook, 2.6B: a change in preceding cycle length shifts refractoriness), linearly with the
// RESTITUTION slope, longer after a long cycle and shorter after a short one, within minCycle-maxCycle.
// Teaching values: the handbook gives the tracing (drive 500: H1H2 325 LBBB, 351 normal), not the ERPs.
export const BUNDLES = Object.freeze({ ref: 500, minCycle: 300, maxCycle: 1000, transseptal: 80 });
/** ERP of a bundle branch after a preceding cycle of `cycle` ms (BUNDLES). */
export const bundleErp = (erp, cycle) => {
  const { ref, minCycle, maxCycle } = BUNDLES, c = Math.min(maxCycle, Math.max(minCycle, cycle));
  return Math.round(erp * (1 + (RESTITUTION.k * (c - ref)) / ref));
};

// Pacing sites of the live laboratory: the high right atrium, every coronary sinus bipole (proximal 9-10 to
// distal 1-2), the ablation catheter at the cavotricuspid isthmus (recorded on ABL d) and the RV apex.
export const LIVE_SITES = Object.freeze(['hra', 'cs-prox', 'cs-78', 'cs-56', 'cs-34', 'cs-dist', 'cti', 'rv']);

// fp.retroDec / retroTau: the retrograde fast pathway decrements like the antegrade one (VA
// lengthens as a ventricular extrastimulus approaches its retrograde ERP, about 40-70 ms
// before VA block). junctionalCl: His escape cycle below a compact-node lesion (about
// 40/min); escapeCl: the wide ventricular escape cycle otherwise.
const BASE = {
  sinusCl: 800, aErp: 220, vErp: 240, hpsErp: 260, hv: 45, escapeCl: 1700, junctionalCl: 1500, snSuppression: 250,
  fp: { ah: 75, dec: 110, tau: 110, erp: 300, retro: 75, retroDec: 70, retroTau: 60, retroErp: 300 },
  sp: null, ap: null, at: null, flutter: null, vt: null, af: null, jet: null
};
const fp = (over) => ({ ...BASE.fp, ...over });

/**
 * Cases. sp.retro: slow-pathway retrograde time (atypical AVNRT); sp.retroLimb:
 * a second, retrograde-only slow limb (slow-slow AVNRT); ap.insertion:
 * 'ap' (left lateral) or 'aps' (posteroseptal); ap.retroDec/retroTau: a
 * decremental retrograde pathway (PJRT); ap.retroErp: a retrograde ERP apart
 * from the antegrade ap.erp; ap.qrs: the case's own pre-excited QRS shape; ap.rvDelay: extra retrograde time
 * from the RV apex to a distant pathway; at / flutter / af: triggered by
 * rapid atrial capture (count captures at a cycle of at most triggerCl; at.mech: see the AT cases; af.risk: a
 * seeded chance of AF on aggressive atrial stimulation, the 'af-incidental' case);
 * vt: triggered by two ventricular captures coupled at most triggerCl.
 * ppiExtra: the return cycle beyond the TCL after entrainment from a site
 * (flutter per atrial site, VT from the RV apex); flutter.dir: the circuit ('cw' reverse typical,
 * 'perimitral' left atrial, none: typical counterclockwise); flutter.ctiDependent false: a CTI line
 * leaves it running; vt.atpCl/atpCaptures: a run
 * of captures each at most atpCl after the ventricular activation before it ends the
 * VT (pace-termination); vt.accelRatio/accelCaptures/accelCl: a run of captures
 * shorter than accelRatio of the VT cycle accelerates it to accelCl (Handbook 7.3D).
 * snSuppression: extra sinus recovery after a paced atrial run (SNRT).
 * sp.ante false: a retrograde-only slow pathway. sp.residual: a modified slow pathway is left after the
 * first lesion (ep-live-model.js SP_RF). rbbRetroErp / rbbDetour: an RV
 * beat coupled inside rbbRetroErp reaches the His rbbDetour ms later (retrograde
 * right bundle block, transseptal route up the left bundle). bundles.rbbErp / lbbErp: bundle branch ERPs
 * at a 500 ms preceding cycle (BUNDLES): an early His meets aberration or block below the His.
 */
// Pre-excited QRS of a septal pathway: positive in lead I, small negative in V1, unlike the negative
// lead I and positive V1 of a left lateral one (ep-live-model.js QRS.ap). Teaching shape.
const PS_QRS = Object.freeze({ lag: 30, sigma: 16, v1: -0.3, i: 0.5 });
// Scar VT circuit shared by the scar VT cases (cycle, induction, entrainment and pace-termination, Handbook 7.3D below).
const SCAR_VT = Object.freeze({ cl: 380, triggerCl: 300, ppiExtra: 80, atpCl: 320, atpCaptures: 2, accelRatio: 0.7, accelCaptures: 2, accelCl: 280 });
export const LIVE_CASES = Object.freeze({
  normal: { ...BASE },
  'avnrt-typical': { ...BASE, fp: fp({ erp: 380, retroErp: 250 }), sp: { ah: 260, dec: 90, tau: 50, erp: 250 } },
  // Dual AV nodal physiology with a weak retrograde fast pathway: a jump without an echo at baseline,
  // single echoes under isoproterenol, sustained AVNRT with isoproterenol and atropine together.
  'avnrt-jump': { ...BASE, fp: fp({ erp: 380, retroErp: 700 }), sp: { ah: 260, dec: 90, tau: 50, erp: 250 } },
  // The retrograde fast pathway recovers for one echo but not for the next: echo only, inducible on a drug.
  // sp.residual: the first slow pathway lesion leaves dual physiology without echoes (Handbook 8.3C, SP_RF).
  'avnrt-echo': { ...BASE, fp: fp({ erp: 380, retroErp: 420 }), sp: { ah: 260, dec: 90, tau: 50, erp: 250, residual: true } },
  'avnrt-atypical': { ...BASE, fp: fp({ retroErp: 700 }), sp: { ah: 260, dec: 90, tau: 50, erp: 250, retro: 300, retroErp: 250 } },
  // Slow-slow AVNRT (Handbook 4.5D): down the slow pathway, back up a second slow limb
  // (sp.retroLimb, retrograde only, CS ostium exit) while the retrograde fast pathway is weak.
  // Teaching values: His-channel AH about 220 and HA about 130 ms in the tachycardia; an atrial
  // S2 inside the fast-pathway ERP (~370 ms) induces it. The handbook gives no numbers.
  'avnrt-slow-slow': { ...BASE, fp: fp({ erp: 380, retroErp: 700 }), sp: { ah: 223, dec: 90, tau: 50, erp: 250, retroLimb: { retro: 115, erp: 250 } } },
  'ort-left': { ...BASE, fp: fp({ erp: 250, dec: 120, tau: 130 }), ap: { insertion: 'ap', origin: 'ap-left', ante: false, retro: 70, erp: 180, anteDelay: 25 } },
  // Concealed left lateral pathway with brisk retrograde AV nodal conduction (Handbook 5.2C): from
  // the RV apex the wave reaches the left lateral annulus late (ap.rvDelay, a teaching value), so
  // the node gets to the atria first and the paced VA is concentric. Slowing the node (an RV S2
  // meeting nodal decrement, or an adenosine bolus) unmasks the eccentric pathway sequence.
  'ort-left-nodal': { ...BASE, fp: fp({ erp: 250, dec: 120, tau: 130 }), ap: { insertion: 'ap', origin: 'ap-left', ante: false, retro: 90, rvDelay: 70, erp: 180, anteDelay: 25 } },
  // Concealed left lateral pathway, the full sequence of Handbook 5.2A-C (Tracings 5.2a, 5.2c): from the
  // RV apex the wave needs about 50 ms to cross the septum (rvDelay, the handbook's figure) before the
  // pathway (retro, a teaching value), so at long couplings the node reaches the atria first (concentric,
  // VA ~160 ms). A steeper retrograde nodal decrement (retroDec) lets the pathway win at RV S2 380
  // (eccentric, distal CS first). The pathway's retrograde ERP (310 ms) sits above the VERP, so S2 300
  // blocks in it and the node, with its shorter retrograde ERP (270 ms), conducts late (concentric, VA
  // ~230 ms); S2 260 meets nodal VA block. The plan proposed an ERP of 280-300 ms; 310 follows Tracing
  // 5.2c, where S2 300 falls inside the pathway's refractory period. Teaching values otherwise.
  'ort-left-shift': { ...BASE, fp: fp({ erp: 250, dec: 120, tau: 130, retroDec: 140, retroErp: 270 }), ap: { insertion: 'ap', origin: 'ap-left', ante: false, retro: 116, rvDelay: 50, erp: 310, anteDelay: 25 } },
  pjrt: { ...BASE, fp: fp({ erp: 250, dec: 120, tau: 130, retroErp: 700 }), ap: { insertion: 'aps', origin: 'ap-ps', ante: false, retro: 190, retroDec: 60, retroTau: 90, erp: 200, anteDelay: 25 } },
  // Manifest posteroseptal pathway whose antegrade ERP (ap.erp 300 ms) is longer than the AV node's
  // (fp.erp 250 ms), as in Handbook 5.4 (Tracing 5.4: S1 600 pre-excited, S2 290 blocked in the pathway):
  // an atrial S2 between the two refractory periods loses the delta, goes down the node with a normal
  // QRS and a long AH, finds the pathway excitable at its ventricular end and returns retrogradely
  // (CS ostium earliest): the delta is lost on the very beat that starts orthodromic AVRT. The
  // retrograde ERP (ap.retroErp) is shorter so the circuit can keep running; anteDelay places the
  // pre-excited QRS onset just before the His, as with a septal pathway close to the node. Teaching
  // values; the handbook gives only S1 600 / S2 290.
  'ort-manifest-ps': { ...BASE, fp: fp({ erp: 250, dec: 120, tau: 130 }), ap: { insertion: 'aps', origin: 'ap-ps', ante: true, retro: 90, erp: 300, retroErp: 230, anteDelay: 45, qrs: PS_QRS } },
  'wpw-left': { ...BASE, ap: { insertion: 'ap', origin: 'ap-left', ante: true, retro: 70, erp: 240, anteDelay: 25 }, af: { triggerCl: 250, triggerCount: 6, min: 130, max: 210 } },
  // Focal AT from the same left atrial focus by three mechanisms (Handbook 3.2A-B, pp. 57-58): at.mech tells
  // what pacing does (ep-live-model.js paceAt). Teaching values; the handbook gives only Tracing 3.2.
  // Triggered activity: a burst (triggerCount captures at most triggerCl apart) starts it, there is no
  // entrainment (the return follows the paced cycle, returnLag after the last capture), a second burst
  // speeds it up to accelCl with the same sequence (Tracing 3.2: 560 to 380 ms, a ratio of 0.68: 380 x 0.68
  // is about 260) and AV block. An extrastimulus does not end it; cardioversion does.
  'at-focal': { ...BASE, fp: fp({ retroErp: 220 }), at: { mech: 'triggered', cl: 380, origin: 'la-focus', triggerCl: 330, triggerCount: 4, accelCl: 260, returnLag: 40 } },
  // Micro-reentry: one atrial extrastimulus at most triggerCl after the drive starts it, one coupled at most
  // termCl to the last atrial activation ends it; overdrive entrains it, with a return at the pacing site of
  // TCL + ppiExtra (the distance to the circuit, near the distal CS).
  'at-microreentry': { ...BASE, fp: fp({ retroErp: 220 }), at: { mech: 'reentry', cl: 350, origin: 'la-focus', triggerCl: 300, triggerCount: 2, termCl: 280, ppiExtra: { hra: 60, 'cs-prox': 40, 'cs-dist': 10, cti: 80 } } },
  // Abnormal automaticity: no trigger, so pacing neither starts nor ends it; it fires only on
  // isoproterenol (cycle 440 x 0.85, about 375 ms), overdrive suppresses it (the first return `suppress`
  // ms late after a run of 8 captures, then a warm-up) and it fires again after a shock.
  'at-automatic': { ...BASE, fp: fp({ retroErp: 220 }), at: { mech: 'automatic', cl: 440, origin: 'la-focus', suppress: 300 } },
  'flutter-cti': { ...BASE, flutter: { tcl: FLUTTER_TCL, triggerCl: 260, triggerCount: 6, ppiExtra: { hra: 20, 'cs-prox': 10, 'cs-dist': 120, cti: 5 } } },
  // Clockwise (reverse typical) CTI flutter: the same circuit run the other way.
  'flutter-cw': { ...BASE, flutter: { tcl: FLUTTER_TCL, dir: 'cw', triggerCl: 260, triggerCount: 6, ppiExtra: { hra: 15, 'cs-prox': 10, 'cs-dist': 120, cti: 5 } } },
  // True atypical flutter (Handbook 3.5C-D, Tracing 3.5): a left atrial perimitral circuit, not isthmus
  // dependent (flutter.ctiDependent false: a CTI line does not end it; cardioversion does). Most atypical
  // flutters have a cycle under 200 ms (the 250 ms of Tracing 3.5 was slowed by amiodarone); TCL 220 stays
  // shorter than the typical 240 but above the stimulator's 200 ms floor, so the overdrive maneuver
  // (TCL - 20) can entrain it. Entrainment puts the CS bipoles on the mitral annulus in the circuit
  // (PPI-TCL at most 30 ms) and the right atrium outside it: the HRA and above all the CTI (PPI-TCL well
  // over 30 ms). The shorter atrial ERP lets a 200 ms train capture. Teaching values: the handbook gives
  // no PPI or ERP.
  'flutter-atypical': { ...BASE, aErp: 180, flutter: { tcl: 220, dir: 'perimitral', ctiDependent: false, triggerCl: 240, triggerCount: 6, ppiExtra: { hra: 70, 'cs-prox': 20, 'cs-dist': 10, cti: 100 } } },
  // Handbook 7.3D (pp. 161-162): a burst a little faster than the VT entrains it; repeated at shorter cycles it
  // ends it (here from TCL - 60 = 320 ms, two captures: timed extrastimuli end it too, a large excitable gap);
  // more aggressive pacing (two captures under 70% of the TCL, about 266 ms) accelerates it to 280 ms
  // instead. The handbook gives no thresholds: teaching values, chosen so that its Tracing 7.3d burst
  // (280 ms, 78% of a 360 ms VT) still terminates. The VT keeps its 380 ms cycle of the earlier phases.
  'vt-scar': { ...BASE, fp: fp({ retroErp: 1000 }), vt: { ...SCAR_VT } },
  // The same scar VT with 1:1 retrograde conduction over the AV node (Handbook 7.3A, p. 159; Figure 9c: VT with VA
  // conduction in the concentric box): every VT beat goes up the His and the fast pathway, so a concentric A (His A
  // first) follows each QRS and the sinus node is overdriven. In at least two thirds of VTs VA conduction is absent;
  // here it is not, so 1:1 VA does not exclude VT. HRA overdrive pacing a little faster than the VT (the console's
  // atrial overdrive, TCL - 20) captures the atria while the paced waves block in the node, concealed by the
  // retrograde VT waves: A-A follows the pacing cycle, V-V stays at the VT cycle and the VT runs on unchanged, so the
  // atria are dissociated and not part of the mechanism (VT, with rare exceptions). The fast pathway's retrograde ERP
  // (250 ms) is a teaching value; the handbook gives no VA or ERP for it.
  'vt-scar-va': { ...BASE, fp: fp({ retroErp: 250 }), vt: { ...SCAR_VT } },
  // Idiopathic RVOT VT (Handbook 7.4B): triggered activity from the right ventricular outflow tract, LBBB
  // morphology with inferior axis. Needs isoproterenol + burst pacing (6 captures) to induce; adenosine
  // terminates it (cAMP-dependent focus); beta-blockade suppresses it. No retrograde VA (retroErp 1000).
  'vt-rvot': { ...BASE, fp: fp({ retroErp: 1000 }), vt: { mech: 'triggered', cl: 340, triggerCl: 350, triggerCount: 6, qrs: Object.freeze({ lag: 20, sigma: 14, v1: -0.6, i: 0.5, ii: 0.8 }) } },
  // Fascicular VT (Handbook 7.4C): verapamil-sensitive reentry along the LV septum, RBBB morphology with
  // left axis deviation. Induced by 2 ventricular captures (like scar VT); verapamil terminates it.
  'vt-fascicular': { ...BASE, fp: fp({ retroErp: 1000 }), vt: { mech: 'fascicular', cl: 360, triggerCl: 300, triggerCount: 2, qrs: Object.freeze({ lag: 15, sigma: 16, v1: 0.6, i: -0.4, ii: -0.7 }) } },
  // No retrograde AV nodal conduction (VA block on ventricular pacing); isoproterenol brings it out at long cycles.
  'va-block': { ...BASE, fp: fp({ retroErp: 700 }) },
  // Dual retrograde AV nodal pathways (Handbook 4.3A, Tracing 4.3a): RV extrastimuli go up the fast
  // pathway (His A first) until its retrograde ERP (~340 ms), then up a retrograde-only slow pathway
  // (sp.ante false: it conceals antegrade waves but conducts none): a VA jump with the CS ostium
  // earliest, the delay in the HA (VH unchanged), and an 'atypical' echo V' down the recovered fast
  // pathway. The echo's His comes inside the slow pathway's retrograde ERP, so it stops at one beat.
  // Teaching values; the handbook gives no numbers.
  'avnrt-retro-dual': { ...BASE, fp: fp({ retroErp: 340 }), sp: { ante: false, ah: 260, dec: 90, tau: 50, erp: 300, retro: 200, retroErp: 300 } },
  // Retrograde VA jump from infra-His delay (Handbook 4.3B, Tracing 4.3b): an RV extrastimulus coupled
  // inside rbbRetroErp blocks retrogradely in the right bundle, crosses the septum and climbs the left
  // bundle, so the retrograde His comes rbbDetour ms later (VH jump) and the HA does not lengthen
  // (it shortens a little: the node had longer to recover). Teaching values (80-100 ms detour).
  'retro-infrahis': { ...BASE, rbbRetroErp: 340, rbbDetour: 90 },
  // Junctional ectopic tachycardia (Handbook 6.4E): an automatic focus in the AV node fires the His
  // every jet.cl ms from the start, narrow QRS with a normal HV; pacing neither resets nor stops it. The
  // retrograde fast pathway recovers for every third discharge only (retroErp above twice the cycle),
  // so the atria are reached intermittently and sinus beats come in between: V > A, A-A irregular,
  // H-H fixed. Catecholamines potentiate it (DRUGS.iso 'jet.cl': faster focus, the sinus node takes
  // the atria and the VA conduction becomes rarer). Teaching values: the handbook gives no rate.
  jet: { ...BASE, fp: fp({ retroErp: 850 }), jet: { cl: 400 } },
  // His-Purkinje gap (Handbook 2.6A, Tracing 2.6a): the AV node (fast pathway ERP 250 ms) and the His-Purkinje
  // system in series, the left bundle with the longest ERP (340 ms at a 500 ms cycle, right bundle 300). A steep
  // AV nodal curve near its ERP (dec 130.5, tau 28) makes the AH rise faster than S1S2 shortens, so an atrial S2
  // at drive 500 meets the left bundle refractory (LBBB, S2 280: H1H2 325), then a shorter S2 gets out of the
  // node later and finds it recovered (narrow QRS, S2 260: H1H2 351), and a shorter one still blocks in the node.
  // Teaching values chosen to give the handbook's pair; the handbook gives no ERP or AV nodal numbers.
  'gap-lbb': { ...BASE, fp: fp({ ah: 80, dec: 130.5, tau: 28, erp: 250 }), bundles: { rbbErp: 300, lbbErp: 340 } },
  // His-Purkinje disease (Handbook 2.8 and 2.7A, p. 51): a long HV (70 ms, normal 35-55 ms, ch. 9 p. 236) and both
  // bundle branches with a long ERP (450 ms at a 500 ms cycle, BUNDLES), so incremental atrial pacing meets block
  // below the His (an H without a V, HV block, 2:1) at about 440 ms, long before the AV node's own Wenckebach point:
  // rate-dependent infra-His block, which is abnormal. Sinus rhythm conducts 1:1. Teaching values; the handbook
  // names the reading (AH block in the node, HV block below it), not the numbers.
  'hps-disease': { ...BASE, hv: 70, bundles: { rbbErp: 450, lbbErp: 450 } },
  // Sinus node dysfunction: slower sinus rate and a long recovery after overdrive pacing.
  'sinus-node-disease': { ...BASE, sinusCl: 1000, snSuppression: 1600 },
  // Sinus tachycardia, physiological or inappropriate (Handbook 3.1A-B): the sinus node itself at 500 ms (120/min, over
  // 100/min) at rest. sinusRamp: a drug moves the cycle a fifth of the way each beat (gradual onset and offset, isoproterenol
  // about 350 ms); pacing neither starts nor ends it (no trigger) and overdrive only suppresses it (a late first return, the
  // same cycle after it). The rate, the ramp and the factors are teaching values; the handbook gives no numbers.
  'sinus-tachycardia': { ...BASE, sinusCl: 500, sinusRamp: 0.2 },
  // Sinus node reentry (Handbook 3.1C, Tracing 3.1: TCL 450 ms, terminated by burst atrial pacing): micro-reentry in the
  // sinus node region on the focal AT rules (ep-live-model.js paceAt). An atrial extrastimulus coupled 280-340 ms
  // (minCl-triggerCl) induces it abruptly; one coupled at most termCl to the last A, or a burst, ends it abruptly and
  // sinus rhythm resumes with the same P and A sequence. The window, termCl and ppiExtra are teaching values (the
  // handbook gives the two cycles only; its sinus cycle was 600 ms, the case keeps 800).
  'sinus-node-reentry': { ...BASE, at: { mech: 'reentry', cl: 450, origin: 'sn-reentry', triggerCl: 340, minCl: 280, triggerCount: 2, termCl: 340, ppiExtra: { hra: 10, 'cs-prox': 40, 'cs-dist': 70, cti: 60 } } },
  // AF as a complication of an SVT study (Handbook 1.2A iii, p. 4: up to 10% of SVT studies, usually self-terminating, a
  // sustained episode may need cardioversion) seen on the standard catheters (3.6, Tracing 3.6; ep-live-af.js). Normal
  // conduction, nothing else inducible; a short atrial ERP (a short refractory period favours AF, 3.6A) lets aggressive
  // atrial stimulation capture. af.risk: each captured atrial stimulus coupled under cl ms starts AF with probability p, a
  // `sustained` share of the episodes runs until cardioversion and the rest end by themselves after selfEnd ms (seeded,
  // ep-live-af.js afEpisode). Longer couplings, including every step of the minimum protocol, never start it. min/max: the
  // septal AF stream that reaches the AV node. All numbers are teaching values; the handbook gives only the 10%.
  'af-incidental': { ...BASE, aErp: 180, af: { min: 130, max: 210, risk: { cl: 200, p: 0.25, sustained: 0.3, selfEnd: [2000, 10000] } } },
  // Permanent AF with a poorly controlled ventricular rate for AV junction ablation (Handbook 8.2A, pp. 179-181): AF runs from
  // the start (af.permanent) and returns recurMs after a shock; normal AV nodal and His-Purkinje conduction gives a rapid,
  // irregular ventricular response. avjRf: RF at the compact node follows the staged response of ep-live-rf.js (AVJ_RF:
  // junctional tachycardia, Wenckebach, complete AV block only after 15 s of continuous RF, recovery after an earlier stop).
  // The junctional escape below the lesion is the model's usual one (about 40/min, 8.2A). Teaching values.
  'af-avj': { ...BASE, avjRf: true, af: { min: 130, max: 210, permanent: true, recurMs: 3000 } }
});

/**
 * Drugs of the live laboratory: factors on the case parameters (a value is the
 * case's own times the factors of every drug given). Isoproterenol speeds the
 * sinus node and shortens atrial, AV nodal (antegrade and retrograde), His,
 * ventricular and accessory pathway refractoriness and speeds automatic foci (AT,
 * JET); atropine removes vagal tone:
 * the sinus node and the AV node only. Designed teaching factors.
 */
export const DRUGS = Object.freeze({
  iso: Object.freeze({ sinusCl: 0.7, aErp: 0.9, vErp: 0.9, hpsErp: 0.92, 'fp.ah': 0.75, 'fp.erp': 0.8, 'fp.retroErp': 0.65, 'sp.ah': 0.85, 'sp.erp': 0.8, 'sp.retroErp': 0.8, 'ap.erp': 0.85, 'ap.retroErp': 0.85, 'at.cl': 0.85, 'jet.cl': 0.85 }),
  atropine: Object.freeze({ sinusCl: 0.75, 'fp.ah': 0.85, 'fp.erp': 0.85, 'fp.retroErp': 0.75, 'sp.erp': 0.9, 'sp.retroErp': 0.85 }),
  // Verapamil (Handbook 7.4C): slows AV nodal conduction (longer AH), prolongs the AV nodal ERP. Teaching factors.
  verapamil: Object.freeze({ sinusCl: 1.1, 'fp.ah': 1.15, 'fp.erp': 1.15, 'sp.erp': 1.1 }),
  // Beta-blocker: modest sinus slowing and mild prolongation of AV nodal conduction. Teaching factors.
  betaBlocker: Object.freeze({ sinusCl: 1.15, 'fp.ah': 1.05, 'fp.erp': 1.05 })
});

/**
 * Bolus drugs: a transient effect with a window, not a switch. Adenosine slows and then blocks
 * AV nodal conduction, antegrade and retrograde, and leaves the accessory pathway alone
 * (Handbook 5.1B, 5.2C); AV node-dependent tachycardias stop by nodal block (Handbook 6.2).
 * Teaching values (the handbook gives no times): the effect starts `onset` ms after the
 * injection, nodal refractoriness is `rampFactor` times longer for `ramp` ms, the node blocks
 * for `block` ms, then recovers through the same ramp. A peripheral bolus in a patient arrives
 * later than here; its sinus slowing is not modelled.
 */
export const BOLUS = Object.freeze({ adenosine: Object.freeze({ onset: 1000, ramp: 1500, block: 6000, rampFactor: 2 }) });

/** RF targets and the substrate element each one eliminates. */
export const ABLATION_TARGETS = Object.freeze(['slow-pathway', 'compact-node', 'left-lateral', 'posteroseptal', 'cti', 'la-focus', 'vt-isthmus']);
export const RF_LESION_MS = 4000;   // continuous RF time that completes a lesion
