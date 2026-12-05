// AF mapping model (src/eps/afmap-model.js): each teaching claim of the AF
// mapping tab, read from the simulated sheet. A stable rotor (one true PS,
// wandering about a millimetre) drives the sheet 1:1 at about 7 Hz. Beside
// it a fibrotic patch of staggered septa in less excitable tissue conducts
// 2:1 in its middle (half the DF, fibrillatory conduction) and records double
// potentials and fractionation (CFAE) only in its border band (Cardiac
// Mapping chapter 52). At the pivot the electrode covers every phase at once:
// a low-voltage signal below the detection threshold, no deflection, the
// rotor's DF; 1-3 mm away one sharp potential per beat. Every number at a
// site comes from one electrogram, so DF, deflections, CFE-mean and CFAE
// agree. A 64-pole basket finds false PS beside the rotor and loses more with
// poor contact (chapter 53); the Hilbert phase follows a signal through
// amplitude changes and is blank where the tissue is quiet; ablation of the
// core anchors the wave (organized reentry), a line to the edge terminates
// AF, ablation of every CFAE site does not; with multiple wavelets many
// short-lived PS and no single target. Substrate levers (Handbook 3.6A, plan
// F54 "ERP uzayınca AF biter"): from the same moment of AF, a longer ERP (or a
// faster CV) lengthens the wavelength (CV x ERP), fewer wavelets fit and AF
// ends by itself; a shorter ERP or a slower CV keeps it going with more PS.
// The model has no random element: every run from the same lever setting is
// identical.
import assert from 'node:assert/strict';
import { N, FRAMES, FRAME_MS, CFAE_MS, THRESHOLD, NOISE, RESOLUTIONS, ABLATIONS, SCENARIOS, simulate, electrogram, deflections, cfeMean, dominantFrequency, hilbertPhase, truePs, psStats, rotorCore, siteMaps, ablationLesions, outcome, inPatch, electrodes, ERP_SCALES, CV_SCALES, BASE_SUBSTRATE, mediumProperties, activityEnd, meanPs, reading, peakOf, typicalPeak, mappedPhase, mappedPs, silentPixel, pixelOf } from '../../src/eps/afmap-model.js';
import { AFMAP_TEXT } from '../../src/eps/afmap-text.js';

const rotor = simulate('rotor');
assert.equal(rotor.U.length, FRAMES * N * N);

// One stable rotor: one true PS per frame, wandering about a millimetre, left of the patch.
const core = rotorCore(rotor);
assert.ok(Math.abs(core.perFrame - 1) < 0.1, `one PS per frame (${core.perFrame})`);
assert.ok(core.spread < 2, `core wanders < 2 mm (${core.spread.toFixed(1)})`);
assert.ok(!inPatch('rotor', [Math.round(core.x), Math.round(core.y)]), 'the rotor is outside the fibrotic patch');
const pivot = [Math.round(core.x), Math.round(core.y)], coreSite = [pivot[0] + 3, pivot[1]];

// Frames are evenly spaced (2 ms): the electrogram, a time derivative, does not alternate frame to frame.
const coreRead = reading(rotor, coreSite);
let turns = 0;
for (let f = 2; f < FRAMES; f++) if ((coreRead.egm[f] - coreRead.egm[f - 1]) * (coreRead.egm[f - 1] - coreRead.egm[f - 2]) < 0) turns++;
assert.ok(turns <= 3 * coreRead.times.length, `a smooth electrogram near the core (${turns} turns for ${coreRead.times.length} deflections)`);

// The rotor core region: one sharp potential per beat at the rotor's DF; CFE-mean = cycle length, not CFAE.
const coreDf = coreRead.df;
assert.ok(coreDf > 6 && coreDf < 8, `rotor DF ${coreDf} Hz`);
assert.ok(Math.abs(coreRead.perBeat - 1) < 0.1, `one deflection per beat near the core (${coreRead.perBeat.toFixed(2)})`);
assert.ok(Math.abs(coreRead.cfe - 1000 / coreDf) / (1000 / coreDf) < 0.05 && !coreRead.cfae, `CFE-mean = cycle length (${coreRead.cfe.toFixed(0)} ms)`);
// The pivot: every phase under the electrode, a small signal below the detection threshold, no deflection, the same DF.
const piv = reading(rotor, pivot);
assert.ok(!piv.silent && piv.peak >= NOISE && piv.peak < THRESHOLD, `pivot signal between the noise floor and the threshold (${piv.peak.toFixed(4)})`);
assert.ok(piv.amplitude < 0.15, `pivot amplitude ${Math.round(piv.amplitude * 100)} % of the typical signal`);
assert.equal(piv.times.length, 0, 'no deflection counted at the pivot');
assert.equal(piv.cfe, null); assert.equal(piv.cfae, false);
assert.equal(piv.df, coreDf, 'the pivot has the rotor DF');
assert.ok(!silentPixel(rotor, pivot[1] * N + pivot[0]) && mappedPhase(rotor, 'full').phases[pivot[1] * N + pivot[0]], 'the pivot has a phase');
for (const d of [1, 2]) assert.ok(Math.abs(reading(rotor, [pivot[0] + d, pivot[1]]).perBeat - 1) < 0.1, `${d} mm from the pivot: one potential per beat`);

// The sheet: the rotor drives everything outside the patch 1:1; the patch middle conducts 2:1; CFAE only in the patch border.
const maps = siteMaps(rotor);
const out = maps.filter((m) => !inPatch('rotor', [m.x, m.y])), patch = maps.filter((m) => inPatch('rotor', [m.x, m.y]));
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
assert.ok(out.every((m) => m.df === coreDf && Math.abs(m.perBeat - 1) < 0.1), 'outside the patch: the rotor DF, one potential per beat');
assert.ok(mean(patch.filter((m) => m.df).map((m) => m.df)) < coreDf - 0.3, 'lower DF in the patch');
assert.ok(Math.max(...maps.map((m) => m.df || 0)) <= coreDf + 0.01, 'no site exceeds the rotor DF');
assert.equal(out.filter((m) => m.cfae).length, 0, 'no CFAE outside the patch');
assert.ok(patch.filter((m) => m.cfae).length >= 3, 'CFAE in the patch');
// CFAE where 1:1 and 2:1 corridors meet (a neighbouring site 3 mm away has another DF) or across a septum
// (more than one potential per beat at the rotor DF); none inside the uniform 2:1 middle.
const at = (x, y) => maps.find((m) => m.x === x && m.y === y);
const around = (m) => [[3, 0], [-3, 0], [0, 3], [0, -3]].map(([dx, dy]) => at(m.x + dx, m.y + dy)).filter(Boolean);
for (const m of patch.filter((q) => q.cfae)) assert.ok(around(m).some((q) => q.df !== m.df) || (m.df === coreDf && m.perBeat > 1.25), `CFAE at ${m.x},${m.y}: a 1:1 / 2:1 boundary or a septum`);
const middle = patch.filter((m) => m.df < coreDf - 1 && around(m).every((q) => q.df === m.df));
assert.ok(middle.length >= 3 && middle.every((m) => !m.cfae), `the uniform 2:1 middle is not CFAE (${middle.length} sites)`);
const block = reading(rotor, SCENARIOS.rotor.sites.block);
assert.ok(Math.abs(block.df - coreDf / 2) < 0.3 && Math.abs(block.perBeat - 1) < 0.15 && !block.cfae && block.cfe > 2 * CFAE_MS, `patch middle: 2:1 conduction, DF ${block.df} Hz, CFE-mean ${block.cfe?.toFixed(0)} ms`);
let twoToOne = 0;
for (let k = 0; k < N * N; k++) {
  if (rotor.blocked[k] || !inPatch('rotor', pixelOf(k))) continue;
  let up = false, n = 0;
  for (let f = 0; f < FRAMES; f++) { const on = rotor.U[f * N * N + k] > 0.5 * 65535; if (on && !up) n++; up = on; }
  if (n <= 12) twoToOne++;
}
assert.ok(twoToOne > 80, `pixels of the patch activated at about half the rate (${twoToOne})`);
const fib = reading(rotor, SCENARIOS.rotor.sites.fibrosis);
assert.ok(fib.cfae && Math.abs(fib.perBeat - 2) < 0.2 && fib.df === coreDf, `patch border: double potentials (${fib.perBeat.toFixed(2)} per beat), CFAE, the rotor DF`);
assert.ok(coreRead.regularity > block.regularity, 'the rotor core more regular than the 2:1 patch');
// The readings agree with each other at every site, in both scenarios.
for (const sim of [rotor, simulate('wavelets')]) for (const m of siteMaps(sim)) {
  assert.equal(m.cfae, m.cfe != null && m.cfe < CFAE_MS);
  if (m.silent) assert.ok(m.df == null && m.cfe == null && m.beats === 0, 'no signal: no measures');
  if (m.cfe != null && m.perBeat > 0.9 && m.perBeat < 1.1) assert.ok(Math.abs(m.cfe - 1000 / m.df) / (1000 / m.df) < 0.2, `one per beat: CFE-mean is the cycle (${m.x},${m.y}: ${m.cfe.toFixed(0)} ms at ${m.df} Hz)`);
}
assert.equal(maps.filter((m) => m.silent).length, 0, 'every site of the rotor sheet has a signal');
assert.ok(Math.abs(peakOf(electrogram(rotor, SCENARIOS.rotor.sites.periphery)) / typicalPeak(rotor) - 1) < 0.2, 'remote tissue has the typical amplitude');
// The spectrum: the mean is removed before the window, so no peak below 1 Hz outgrows the DF.
const spec = dominantFrequency(coreRead.egm).spectrum;
assert.ok(Math.max(...spec.filter(([hz]) => hz < 1).map(([, p]) => p)) < 0.2 * Math.max(...spec.map(([, p]) => p)), 'no large peak below 1 Hz');
// deflections() and cfeMean() keep their meaning.
assert.deepEqual(deflections(coreRead.egm), coreRead.times);
assert.equal(cfeMean([0, 100, 200]), 100); assert.equal(cfeMean([0, 100]), null);

// Phase: the Hilbert phase advances once per cycle, through an amplitude change.
const sig = Float32Array.from({ length: FRAMES }, (_, f) => (f < FRAMES / 2 ? 1 : 0.3) * Math.sin((2 * Math.PI * 6 * f * FRAME_MS) / 1000));
const ph = hilbertPhase(sig);
let wraps = 0;
for (let f = 1; f < FRAMES; f++) if (ph[f - 1] > 2 && ph[f] < -2) wraps++;
assert.ok(Math.abs(wraps - 18) <= 1, `phase wraps once per cycle (${wraps} in 3 s at 6 Hz)`);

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
const cfaeLesions = ablationLesions('rotor', 'cfae');
assert.ok(cfaeLesions.length > 0 && cfaeLesions.every((k) => inPatch('rotor', pixelOf(k))), 'CFAE-guided ablation: lesions only on the CFAE sites, all in the patch');
assert.ok(patch.filter((m) => m.cfae).every((m) => cfaeLesions.includes(m.y * N + m.x)), 'every CFAE site ablated');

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
// After AF ends the tissue rests: its mapped phase is blank (no colour of noise) and the map finds no PS.
const restFrame = Math.min(FRAMES - 1, Math.round((activityEnd(run[1.6]) + 400) / FRAME_MS));
const restPhase = mappedPhase(run[1.6], 'full').phases.filter(Boolean).map((p) => p[restFrame]);
assert.ok(restPhase.every(Number.isNaN), 'resting tissue has no mapped phase');
for (const res of RESOLUTIONS) assert.equal(mappedPs(run[1.6], res, restFrame).length, 0, `${res}: no PS after AF ends`);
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
  for (const id of ['core', 'pivot', ...Object.keys(SCENARIOS.rotor.sites), ...Object.keys(SCENARIOS.wavelets.sites)]) assert.ok(x.sites[id], `${lang} site ${id}`);
  for (const id of ['silent', 'rotorCore', 'doublePotentials', 'cfaeSite', 'driven', 'slowed', 'wavelets', 'falsePs']) assert.ok(typeof x.verdicts[id] === 'string' && x.verdicts[id], `${lang} verdict ${id}`);
  assert.ok(x.verdicts.pivot(7).includes('7'), `${lang} pivot verdict`);
  for (const id of ['none', 'single', 'partly', 'double', 'fractionated']) assert.ok(x.readout.kinds[id], `${lang} kind ${id}`);
  for (const id of ['amplitude', 'beats', 'perBeat', 'cfe', 'cfeNone', 'cfae', 'df', 'regularity', 'noSignal', 'afOver', 'dfRange']) assert.ok(x.readout[id], `${lang} readout ${id}`);
  assert.ok(x.readout.siteGroup(3, 4).includes('3, 4') && x.traceTitle(3, 4).includes('3, 4') && x.spectrumTitle && x.threshold && x.noSignal && x.bridge.text && x.bridge.button, `${lang} trace, spectrum and bridge texts`);
  for (const id of ['activation', 'phase', 'cfae', 'catheter', 'patch']) assert.ok(x.legend[id], `${lang} legend ${id}`);
  assert.ok(Array.isArray(x.scenarios.rotor.lesson) && x.scenarios.rotor.lesson.length === 7, `${lang}: the rotor lesson is a lead and six steps`);
}
console.log('PASS AF mapping model');
