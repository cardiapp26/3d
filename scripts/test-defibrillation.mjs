import test from 'node:test';
import assert from 'node:assert/strict';
import {defibFrame,duration,shock,reverse,end,restart,phaseAt,timeAt,playDuration} from '../src/pathophysiology/defibrillation-model.js';
import {createCycleClock} from '../src/pathophysiology/cycle-clock.js';

test('slow motion preserves recording time and both shock phases',()=>{
  for(let ms=0;ms<=duration;ms++)assert.ok(Math.abs(timeAt(phaseAt(ms))-ms)<1e-8);
  assert.equal(phaseAt(duration),1);
  assert.ok(Math.abs((phaseAt(end)-phaseAt(shock))*playDuration-1200)<1e-8);
  assert.equal(defibFrame(shock-1).mix,1);
  assert.ok(defibFrame(shock).field>0);
  assert.ok(defibFrame(reverse).field<0);
  assert.equal(defibFrame(reverse).mix,0);
  assert.equal(defibFrame(end).stage,'pause');
});

test('postshock silence precedes either organized beats or recurrent VF',()=>{
  for(let ms=0;ms<end+450;ms+=5)assert.deepEqual(defibFrame(ms),defibFrame(ms,true));
  assert.equal(defibFrame(end+100).x,0);
  const qrs=defibFrame(restart+216);
  assert.equal(qrs.local,216);
  assert.ok(qrs.x>.5);
  assert.deepEqual(qrs,defibFrame(restart+1216));
  assert.equal(defibFrame(duration,true).stage,'recur');
  assert.equal(defibFrame(duration,true).mix,1);
  assert.equal(defibFrame(duration).stage,'organised');
});

test('finite recordings stop at the end and replay on demand',t=>{
  let tick;
  globalThis.requestAnimationFrame=cb=>{tick=cb;return 1;};t.after(()=>{delete globalThis.requestAnimationFrame;});
  const clock=createCycleClock({loop:false,bpm:60,speed:1});
  clock.seek(.99);
  clock.setPlaying(true);
  tick(0);
  tick(50);
  assert.equal(clock.getState().phase,1);
  assert.equal(clock.getState().playing,false);
  clock.toggle();
  assert.equal(clock.getState().phase,0);
});
