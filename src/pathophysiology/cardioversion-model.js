import {dadFrame} from './digoxin-dad.js';
import {fibrillationFrame,vfMs} from './fibrillation-model.js';
import {pulseAt} from './defibrillation-model.js';

// Irregular ventricular response in AF. All times are illustrative, in ms.
export const peaks=[210,765,1440,1930,2570];
export const rPeak=peaks.at(-1), tPeak=rPeak+216;
export const loopPeriod=192;
export function afFrame(ms){
  const peak=peaks.findLast(p=>p<=ms+36)??peaks[0];
  const local=ms-peak+216;
  const ventricular=local>=180?dadFrame(local,false).ecg:0;
  const atrial=fibrillationFrame(vfMs+ms);
  return {local,atrial,x:.55*ventricular+.06*atrial.x,y:-.84*ventricular+.06*atrial.y};
}

export function cardioversionFrame(ms,onT){
  const shock=onT?tPeak:rPeak;
  const age=ms-shock;
  if(age<0){
    const stage=ms<rPeak-310?'af':ms<rPeak?'wait':ms<tPeak-41?'missed':'vulnerable';
    return {...afFrame(ms),stage};
  }
  if(age<12){
    const pulse=pulseAt(age);
    return {...pulse,stage:'shock',atrial:pulse,local:shock-rPeak+216};
  }
  if(!onT){
    if(age<800)return {stage:'pause',recovery:Math.max(0,1-age/320),x:0,y:0};
    const local=(age-800)%900;
    const signal=dadFrame(local,false).ecg;
    return {stage:'sinus',local,x:.55*signal,y:-.84*signal};
  }
  const elapsed=age-12;
  const vf=fibrillationFrame(vfMs+elapsed);
  const mix=Math.min(1,Math.max(0,(elapsed-340)/220));
  const turn=2*Math.PI*elapsed/loopPeriod;
  const amplitude=Math.min(1,elapsed/50)*.72;
  return {...vf,stage:mix===1?'vf':'reentry',mix,turn:mix===1?undefined:turn,
    x:mix*vf.x+(1-mix)*amplitude*Math.sin(turn),
    y:mix*vf.y-(1-mix)*amplitude*Math.cos(turn)};
}
