import assert from 'node:assert/strict';
import {beat,retroModes,distalComponents,sample,signals,sites,maneuvers,windowMs} from '../../src/eps/ap-signal-model.js';

for(const site of sites)for(const signal of signals){
  const ref=beat(signal,'baseline',site);
  for(const mode of maneuvers){
    const b=beat(signal,mode,site);
    assert.equal(ref.a,b.a);
    for(let t=0;t<=windowMs;t+=.5){
      const row=sample(b,t);
      assert.equal(row.length,9);
      assert.ok(row.every(Number.isFinite));
      assert.equal(row[6],distalComponents(b,t).reduce((a,c)=>a+c,0));
      if(mode==='shift')assert.equal(row[0],sample(ref,t)[0]);
    }
    if(mode==='atrial')assert.ok(b.k===null&&b.v>ref.v);
    if(mode==='distal')assert.ok(b.k===ref.k&&b.v>ref.v);
    if(mode==='ventricular')assert.ok(b.k===ref.k&&b.v<ref.v&&b.stim<b.v);
    if(signal==='v')assert.equal(b.spike,null);
  }
}
console.log('PASS: 75 AP scenarios');
for(const mode of retroModes){
  const b=beat('ap',mode,'posterior');
  if(b.blocked)assert.equal(b.a,null);
  else assert.ok(b.v<b.k&&b.k<b.a);
  for(let t=0;t<=windowMs;t++)assert.ok(sample(b,t).every(Number.isFinite));
}

import {kentBeats} from '../../src/eps/kent-sequence.js';
assert.deepEqual(kentBeats.map(b=>b.a===null?null:b.a-b.v),[52,36,18,null]);
for(const b of kentBeats){
  assert.equal(b.v,123);
  if(b.auto)assert.equal(b.a-b.k,27);
  if(b.blocked)assert.equal(b.k,null);
  for(let t=0;t<=windowMs;t++)assert.ok(sample(b,t).every(Number.isFinite));
}
