import {frontalLeads,projectLead} from './afterpotential-model.js';

export const traceY=(i,frame)=>56+i*92-36*projectLead(frame,frontalLeads[i]);
export function traces(duration,x,frameAt,step=2){
  return frontalLeads.map(({lead},i)=>{
    let path='';
    for(let ms=0;ms<=duration;ms+=step) path+=(ms?'L':'M')+x(ms).toFixed(2)+' '+traceY(i,frameAt(ms)).toFixed(2);
    return `<g><text x="6" y="${61+i*92}" fill="currentColor" font-weight="700">${lead}</text>
      <path d="${path}" fill="none" stroke="currentColor" stroke-width="2"/><circle r="5" fill="#ffdc86"/></g>`;
  }).join('');
}
