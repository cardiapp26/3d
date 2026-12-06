import assert from 'node:assert/strict';
import { RECEPTORS, BASELINE, SHOCK_STATES, activation, doseFraction, receptorProfile, hemodynamics, runCase, arterialWave } from '../src/pressor-lab-model.js';
import { PRESSOR_DRUGS, PRESSOR_RECEPTORS, PRESSOR_SHOCKS, PRESSOR_SOURCES, PRESSOR_TEXT } from '../src/pressor-lab-data.js';

const drug = id => PRESSOR_DRUGS.find(item => item.id === id);
const run = (ids, options = {}) => runCase(ids.map(id => typeof id === 'string'
  ? { drug: drug(id), dose: drug(id).dose.start }
  : { drug: drug(id[0]), dose: id[1] }), options);
const bilingual = (value, where) => {
  assert.ok(value?.tr?.trim() && value?.en?.trim(), `TR/EN: ${where}`);
  assert.ok(!value.tr.includes('—') && !value.en.includes('—'), `no em dash: ${where}`);
};

// Data integrity: ids, sources, bilingual text, dose ranges and receptor rows.
assert.equal(new Set(PRESSOR_DRUGS.map(d => d.id)).size, PRESSOR_DRUGS.length, 'drug ids unique');
const sourceIds = new Set(PRESSOR_SOURCES.map(s => s.id));
for (const d of PRESSOR_DRUGS) {
  bilingual(d.name, d.id); bilingual(d.note, d.id); bilingual(d.label, d.id);
  assert.ok(sourceIds.has(d.source), `source exists: ${d.id}`);
  assert.ok(d.dose.min < d.dose.max && d.dose.step > 0, `dose range: ${d.id}`);
  assert.ok(d.dose.start >= d.dose.min && d.dose.start <= d.dose.max, `start inside range: ${d.id}`);
  assert.ok(d.dose.unit && d.dose.unitEn, `dose units: ${d.id}`);
  for (const key of Object.keys(d.receptors)) assert.ok(RECEPTORS.includes(key), `known receptor ${key} on ${d.id}`);
}
for (const row of PRESSOR_RECEPTORS) { bilingual(row, row.id); assert.ok(RECEPTORS.includes(row.id)); }
for (const row of RECEPTORS) assert.ok(PRESSOR_RECEPTORS.some(item => item.id === row), `receptor row for ${row}`);
for (const s of PRESSOR_SHOCKS) { bilingual(s.name, s.id); bilingual(s.detail, s.id); assert.ok(SHOCK_STATES[s.id], s.id); }
for (const [key, value] of Object.entries(PRESSOR_TEXT)) bilingual(value, key);

// Label figures that are easy to get wrong.
assert.equal(drug('angiotensin').dose.max, 80, 'angiotensin II label max is 80 ng/kg/min');
assert.match(drug('angiotensin').label.en, /ng is not/, 'angiotensin unit warning kept');
assert.equal(drug('vasopressin').dose.max, 0.07, 'vasopressin units/min, not weight-based');
assert.match(drug('vasopressin').label.en, /Not weight-based/);
assert.equal(drug('phenylephrine').dose.max, 6, 'phenylephrine vasodilatory shock range tops at 6 µg/kg/min');
assert.equal(drug('milrinone').dose.max, 0.75, 'milrinone label maintenance tops at 0.75 µg/kg/min');

// Dose fraction and saturating activation.
assert.equal(doseFraction(drug('phenylephrine'), 0.5), 0);
assert.equal(doseFraction(drug('phenylephrine'), 6), 1);
assert.equal(doseFraction(drug('phenylephrine'), 99), 1, 'clamped above the range');
assert.equal(activation(0, 1), 0);
assert.ok(activation(0.5, 1) > activation(0.25, 1), 'activation rises with dose');
assert.ok(activation(1, 1) - activation(0.75, 1) < activation(0.25, 1) - activation(0, 1), 'activation saturates');

// Receptor direction per agent.
assert.ok(receptorProfile([{ drug: drug('phenylephrine'), dose: 6 }]).alpha1 > 0.8, 'phenylephrine is α₁');
assert.equal(receptorProfile([{ drug: drug('phenylephrine'), dose: 6 }]).beta1, 0, 'phenylephrine has no β₁');
assert.ok(receptorProfile([{ drug: drug('vasopressin'), dose: 0.04 }]).v1 > 0.5, 'vasopressin is V₁a');
assert.ok(receptorProfile([{ drug: drug('milrinone'), dose: 0.75 }]).pde3 > 0.8, 'milrinone is PDE-3');
const dopLow = receptorProfile([{ drug: drug('dopamine'), dose: 3 }]);
const dopHigh = receptorProfile([{ drug: drug('dopamine'), dose: 18 }]);
assert.ok(dopLow.d1 > dopHigh.d1 && dopHigh.alpha1 > dopLow.alpha1, 'dopamine shifts from D₁ toward α₁ with dose');
const epiLow = receptorProfile([{ drug: drug('epinephrine'), dose: 0.05 }]);
const epiHigh = receptorProfile([{ drug: drug('epinephrine'), dose: 2 }]);
assert.ok(epiHigh.alpha1 > epiLow.alpha1, 'epinephrine α₁ grows with dose');
assert.ok(epiHigh.alpha1 / epiHigh.beta2 > epiLow.alpha1 / epiLow.beta2, 'and α₁ overtakes β₂ as dose rises');

// Baseline circulation reproduces the textbook identity SVR = 80 x (MAP - CVP) / CO.
const rest = hemodynamics(receptorProfile([]));
assert.ok(Math.abs(80 * (rest.map - rest.cvp) / rest.co - rest.svr) < 1, 'MAP, CO and SVR stay consistent');
assert.ok(rest.map > 80 && rest.map < 100, `baseline MAP plausible: ${rest.map}`);
assert.ok(rest.co > 4 && rest.co < 6, `baseline CO plausible: ${rest.co}`);

// Septic shock: low MAP before the drug, norepinephrine raises it mainly through SVR.
const septicBase = run([], { shock: 'septic' }).before;
assert.ok(septicBase.map < 65, `septic baseline hypotensive: ${septicBase.map}`);
const ne = run([['norepinephrine', 0.3]], { shock: 'septic' });
assert.ok(ne.after.map > ne.before.map + 10, 'norepinephrine raises MAP in septic shock');
assert.ok(ne.after.svr > ne.before.svr, 'through a higher SVR');
const dobu = run([['dobutamine', 10]], { shock: 'septic' });
assert.ok(dobu.after.co > dobu.before.co, 'dobutamine raises output');
assert.ok(dobu.after.svr < dobu.before.svr, 'while β₂ lowers SVR');
assert.ok(dobu.after.map < ne.after.map, 'dobutamine is not the pressure agent in septic shock');

// Pure α₁ in cardiogenic shock: pressure up, output down (afterload).
const phenyl = run([['phenylephrine', 6]], { shock: 'cardiogenic' });
assert.ok(phenyl.after.map > phenyl.before.map, 'phenylephrine raises pressure');
assert.ok(phenyl.after.co < phenyl.before.co, 'and lowers output through afterload');
const milri = run([['milrinone', 0.75]], { shock: 'cardiogenic' });
assert.ok(milri.after.co > milri.before.co && milri.after.svr < milri.before.svr, 'milrinone is an inodilator');

// Vasopressin adds pressure without adding rate; isoproterenol adds rate without pressure.
const vaso = run([['vasopressin', 0.04]], { shock: 'septic' });
assert.ok(vaso.after.map > vaso.before.map, 'vasopressin raises MAP');
assert.ok(vaso.after.hr <= vaso.before.hr + 1, 'without a direct rate increase');
const iso = run([['isoproterenol', 10]], { shock: 'normal', baroreflex: false });
assert.ok(iso.after.hr > iso.before.hr + 20, 'isoproterenol raises rate');
assert.ok(iso.after.svr < iso.before.svr, 'and lowers SVR');

// Nitrates lower pressure; nitroglycerin unloads preload more than nitroprusside does.
const ntg = run([['nitroglycerin', 100]], { shock: 'normal' });
assert.ok(ntg.after.map < ntg.before.map && ntg.after.cvp < ntg.before.cvp, 'nitroglycerin lowers pressure and preload');
const snp = run([['nitroprusside', 5]], { shock: 'normal' });
assert.ok(snp.after.svr < snp.before.svr, 'nitroprusside drops afterload');
assert.ok(snp.after.svr / snp.before.svr < ntg.after.svr / ntg.before.svr, 'nitroprusside is the more arterial dilator');

// Combinations add on the shared receptor, and the baroreflex damps the rate rise.
const combo = run([['norepinephrine', 0.3], ['vasopressin', 0.04]], { shock: 'septic' });
assert.ok(combo.after.map > ne.after.map, 'adding vasopressin raises MAP further');
const withReflex = run([['epinephrine', 1]], { shock: 'normal', baroreflex: true });
const noReflex = run([['epinephrine', 1]], { shock: 'normal', baroreflex: false });
assert.ok(withReflex.after.hr < noReflex.after.hr, 'the baroreflex damps the drug rate rise');
assert.throws(() => runCase([], { shock: 'unknown' }), RangeError);

// Hypovolemia: a pressor cannot restore output the way volume would.
const hypo = run([['norepinephrine', 0.5]], { shock: 'hypovolemic' });
assert.ok(hypo.after.co < run([], { shock: 'normal' }).before.co, 'pressor does not replace volume');

// Arterial waveform stays inside the systolic and diastolic envelope and peaks in systole.
const state = { systolic: 120, diastolic: 70 };
const wave = Array.from({ length: 101 }, (_, i) => arterialWave(i / 100, state));
assert.ok(wave.every(p => p >= state.diastolic - 1 && p <= state.systolic + 1), 'wave stays in range');
assert.ok(wave.indexOf(Math.max(...wave)) < 35, 'peak falls in systole');
assert.equal(BASELINE.svr, 1300, 'baseline is not mutated by a run');

// ACC 2025 (Sinha et al., JACC 2025) invasive shock indices & phenotypes:
const cs = run([], { shock: 'cardiogenic' }).before;
assert.ok(cs.cpo < 0.65 && cs.pcwp > 15, `cardiogenic baseline low CPO (${cs.cpo.toFixed(2)}) & LV congestion (PCWP ${cs.pcwp.toFixed(1)})`);
assert.equal(cs.congestion, 'lv', 'LV-dominant congestion in classic cardiogenic shock');
const rv = run([], { shock: 'cs_rv' }).before;
assert.equal(rv.congestion, 'rv', 'RV-dominant congestion when RAP > 15 & PCWP <= 15');
assert.ok(rv.rapPcwpRatio > 0.6 && rv.papi < 1.2, 'RV shock exhibits high RAP/PCWP and low PAPi');
const normoCs = run([['dobutamine', 8]], { shock: 'cs_normotensive' });
assert.ok(normoCs.before.map >= 62 && normoCs.after.co > normoCs.before.co, 'normotensive CS responds to inodilator');
const levo = run([['levosimendan', 0.15]], { shock: 'cardiogenic' });
assert.ok(levo.after.co > levo.before.co && levo.after.svr < levo.before.svr, 'levosimendan raises CO while unloading SVR');

console.log('pressor-lab: ok');
