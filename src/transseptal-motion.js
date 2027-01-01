import {CatmullRomCurve3, MathUtils} from 'three';
import {isStiff,wireFrame} from './transseptal-wire.js';

export const initialMotion={angle:150,pull:.8,advance:0,over:0,needleOut:false,wire:null,push:0,wireTo:'lspv'};
const {clamp,smoothstep}=MathUtils;
// Illustrative sheath travel past the septum once it follows the needle.
const SHEATH_REACH=.34;

// Qualitative teaching cases. The control represents operator input, not
// measured needle travel, applied force or a clinical puncture threshold.
const septa={
  normal:{peak:.06,spread:.071,release:.55,recoil:.82,thickness:.014},
  floppy:{peak:.159,spread:.34,release:.76,recoil:.96,thickness:.009},
  fibrotic:{peak:.024,spread:.043,release:null,recoil:null,thickness:.045}
};

function tissueResponse(scenario,advance,tenting){
  const septum=Object.hasOwn(septa,scenario)?scenario:'normal';
  const {peak,spread,release,recoil,thickness}=septa[septum];
  const crossed=release!==null&&advance>release;
  const resisted=release===null&&advance>=.55;
  const loading=tenting+(1-tenting)*smoothstep(advance,0,release??.65);
  const tent=peak*loading*(crossed?1-smoothstep(advance,release,recoil):1);
  const extension=crossed?(advance-release)*.32+peak-tent:
    -.038*(1-smoothstep(advance,0,.4))+(resisted?thickness*.45*smoothstep(advance,.55,.8):0);
  return {septum,spread,thickness,crossed,resisted,tent,extension};
}

// BRK-1 has the tighter curve. The separation and travel are illustrative,
// not factory bend angles, material properties or insertion depths.
function profile(state){
  const model=state.model==='BRK-2'?'BRK-2':'BRK-1';
  const bend=clamp(state.bend??0,-15,15);
  return {model,bend,delta:bend-(model==='BRK-2'?14:0)};
}

export function motionForSite({anterior,superior},state={}){
  return {angle:150-36*anterior,pull:.8-.14*(superior+profile(state).delta/48),advance:0};
}

export function transmitTorque(distal,angle,ms){
  const gap=(angle-distal)*Math.exp(-ms/140);
  return Math.abs(gap)<.1?angle:angle-gap;
}

// The ring is fixed on the atlas: one copy per anatomy keeps its beat binding valid.
const rings=new WeakMap();
function fossaRing(anatomy){
  let ring=rings.get(anatomy);
  if(!ring){
    const {center,up,anterior,radius}=anatomy;
    ring=Array.from({length:65},(_,i)=>{
      const a=Math.PI*i/32;
      return center.clone().addScaledVector(anterior,1.16*radius*Math.cos(a)).addScaledVector(up,radius*Math.sin(a));
    });
    rings.set(anatomy,ring);
  }
  return ring;
}

export function transseptalFrame(anatomy,state){
  const {center,normal,up,anterior,radius,entry,ivc,lowRa,midRa,highSvc}=anatomy;
  const angle=clamp(state.angle,90,210),pull=clamp(state.pull,0,1);
  const {model,bend,delta}=profile(state);
  const distal=clamp(state.distal??angle,90,210);
  const lateral=(150-distal)/36, height=(.8-pull)/.14-delta/48;
  const target=center.clone().addScaledVector(anterior,lateral*radius).addScaledVector(up,height*radius);
  const inside=Math.hypot(lateral/1.16,height)<1;
  const contact=pull>=.61;
  const engaged=inside&&contact&&angle===distal;
  const advance=engaged?clamp(state.advance,0,1):0;
  const tenting=engaged?clamp(state.tenting??0,0,1):0;
  const tissue=tissueResponse(state.septum,advance,tenting);
  const {tent,extension,crossed}=tissue;
  const over=crossed?clamp(state.over??0,0,1):0;
  const needleOut=Boolean(state.needleOut);
  const direction=normal.clone().addScaledVector(anterior,lateral*.32).normalize()
    .addScaledVector(up,-Math.tan(MathUtils.degToRad(delta))).normalize();
  const approach=smoothstep(pull,.22,.61);
  const parked=highSvc.clone().lerp(midRa,smoothstep(pull,0,.56));
  parked.addScaledVector(anterior,lateral*.068);
  const shoulder=target.clone().addScaledVector(direction,-.23+delta*.003);
  const end=parked.clone().lerp(target.clone().addScaledVector(normal,tent),approach);
  const tangent=up.clone().addScaledVector(anterior,lateral*.19).lerp(direction,approach).normalize();
  const elbow=parked.clone().addScaledVector(up,-.26).lerp(shoulder,approach);
  // A stiff wire straightens the sheath between the IVC and the septum.
  const rail=crossed&&isStiff(state.wire)?smoothstep(state.push??0,.1,.6):0;
  if(rail)elbow.lerp(lowRa.clone().lerp(end,.6),.6*rail);
  const spine=[entry,ivc,lowRa,elbow,end.clone().addScaledVector(tangent,-.09),end];
  // Past the septum the sheath bends from the needle axis toward the left veins.
  const travel=SHEATH_REACH*over;
  const axis=tangent.clone();
  let head=end;
  if(over){
    const aim=anatomy.routes?anatomy.routes.lspv[0].clone().sub(end).normalize():tangent;
    axis.lerp(aim,.55*over).normalize();
    head=end.clone().addScaledVector(tangent.clone().lerp(axis,.5).normalize(),travel);
    spine.push(head);
  }
  const sheath=new CatmullRomCurve3(spine).getSpacedPoints(80);
  // The needle holds still while the sheath covers it, then stays inside the dilator.
  const tip=needleOut?head.clone():extension>=travel-.035?end.clone().addScaledVector(tangent,extension):
    head.clone().addScaledVector(axis,-.035);
  const needle=needleOut?[]:[(over?head:end).clone().addScaledVector(axis,-.085),tip];
  const frame={lateral,height,highSvc,center,normal,up,anterior,radius,angle,distal,model,bend,delta,pull,advance,tenting,contact,inside,...tissue,
    over,needleOut,axis,sheath,needle,tip,target,fossa:state.overlay===false?[]:fossaRing(anatomy),cs:state.cs===false?[]:anatomy.cs,
    electrodes:state.cs===false?[]:anatomy.electrodes,pigtail:state.pigtail===false?[]:anatomy.pigtail};
  frame.wire=wireFrame(anatomy,frame,state);
  return frame;
}

// One bolus in atlas coordinates for both oblique projections. Local pooling
// follows the dimple on the RA side. Only a crossed tip emits into the LA.
export function contrastFrame(frame,ms){
  if(!frame.contact||!frame.inside||frame.angle!==frame.distal||ms<0)return null;
  const {crossed,resisted,normal,up,anterior,tip,target,tent,spread,radius}=frame;
  const kind=crossed?'la':resisted?'stain':'septal';
  const t=ms/(crossed?2700:resisted?5100:3400);
  if(t>=1)return null;
  const opacity=smoothstep(t,0,.09)*(1-smoothstep(t,resisted?.72:.37,1));
  const points=[];
  const axis=frame.axis;
  for(let i=0;i<80;i++){
    const a=i*2.39996;
    const f=Math.sqrt(i/80);
    const wave=1+.14*Math.sin(3*a+t*6)+.09*Math.cos(5*a);
    const d=f*wave*smoothstep(t,0,resisted?.18:.38);
    if(crossed){
      const travel=(.13+.54*t)*d;
      const p=tip.clone().addScaledVector(axis,travel)
        .addScaledVector(up,travel*(.77*Math.sin(a)-.47*t))
        .addScaledVector(anterior,travel*.85*Math.cos(a));
      points.push(p);
    }else{
      const r=d*radius*(resisted?.77:1.02);
      const depth=tent*Math.exp(-((r/radius)**2)/spread)+(resisted?frame.extension:0);
      points.push(target.clone().addScaledVector(normal,depth)
        .addScaledVector(up,r*Math.sin(a)).addScaledVector(anterior,r*Math.cos(a)));
    }
  }
  return {kind,opacity,points,size:crossed?.052+.14*t:resisted?.046:.048};
}
