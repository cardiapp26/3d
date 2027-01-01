import {MathUtils,Vector3} from 'three';
import {smoothAlong} from './overlay-follow.js';
import {cardiacShadow} from './transseptal-shadow.js';

/*
 * The simulator on the beating heart. Devices, fossa and landmarks take the
 * same displacement field as the 3D atlas (overlay-follow.js), so every view
 * shows one pose. The soft-tissue shadow is rasterized once per phase below
 * and blended between neighbours.
 */
const PHASES=[0,.05,.1,.18,.3,.36,.4,.45,.53,.58,.64,.71,.79,.88];
const VIEWS={RAO:-30,LAO:30};
const {smoothstep}=MathUtils;
const SMOOTH_LENGTH=.12;

/** Neighbouring plates and blend weight for a cycle phase. */
export function plateBlend(phase){
  const p=((phase%1)+1)%1;
  let i=PHASES.length-1;
  while(PHASES[i]>p)i--;
  const next=(i+1)%PHASES.length;
  const end=next?PHASES[next]:1;
  return {from:i,to:next,mix:(p-PHASES[i])/(end-PHASES[i])};
}

export function createBeat(getHeart){
  const plates={RAO:[],LAO:[]}, rest={};
  const bindings=new WeakMap();
  let task=0;
  const meshes=id=>getHeart().getMeshes(id);

  /** Still plates at once, then one phase at a time so the page stays responsive. */
  function prepare(onPlate){
    if(!rest.RAO)getHeart().withRestPose(()=>{
      for(const view in VIEWS)rest[view]=cardiacShadow(meshes,VIEWS[view]);
    });
    clearTimeout(task);
    const step=()=>{
      const i=PHASES.findIndex((_,k)=>!plates.LAO[k]);
      if(i<0)return;
      getHeart().withBeatPose(PHASES[i],()=>{
        for(const view in VIEWS)plates[view][i]=cardiacShadow(meshes,VIEWS[view]);
      });
      onPlate?.();
      task=setTimeout(step,30);
    };
    task=setTimeout(step,60);
  }

  const live=()=>{
    const field=getHeart().getPointField();
    return field&&field.stamp()>=0?field:null;
  };

  /** Shadow painter of one view for the current heart pose. */
  function shadow(view){
    const {phase}=getHeart().getCycleState();
    const {from,to,mix}=plateBlend(phase);
    const a=plates[view][from],b=plates[view][to];
    if(!live()||!a||!b)return rest[view];
    return (ctx,...at)=>{
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha=alpha*(1-mix);a(ctx,...at);
      ctx.globalAlpha=alpha*mix;b(ctx,...at);
      ctx.globalAlpha=alpha;
    };
  }

  // One binding per point list. Frames build new lists when the operator moves
  // something, the anatomy lists stay the same objects.
  function offsets(field,points,tube){
    let record=bindings.get(points);
    if(!record){
      const flat=new Float32Array(points.length*3);
      points.forEach((p,i)=>p.toArray(flat,3*i));
      let length=0;
      for(let i=1;i<points.length;i++)length+=points[i].distanceTo(points[i-1]);
      const spacing=Math.max(.005,length/Math.max(1,points.length-1));
      record={binding:field.bind(flat),out:new Float32Array(flat.length),
        passes:tube?Math.min(120,Math.round(2*(SMOOTH_LENGTH/spacing)**2)):0};
      bindings.set(points,record);
    }
    field.displace(record.binding,record.out);
    if(record.passes)smoothAlong(record.out,false,record.passes);
    return record.out;
  }
  const shifted=(points,out)=>points.map((p,i)=>new Vector3(p.x+out[3*i],p.y+out[3*i+1],p.z+out[3*i+2]));

  /** The frame in the current heart pose. `rest` keeps the original, `shift` is the fossa displacement. */
  function move(frame){
    const field=live();
    if(!field)return {...frame,rest:frame,shift:new Vector3()};
    const follow=(points,tube=true)=>points.length?shifted(points,offsets(field,points,tube)):points;
    frame.anchor??=[frame.target];
    const at=new Vector3().fromArray(offsets(field,frame.anchor,false));
    // On the septum the tip keeps its contact point, so the last part of the shaft eases onto it.
    const held=frame.contact&&!frame.over;
    const body=offsets(field,frame.sheath,true);
    const n=frame.sheath.length;
    const sheath=frame.sheath.map((p,i)=>{
      const own=new Vector3().fromArray(body,3*i);
      if(held)own.lerp(at,smoothstep(i,n-26,n-1));
      return own.add(p);
    });
    const tipShift=sheath.at(-1).clone().sub(frame.sheath.at(-1));
    const rigid=p=>p.clone().add(tipShift);
    let wire=frame.wire;
    if(wire?.points.length){
      const own=offsets(field,wire.points,true);
      const points=wire.points.map((p,i)=>tipShift.clone().lerp(new Vector3().fromArray(own,3*i),smoothstep(i,0,14)).add(p));
      wire={...wire,points,tip:points.at(-1)};
    }else if(wire)wire={...wire,tip:rigid(wire.tip)};
    return {...frame,rest:frame,shift:at,sheath,wire,
      needle:frame.needle.map(rigid),tip:rigid(frame.tip),target:frame.target.clone().add(at),
      trail:frame.trail?.map(rigid),
      contrast:frame.contrast&&{...frame.contrast,points:frame.contrast.points.map(rigid)},
      fossa:follow(frame.fossa,false),cs:follow(frame.cs),electrodes:follow(frame.electrodes,false),pigtail:follow(frame.pigtail)};
  }
  return {prepare,shadow,move,stop(){clearTimeout(task);},
    stamp:()=>getHeart().getPointField()?.stamp()??-1,
    ready:()=>plates.LAO.filter(Boolean).length===PHASES.length};
}
