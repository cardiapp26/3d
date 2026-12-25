// AF/flutter ablation endpoints: three teaching models. Sources (checked on PubMed):
//  - Far-field in the veins: Shah D. Europace 2009;11:1423-33 (the LAA posterior wall gives far-field
//    signals in all LSPV recordings, the low lateral LA in 80% of LIPV, the SVC in 23% of RSPV);
//    Shah D et al. Heart Rhythm 2006;3:898-902 (SVC far-field in the RSPV: 17 ± 12 ms from P onset vs
//    52 ± 9 ms for the earliest RSPV potential; < 30 ms identifies SVC origin; pacing the SVC hides it
//    in the stimulus artifact).
//  - Posterior wall: Davies EJ et al. J Atr Fibrillation 2015;8:1194 (isolation shown by dissociated
//    potentials or electrical silence with no capture at 10 mA from several sites; slow conduction
//    across the box set is not isolation).
//  - Anterior mitral line: Huemer M et al. J Cardiovasc Electrophysiol 2015;26:730-6 (conduction time
//    across the line 59 ± 21 ms before and 163 ± 43 ms after block; a jump of ≥ 50 ms in CS ostium
//    to LAA time and a change of LAA sequence at the moment of block).
// Times are teaching values shaped to these results.

/* ---------- PV entrance vs far-field ---------- */
export const VEINS = Object.freeze({
  lspv: Object.freeze({ neighbour: 'laa', far: 55, pv: 95 }),
  lipv: Object.freeze({ neighbour: 'lowLat', far: 60, pv: 100 }),
  rspv: Object.freeze({ neighbour: 'svc', far: 17, pv: 52 })
});
export const VEIN_IDS = Object.freeze(Object.keys(VEINS));
export const PV_STATES = Object.freeze(['isolated', 'gap']);
export const PV_PACING = Object.freeze(['sinus', 'neighbour']);
export const SVC_CUTOFF = 30;

/** Residual signals in the vein after ablation, in sinus rhythm or with neighbour pacing. */
export function pvSignals(vein, status, pacing) {
  const v = VEINS[vein];
  if (!v || !PV_STATES.includes(status) || !PV_PACING.includes(pacing)) throw new Error('unknown PV input');
  // Pacing the neighbouring structure captures it at once: its far-field follows the stimulus.
  const far = pacing === 'neighbour' ? 12 : v.far;
  const pv = status === 'gap' ? (pacing === 'neighbour' ? v.pv + 45 : v.pv) : null;
  return { vein, status, pacing, far, pv, neighbour: v.neighbour };
}

/** What the observer can conclude from the residual signal. */
export function pvReading(r) {
  if (r.pacing === 'sinus') {
    if (r.vein === 'rspv') return r.pv !== null ? 'twoComponents' : r.far < SVC_CUTOFF ? 'svcTiming' : 'unclear';
    return r.pv !== null ? 'twoComponents' : 'unclear';
  }
  return r.pv !== null ? 'gap' : 'farOnly';
}

export function pvTimeline(vein, status, pacing) {
  const r = pvSignals(vein, status, pacing);
  const ev = [];
  const beats = [0, 600];
  for (const b of beats) {
    if (pacing === 'neighbour') ev.push({ ch: 'nb', t: b - 5, kind: 'S' }, { ch: 'nb', t: b + 4, kind: 'A', tone: 'paced' });
    else ev.push({ ch: 'nb', t: b + Math.max(5, r.far - 5), kind: 'A' });
    ev.push({ ch: 'surf', t: b, kind: 'qrs', width: 100, amp: 0.4 },
      { ch: 'pv', t: b + r.far, kind: 'far', amp: 1.1, tone: 'muted' });
    if (r.pv !== null) ev.push({ ch: 'pv', t: b + r.pv, kind: 'A', amp: 1.2, tone: 'alert' });
  }
  return { events: ev, span: [-60, 900], result: r };
}

/* ---------- Posterior wall isolation ---------- */
export const PW_LESIONS = Object.freeze(['isolated', 'roofGap', 'silent', 'slow']);
export const PW_TESTS = Object.freeze(['entrance', 'exit']);
/** Result of one test on a posterior wall lesion set. */
export function posteriorWall(lesion, test) {
  if (!PW_LESIONS.includes(lesion) || !PW_TESTS.includes(test)) throw new Error('unknown PW input');
  if (test === 'entrance') {
    const signal = { isolated: 'dissociated', roofGap: 'conducted', silent: 'none', slow: 'delayed' }[lesion];
    const delay = { isolated: null, roofGap: 70, silent: null, slow: 200 }[lesion];
    return { lesion, test, signal, delay };
  }
  const capture = { isolated: 'localOnly', roofGap: 'laCapture', silent: 'noCapture', slow: 'laCaptureLate' }[lesion];
  return { lesion, test, capture };
}
export function pwReading(r) {
  if (r.test === 'entrance') return { dissociated: 'entranceDissociated', conducted: 'entranceGap', none: 'entranceSilent', delayed: 'entranceSlow' }[r.signal];
  return { localOnly: 'exitBlock', laCapture: 'exitGap', noCapture: 'exitNoCapture', laCaptureLate: 'exitSlow' }[r.capture];
}

/* ---------- Anterior mitral line ---------- */
export const ML_STATES = Object.freeze(['open', 'slowGap', 'block']);
export const ML_TIME = Object.freeze({ open: 59, slowGap: 95, block: 163 });
export const ML_JUMP = 50;
/** CS ostium to LAA conduction and differential pacing across the line. */
export function mitralLine(status) {
  if (!ML_STATES.includes(status)) throw new Error(`unknown line ${status}`);
  const time = ML_TIME[status];
  const jump = time - ML_TIME.open;
  const sequence = status === 'block' ? 'reversed' : 'normal';
  // Differential pacing on the LAA side: near the line vs 20 mm farther; time to the CS ostium.
  const near = status === 'open' ? 60 : status === 'slowGap' ? 96 : 165;
  const far = status === 'block' ? near - 25 : near + 20;
  return { status, time, jump, sequence, near, far, blockByJump: jump >= ML_JUMP, blockByDiff: far < near };
}
export function mlReading(r) {
  if (r.blockByJump && r.blockByDiff && r.sequence === 'reversed') return 'block';
  if (r.status === 'slowGap') return 'slowGap';
  return 'open';
}
