// Synthetic local A-aligned windows. The two excerpts do not represent the coupling interval.
export const windowMs=320;
export const signals=['ap','v','fusion'];
export const maneuvers=['baseline','atrial','ventricular','distal','shift'];
export const sites=['lateral','his','high','right','posteroseptal'];
export const retroModes=['ort','shortCS','vaPace','vaBlock'];
export function beat(signal,mode,site){
  if(site==='posterior'){
    const paced=mode==='vaPace'||mode==='vaBlock', blocked=mode==='vaBlock';
    const v=paced?123:99,k=blocked?null:v+25,a=blocked?null:v+52;
    return {retro:true,blocked,a,k,spike:k,v,site,signal:'ap',mode,stim:paced?36:null,
      paced,rv:paced?40:78,qrs:paced?38:53,cs:blocked?[null,null,null]:
        mode==='shortCS'?[a+39,a+24,a+9]:[a+20,a+2,a+18]};
  }
  const paced=mode==='ventricular',proximal=mode==='atrial',distal=mode==='distal';
  const bypass=!proximal&&!distal&&!paced;
  const a=60, k=proximal?null:94;
  const v=paced?79:!bypass?218:signal==='fusion'?101:signal==='v'?102:123;
  const qrs=paced?70:bypass?v+(site==='right'?32:0):190;
  const shift=mode==='shift';
  return {a,k,v,qrs,bypass,paced,shift,distal,proximal,signal,site,
    spike:signal==='v'||shift?null:k,
    stim:paced?68:proximal||distal?15:null,
    rv:paced?72:qrs+(site==='his'?18:42),
    cs:site==='high'?[35,38,40]:site==='his'||site==='right'?[71,81,92]:[38,47,57]};
}

const g=(t,c,w)=>Math.exp(-.5*((t-c)/w)**2);
const local=(t,c,w=2)=>c===null?0:g(t,c-w,w)-1.25*g(t,c+w,w);
export function distalComponents(b,t){
  const {a,v,spike:k,shift}=b;
  return [
    (shift ? .15 : .5)*local(t,a),
    k===null ? 0 : .78*local(t,k,1.35)+.36*local(t,k+4,1),
    (shift ? 1.05 : b.signal==='ap'&&b.bypass ? .42 : .83)*local(t,v,2.1)
  ];
}
export function sample(b,t){
  const {a,v,qrs:q,rv,cs}=b;
  const stim=b.stim===null?0:1.2*g(t,b.stim,.75);
  const surface=(b.retro?(a===null?0:-.12*g(t,a,12)):.12*g(t,32,11))+(b.bypass ? .28*g(t,q+15,9):0)
    +.9*g(t,q+(b.bypass?40:27),9)-.33*g(t,q+(b.bypass?63:48),10);
  const coronary=cs.map((c,j)=>.52*local(t,c)+.32*local(t,q+(b.site==='high'?56:b.site==='his'?15:36)+(j?0:12),5));
  // Illustrative unipolar ventricular downstroke and a small pathway component.
  const uni=(b.spike===null?0:.23*local(t,b.spike,1.6))-.92*g(t,v+5,t<v+5?4:15);
  return [surface,stim,...coronary,.85*local(t,rv),
    distalComponents(b,t).reduce((sum,v)=>sum+v,0),
    .72*local(t,a===null?null:a-4)+.31*local(t,v+7,4),uni];
}
