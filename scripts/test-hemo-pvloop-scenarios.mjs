// Hemodynamic example cases for the PV Loop & MCS studio: every case must be bilingual and the
// closed-loop engine must really produce the textbook shape and numbers its text promises.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { solvePvLoop } from '../src/hemo/pvloop/pvloop-engine.js';
import { DISEASE_GROUPS, DRUG_GROUPS, MCS_GROUPS } from '../src/hemo/pvloop/pvloop-data.js';
import { SCENARIO_GROUPS, SCENARIO_LIST, SCENARIO_TEXT, ALL_SCENARIOS } from '../src/hemo/pvloop/pvloop-scenarios.js';
import { composePvParams, scenarioState, scenarioGhostState } from '../src/hemo/pvloop/pvloop-compose.js';

const diseaseIds = new Set(DISEASE_GROUPS.flatMap((g) => g.items.map((d) => d.id)));
const drugIds = new Set(DRUG_GROUPS.flatMap((g) => g.items.map((d) => d.id)));
const mcsIds = new Set(MCS_GROUPS.flatMap((g) => g.items.map((d) => d.id)));
const METRIC_KEYS = new Set(['edv', 'esv', 'sv', 'fwdSv', 'ef', 'co', 'deviceLmin', 'ao', 'map', 'peakPlv', 'edp', 'pcwp', 'rap', 'avMeanGrad', 'mvMeanGrad', 'regurgVol', 'eaEes', 'pva']);

// --- Structure & bilingual text ---------------------------------------------------------------
assert.ok(SCENARIO_LIST.length >= 20, `at least 20 example cases, got ${SCENARIO_LIST.length}`);
assert.equal(new Set(SCENARIO_LIST.map((s) => s.id)).size, SCENARIO_LIST.length, 'unique case ids');
for (const key of Object.keys(SCENARIO_TEXT.tr)) {
  assert.ok(SCENARIO_TEXT.tr[key]?.trim() && SCENARIO_TEXT.en[key]?.trim(), `case shell text ${key} bilingual`);
}
for (const g of SCENARIO_GROUPS) assert.ok(g.label.tr && g.label.en, `group ${g.id} bilingual`);
for (const sc of SCENARIO_LIST) {
  for (const field of ['label', 'chip', 'summary', 'shape', 'expect']) {
    assert.ok(sc[field]?.tr?.trim() && sc[field]?.en?.trim(), `${sc.id}.${field} bilingual`);
  }
  if (sc.disease) assert.ok(diseaseIds.has(sc.disease), `${sc.id} disease ${sc.disease} exists`);
  for (const d of sc.drugs) assert.ok(drugIds.has(d), `${sc.id} drug ${d} exists`);
  if (sc.mcs) assert.ok(mcsIds.has(sc.mcs), `${sc.id} MCS ${sc.mcs} exists`);
  assert.ok(sc.metrics.length >= 4 && sc.metrics.every((k) => METRIC_KEYS.has(k)), `${sc.id} live metric keys valid`);
  const m = run(sc.id);
  for (const v of [m.edv, m.esv, m.sv, m.ef, m.co, m.map, m.edp, m.pcwp, m.rap]) {
    assert.ok(Number.isFinite(v), `${sc.id} finite metrics`);
  }
}
const src = fs.readFileSync(new URL('../src/hemo/pvloop/pvloop-scenarios.js', import.meta.url), 'utf8');
assert.ok(!src.includes('\u2014'), 'no em dash in pvloop-scenarios.js');

// --- Physiology per case ----------------------------------------------------------------------
function run(id) {
  return solvePvLoop(composePvParams(scenarioState(id))).metrics;
}
function ghost(id) {
  return solvePvLoop(composePvParams(scenarioGhostState(id))).metrics;
}
const inRange = (v, lo, hi, msg) => assert.ok(v >= lo && v <= hi, `${msg}: ${v.toFixed(2)} not in [${lo}, ${hi}]`);

const norm = run('sc-normal');
inRange(norm.ef, 52, 65, 'normal EF');
inRange(norm.edv, 120, 160, 'normal EDV');
assert.ok(norm.pcwp < 13 && norm.isovolumicIvc && norm.isovolumicIvr, 'normal: low PCWP, both isovolumic limbs');

const hfref = run('sc-hfref');
assert.ok(hfref.ef < 40, `HFrEF EF < 40%, got ${hfref.ef}`);
assert.ok(hfref.edv > norm.edv + 40 && hfref.sv < norm.sv, 'HFrEF dilated LV with low SV');
assert.ok(hfref.edp > 15 && hfref.eaEes > 1.5, 'HFrEF high EDP and V-A uncoupling');

const hfpef = run('sc-hfpef');
assert.ok(hfpef.ef >= 50, `HFpEF EF >= 50%, got ${hfpef.ef}`);
assert.ok(hfpef.edp > 18 && hfpef.edv <= norm.edv, 'HFpEF high LVEDP at normal or small EDV');

const rcm = run('sc-restrictive');
assert.ok(rcm.edv < 80 && rcm.edp > 15 && rcm.sv < 40 && rcm.ef >= 45, 'restrictive: small LV, high EDP, low SV, EF preserved');

const as = run('sc-as');
assert.ok(as.peakPlv > as.aoSys + 60, `AS peak LV ≫ Ao systolic (${as.peakPlv} vs ${as.aoSys})`);
assert.ok(as.avMeanGrad >= 40 && as.ef > 55, 'AS high gradient with preserved EF');

const lflg = run('sc-lflg-as');
const lflgDob = run('sc-lflg-dobutamine');
assert.ok(lflg.avMeanGrad < 40 && lflg.ef < 35 && lflg.sv < 50, 'LFLG AS: gradient < 40 with low EF and SV');
assert.ok(lflgDob.avMeanGrad >= 40 && lflgDob.sv >= lflg.sv * 1.2, 'dobutamine unmasks true severe AS with contractile reserve');
assert.deepEqual(ghost('sc-lflg-dobutamine'), lflg, 'dobutamine case ghost = same patient before dobutamine');

const arC = run('sc-ar-chronic');
const arA = run('sc-ar-acute');
for (const [name, m] of [['chronic AR', arC], ['acute AR', arA]]) {
  assert.equal(m.isovolumicIvr, false, `${name} loses isovolumic relaxation`);
  assert.ok(m.regurgVol > 40 && m.rfPct > 35 && m.fwdSv < m.sv, `${name} regurgitant volume`);
}
assert.ok(arC.aoSys - arC.aoDia > 70 && arC.aoDia < 60, 'chronic AR wide pulse pressure, low diastolic');
assert.ok(arC.edv > 230 && arC.edp < 14, 'chronic AR large compliant LV');
assert.ok(arA.edp > 28 && arA.pcwp < arA.edp - 8, 'acute AR very high LVEDP above PCWP (premature MV closure)');
assert.ok(arA.edv < arC.edv - 60 && (arA.aoSys - arA.aoDia) < (arC.aoSys - arC.aoDia), 'acute AR smaller LV and narrower pulse pressure');

const mrC = run('sc-mr-chronic');
const mrA = run('sc-mr-acute');
for (const [name, m] of [['chronic MR', mrC], ['acute MR', mrA]]) {
  assert.equal(m.isovolumicIvc, false, `${name} loses isovolumic contraction`);
  assert.ok(m.rfPct > 30 && m.fwdSv < m.sv - 25 && m.ef > 55, `${name} high total EF, low forward SV`);
}
assert.ok(mrC.edv > 180 && mrC.pcwp < 12, 'chronic MR dilated LV with normal PCWP');
assert.ok(mrA.edv < 160 && mrA.pcwp > 20 && mrA.map < mrC.map, 'acute MR normal LV size, high PCWP, lower pressure');

const ms = run('sc-ms');
assert.ok(ms.pcwp - ms.edp > 15 && ms.mvMeanGrad >= 10, `MS PCWP ≫ LVEDP and mean MV gradient ≥ 10 (${ms.mvMeanGrad})`);
assert.ok(ms.edv < norm.edv - 20 && ms.edp < 8, 'MS underfilled LV with low LVEDP');
assert.ok(norm.mvMeanGrad < 4, 'normal mitral valve has negligible gradient');

const cs = run('sc-cardiogenic');
assert.ok(cs.ef < 20 && cs.co < 3.8 && cs.aoSys < 90 && cs.pcwp > 18, 'cardiogenic shock: low EF/CO, SBP < 90, PCWP > 18');

const csNe = run('sc-cardiogenic-norepi');
assert.ok(csNe.map > cs.map + 15 && csNe.sv < cs.sv && csNe.pcwp > cs.pcwp && csNe.pva > cs.pva, 'norepinephrine: higher MAP, lower SV, higher PCWP and PVA');

const septic = run('sc-septic');
assert.ok(septic.map < 65 && septic.co > 6 && septic.pcwp < 8, 'septic shock: hypotension with high CO and low filling');

const hypo = run('sc-hypovolemic');
assert.ok(hypo.edv < 80 && hypo.edp < 5 && hypo.rap < 4 && hypo.ef > 50, 'hypovolemia: empty LV, low filling, preserved EF');
assert.ok(hypo.aoSys - hypo.aoDia < 25 && hypo.aoSys < 95, 'hypovolemia: low SBP, narrow pulse pressure');

const tamp = run('sc-tamponade');
assert.ok(Math.abs(tamp.rap - tamp.pcwp) < 4 && Math.abs(tamp.pcwp - tamp.edp) < 3 && tamp.rap > 15, 'tamponade: equalized RAP ≈ PCWP ≈ LVEDP');
assert.ok(tamp.edv < 85 && tamp.sv < 45 && tamp.aoSys - tamp.aoDia < 25, 'tamponade: small LV, low SV, narrow pulse pressure');

const iabp = run('sc-cs-iabp');
assert.ok(iabp.aoSys > iabp.peakPlv + 10, 'IABP diastolic augmentation exceeds systolic LV pressure');
assert.ok(iabp.peakPlv < cs.peakPlv && iabp.co > cs.co && iabp.pcwp < cs.pcwp && iabp.isovolumicIvc, 'IABP: lower afterload, higher CO, lower PCWP, isovolumic limbs kept');

const imp = run('sc-cs-impella');
assert.ok(imp.isovolumicIvc === false && imp.edp < cs.edp - 5 && imp.co > cs.co + 2 && imp.edv < cs.edv, 'Impella: triangular loop, unloaded LV, higher CO');

const ecmo = run('sc-cs-ecmo');
assert.ok(ecmo.map > cs.map + 15 && ecmo.edp > cs.edp + 4 && ecmo.pcwp > cs.pcwp + 4 && ecmo.fwdSv < cs.fwdSv / 2, 'VA-ECMO paradox: MAP up, EDP/PCWP up, native SV down');

const ecp = run('sc-cs-ecpella');
const ecpGhost = ghost('sc-cs-ecpella');
assert.deepEqual(ecpGhost, ecmo, 'ECPELLA ghost = same patient on VA-ECMO alone');
assert.ok(ecp.edp < ecmo.edp - 8 && ecp.pcwp < ecmo.pcwp - 8 && ecp.avOpens === false && ecp.fwdSv === 0, 'ECPELLA vents the ECMO-distended LV with AV closed');

// Ghost semantics
assert.equal(scenarioGhostState('sc-normal'), null, 'normal case has no ghost');
assert.deepEqual(scenarioGhostState('sc-hfref'), {}, 'disease cases compare against the normal baseline');
assert.ok(Object.values(ALL_SCENARIOS).every((sc) => !sc.drugs.length && !sc.mcs ? sc.ghost !== 'untreated' : true), 'untreated ghosts only on treated cases');

console.log(`PASS hemo-pvloop scenarios: ${SCENARIO_LIST.length} bilingual example cases reproduce their textbook PV-loop physiology`);
