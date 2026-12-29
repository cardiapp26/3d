import * as T from 'three';
import { atlasParts } from '../pathophysiology/heart-atlas.js';
import { mountHeartStage } from '../pathophysiology/heart-stage.js';
import { RINGS, ringPoint3d } from '../pathophysiology/atrial-heart-model.js';
import { ATLAS_CONDUCTION as C } from '../ecg/ecg-atlas-conduction.js';

const point=a=>new T.Vector3(...a);
const ring=angle=>point(ringPoint3d(RINGS.mitral,angle,.51));
const views={right:[-65,8,"both",.81],posteroseptal:[-158,-14,"both",.75],posterior:[174,-10,"both",.75],lateral:[132,14,'both',.78],high:[85,47,'both',.73],his:[-58,16,'both',.7]};
function build(gltf,world){
  const walls=[],points={},groups={};
  for(const part of atlasParts(gltf)){
    if(!['ra','la','rv','lv','cs','svc','ivc'].includes(part.id))continue;
    const mat=new T.MeshStandardMaterial({color:part.color,side:T.DoubleSide,roughness:.6});
    world.add(new T.Mesh(part.geometry(),mat));
    if(part.id!=='cs')walls.push({id:'both',mat});
  }
  function tube(parent,pts,r,color){
    const curve=new T.CatmullRomCurve3(pts);
    const mesh=new T.Mesh(new T.TubeGeometry(curve,48,r,10,false),new T.MeshStandardMaterial({color}));
    parent.add(mesh);
    return mesh;
  }
  function ball(parent,pos,r,color){
    const m=new T.Mesh(new T.SphereGeometry(r,16,12),new T.MeshBasicMaterial({color}));
    m.position.copy(pos);
    parent.add(m);
    return m;
  }
  tube(world,C.his.map(point),.029,0xffbb55);
  tube(world,C.rbb.map(point),.015,0xffbb55);
  points.His=point(C.his[1]);
  points.CS=ring(178);
  const cs=[202,184,166,148,130,112,94].map(ring);
  const csTube=tube(world,cs,.024,0x0b7995);
  const poles=cs.map(p=>ball(world,p,.039,0x6fe4ff));
  for(const site of Object.keys(views)){
    const para=site==='his',group=new T.Group();
    world.add(group);
    const right=site==='right';
    const center=right?point(ringPoint3d(RINGS.tricuspid,270)):para?point([-.48,.33,.12]):
      ring(({high:28,posteroseptal:198,posterior:160})[site]??90);
    const n=right?point(RINGS.tricuspid.normal):para?point([.3,-.9,.3]):point(RINGS.mitral.normal);
    const a=center.clone().addScaledVector(n,-.24),v=center.clone().addScaledVector(n,.23);
    const path=tube(group,[a,center,v],.033,0x2ad89d);
    const catheter=new T.Group();
    group.add(catheter);
    const tip=center.clone().add(para?point([-.09,0,.04]):point([.07,0,-.09]));
    const shaft=tube(catheter,[point([-.95,-1.9,-.48]),point([-.94,-.4,-.52]),right?point([-1.38,.14,-.2]):para?point(C.avn):point([-.74,.2,-.65]),a,tip],.026,0x7c83da);
    for(const u of [.91,.95,1])ball(catheter,shaft.geometry.parameters.path.getPointAt(u),.043,0xf4f2ff);
    const lights=[a,center,v].map((p,i)=>ball(group,p,.061,[0xffcd68,0x52ffc4,0xff8194][i]));
    const head=ball(group,a,.055,0xffffff);
    const block=new T.Mesh(new T.TorusGeometry(.105,.019,10,32),new T.MeshBasicMaterial({color:0xff403c}));
    block.quaternion.setFromUnitVectors(point([0,0,1]),n.clone().normalize());
    group.add(block);
    const focus=ball(group,center,.093,0xff872b);
    focus.visible=false;
    const stimulus=ball(group,a,.085,0xffdb47);
    const spread=new T.Mesh(new T.SphereGeometry(1,20,16),new T.MeshBasicMaterial({transparent:true,opacity:.45,depthWrite:false}));
    group.add(spread);
    groups[site]={focus,block,stimulus,spread,group,path,catheter,n,tip,a,v,center,lights,head};
    Object.assign(points,{[site+'A']:a,[site+'V']:v,[site+'AP']:center,[site+'ABL']:tip.clone()});
  }
  return {walls,groups,points,poles,csTube};
}
export function mountSignalHeart(svg){
  return mountHeartStage(svg,{
    focus:point([-.13,0,-.25]),radius:6.5,glass:.28,
    labelPosition(key,x,y){
      const label=key.replace(/^[a-z]+/,'');
      const [dx,dy]={A:[-65,-60],V:[-58,65],AP:[68,-54],ABL:[86,12],His:[-80,-16],CS:[75,62]}[label];
      return [T.MathUtils.clamp(x+dx,24,492),T.MathUtils.clamp(y+dy,24,384)];
    },
    view:id=>views[id],clear:w=>w==='none'?[]:['both'],build,
    overlay:(id,b,model)=>{
      const g=model.groups[id];
      const short=b.mode==='shortCS';
      model.csTube.geometry.setDrawRange(0,short?48*10*6/3:48*10*6);
      model.poles.forEach((m,i)=>m.visible=!short||i<=2);
      model.points[id+"ABL"].copy(g.tip).addScaledVector(g.n,b.shift ? .22 : 0);
      return ['A','AP','V','ABL','His','CS'].map((name,i)=>{
      const key=i<4?id+name:name;
      return `<path data-line="${key}" stroke="#d3e4ee" opacity=".75" stroke-width="1.4"/><g data-at="${key}"><text fill="${['#ffcd68','#52ffc4','#ff8194','#fff','#ffc967','#6fe4ff'][i]}" stroke="#101d36" stroke-width="4" paint-order="stroke" text-anchor="middle" font-weight="700" font-size="17">${name}</text></g>`;
    }).join('');},
    select(id,{groups,poles}){
      for(const [key,g] of Object.entries(groups))g.group.visible=key===id;
      const {focus,path,catheter,n,a,v,center,lights,head,block,stimulus,spread}=groups[id];

      return state=>{
        if(!state?.beat)return false;
        const {beat:b,t}=state;
        focus.visible=Boolean(b.rf);
        if(b.rf)focus.scale.setScalar(.78+1.12*Math.exp(-(((t-b.k)/10)**2)));
        const shift=b.shift ? .22 : 0;
        const indices=b.mode==='shortCS'?[0,1,2]:[0,2,6];
        poles.forEach((m,i)=>{
          const time=b.cs[indices.indexOf(i)];
          m.scale.setScalar(time!=null&&Math.abs(t-time)<8?2.4:1);
        });
        catheter.position.copy(n).multiplyScalar(shift);

        block.visible=b.proximal||b.distal||b.blocked;
        block.position.lerpVectors(a,v,b.proximal ? .2 : .76);
        stimulus.visible=b.stim!==null&&t>=b.stim&&t<(b.paced?b.v:b.a);
        if(stimulus.visible){
          const target=b.paced?v:a;
          stimulus.position.copy(target).addScaledVector(n,b.paced ? .28*(b.v-t)/(b.v-b.stim):-.48*(b.a-t)/(b.a-b.stim));
        }
        const vent=b.retro?b.blocked||t<b.a:t>=b.v,age=t-(vent?b.v:b.a);
        spread.visible=age>=0&&age<50;
        spread.position.copy(vent?v:a);
        spread.material.color.set(vent?0xff718e:0xffcd68);
        spread.material.opacity=.52*(1-age/50);
        spread.scale.setScalar(.08+Math.max(0,age)*.009);
        path.material.color.set(b.proximal||b.distal||b.blocked?0xc77961:0x2ad89d);
        [b.a,b.k,b.v].forEach((ms,j)=>{
          lights[j].scale.setScalar(ms!==null&&Math.abs(t-ms)<9?1.85:.75);
        });
        if(b.auto){
          head.visible=t>=b.k&&t<=b.a;
          head.position.lerpVectors(center,a,(t-b.k)/(b.a-b.k));
          return true;
        }
        if(b.retro){
          head.visible=t>=b.v&&t<=(b.blocked?b.v+12:b.a);
          if(t<b.v+25)head.position.lerpVectors(v,center,(t-b.v)/25);
          else if(!b.blocked)head.position.lerpVectors(center,a,(t-b.k)/(b.a-b.k));
          return true;
        }
        const stop=b.proximal?b.a+13:b.distal||b.paced?b.k:b.v;
        head.visible=t>=b.a&&t<=stop;
        if(t<94)head.position.lerpVectors(a,center,(t-b.a)/34);
        else if(b.bypass)head.position.lerpVectors(center,v,(t-94)/(b.v-94));
        else head.position.copy(center);
        return true;
      };
    },
    flat:{art:()=>'<text x="40" y="180" fill="white">3D · WebGL</text>',animator:()=>()=>{}}
  });
}
