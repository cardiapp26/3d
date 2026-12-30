import { dadFrame } from './digoxin-dad.js';

// Illustrative times in ms. Both comparisons share the first ventricular activation at 180 ms.
const ramp = u => (1-Math.cos(Math.PI*Math.max(0,Math.min(1,u))))/2;
const wave = (x,peak,width) => Math.exp(-(((x-peak)/width)**2));
export const windowMs = 4000;

export function eadFrame(ms) {
  const normal = dadFrame(ms,false);
  const voltage = ms < 360 ? normal.vm : -3 - 26*ramp((ms-360)/155)
    + 32*ramp((ms-515)/75) - 93*ramp((ms-590)/145);
  const opening = ms>=180 && ms<310 ? 1-ramp((ms-195)/115)
    : ramp((ms-505)/47)*(1-ramp((ms-552)/70));
  return {voltage, opening};
}

function sinus(ms) {
  return (ms < 300 ? dadFrame(ms,false).ecg : 0) + .36*wave(ms,615,101);
}

export function rhythm(ms, mode) {
  if (mode==='local' || ms<600) return sinus(ms%1000);
  if (ms<790) {
    return sinus(ms)*(1-ramp((ms-600)/40)) + wave(ms,645,26)-.8*wave(ms,706,38);
  }
  if (mode==='single') return -.32*wave(ms,880,57) + (ms>=1600 ? sinus((ms-1600)%1000) : 0);
  return torsadesFrame(ms).x;
}

export const onset = 790, interval = 246;
export const frontalLeads = [
  {lead:'I',axis:[1,0,0]}, {lead:'II',axis:[.5,-Math.sqrt(3)/2,0]}, {lead:'aVF',axis:[0,-1,0]}
];

// Atlas +Y points cranially. Clinical angles increase toward the feet.
// Teaching model of changing activation direction, not an inverse ECG solution.
export function torsadesFrame(ms) {
  if(ms<onset){
    const x=rhythm(ms,'single');
    return {beat:-1,x,y:-x,active:(ms>=180&&ms<270)||ms>=600};
  }
  const beat=Math.floor((ms-onset)/interval);
  const local=ms-onset-beat*interval;
  const degrees=(beat*40+180)%360-180;
  const angle=degrees*Math.PI/180;
  const dx=Math.cos(angle),dy=-Math.sin(angle);
  // Transverse component integrates to zero over the wide QRS.
  const phase=Math.PI*local/144;
  const active=local<144;
  const along=active ? Math.sin(phase)**2 : -.42*Math.sin(Math.PI*(local-144)/(interval-144))**2;
  const across=active ? .23*Math.sin(2*phase) : 0;
  return {beat,local,degrees,dx,dy,active,x:dx*along-dy*across,y:dy*along+dx*across};
}

export function projectLead({x,y},{axis}) {
  return x*axis[0]+y*axis[1];
}
