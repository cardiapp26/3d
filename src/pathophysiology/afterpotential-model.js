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
  // A rotating ventricular axis changes the projection of successive wide complexes.
  const cycle = (ms-790)/246;
  const angle = cycle*2*Math.PI/9;
  const phase = 2*Math.PI*cycle;
  return ramp((ms-790)/48) * (1.05*Math.cos(angle)*(Math.sin(phase)-.32*Math.sin(2*phase))
    + .39*Math.sin(angle)*Math.cos(phase));
}
