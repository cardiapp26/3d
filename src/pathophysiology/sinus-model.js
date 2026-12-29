// One synthetic beat. Components in mV along patient left, superior and anterior axes.
export const cycle = 800;
export const stages = [
  ['P',0,54],['PR',110,144],['QRS',170,212],['ST',260,302],['T',340,464],['TP',550,660]
];
export function sinusVector(ms) {
  // Smooth, finite lobes keep the PR, ST and TP segments isoelectric.
  const pulse=(a,b,c)=>ms<=a||ms>=c?0:Math.sin(Math.PI/2*(ms<b?(ms-a)/(b-a):(c-ms)/(c-b)))**2;
  const ra=pulse(0,38,84), la=pulse(25,68,110);
  const septum=pulse(170,186,201), bulk=pulse(184,211,239), base=pulse(219,240,260);
  const t=pulse(340,464,550);
  return [
    .055*ra+.075*la-.115*septum+.91*bulk-.105*base+.27*t,
    -.105*ra-.085*la+.012*septum-.92*bulk+.19*base-.22*t,
    .108*ra-.052*la+.24*septum-.52*bulk-.28*base+.17*t
  ];
}
export function voltage(vector,axis,j) {
  // Goldberger leads use a shorter axis than I, II and III.
  const gain=j>=3&&j<6?Math.sqrt(3)/2:1;
  return gain*axis.reduce((sum,x,k)=>sum+x*vector[k],0);
}
