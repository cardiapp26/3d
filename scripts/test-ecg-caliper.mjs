import assert from 'node:assert/strict';
import {
  noCaliper, placeCaliper, caliperSpanMs, caliperReadout, caliperStraddles,
  timeAtX, xForTime, drawCaliperMarks, STRIP_X0, MM_PER_SEC_BY_SPEED,
} from '../src/ecg/ecg-caliper.js';

// Place sequence: a, b, restart; never mutates.
const c0 = noCaliper();
assert.deepEqual(c0, { a: null, b: null });
const c1 = placeCaliper(c0, 1.5);
assert.deepEqual(c0, { a: null, b: null });
assert.deepEqual(c1, { a: 1.5, b: null });
const c2 = placeCaliper(c1, 2.3);
assert.deepEqual(c1, { a: 1.5, b: null });
assert.deepEqual(c2, { a: 1.5, b: 2.3 });
const c3 = placeCaliper(c2, 4);
assert.deepEqual(c2, { a: 1.5, b: 2.3 });
assert.deepEqual(c3, { a: 4, b: null });
assert.equal(placeCaliper(c1, NaN), c1);
assert.equal(placeCaliper(c1, null), c1);

// Span: absolute, rounded to whole ms, null when incomplete.
assert.equal(caliperSpanMs(c0), null);
assert.equal(caliperSpanMs(c1), null);
assert.equal(caliperSpanMs(c2), 800);
assert.equal(caliperSpanMs({ a: 2.3, b: 1.5 }), 800);
assert.equal(caliperSpanMs({ a: 1, b: 1 }), 0);

// Readout numbers at 25 and 50 mm/s.
const r25 = caliperReadout(c2, { paperSpeed: 25, lang: 'tr' });
assert.equal(r25.ms, 800);
assert.equal(r25.perMin, 75);
assert.equal(r25.mm, 20);
assert.equal(r25.text, '800 ms · 75/dk · 20 mm');
const r50 = caliperReadout(c2, { paperSpeed: 50, lang: 'en' });
assert.equal(r50.mm, 40);
assert.equal(r50.perMin, 75);
assert.equal(r50.text, '800 ms · 75/min · 40 mm');
assert.equal(MM_PER_SEC_BY_SPEED[25], 25);

// Zero span: no rate. Null span: hint only.
const rz = caliperReadout({ a: 1, b: 1 }, { paperSpeed: 25, lang: 'en' });
assert.equal(rz.ms, 0);
assert.equal(rz.perMin, null);
assert.equal(rz.text, '0 ms · 0 mm');
const rn = caliperReadout(c1, { paperSpeed: 25, lang: 'tr' });
assert.equal(rn.ms, null);
assert.equal(rn.perMin, null);
assert.equal(rn.mm, null);
assert.match(rn.text, /İkinci noktaya/);
assert.match(caliperReadout(c0, { paperSpeed: 25, lang: 'tr' }).text, /Ölçmek için iki noktaya dokunun/);
assert.match(caliperReadout(c0, { paperSpeed: 25, lang: 'en' }).text, /Tap two points to measure/);
assert.doesNotMatch(JSON.stringify([r25, r50, rz, rn]), /\u2014/);

// Mapping round trip on both sides of the sweep head.
const base = { sweepSec: 14.5, spanSec: 6, x0: STRIP_X0, usableW: 700, running: false };
const headX = base.x0 + ((base.sweepSec % base.spanSec) / base.spanSec) * base.usableW;
for (const x of [base.x0 + 1, headX - 30, headX - 0.5, headX + 0.5, headX + 40, base.x0 + base.usableW - 2]) {
  const t = timeAtX(x, base);
  const back = xForTime(t, base);
  assert.ok(back != null, `x ${x} maps back`);
  assert.ok(Math.abs(back - x) < 1e-9, `round trip ${x} -> ${t} -> ${back}`);
}
// Time is continuous left of the head and jumps by one span across it.
const tLeft = timeAtX(headX - 1, base), tRight = timeAtX(headX + 1, base);
assert.ok(tRight < tLeft);
assert.ok(Math.abs((tLeft - tRight) - (base.spanSec - 2 * 6 / 700)) < 1e-9);
// Same formula as the drawn trace.
const trace = (x) => Math.max(0, Math.floor(base.sweepSec / base.spanSec) * base.spanSec
  + ((x - base.x0) / base.usableW) * base.spanSec - (x > headX ? base.spanSec : 0));
for (const x of [50, 200, headX - 1, headX + 1, 600]) assert.equal(timeAtX(x, base), trace(x));
// 50 mm/s span too.
const b50 = { ...base, spanSec: 3.2 };
const x50 = 300, t50 = timeAtX(x50, b50);
assert.ok(Math.abs(xForTime(t50, b50) - x50) < 1e-9);

// Times off screen give null.
assert.equal(xForTime(base.sweepSec + 0.5, base), null);
assert.equal(xForTime(base.sweepSec - base.spanSec - 0.5, base), null);
assert.equal(xForTime(NaN, base), null);

// Right-edge boundary: time at x = x0 + usableW wraps back to the left edge, so the
// pointer handler must reject x >= W - 12 (704 + 44 = 748 for a 760 px canvas).
const edgeGeom = { sweepSec: 14.5, spanSec: 6, x0: 44, usableW: 704, running: false };
assert.equal(timeAtX(748, edgeGeom), 12);
assert.equal(xForTime(12, edgeGeom), 44);

// Straddle: one point left of the head, one right.
const left = timeAtX(headX - 100, base), right = timeAtX(headX + 100, base);
assert.equal(caliperStraddles({ a: left, b: right }, base), true);
assert.equal(caliperStraddles({ a: left, b: left - 0.2 }, base), false);
assert.equal(caliperStraddles({ a: right, b: right + 0.2 }, base), false);
assert.equal(caliperStraddles(c1, base), false);
const rs = caliperReadout({ a: left, b: right }, { paperSpeed: 25, lang: 'en', straddles: true });
assert.equal(rs.straddles, true);
assert.equal(rs.ms, Math.round((left - right) * 1000));
assert.match(rs.text, /sweep head/i);
assert.match(caliperReadout({ a: left, b: right }, { paperSpeed: 25, lang: 'tr', straddles: true }).text, /tarama/i);
// Running trace: the gap right of the head is blank, so a click there has no valid time.
assert.equal(timeAtX(headX + 10, { ...base, running: true }), null);

// Drawing: markers only for points on screen; bracket only with both.
const calls = [];
const ctx = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, ...a]), set: () => true });
drawCaliperMarks(ctx, { a: left, b: null }, base, 10, 200);
assert.equal(calls.filter((c) => c[0] === 'stroke').length, 1);
calls.length = 0;
drawCaliperMarks(ctx, { a: left, b: right }, base, 10, 200);
assert.equal(calls.filter((c) => c[0] === 'stroke').length, 3);
calls.length = 0;
drawCaliperMarks(ctx, { a: base.sweepSec + 5, b: null }, base, 10, 200);
assert.equal(calls.filter((c) => c[0] === 'stroke').length, 0);

process.stdout.write('ecg-caliper tests passed\n');
