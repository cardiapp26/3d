// EGM basics model (src/eps/egm-basics-model.js): each claim of the tab.
// A wave leaving its origin gives a unipolar QS, a passing wave rS; the
// bipolar reduces the far field but does not erase it (more with a wider
// pair) and loses the local signal for a wave crossing the pair axis; a
// high-pass filter at 30 Hz destroys the QS and the unipolar keeps it with
// a low cut-off; a lower low-pass flattens the downstroke; intervals are
// ranged (HV limits 55, 70, 100); each block case reads at its level; the
// decremental AV node has no jump on its own and a jump of 50 ms or more
// with a slow pathway.
import assert from 'node:assert/strict';
import {
  SPACINGS, HIGH_PASS, LOW_PASS, BLOCK_CASES, electrodePair, filterBeat, classifyIntervals, blockCase, ahAt, ahCurve, AVN_ERP, FAST_ERP, CURVE_VARIANTS, RRP_DELTA
} from '../../src/eps/egm-basics-model.js';
import { BASICS_TEXT } from '../../src/eps/egm-basics-text.js';
import { REFRACTORY_RANGE, SINUS_NODE_RANGE } from '../../src/eps/ep-live-maneuvers.js';

// Unipolar and bipolar.
assert.equal(electrodePair({ source: 'origin' }).morphology, 'QS', 'a focus gives a unipolar QS');
assert.equal(electrodePair({ source: 'passing' }).morphology, 'rS', 'a passing wave gives rS');
const base = electrodePair({ source: 'passing', angle: 0, spacing: 5 });
assert.ok(base.farRatio > 0 && base.farRatio < 0.1, `far field reduced but not erased (${base.farRatio})`);
assert.ok(electrodePair({ spacing: 10 }).farRatio > electrodePair({ spacing: 1 }).farRatio, 'wider pair, more far field');
assert.ok(electrodePair({ spacing: 10 }).bipolarAmp > electrodePair({ spacing: 1 }).bipolarAmp, 'wider pair, larger local signal');
assert.ok(electrodePair({ angle: 90 }).bipolarAmp < 0.01, 'across the pair axis the local bipolar signal vanishes');
assert.ok(electrodePair({ angle: 60 }).bipolarAmp < base.bipolarAmp, 'oblique wave: smaller bipolar signal');
assert.equal(SPACINGS.length, 4);

// Filters.
const wide = filterBeat({ hp: 0.05, lp: 500 }), narrow = filterBeat({ hp: 30, lp: 500 });
assert.ok(wide.qs && wide.overshoot < 0.16, 'wide unipolar band keeps the QS');
assert.ok(!narrow.qs && narrow.overshoot > 0.5, '30 Hz high-pass adds a large rebound');
assert.ok(filterBeat({ hp: 1, lp: 500 }).overshoot > wide.overshoot, 'a higher cut-off, more rebound');
assert.ok(narrow.wander < wide.wander, 'the high-pass removes baseline wander');
assert.ok(filterBeat({ hp: 0.05, lp: 40 }).slopeRatio < filterBeat({ hp: 0.05, lp: 500 }).slopeRatio, 'a low low-pass flattens the downstroke');
assert.equal(HIGH_PASS.length + LOW_PASS.length, 8);

// Intervals.
assert.deepEqual(classifyIntervals({ pa: 40, ah: 85, hv: 45 }), { pa: 'normal', ah: 'normal', hv: 'normal' });
assert.equal(classifyIntervals({ pa: 40, ah: 85, hv: 60 }).hv, 'borderline');
assert.equal(classifyIntervals({ pa: 40, ah: 85, hv: 80 }).hv, 'long');
assert.equal(classifyIntervals({ pa: 40, ah: 85, hv: 100 }).hv, 'high');
assert.equal(classifyIntervals({ pa: 40, ah: 85, hv: 30 }).hv, 'short');
assert.equal(classifyIntervals({ pa: 40, ah: 230, hv: 45 }).ah, 'long');

// Block levels.
const levels = Object.fromEntries(BLOCK_CASES.map((id) => [id, blockCase(id)]));
assert.deepEqual(Object.fromEntries(Object.entries(levels).map(([id, c]) => [id, c.level])), {
  normal: 'normal', 'nodal-first-degree': 'delay', 'wenckebach-nodal': 'nodal', 'intra-his': 'intraHis', 'mobitz2-infra': 'infraHis', 'mobitz1-infra': 'infraHis'
});
const his = (c) => c.events['his-d'];
const blocked = (c) => c.beats.find((b) => b.stop);
const near = (c, t, type) => his(c).filter((e) => e.type === type && e.t >= t - 5 && e.t <= t + 200);
// Nodal: A without H. Infra: A and H without V. Intra: H without H'.
const nodal = levels['wenckebach-nodal'], nb = blocked(nodal);
assert.equal(near(nodal, nb.a, 'H').length, 0, 'nodal block: no H');
assert.ok(nodal.beats.slice(0, 3).every((b, i, a) => !i || b.ah > a[i - 1].ah), 'Wenckebach: AH lengthens');
const infra = levels['mobitz2-infra'], ib = blocked(infra);
assert.equal(near(infra, ib.a, 'H').length, 1, 'infra-His block: H seen');
assert.equal(ib.v, null, 'infra-His block: no V');
assert.ok(infra.wide, 'wide QRS in the infra-His cases');
const m1 = levels['mobitz1-infra'];
assert.ok(m1.beats.slice(0, 3).every((b, i, a) => !i || b.hv > a[i - 1].hv) && m1.level === 'infraHis', 'Mobitz 1 pattern with HV lengthening reads infra-His');
const intra = levels['intra-his'], xb = blocked(intra);
assert.equal(near(intra, xb.a, 'H').length, 1, 'intra-His block: only the first potential');
assert.equal(intra.beats[0].split, true);
assert.equal(near(intra, intra.beats[0].a, 'H').length, 2, 'conducted beats: split His');
assert.ok(levels.normal.beats.every((b) => !b.stop && b.v != null), 'normal: every beat conducts');

// Decremental AV node.
const plain = ahCurve({ dual: false }), dual = ahCurve({ dual: true });
assert.ok(plain.jump < 40, `no jump on its own (${plain.jump})`);
assert.ok(dual.jump >= 50 && dual.jumpAt === FAST_ERP - 10, `jump with a slow pathway (${dual.jump} at ${dual.jumpAt})`);
assert.ok(ahAt(300, {}).ah > ahAt(500, {}).ah, 'earlier A2, longer AH');
assert.equal(ahAt(AVN_ERP - 10, {}).ah, null, 'below the node ERP: no conduction');
assert.equal(ahAt(300, { dual: true }).pathway, 'slow');
assert.equal(ahAt(400, { dual: true }).pathway, 'fast');
// Handbook ch. 2 (p. 39-41): RRP > FRP > ERP on the node; ERP = FRP and no RRP without decrement.
for (const v of ['single', 'dual', 'small-gap', 'triple']) {
  const c = ahCurve({ variant: v });
  assert.ok(c.rrp > c.frp && c.frp > c.erp, `${v}: RRP ${c.rrp} > FRP ${c.frp} > ERP ${c.erp}`);
  assert.equal(c.frp, Math.min(...c.points.filter((p) => p.h1h2 != null).map((p) => p.h1h2)), `${v}: FRP is the shortest H1H2`);
  const atRrp = c.points.find((p) => p.a1a2 === c.rrp), above = c.points.find((p) => p.a1a2 === c.rrp + 10);
  assert.ok(atRrp.ah - c.a1h1 >= RRP_DELTA && above.ah - c.a1h1 < RRP_DELTA, `${v}: RRP is the first departure`);
  assert.equal(c.points.find((p) => p.a1a2 === c.erp - 10).ah, null, `${v}: nothing conducts below the ERP`);
}
const nondec = ahCurve({ variant: 'nondecremental' });
assert.equal(nondec.erp, nondec.frp, 'non-decremental: ERP = FRP');
assert.equal(nondec.rrp, null, 'non-decremental: no RRP');
assert.ok(nondec.points.every((p) => p.h1h2 == null || p.h1h2 === p.a1a2), 'non-decremental: H1H2 on the line of identity');
// Handbook ch. 4 (p. 73): two limbs without a 50 ms jump, two discontinuities with three pathways, SP ERP shorter than FP ERP.
const gap = ahCurve({ variant: 'small-gap' });
assert.ok(gap.discontinuities.length === 1 && gap.jump >= 30 && gap.jump < 50, `small gap: two limbs, jump ${gap.jump}`);
assert.equal(ahCurve({ variant: 'triple' }).discontinuities.length, 2, 'three pathways: two discontinuities');
assert.equal(ahCurve({ variant: 'single' }).discontinuities.length, 0);
assert.ok(dual.erp < dual.fastErp, 'slow pathway ERP shorter than the fast pathway ERP');
assert.deepEqual([...CURVE_VARIANTS], ['single', 'dual', 'small-gap', 'triple', 'nondecremental']);

// Texts in both languages.
for (const lang of ['tr', 'en']) {
  const t = BASICS_TEXT[lang];
  for (const id of BLOCK_CASES) assert.ok(t.block.cases[id], `${lang} case ${id}`);
  for (const level of ['normal', 'delay', 'nodal', 'intraHis', 'infraHis']) assert.equal(t.block.levels[level].length, 2, `${lang} ${level}`);
  for (const id of ['hra', 'his', 'cs', 'rv']) assert.ok(t.catheters.items[id].lines.length >= 3, `${lang} ${id}`);
  // Handbook ch. 1-2: catheter design, His p/d reading, HBE < 30 ms, HRA 30 ms after the His A, ionic basis.
  const cat = JSON.stringify(t.catheters.items);
  for (const re of [/2-8-2/, /2-2-2/, /5-5-5/, /30 ms/, /4 mm/]) assert.match(cat, re, `${lang}: catheter cards ${re}`);
  for (const v of CURVE_VARIANTS) assert.ok(t.decremental.variants[v], `${lang} variant ${v}`);
  for (const k of ['erp', 'frp', 'rrp', 'fastErp', 'discontinuities']) assert.ok(t.decremental.chips[k], `${lang} chip ${k}`);
  assert.match(t.decremental.ionNote, lang === 'tr' ? /kalsiyum/ : /calcium/);
  assert.match(t.decremental.refractoryNote, /H1H2/);
  for (const k of ['title', 'toggle', 'his', 'transition', 'entrance', 'note']) assert.ok(t.catheters.koch[k], `${lang} koch ${k}`);
  for (const k of ['short', 'normal', 'long', 'borderline', 'high']) assert.ok(t.intervals.states[k]);
  // Handbook ch. 9 p. 236: the normal-values card lists the same ranges the live laboratory grades against,
  // with the "expectation, not a cutoff" caveat and the drive-cycle dependence (600 and 400 ms).
  for (const [k, [lo, hi]] of Object.entries(REFRACTORY_RANGE)) assert.match(t.intervals.reference, new RegExp(`${lo}-${hi} ms`), `${lang}: ${k} range on the card`);
  const s = SINUS_NODE_RANGE, sec = (ms) => String(ms / 1000).replace('.', lang === 'tr' ? ',' : '.');
  for (const re of [`SNRT < ${sec(s.snrt)} s`, `CSNRT < ${s.csnrt} ms`, `TRT < ${sec(s.trt)} s`, `SACT ${s.sact.join('-')} ms`, 'HBE', 'QRS < 100']) assert.ok(t.intervals.reference.includes(re), `${lang}: ${re}`);
  assert.match(t.intervals.caveat, lang === 'tr' ? /kesim değil, beklentidir/ : /an expectation, not a cutoff/);
  assert.match(t.intervals.caveat, lang === 'tr' ? /anestezik/ : /anaesthetic/);
  assert.match(t.intervals.caveat, /600 (ve|and) 400 ms/);
}
console.log('PASS egm-basics: unipolar QS vs rS, bipolar far field reduced not erased and lost across the axis, filter band (QS kept, 30 Hz rebound, baseline, downstroke), interval ranges and HV limits, six block cases at their level, decremental AH and the jump with a slow pathway, TR/EN texts');
