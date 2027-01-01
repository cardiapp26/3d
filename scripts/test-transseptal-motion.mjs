import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3} from 'three';
import {contrastFrame,initialMotion,transseptalFrame,motionForSite,transmitTorque} from '../src/transseptal-motion.js';
import {TS_SITES,siteAt} from '../src/transseptal-sites.js';

const v=(...coords)=>new Vector3(...coords);
const a={center:v(),up:v(0,1,0),normal:v(0,0,-1),anterior:v(1,0,0),radius:.195,
  highSvc:v(0,1.5,.5),midRa:v(0,.4,.6),lowRa:v(0,-.8,.4),ivc:v(0,-1,.3),entry:v(0,-2,.3),
  cs:[v()],electrodes:[v()],pigtail:[v()]};
const sample=changes=>transseptalFrame(a,{...initialMotion,...changes});

test('pullback travels from SVC to FO, with the needle inside the sheath',()=>{
  assert.ok(sample({pull:0}).sheath.at(-1).distanceTo(a.highSvc)<1e-8);
  assert.equal(sample({pull:.44}).contact,false);
  const f=sample({});
  assert.ok(f.sheath.at(-1).distanceTo(a.center)<1e-8);
  assert.ok(f.tip.dot(a.normal)<0);
  assert.ok(sample({angle:130}).target.x>0);
  assert.ok(sample({angle:170}).target.x<0);
  for(const [id,site] of Object.entries(TS_SITES)){
    const expected=siteAt(id,{...a,fossa:a.center});
    assert.ok(expected.distanceTo(sample(motionForSite(site)).target)<1e-8);
  }
});

test('off-fossa and non-contact positions block advance, tent precedes LA crossing',()=>{
  for(const change of [{angle:90},{angle:210},{pull:.4},{pull:1}]){
    const f=sample({...change,advance:1});
    assert.equal(f.advance,0);
    assert.equal(f.crossed,false);
  }
  let depth=-Infinity;
  for(let i=0;i<=100;i++){
    const f=sample({advance:i/100});
    assert.equal(f.crossed,i>55);
    assert.ok(f.tip.z<=-depth+1e-8);
    depth=-f.tip.z;
    assert.equal(f.needle.at(-1),f.tip);
    if(i===55)assert.ok(f.tent>.05);
    if(i===100)assert.ok(!f.tent && depth>.1);
  }
});

test('reference layers switch independently without moving the needle',()=>{
  const f=sample({});
  for(const key of ['cs','pigtail','overlay']){
    const off=sample({[key]:false});
    assert.deepEqual(off.tip,f.tip);
    assert.equal(off.electrodes.length,key==='cs'?0:1);
    assert.equal(off.pigtail.length,key==='pigtail'?0:1);
    assert.equal(off.fossa.length,key==='overlay'?0:65);
  }
});

test('both profiles and curve offsets affect the target and distal direction',()=>{
  const first=sample({model:'BRK-1'}),second=sample({model:'BRK-2'});
  assert.ok(first.height<second.height);
  assert.ok(first.tip.distanceTo(second.tip)>.01);
  assert.ok(first.sheath[76].distanceTo(second.sheath[76])>.01);
  for(const model of ['BRK-1','BRK-2']){
    const directions=[];
    for(const bend of [-15,0,15]){
      const state={model,bend};
      const motion=motionForSite({anterior:.23,superior:-.34},state);
      const f=sample({...state,...motion,advance:1});
      assert.ok(f.crossed);
      assert.ok(Math.abs(f.height+.34)<1e-8&&Math.abs(f.lateral-.23)<1e-8);
      directions.push(f.tip.clone().sub(f.needle[0]).normalize());
    }
    assert.ok(Math.abs(directions[0].angleTo(directions[2])-Math.PI/6)<1e-8);
  }
});

test('push and pull move oppositely, torque reaches the tip before crossing',()=>{
  assert.ok(sample({pull:.74}).target.y>0);
  assert.ok(sample({pull:.86}).target.y<0);
  for(const angle of [120,180]){
    let distal=transmitTorque(150,angle,50);
    const f=sample({angle,distal,advance:1});
    assert.ok(Math.abs(f.lateral)>0&&Math.abs(f.lateral)<Math.abs(sample({angle}).lateral));
    assert.equal(f.advance,0);
    distal=transmitTorque(distal,angle,1300);
    assert.equal(distal,angle);
    assert.ok(sample({angle,distal,advance:1}).crossed);
  }
});

test('sheath tenting alone moves tissue and the covered tip without crossing',()=>{
  const cases=['floppy','normal','fibrotic'].map(septum=>sample({septum,tenting:1}));
  for(const f of cases){
    assert.equal(f.advance,0);
    assert.equal(f.crossed,false);
    assert.ok(f.tip.clone().sub(f.sheath.at(-1)).dot(f.normal)<0);
    assert.ok(Math.abs(f.sheath.at(-1).dot(f.normal)-f.tent)<1e-8);
  }
  const [floppy,normal,scar]=cases;
  assert.ok(floppy.tent>normal.tent&&normal.tent>scar.tent);
  assert.ok(floppy.spread>normal.spread&&normal.thickness<scar.thickness);
  assert.ok(sample({advance:.65}).crossed);
  assert.equal(sample({advance:.65,septum:'floppy'}).crossed,false);
  assert.ok(sample({advance:.98,septum:'floppy'}).crossed);
  const resisted=sample({advance:1,septum:'fibrotic'});
  assert.ok(resisted.resisted&&!resisted.crossed&&resisted.extension<resisted.thickness);
});

test('septal contrast, persistent stain and LA washout reflect position',()=>{
  for(const changes of [{angle:210},{pull:.44},{distal:135}]){
    const f=sample({...changes,tenting:1});
    assert.equal(f.tent,0);
    assert.equal(contrastFrame(f,500),null);
  }
  const septal=sample({septum:'floppy',tenting:.85});
  const stain=sample({septum:'fibrotic',advance:.98});
  const free=sample({advance:.98});
  const dimple=contrastFrame(septal,1000);
  assert.equal(dimple.kind,'septal');
  assert.ok(dimple.points.every(p=>p.dot(septal.normal)<=septal.tent+1e-8));
  assert.equal(contrastFrame(stain,3000).kind,'stain');
  const jet=contrastFrame(free,1100);
  assert.equal(jet.kind,'la');
  assert.ok(jet.points.every(p=>p.dot(free.normal)>0));
  assert.equal(contrastFrame(free,3000),null);
  assert.equal(contrastFrame(stain,5200),null);
});
