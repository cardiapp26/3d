import test from 'node:test';
import assert from 'node:assert/strict';
import {torsadesFrame,frontalLeads,projectLead} from '../src/pathophysiology/afterpotential-model.js';
import {breakMs,vfMs,vfDuration,modes,fibrillationFrame} from '../src/pathophysiology/fibrillation-model.js';

test('VF scenario preserves the trigger and TdP until wavebreak',()=>{
  for(let ms=0;ms<breakMs;ms+=2)assert.deepEqual(fibrillationFrame(ms),torsadesFrame(ms));
  const first=fibrillationFrame(breakMs);
  assert.equal(first.stage,'break');
  assert.equal(first.mix,0);
  assert.equal(first.x,torsadesFrame(breakMs).x);
  assert.equal(first.y,torsadesFrame(breakMs).y);
  assert.equal(fibrillationFrame(vfMs).stage,'vf');
  assert.equal(fibrillationFrame(vfMs).mix,1);
});

test('simultaneous field phases and leads are reproducible when seeking, with no single QRS axis',()=>{
  let previous=0;
  for(let ms=breakMs;ms<=vfDuration;ms+=2){
    const f=fibrillationFrame(ms);
    assert.ok(f.mix>=previous && f.mix<=1);
    previous=f.mix;
    assert.equal(f.degrees,undefined);
    assert.equal(f.active,false);
    assert.equal(f.phases.length,modes.length);
    assert.ok(f.phases.every(Number.isFinite));
    for(const lead of frontalLeads)assert.ok(Math.abs(projectLead(f,lead))<1.25);
  }
  const before=fibrillationFrame(vfMs+380);
  fibrillationFrame(breakMs);
  assert.deepEqual(fibrillationFrame(vfMs+380),before);
  assert.notEqual(fibrillationFrame(vfMs+400).x,before.x);
});
