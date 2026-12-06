// Pacing site on the strips: the channel carrying the stimulus (S) is named
// in the header and marked under its label, in both languages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paceChannels, paceNote, drawPaceMark, drawStripHeader } from '../../src/eps/ep-pace-site.js';
import { drawEgm } from '../../src/eps/ep-egm.js';
import { EP_RECORDING_IDS, epRecording } from '../../src/eps/ep-cases.js';
import { simulate } from '../../src/eps/ep-maneuver-sim.js';
import { withStimArtifacts } from '../../src/eps/ep-waveform.js';
import { createLiveHeart, LIVE_CHANNELS } from '../../src/eps/ep-live-model.js';
import { WCT_EXAMPLES, wctRecording } from '../../src/eps/wct-entrain-recordings.js';
import { inferLadderEvents } from '../../src/eps/ep-ladder.js';

const source = readFileSync(new URL('../../src/eps/ep-pace-site.js', import.meta.url), 'utf8');
assert.ok(!source.includes(String.fromCharCode(0x2014)), 'no em dash');

// Every recording paces from at most one channel, and only a recording with a stimulus gets a note.
for (const id of EP_RECORDING_IDS) {
  const r = epRecording(id);
  const ids = paceChannels(r);
  assert.ok(ids.length <= 1, `${id}: one pacing channel`);
  for (const lang of ['tr', 'en']) assert.equal(Boolean(paceNote(r, lang)), ids.length > 0, `${id} ${lang}: note iff stimulus`);
}
assert.deepEqual(paceChannels(epRecording('avnrt-ah-jump')), ['hra'], 'AH jump strip paces from HRA');
assert.equal(paceNote(epRecording('avnrt-ah-jump'), 'tr'), 'Uyarı: HRA');
assert.equal(paceNote(epRecording('avnrt-ah-jump'), 'en'), 'Pacing: HRA');
assert.equal(paceNote(epRecording('cti-cs-pacing-before'), 'tr'), 'Uyarı: CS 9-10');
assert.equal(paceNote(epRecording('cti-lowlat-pacing-after'), 'en'), 'Pacing: Halo 1-2');
assert.equal(paceNote(epRecording('avnrt-typ-hispvc'), 'tr'), 'Uyarı: RV', 'His-refractory PVC from the RV catheter');
assert.equal(paceNote(epRecording('sinus'), 'tr'), '', 'no stimulus, no note');
assert.deepEqual(paceChannels(null), []);
// Para-Hisian pacing is drawn on the rv row but delivered at the His region: the note says so.
assert.equal(paceNote(epRecording('avnrt-typ-parahis'), 'tr'), 'Uyarı: RV (para-Hisian)');
assert.equal(paceNote(epRecording('ph-parahis-rva'), 'en'), 'Pacing: RV (para-Hisian)');
for (const output of ['standard', 'pure-his']) {
  const sim = simulate({ caseId: 'avnrt-typical', maneuver: 'para-his', output });
  assert.equal(paceNote(sim, 'tr'), 'Uyarı: RV (para-Hisian)', `simulated para-Hisian ${output}: site named`);
}
assert.equal(paceNote(simulate({ caseId: 'avnrt-typical', maneuver: 'his-pvc' }), 'en'), 'Pacing: RV', 'simulated His-refractory PVC');
// Far-field stimulus artifacts do not count as a pacing site; channel label overrides are used.
const fake = { events: { rv: [{ type: 'S', t: 10, far: true }], 'cs-12': [{ type: 'S', t: 10, stim: 'far' }], 'abl-d': [{ type: 'S', t: 10 }] }, channelLabels: { 'abl-d': 'ABL TA lat' } };
assert.deepEqual(paceChannels(fake), ['abl-d']);
assert.equal(paceNote(fake, 'en'), 'Pacing: ABL TA lat');

// WCT entrainment recordings also pace from at most one channel (e.g. ABL d only, not ABL p).
for (const [id] of WCT_EXAMPLES) {
  const r = wctRecording(id);
  assert.ok(paceChannels(r).length <= 1, `wct ${id}: at most one pacing channel`);
}
assert.deepEqual(paceChannels(wctRecording('scar-vt-entrain')), ['abl-d'], 'scar VT entrainment paces from ABL d only');
assert.equal(paceNote(wctRecording('scar-vt-entrain'), 'en'), 'Pacing: ABL d');

// Live recording with stimulus artifacts across all channels still reports only the paced channel.
{
  const heart = createLiveHeart('avnrt-typical');
  heart.advanceTo(2000);
  heart.stimulate([{ t: 2200, site: 'hra' }, { t: 2800, site: 'hra' }]);
  heart.advanceTo(3500);
  const events = withStimArtifacts(heart.events(1800, 3500), LIVE_CHANNELS);
  const rec = { id: 'live', channels: LIVE_CHANNELS, windowMs: 1700, t0: 1800, events };
  assert.deepEqual(paceChannels(rec), ['hra'], 'live HRA pacing with far-field artifacts reports only HRA');
  assert.equal(paceNote(rec, 'en'), 'Pacing: HRA');
  assert.equal(paceNote(rec, 'tr'), 'Uyarı: HRA');
  // Ladder inference also ignores far-field S on RV when pacing from HRA.
  const inferred = inferLadderEvents(events, { mechanism: 'avnrt-typical' });
  assert.ok(inferred.rv.filter((e) => e.type === 'V' && !e.far).every((v) => v.origin !== 'rv'), 'far-field S on RV does not tag conducted beats as RV paced');
}

// Drawing: the word under the label on a tall row, a mark on a short one; header carries the note.
const recorder = () => {
  const out = { text: [], fills: 0 };
  const ctx = new Proxy({}, {
    get(t, p) {
      if (p === 'fillText') return (s, x, y) => out.text.push({ s: String(s), x, y });
      if (p === 'fill') return () => { out.fills += 1; };
      if (p === 'measureText') return (s) => ({ width: String(s).length * 6 });
      return p in t ? t[p] : () => {};
    },
    set(t, p, v) { t[p] = v; return true; }
  });
  return { ctx, out };
};
{
  const { ctx, out } = recorder();
  drawPaceMark(ctx, 100, 40, 'tr');
  assert.deepEqual(out.text.map((t) => [t.s, t.y]), [['pace', 111]], 'TR word under the label');
  drawPaceMark(ctx, 100, 40, 'en');
  assert.equal(out.text.at(-1).s, 'pacing', 'EN word');
  drawPaceMark(ctx, 100, 18, 'tr');
  assert.equal(out.text.length, 2, 'short row: no word');
  assert.equal(out.fills, 1, 'short row: a mark instead');
}
{
  const { ctx, out } = recorder();
  drawStripHeader(ctx, epRecording('avnrt-ah-jump'), 'tr', 'AH jump', 58);
  assert.deepEqual(out.text.map((t) => t.s), ['AH jump', 'Uyarı: HRA'], 'title then note');
  assert.ok(out.text[1].x > out.text[0].x + 6 * 'AH jump'.length, 'note after the title');
  const empty = recorder();
  drawStripHeader(empty.ctx, epRecording('sinus'), 'tr', '', 58);
  assert.equal(empty.out.text.length, 0, 'nothing without title or stimulus');
}
// Through the renderer: the AH jump strip names HRA in the header and under the label.
{
  const { ctx, out } = recorder();
  const canvas = { clientWidth: 900, clientHeight: 600, width: 0, height: 0, getContext: () => ctx };
  drawEgm(canvas, epRecording('avnrt-ah-jump'), { lang: 'tr', title: 'AH jump' });
  const texts = out.text.map((t) => t.s);
  assert.ok(texts.includes('Uyarı: HRA') && texts.includes('pace'), 'renderer draws note and word');
  const hra = out.text.find((t) => t.s === 'HRA');
  const word = out.text.find((t) => t.s === 'pace');
  assert.ok(word.x === hra.x && word.y > hra.y, 'word sits under the HRA label');
}
// Live strip through the renderer with withStimArtifacts: only the paced row gets the pace word.
{
  const heart = createLiveHeart('normal');
  heart.advanceTo(2000);
  heart.stimulate([{ t: 2200, site: 'hra' }]);
  heart.advanceTo(2900);
  const raw = heart.events(1900, 2900);
  const shifted = Object.fromEntries(Object.entries(raw).map(([ch, list]) => [ch, list.map((e) => ({ ...e, t: e.t - 1900 }))]));
  const events = withStimArtifacts(shifted, LIVE_CHANNELS);
  const { ctx, out } = recorder();
  const canvas = { clientWidth: 1000, clientHeight: 600, width: 0, height: 0, getContext: () => ctx };
  drawEgm(canvas, { id: 'live', channels: LIVE_CHANNELS, windowMs: 1000, t0: 1900, events, calipers: [], markers: [] }, { lang: 'en', channels: LIVE_CHANNELS });
  const texts = out.text.map((t) => t.s);
  assert.ok(texts.includes('Pacing: HRA'), 'live header names only HRA');
  assert.equal(texts.filter((s) => s === 'pacing').length, 1, 'only one channel row gets the pacing label');
}
console.log('PASS ep-pace-site: pacing channel named in the strip header and under its label (TR/EN), one site per recording, para-Hisian site tag, far-field stimuli ignored');
