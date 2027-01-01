import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3} from 'three';
import {initialMotion,transseptalFrame} from '../src/transseptal-motion.js';
import {RAIL,WIRES,chooseWire,moveSheath,pushWire} from '../src/transseptal-wire.js';
import {plateBlend} from '../src/transseptal-beat.js';

// Septum in the plane z=0, RA at +z, LA at -z. Veins posterior (-x), appendage anterior (+x).
const v=(...c)=>new Vector3(...c);
const anatomy={center:v(),up:v(0,1,0),normal:v(0,0,-1),anterior:v(1,0,0),radius:.195,
  highSvc:v(0,1.5,.5),midRa:v(0,.4,.6),lowRa:v(0,-.8,.4),ivc:v(0,-1,.3),entry:v(0,-2,.3),
  cs:[],electrodes:[],pigtail:[],
  routes:{lspv:[v(-.4,.3,-1.1),v(-.6,.4,-1.3),v(-.9,.6,-1.5)],laa:[v(.4,.4,-.9),v(.6,.5,-1),v(.8,.5,-1)]}};
// A bench with the same order of calls as the page.
function bench(start={}){
  const state={...initialMotion,...start};
  const frame=()=>transseptalFrame(anatomy,state);
  const act=(fn,value)=>{const {refused,...changes}=fn(state,frame(),value);Object.assign(state,changes);return refused??null;};
  return {state,frame,choose:w=>act(chooseWire,w),push:x=>act(pushWire,x),sheath:x=>act(moveSheath,x)};
}
const crossed={advance:.98};

test('the floppy wire runs in the needle and only slides on once the needle is across',()=>{
  const ra=bench();
  ra.choose('floppy');
  assert.equal(ra.state.needleOut,false);
  assert.equal(ra.push(1),'septum');
  assert.equal(ra.frame().wire.place,'septum');
  assert.equal(ra.frame().wire.points.length,0);
  const la=bench(crossed);
  la.choose('floppy');
  assert.equal(la.push(1),null);
  const {wire,needle}=la.frame();
  assert.equal(wire.place,'lspv');
  assert.equal(needle.length,2);
  assert.ok(wire.points[0].distanceTo(la.frame().tip)<1e-8,'leaves the needle tip');
  assert.ok(wire.points.every(p=>p.z<0),'stays on the LA side');
});

test('thicker wires need the needle out, and it stays until the sheath is across',()=>{
  for(const id of ['j032','amplatz']){
    const b=bench(crossed);
    b.choose(id);
    assert.equal(b.state.needleOut,false);
    assert.equal(b.push(1),'needle');
    assert.ok(b.frame().crossed,'the crossing is not lost');
    b.sheath(.6);
    assert.equal(b.push(1),'needle');
    b.sheath(1);
    assert.equal(b.state.needleOut,true);
    assert.equal(b.frame().needle.length,0);
    assert.equal(b.push(1),null);
    assert.equal(b.frame().wire.place,'lspv');
  }
});

test('on the RA side a thick wire runs up to the SVC and never crosses',()=>{
  for(const pull of [0,.44,.8]){
    const b=bench({pull});
    b.choose('j032');
    assert.equal(b.state.needleOut,true);
    b.push(1);
    const {wire}=b.frame();
    assert.equal(wire.place,pull===.8?'ra':'svc');
    assert.ok(wire.tip.y>1.4);
    assert.ok(wire.points.every(p=>p.z>-.03),'no passage at pull '+pull);
  }
});

test('the sheath is not pulled out of the LA unless a wire holds the crossing',()=>{
  const b=bench(crossed);
  b.sheath(1);b.choose('amplatz');
  assert.equal(b.sheath(0),'access');
  assert.equal(b.state.over,1);
  b.push(1);
  assert.equal(b.sheath(0),null);
  const f=b.frame();
  assert.ok(f.sheath.at(-1).z>=-.01&&f.wire.place==='lspv','wire alone crosses');
  assert.equal(b.push(0),'access');
  assert.equal(b.state.push,RAIL);
  assert.equal(b.choose('j032'),'rail');
  assert.equal(b.state.wire,'amplatz');
  b.sheath(1);
  assert.equal(b.choose('j032'),null);
  assert.equal(b.state.push,0);
  // Reset to the fossa: no leftover crossing.
  Object.assign(b.state,{advance:0});
  assert.equal(b.frame().over,0);
});

test('torque picks the vein or the appendage, and the tip reaches it gradually',()=>{
  const b=bench({...crossed,over:1,needleOut:true,wire:'j032'});
  b.push(.3);
  assert.equal(b.frame().wire.place,'la');
  b.push(1);
  assert.ok(b.frame().wire.tip.x<-.5);
  b.state.wireTo='laa';
  assert.equal(b.frame().wire.place,'laa');
  assert.ok(b.frame().wire.tip.x>.5);
  let last=0;
  for(let p=.05;p<=1;p+=.05){
    b.push(p);
    const path=b.frame().wire.points.slice(0,71);
    const length=path.reduce((s,q,i)=>i?s+q.distanceTo(path[i-1]):0,0);
    assert.ok(length>last);
    last=length;
  }
});

test('the sheath crosses continuously and only the Amplatz straightens it',()=>{
  let z=Infinity;
  for(let i=0;i<=20;i++){
    const f=transseptalFrame(anatomy,{...initialMotion,...crossed,over:i/20});
    assert.ok(f.sheath.at(-1).z<z+1e-9);
    z=f.sheath.at(-1).z;
    assert.ok(f.tip.z<=z+.05,'needle tip never trails far behind the sheath');
  }
  const bow=wire=>{
    const f=transseptalFrame(anatomy,{...initialMotion,...crossed,over:1,needleOut:true,wire,push:1});
    const a=anatomy.lowRa,b=f.target,line=b.clone().sub(a).normalize();
    return Math.max(...f.sheath.filter(p=>p.y>a.y&&p.z>0).map(p=>p.clone().sub(a).cross(line).length()));
  };
  assert.ok(Math.abs(bow('j032')-bow(null))<1e-8);
  assert.ok(bow('amplatz')<bow('j032')*.8);
  assert.deepEqual(Object.values(WIRES).map(w=>w.thick),[false,true,true]);
});

test('shadow plates blend without a jump over the whole cycle',()=>{
  const weight=(blend,i)=>(blend.from===i?1-blend.mix:0)+(blend.to===i?blend.mix:0);
  for(let k=0;k<400;k++){
    const a=plateBlend(k/400),b=plateBlend((k+1)/400);
    assert.ok(a.mix>=0&&a.mix<1);
    for(let i=0;i<14;i++)assert.ok(Math.abs(weight(a,i)-weight(b,i))<.12);
  }
  assert.deepEqual(plateBlend(1),plateBlend(0));
});
