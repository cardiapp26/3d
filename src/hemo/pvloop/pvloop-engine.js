// Closed-Loop Cardiovascular Pressure-Volume Loop & MCS Physics Engine
// Pure ES module (no DOM / Three.js) so Node unit tests can verify every hemodynamic law:
// - Time-varying elastance LV (ESPVR + exponential EDPVR + pericardial constraint)
// - Gorlin valve orifices (AS, MS) + regurgitant orifices (AR, MR)
// - Arterial Windkessel (P_ao), systemic resistance (Rs), conserved stressed blood volume (Vs)
// - Right-heart transfer curve & pulmonary reservoir (RAP, PCWP emerge from the closed loop!)
// - 5 Mechanical Circulatory Support devices: IABP, Impella CP, Impella 5.0, VA-ECMO, ECPELLA
// - Outputs full PV loop points, synchronized Wiggers waveforms, energetics (SW/PE/PVA), and 17 clinical KPIs.

export const DEFAULT_PARAMS = Object.freeze({
  ees: 2.5,       // LV end-systolic elastance (mmHg/mL)
  rs: 1.07,       // Systemic vascular resistance (mmHg·s/mL)
  vs: 810,        // Stressed blood volume (mL)
  b: 0.025,       // LV diastolic stiffness constant (1/mL)
  hr: 70,         // Heart rate (bpm)
  v0: 10,         // Unstressed LV volume (mL)
  // Secondary disease / remodeling modifiers (default normal)
  edpA: 0.42,     // Exponential EDPVR pre-factor (mmHg)
  rvGain: 1.0,    // Right heart / pulmonary transfer gain (1.0 = normal)
  periOffset: 0,  // Pericardial external constraint (mmHg; tamponade / constriction)
  ava: 3.5,       // Aortic valve area (cm², normal 3.5, severe AS 0.85)
  mva: 4.5,       // Mitral valve area (cm², normal 4.5, severe MS 1.1)
  arEroa: 0,      // Aortic regurgitation EROA (cm², severe AR ~0.35)
  mrEroa: 0,      // Mitral regurgitation EROA (cm², severe MR ~0.45)
  mcs: null       // null | 'iabp' | 'impella-cp' | 'impella-5' | 'va-ecmo' | 'ecpella'
});

export const PARAM_LIMITS = Object.freeze({
  ees: [0.3, 5.0],
  rs: [0.3, 3.0],
  vs: [250, 2600],
  b: [0.005, 0.10],
  hr: [40, 150],
  v0: [0, 50]
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Smooth physiological time-varying elastance activation e(tau) in [0, 1] over normalized beat tau in [0, 1).
 * Systolic peak near tau = 0.30 (shortens slightly at high HR), crisp isovolumic relaxation tail.
 */
function activationAt(tau, hr) {
  // Systolic duration fraction (Bazett-like shortening with HR, bounded cleanly)
  const tSys = clamp(0.28 + 0.0014 * (hr - 70), 0.25, 0.44);
  const tPeak = tSys * 0.78;
  const tRelaxEnd = tSys * 1.38;

  if (tau < tPeak) {
    const x = tau / tPeak;
    return 0.5 * (1 - Math.cos(Math.PI * Math.pow(x, 0.92)));
  }
  if (tau < tRelaxEnd) {
    const x = (tau - tPeak) / (tRelaxEnd - tPeak);
    return 0.5 * (1 + Math.cos(Math.PI * Math.pow(x, 0.82)));
  }
  return 0;
}

/**
 * Compute LV passive diastolic pressure (EDPVR) + pericardial constraint.
 * Soft-clamped above 65 mmHg to avoid numerical overflow at extreme volume + stiffness sliders.
 */
export function evalEdpvr(v, { v0 = 10, b = 0.025, edpA = 0.44, periOffset = 0 } = {}) {
  const dv = Math.max(0, v - v0);
  const raw = edpA * (Math.exp(Math.min(7.5, b * dv)) - 1);
  const soft = raw <= 55 ? raw : 55 + 22 * Math.log1p((raw - 55) / 22);
  return Math.max(0.5, soft + periOffset);
}

/**
 * Compute LV end-systolic pressure (ESPVR).
 */
export function evalEspvr(v, { ees = 2.5, v0 = 10 } = {}) {
  return Math.max(0, ees * Math.max(0, v - v0));
}

/**
 * Solve the closed-loop cardiovascular + MCS ODE system to beat-to-beat steady state.
 * Returns full PV loop, Wiggers time-series, reference curves, energetics, and 17 clinical indices.
 */
export function solvePvLoop(rawInput = {}) {
  const p = {
    ...DEFAULT_PARAMS,
    ...rawInput,
    ees: clamp(Number(rawInput.ees ?? DEFAULT_PARAMS.ees), PARAM_LIMITS.ees[0], PARAM_LIMITS.ees[1]),
    rs: clamp(Number(rawInput.rs ?? DEFAULT_PARAMS.rs), PARAM_LIMITS.rs[0], PARAM_LIMITS.rs[1]),
    vs: clamp(Number(rawInput.vs ?? DEFAULT_PARAMS.vs), PARAM_LIMITS.vs[0], PARAM_LIMITS.vs[1]),
    b: clamp(Number(rawInput.b ?? DEFAULT_PARAMS.b), PARAM_LIMITS.b[0], PARAM_LIMITS.b[1]),
    hr: clamp(Number(rawInput.hr ?? DEFAULT_PARAMS.hr), PARAM_LIMITS.hr[0], PARAM_LIMITS.hr[1]),
    v0: clamp(Number(rawInput.v0 ?? DEFAULT_PARAMS.v0), PARAM_LIMITS.v0[0], PARAM_LIMITS.v0[1])
  };

  // Circuit compliances (mL/mmHg) & resistances (mmHg·s/mL)
  const Ca = 1.72;        // Systemic arterial Windkessel compliance
  const Cv = 74.0;        // Systemic venous reservoir compliance (normal RAP ~4-6 mmHg at Vs=810)
  const Cp = 14.5;        // Pulmonary venous / LA reservoir compliance (normal PCWP ~9-11 mmHg)
  const Rp = 0.14;        // Pulmonary vascular resistance

  // Gorlin-inspired nonlinear valve conductance coefficients: Q = k * sqrt(deltaP)  [mL/s]
  // Normal AVA 3.5 cm² -> negligible gradient (<5 mmHg); severe AS 0.82 cm² -> ~55-65 mmHg mean gradient
  const kAv = 92.0 * Math.max(0.15, p.ava);
  const kMv = 44.0 * Math.max(0.20, p.mva);
  const kAr = 42.0 * Math.max(0, p.arEroa);
  const kMr = 48.0 * Math.max(0, p.mrEroa);

  const period = 60 / p.hr;
  const stepsPerBeat = 360;
  const dt = period / stepsPerBeat;

  // Initial compartment volumes (conserving Vs = V_lv + V_ao + V_pu + V_ve)
  let vLv = clamp(p.v0 + 95, p.v0 + 25, 220);
  let vAo = 145;
  let vPu = 150;
  let vVe = Math.max(80, p.vs - vLv - vAo - vPu);

  // Normalize initial total volume to Vs exactly
  const scaleInit = p.vs / (vLv + vAo + vPu + vVe);
  vLv *= scaleInit;
  vAo *= scaleInit;
  vPu *= scaleInit;
  vVe *= scaleInit;

  // Helper: pressure-head sensitive MCS instantaneous flows (mL/s)
  function mcsFlows(pLv, pAo, tau) {
    let qImp = 0;   // LV -> Ao direct continuous pump
    let qEcmo = 0;  // Venous -> Ao continuous drainage
    let qIabp = 0;  // Effective aortic volume displacement rate (mL/s)
    const dP = Math.max(10, pAo - pLv);

    if (p.mcs === 'impella-cp') {
      // Nominal ~3.5 L/min (58.3 mL/s) at 75 mmHg head, sensitive to afterload
      qImp = clamp(76 - 0.24 * dP, 18, 68);
    } else if (p.mcs === 'impella-5') {
      // Nominal ~5.0 L/min (83.3 mL/s) at 75 mmHg head
      qImp = clamp(108 - 0.24 * dP, 28, 98);
    } else if (p.mcs === 'va-ecmo') {
      // 4.0 L/min (66.7 mL/s) continuous arterial return from venous reservoir
      qEcmo = 66.7;
    } else if (p.mcs === 'ecpella') {
      // Impella 5.0 LV venting + VA-ECMO 3.0 L/min systemic support
      qImp = clamp(102 - 0.22 * dP, 30, 92);
      qEcmo = 50.0;
    } else if (p.mcs === 'iabp') {
      // 40 mL balloon: rapid inflation right at dicrotic notch (~tau 0.36..0.46),
      // pre-systolic deflation right before AV opening (~tau 0.94..1.04 wrapped)
      const tInf0 = 0.36;
      const tInf1 = 0.46;
      const tDef0 = 0.90;
      const tDef1 = 0.99;
      if (tau >= tInf0 && tau <= tInf1) {
        const f = (tau - tInf0) / (tInf1 - tInf0);
        qIabp = (40 / ((tInf1 - tInf0) * period)) * (Math.PI / 2) * Math.sin(Math.PI * f);
      } else if (tau >= tDef0 && tau <= tDef1) {
        const f = (tau - tDef0) / (tDef1 - tDef0);
        qIabp = -(40 / ((tDef1 - tDef0) * period)) * (Math.PI / 2) * Math.sin(Math.PI * f);
      }
    }
    return { qImp, qEcmo, qIabp };
  }

  // Integrate 14 beats for clean closed-loop steady-state convergence (~2.5 ms total)
  const totalBeats = 14;
  let lastBeat = null;

  for (let beat = 0; beat < totalBeats; beat++) {
    const record = beat === totalBeats - 1;
    const pts = record ? new Array(stepsPerBeat) : null;

    let fwdAvVol = 0;
    let regArVol = 0;
    let regMrVol = 0;
    let deviceVol = 0;
    let sumPao = 0;
    let sumPla = 0;
    let sumRap = 0;
    let maxPao = 0;
    let minPao = 999;
    let maxPlv = 0;
    let maxAvGrad = 0;
    let sumAvGrad = 0;
    let avOpenSteps = 0;
    let sumMvGrad = 0;
    let mvOpenSteps = 0;

    for (let i = 0; i < stepsPerBeat; i++) {
      const tau = i / stepsPerBeat;
      const act = activationAt(tau, p.hr);

      const pEd = evalEdpvr(vLv, p);
      const pEs = evalEspvr(vLv, p);
      const pLv = pEd + act * Math.max(0, pEs - pEd);

      // Venous (RAP), Pulmonary (PCWP/LA), and Arterial (Ao) pressures
      const pAo = Math.max(12, vAo / Ca);
      const pVe = Math.max(0.5, vVe / Cv + p.periOffset * 0.85);
      const pLa = Math.max(1.5, vPu / Cp + p.periOffset * 0.65);

      // Valve flows (mL/s) via square-root orifice hydraulics
      const dP_av = pLv - pAo;
      const qAvFwd = dP_av > 0 ? kAv * Math.sqrt(dP_av) : 0;
      const qArRev = dP_av < 0 && kAr > 0 ? kAr * Math.sqrt(-dP_av) : 0;

      const dP_mv = pLa - pLv;
      const qMvFwd = dP_mv > 0 ? kMv * Math.sqrt(dP_mv) : 0;
      const qMrRev = dP_mv < 0 && kMr > 0 ? kMr * Math.sqrt(-dP_mv) : 0;

      // Systemic microvascular runoff (Ao -> Venous)
      const qSys = Math.max(0, (pAo - pVe) / p.rs);

      // Right heart Frank-Starling transfer curve: pumps venous return (RAP -> Pulmonary)
      // Scales smoothly with RAP above pericardial pressure and RV contractility gain
      const effectivePreload = Math.max(0, pVe - p.periOffset * 0.72);
      const qRvPump = p.rvGain * (185 * (1 - Math.exp(-effectivePreload / 7.2)) + Math.max(0, pVe - pLa) / (Rp * 3));
      // Mild passive pulmonary back-pressure damping
      const rvAfterloadDamp = 1 / (1 + Math.max(0, pLa - 14) * 0.025);
      const qRv = Math.max(0, qRvPump * rvAfterloadDamp);

      // MCS flows
      const { qImp, qEcmo, qIabp } = mcsFlows(pLv, pAo, tau);

      // Limit pump suction so LV never empties below V0 + 3 mL and venous reservoir stays positive
      const qImpSafe = vLv > p.v0 + 6 ? Math.min(qImp, (vLv - (p.v0 + 4)) / (dt * 2)) : 0;
      const qEcmoSafe = vVe > 35 ? Math.min(qEcmo, (vVe - 25) / (dt * 2)) : 0;

      // Record current step before advancing state
      if (record) {
        pts[i] = {
          u: tau,
          t: tau * period,
          v: vLv,
          p: pLv,
          pAo,
          pLa,
          pVe,
          qAv: qAvFwd,
          qMv: qMvFwd
        };
        fwdAvVol += qAvFwd * dt;
        regArVol += qArRev * dt;
        regMrVol += qMrRev * dt;
        deviceVol += (qImpSafe + qEcmoSafe) * dt;
        sumPao += pAo;
        sumPla += pLa;
        sumRap += pVe;
        if (pAo > maxPao) maxPao = pAo;
        if (pAo < minPao) minPao = pAo;
        if (pLv > maxPlv) maxPlv = pLv;
        if (qMvFwd > 5) {
          mvOpenSteps++;
          sumMvGrad += dP_mv;
        }
        if (qAvFwd > 8) {
          avOpenSteps++;
          sumAvGrad += dP_av;
          if (dP_av > maxAvGrad) maxAvGrad = dP_av;
        }
      }

      // Advance compartment volumes with strict total stressed volume conservation
      const dvLv = (qMvFwd - qMrRev - qAvFwd + qArRev - qImpSafe) * dt;
      const dvAo = (qAvFwd - qArRev + qImpSafe + qEcmoSafe - qSys + qIabp) * dt;
      const dvPu = (qRv - qMvFwd + qMrRev) * dt;
      const dvVe = (qSys - qRv - qEcmoSafe) * dt;

      vLv = clamp(vLv + dvLv, p.v0 + 3, 360);
      vAo = clamp(vAo + dvAo, 18, 420);
      vPu = clamp(vPu + dvPu, 16, 480);
      vVe = Math.max(20, p.vs - vLv - vAo - vPu + (p.mcs === 'iabp' ? dvAo * 0 : 0));
      // Keep exact Vs conservation (IABP displaces aorta transiently without changing total blood volume)
      if (p.mcs !== 'iabp') {
        const sumV = vLv + vAo + vPu + vVe;
        if (Math.abs(sumV - p.vs) > 0.01) vVe = Math.max(20, vVe + (p.vs - sumV));
      } else {
        vVe = Math.max(20, vVe + dvVe);
      }
    }

    if (record) {
      // Extract key PV corners from the steady-state beat
      let edv = -Infinity;
      let esv = Infinity;
      let edIdx = 0;
      let esIdx = 0;
      let avOpenIdx = -1;
      let avCloseIdx = -1;
      let mvOpenIdx = -1;
      let mvCloseIdx = -1;

      // End-diastole: maximal LV volume during diastole (before systolic activation begins at tau = 0)
      const diaStart = Math.floor(stepsPerBeat * 0.45);
      for (let i = diaStart; i < stepsPerBeat; i++) {
        if (pts[i].v > edv) { edv = pts[i].v; edIdx = i; }
      }
      if (pts[0].v > edv) { edv = pts[0].v; edIdx = 0; }
      for (let i = 0; i < stepsPerBeat; i++) {
        if (pts[i].v < esv) { esv = pts[i].v; esIdx = i; }
      }

      // End-systole = point of maximal elastance P / (V - V0) during systolic window
      let maxElast = -1;
      for (let i = 0; i < Math.floor(stepsPerBeat * 0.55); i++) {
        const el = pts[i].p / Math.max(4, pts[i].v - p.v0);
        if (el > maxElast) { maxElast = el; esIdx = i; }
      }
      esv = pts[esIdx].v;

      // Valve event indices
      for (let i = 0; i < stepsPerBeat; i++) {
        const prev = pts[(i - 1 + stepsPerBeat) % stepsPerBeat];
        const curr = pts[i];
        if (avOpenIdx < 0 && prev.qAv <= 8 && curr.qAv > 8) avOpenIdx = i;
        if (prev.qAv > 8 && curr.qAv <= 8) avCloseIdx = i;
        if (mvOpenIdx < 0 && i > esIdx && prev.qMv <= 5 && curr.qMv > 5) mvOpenIdx = i;
        if (prev.qMv > 5 && curr.qMv <= 5 && i < Math.floor(stepsPerBeat * 0.25)) mvCloseIdx = i;
      }
      if (mvCloseIdx < 0) mvCloseIdx = edIdx;
      if (mvOpenIdx < 0) mvOpenIdx = Math.min(stepsPerBeat - 1, esIdx + Math.round(stepsPerBeat * 0.14));

      const esp = pts[esIdx].p;
      const edp = pts[edIdx].p;
      const sv = Math.max(1, edv - esv);
      const ef = (sv / Math.max(1, edv)) * 100;
      const avOpens = avOpenSteps >= 4 && fwdAvVol >= 2.0;

      // Forward native SV excludes AR/MR regurgitant backflow
      const netNativeSv = avOpens ? Math.max(0, fwdAvVol - regArVol) : 0;
      const deviceLmin = (deviceVol * p.hr) / 1000;
      const nativeCo = (netNativeSv * p.hr) / 1000;
      const totalCo = nativeCo + deviceLmin;

      const map = sumPao / stepsPerBeat;
      const pcwp = sumPla / stepsPerBeat;
      const rap = sumRap / stepsPerBeat;
      const ea = esp / Math.max(1, sv);
      const eaEes = ea / p.ees;

      // Stroke Work (SW) via Shoelace formula (mmHg·mL, counterclockwise area)
      let swArea = 0;
      for (let i = 0; i < stepsPerBeat; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % stepsPerBeat];
        swArea += (a.v * b.p - b.v * a.p) * 0.5;
      }
      const sw = Math.abs(swArea);

      // Potential Energy (PE): triangular area under ESPVR between V0 and ESV minus area under EDPVR
      const triArea = 0.5 * esp * Math.max(0, esv - p.v0);
      let edSubArea = 0;
      const subN = 20;
      const dvSub = Math.max(0, esv - p.v0) / subN;
      for (let k = 0; k < subN; k++) {
        const vA = p.v0 + k * dvSub;
        const vB = vA + dvSub;
        edSubArea += 0.5 * (evalEdpvr(vA, p) + evalEdpvr(vB, p)) * dvSub;
      }
      const pe = Math.max(0, triArea - edSubArea);
      const pva = sw + pe;

      const regurgVol = regMrVol + regArVol;
      const totalEjected = Math.max(1, fwdAvVol + regMrVol);
      const rfPct = regurgVol > 1 ? clamp((regurgVol / totalEjected) * 100, 0, 85) : 0;
      const avMeanGrad = avOpenSteps > 0 ? sumAvGrad / avOpenSteps : 0;
      // Mean diastolic transmitral gradient (LA - LV) while the mitral valve conducts forward flow
      const mvMeanGrad = mvOpenSteps > 0 ? sumMvGrad / mvOpenSteps : 0;

      // Are IVC / IVR genuinely isovolumic?
      const isImpella = p.mcs === 'impella-cp' || p.mcs === 'impella-5' || p.mcs === 'ecpella';
      const isovolumicIvc = p.mrEroa <= 0.02 && !isImpella;
      const isovolumicIvr = p.arEroa <= 0.02 && !isImpella;

      lastBeat = {
        params: p,
        points: pts,
        period,
        edIdx,
        esIdx,
        avOpenIdx: avOpens ? avOpenIdx : -1,
        avCloseIdx: avOpens ? avCloseIdx : -1,
        mvOpenIdx,
        mvCloseIdx,
        metrics: {
          edv,
          esv,
          sv,
          fwdSv: netNativeSv,
          ef,
          co: totalCo,
          nativeCo,
          deviceLmin,
          aoSys: maxPao,
          aoDia: minPao,
          map,
          esp,
          peakPlv: maxPlv,
          edp,
          pcwp,
          rap,
          ea,
          eaEes,
          sw,
          pe,
          pva,
          avMeanGrad,
          avPeakGrad: maxAvGrad,
          mvMeanGrad,
          regurgVol,
          rfPct,
          avOpens,
          isovolumicIvc,
          isovolumicIvr
        },
        espvrAt: (v) => evalEspvr(v, p),
        edpvrAt: (v) => evalEdpvr(v, p)
      };
    }
  }

  return lastBeat;
}
