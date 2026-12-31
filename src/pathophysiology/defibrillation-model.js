import {fibrillationFrame,vfMs} from './fibrillation-model.js';
import {dadFrame} from './digoxin-dad.js';

// Illustrative recording times, not device settings. Only playback stretches
// the pulse. The ECG always uses elapsed recording time.
export const duration=8000, shock=2000, reverse=shock+7, end=shock+12, restart=3100;
const stretch=100;
export function shockTimeline(at){
  const playback=ms=>ms+(stretch-1)*Math.max(0,Math.min(ms,at+12)-at);
  const playDuration=playback(duration);
  const phaseAt=ms=>playback(ms)/playDuration;
  function timeAt(phase){
    const t=phase*playDuration;
    return t<=at?t:t<playback(at+12)?at+(t-at)/stretch:t-(playDuration-duration);
  }
  return {phaseAt,timeAt,playDuration};
}
export const {phaseAt,timeAt,playDuration}=shockTimeline(shock);

export function pulseAt(age){
  const first=age<7;
  const field=first?1:-.78;
  const artifact=field*Math.exp(-(first?age:age-7)/15);
  return {field,x:artifact,y:-.64*artifact};
}

export function defibFrame(ms,recurs=false){
  if(ms<shock)return {...fibrillationFrame(ms+vfMs),stage:'vf'};
  if(ms<end){
    return {...fibrillationFrame(shock+vfMs),stage:ms<reverse?'first':'second',
      mix:Math.max(0,1-(ms-shock)/5),...pulseAt(ms-shock)};
  }
  if(recurs && ms>=end+450){
    const strength=Math.min(1,(ms-end-450)/130);
    const f=fibrillationFrame(ms+vfMs);
    return {...f,stage:'recur',mix:strength,x:f.x*strength,y:f.y*strength};
  }
  if(ms<restart)return {stage:'pause',x:0,y:0,recovery:Math.max(0,1-(ms-end)/330)};
  const local=(ms-restart)%1000;
  const signal=dadFrame(local,false).ecg;
  return {stage:'organised',local,x:.55*signal,y:-.84*signal};
}
