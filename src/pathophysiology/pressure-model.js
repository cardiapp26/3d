// Independent teaching controls. Ignore right atrial pressure and use the
// resting one-third pulse pressure approximation, not a clinical predictor.
export const baseline = [70,70,19,1.75];
export function pressures([hr,sv,svr,compliance]) {
  const co = hr*sv/1000, map = co*svr, pp = sv/compliance;
  return {co,map,pp,sys:Math.round(map + 2*pp/3),dia:Math.round(map - pp/3)};
}

// Only I and V are tied to pressure landmarks. II–IV are illustrative.
export function phaseAt(cuff,{sys,dia}) {
  if (cuff>sys) return 0;
  if (cuff<=dia) return 5;
  const ratio = (sys-cuff)/(sys-dia);
  return ratio<.18 ? 1 : ratio<.45 ? 2 : ratio<.8 ? 3 : 4;
}

export function pulse(u) {
  if (u<=.2) return (1-Math.cos(Math.PI*u/.2))/2;
  const decay = Math.exp(-3*(u-.2));
  return (decay-Math.exp(-2.4))/(1-Math.exp(-2.4)) - .085*Math.exp(-(((u-.47)/.025)**2));
}

// Original damped transients with a filtered noise component for phase II.
// Reproducible synthesis, not patient recordings.
export function soundSamples(phase, rate) {
  const out = new Float32Array(Math.ceil(rate*.2));
  if (!phase || phase===5) return out;
  const freq = [0,104,84,135,69][phase], level = [0,.43,.33,.55,.21][phase];
  let seed = 17, noise = 0;
  for (let i=0;i<out.length;i++) {
    seed = (1664525*seed+1013904223)>>>0;
    noise += .09*(seed/2147483648-1-noise);
    const t = i/rate, angle = 2*Math.PI*freq*t;
    const knock = Math.sin(angle)+.38*Math.sin(1.94*angle);
    out[i] = level*Math.min(1,t*380)*(knock*Math.exp(-48*t)+noise*(phase===2?2.8:.45)*Math.exp(-21*t));
  }
  return out;
}
