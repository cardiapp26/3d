// Unit tests for Closed-Loop PV Loop & MCS Hemodynamics Studio
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { solvePvLoop, DEFAULT_PARAMS } from '../src/hemo/pvloop/pvloop-engine.js';
import {
  PVLOOP_SHELL_TEXT,
  SLIDER_DEFS,
  DRUG_GROUPS,
  DISEASE_GROUPS,
  MCS_GROUPS,
  WORKED_EXAMPLES,
  QUIZ_ITEMS
} from '../src/hemo/pvloop/pvloop-data.js';

const allDiseases = Object.fromEntries(DISEASE_GROUPS.flatMap((g) => g.items).map((d) => [d.id, d.params]));
const allDrugs = DRUG_GROUPS.flatMap((g) => g.items);
const allMcs = MCS_GROUPS.flatMap((g) => g.items);

assert.equal(SLIDER_DEFS.length, 6, '6 hemodynamic sliders');
assert.equal(allDrugs.length, 15, '15 stackable drugs');
assert.equal(Object.keys(allDiseases).length, 18, '18 disease states');
assert.equal(allMcs.length, 5, '5 MCS devices');
assert.equal(WORKED_EXAMPLES.length, 3, '3 worked examples');
assert.equal(QUIZ_ITEMS.length, 5, '5 clinical vignettes');

// Bilingual checks
for (const key of Object.keys(PVLOOP_SHELL_TEXT.tr)) {
  assert.ok(PVLOOP_SHELL_TEXT.tr[key]?.trim() && PVLOOP_SHELL_TEXT.en[key]?.trim(), `shell text ${key} bilingual`);
}
for (const item of [...SLIDER_DEFS, ...allDrugs, ...DISEASE_GROUPS.flatMap((g) => g.items), ...allMcs]) {
  const lbl = item.label || item.name;
  assert.ok(lbl?.tr?.trim() && lbl?.en?.trim(), `${item.id || item.key} bilingual`);
}

// 1. Normal resting physiology
const norm = solvePvLoop(DEFAULT_PARAMS);
assert.ok(norm.metrics.edv > 110 && norm.metrics.edv < 160, `Normal EDV physiologic: ${norm.metrics.edv}`);
assert.ok(norm.metrics.ef > 50 && norm.metrics.ef < 72, `Normal EF physiologic: ${norm.metrics.ef}`);
assert.ok(norm.metrics.co > 4.2 && norm.metrics.co < 7.0, `Normal CO physiologic: ${norm.metrics.co}`);
assert.ok(norm.metrics.pcwp < 15 && norm.metrics.rap < 10, `Normal filling pressures: PCWP ${norm.metrics.pcwp}, RAP ${norm.metrics.rap}`);
assert.equal(norm.metrics.avOpens, true, 'Normal AV opens');
assert.equal(norm.metrics.isovolumicIvc, true, 'Normal has vertical IVC');
assert.equal(norm.metrics.isovolumicIvr, true, 'Normal has vertical IVR');
assert.ok(norm.metrics.pva > norm.metrics.sw, 'PVA = SW + PE > SW');

// 2. HFrEF & HFpEF distinct pathophysiology
const hfref = solvePvLoop(allDiseases.hfref);
const hfpef = solvePvLoop(allDiseases.hfpef);
assert.ok(hfref.metrics.ef < 35 && hfref.metrics.edv > norm.metrics.edv + 30, 'HFrEF dilated with reduced EF');
assert.ok(hfpef.metrics.ef > 50 && hfpef.metrics.edp > norm.metrics.edp + 6, 'HFpEF preserved EF with high EDP');

// 3. Valvular lesions: AS gradient, MR loss of IVC, AR loss of IVR + wide pulse pressure
const as = solvePvLoop(allDiseases.as);
assert.ok(as.metrics.avMeanGrad > 40, `Severe AS mean gradient > 40 mmHg, got ${as.metrics.avMeanGrad}`);
const mr = solvePvLoop(allDiseases.mr);
assert.equal(mr.metrics.isovolumicIvc, false, 'MR abolishes vertical IVC');
assert.ok(mr.metrics.rfPct > 25 && mr.metrics.fwdSv < mr.metrics.sv, 'MR has regurgitant fraction');
const ar = solvePvLoop(allDiseases.ar);
assert.equal(ar.metrics.isovolumicIvr, false, 'AR abolishes vertical IVR');
assert.ok(ar.metrics.aoSys - ar.metrics.aoDia > 65, 'AR widens aortic pulse pressure');
assert.ok(ar.metrics.edp < 35, `AR EDP stays diastolic, got ${ar.metrics.edp}`);

// 4. Tamponade equalized high filling pressures + small LV
const tamp = solvePvLoop(allDiseases.tamponade);
assert.ok(tamp.metrics.edv < 80 && tamp.metrics.rap > 15 && tamp.metrics.pcwp > 18, 'Tamponade small LV & high RAP/PCWP');

// 5. Cardiogenic shock + MCS physics (VA-ECMO paradox vs Impella/ECPELLA unloading)
const cs = solvePvLoop(allDiseases.cardiogenic);
const csEcmo = solvePvLoop({ ...allDiseases.cardiogenic, mcs: 'va-ecmo' });
const csImp = solvePvLoop({ ...allDiseases.cardiogenic, mcs: 'impella-cp' });
const csEcpella = solvePvLoop({ ...allDiseases.cardiogenic, mcs: 'ecpella' });
const csIabp = solvePvLoop({ ...allDiseases.cardiogenic, mcs: 'iabp' });

assert.ok(csEcmo.metrics.map > cs.metrics.map + 15, 'VA-ECMO restores MAP');
assert.ok(csEcmo.metrics.edp > cs.metrics.edp + 4 && csEcmo.metrics.pcwp > cs.metrics.pcwp + 4, 'VA-ECMO paradox raises EDP & PCWP');
assert.ok(csImp.metrics.edp < cs.metrics.edp - 2 && csImp.metrics.co > cs.metrics.co, 'Impella CP unloads LV EDP and boosts CO');
assert.equal(csImp.metrics.isovolumicIvc, false, 'Impella abolishes vertical IVC (triangularization)');
assert.ok(csEcpella.metrics.edp < csEcmo.metrics.edp - 10 && csEcpella.metrics.co > csEcmo.metrics.co, 'ECPELLA vents VA-ECMO LV distension');
assert.equal(csEcpella.metrics.avOpens, false, 'ECPELLA keeps AV closed when Ao exceeds peak LV pressure');
assert.ok(csIabp.metrics.sv > cs.metrics.sv && csIabp.metrics.aoDia < cs.metrics.aoDia, 'IABP augments SV & lowers end-diastolic Ao pressure');

// No em-dash check on data file
assert.ok(!fs.readFileSync(new URL('../src/hemo/pvloop/pvloop-data.js', import.meta.url), 'utf8').includes('\u2014'), 'no em-dash in pvloop-data.js');

console.log('PASS hemo-pvloop studio: closed-loop physics, 18 diseases, 15 drugs, 5 MCS devices (VA-ECMO paradox & Impella/ECPELLA unloading), 5 vignettes');
