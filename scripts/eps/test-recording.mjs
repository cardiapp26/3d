import assert from 'node:assert/strict';
import {
  DEFAULT_RECORDING_STATE, RECORDING_SCENARIOS, INTERNAL_FS, EVENT_MS,
  simulateRecording, filterSignal, digitize, bipolarAmplitudeByAngle, HANDBOOK_EVENTS
} from '../../src/eps/recording-model.js';
import { LESSONS, computeMetrics, omniAngle, simulateBands, BAND_PRESETS, STRIP_CHANNELS } from '../../src/eps/recording-lessons.js';
import { RECORDING_TEXT } from '../../src/eps/recording-text.js';

const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
const maxDiff = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
const tone = (frequency, fs = 4000, seconds = 3) => Array.from({ length: fs * seconds }, (_, i) => Math.sin(2 * Math.PI * frequency * i / fs));
const settledGain = (frequency, options) => {
  const input = tone(frequency);
  return rms(filterSignal(input, { fs: 4000, ...options }).slice(4000)) / rms(input.slice(4000));
};

const base = simulateRecording();
assert.deepEqual(simulateRecording(), base, 'fixed seed reproduces every trace and metric');
assert.equal(base.times.length, 4801);
assert.equal(base.times[0], 0); assert.equal(base.times.at(-1), 600);
for (const [name, values] of Object.entries(base.traces)) {
  assert.equal(values.length, base.times.length, `${name} aligns to shared clock`);
  assert.ok(values.every(Number.isFinite), `${name} finite mV`);
}
assert.ok(base.metrics.rawLat >= EVENT_MS - 12 && base.metrics.rawLat <= EVENT_MS + 30, 'LAT is local-window negative derivative, not global peak');
assert.equal(base.metrics.latShift, base.metrics.filteredLat - base.metrics.rawLat);
assert.ok(base.metrics.filteredPp > 0 && base.metrics.filteredPp < 4);
assert.ok(base.metrics.noiseRms > 0);
assert.ok(base.spectrum.power.every((row) => row.length === base.spectrum.freqs.length && row.every((x) => x >= 0 && x <= 1)));
assert.deepEqual(base.traces.raw, base.traces.u1, 'unipolar selected input is U1');
const balancedInput = simulateRecording({ recordingType: 'bipolar', mismatch: 0 });
const imbalancedInput = simulateRecording({ recordingType: 'bipolar', mismatch: 0.5 });
assert.deepEqual(balancedInput.traces.raw, balancedInput.traces.bipolar, 'bipolar selected input is U1-U2');
assert.equal(balancedInput.metrics.noiseRms, 0, 'balanced input cancels shared instrumentation contamination');
assert.ok(Math.abs(imbalancedInput.metrics.noiseRms - base.metrics.noiseRms * 0.5) < 1e-12, 'bipolar input noise reflects residual common-mode imbalance');
assert.notDeepEqual(balancedInput.traces.filtered, base.traces.filtered, 'ADC and filters receive selected input');

for (let i = 0; i < base.times.length; i++) {
  assert.equal(base.traces.bipolar[i], base.traces.u1[i] - base.traces.u2[i], 'bipolar exact subtraction');
}
const aligned = simulateRecording({ angle: 0 }), across = simulateRecording({ angle: 90 });
assert.ok(across.metrics.bipolarPp < 1e-10, 'matched planar bipole blind at 90 degrees');
assert.ok(aligned.metrics.bipolarPp > 1);
for (const options of [
  { angle: 90 }, { scenario: 'shared-local' },
  { angle: 90, bits: 8, hp: 0.05, sampleRate: 250 },
  { angle: 90, bits: 16, hp: 100, sampleRate: 4000 }
]) {
  const result = simulateRecording({ recordingType: 'bipolar', mismatch: 0, ...options });
  assert.equal(result.metrics.rawLat, null, 'canceled bipolar channel has no local event');
  assert.equal(result.metrics.filteredLat, null, 'ADC offset/filter startup cannot create annotated event');
  assert.equal(result.metrics.latShift, null, 'no timing comparison without event');
}
assert.ok(Number.isFinite(balancedInput.metrics.rawLat) && Number.isFinite(balancedInput.metrics.filteredLat), 'actual bipolar local potential keeps timing annotations');
for (const angle of [0, 20, 45, 70, 90, 130, 180]) {
  const result = simulateRecording({ angle });
  assert.ok(Math.abs(result.metrics.omniPp - aligned.metrics.omniPp) < 1e-9, 'omni amplitude invariant to clique rotation in matched planar example');
}
assert.ok(maxDiff(aligned.traces.omni, aligned.traces.bipolar) < 0.002, 'field integration independently agrees with finite U1-U2 at aligned aperture');
const oblique = simulateRecording({ angle: 45 });
assert.ok(oblique.metrics.omniPp > Math.max(...oblique.traces.fieldX) - Math.min(...oblique.traces.fieldX), 'vector reconstruction exceeds either 45-degree orthogonal channel');
assert.deepEqual(simulateRecording({ virtualAngle: 0 }).traces.virtual, base.traces.fieldX, 'virtual projection zero angle equals field X');
const narrow = simulateRecording({ spacing: 1, angle: 0 }), medium = simulateRecording({ spacing: 3, angle: 0 }), wide = simulateRecording({ spacing: 10, angle: 0 });
assert.ok(medium.metrics.bipolarPp > narrow.metrics.bipolarPp && wide.metrics.bipolarPp < medium.metrics.bipolarPp, 'spacing relation follows waveform overlap, no universal monotonic amplitude rule');
assert.equal(wide.geometry.lagMs, 20, '10mm / 0.5mm/ms = 20ms');
assert.ok(wide.metrics.omniPp < 3, 'finite-aperture reconstruction does not extrapolate gradient to implausible amplitude');

const shared = simulateRecording({ scenario: 'shared-local' });
assert.ok(shared.traces.local.some((v) => Math.abs(v) > 0.9));
assert.ok(rms(shared.traces.tripolar) < 1e-12 && rms(shared.traces.multipolar) < 1e-12, 'shared real local activity also cancels');
assert.ok(shared.warnings.includes('shared-local-loss'));
const noContact = simulateRecording({ contact: 0, mismatch: 0 });
assert.ok(maxDiff(noContact.traces.bipolar, noContact.traces.local) < 1e-12, 'contact loss leaves first-pole local signal after common subtraction');
assert.ok(noContact.warnings.includes('contact'));
assert.ok(simulateRecording({ mismatch: 1, angle: 90 }).metrics.bipolarPp > 0.5, 'reference imbalance defeats common-mode cancellation');
assert.deepEqual(simulateRecording({ scenario: 'focus' }).traces.local, simulateRecording({ scenario: 'breakthrough' }).traces.local, 'surface QS alone cannot distinguish focus from breakthrough');
for (const scenario of ['focus', 'breakthrough']) {
  const result = simulateRecording({ scenario });
  assert.equal(result.metrics.omniPp, null, 'radial source cannot present zero gradient as valid omnipolar voltage');
  assert.equal(result.meta.omniAvailable, false, 'nonplanar source reconstruction explicitly unavailable');
  assert.ok(result.warnings.includes('nonplanar-source'));
}
assert.equal(base.meta.omniAvailable, true, 'matched planar reconstruction available');
assert.ok(simulateRecording({ scenario: 'collision' }).warnings.includes('collision'));
for (const scenario of ['passing', 'collision']) {
  const result = simulateRecording({ scenario, angle: 37.5 });
  const indices = result.times.map((t, i) => t >= EVENT_MS - 28 && t <= EVENT_MS + 38 ? i : -1).filter((i) => i >= 0);
  const amplitude = (values) => Math.max(...indices.map((i) => values[i])) - Math.min(...indices.map((i) => values[i]));
  const omniAmplitude = amplitude(result.traces.omni);
  let sweepMaximum = 0;
  for (let degrees = 0; degrees < 180; degrees++) {
    const angle = degrees * Math.PI / 180;
    const projected = result.traces.fieldX.map((x, i) => x * Math.cos(angle) + result.traces.fieldY[i] * Math.sin(angle));
    sweepMaximum = Math.max(sweepMaximum, amplitude(projected));
  }
  assert.ok(omniAmplitude >= sweepMaximum - 1e-10 && omniAmplitude - sweepMaximum < 0.001, `${scenario}: exact maximum agrees independent 1-degree angular sweep`);
}

assert.ok(settledGain(5, { hp: 30 }) < 0.04, 'HP attenuates low-frequency content');
assert.ok(settledGain(80, { hp: 30, lp: 500 }) > 0.95, 'band passes 80Hz');
assert.ok(settledGain(700, { lp: 120 }) < 0.04, 'LP attenuates high-frequency content');
assert.ok(settledGain(50, { notch: 50 }) < 0.01, 'matched notch suppresses mains');
assert.ok(settledGain(50, { notch: 60 }) > 0.95, 'wrong notch does not suppress 50Hz');
assert.ok(Math.abs(simulateRecording({ lp: 120 }).metrics.latShift) > 0.5, 'causal LP changes annotated timing');
const sharpAmplitude = (lp) => {
  const result = simulateRecording({ scenario: 'purkinje', mains: 0, lp, sampleRate: 4000 });
  const early = result.traces.filtered.filter((_, i) => result.times[i] >= 228 && result.times[i] <= 236);
  return Math.max(...early) - Math.min(...early);
};
assert.ok(sharpAmplitude(500) > 2 * sharpAmplitude(120), 'wider LP preserves synthetic sharp Purkinje component');

const ramp = Array.from({ length: 501 }, (_, i) => -1 + 2 * i / 500);
for (const bits of [8, 12, 16]) {
  const result = digitize(ramp, { inputFs: 2000, sampleRate: 2000, antiAlias: false, bits });
  assert.ok(maxDiff(ramp, result.samples) <= result.step / 2 + 1e-12, `${bits}-bit error bounded by half LSB`);
  assert.equal(result.clippedPercent, 0);
}
const lowBits = digitize(ramp, { antiAlias: false, inputFs: 2000, sampleRate: 2000, bits: 8 });
const highBits = digitize(ramp, { antiAlias: false, inputFs: 2000, sampleRate: 2000, bits: 16 });
assert.ok(maxDiff(ramp, highBits.samples) < maxDiff(ramp, lowBits.samples) / 100, 'bit depth improves resolution');
const clipped = simulateRecording({ gain: 16 });
assert.ok(clipped.metrics.clippedPercent > 0 && clipped.warnings.includes('clipping'));
assert.ok(clipped.traces.sampled.every((v) => Math.abs(v) <= 2 / 16), 'input-referred ADC clip shrinks with gain');
assert.ok(clipped.metrics.filteredPp < base.metrics.filteredPp / 2, 'digital filters cannot restore clipped waveform');
const highTone = tone(900, INTERNAL_FS, 1);
const protectedAdc = digitize(highTone, { sampleRate: 1000, bits: 16, antiAlias: true });
const bypassedAdc = digitize(highTone, { sampleRate: 1000, bits: 16, antiAlias: false });
assert.ok(rms(protectedAdc.samples.slice(200)) < rms(bypassedAdc.samples.slice(200)) / 15, 'anti-alias filter attenuates before downsampling');
assert.ok(simulateRecording({ antiAlias: false, sampleRate: 250 }).warnings.includes('aliasing'));
assert.ok(simulateRecording({ sampleRate: 250, lp: 1000 }).warnings.includes('bandwidth-limited'));
assert.ok(simulateRecording({ sampleRate: 2000, lp: 950 }).warnings.includes('bandwidth-limited'), 'effective digital clamp warning starts above 0.45 Fs');
for (const sampleRate of [250, 500, 1000, 2000, 4000]) {
  const result = simulateRecording({ sampleRate });
  assert.ok(result.spectrum.freqs.every((f) => f <= Math.min(900, sampleRate * 0.45)), 'processed spectrum excludes ADC images above supported bandwidth');
  assert.equal(result.spectrum.times[0], 32, 'first window centered at 32ms independent of sample rate');
  assert.equal(result.spectrum.times[1] - result.spectrum.times[0], 32, 'fixed 32ms hop');
}
assert.notDeepEqual(simulateRecording({ lp: 120 }).spectrum.power, simulateRecording({ lp: 500 }).spectrum.power, 'spectrum reflects processed acquisition and changes with filter');
assert.equal(digitize([]).clippedPercent, 0);
assert.equal(digitize(ramp, { inputFs: 100, sampleRate: NaN }).sampleRate, 100, 'invalid ADC rate fallback never exceeds the input rate');

const invalid = simulateRecording({ angle: NaN, contact: Infinity, spacing: -99, hp: 'bad', lp: Infinity, gain: 200, sampleRate: 123, scenario: 'unknown' });
assert.equal(invalid.state.angle, DEFAULT_RECORDING_STATE.angle);
assert.equal(invalid.state.spacing, 1); assert.equal(invalid.state.gain, 16);
assert.ok(Object.values(invalid.traces).every((values) => values.every(Number.isFinite)));
assert.equal(RECORDING_SCENARIOS.length, 9);

// Handbook 1.4B, Tracing 1.4b-ii: notch buries the small His in ringing; a 20 Hz LPF makes S look like an EGM.
const artifacts = LESSONS.find((l) => l.id === 'artifacts');
assert.ok(artifacts && artifacts.scenarios.includes('his-hum') && artifacts.scenarios.includes('paced-atrium'), 'artifact lesson offers both handbook scenarios');
const hb = (options) => simulateRecording({ ...artifacts.base, ...options });
const hisNormal = hb({ scenario: 'his-hum' }), hisNotch = hb({ scenario: 'his-hum', notch: 50 }), hisWrongNotch = hb({ scenario: 'his-hum', notch: 60 });
const hisEvent = HANDBOOK_EVENTS['his-hum'].his;
assert.ok(2 * hisEvent.amp < 0.1, 'teaching His is small (under 100 µV p-p)');
assert.ok(hisNormal.metrics.hisFiltered > 0.9 * hisNormal.metrics.hisRaw, 'normal 30-500 Hz band keeps the His share');
assert.ok(hisNotch.metrics.hisFiltered < 0.3 * hisNotch.metrics.hisRaw, `notch drops His share below 30 % of raw (${hisNotch.metrics.hisFiltered.toFixed(1)} %)`);
assert.ok(hisWrongNotch.metrics.hisFiltered < 0.3 * hisWrongNotch.metrics.hisRaw, 'a 60 Hz notch rings too');
assert.ok(hisNotch.metrics.ringing > 3 * hisNotch.metrics.ringingNoNotch && hisNotch.metrics.ringing > 0.05, 'ringing after sharp components with the notch on');
assert.ok(hisNotch.warnings.includes('notch-ringing') && !hisNormal.warnings.includes('notch-ringing'));
assert.ok(rms(hisNotch.traces.filtered.slice(4000)) < rms(hisNormal.traces.filtered.slice(4000)), 'notch removes the steady late hum');
const pacedNormal = hb({ scenario: 'paced-atrium' }), paced20 = hb({ scenario: 'paced-atrium', lp: 20 }), paced40 = hb({ scenario: 'paced-atrium', lp: 40 });
assert.equal(paced20.state.lp, 20, 'LPF 20 Hz is selectable');
assert.equal(simulateRecording({ lp: 5 }).state.lp, 20, 'LPF lower bound 20 Hz');
assert.ok(pacedNormal.metrics.stimWidthRaw <= 1.5 && pacedNormal.metrics.stimWidth < 5, 'normal band keeps the stimulus a narrow spike');
assert.ok(paced20.metrics.stimWidth > 15, `20 Hz LPF widens S beyond 15 ms (${paced20.metrics.stimWidth} ms)`);
assert.ok(paced20.metrics.stimWidth >= 0.5 * paced20.metrics.aWidth && paced20.metrics.stimWidth <= 1.5 * paced20.metrics.aWidth, 'filtered S width comparable to the A');
assert.ok(paced40.metrics.stimWidth > 15, '40 Hz LPF also widens S');
assert.ok(paced20.warnings.includes('stimulus-like-egm') && !pacedNormal.warnings.includes('stimulus-like-egm'));
assert.equal(hisNormal.metrics.stimWidth, undefined, 'stimulus readouts only in the paced scenario');
assert.equal(base.metrics.hisRaw, undefined, 'handbook readouts absent in other scenarios');
const hisMetrics = computeMetrics(hisNotch, hisNotch.state);
assert.equal(artifacts.steps[1].done(hisNotch.state, hisMetrics), true, 'notch step completes from the metric');
assert.equal(artifacts.steps[2].done(paced20.state, computeMetrics(paced20, paced20.state)), true, '20 Hz step completes from the width');
for (const lang of ['tr', 'en']) {
  const copy = RECORDING_TEXT[lang];
  assert.equal(copy.lessons.artifacts.steps.length, artifacts.steps.length, `${lang} artifact steps`);
  for (const key of artifacts.metrics) assert.ok(copy.metrics[key], `${lang} metric label ${key}`);
  for (const key of artifacts.warnings) assert.ok(copy.warnings[key], `${lang} warning ${key}`);
  for (const id of artifacts.scenarios) assert.ok(copy.scenarios[id], `${lang} scenario ${id}`);
  assert.match(copy.lessons.artifacts.live(hisNotch.state, hisMetrics), /ringing/);
  assert.match(copy.lessons.artifacts.ref, /1\.4B/);
  for (const l of LESSONS) assert.ok(copy.lessons[l.id], `${lang} text for lesson ${l.id}`);
}
// Handbook 1.4B, Tracing 1.4b-i: surface 0.05-200 Hz vs intracardiac 30-400 Hz on one strip.
const bandsLesson = LESSONS.find((l) => l.id === 'bands');
assert.ok(bandsLesson && LESSONS.indexOf(bandsLesson) === LESSONS.findIndex((l) => l.id === 'artifacts') - 1, 'bands lesson precedes the artifacts lesson');
assert.deepEqual(STRIP_CHANNELS, ['I', 'II', 'V1', 'HRA', 'hisD', 'hisP', 'RV'], 'strip channels of Tracing 1.4b-i');
assert.deepEqual(BAND_PRESETS.split, { surface: [0.05, 200], intracardiac: [30, 400] }, 'normal split settings from the tracing');
const [wideStrip, hp30Strip, splitStrip] = ['wide', 'hp30', 'split'].map((preset) => simulateBands({ preset }));
assert.deepEqual(simulateBands(), splitStrip, 'default preset is the normal split');
assert.deepEqual(simulateBands({ preset: 'bogus' }), splitStrip, 'unknown preset falls back to normal');
for (const strip of [wideStrip, hp30Strip, splitStrip]) {
  for (const key of STRIP_CHANNELS) {
    assert.equal(strip.traces[key].length, strip.times.length, `${key} aligns to strip clock`);
    assert.ok(strip.traces[key].every(Number.isFinite) && strip.raw[key].every(Number.isFinite), `${key} finite`);
  }
}
// Acceptance: everything at 30 Hz HPF wipes out P and T (about 0) and distorts the QRS.
assert.ok(hp30Strip.metrics.pKept < 10 && hp30Strip.metrics.tKept < 10, `all-30 Hz P/T about 0 (P ${hp30Strip.metrics.pKept.toFixed(1)} %, T ${hp30Strip.metrics.tKept.toFixed(1)} %)`);
assert.ok(hp30Strip.metrics.surfaceR < 0.5, 'all-30 Hz surface QRS shape no longer matches raw');
assert.ok(hp30Strip.warnings.includes('surface-pt-lost') && !hp30Strip.warnings.includes('intracardiac-slow'));
// All at 0.05 Hz: surface fine, intracardiac buried in slow components.
assert.ok(wideStrip.metrics.surfaceR > 0.99 && wideStrip.metrics.pKept > 95, 'all-0.05 Hz surface keeps its shape');
assert.ok(wideStrip.metrics.slowShare > 20 && wideStrip.warnings.includes('intracardiac-slow'), 'all-0.05 Hz intracardiac carries slow components');
// Acceptance: the normal preset equals the raw shape on the surface and removes slow intracardiac content.
assert.ok(splitStrip.metrics.surfaceR >= 0.98, `normal surface leads match raw shape (r ${splitStrip.metrics.surfaceR.toFixed(3)})`);
assert.ok(Math.abs(splitStrip.metrics.pKept - 100) < 5 && Math.abs(splitStrip.metrics.tKept - 100) < 5, 'normal keeps P and T');
assert.ok(splitStrip.metrics.slowShare < 5 && splitStrip.warnings.length === 0, 'normal intracardiac free of slow components');
for (const key of ['HRA', 'hisD', 'hisP', 'RV']) assert.deepEqual(splitStrip.traces[key], hp30Strip.traces[key], `${key}: normal intracardiac equals the 30 Hz preset`);
const bandMetrics = (strip) => computeMetrics(strip, strip.state, bandsLesson.metrics);
assert.deepEqual(Object.keys(bandMetrics(splitStrip)), bandsLesson.metrics, 'lesson metric subset only');
assert.equal(computeMetrics(base, base.state).pKept, null, 'band readouts absent from the EGM chain');
const doneSet = new Set();
bandsLesson.steps.forEach((item, i) => {
  const strip = simulateBands(item.apply);
  assert.equal(item.done({ ...bandsLesson.base, ...item.apply }, bandMetrics(strip), doneSet), true, `bands step ${i} completes from its preset`);
  doneSet.add(i);
});
assert.equal(bandsLesson.steps[2].done({ preset: 'split' }, bandMetrics(splitStrip), new Set()), false, 'normal step needs the 30 Hz step first');
for (const lang of ['tr', 'en']) {
  const copy = RECORDING_TEXT[lang], lessonCopy = copy.lessons.bands;
  assert.equal(lessonCopy.steps.length, bandsLesson.steps.length, `${lang} bands steps`);
  assert.match(lessonCopy.ref, /1\.4b-i$/);
  for (const key of bandsLesson.metrics) assert.ok(copy.metrics[key], `${lang} metric label ${key}`);
  for (const key of bandsLesson.warnings) assert.ok(copy.warnings[key], `${lang} warning ${key}`);
  for (const key of STRIP_CHANNELS) assert.ok(copy.traces[key], `${lang} channel label ${key}`);
  for (const id of Object.keys(BAND_PRESETS)) assert.ok(copy.presets[id], `${lang} preset ${id}`);
  for (const group of ['surface', 'intracardiac']) assert.ok(copy.bandGroups[group], `${lang} group ${group}`);
  assert.ok(copy.scenarios['sinus-strip'] && copy.labels.preset && copy.signalStrip);
  for (const strip of [wideStrip, hp30Strip, splitStrip]) assert.ok(lessonCopy.live(strip.state, bandMetrics(strip)).length > 40, `${lang} live text`);
  assert.equal(lessonCopy.quiz[0].answer, 1);
}
console.log('PASS recording: deterministic sampled mV/ms traces, finite bipolar geometry, vector omnipolar reconstruction, spatial subtraction and shared-local loss, causal HP/LP/notch response and LAT, quantization, irreversible clipping, pre-ADC anti-aliasing, input bounds, handbook notch ringing and 20 Hz LPF stimulus artifacts, surface vs intracardiac band presets (all-30 Hz P/T about 0, normal equals raw surface shape)');
