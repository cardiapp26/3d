/**
 * Bedside monitor of the temporary pacing simulator: lead II, arterial pressure and pleth built
 * from the model events, and the numbers beside them. Pressure is a small windkessel: each beat
 * adds a pulse whose size depends on filling time, AV synchrony and the activation sequence, and
 * the pressure decays between beats; so a pause or lost capture lowers it without a script.
 * Teaching physics with designed values. Times in ms, pressures in mmHg.
 */
export const SAMPLE_MS = 4;
const FLOOR = 20;            // pressure left without flow
const RISE_MS = 110;
const EJECT_DELAY = Object.freeze({ conducted: 130, escape: 170, fusion: 150, paced: 170 });
const PLETH_DELAY = 180;
const NUMBER_BEATS = 8;
export const ASYSTOLE_MS = 4000;
const LOW_FLOW_PP = 14;      // pulse pressure below which the finger sensor loses the pulse

// [offset ms, width ms, amplitude] per beat, lead II. RV epicardial pacing: wide and negative.
const ECG = Object.freeze({
  P: [[45, 20, 0.15]], Pp: [[50, 23, 0.12]], f: [[30, 24, 0.05]],
  conducted: [[10, 5, -0.08], [28, 8, 1], [46, 7, -0.2], [290, 45, 0.26]],
  escape: [[34, 17, 0.6], [80, 20, -0.3], [320, 52, -0.2]],
  paced: [[34, 16, 0.18], [88, 26, -0.85], [335, 55, 0.32]],
  fusion: [[22, 9, 0.5], [62, 18, -0.45], [310, 50, 0.24]]
});
const ECG_TAIL = 560;

const bump = (dt, [at, width, amp]) => { const x = (dt - at) / width; return Math.abs(x) < 5 ? amp * Math.exp(-0.5 * x * x) : 0; };
const noiseAt = (dt) => (dt >= 0 && dt < 40 ? 0.12 * Math.sin(dt * 0.9) : 0);

/** Pulse size of a beat (mmHg) for this patient. */
export function pulseOf(beat, hemo) {
  const filling = (rr) => 1 - Math.exp(-Math.max(0, rr - 150) / 300);
  const fill = Math.min(1.35, filling(beat.rr) / filling(hemo.refRr));
  const sequence = beat.beat === 'paced' ? hemo.paced : beat.beat === 'fusion' ? (1 + hemo.paced) / 2 : 1;
  return hemo.pp * fill * sequence * (beat.synced ? 1 : 1 - hemo.kick);
}

/** Fresh monitor state for a patient. */
export function createMonitor(hemo) {
  return Object.freeze({ t: 0, pressure: hemo.startMap, pulses: [], recent: [], beats: [], vTimes: [], peak: hemo.startMap, trough: hemo.startMap });
}

/** Share of a pulse delivered at `dt` after ejection starts (0..1). */
const ejected = (dt) => (dt <= 0 ? 0 : dt >= RISE_MS ? 1 : (1 - Math.cos((Math.PI * dt) / RISE_MS)) / 2);
const notch = (dt) => bump(dt, [255, 14, -0.07]) + bump(dt, [300, 24, 0.08]);

/**
 * Advance the monitor to `until`, writing samples.
 * @param {object} m monitor state
 * @param {object[]} events new model events
 * @param {number} until
 * @param {object} hemo patient hemodynamics
 * @param {(t: number, sample: { ecg: number, art: number, pleth: number }) => void} [write]
 */
export function runMonitor(m, events, until, hemo, write = () => {}) {
  const recent = [...m.recent, ...events.filter((e) => e.kind === 'dep' || e.kind === 'noise')];
  const fresh = events.filter((e) => e.kind === 'dep' && e.ch === 'V');
  let pulses = [...m.pulses, ...fresh.map((e) => ({ at: e.t + EJECT_DELAY[e.beat], size: pulseOf(e, hemo) }))];
  let { pressure, peak, trough, t } = m;
  let beats = m.beats;
  while (t + SAMPLE_MS <= until) {
    const before = t; t += SAMPLE_MS;
    let gain = 0, shape = 0, pleth = 0;
    for (const p of pulses) {
      if (before <= p.at && t > p.at) { beats = [...beats, { sys: peak, dia: pressure, at: t }].slice(-NUMBER_BEATS - 1); peak = pressure; }
      gain += p.size * (ejected(t - p.at) - ejected(before - p.at));
      shape += p.size * notch(t - p.at);
      const d = t - p.at - PLETH_DELAY;
      if (d > 0) pleth += (p.size / hemo.pp) * ejected(d / 1.6) * Math.exp(-Math.max(0, d - 150) / 210) + (p.size / hemo.pp) * bump(d, [340, 40, 0.1]);
    }
    pressure = FLOOR + (pressure - FLOOR) * Math.exp(-SAMPLE_MS / hemo.tau) + gain;
    peak = Math.max(peak, pressure);
    let ecg = 0;
    for (const e of recent) {
      const dt = t - e.t;
      if (dt < 0 || dt > ECG_TAIL) continue;
      if (e.kind === 'noise') ecg += noiseAt(dt); else for (const s of ECG[e.beat]) ecg += bump(dt, s);
    }
    write(t, { ecg, art: pressure + shape, pleth });
  }
  pulses = pulses.filter((p) => t - p.at < 1600);
  return Object.freeze({
    t, pressure, peak, trough, pulses, beats,
    recent: recent.filter((e) => t - e.t < ECG_TAIL),
    vTimes: [...m.vTimes, ...fresh.map((e) => e.t)].slice(-NUMBER_BEATS - 1)
  });
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

/** Numbers beside the traces: { hr, sys, dia, map, spo2, asystole }; null while not measurable. */
export function numbers(m, hemo) {
  const last = m.vTimes.at(-1);
  const asystole = m.t - (last ?? 0) > ASYSTOLE_MS;
  const gaps = m.vTimes.slice(1).map((v, i) => v - m.vTimes[i]);
  // A running gap longer than the mean already slows the displayed rate.
  if (last !== undefined && gaps.length && m.t - last > Math.max(...gaps)) gaps.push(m.t - last);
  const hr = asystole ? 0 : gaps.length ? Math.round(60000 / mean(gaps)) : null;
  const beats = m.beats.slice(1);   // each entry closes the beat before it
  if (asystole || !beats.length) {
    const p = Math.round(m.pressure);
    return { hr, sys: asystole ? p : null, dia: asystole ? p : null, map: asystole ? p : null, spo2: asystole ? null : hemo.spo2, asystole };
  }
  const sys = Math.round(mean(beats.map((b) => b.sys))), dia = Math.round(mean(beats.map((b) => b.dia)));
  return { hr, sys, dia, map: Math.round(dia + (sys - dia) / 3), spo2: sys - dia < LOW_FLOW_PP ? null : hemo.spo2, asystole };
}
