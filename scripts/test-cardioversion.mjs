import test from 'node:test';
import assert from 'node:assert/strict';
import {cardioversionFrame,afFrame,peaks,rPeak,tPeak} from '../src/pathophysiology/cardioversion-model.js';
import {duration,shockTimeline} from '../src/pathophysiology/defibrillation-model.js';
import {frontalLeads,projectLead} from '../src/pathophysiology/afterpotential-model.js';

test('both scenarios show the same AF before the marked R and preserve its reference beat',()=>{
  for(let ms=0;ms<rPeak;ms+=7)assert.deepEqual(cardioversionFrame(ms,false),cardioversionFrame(ms,true));
  const ii=ms=>projectLead(afFrame(ms),frontalLeads[1]);
  for(const p of [...peaks,tPeak]){
    assert.ok(ii(p)>ii(p-15) && ii(p)>ii(p+15));
  }
  assert.equal(afFrame(rPeak).local,216);
  assert.equal(afFrame(tPeak).local,432);
  assert.equal(cardioversionFrame(rPeak,true).stage,'missed');
  assert.equal(cardioversionFrame(tPeak-15,true).stage,'vulnerable');
});

test('biphasic field starts at selected peak and stays aligned through slow motion',()=>{
  for(const onT of [true,false]){
    const at=onT?tPeak:rPeak;
    const {timeAt,phaseAt}=shockTimeline(at);
    for(let ms=0;ms<=duration;ms++)assert.ok(Math.abs(timeAt(phaseAt(ms))-ms)<1e-8);
    assert.equal(cardioversionFrame(at-1,onT).field,undefined);
    for(const offset of [0,3,8,11]){
      const f=cardioversionFrame(at+offset,onT);
      assert.equal(f.stage,'shock');
      assert.equal(f.field,f.atrial.field);
      assert.equal(f.field>0,offset<7);
    }
    assert.equal(cardioversionFrame(at+12,onT).field,undefined);
  }
});

test('organized rhythm follows synchronized shock, illustrative T shock develops reentry then VF',()=>{
  assert.equal(cardioversionFrame(rPeak+12,false).stage,'pause');
  const sinus=cardioversionFrame(rPeak+1016,false);
  assert.equal(sinus.stage,'sinus');
  assert.deepEqual(sinus,cardioversionFrame(rPeak+1916,false));
  const loop=cardioversionFrame(tPeak+160,true);
  assert.equal(loop.stage,'reentry');
  assert.ok(loop.turn>0 && loop.mix===0);
  const vf=cardioversionFrame(tPeak+860,true);
  assert.equal(vf.stage,'vf');
  assert.equal(vf.mix,1);
  assert.equal(vf.turn,undefined);
  for(const onT of [true,false]){
    for(let ms=0;ms<=duration;ms+=2){
      const f=cardioversionFrame(ms,onT);
      for(const lead of frontalLeads)assert.ok(Math.abs(projectLead(f,lead))<1.25);
    }
  }
});
