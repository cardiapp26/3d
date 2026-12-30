import {onset,interval,torsadesFrame} from './afterpotential-model.js';

export const breakMs=onset+9*interval;
export const vfMs=breakMs+580;
export const vfDuration=6000;

// Illustrative spatial frequencies in atlas coordinates and periods in ms.
// Interference creates moving phase singularities, not anatomical pacing sites.
export const modes=[
  [4,0,1,207],[2,-7,-2,174],[-6,3,4,191],
  [5,5,-3,144],[-3,-5,6,229],[-7,-2,-4,163],[1,6,5,135]
];

export function fibrillationFrame(ms){
  if(ms<breakMs)return torsadesFrame(ms);
  const elapsed=ms-breakMs;
  const u=Math.min(1,elapsed/(vfMs-breakMs));
  const mix=u*u*(3-2*u);
  const phases=[];
  let x=0,y=0;
  // Project the same oscillating components that drive the ventricular surface.
  modes.forEach(([a,b,c,period],i)=>{
    const phase=elapsed*2*Math.PI/period+i*2.3+.64*Math.sin(elapsed/(94+13*i)+i);
    phases.push(phase);
    const signal=(Math.sin(phase)+.18*Math.sin(2*phase))*.29/Math.hypot(a,b,c);
    x+=a*signal;
    y+=b*signal;
  });
  const organised=torsadesFrame(ms);
  return {beat:-1,active:false,stage:ms<vfMs?'break':'vf',mix,phases,
    x:organised.x*(1-mix)+x*mix,y:organised.y*(1-mix)+y*mix};
}
