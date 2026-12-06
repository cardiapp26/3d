import assert from 'node:assert/strict';
import { CELLS, DEFAULT_PARAMS, combineEffects, resolveCell, buildTrace, measure, blockerAvailability, apdAtRate, restAvailability, surfaceEcg } from '../src/ap-lab-model.js';
import { AP_DRUGS, AP_SUBSTRATES, AP_SCENARIOS, AP_CLASSES, AP_CURRENTS, AP_TEXT, AP_CELLS } from '../src/ap-lab-data.js';

const fxOf = (...ids) => combineEffects(ids.map(id => AP_DRUGS.find(d => d.id === id)?.fx ?? AP_SUBSTRATES.find(s => s.id === id)?.fx));
const at = (cell, fx, rate = 60) => resolveCell(cell, { ...DEFAULT_PARAMS, rate }, fx);
const none = combineEffects([]);
const bilingual = (value, where) => {
  assert.ok(value?.tr?.trim() && value?.en?.trim(), `TR/EN: ${where}`);
  assert.ok(!value.tr.includes('—') && !value.en.includes('—'), `no em dash: ${where}`);
};

// Data integrity.
assert.equal(new Set(AP_DRUGS.map(d => d.id)).size, AP_DRUGS.length, 'drug ids unique');
for (const d of AP_DRUGS) { bilingual(d.name, d.id); bilingual(d.note, d.id); assert.ok(AP_CLASSES.some(c => c.id === d.cls), d.id); }
for (const c of AP_CLASSES) assert.ok(AP_DRUGS.some(d => d.cls === c.id), `class has a drug: ${c.id}`);
for (const s of AP_SUBSTRATES) bilingual(s.name, s.id);
for (const s of AP_SCENARIOS) { bilingual(s.name, s.id); assert.ok(CELLS[s.cell]); s.drugs.forEach(id => assert.ok(AP_DRUGS.some(d => d.id === id), id)); }
for (const c of AP_CURRENTS) bilingual(c, c.id);
for (const [key, value] of Object.entries(AP_TEXT)) bilingual(value, key);
for (const id of Object.keys(CELLS)) bilingual(AP_CELLS[id], id);

// Baseline physiology.
const vent = at('ventricular', none);
assert.equal(vent.rest, -85);
assert.ok(Math.abs(vent.na - 1) < 1e-9, 'full Na availability at -85 mV');
const ecg = surfaceEcg(vent);
assert.ok(ecg.qrs > 85 && ecg.qrs < 95, 'baseline QRS near 90 ms');
assert.ok(ecg.qtc > 380 && ecg.qtc < 440, `baseline QTc plausible: ${ecg.qtc}`);
assert.ok(at('atrial', none).apd < vent.apd && at('purkinje', none).apd > vent.apd, 'APD order atrium < ventricle < Purkinje');
assert.ok(apdAtRate(300, 120) < apdAtRate(300, 60), 'APD shortens at faster rates');
assert.ok(restAvailability(-65) < 0.4, 'depolarized rest inactivates Na channels');

// Use dependence: IB small at slow rate, grows with rate; IC larger at every rate.
const lido = fxOf('lidocaine'), flec = fxOf('flecainide');
assert.ok(at('ventricular', lido, 60).na > 0.9, 'lidocaine spares normal-rate tissue');
assert.ok(at('ventricular', lido, 180).na < at('ventricular', lido, 60).na - 0.1, 'lidocaine block grows with rate');
assert.ok(at('ventricular', flec, 60).na < 0.75, 'flecainide blocks at normal rate');
assert.ok(at('ventricular', flec, 150).na < at('ventricular', flec, 60).na, 'flecainide block accumulates with rate');
assert.ok(at('ventricular', fxOf('ischemia', 'lidocaine'), 120).na < at('ventricular', fxOf('ischemia'), 120).na * 0.9, 'lidocaine stronger in ischemic tissue');
assert.ok(blockerAvailability({ tonic: 0, k: 0.3, tau: 0.15 }, 60, 300) > 0.99);

// Class III: QT up; reverse use dependence for dofetilide, not amiodarone.
const dof = fxOf('dofetilide');
const ratio = (fx, rate) => at('ventricular', fx, rate).apd / at('ventricular', none, rate).apd;
assert.ok(ratio(dof, 50) > ratio(dof, 150) + 0.05, 'dofetilide prolongs APD most at slow rates');
assert.ok(Math.abs(ratio(fxOf('amiodarone'), 50) - ratio(fxOf('amiodarone'), 150)) < 0.01, 'amiodarone rate-independent APD effect');
assert.ok(surfaceEcg(at('ventricular', fxOf('lqt', 'sotalol'), 50)).qtLong, 'sotalol on long QT flags QTc');
assert.ok(surfaceEcg(at('ventricular', flec, 150)).qrsWide, 'flecainide at fast rate flags QRS widening');

// Nodal drugs slow the SA node; adenosine hyperpolarizes.
const rateOf = fx => { const s = at('nodal', fx); return measure(s, buildTrace(s, fx), at('ventricular', fx)).rate; };
const baseRate = rateOf(none);
assert.ok(baseRate > 60 && baseRate < 85, `baseline nodal rate: ${baseRate}`);
for (const id of ['metoprolol', 'verapamil', 'adenosine']) assert.ok(rateOf(fxOf(id)) < baseRate - 5, `${id} slows SA rate`);
assert.ok(at('nodal', fxOf('adenosine')).mdp < -65, 'adenosine hyperpolarizes');

// Triggers: sotalol on long QT gives triggered EAD; magnesium suppresses it.
const eadOf = fx => { const s = at('ventricular', fx, 48); return buildTrace(s, fx, { ead: true }).triggers.ead; };
assert.equal(eadOf(fxOf('lqt', 'sotalol')).triggered, true);
assert.equal(eadOf(fxOf('lqt', 'sotalol', 'magnesium')).triggered, false);
assert.equal(eadOf(none).triggered, false);
const dadOf = fx => { const s = at('ventricular', fx, 80); return buildTrace(s, fx, { dad: true }).triggers.dad; };
assert.equal(dadOf(fxOf('digoxin')).triggered, true);
assert.equal(dadOf(none).triggered, false);

// Trace sanity.
const trace = buildTrace(vent, none);
const peak = Math.max(...trace.samples.map(p => p.v));
assert.ok(peak > 20 && peak < 40, 'upstroke overshoot');
assert.ok(trace.erp.every(e => e.to > e.from), 'ERP windows positive');
assert.ok(trace.samples.every(p => Number.isFinite(p.v)), 'finite samples');
const brugada = buildTrace(at('ventricular', fxOf('brugada')), fxOf('brugada'));
const notchMin = s => Math.min(...s.samples.filter(p => p.t > 160 && p.t < 190).map(p => p.v));
assert.ok(notchMin(brugada) < notchMin(trace) - 10, 'Brugada deepens the phase 1 notch');

console.log('ap-lab: ok');
