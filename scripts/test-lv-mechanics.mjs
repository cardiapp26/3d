import assert from 'node:assert/strict';
import { buildWallMap, axisBasis, sampleLevel, sampleRadii, squeezeAt, cavityVolumes } from '../src/lv-wall-map.js';
import { CHAMBER_LAW, twistShare, fieldTerms, fieldAt, fieldCoefficients, FIELD_TERMS } from '../src/chamber-field.js';
import { helixAngle, traceFibres, POINTS_PER_FIBRE } from '../src/myofibre-model.js';
import { twistChannel } from '../src/cycle-channels.js';

// A thick half-ellipsoid ventricle on a tilted axis: cavity and outer surface.
const L = 2.2, OUTER = 0.95, WALL = 0.28;
const axis = [0.48, -0.32, 0.8167], len = Math.hypot(...axis);
const frame = { base: [0.1, -0.2, -0.7], axis: axis.map(a => a / len), length: L };
const { u, v } = axisBasis(frame.axis);
function shell(radius, length) {
  const pts = [], idx = [], N = 40, M = 48;
  for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) {
    const t = i / N, z = length * Math.sin(t * Math.PI / 2), r = radius * Math.cos(t * Math.PI / 2), th = j / M * 2 * Math.PI;
    for (let k = 0; k < 3; k++) pts.push(frame.base[k] + frame.axis[k] * z + r * (u[k] * Math.cos(th) + v[k] * Math.sin(th)));
    if (i < N) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
  }
  return { pts, idx };
}
const out = shell(OUTER, L), inn = shell(OUTER - WALL, L - WALL);
const rest = new Float32Array([...out.pts, ...inn.pts]);
const index = [...out.idx, ...inn.idx.map(i => i + out.pts.length / 3)];
const law = CHAMBER_LAW.lv;
const wall = buildWallMap({ rest, index, frame, law });

{
  assert.ok(Math.abs(frame.axis[0] * (u[1] * v[2] - u[2] * v[1]) + frame.axis[1] * (u[2] * v[0] - u[0] * v[2]) + frame.axis[2] * (u[0] * v[1] - u[1] * v[0]) - 1) < 1e-9, 'basis is right-handed');
  const level = sampleLevel(wall, 0.5, {}), radii = sampleRadii(wall, level, 1, {});
  const want = z => [(OUTER - WALL) * Math.sqrt(1 - (z / (L - WALL)) ** 2), OUTER * Math.sqrt(1 - (z / L) ** 2)];
  const [ri, re] = want(L / 2);
  assert.ok(Math.abs(radii.ri - ri) < 0.03 && Math.abs(radii.re - re) < 0.03, `wall radii measured (${radii.ri.toFixed(3)}/${ri.toFixed(3)}, ${radii.re.toFixed(3)}/${re.toFixed(3)})`);
  console.log('PASS: wall map finds the cavity and outer radius');
}

{
  // The wall thickens, keeps its volume, and moves without folding.
  const ri = 0.65, re = 0.93, t = 0.5, after = r => r * (1 - squeezeAt(law, t, r, ri, re));
  assert.ok(after(re) - after(ri) > (re - ri) * 1.25, 'the wall thickens by more than a quarter');
  const area = (a, b) => b * b - a * a;
  assert.ok(Math.abs(area(after(ri), after(re)) * (1 - law.axial) / area(ri, re) - 1) < 1e-6, 'wall volume is constant');
  for (let r = 0.02; r < 1.4; r += 0.01) assert.ok(after(r + 0.01) > after(r), `radii keep their order at ${r.toFixed(2)}`);
  assert.ok(Math.abs(after(re - 1e-9) - after(re + 1e-9)) < 1e-6 && Math.abs(after(ri - 1e-9) - after(ri + 1e-9)) < 1e-6, 'no step at either surface');
  assert.ok(Math.abs(squeezeAt(law, 0, ri, ri, re)) < 1e-12, 'no squeeze at the valve plane');
  const { ejectionFraction } = cavityVolumes(wall);
  assert.ok(ejectionFraction > 0.45 && ejectionFraction < 0.72, `schematic ejection fraction ${ejectionFraction.toFixed(2)}`);
  console.log(`PASS: wall thickens at constant volume, model ejection fraction ${(ejectionFraction * 100).toFixed(0)} %`);
}

{
  // Seen from the apex: base clockwise, apex counterclockwise, ring still.
  assert.ok(Math.abs(twistShare(0)) < 1e-12); assert.equal(twistShare(1), 1);
  const base = Math.min(...Array.from({ length: 50 }, (_, i) => twistShare(i / 49))) * law.torsion * 180 / Math.PI;
  assert.ok(base < -3.1 && base > -6.5, `basal rotation ${base.toFixed(1)} within one SD of healthy adults`);
  const tw = twistChannel;
  assert.ok(tw(0.5) < 0, 'early systole: brief reversal');
  assert.ok(tw(0.8) > 0.8 && Math.abs(tw(0.88) - 1) < 1e-6, 'peak at end-systole');
  assert.ok(1 - tw(0.9999) > 0.5, 'most untwisting comes before the mitral valve opens');
  assert.ok(tw(0.25) < 1e-9 && Math.abs(tw(0) - tw(0.99999)) < 1e-3 && Math.abs(tw(0.5299) - tw(0.5301)) < 1e-3, 'untwisted in diastasis, no jumps');
  // The kernel turns a point counterclockwise about base-to-apex.
  const f = { ...frame, wall }, terms = new Float32Array(FIELD_TERMS), d = new Float64Array(3);
  const p = [0, 1, 2].map(k => frame.base[k] + frame.axis[k] * L * 0.85 + u[k] * 0.4);
  fieldAt(fieldTerms(...p, f, terms), 0, fieldCoefficients(f, law, 0, [0, 0, 0], 1), d);
  assert.ok(d[0] * v[0] + d[1] * v[1] + d[2] * v[2] > 0.02, 'apex turns counterclockwise seen from the apex');
  assert.ok(Math.abs(d[0] * frame.axis[0] + d[1] * frame.axis[1] + d[2] * frame.axis[2]) < 1e-6, 'twist alone does not shift the level');
  console.log('PASS: opposite basal and apical rotation, early reversal, isovolumetric untwisting');
}

{
  // Fibre layout: right-handed inside, circular mid-wall, left-handed outside.
  const deg = d => helixAngle(d) * 180 / Math.PI;
  assert.equal(Math.round(deg(0)), 60); assert.equal(Math.round(deg(0.5)), 0); assert.equal(Math.round(deg(1)), -60);
  const f = traceFibres(wall, { count: 1500 });
  assert.equal(f.position.length, f.count * POINTS_PER_FIBRE * 3);
  assert.ok(f.position.every(Number.isFinite) && f.tangent.every(Number.isFinite));
  assert.deepEqual(traceFibres(wall, { count: 50 }).position, traceFibres(wall, { count: 50 }).position, 'the layout is reproducible');
  const polar = i => {
    const q = [0, 1, 2].map(k => f.position[i * 3 + k] - frame.base[k]), z = q[0] * frame.axis[0] + q[1] * frame.axis[1] + q[2] * frame.axis[2];
    return { z, th: Math.atan2(q[0] * v[0] + q[1] * v[1] + q[2] * v[2], q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) };
  };
  // End-systolic length of every fibre with the beat field.
  const wf = { ...frame, wall }, co = fieldCoefficients(wf, law, 1), untwisted = fieldCoefficients(wf, law, 1, undefined, 0);
  const terms = new Float32Array(FIELD_TERMS), d = new Float64Array(3);
  const lengthOf = (first, coef) => { let sum = 0, prev = null; for (let k = 0; k < POINTS_PER_FIBRE; k++) { const q = Array.from(f.position.subarray((first + k) * 3, (first + k) * 3 + 3)); if (coef) { fieldAt(fieldTerms(...q, wf, terms), 0, coef, d); for (let c = 0; c < 3; c++) q[c] += d[c]; } if (prev) sum += Math.hypot(q[0] - prev[0], q[1] - prev[1], q[2] - prev[2]); prev = q; } return sum; };
  const layers = { endo: [0, 0.25], mid: [0.375, 0.625], epi: [0.75, 1] }, report = {};
  for (const [name, [lo, hi]] of Object.entries(layers)) {
    let hand = 0, n = 0, rest = 0, sys = 0, flat = 0;
    for (let i = 0; i < f.count; i++) {
      const first = i * POINTS_PER_FIBRE, depth = f.depth[first], a = polar(first), b = polar(first + POINTS_PER_FIBRE - 1);
      if (depth < lo || depth > hi || a.z / L < 0.25 || a.z / L > 0.75 || b.z / L > 0.8 || b.z / L < 0.2) continue;
      const dth = Math.atan2(Math.sin(b.th - a.th), Math.cos(b.th - a.th));
      hand += Math.sign(dth * (b.z - a.z)); n++; rest += lengthOf(first, null); sys += lengthOf(first, co); flat += lengthOf(first, untwisted);
    }
    report[name] = { hand: hand / n, n, shortening: 1 - sys / rest, untwisted: 1 - flat / rest };
  }
  assert.equal(report.endo.hand, 1, 'subendocardial fibres are right-handed helices');
  assert.equal(report.epi.hand, -1, 'subepicardial fibres are left-handed helices');
  for (const [name, r] of Object.entries(report)) assert.ok(r.shortening > 0.05 && r.shortening < 0.35, `${name} fibres shorten in systole (${(r.shortening * 100).toFixed(0)} %)`);
  assert.ok(report.epi.shortening > report.epi.untwisted, 'the twist direction is the one that shortens the subepicardial helix');
  console.log(`PASS: helix handedness and fibre shortening (endo ${(report.endo.shortening * 100).toFixed(0)} %, mid ${(report.mid.shortening * 100).toFixed(0)} %, epi ${(report.epi.shortening * 100).toFixed(0)} %)`);
}
