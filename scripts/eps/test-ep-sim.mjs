// Interactive maneuver model (research/ELEKTROFIZYOLOJIK_ANATOMI_GELISTIRME_RAPORU.md,
// section 15): the learner's choice changes the recording, an invalid
// precondition never gives a diagnostic result, the same choices give the
// same recording, and every generated strip is measurable and inside its window.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIM_CASES, SIM_MANEUVERS, SIM_SITES, SIM_PARAHIS_OUTPUTS, HIS_PVC_RANGE, HIS_PVC_EARLIEST, DIFF_PACE_CASES, LV_ACCENT_MS, diffPaceReading, simulate, simMeasures, defaultChoices, choiceKey } from '../../src/eps/ep-maneuver-sim.js';
import { EP_SIM_TEXT, EP_MANEUVERS } from '../../src/eps/ep-case-text.js';
import { V_EXTRA_LOCALIZATIONS, vExtraRecording, vExtraMeasurements } from '../../src/eps/svt-avrt-localizations.js';
import { buildLadder, inferLadderEvents } from '../../src/eps/ep-ladder.js';
import { resolveRef } from '../../src/eps/ep-cases.js';

const inWindow = (r) => Object.values(r.events).every((list) => list.every((e) => e.t >= 0 && e.t <= r.windowMs));

// Every case, maneuver and choice: finite measurements, events inside the window, known result and reason text.
const grid = [];
for (const caseId of Object.keys(SIM_CASES)) {
  const tcl = SIM_CASES[caseId].tcl;
  for (let timing = HIS_PVC_RANGE.min; timing <= HIS_PVC_RANGE.max; timing += 10) grid.push({ caseId, maneuver: 'his-pvc', timing });
  for (const site of SIM_SITES) for (const pcl of [tcl - 100, tcl - 60, tcl - 30, tcl - 10, tcl, tcl + 30]) grid.push({ caseId, maneuver: 'v-overdrive', site, pcl });
  for (const output of SIM_PARAHIS_OUTPUTS) grid.push({ caseId, maneuver: 'para-his', output });
  grid.push({ caseId, maneuver: 'diff-v-pace' });
}
for (const choice of grid) {
  const r = simulate(choice);
  assert.ok(inWindow(r), `${choiceKey(r.choices)}: events inside the window`);
  for (const [label, value] of Object.entries(simMeasures(r))) assert.ok(Number.isFinite(value), `${choiceKey(r.choices)}: ${label} measured`);
  assert.ok(['valid', 'invalidCapture', 'insufficientEvidence'].includes(r.result));
  for (const lang of ['tr', 'en']) assert.ok(EP_SIM_TEXT[lang].reasons[r.reason], `${r.reason} ${lang} text`);
  assert.ok(Object.isFrozen(r) && Object.isFrozen(r.events), 'frozen recording');
}
assert.ok(grid.length > 150, `${grid.length} choice sets exercised`);

// Reproducible state: the same choices give the same recording; a different choice changes it.
const a = simulate({ caseId: 'ap-left-lateral', maneuver: 'his-pvc', timing: 15 });
assert.deepEqual(simulate({ caseId: 'ap-left-lateral', maneuver: 'his-pvc', timing: 15 }), a, 'same choices, same recording');
assert.equal(a.id, `sim:${choiceKey(a.choices)}`);
assert.notDeepEqual(simulate({ caseId: 'ap-left-lateral', maneuver: 'his-pvc', timing: -60 }).events, a.events, 'timing changes the recording');

// His-refractory PVC: the window decides validity; only a valid PVC reads participation.
const hisPvc = (caseId, timing) => simulate({ caseId, maneuver: 'his-pvc', timing });
for (const caseId of Object.keys(SIM_CASES)) {
  // Handbook ch. 6: an RV apical PVC up to ~50 ms before the expected H cannot reach the His in time.
  for (const timing of [0, -30, HIS_PVC_EARLIEST]) {
    const r = hisPvc(caseId, timing);
    assert.equal(r.result, 'valid', `${caseId} H${timing}: His-refractory window`);
    assert.equal(r.feedback.hisRefractory, true);
    assert.equal(r.reason, hisPvc(caseId, 15).reason, `${caseId} H${timing}: same reading as after the H`);
    // The H of the target beat does not move.
    const s = resolveRef(r, { ch: 'rv', type: 'S', occ: 0 });
    assert.ok(r.events['his-d'].some((e) => e.type === 'H' && e.t - s.t === -timing), `${caseId} H${timing}: H in place`);
  }
  for (const timing of [HIS_PVC_EARLIEST - 5, -60, HIS_PVC_RANGE.min]) {
    const early = hisPvc(caseId, timing);
    assert.equal(early.result, 'insufficientEvidence', `${caseId} H${timing}: too early, His not refractory`);
    assert.equal(early.feedback.hisRefractory, false);
    assert.equal(early.reason, 'hisNotRefractory');
    // The His was reached: no H at its expected time.
    const s = resolveRef(early, { ch: 'rv', type: 'S', occ: 0 });
    assert.ok(!early.events['his-d'].some((e) => e.type === 'H' && e.t - s.t === -timing), `${caseId} H${timing}: H moved`);
  }
  assert.equal(hisPvc(caseId, 45).result, 'invalidCapture', `${caseId}: stimulus in refractory ventricle does not capture`);
  assert.equal(hisPvc(caseId, 45).feedback.capture, false);
  const valid = hisPvc(caseId, 15);
  assert.equal(valid.result, 'valid');
  const m = simMeasures(valid);
  const model = SIM_CASES[caseId];
  assert.equal(m.TCL - m['A-A'], model.pull, `${caseId}: A moves by the model's pull (${model.pull})`);
  // The committed H of the beat precedes the stimulus (His refractory).
  const s = resolveRef(valid, { ch: 'rv', type: 'S', occ: 0 });
  const priorH = valid.events['his-d'].filter((e) => e.type === 'H' && e.t <= s.t).pop();
  assert.ok(priorH && s.t - priorH.t === 15);
}
assert.equal(hisPvc('ap-left-lateral', 15).reason, 'aAdvanced');
// Handbook ch. 6: after an advanced A the next AH lengthens, so the next V advances less than the A.
for (const caseId of ['ap-left-lateral', 'ap-inf-paraseptal', 'ap-parahisian']) {
  const m = simMeasures(hisPvc(caseId, 15));
  const aAdvance = m.TCL - m['A-A'], vAdvance = m.TCL - m['V-V'];
  assert.ok(aAdvance > vAdvance && vAdvance > 0, `${caseId}: A advances ${aAdvance}, next V ${vAdvance}`);
}
assert.equal(simMeasures(hisPvc('avnrt-typical', 15))['V-V'], SIM_CASES['avnrt-typical'].tcl, 'no advance, no compensation');
assert.equal(hisPvc('ap-left-lateral', -30).reason, 'aAdvanced', 'book plan: -30 ms advances the A over the pathway');
assert.equal(hisPvc('avnrt-typical', -30).reason, 'aUnchanged', 'book plan: -30 ms leaves AVNRT unchanged');
assert.equal(hisPvc('avnrt-typical', -60).result, 'insufficientEvidence');
assert.equal(hisPvc('avnrt-typical', 15).reason, 'aUnchanged');
assert.equal(hisPvc('pjrt', 15).reason, 'aDelayed', 'decremental pathway delays the A');
assert.equal(hisPvc('focal-at', 15).reason, 'aUnchanged');

// Ventricular overdrive: not faster or too fast is not diagnostic; V-A-V vs A-A-V by mechanism; differential RV pacing.
const vop = (caseId, pcl, site = 'rv-apex') => simulate({ caseId, maneuver: 'v-overdrive', pcl, site });
for (const caseId of Object.keys(SIM_CASES)) {
  const tcl = SIM_CASES[caseId].tcl;
  assert.equal(vop(caseId, tcl + 20).result, 'insufficientEvidence', `${caseId}: slower than TCL`);
  assert.equal(vop(caseId, tcl + 20).feedback.entrained, false);
  assert.equal(vop(caseId, tcl - 100).reason, 'terminated', `${caseId}: too fast terminates`);
  assert.equal(vop(caseId, tcl - 30).result, 'valid');
  assert.equal(vop(caseId, tcl - 30).feedback.entrained, true);
}
assert.equal(vop('focal-at', 370).reason, 'AAV', 'focal AT: A-A-V');
assert.equal(vop('avnrt-typical', 330).reason, 'VAV');
const ppiTcl = (caseId, site) => { const m = simMeasures(vop(caseId, SIM_CASES[caseId].tcl - 30, site)); return m.PPI - m.TCL; };
assert.equal(ppiTcl('avnrt-typical', 'rv-apex'), 150, 'PPI-TCL measured from the events');
assert.ok(ppiTcl('avnrt-typical', 'rv-base') - ppiTcl('avnrt-typical', 'rv-apex') > 30, 'AVNRT: base farther from the circuit than apex');
assert.ok(ppiTcl('ap-inf-paraseptal', 'rv-base') < ppiTcl('ap-inf-paraseptal', 'rv-apex'), 'septal pathway: base closer');
const saVa = (caseId) => { const m = simMeasures(vop(caseId, SIM_CASES[caseId].tcl - 30)); return m.SA - m.VA; };
assert.ok(saVa('avnrt-typical') > 85 && saVa('ap-inf-paraseptal') < 85, 'SA-VA contrast (R12 teaching values)');
// No PPI without entrainment.
assert.ok(!('PPI' in simMeasures(vop('avnrt-typical', 400))), 'no PPI when pacing is not faster');

// Para-Hisian: nodal / extranodal by case; direct A capture and pure His capture are not diagnostic.
const ph = (caseId, output) => simulate({ caseId, maneuver: 'para-his', output });
assert.equal(ph('ap-parahisian', 'standard').reason, 'extranodal');
assert.equal(ph('avnrt-typical', 'standard').reason, 'nodal');
{
  const m = simMeasures(ph('avnrt-typical', 'standard'));
  assert.ok(m['S-A (RV)'] - m['S-A (His+RV)'] >= 50, 'nodal: S-A lengthens by at least 50 ms');
  assert.ok(m['S-RVA (RV)'] > m['S-RVA (His+RV)'], 'RV apex late without His capture');
  assert.ok(ph('avnrt-typical', 'standard').channels.includes('rva'), 'para-Hisian shows the RV apex channel');
}
assert.equal(ph('pjrt', 'standard').reason, 'nodal', 'decremental pathway masked by nodal conduction');
assert.equal(ph('ap-left-lateral', 'standard').reason, 'nodal', 'far left pathway masked');
assert.match(EP_SIM_TEXT.tr.reasons.nodal, /maskelenebilir/);
for (const caseId of Object.keys(SIM_CASES)) {
  assert.equal(ph(caseId, 'direct-a').result, 'invalidCapture');
  assert.equal(ph(caseId, 'pure-his').result, 'insufficientEvidence');
  const m = simMeasures(ph(caseId, 'standard'));
  if (ph(caseId, 'standard').reason === 'nodal') assert.ok(m['S-A (RV)'] > m['S-A (His+RV)']);
  else assert.equal(m['S-A (RV)'], m['S-A (His+RV)']);
}

// Differential ventricular pacing in sinus (Handbook 5.6A-C, Tracing 5.6): one beat each from RV apex, RV base and LV.
const dvp = (caseId) => simulate({ caseId, maneuver: 'diff-v-pace' });
const aOrder = (r, beat) => Object.entries(r.events).flatMap(([ch, list]) => list.filter((e) => e.type === 'A').slice(beat, beat + 1).map((e) => [ch, e.t]))
  .sort((x, y) => x[1] - y[1] || x[0].localeCompare(y[0])).map(([ch]) => ch);
for (const caseId of Object.keys(SIM_CASES)) {
  const r = dvp(caseId), m = simMeasures(r);
  assert.ok(DIFF_PACE_CASES[caseId], `${caseId}: differential pacing model`);
  assert.equal(r.result, 'valid');
  assert.equal(r.feedback.sameSequence, true);
  assert.deepEqual(aOrder(r, 1), aOrder(r, 0), `${caseId}: base keeps the apical retrograde sequence`);
  assert.deepEqual(aOrder(r, 2), aOrder(r, 0), `${caseId}: LV keeps the apical retrograde sequence`);
  assert.deepEqual([m['S-A apex'], m['S-A base'], m['S-A LV']], [DIFF_PACE_CASES[caseId].sa['rv-apex'], DIFF_PACE_CASES[caseId].sa['rv-base'], DIFF_PACE_CASES[caseId].sa.lv], `${caseId}: S-A measured from the events`);
  assert.equal(r.reason, diffPaceReading({ 'rv-apex': m['S-A apex'], 'rv-base': m['S-A base'], lv: m['S-A LV'] }), `${caseId}: reading follows the measured S-A`);
}
// Without a pathway the base stimulus must reach the apex first: base S-A longer.
for (const caseId of ['avnrt-typical', 'avnrt-atypical', 'focal-at']) {
  const m = simMeasures(dvp(caseId));
  assert.ok(m['S-A base'] > m['S-A apex'], `${caseId}: base S-A longer than apex`);
  assert.equal(dvp(caseId).reason, 'diffNodal');
}
// Tracing 5.6: right posterior (inferior paraseptal) pathway, proximal CS earliest, S-A 140 ms from the apex, 100 ms from the base.
{
  const m = simMeasures(dvp('ap-inf-paraseptal'));
  assert.equal(m['S-A apex'], 140); assert.equal(m['S-A base'], 100);
  assert.equal(dvp('ap-inf-paraseptal').calipers[0].row, 'cs-910', 'S-A to the proximal CS A');
}
// Acceptance (WP23c): two substrates with the earliest A at the CS os and the same sequence are separated only by apex vs base S-A.
{
  const nodal = dvp('avnrt-atypical'), pathway = dvp('ap-inf-paraseptal');
  assert.equal(aOrder(nodal, 0)[0], 'cs-910'); assert.equal(aOrder(pathway, 0)[0], 'cs-910');
  assert.deepEqual(aOrder(nodal, 0), aOrder(pathway, 0), 'same retrograde sequence from the RV apex');
  const delta = (r) => { const m = simMeasures(r); return m['S-A base'] - m['S-A apex']; };
  assert.ok(delta(nodal) > 0 && delta(pathway) <= 0, `apex vs base S-A: node +${delta(nodal)}, pathway ${delta(pathway)}`);
  assert.equal(nodal.reason, 'diffNodal'); assert.equal(pathway.reason, 'diffPathway');
}
// LV pacing accentuates a left pathway; RV base and apex differ little for it.
{
  const m = simMeasures(dvp('ap-left-lateral'));
  assert.ok(m['S-A apex'] - m['S-A LV'] >= LV_ACCENT_MS && Math.abs(m['S-A base'] - m['S-A apex']) <= 10);
  assert.equal(dvp('ap-left-lateral').calipers[2].row, 'cs-12');
  assert.equal(dvp('ap-left-lateral').reason, 'diffLeftPathway');
}
for (const lang of ['tr', 'en']) {
  const card = EP_MANEUVERS['diff-v-pace'][lang];
  for (const key of ['name', 'goal', 'precondition', 'expected', 'inference', 'pitfall']) assert.ok(card[key], `diff-v-pace ${lang} ${key}`);
  assert.match(card.expected, /140.*100 ms/, `${lang}: Tracing 5.6 numbers`);
  assert.match(card.goal, /CS/, `${lang}: CS os use`);
  assert.match(card.name, lang === 'tr' ? /entrainment değil/ : /not entrainment/);
  assert.ok(EP_SIM_TEXT[lang].feedback.sameSequence);
}

// Retrograde V extrastimulus by pathway location (Handbook 5.3, Tracings 5.3a-d): S1 vs S2 S-A.
const vex = (id) => vExtraMeasurements(vExtraRecording(id));
for (const site of V_EXTRA_LOCALIZATIONS) {
  const r = vExtraRecording(site.id), m = vex(site.id);
  assert.equal(m.S1S2, site.s1s2, `${site.id}: coupling interval`);
  assert.equal(aOrder(r, 1)[0], site.earliest, `${site.id}: earliest A after S1`);
  assert.equal(aOrder(r, 2)[0], site.earliest, `${site.id}: earliest A after S2`);
  assert.ok(Object.values(r.events).every((list) => list.every((e) => e.t >= 0 && e.t <= r.windowMs)), `${site.id}: inside the window`);
  const ladder = buildLadder(inferLadderEvents(r.events, { mechanism: r.mechanism }), { until: r.windowMs });
  assert.equal(ladder.atria.length, 3, `${site.id}: one retrograde A per stimulus`);
  assert.ok(ladder.links.some((l) => l.kind === (site.origin === 'avn-fast' ? 'retro-fast' : 'ap-retro')), `${site.id}: ladder route`);
  for (const i of [0, 1]) assert.ok(site.names[i] && site.notes[i].length > 80, `${site.id}: bilingual name and note`);
  assert.ok(Object.isFrozen(site) && Object.isFrozen(r));
}
// Acceptance (WP23b): a non-decremental pathway keeps the S-A to its earliest A (delta 0); the node lengthens it.
for (const id of ['vex-left-lateral', 'vex-right-lateral', 'vex-inferior-paraseptal', 'vex-superior-paraseptal']) assert.equal(vex(id)['Delta S-A earliest'], 0, `${id}: no decrement`);
assert.ok(vex('vex-nodal')['Delta S-A earliest'] > 0 && vex('vex-nodal')['Delta S-A His'] > 0, 'node: S-A lengthens after S2');
assert.ok(vex('vex-inferior-paraseptal')['Delta S-A His'] > 0, 'posteroseptal: His A delayed after S2, more eccentric');
assert.equal(vex('vex-superior-paraseptal')['Delta S-A His'], 0, 'anteroseptal: His S-A identical after S1 and S2');
{
  // Retrograde His after S1 merges into the A after S2.
  const r = vExtraRecording('vex-superior-paraseptal');
  const his = r.events['his-d'], h = his.filter((e) => e.type === 'H'), a = his.filter((e) => e.type === 'A');
  assert.equal(h.length, 2);
  assert.ok(a[1].t - h[0].t >= 30 && a[2].t - h[1].t <= 5, 'retrograde His separate after S1, inside the A after S2');
}
assert.match(V_EXTRA_LOCALIZATIONS.find((s) => s.id === 'vex-right-lateral').notes[0], /kateterlerin yerinden oynamadığı/);
assert.match(V_EXTRA_LOCALIZATIONS.find((s) => s.id === 'vex-right-lateral').notes[1], /catheters have not moved/);
assert.match(V_EXTRA_LOCALIZATIONS.find((s) => s.id === 'vex-inferior-paraseptal').notes[1], /posterior retrograde exit.*differential ventricular pacing/);
assert.deepEqual(vExtraMeasurements(simulate({ caseId: 'pjrt', maneuver: 'diff-v-pace' })), {}, 'no V extrastimulus readout for other recordings');

// Defaults are valid starting points; text covers every control in both languages.
for (const caseId of Object.keys(SIM_CASES)) for (const maneuver of SIM_MANEUVERS) {
  assert.equal(simulate(defaultChoices(caseId, maneuver)).result, 'valid', `${caseId} ${maneuver}: default choice is valid`);
}
for (const lang of ['tr', 'en']) {
  const t = EP_SIM_TEXT[lang];
  assert.ok(SIM_MANEUVERS.every((m) => t.maneuvers[m]) && SIM_SITES.every((s) => t.sites[s]) && SIM_PARAHIS_OUTPUTS.every((o) => t.outputs[o]));
}
for (const file of ['../../src/eps/ep-maneuver-sim.js', '../../src/eps/svt-avrt-localizations.js', '../../src/eps/ep-sim-panel.js', '../../src/eps/ep-fullscreen.js', '../../src/eps/ep-activation-map.js', '../../src/eps/ep-beats.js']) {
  assert.ok(!readFileSync(new URL(file, import.meta.url), 'utf8').includes('\u2014'), `${file}: no em dash`);
}
console.log(`PASS ep-sim: ${grid.length} choice sets, reproducible state, His-refractory window, entrainment conditions, V-A-V/A-A-V, differential RV pacing, para-Hisian capture states, differential ventricular pacing (apex vs base S-A, CS os pair, LV), V extrastimulus by location (S1/S2 S-A delta)`);
