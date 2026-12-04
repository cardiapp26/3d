// AF mapping model (src/eps/afmap-model.js): each teaching claim of the AF
// mapping tab, read from the simulated sheet. A stable rotor (one true PS,
// wandering a few mm) drives the sheet 1:1 at about 7 Hz while the fibrotic
// patch conducts fibrillatory (fewer beats, lower DF) and holds the
// fractionated, CFAE signals (Cardiac Mapping chapter 52); a 64-pole basket
// finds false PS beside the rotor and loses more with poor contact
// (chapter 53); the Hilbert phase follows a signal through amplitude
// changes; ablation of the core anchors the wave (organized reentry), a
// line to the edge terminates AF, ablation of the CFAE area does not; with
// multiple wavelets many short-lived PS and no single target. Substrate
// levers (Handbook 3.6A, plan F54 "ERP uzayınca AF biter"): from the same
// moment of AF, a longer ERP (or a faster CV) lengthens the wavelength
// (CV x ERP), fewer wavelets fit and AF ends by itself; a shorter ERP or a
// slower CV keeps it going with more PS. The model has no random element:
// every run from the same lever setting is identical.
import assert from 'node:assert/strict';
import { N, FRAMES, FRAME_MS, CFAE_MS, RESOLUTIONS, ABLATIONS, SCENARIOS, simulate, electrogram, deflections, cfeMean, dominantFrequency, hilbertPhase, truePs, psStats, rotorCore, siteMaps, ablationLesions, outcome, inPatch, electrodes, ERP_SCALES, CV_SCALES, BASE_SUBSTRATE, mediumProperties, activityEnd, meanPs } from '../../src/eps/afmap-model.js';
import { AFMAP_TEXT } from '../../src/eps/afmap-text.js';

const rotor = simulate('rotor');
assert.equal(rotor.U.length, FRAMES * N * N);

// One stable rotor: one true PS per frame, wandering a few millimetres, left of the patch.
const core = rotorCore(rotor);
assert.ok(Math.abs(core.perFrame - 1) < 0.1, `one PS per frame (${core.perFrame})`);
assert.ok(core.spread < 4, `core wanders < 4 mm (${core.spread.toFixed(1)})`);
assert.ok(!inPatch('rotor', [Math.round(core.x), Math.round(core.y)]), 'the rotor is outside the fibrotic patch');

// The rotor drives the rest 1:1 (about 7 Hz); the patch conducts fibrillatory and fractionates.
const maps = siteMaps(rotor);
const out = maps.filter((m) => !inPatch('rotor', [m.x, m.y])), patch = maps.filter((m) => inPatch('rotor', [m.x, m.y]));
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const coreEgm = electrogram(rotor, [Math.round(core.x), Math.round(core.y)]);
const coreDf = dominantFrequency(coreEgm).df;
assert.ok(coreDf > 6 && coreDf < 8, `rotor DF ${coreDf} Hz`);
assert.ok(mean(patch.map((m) => m.beats)) < 0.8 * mean(out.map((m) => m.beats)), 'fewer beats in the patch (fibrillatory conduction)');
assert.ok(mean(patch.filter((m) => m.df).map((m) => m.df)) < mean(out.filter((m) => m.df).map((m) => m.df)) - 0.3, 'lower DF in the patch');
assert.ok(Math.max(...maps.map((m) => m.df || 0)) <= coreDf + 0.01, 'no site exceeds the rotor DF');
assert.equal(out.filter((m) => m.cfae).length, 0, 'no CFAE outside the patch');
assert.ok(patch.filter((m) => m.cfae).length >= 3, 'CFAE in the patch');
const fib = electrogram(rotor, SCENARIOS.rotor.sites.fibrosis);
const fibCfe = cfeMean(deflections(fib));
assert.ok(fibCfe != null && fibCfe < CFAE_MS, `fibrotic site: CFE-mean < 120 ms (${fibCfe})`);
assert.ok(patch.some((m) => m.cfe == null), 'part of the patch is silent (conduction block)');
assert.ok(dominantFrequency(coreEgm).regularity > dominantFrequency(fib).regularity, 'rotor core more regular than the fractionated site');

// Phase: the Hilbert phase advances once per cycle, through an amplitude change.
const sig = Float32Array.from({ length: FRAMES }, (_, f) => (f < FRAMES / 2 ? 1 : 0.3) * Math.sin((2 * Math.PI * 6 * f * FRAME_MS) / 1000));
const ph = hilbertPhase(sig);
let turns = 0;
for (let f = 1; f < FRAMES; f++) if (ph[f - 1] > 2 && ph[f] < -2) turns++;
assert.ok(Math.abs(turns - 18) <= 1, `phase wraps once per cycle (${turns} in 3 s at 6 Hz)`);

// Electrode resolution: full maps the rotor, the basket adds false PS, poor contact makes it worse.
const full = psStats(rotor, 'full'), basket = psStats(rotor, 'basket'), poor = psStats(rotor, 'basketPoor');
assert.ok(full.precision > 0.9 && Math.abs(full.mappedPs - full.truePs) < 0.2, 'full resolution finds the true PS');
assert.ok(basket.mappedPs > 2 * basket.truePs && basket.precision < 0.5, 'basket: false PS beside the rotor');
assert.ok(poor.precision < 0.5, 'basket with poor contact: still mostly false');
assert.equal(electrodes('basket').points.length, 64);
assert.ok(electrodes('basketPoor').lost.size >= 24 && electrodes('basketPoor').lost.size <= 40, 'about half out of contact');

// Ablation.
const after = (id, a) => outcome(simulate(id, ablationLesions(id, a)));
assert.equal(after('rotor', 'none'), 'persists');
assert.equal(after('rotor', 'core'), 'organized', 'disc on the core: the wave anchors (regular reentry)');
assert.equal(after('rotor', 'line'), 'terminated', 'line from the core to the edge: AF ends');
assert.equal(after('rotor', 'cfae'), 'persists', 'CFAE ablation leaves the rotor');

// Multiple wavelets: many short-lived PS, no single target.
const waves = simulate('wavelets');
assert.ok(rotorCore(waves).perFrame > 4, 'many PS at once');
assert.ok(rotorCore(waves).spread > 10, 'PS spread over the sheet');
const sample = [200, 700, 1200].map((f) => truePs(waves, f).map((p) => `${p.x},${p.y}`));
assert.ok(sample[0].filter((p) => sample[2].includes(p)).length < sample[0].length / 2, 'PS do not stay in place');
for (const a of ['core', 'line']) assert.equal(after('wavelets', a), 'persists', `wavelets: ${a} ablation does not stop AF`);

// Substrate levers: ERP and CV change the wavelength; a long wavelength ends AF.
assert.deepEqual([...ERP_SCALES], [0.8, 1, 1.25, 1.6, 2]);
assert.deepEqual([...CV_SCALES], [0.8, 1, 1.25]);
const props = (erp, cv = 1) => mediumProperties('wavelets', { erp, cv });
const base = props(1);
assert.ok(base.erp > 95 && base.erp < 125 && base.cv > 0.06 && base.cv < 0.08, `baseline medium: ERP ${base.erp.toFixed(0)} ms, CV ${base.cv.toFixed(3)} mm/ms`);
assert.ok(Math.abs(base.wavelength - base.cv * base.erp) < 1e-9 && Math.abs(base.perSide - N / base.wavelength) < 1e-9, 'wavelength = CV x ERP');
for (const k of ERP_SCALES) assert.ok(Math.abs(props(k).erp / (base.erp * k) - 1) < 0.06 && Math.abs(props(k).cv / base.cv - 1) < 0.08, `ERP x ${k}: the measured ERP scales, the CV stays (${props(k).erp.toFixed(0)} ms, ${props(k).cv.toFixed(3)})`);
for (let i = 1; i < ERP_SCALES.length; i++) assert.ok(props(ERP_SCALES[i]).wavelength > props(ERP_SCALES[i - 1]).wavelength, 'a longer ERP, a longer wavelength');
assert.ok(props(1, 0.8).cv < base.cv && props(1, 0.8).wavelength < base.wavelength && props(1, 1.25).wavelength > base.wavelength, 'CV scales the wavelength');
assert.equal(mediumProperties('rotor', { erp: 2, cv: 1 }).erp, mediumProperties('rotor').erp, 'the rotor scenario has no levers');
const lever = (erp, cv = 1) => simulate('wavelets', [], { erp, cv });
assert.equal(lever(1, 1), waves, 'the baseline lever setting is the plain scenario');
assert.deepEqual(BASE_SUBSTRATE, { erp: 1, cv: 1 });
const run = Object.fromEntries(ERP_SCALES.map((k) => [k, lever(k)]));
for (const k of [0.8, 1, 1.25]) { assert.equal(outcome(run[k]), 'persists', `ERP x ${k}: AF persists`); assert.equal(activityEnd(run[k]), null); }
for (const k of [1.6, 2]) {
  assert.equal(outcome(run[k]), 'terminated', `ERP x ${k}: AF ends (wavelength ${props(k).wavelength.toFixed(1)} mm)`);
  const end = activityEnd(run[k]);
  assert.ok(end > 200 && end < 1600, `ERP x ${k}: AF ends within the recording, not at once (${end} ms)`);
  assert.equal(meanPs(run[k], [2000, 3000]), 0, `ERP x ${k}: no wavelet left`);
}
assert.ok(activityEnd(run[2]) < activityEnd(run[1.6]), 'the longer the ERP, the sooner AF ends');
const ps = ERP_SCALES.map((k) => meanPs(run[k]));
for (let i = 1; i < ps.length; i++) assert.ok(ps[i] < ps[i - 1], `fewer PS (wavelet ends) as the ERP lengthens (${ps.map((x) => x.toFixed(1)).join(' > ')})`);
const terminating = ERP_SCALES.filter((k) => outcome(run[k]) === 'terminated').map((k) => props(k).wavelength), sustaining = ERP_SCALES.filter((k) => outcome(run[k]) === 'persists').map((k) => props(k).wavelength);
assert.ok(Math.min(...terminating) > Math.max(...sustaining), 'one wavelength threshold separates AF that ends from AF that persists');
// CV: slowing it rescues AF at a long ERP; speeding it ends AF at a moderately long ERP.
assert.equal(outcome(lever(1.6, 0.8)), 'persists', 'ERP x 1.6 with a slower CV: AF persists');
assert.ok(meanPs(lever(1.6, 0.8)) > 3 * meanPs(run[1.6]), 'slower CV: more PS');
assert.equal(outcome(lever(1.25, 1.25)), 'terminated', 'ERP x 1.25 with a faster CV: AF ends');
assert.ok(meanPs(lever(1, 0.8)) > meanPs(waves), 'slower CV at the baseline ERP: more PS');
// The levers act from the same moment as an ablation: the first frame is the warm AF state.
assert.deepEqual(run[2].U.subarray(0, N * N), waves.U.subarray(0, N * N), 'the same AF moment at the start of the recording');

// Texts in both languages.
for (const lang of ['tr', 'en']) {
  const x = AFMAP_TEXT[lang];
  for (const id of Object.keys(SCENARIOS)) assert.ok(x.scenarios[id].name && x.scenarios[id].lesson, `${lang} ${id}`);
  for (const id of RESOLUTIONS) assert.ok(x.resolutions[id], `${lang} ${id}`);
  for (const id of ABLATIONS) assert.ok(x.ablations[id] && x.ablationText[id], `${lang} ${id}`);
  for (const id of ['persists', 'organized', 'terminated']) assert.ok(x.outcomes[id], `${lang} ${id}`);
  for (const id of ['erp', 'cv']) assert.ok(x[id], `${lang} lever ${id}`);
  for (const id of ['substrate', 'erp', 'cv', 'wavelength', 'perSide', 'psStart', 'afEnd']) assert.ok(x.readout[id], `${lang} readout ${id}`);
  assert.ok(x.verdicts.leverEnded && x.verdicts.leverShort && x.leverOption(1.6, '171 ms').includes('171 ms'), `${lang} lever texts`);
  assert.ok(/6|altı|six/.test(x.scenarios.wavelets.lesson) && /3\.6A/.test(x.scenarios.wavelets.lesson), `${lang}: the lesson cites the Handbook (six or more wavelets, 3.6A)`);
  for (const id of ['core', ...Object.keys(SCENARIOS.rotor.sites), ...Object.keys(SCENARIOS.wavelets.sites)]) assert.ok(x.sites[id], `${lang} site ${id}`);
}
console.log('PASS AF mapping model');
