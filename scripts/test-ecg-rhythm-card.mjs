// Rhythm card and wave finder for the ECG simulator. The wave checks run the real sampler and the
// real ladder: a shaded span must contain the wave that the trace draws, not just a plausible interval.
import { drawnPrMs } from '../src/ecg/ecg-sim-ladder-model.js';
import { applyMiStage } from '../src/ecg/ecg-mi-evolution.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLINICAL_CONDITIONS, sampleConditionLeadMv } from '../src/ecg/clinical-ecg-simulator.js';
import { buildSimLadder } from '../src/ecg/ecg-sim-ladder-model.js';
import { xForTime, HEAD_GAP_PX } from '../src/ecg/ecg-caliper.js';
import { rhythmCard, rhythmCardHtml } from '../src/ecg/ecg-rhythm-card.js';
import {
  WAVES, waveAvailability, waveSpans, waveNote, drawWaveMark, waveButtonsHtml,
} from '../src/ecg/ecg-wave-jump.js';

const EM_DASH = String.fromCharCode(0x2014);
const FIELD_IDS = ['rate', 'regularity', 'p', 'pr', 'qrs', 'ratio', 'pulse'];
const WAVE_IDS = ['p', 'pr', 'qrs', 'stt', 'rr'];
const X0 = 44, USABLE_W = 704;
const SWEEPS = [2.5, 8, 11.9], SPANS = [6, 3.2];
const MS = 1000, TOL_MS = 2, SAMPLE_STEP = 0.001;
const cond = (id) => CLINICAL_CONDITIONS.find((c) => c.id === id);
const rrOf = (c) => 60 / (c.hr || 72);
const geomOf = (sweepSec, spanSec, running) => ({ sweepSec, spanSec, x0: X0, usableW: USABLE_W, running });
const GEOMS = SWEEPS.flatMap((s) => SPANS.flatMap((sp) => [true, false].map((r) => geomOf(s, sp, r))));
const BIG_GEOM = geomOf(11.9, 6, false);
const spansOf = (id, wave, geom = BIG_GEOM, rr = rrOf(cond(id)), lead = 'II') =>
  waveSpans(wave, { cond: cond(id), rrSec: rr, geom, sampler: sampleConditionLeadMv, lead });
const mvAt = (c, lead, tSec, rr) => {
  const u = tSec / rr, beat = Math.floor(u);
  return sampleConditionLeadMv(c, lead, u - beat, beat, 60 / rr);
};
function argmax(c, lead, from, to, rr, sign = 1) {
  let best = { t: from, v: -Infinity };
  for (let t = from; t <= to; t += SAMPLE_STEP) {
    const v = sign * mvAt(c, lead, t, rr);
    if (v > best.v) best = { t, v };
  }
  return best;
}

// 1. Card: shape, both languages, every condition.
for (const c of CLINICAL_CONDITIONS) {
  for (const lang of ['tr', 'en']) {
    const card = rhythmCard(c, { rrSec: rrOf(c), lang });
    assert.equal(card.length, 7, `${c.id} ${lang} has 7 fields`);
    assert.deepEqual(card.map((f) => f.id), FIELD_IDS, `${c.id} field order`);
    assert.ok(Object.isFrozen(card) && card.every((f) => Object.isFrozen(f)), `${c.id} frozen`);
    for (const f of card) {
      assert.ok(f.label.length > 0 && f.value.length > 0, `${c.id} ${lang} ${f.id} not empty`);
      assert.ok(!f.value.includes('undefined') && !f.value.includes('NaN') && !f.value.includes('null'), `${c.id} ${lang} ${f.id}: ${f.value}`);
    }
  }
}

// 2. Card: exact Turkish values.
const values = (id, opts) => rhythmCard(cond(id), { rrSec: rrOf(cond(id)), lang: 'tr', ...opts }).map((f) => f.value);
const SEQ = 'Var, her QRS öncesinde', DROP = 'Var, bazılarını QRS izlemez', GRP = 'Tekrarlayan grup düzeni';
const EXPECT = {
  normal_sinus: ['72/dk', 'Düzenli', SEQ, '160 ms (normal)', '88 ms (dar)', '1:1', '72/dk'],
  avb_1: ['66/dk', 'Düzenli', SEQ, '280 ms (uzun)', '88 ms (dar)', '1:1', '66/dk'],
  mobitz_2: ['Ventrikül 32/dk · atriyum 48/dk', GRP, DROP, '170 ms (normal)', '132 ms (geniş)', '3:2', '32/dk'],
  avb_3: ['Ventrikül 38/dk · atriyum 66/dk', 'Düzenli', 'Var, QRS ile ilişkisiz', 'Ölçülemez', '142 ms (geniş)', 'AV disosiyasyon', '38/dk'],
  avb_high_grade: ['Ventrikül 30/dk · atriyum 90/dk', 'Düzenli', DROP, '180 ms (normal)', '96 ms (dar)', '3:1', '30/dk'],
  afib: ['118/dk', 'Tam düzensiz', 'Yok, fibrilasyon dalgaları var', 'Ölçülemez', '88 ms (dar)', 'Belirlenemez', '118/dk'],
  aflutter_2to1: ['Ventrikül 150/dk · atriyum 300/dk', 'Düzenli', 'Yok, flutter (F) dalgaları var', 'Ölçülemez', '88 ms (dar)', '2:1 (F:QRS)', '150/dk'],
  avnrt: ['176/dk', 'Düzenli', 'QRS sonunda retrograd', 'Ölçülemez', '84 ms (dar)', '1:1 (retrograd)', '176/dk'],
  mono_vt: ['168/dk', 'Düzenli', 'Bu izde ayırt edilmez', 'Ölçülemez', '164 ms (geniş)', 'Belirlenemez', 'Çok zayıf'],
  wpw: ['76/dk', 'Düzenli', SEQ, '95 ms (kısa)', '132 ms (geniş)', '1:1', '76/dk'],
  pvc_bigeminy: ['76/dk', GRP, 'Sinüs vurusunda var, PVC öncesinde yok', '160 ms (normal)', 'PVC 140 ms (geniş), sinüs vurusu dar', 'Sinüs vurularında 1:1', '38/dk (nabız açığı)'],
  vfib: ['Sayılamaz (düzensiz dalgalar)', 'Kaotik', 'Yok', 'Ölçülemez', 'Yok', 'Belirlenemez', 'Yok'],
  asystole: ['0/dk', 'Ritim yok', 'Yok', 'Ölçülemez', 'Yok', 'Belirlenemez', 'Yok'],
  pea: ['56/dk', 'Düzenli', SEQ, '180 ms (normal)', '100 ms (dar)', '1:1', 'Yok'],
};
for (const [id, expected] of Object.entries(EXPECT)) assert.deepEqual(values(id), expected, id);
const mob1 = values('mobitz_1');
assert.match(mob1[0], /^Ventrikül (43|44)\/dk · atriyum 58\/dk$/, 'mobitz_1 rate');
assert.deepEqual([mob1[1], mob1[2], mob1[3], mob1[5]], [GRP, DROP, 'Giderek uzar, sonra bir QRS düşer', '4:3'], 'mobitz_1 text');
assert.equal(mob1[6], mob1[0].match(/Ventrikül (\d+)/)[1] + '/dk', 'mobitz_1 pulse equals ventricular rate');

// 3. Card: HR override, English, grades, html.
const nsr = cond('normal_sinus');
const fast = rhythmCard(nsr, { rrSec: 0.5, lang: 'tr' }).map((f) => f.value);
assert.equal(fast[0], '120/dk', 'rate follows the HR slider');
assert.equal(fast[6], '120/dk', 'pulse follows the HR slider');
assert.deepEqual(rhythmCard(nsr, { rrSec: 1, lang: 'en' }).map((f) => f.value),
  ['60/min', 'Regular', 'Present, before every QRS', '160 ms (normal)', '88 ms (narrow)', '1:1', '60/min'], 'English NSR');
assert.deepEqual(rhythmCard(nsr, { rrSec: 1, lang: 'en' }).map((f) => f.label),
  ['Rate', 'Regularity', 'P wave', 'PR', 'QRS', 'P:QRS', 'Pulse'], 'English labels');
assert.deepEqual(rhythmCard(nsr, { rrSec: 1, lang: 'tr' }).map((f) => f.label),
  ['Hız', 'Düzen', 'P dalgası', 'PR', 'QRS', 'P:QRS', 'Nabız'], 'Turkish labels');
const grade = (patch) => rhythmCard({ ...nsr, ...patch }, { rrSec: 1, lang: 'tr' });
assert.equal(grade({ qrs: 110 })[4].value, '110 ms (sınırda)');
assert.equal(grade({ qrs: 119 })[4].value, '119 ms (sınırda)');
assert.equal(grade({ qrs: 120 })[4].value, '120 ms (geniş)');
assert.equal(grade({ qrs: 109 })[4].value, '109 ms (dar)');
assert.equal(grade({ pr: 200 })[3].value, '200 ms (normal)');
assert.equal(grade({ pr: 201 })[3].value, '201 ms (uzun)');
assert.equal(grade({ pr: 119 })[3].value, '119 ms (kısa)');
assert.match(rhythmCard(cond('pvc_bigeminy'), { rrSec: 0.8, lang: 'en' })[6].value, /pulse deficit/);
const html = rhythmCardHtml(nsr, { rrSec: 1, lang: 'en' });
assert.ok(html.startsWith('<div class="clin-criteria-grid" data-rhythm-card>') && html.endsWith('</div>'));
assert.equal(html.split('<div class="clin-crit-item">').length - 1, 7, 'seven items');
assert.ok(html.includes('<strong>Rate</strong><span>60/min</span>'));
for (const c of CLINICAL_CONDITIONS) assert.ok(!rhythmCardHtml(c, { rrSec: rrOf(c), lang: 'tr' }).includes(EM_DASH));

// 4. Waves: constants and availability.
assert.deepEqual(WAVES.map((w) => w.id), WAVE_IDS);
assert.deepEqual(WAVES.map((w) => w.tr), ['P', 'PR', 'QRS', 'ST-T', 'R-R']);
assert.ok(Object.isFrozen(WAVES));
for (const id of ['afib', 'afib_chb', 'mono_vt']) {
  for (const w of ['p', 'pr']) {
    const a = waveAvailability(w, cond(id));
    assert.equal(a.ok, false, `${id} ${w} unavailable`);
    assert.ok(a.reason.tr.length > 0 && a.reason.en.length > 0);
    assert.equal(spansOf(id, w).length, 0, `${id} ${w} empty`);
  }
  assert.equal(waveAvailability('qrs', cond(id)).ok, true);
}
for (const id of ['avb_3', 'avnrt', 'aflutter_2to1', 'aflutter_reverse']) {
  assert.equal(waveAvailability('pr', cond(id)).ok, false, `${id} pr`);
  assert.equal(spansOf(id, 'pr').length, 0);
  assert.equal(waveAvailability('p', cond(id)).ok, true, `${id} p`);
  assert.ok(spansOf(id, 'p').length > 0, `${id} p spans`);
}
for (const id of ['vfib', 'torsades', 'asystole']) {
  for (const w of WAVE_IDS) {
    assert.equal(waveAvailability(w, cond(id)).ok, false, `${id} ${w}`);
    assert.equal(spansOf(id, w, BIG_GEOM, 0.5).length, 0);
  }
}
const unmatched = { ...cond('aflutter_2to1'), morph: { flutter: true } };
assert.equal(waveAvailability('qrs', unmatched).ok, false, 'unmatched flutter');
assert.equal(waveSpans('qrs', { cond: unmatched, rrSec: 0.4, geom: BIG_GEOM, sampler: sampleConditionLeadMv, lead: 'II' }).length, 0);

// 5. Waves: every condition, wave and geometry.
for (const c of CLINICAL_CONDITIONS) {
  for (const w of WAVE_IDS) {
    for (const geom of GEOMS) {
      const spans = spansOf(c.id, w, geom, rrOf(c));
      const avail = waveAvailability(w, c).ok;
      assert.ok(Object.isFrozen(spans), `${c.id} ${w} frozen`);
      if (!avail) assert.equal(spans.length, 0, `${c.id} ${w} empty when unavailable`);
      const head = X0 + ((geom.sweepSec % geom.spanSec) / geom.spanSec) * USABLE_W;
      spans.forEach((s, i) => {
        const tag = `${c.id} ${w} sweep ${geom.sweepSec} span ${geom.spanSec} running ${geom.running}`;
        assert.ok(Object.isFrozen(s) && Number.isFinite(s.from) && Number.isFinite(s.to), `${tag} finite`);
        assert.ok(s.from < s.to, `${tag} from < to`);
        const xa = xForTime(s.from, geom), xb = xForTime(s.to, geom);
        assert.ok(xa !== null && xb !== null, `${tag} visible`);
        assert.ok(xa < xb && (xa > head) === (xb > head), `${tag} one side of the head`);
        if (geom.running) assert.ok(!(xa > head && xa < head + HEAD_GAP_PX) && !(xb > head && xb < head + HEAD_GAP_PX), `${tag} gap`);
        if (i > 0) assert.ok(spans[i - 1].from > s.from, `${tag} latest first`);
      });
    }
  }
  const rich = spansOf(c.id, 'qrs', BIG_GEOM, rrOf(c));
  if (waveAvailability('qrs', c).ok) assert.ok(rich.length > 0, `${c.id} has QRS spans`);
}

// 6. Waves: measured against the trace.
for (const id of ['normal_sinus', 'avb_1']) {
  const c = cond(id), rr = rrOf(c);
  for (const s of spansOf(id, 'pr')) assert.ok(Math.abs((s.to - s.from) * MS - c.pr) <= TOL_MS, `${id} PR ${((s.to - s.from) * MS).toFixed(1)} vs ${c.pr}`);
  assert.ok(spansOf(id, 'pr').length >= 4, `${id} pr count`);
  assert.ok(rr > 0);
}
for (const id of ['normal_sinus', 'rbbb', 'lbbb', 'avb_1']) {
  const c = cond(id), rr = rrOf(c);
  const rrs = spansOf(id, 'rr');
  assert.ok(rrs.length >= 4);
  for (const s of rrs) assert.ok(Math.abs((s.to - s.from) * MS - 60000 / c.hr) <= TOL_MS, `${id} R-R`);
  for (const s of spansOf(id, 'p')) {
    const peak = argmax(c, 'II', s.from, s.to, rr);
    assert.ok(peak.v > 0.05, `${id} P amplitude ${peak.v}`);
    assert.ok(Math.abs(peak.t - (s.from + s.to) / 2) <= 0.02, `${id} P peak at the span centre`);
    const wide = argmax(c, 'II', s.from - 0.04, s.to + 0.04, rr);
    assert.ok(wide.t >= s.from && wide.t <= s.to, `${id} P peak inside the P span`);
  }
  for (const s of spansOf(id, 'qrs')) {
    const r = argmax(c, 'II', s.from - 0.08, s.to + 0.08, rr);
    assert.ok(r.t >= s.from && r.t <= s.to, `${id} R peak inside the QRS span`);
  }
}
for (const id of ['normal_sinus', 'lqts', 'lqt3_scn5a', 'sqts']) {
  const c = cond(id), rr = rrOf(c);
  const spans = spansOf(id, 'stt');
  assert.ok(spans.length >= 3, `${id} stt count`);
  for (const s of spans) {
    const t = argmax(c, 'II', s.from, s.to + 0.2, rr);
    assert.ok(t.t >= s.from && t.t <= s.to, `${id} T peak ${t.t.toFixed(3)} inside ${s.from.toFixed(3)}..${s.to.toFixed(3)}`);
  }
}
const sttMs = (id) => { const s = spansOf(id, 'stt'); return (s[1].to - s[1].from) * MS; };
assert.ok(sttMs('lqts') > sttMs('normal_sinus') && sttMs('normal_sinus') > sttMs('sqts'), 'ST-T length follows the repolarisation');
const mob2 = cond('mobitz_2');
assert.ok(spansOf('mobitz_2', 'pr').length < spansOf('mobitz_2', 'p').length, `mobitz_2: ${spansOf('mobitz_2', 'pr').length} pr vs ${spansOf('mobitz_2', 'p').length} p`);
assert.ok(mob2.morph.mobitz2);

// 7. PVC phases come from the ladder events, never from constants.
{
  const c = cond('pvc_bigeminy'), rr = rrOf(c);
  const ladder = buildSimLadder(c, { rrSec: rr, fromSec: 0, toSec: BIG_GEOM.sweepSec });
  const ectopic = ladder.ventricular.filter((v) => v.origin === 'ectopic');
  const qrs = spansOf('pvc_bigeminy', 'qrs');
  const wide = qrs.filter((s) => (s.to - s.from) * MS > 120);
  assert.ok(wide.length >= 2 && ectopic.length >= 2);
  for (const s of wide) {
    const centre = (s.from + s.to) / 2;
    assert.ok(ectopic.some((v) => Math.abs(v.t - centre) < 0.002), 'PVC span centred on a ladder ectopic event');
    assert.ok(Math.abs((s.to - s.from) * MS - 0.18 * rr * MS) <= TOL_MS, 'ectopic QRS half width 0.09');
  }
  const narrow = qrs.filter((s) => (s.to - s.from) * MS <= 120);
  assert.ok(narrow.length >= 2 && narrow.every((s) => Math.abs((s.to - s.from) * MS - 0.08 * rr * MS) <= TOL_MS), 'sinus beats use 0.04');
  assert.ok(spansOf('pvc_bigeminy', 'p').length < qrs.length, 'no P before a PVC');
}

// 8. Notes.
const sample = { from: 1, to: 1.16 };
assert.equal(waveNote('pr', sample, { cond: nsr, lang: 'tr' }), 'PR · 160 ms');
assert.equal(waveNote('rr', { from: 1, to: 1.6 }, { cond: nsr, lang: 'tr' }), 'R-R · 600 ms · 100/dk');
assert.equal(waveNote('rr', { from: 1, to: 1.6 }, { cond: nsr, lang: 'en' }), 'R-R · 600 ms · 100/min');
assert.equal(waveNote('qrs', sample, { cond: nsr, lang: 'tr' }), 'QRS · monitör değeri 88 ms (çizim genişliği şematiktir)');
assert.match(waveNote('qrs', sample, { cond: nsr, lang: 'en' }), /monitor value 88 ms/);
for (const w of ['p', 'stt']) assert.ok(!/\d+ ms/.test(waveNote(w, sample, { cond: nsr, lang: 'en' })), `${w} note has no drawn ms`);
assert.ok(waveNote('p', sample, { cond: cond('aflutter_2to1'), lang: 'en' }).includes('F wave'));
assert.ok(waveNote('p', sample, { cond: cond('aflutter_2to1'), lang: 'tr' }).includes('F dalgası'));
assert.ok(waveNote('p', sample, { cond: nsr, lang: 'tr' }).length > 10 && waveNote('stt', sample, { cond: nsr, lang: 'en' }).length > 10);
assert.match(waveNote('p', null, { cond: nsr, lang: 'tr' }), /Akışı sürdür/, 'no span: tells the user what to do');
assert.match(waveNote('p', null, { cond: nsr, lang: 'en' }), /Resume the sweep/);
assert.equal(waveNote('qrs', sample, { cond: cond('pvc_bigeminy'), lang: 'tr' }), 'QRS · PVC 140 ms, sinüs vurusu dar (çizim genişliği şematiktir)');
assert.equal(rhythmCard(cond('torsades'), { lang: 'tr' }).find((f) => f.id === 'qrs').value, 'Geniş, vurudan vuruya değişir');

// 9. drawWaveMark with a fake context.
function fakeCtx() {
  const calls = [];
  const rec = (name) => (...a) => calls.push([name, ...a]);
  return { calls, save: rec('save'), restore: rec('restore'), fillRect: rec('fillRect'), beginPath: rec('beginPath'),
    moveTo: rec('moveTo'), lineTo: rec('lineTo'), stroke: rec('stroke'), fillText: rec('fillText') };
}
{
  const g = geomOf(8, 6, false), ctx = fakeCtx();
  drawWaveMark(ctx, { from: 6.5, to: 6.7 }, g, { yTop: 10, yBottom: 90, label: 'PR 200 ms' });
  const n = (name) => ctx.calls.filter((c) => c[0] === name).length;
  assert.equal(n('save'), 1);
  assert.equal(n('restore'), 1);
  assert.equal(n('fillText'), 1);
  const rect = ctx.calls.find((c) => c[0] === 'fillRect');
  assert.ok(Math.abs(rect[1] - xForTime(6.5, g)) < 1e-9 && rect[2] === 10 && rect[3] > 0 && rect[4] === 80);
  const text = ctx.calls.find((c) => c[0] === 'fillText');
  assert.ok(Math.abs(text[2] - (xForTime(6.5, g) + xForTime(6.7, g)) / 2) < 1e-9 && text[1] === 'PR 200 ms');
  for (const bad of [null, { from: 1, to: 1.2 }, { from: 7.9, to: 8.4 }]) {
    const quiet = fakeCtx();
    drawWaveMark(quiet, bad, g, { yTop: 0, yBottom: 10, label: 'x' });
    assert.equal(quiet.calls.length, 0, 'nothing drawn for a null or off-screen span');
  }
}

// 10. Buttons html.
{
  const base = { cond: nsr, lang: 'tr', blind: false, mode: 'simulator', activeId: 'qrs', note: '' };
  assert.equal(waveButtonsHtml({ ...base, blind: true }), '');
  assert.equal(waveButtonsHtml({ ...base, mode: '12lead' }), '');
  const h = waveButtonsHtml(base);
  assert.ok(h.startsWith('<div class="clin-toolbar-group" role="group" aria-label="Dalgaya git">'));
  assert.equal(h.split('data-wave-jump=').length - 1, 5);
  assert.ok(h.includes('<button type="button" class="clin-lead-pill active" data-wave-jump="qrs" aria-pressed="true">QRS</button>'));
  assert.ok(h.includes('<button type="button" class="clin-lead-pill" data-wave-jump="p" aria-pressed="false">P</button>'));
  assert.ok(!h.includes('disabled'));
  assert.ok(h.endsWith('<p id="clin-wave-note" class="clin-mi-note" aria-live="polite"></p>'));
  assert.ok(waveButtonsHtml({ ...base, lang: 'en' }).includes('aria-label="Jump to wave"'));
  const withNote = waveButtonsHtml({ ...base, note: 'a <b> & "c"' });
  assert.ok(withNote.includes('>a &lt;b&gt; &amp; &quot;c&quot;</p>'));
  const af = waveButtonsHtml({ ...base, cond: cond('afib') });
  assert.equal(af.split(' disabled ').length - 1, 2, 'p and pr disabled in AF');
  assert.ok(/data-wave-jump="p" aria-pressed="false" disabled title="[^"]+"/.test(af));
  assert.ok(af.includes('>Atriyal fibrilasyonda ayırt edilen P dalgası yok</p>'), 'first unavailable reason shown as the note');
  assert.ok(waveButtonsHtml({ ...base, cond: cond('afib'), note: 'özel' }).includes('>özel</p>'));
  assert.equal(waveButtonsHtml({ ...base, cond: cond('vfib') }).split(' disabled ').length - 1, 5);
}

// 11. Source hygiene.
for (const file of ['ecg-rhythm-card.js', 'ecg-wave-jump.js']) {
  const src = readFileSync(new URL(`../src/ecg/${file}`, import.meta.url), 'utf8');
  assert.ok(!src.includes(EM_DASH), `${file} has no em dash`);
  assert.ok(!src.includes('console.log'), `${file} has no console.log`);
  assert.ok(!/from '\.\.\/eps|clinical-ecg-simulator/.test(src.replace(/^\/\/.*$/gm, '')), `${file} imports neither eps nor the simulator`);
}
// PR over the slider range: the wave reading equals the drawn PR, and the card says so when it differs from the label.
const FROZEN = { sweepSec: 14, spanSec: 6, x0: 44, usableW: 704, running: false };
const readingAt = (c, id, hr) => waveSpans(id, { cond: c, rrSec: 60 / hr, geom: FROZEN, sampler: sampleConditionLeadMv, lead: 'II' });
const prField = (c, hr) => rhythmCard(c, { rrSec: 60 / hr, lang: 'tr' }).find((f) => f.id === 'pr').value;
for (const id of ['normal_sinus', 'avb_1', 'wpw']) {
  for (const hr of [40, 72, 120, 150, 210]) {
    const c = cond(id), read = Math.round((readingAt(c, 'pr', hr)[0].to - readingAt(c, 'pr', hr)[0].from) * 1000);
    assert.ok(Math.abs(read - drawnPrMs(c, 60 / hr)) <= 1, `${id} ${hr}: ${read} vs ${drawnPrMs(c, 60 / hr)}`);
    assert.equal(prField(c, hr).includes(`çizim ${drawnPrMs(c, 60 / hr)} ms`), c.pr - read > 5, `${id} ${hr}: ${prField(c, hr)}`);
  }
}
assert.equal(prField(cond('mat'), 115), 'Vurudan vuruya değişir');
// WPW: the QRS band starts at the delta wave onset, where the PR ends.
const wpwC = cond('wpw'), prEnds = readingAt(wpwC, 'pr', 76).map((x) => x.to);
assert.ok(readingAt(wpwC, 'qrs', 76).some((x) => prEnds.some((t) => Math.abs(t - x.from) < 0.002)), 'WPW QRS starts where the PR ends');
// MI stages keep their spans: the staged condition is measured, not the base one.
for (const stage of ['hyperacute', 'subacute', 'chronic']) {
  const c = applyMiStage(cond('anterior_stemi'), stage);
  for (const id of ['p', 'pr', 'qrs', 'stt', 'rr']) assert.ok(readingAt(c, id, c.hr).length > 2, `${stage} ${id}`);
}
assert.ok(!waveButtonsHtml({ cond: cond('afib'), lang: 'tr', blind: false, mode: 'simulator', activeId: null, note: '' }).includes('undefined'));

console.log('ecg-rhythm-card tests passed');
