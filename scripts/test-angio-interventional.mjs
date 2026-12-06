// Unit & contract tests for the 3 new interventional cardiology studios:
// 1. Bifurcation PCI (Finet sizing, 5 interactive + Plain T compare techniques, intraluminal spline)
// 2. Sentinel Cerebral Protection (4 arch variants, 15 steps, lock states, handle actuators)
// 3. Heart Valves & TAVI (BEV/SEV platforms, S-curve coplanar/overlap views, PPI/coronary/PVL risk engine)

import assert from 'node:assert/strict';

import {
  INTERACTIVE_TECHNIQUES,
  TECHNIQUES,
  TECHNIQUE_METRICS,
  finetProximalDiameterMm
} from '../src/angio/bifurcation/bifurcation-data.js';
import {
  computeBifurcationState,
  computeIntraluminalPose
} from '../src/angio/bifurcation/bifurcation-sim.js';

import {
  ARCH_VARIANTS,
  SENTINEL_STEPS
} from '../src/angio/sentinel/sentinel-data.js';
import {
  computeSentinelState,
  resolveArchGeometry
} from '../src/angio/sentinel/sentinel-sim.js';

import {
  FOUR_VALVE_NOTES,
  NATIVE_MORPHOLOGIES,
  TAVI_CUSP_AZIMUTHS_DEG,
  TAVI_STEPS,
  VALVE_PLATFORMS
} from '../src/angio/tavi/tavi-data.js';
import {
  COPLANAR_PRESETS,
  buildTaviSCurve,
  computeTaviState,
  evaluateTaviRisks
} from '../src/angio/tavi/tavi-sim.js';

import {
  taviCraCauFromViewElevationDeg, taviDetectorAzimuthDeg, taviLaoRaoFromViewAzimuthDeg,
  taviViewAzimuthDeg, taviViewElevationDeg
} from '../src/angio/tavi/tavi-fluoro.js';
import { getTaviFrame } from '../src/angio/tavi/tavi-frame.js';

import { CLOSURE_DEVICES } from '../src/angio/closure/closure-data.js';
import { computeClosureState } from '../src/angio/closure/closure-sim.js';

const bilingual = (o, ctx) => assert.ok(o?.tr?.trim() && o?.en?.trim(), `${ctx} must be bilingual`);

// --- 1. BIFURCATION PCI ---
assert.equal(finetProximalDiameterMm(3.0, 2.5), 3.73, 'Finet law for 3.0 + 2.5 mm');
assert.equal(INTERACTIVE_TECHNIQUES.length, 5, '5 interactive EBC bifurcation techniques');
assert.equal(TECHNIQUES.length, 6, '6 techniques including Plain T compare');

for (const tech of TECHNIQUES) {
  bilingual(tech.name, `bif.${tech.id}.name`);
  bilingual(tech.summary, `bif.${tech.id}.summary`);
  assert.ok(TECHNIQUE_METRICS[tech.id], `metrics exist for ${tech.id}`);
  for (let i = 0; i < tech.steps.length; i++) {
    bilingual(tech.steps[i].title, `bif.${tech.id}.step[${i}].title`);
    bilingual(tech.steps[i].note, `bif.${tech.id}.step[${i}].note`);
    const st = computeBifurcationState(tech.id, i, { angleDeg: 55, medina: '1,1,1' });
    assert.equal(st.techniqueId, tech.id);
    assert.equal(st.anatomy.angleDeg, 55);
  }
  const fin = computeBifurcationState(tech.id, 'final');
  assert.ok(fin.mvStent.visible && fin.mvStent.deployed, `${tech.id} final MV stent deployed`);
}

// Verify T/TAP dissection flap appears at step 6 and resolves after stenting at step 8
assert.equal(computeBifurcationState('t-tap', 6).dissectionFlap, true, 'T/TAP step 7 shows dissection flap');
assert.equal(computeBifurcationState('t-tap', 8).dissectionFlap, false, 'T/TAP stent deployment seals dissection');
// Verify Plain T bare heel gap
assert.equal(computeBifurcationState('plain-t', 'final').sbStent.bareHeelMm, 1.8, 'Plain T shows 1.8 mm bare heel');
// Verify DK crush achieves 90% clear window and crushes SB protrusion
assert.equal(TECHNIQUE_METRICS['dk-crush'].clearWindowPct, 90);
assert.equal(computeBifurcationState('dk-crush', 4).sbStent.crush, 1.0);
// Verify intraluminal camera spline stays finite along both LAD and D1
for (const branch of ['lad', 'd1']) {
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const pose = computeIntraluminalPose(p, branch, 50);
    assert.equal(pose.pos.length, 3);
    assert.equal(pose.look.length, 3);
    pose.pos.forEach((v) => assert.ok(Number.isFinite(v)));
    pose.look.forEach((v) => assert.ok(Number.isFinite(v)));
  }
}

// --- 2. SENTINEL CEREBRAL PROTECTION ---
assert.equal(ARCH_VARIANTS.length, 4, '4 aortic arch variants (Type I/II/III + Bovine)');
assert.equal(SENTINEL_STEPS.length, 15, '15 procedural Sentinel steps across 5 phases');

for (const arch of ARCH_VARIANTS) {
  bilingual(arch.name, `sentinel.arch.${arch.id}`);
  const geom = resolveArchGeometry(arch.id);
  assert.equal(geom.id, arch.id);
}
assert.equal(resolveArchGeometry('bovine').bovine, true);

for (let i = 0; i < SENTINEL_STEPS.length; i++) {
  const s = SENTINEL_STEPS[i];
  bilingual(s.title, `sentinel.step[${i}].title`);
  bilingual(s.effect, `sentinel.step[${i}].effect`);
  const st = computeSentinelState(i, 'type1');
  assert.ok(['open', 'closed'].includes(st.handle.frontLock));
  assert.ok(['open', 'closed'].includes(st.handle.rearLock));
}
assert.equal(computeSentinelState(1).devices.proxFilterOpen, 1, 'Slider 1 opens proximal filter');
assert.equal(computeSentinelState(6).devices.distFilterOpen, 1, 'Slider 3 opens distal filter');
assert.equal(computeSentinelState(8).devices.debrisFlowActive, true, 'TAVI step activates debris streamlines');
assert.equal(computeSentinelState(14).devices.tableMode, true, 'Final step opens back-table filter view');

// --- 3. HEART VALVES & TAVI ---
assert.equal(VALVE_PLATFORMS.length, 2, 'BEV and SEV platforms');
assert.equal(NATIVE_MORPHOLOGIES.length, 3, 'Tricuspid + Sievers Type 1 & 0 bicuspid');
assert.equal(TAVI_STEPS.length, 8, '8 transfemoral TAVI steps');
assert.equal(FOUR_VALVE_NOTES.length, 4, 'All 4 heart valves documented');

const sCurve = buildTaviSCurve();
assert.ok(sCurve.length >= 21, 'S-curve spans RAO 50 to LAO 50');
assert.equal(COPLANAR_PRESETS.coplanar.laoRaoDeg, 12);
assert.equal(COPLANAR_PRESETS.overlap.laoRaoDeg, -16);

// Risk engine clinical assertions:
const deepRisk = evaluateTaviRisks({ valveType: 'sev', depthMm: 7.0, memSeptumMm: 3.5, lcaHeightMm: 12, deployed: true });
assert.equal(deepRisk.ppiLevel, 'high', 'Depth > membranous septum yields HIGH pacemaker risk');

const lowCoroRisk = evaluateTaviRisks({ valveType: 'bev', depthMm: 1.5, memSeptumMm: 5.0, lcaHeightMm: 8.5, deployed: true });
assert.equal(lowCoroRisk.coroLevel, 'high', 'Low LCA height (<9.5 mm) yields HIGH coronary obstruction risk');

const preTavi = computeTaviState({ stepIndex: 0, valveType: 'bev' });
const postTavi = computeTaviState({ stepIndex: 7, valveType: 'bev' });
assert.ok(postTavi.risks.meanGradientMmHg < 15 && preTavi.risks.meanGradientMmHg > 45, 'TAVI relieves transvalvular gradient');
assert.ok(postTavi.risks.avaCm2 > 1.8 && preTavi.risks.avaCm2 < 0.9, 'TAVI restores aortic valve area');
assert.equal(computeTaviState({ stepIndex: 4, valveType: 'bev' }).devices.rapidPacing, true, 'Rapid pacing active at deployment');

// Both viewports use the same millimetre coordinates throughout deployment.
assert.equal(getTaviFrame(preTavi).segments.length, 0);
for (const platform of VALVE_PLATFORMS) {
  for (const depthMm of [0, 3, 8]) {
    const frame = getTaviFrame(computeTaviState({ stepIndex: 7, valveType: platform.id, depthMm }));
    const levels = frame.segments.flat().map(point => point[1]);
    assert.equal(Math.min(...levels) + depthMm, 0);
    assert.equal(Math.max(...levels), platform.frameHeightMm - depthMm);
  }
}
const cuspX = (id, preset) => Math.cos(
  (TAVI_CUSP_AZIMUTHS_DEG[id] - taviDetectorAzimuthDeg(preset.laoRaoDeg)) * Math.PI / 180);
const { coplanar, overlap } = COPLANAR_PRESETS;
assert.ok(cuspX('NCC', coplanar) < cuspX('RCC', coplanar) && cuspX('RCC', coplanar) < cuspX('LCC', coplanar));
assert.ok(Math.abs(cuspX('RCC', overlap) - cuspX('LCC', overlap)) < 1e-10);
assert.ok(cuspX('NCC', overlap) < 0 && cuspX('RCC', overlap) > 0);
// The 3D cutaway camera must see the same projection as the fluoro detector (cusps and ostia).
for (let lao = -60; lao <= 60; lao += 4) {
  const az = taviViewAzimuthDeg(lao) * Math.PI / 180;
  for (const id of ['NCC', 'RCC', 'LCC']) {
    const theta = TAVI_CUSP_AZIMUTHS_DEG[id] * Math.PI / 180;
    const camX = Math.cos(theta) * Math.cos(az) - Math.sin(theta) * Math.sin(az);
    assert.ok(Math.abs(camX - cuspX(id, { laoRaoDeg: lao })) < 1e-9, `3D/fluoro ${id} @ ${lao}`);
  }
  assert.ok(Math.abs(taviLaoRaoFromViewAzimuthDeg(taviViewAzimuthDeg(lao)) - lao) < 1e-9);
  assert.ok(Math.abs(taviCraCauFromViewElevationDeg(lao, taviViewElevationDeg(lao, -12)) + 12) < 1e-9);
}

const positioned = getTaviFrame(computeTaviState({ stepIndex: 3, valveType: 'sev' }));
const partiallyReleased = getTaviFrame(computeTaviState({ stepIndex: 4, valveType: 'sev' }));
assert.equal(positioned.radiusAt(0), positioned.radiusAt(1), 'SEV stays crimped in capsule');
assert.ok(partiallyReleased.radiusAt(0) > positioned.radiusAt(0), 'SEV inflow expands first');
assert.equal(partiallyReleased.radiusAt(1), positioned.radiusAt(1), 'SEV outflow still constrained');

// --- 4. VASCULAR CLOSURE DEVICES ---
assert.equal(CLOSURE_DEVICES.length, 5, '5 vascular closure modes (ProGlide, Pre-close, Angio-Seal, MANTA, Figure-of-8)');
let totalMistakes = 0;
for (const dev of CLOSURE_DEVICES) {
  bilingual(dev.name, `closure.${dev.id}.name`);
  bilingual(dev.summary, `closure.${dev.id}.summary`);
  assert.ok(dev.steps.length >= 5, `${dev.id} has full step workflow`);
  for (let i = 0; i < dev.steps.length; i++) {
    const s = dev.steps[i];
    bilingual(s.title, `closure.${dev.id}.step[${i}].title`);
    bilingual(s.note, `closure.${dev.id}.step[${i}].note`);
    const st = computeClosureState(dev.id, i, null);
    assert.equal(st.deviceId, dev.id);
    assert.equal(st.mistake, null);
    for (const m of (s.mistakes || [])) {
      totalMistakes += 1;
      bilingual(m.label, `closure.${dev.id}.mistake.${m.id}.label`);
      bilingual(m.title, `closure.${dev.id}.mistake.${m.id}.title`);
      bilingual(m.whatHappened, `closure.${dev.id}.mistake.${m.id}.whatHappened`);
      bilingual(m.bailout, `closure.${dev.id}.mistake.${m.id}.bailout`);
      const mState = computeClosureState(dev.id, i, m.id);
      assert.equal(mState.mistake?.id, m.id, `mistake ${m.id} resolved`);
    }
  }
}
assert.ok(totalMistakes >= 17, `Expected >=17 interactive failure modes, got ${totalMistakes}`);
assert.equal(computeClosureState('proglide', 5, 'angle30').angleDeg, 30, 'ProGlide 30 deg mistake changes tract angle');
assert.equal(computeClosureState('preclose', 3, 'overRotate60').rotateDeg, -60, 'Pre-close 60 deg mistake over-rotates');
assert.equal(computeClosureState('manta', 3, null).tensionGreen, true, 'MANTA reaches green tension gauge');

console.log(`PASS angio interventional: Bifurcation PCI (6 techniques), Sentinel (4 arches, 15 steps), Valves & TAVI (BEV/SEV), Closure (5 devices, ${totalMistakes} mistake modes)`);
