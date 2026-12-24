// SA-VA workbench (src/eps/sava-*.js) and the SVT maneuver laboratory.
import assert from 'node:assert/strict';
import { SAVA_CASES, SAVA_CASE_IDS, CUTOFFS, pacingCheck, savaMeasure, savaCriteria, savaVerdict, savaPitfalls, savaTimeline } from '../../src/eps/sava-model.js';
import { SAVA_TEXT } from '../../src/eps/sava-text.js';
import { createSvtManeuverLab } from '../../src/eps/svt-maneuver-lab.js';
import { createSvtDxPanel } from '../../src/eps/svt-dx-panel.js';
import { makeDoc, walk } from './mini-dom.mjs';

// Published cut-offs (Michaud 2001; González-Torrecilla 2006 and 2011).
assert.deepEqual({ ...CUTOFFS }, { saVa: 85, ppi: 115, cppi: 110, longVa: 100, saVaLong: 110, saVaSeptal: 50 });
assert.equal(pacingCheck(360, 340).status, 'ok');
assert.equal(pacingCheck(360, 355).status, 'tooSlow');
assert.equal(pacingCheck(360, 310).status, 'tooFast');

const at = (id, faster) => savaMeasure(id, SAVA_CASES[id].tcl - faster);
// In the 10-40 ms window every case gets the right answer except the two teaching traps.
for (const id of SAVA_CASE_IDS) {
  const m = at(id, 20);
  assert.equal(m.saVa, m.sa - m.va);
  assert.equal(m.ppi, m.tcl + m.ppiTcl);
  assert.equal(m.cppiTcl, m.ppiTcl - m.deltaAh);
  assert.equal(savaVerdict(m), SAVA_CASES[id].truth, `${id} at 20 ms faster`);
}
// AVNRT: SA-VA > 85 and PPI-TCL > 115; septal ORT: both below.
assert.ok(at('avnrtTypical', 20).saVa > 85 && at('avnrtTypical', 20).ppiTcl > 115);
assert.ok(at('ortSeptal', 20).saVa <= 85 && at('ortSeptal', 20).ppiTcl <= 115);
// Long VA: atypical AVNRT SA-VA > 110, septal pathway (PJRT at the TCL) < 50, left lateral between.
assert.ok(at('avnrtAtypical', 20).saVa > 110);
assert.equal(savaCriteria(at('pjrt', 10)).at(-1).says, 'septal');
assert.equal(savaCriteria(at('ortLeftLateral', 20)).at(-1).says, 'freeWall');
// Trap 1: fast pacing adds AV nodal delay; the raw PPI says AVNRT, the corrected PPI says ORT.
const fast = at('ortSeptal', 55);
assert.equal(savaCriteria(fast).find((r) => r.id === 'michaudPpi').says, 'avnrt');
assert.equal(savaCriteria(fast).find((r) => r.id === 'correctedPpi').says, 'ort');
assert.ok(savaPitfalls('ortSeptal', fast).includes('avDelay') && savaPitfalls('ortSeptal', fast).includes('tooFast'));
// Trap 2: a left free wall pathway passes the 85 ms SA-VA cut-off (derived for septal pathways).
assert.ok(at('ortLeftLateral', 20).saVa > 85);
assert.ok(savaPitfalls('ortLeftLateral', at('ortLeftLateral', 20)).includes('freeWall'));
// Trap 3: decremental pathway: SA grows with the pacing rate.
assert.ok(at('pjrt', 40).sa > at('pjrt', 10).sa + 30);
// Atrial tachycardia: V-A-A-V, nothing to read.
assert.equal(at('at', 20).applicable, false);
assert.deepEqual(savaCriteria(at('at', 20)), []);
assert.equal(savaVerdict(at('at', 20)), 'at');

// Timeline: last entrained A at last stimulus + SA; return V at last stimulus + PPI.
for (const id of SAVA_CASE_IDS) {
  const pcl = SAVA_CASES[id].tcl - 20;
  const tl = savaTimeline(id, pcl);
  const stims = tl.events.filter((e) => e.kind === 'S').map((e) => e.t);
  assert.equal(stims.length, 4);
  assert.ok(stims.every((s, i) => i === 0 || s - stims[i - 1] === pcl), 'stimuli at the pacing cycle');
  assert.ok(tl.events.some((e) => e.ch === 'hra' && e.t === tl.marks.lastA), `${id} last entrained A`);
  if (SAVA_CASES[id].response === 'VAV') {
    // Sequence read on the surface QRS: in typical AVNRT the A sits inside the QRS.
    const afterA = tl.events.filter((e) => e.t > tl.marks.lastA && (e.ch === 'hra' || e.kind === 'qrs')).sort((a, b) => a.t - b.t)[0];
    assert.equal(afterA.kind, 'qrs', `${id}: V-A-V`);
    assert.ok(tl.events.some((e) => e.ch === 'rva' && e.kind === 'V' && e.t === tl.marks.ret), `${id}: return V at PPI`);
  } else {
    const after = tl.events.filter((e) => e.t > tl.marks.lastA && (e.ch === 'hra' || (e.ch === 'rva' && e.kind === 'V'))).sort((a, b) => a.t - b.t)[0];
    assert.equal(after.kind, 'A', 'AT: V-A-A-V');
  }
}

// Texts in both languages, no em dash.
for (const lang of ['tr', 'en']) {
  const t = SAVA_TEXT[lang];
  for (const id of SAVA_CASE_IDS) assert.ok(t.cases[id]);
  for (const key of ['tooSlow', 'tooFast', 'vaav', 'avDelay', 'freeWall', 'decremental', 'typicalVa']) assert.ok(t.pitfalls[key], `${lang} ${key}`);
}
assert.ok(!JSON.stringify(SAVA_TEXT).includes(String.fromCharCode(0x2014)));

// UI on a minimal DOM.
const doc = makeDoc();
const lab = createSvtManeuverLab(doc, () => 'tr');
const nodes = () => walk(lab.element);
const find = (attr, value) => nodes().find((n) => n.attributes[attr] === value);
const has = (attr) => nodes().find((n) => attr in n.attributes);
const sava = lab.tool('sava');
assert.ok(has('data-sava'), 'SA-VA tool in the lab');
find('data-sava-case', 'ortLeftLateral').listeners.click();
assert.equal(has('data-sava-verdict').attributes['data-verdict'], 'ort');
assert.ok(nodes().some((n) => n.attributes['data-sava-pitfall'] === 'freeWall'));
assert.equal(nodes().find((n) => n.attributes['data-sava-criterion'] === 'michaudSaVa').attributes['data-correct'], 'false', 'Michaud SA-VA wrong for a free wall pathway');
const slider = has('data-sava-pcl'); slider.value = '55'; slider.listeners.input();
assert.equal(has('data-sava-window').attributes['data-status'], 'tooFast');
// Measure mode hides the numbers until revealed.
has('data-sava-measure').listeners.click();
assert.ok(nodes().some((n) => /= \?/.test(n.textContent)), 'calipers show ?');
assert.equal(has('data-sava-verdict').hidden, true);
has('data-sava-reveal').listeners.click();
assert.equal(has('data-sava-verdict').hidden, false);
// Quiz.
sava.startQuiz('at');
assert.equal(has('data-sava-egm').attributes['data-case'], 'hidden');
assert.equal(has('data-sava-cases').hidden, true);
find('data-sava-answer', 'at').listeners.click();
assert.equal(sava.getState().score.right, 1);
assert.equal(has('data-sava-quiz-status').attributes['data-state'], 'single');

// Wired into the SVT algorithm tab.
const panel = createSvtDxPanel(makeDoc(), { getLang: () => 'en' });
panel.setActive(true);
assert.ok(walk(panel.element).some((n) => 'data-svt-lab' in n.attributes), 'lab on the SVT tab');
assert.ok(walk(panel.element).some((n) => n.attributes['data-svt-lab-tool'] === 'sava'));

console.log('PASS sava: Michaud / corrected PPI / long-VA criteria, AV delay, free wall and decremental traps, V-A-A-V, timeline, measure mode, quiz, SVT tab');
