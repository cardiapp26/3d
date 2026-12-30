import test from 'node:test';
import assert from 'node:assert/strict';
import {eadFrame,rhythm,windowMs,torsadesFrame,frontalLeads,projectLead,onset,interval} from '../src/pathophysiology/afterpotential-model.js';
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

test('3D TdP and EAD strip share lead I and rotate the integrated QRS axis',()=>{
  for(let ms=0;ms<windowMs;ms++){
    const frame=torsadesFrame(ms);
    assert.ok(projectLead(frame,frontalLeads[0])===rhythm(ms,'tdp'));
    assert.ok(Math.abs(projectLead(frame,frontalLeads[2])+frame.y)<1e-12);
  }
  for(let beat=0;beat<9;beat++){
    const start=onset+beat*interval;
    let x=0,y=0;
    for(let i=0;i<144;i++){
      const frame=torsadesFrame(start+i);
      assert.equal(frame.beat,beat);
      assert.ok(frame.active);
      x+=frame.x;
      y+=frame.y;
    }
    assert.equal(torsadesFrame(start+144).active,false);
    assert.ok(Math.abs(Math.atan2(-y,x)*180/Math.PI-torsadesFrame(start).degrees)<1e-8);
  }
});
