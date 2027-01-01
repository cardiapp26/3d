// Frontal projections in mV. Augmented lead axes have sqrt(3)/2 of bipolar gain.
// Precordial ST offsets are independent illustrations, not frontal projections.
export const axes={I:0,II:60,III:120,aVR:-150,aVL:-30,aVF:90};
export const cases=[
  {id:'d1',angle:-40,mirror:'III',chest:[0,.24,0,0,0,0],focus:[189,167]},
  {id:'inferior',angle:110,mirror:'aVL',chest:[0,0,0,0,0,0],focus:[142,229]},
  {id:'inferolateral',angle:30,mirror:'aVR',chest:[0,0,0,0,.19,.23],focus:[205,207]},
  {id:'anterior',angle:-10,mirror:'III',chest:[.14,.34,.39,.28,.06,0],focus:[167,205]}
];
export function project(lead,angle){
  return Math.cos((angle-axes[lead])*Math.PI/180)*(lead.startsWith('a')?Math.sqrt(3)/2:1);
}
export function offset(c,lead,angle){
  return lead in axes?project(lead,angle)*(c.gain ?? (c.id==='anterior' ? .08 : .28)):c.chest[+lead[1]-1];
}
// Illustrative 800 ms beat, isoelectric PR, J at 320 ms.
export function beat(c,lead,angle,stage,ms){
  const v=lead in axes?0:+lead[1];
  const gain=v?1:project(lead,55);
  const st=offset(c,lead,angle);
  const local=v?Number(st>.095):st/.28;
  const bell=(center,width)=>Math.exp(-.5*((ms-center)/width)**2);
  const r=v?[0,.18,.36,.76,1.16,1.1,.9][v]:gain;
  const s=v?[0,.82,.94,.73,.36,.2,.1][v]:.14*gain;
  const scar=local*[0,0,.12,.68,.68][stage];
  const plateau=Math.max(0,Math.min(1,(ms-302)/18,(540-ms)/142));
  const t=v?(v===1?-.06:.31):.28*gain;
  return .11*gain*bell(112,19)-.06*gain*bell(242,7)-scar*.55*bell(242,14)
    +(r-scar)*bell(268,9)-s*bell(294,8)
    +st*[0,.22,1,.25,0][stage]*plateau
    +t*bell(499,43)+local*[0,.38,.1,-.67,-.4][stage]*bell(499,stage===1?59:43);
}

// Illustrative LCx variants. Neither OM takeoff nor dominance uniquely predicts ST.
export function territory(artery,proximal,inferior){
  if(artery==='LAD')return cases.find(c=>c.id==='anterior');
  if(artery==='RCA')return {...cases.find(c=>c.id==='inferior'),
    chest:proximal?[.13,-.03,-.05,0,0,0]:[-.1,-.15,-.09,0,0,0]};
  return {
    id:'lcx',angle:inferior?(proximal?62:82):(proximal?-12:20),
    gain:inferior?.22:(proximal?.19:.032),
    chest:[-.08,-.18,-.12,0,proximal?.16:.02,proximal?.21:.04]
  };
}

// Limb leads in anatomical order, 30 degrees apart. −aVR closes the gap between I and II.
export const cabrera=[['aVL',1],['I',1],['aVR',-1],['II',1],['aVF',1],['III',1]];
// Example directions for inferior injury, mirrored about aVF (+90°), where II equals III and I is zero.
export const inferiorPair={RCA:115,LCx:65};
const inferiorCase={id:'pair',gain:.28};
/** ST of the six limb leads (mV), Cabrera order, for one frontal injury direction. */
export function cabreraST(angle){
  return cabrera.map(([lead,sign])=>({
    lead,sign,label:(sign<0?'−':'')+lead,axis:axes[lead]+(sign<0?180:0),
    st:sign*offset(inferiorCase,lead,angle),
    beat:ms=>sign*beat(inferiorCase,lead,angle,2,ms)
  }));
}
/** II − III equals lead I, so the comparison and the sign of ST in lead I are one finding. */
export function inferiorReading(angle){
  const st=Object.fromEntries(cabreraST(angle).map(x=>[x.label,x.st]));
  const gap=st.III-st.II;
  return {gap,leadI:st.I,favors:Math.abs(gap)<.035?null:gap>0?'RCA':'LCx'};
}
