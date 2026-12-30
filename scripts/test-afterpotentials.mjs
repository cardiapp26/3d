import test from 'node:test';
import assert from 'node:assert/strict';
import {eadFrame,rhythm,windowMs} from '../src/pathophysiology/afterpotential-model.js';
import {dadFrame} from '../src/pathophysiology/digoxin-dad.js';

test('L-type reopening precedes a second rise before full repolarization',()=>{
  assert.ok(eadFrame(200).opening>.9);
  assert.equal(eadFrame(380).opening,0);
  assert.ok(eadFrame(555).opening>.9);
  assert.ok(eadFrame(515).voltage>-90);
  assert.ok(eadFrame(590).voltage>eadFrame(515).voltage);
  assert.equal(eadFrame(750).voltage,-90);
  assert.equal(dadFrame(600,false).vm,-90);
  assert.ok(dadFrame(740,false).vm>-90);
});

test('propagated PVC interrupts the T wave and only TdP continues twisting',()=>{
  assert.equal(rhythm(590,'tdp'),rhythm(590,'local'));
  assert.ok(rhythm(645,'single')>rhythm(645,'local'));
  assert.equal(rhythm(645,'single'),rhythm(645,'tdp'));
  assert.ok(Math.abs(rhythm(1100,'single'))<.01);
  assert.ok(rhythm(1100,'tdp')*rhythm(1100+4*246,'tdp')<0);
  for(let i=0;i<windowMs;i++) assert.ok(Number.isFinite(rhythm(i,'tdp')));
});
