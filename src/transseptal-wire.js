import {CatmullRomCurve3,MathUtils,Vector3} from 'three';

/*
 * Guidewires of the transseptal simulator. Pure geometry and rules, no DOM.
 *
 * What goes through what:
 * - 0.014 inch floppy wire: runs inside the BRK needle. With the needle across
 *   it slides on into a left pulmonary vein; against the septum it does not
 *   move (research/eapci/transseptal-digest.md section 4;
 *   hmpgloballearningnetwork.com/site/jic/articles/guidewire-technique-transseptal-puncture).
 * - 0.032 inch J wire and 0.035 inch Amplatz: as wide as or wider than the 21 G
 *   needle tip (0.032 inch outside), so the needle has to come out first.
 * - A supportive 0.035 inch Amplatz goes to the LSPV once the dilator is in the
 *   LA and carries the exchange (PMC10692349).
 * Sheath control: counterclockwise torque turns the tip anterior (LAA),
 * clockwise posterior (left pulmonary veins).
 *
 * Lengths are atlas units (about 3.5 cm). Slack, tip curls and the sheath
 * straightening are teaching shapes, not measured stiffness.
 */
export const WIRES=Object.freeze({
  floppy:{size:'0.014',thick:false,slack:.17,radius:.1,sweep:1.2,soft:.86,color:'#c6a5ff'},
  j032:{size:'0.032',thick:true,slack:.07,radius:.072,sweep:3.5,soft:.3,color:'#5fe39a'},
  amplatz:{size:'0.035',thick:true,slack:0,radius:.13,sweep:.8,soft:.5,color:'#ffb454',stiff:true}
});
export const WIRE_TARGETS=['lspv','laa'];
// Wire advance from which it holds the septal crossing without needle or sheath.
export const RAIL=.35;

const {clamp,smoothstep}=MathUtils;
const thick=wire=>Boolean(WIRES[wire]?.thick);
export const isStiff=wire=>Boolean(WIRES[wire]?.stiff);

/** The wire alone keeps the crossing: needle out, sheath pulled back over it. */
const onRail=frame=>frame.crossed&&frame.needleOut&&frame.over<1;

/** How far the chosen wire may go now, and what stops it. */
export function wireGate(frame,wire){
  if(!WIRES[wire])return {max:0,reason:null};
  if(thick(wire)&&!frame.needleOut)return {max:0,reason:'needle'};
  if(!thick(wire)&&frame.contact&&!frame.crossed)return {max:0,reason:'septum'};
  return {max:1,reason:null};
}

/* Operator actions. Each returns the state changes; `refused` names the rule that stopped it. */

export function chooseWire(state,frame,wire){
  if(onRail(frame))return {refused:'rail'};
  const next={wire:WIRES[wire]?wire:null,push:0};
  // In the RA the needle is exchanged freely. Across the septum it stays until the sheath follows.
  if(!frame.crossed)next.needleOut=thick(wire);
  else if(frame.over>=1)next.needleOut=Boolean(state.needleOut)||thick(wire);
  else next.needleOut=false;
  return next;
}

export function moveSheath(state,frame,value){
  if(!frame.crossed)return {over:0};
  const over=clamp(value,0,1);
  if(over<1&&frame.needleOut&&(state.push??0)<RAIL)return {over:1,refused:'access'};
  return {over,needleOut:Boolean(state.needleOut)||(over>=1&&thick(state.wire))};
}

export function pushWire(state,frame,value){
  const {max,reason}=wireGate(frame,state.wire);
  if(!max)return {push:0,refused:value>0?reason:undefined};
  if(onRail(frame)&&value<RAIL)return {push:RAIL,refused:'access'};
  return {push:clamp(value,0,max)};
}

// J or angled tip: an arc that leaves the tangent toward `side`.
function curl(tip,tangent,side,{radius,sweep}){
  const across=side.clone().addScaledVector(tangent,-side.dot(tangent));
  if(across.lengthSq()<1e-6)across.set(0,1,0).addScaledVector(tangent,-tangent.y);
  across.normalize();
  return Array.from({length:14},(_,i)=>{
    const a=sweep*(i+1)/14;
    return tip.clone().addScaledVector(tangent,radius*Math.sin(a)).addScaledVector(across,radius*(1-Math.cos(a)));
  });
}

/**
 * Part of the wire outside the needle or sheath.
 * place: svc | ra | septum | needle | la | lspv | laa
 */
export function wireFrame(anatomy,frame,state){
  const wire=WIRES[state.wire];
  if(!wire)return null;
  const {reason}=wireGate(frame,state.wire);
  const base={id:state.wire,...wire,points:[],soft:0,reason};
  const push=reason?0:clamp(state.push??0,0,1);
  const exit=wire.thick||frame.needleOut?frame.sheath.at(-1):frame.tip;
  if(!push)return {...base,push,place:reason,tip:exit};

  const {axis,up,normal,highSvc}=frame;
  const route=[exit.clone(),exit.clone().addScaledVector(axis,.1)];
  let entered=1,target=null;
  if(frame.crossed){
    target=WIRE_TARGETS.includes(state.wireTo)?state.wireTo:'lspv';
    const far=anatomy.routes[target];
    const middle=exit.clone().lerp(far[0],.52);
    middle.addScaledVector(up,-wire.slack).addScaledVector(normal,wire.slack*.7);
    route.push(middle,...far.map(p=>p.clone()));
    entered=route.length-far.length;
  }else{
    // Uncrossed wires run up the RA side into the SVC and leave the field.
    if(frame.contact)route[1].copy(exit).addScaledVector(normal,-.09).addScaledVector(up,.13);
    if(highSvc.y-exit.y>.3)route.push(exit.clone().lerp(highSvc,.5).addScaledVector(normal,-.05-wire.slack*.4),highSvc.clone());
    for(const rise of [.35,.9])route.push(highSvc.clone().add(new Vector3(.02,rise,.03+rise*.05)));
  }
  const curve=new CatmullRomCurve3(route,false,'centripetal');
  const count=70;
  const points=Array.from({length:count+1},(_,i)=>curve.getPointAt(push*i/count));
  const length=curve.getLength()*push;
  const unfold=smoothstep(length,.05,.3);
  const tangent=curve.getTangentAt(push);
  const tip=curl(points.at(-1),tangent,target==='laa'?up:frame.anterior,{radius:wire.radius,sweep:wire.sweep*unfold});
  points.push(...tip);
  const reached=curve.getUtoTmapping(push)*(route.length-1)>=entered;
  const place=frame.crossed?(reached?target:'la'):frame.contact||highSvc.y-points.at(-1).y>.25?'ra':'svc';
  return {...base,push,points,place,tip:points.at(-1),soft:Math.min(1,wire.soft/Math.max(length,.01))};
}
