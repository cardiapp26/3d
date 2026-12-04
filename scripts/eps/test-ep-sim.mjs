// Interactive maneuver model (research/ELEKTROFIZYOLOJIK_ANATOMI_GELISTIRME_RAPORU.md,
// section 15): the learner's choice changes the recording, an invalid
// precondition never gives a diagnostic result, the same choices give the
// same recording, and every generated strip is measurable and inside its window.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIM_CASES, SIM_MANEUVERS, SIM_SITES, SIM_PARAHIS_OUTPUTS, HIS_PVC_RANGE, HIS_PVC_EARLIEST, DIFF_PACE_CASES, LV_ACCENT_MS, PVC_SCAN, PVC_SCAN_SITES, PVC_SCAN_CASES, diffPaceReading, peiReading, peiScan, simulate, simMeasures, defaultChoices, choiceKey, ANTIDROMIC_SIM_CASES, ANTIDROMIC_MANEUVERS, ANTIDROMIC_VARIANTS, ANTIDROMIC_MODELS, PAC_SITES, PAC_RANGE, PAC_MIN_READ, readPacResponse, simManeuvers, simSupports } from '../../src/eps/ep-maneuver-sim.js';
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
  for (const site of PVC_SCAN_SITES) for (let prem = PVC_SCAN.minPrem; prem <= PVC_SCAN.maxPrem; prem += PVC_SCAN.step) grid.push({ caseId, maneuver: 'pvc-scan', site, coupling: tcl - prem });
}
for (const choice of grid) {
  const r = simulate(choice);
  assert.ok(inWindow(r), `${choiceKey(r.choices)}: events inside the window`);
  for (const [label, value] of Object.entries(simMeasures(r))) assert.ok(Number.isFinite(value), `${choiceKey(r.choices)}: ${label} measured`);
  assert.ok(['valid', 'invalidCapture', 'insufficientEvidence'].includes(r.result));
  for (const lang of ['tr', 'en']) assert.ok(EP_SIM_TEXT[lang].reasons[r.reason], `${r.reason} ${lang} text`);
  assert.ok(Object.isFrozen(r) && Object.isFrozen(r.events), 'frozen recording');
}
assert.ok(grid.length > 400, `${grid.length} choice sets exercised`);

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

// PVC scan and pre-excitation index (Handbook 6.6C, Tracing 6.6c; R36): PEI = TCL - coupling of the latest RV apical PVC that advances the A.
const scan = (caseId, prem, site = 'rv-apex') => simulate({ caseId, maneuver: 'pvc-scan', site, coupling: SIM_CASES[caseId].tcl - prem });
for (const caseId of Object.keys(SIM_CASES)) for (const site of PVC_SCAN_SITES) {
  const { steps, pei } = peiScan(caseId, site);
  assert.equal(steps.length, (PVC_SCAN.maxPrem - PVC_SCAN.minPrem) / PVC_SCAN.step + 1, `${caseId} ${site}: scan from TCL-10 in 10 ms steps`);
  assert.deepEqual(steps.map((st) => st.prematurity), steps.map((_, i) => PVC_SCAN.minPrem + i * PVC_SCAN.step), `${caseId} ${site}: prematurity measured as TCL - V-S`);
  // Once the circuit is reached every earlier PVC advances it too (monotonic scan).
  const firstAdvance = steps.findIndex((st) => st.aChange > 0);
  if (firstAdvance >= 0) assert.ok(steps.slice(firstAdvance).every((st) => st.aChange > 0) && steps.slice(0, firstAdvance).every((st) => st.aChange <= 0), `${caseId} ${site}: monotonic`);
  if (pei != null) {
    const r = scan(caseId, pei, site);
    assert.equal(r.pei, pei, `${caseId} ${site}: the latest advancing PVC carries the PEI`);
    assert.equal(r.reason, site === 'lv' ? 'peiLv' : peiReading(pei));
    assert.equal(scan(caseId, pei + PVC_SCAN.step, site).reason, 'scanAdvanced', `${caseId} ${site}: earlier PVCs advance but are not the PEI`);
    assert.equal(scan(caseId, pei - PVC_SCAN.step, site).reason, 'scanNoAdvance');
  }
}
// Acceptance (WP29): left lateral pathway PEI 80-90 ms from the RV apex; AVNRT no advancement up to 120 ms.
{
  const ll = peiScan('ap-left-lateral');
  assert.ok(ll.pei >= 80 && ll.pei <= 90 && ll.pei > 75, `left lateral PEI ${ll.pei}`);
  assert.equal(scan('ap-left-lateral', ll.pei).reason, 'peiLeftFreeWall');
  assert.equal(scan('ap-left-lateral', ll.pei).feedback.hisRefractory, true, 'left lateral PEI PVC within 50 ms before the H: H in place');
  for (const caseId of ['avnrt-typical', 'avnrt-atypical']) {
    const avnrt = peiScan(caseId);
    assert.ok(avnrt.steps.filter((st) => st.prematurity <= 120).every((st) => st.aChange === 0), `${caseId}: no A advance up to 120 ms prematurity`);
    assert.ok(avnrt.pei > 120, `${caseId}: very early PVC advances the A (PEI ${avnrt.pei})`);
    const r = scan(caseId, avnrt.pei);
    assert.equal(r.reason, 'peiAvnrtRange');
    assert.equal(r.feedback.hisRefractory, false, `${caseId}: the advancing PVC reached the His before its H`);
    assert.ok(r.events['his-d'].some((e) => e.type === 'H' && e.retro), `${caseId}: retrograde His drawn`);
  }
  for (const caseId of ['ap-inf-paraseptal', 'ap-parahisian']) {
    const { pei } = peiScan(caseId);
    assert.ok(pei < 45, `${caseId}: septal PEI ${pei} below 45 ms`);
    assert.equal(scan(caseId, pei).reason, 'peiSeptal');
  }
  // The LV is near a left-sided circuit: about 50 ms less prematurity (Handbook 6.6C); the RV apex stays the PEI site.
  assert.ok(ll.pei - peiScan('ap-left-lateral', 'lv').pei >= 40, 'LV lowers the left lateral threshold');
  assert.equal(peiScan('avnrt-typical', 'lv').pei, peiScan('avnrt-typical').pei, 'LV does not bring the AVNRT circuit closer');
  for (const caseId of ['focal-at', 'focal-at-csos']) assert.equal(peiScan(caseId).pei, null, `${caseId}: a PVC never advances the AT`);
  assert.equal(PVC_SCAN_CASES['focal-at'], null);
  assert.equal(peiScan('pjrt').pei, null);
  assert.equal(scan('pjrt', 40).reason, 'scanDelayed', 'decremental pathway delays the A');
  // Handbook bands; the worked example (TCL 400, coupling 330, PEI 70) is a right anterior pathway.
  assert.deepEqual([20, 44, 45, 70, 75, 76, 120, 121].map(peiReading), ['peiSeptal', 'peiSeptal', 'peiRightFreeWall', 'peiRightFreeWall', 'peiRightFreeWall', 'peiLeftFreeWall', 'peiLeftFreeWall', 'peiAvnrtRange']);
  // Consistent with the His-refractory PVC at H-30 (prematurity HV + 30 = 75), which advances the left lateral A.
  const m75 = simMeasures(scan('ap-left-lateral', 75));
  assert.ok(m75.TCL - m75['A-A'] > 0, 'prematurity 75 advances the left lateral A, as the H-30 His-refractory PVC does');
  // Measured from the events: the advance grows 1:1 with prematurity (constant S-A) and the next V advances less than the A.
  const m90 = simMeasures(scan('ap-left-lateral', 90)), m100 = simMeasures(scan('ap-left-lateral', 100));
  assert.equal((m100.TCL - m100['A-A']) - (m90.TCL - m90['A-A']), 10);
  assert.ok(m90.TCL - m90['A-A'] > 0);
  assert.equal(defaultChoices('ap-left-lateral', 'pvc-scan').coupling, SIM_CASES['ap-left-lateral'].tcl - 10, 'scan starts at TCL-10');
}
for (const lang of ['tr', 'en']) {
  const card = EP_MANEUVERS['pvc-scan'][lang];
  for (const key of ['name', 'goal', 'precondition', 'expected', 'inference', 'pitfall']) assert.ok(card[key], `pvc-scan ${lang} ${key}`);
  assert.match(card.expected, /400.*330.*70 ms/, `${lang}: Tracing 6.6c worked example`);
  assert.match(card.inference, /75 ms.*45 ms.*R36/, `${lang}: handbook bands and Miles 1986`);
  assert.match(card.pitfall, /120 ms/, `${lang}: AVNRT caveat`);
  const t = EP_SIM_TEXT[lang];
  assert.ok(t.coupling && t.prematurity && t.feedback.aAdvanced && PVC_SCAN_SITES.every((s) => t.sites[s]));
  for (const key of ['scanNoAdvance', 'scanAdvanced', 'scanDelayed', 'peiSeptal', 'peiRightFreeWall', 'peiLeftFreeWall', 'peiAvnrtRange', 'peiLv']) assert.ok(t.reasons[key], `${lang} ${key}`);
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

// PAC during antidromic AVRT (Handbook 6.8D, Tracings 6.8d-i and 6.8d-ii; phase F48): from near the pathway's
// atrial insertion, with the septal A committed, the PAC advances the next V while the septal A is unchanged.
const pac = (timing, site = 'insertion', variant = 'av', caseId = 'ap-left-manifest') => simulate({ caseId, maneuver: 'pac-antidromic', site, timing, variant });
const pacRead = (r) => { const m = simMeasures(r); return { v: m.TCL - m['V-V'], a: m.TCL - m['A-A (His)'], m }; };
const pacGrid = [];
for (const variant of ANTIDROMIC_VARIANTS) for (const site of PAC_SITES) for (let t = PAC_RANGE.min; t <= PAC_RANGE.max; t += PAC_RANGE.step) pacGrid.push(pac(t, site, variant));
for (const r of pacGrid) {
  const key = choiceKey(r.choices);
  assert.ok(inWindow(r), `${key}: events inside the window`);
  for (const [label, value] of Object.entries(simMeasures(r))) assert.ok(Number.isFinite(value), `${key}: ${label} measured`);
  for (const lang of ['tr', 'en']) assert.ok(EP_SIM_TEXT[lang].reasons[r.reason], `${r.reason} ${lang} text`);
  assert.ok(Object.isFrozen(r) && r.circuit === 'antidromic' && r.channels.includes('rb'), `${key}: frozen antidromic strip with the RB channel`);
  const { v, a, m } = pacRead(r);
  // Retrograde His-Purkinje activation on every beat: RB and distal His before the proximal His.
  assert.ok(m['RB → H d'] > 0 && m['H d → H p'] > 0, `${key}: RB, then distal His, then proximal His`);
  // A diagnostic result needs a measured V advance; only the pathway rule makes it valid.
  if (r.result === 'valid') {
    assert.ok(v >= PAC_MIN_READ && (a === 0 || v - a >= PAC_MIN_READ), `${key}: valid only with V advanced beyond the septal A`);
    assert.equal(r.feedback.atrialCapture, true);
  }
  if (r.choices.site === 'septal' && r.feedback.atrialCapture) assert.ok(a >= v && r.result !== 'valid', `${key}: a PAC near the node advances the septal A at least as much as the V, never diagnostic`);
}
// The acceptance: V advanced, septal A unchanged, from the pathway side once the septal A is committed.
for (const variant of ANTIDROMIC_VARIANTS) for (const t of [0, 20]) {
  const r = pac(t, 'insertion', variant), { v, a, m } = pacRead(r);
  assert.deepEqual([r.result, r.reason], ['valid', 'pacSeptalFixed'], `${variant} H A+${t}: pathway proof`);
  assert.equal(a, 0, `${variant} H A+${t}: septal A unchanged (A-A (His) = TCL)`);
  assert.ok(v >= PAC_MIN_READ, `${variant} H A+${t}: next V advanced`);
  assert.equal(m.TCL, ANTIDROMIC_MODELS[variant].tcl);
  assert.deepEqual(r.feedback, { atrialCapture: true, septalFixed: true, vAdvanced: true, persists: true });
  assert.deepEqual(r.pac, { vAdvance: v, septalAdvance: 0, prematurity: r.pac.prematurity });
  // The tachycardia is reset: the cycle after the advanced V is the TCL again.
  const rv = r.events.rv.filter((e) => e.type === 'V').map((e) => e.t);
  assert.equal(rv[4] - rv[3], m.TCL, `${variant}: same cycle after the reset`);
}
// AV pathway: V advance = local prematurity; atriofascicular: the handbook's 35 ms for 70 ms (Tracing 6.8d-ii).
assert.equal(pacRead(pac(20)).v, pac(20).pac.prematurity, 'AV pathway: V advance equals the prematurity');
const af = pac(-10, 'insertion', 'atriofascicular');
assert.deepEqual([af.pac.prematurity, pacRead(af).v, pacRead(af).a], [70, 35, 0], 'atriofascicular: 70 ms premature, V 35 ms, His A unaffected');
// RV apex against the QRS: late with the AV pathway, very early with the atriofascicular one (Tracings 6.8c, 6.8d-ii).
const rvMinusQrs = (r) => r.events.rv.find((e) => e.type === 'V').t - r.events['ecg-ii'].find((e) => e.type === 'V').t;
assert.ok(rvMinusQrs(pac(20)) > rvMinusQrs(af) + 30, 'RV apex late (AV) vs very early (atriofascicular)');
assert.equal(af.antegradeApZone, 'right-free-wall');
// Invalid states, each with its own reason and never diagnostic.
const invalid = [
  [pac(75), 'invalidCapture', 'pacNoCapture'],                       // after the local A: atrium refractory
  [pac(65), 'insufficientEvidence', 'pacTooLate'],                  // V advance below the beat-to-beat wobble
  [pac(-40), 'insufficientEvidence', 'pacPathwayBlock'],            // too premature: pathway block ends the tachycardia
  [pac(-30, 'septal'), 'insufficientEvidence', 'pacSeptalAdvance'], // near the node: septal A advanced as much as the V
  [pac(10, 'septal'), 'invalidCapture', 'pacNoCapture'],            // septum already activated
  [pac(20, 'insertion', 'av', 'avnrt-typical'), 'insufficientEvidence', 'pacNotAntidromic'],
  [pac(20, 'insertion', 'av', 'ap-left-lateral'), 'insufficientEvidence', 'pacNotAntidromic'],
  [simulate({ caseId: 'ap-left-manifest', maneuver: 'his-pvc', timing: 15 }), 'insufficientEvidence', 'antidromicPacOnly']
];
for (const [r, result, reason] of invalid) assert.deepEqual([r.result, r.reason], [result, reason], `${choiceKey(r.choices)}: ${reason}`);
assert.equal(pacRead(pac(75)).v, 0, 'no capture: tachycardia unchanged');
assert.equal(pacRead(pac(-30, 'septal')).a, 30, 'septal PAC advances the septal A');
assert.equal(pac(-40).feedback.persists, false, 'pathway block terminates');
assert.ok(!pac(-40).events.rv.some((e) => e.type === 'V' && e.t > pac(-40).markers[0].t), 'no V after the blocked PAC');
assert.ok(Object.values(pac(20, 'insertion', 'av', 'avnrt-typical').events).flat().every((e) => e.type !== 'S'), 'no stimulus on a case that is not antidromic');
// The rule itself (Handbook 6.8D): V advanced with the septal A unchanged, or advanced clearly more than the septal A.
assert.deepEqual(readPacResponse({ vAdvance: 35, septalAdvance: 0 }), { result: 'valid', reason: 'pacSeptalFixed' });
assert.deepEqual(readPacResponse({ vAdvance: 31, septalAdvance: 17 }), { result: 'valid', reason: 'pacVMoreThanA' }, 'Tracing 6.8d-i: septal 17, V > 30');
assert.deepEqual(readPacResponse({ vAdvance: 30, septalAdvance: 30 }), { result: 'insufficientEvidence', reason: 'pacSeptalAdvance' });
assert.deepEqual(readPacResponse({ vAdvance: 5, septalAdvance: 0 }), { result: 'insufficientEvidence', reason: 'pacTooLate' });
// Clamped and reproducible choices; the case offers only its own maneuver.
assert.deepEqual(pac(20), pac(20), 'same choices, same recording');
assert.equal(pac(500).choices.timing, PAC_RANGE.max);
assert.equal(simulate({ caseId: 'ap-left-manifest', maneuver: 'pac-antidromic', site: 'rv-apex', variant: 'lcp-block' }).choices.site, 'insertion', 'unknown site falls back');
assert.deepEqual(simManeuvers('ap-left-manifest'), ANTIDROMIC_MANEUVERS);
assert.deepEqual(simManeuvers('avnrt-typical'), SIM_MANEUVERS);
assert.deepEqual(simManeuvers('flutter-cti'), []);
assert.ok(ANTIDROMIC_SIM_CASES.every(simSupports) && !simSupports('flutter-cti'));
assert.deepEqual([defaultChoices('ap-left-manifest').maneuver, defaultChoices('ap-left-manifest', 'his-pvc').maneuver], ['pac-antidromic', 'pac-antidromic'], 'the antidromic case defaults to its PAC');
assert.equal(defaultChoices('avnrt-typical', 'pac-antidromic').maneuver, 'his-pvc', 'no PAC offered for a narrow QRS case');
assert.equal(simulate(defaultChoices('ap-left-manifest')).result, 'valid', 'antidromic default choice is valid');
for (const lang of ['tr', 'en']) {
  const t = EP_SIM_TEXT[lang];
  assert.ok(t.maneuvers['pac-antidromic'] && PAC_SITES.every((s) => t.sites[s]) && ANTIDROMIC_VARIANTS.every((v) => t.pacVariants[v]) && t.pacTiming && t.vAdvance && t.septalAdvance);
  assert.ok(['atrialCapture', 'septalFixed', 'vAdvanced', 'antidromic'].every((k) => t.feedback[k]));
  assert.match(t.reasons.pacSeptalFixed, /6\.8d-ii/);
  assert.match(t.reasons.pacVMoreThanA, /17 ms/);
  const card = EP_MANEUVERS['pac-antidromic'][lang];
  assert.match(card.expected, /35 ms/);
  assert.match(card.inference, lang === 'tr' ? /proksimal His/ : /proximal His/);
}

// Defaults are valid starting points; text covers every control in both languages.
for (const caseId of Object.keys(SIM_CASES)) for (const maneuver of SIM_MANEUVERS) {
  assert.equal(simulate(defaultChoices(caseId, maneuver)).result, 'valid', `${caseId} ${maneuver}: default choice is valid`);
}
for (const lang of ['tr', 'en']) {
  const t = EP_SIM_TEXT[lang];
  assert.ok(SIM_MANEUVERS.every((m) => t.maneuvers[m]) && SIM_SITES.every((s) => t.sites[s]) && SIM_PARAHIS_OUTPUTS.every((o) => t.outputs[o]));
}
for (const file of ['../../src/eps/ep-maneuver-sim.js', '../../src/eps/ep-antidromic-pac.js', '../../src/eps/svt-avrt-localizations.js', '../../src/eps/ep-sim-panel.js', '../../src/eps/ep-fullscreen.js', '../../src/eps/ep-activation-map.js', '../../src/eps/ep-beats.js']) {
  assert.ok(!readFileSync(new URL(file, import.meta.url), 'utf8').includes('\u2014'), `${file}: no em dash`);
}
console.log(`PASS ep-sim: ${grid.length} choice sets, reproducible state, His-refractory window, entrainment conditions, V-A-V/A-A-V, differential RV pacing, para-Hisian capture states, differential ventricular pacing (apex vs base S-A, CS os pair, LV), V extrastimulus by location (S1/S2 S-A delta), PVC scan (PEI: left lateral 80, AVNRT above 120), PAC during antidromic AVRT (${pacGrid.length} choice sets: V advanced with the septal A unchanged, atriofascicular 35 for 70, invalid states)`);
