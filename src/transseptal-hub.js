// Femoral end of the transseptal assembly. The hub is viewed end-on;
// the adjacent side profile separates sheath pullback from needle travel.
// Both displacements are exaggerated for legibility and are not distances.
const tau = Math.PI * 2;
const steel = ['#405163', '#c9d8de', '#ffffff', '#869bac', '#334952'];
const teal = ['#136176', '#52b8c4', '#acfbf8', '#3296aa', '#16495d'];
const pearl = ['#55757d', '#effffc', '#ffffff', '#d1dedd', '#63848c'];
const gold = '#ffcf6d';

function gradient(g, x, y, dx, dy, colors) {
  const fill = g.createLinearGradient(x, y, x + dx, y + dy);
  colors.forEach((c,i) => fill.addColorStop(i / (colors.length - 1), c));
  return fill;
}

function disk(g,x,y,r,fill) {
  g.beginPath();
  g.arc(x,y,r,0,tau);
  g.fillStyle=fill;
  g.fill();
}

function line(g, x1,y1,x2,y2,color,width) {
  g.beginPath();
  g.moveTo(x1,y1);
  g.lineTo(x2,y2);
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function text(g,value,x,y,size,color,align='center',weight=600) {
  g.fillStyle=color;
  g.font=`${weight} ${size}px system-ui,sans-serif`;
  g.textAlign=align;
  g.textBaseline='middle';
  g.fillText(value,x,y);
}

// Fixed clock, revolving pointer flange and concentric steel lumen.
function dial(g,theta) {
  disk(g,0,0,110,'#102e39');
  disk(g,0,0,108,'#081c26');
  for(let i=0;i<60;i++){
    const a=i*tau/60, x=Math.sin(a), y=-Math.cos(a);
    const major=i%5===0;
    const r=major?76:81;
    line(g,x*r,y*r,x*85,y*85,major?'#a6c6cd':'#476471',major?2:1);
    if(major)text(g,String(i/5||12),x*96,y*96,16,'#e0eff1');
  }
  if(theta>0){
    g.beginPath();
    g.arc(0,0,71,-tau/4,theta-tau/4);
    g.lineWidth=2.5;
    g.strokeStyle='#d09b45';
    g.stroke();
  }
  g.save();
  g.rotate(theta);
  if(theta>.30){
    g.fillStyle=gold;
    g.fill(new Path2D('M-6 -77L4 -71L-6 -65Z'));
  }else disk(g,0,-71,4,gold);
  g.shadowColor='#000a';
  g.shadowBlur=6;
  g.shadowOffsetY=3;
  const pointer=new Path2D('M-14 51 Q-19 51 -19 46 L-19 -31 L-27 -31 L0 -64 L27 -31 L19 -31 L19 46 Q19 51 14 51 Z');
  g.fillStyle=gradient(g,-27,0,54,0,steel);
  g.fill(pointer);
  g.shadowColor='transparent';
  g.strokeStyle='#c5dce3';
  g.lineWidth=1.3;
  g.stroke(pointer);
  g.fillStyle='#563c16';
  g.fill(new Path2D('M-7 -25V-33H-20L0 -58L20 -33H7V-25Z'));
  g.fillStyle=gold;
  g.fill(new Path2D('M-5 -26V-35H-16L0 -55L16 -35H5V-26Z'));
  for(let y=33;y<=45;y+=4)line(g,-12,y,12,y,'#41515f',1.6);
  g.restore();

  disk(g,0,0,31,gradient(g,-20,-26,38,54,steel));
  disk(g,0,0,26,'#2c4a56');
  disk(g,0,0,24,gradient(g,-20,-20,40,40,teal));
  disk(g,0,0,17,gradient(g,-6,-16,12,32,pearl));
  disk(g,0,0,12,gradient(g,0,-12,0,24,steel));
  disk(g,0,0,8,'#05141a');
  disk(g,-2,4,2,'#486371');
}

function cylinder(g,x,len,r,colors){
  g.fillStyle=gradient(g,0,-r,0,r*2,colors);
  g.beginPath();
  g.roundRect(x,-r,len,r*2,Math.min(2,r));
  g.fill();
}

// Side view. The entry remains stationary while the external sheath and
// metal hub move relative to each other.
function access(g,pull,advance,deg,needleOut,wire){
  g.save();
  g.translate(0,12);
  const skin=new Path2D('M166 -48 C150 -31 183 -5 163 15 Q153 32 152 48 H214V-48Z');
  g.fillStyle=gradient(g,154,0,60,0,['#854735','#f4be93','#da9572','#a96753']);
  g.fill(skin);
  g.strokeStyle='#82584d';
  g.lineWidth=1.5;
  g.stroke(skin);
  disk(g,171,0,8,'#af674e');
  disk(g,171,0,5,'#713933');
  const sleeve=102-40*pull;
  const hub=sleeve-54+22*advance;
  cylinder(g,sleeve,173-sleeve,4,pearl);
  for(let i=sleeve+61;i<166;i+=9)line(g,i,-3,i,3,'#245865',1.6);
  g.save();
  g.translate(sleeve+28,4);
  g.rotate(2.02+(deg-150)*.009);
  cylinder(g,0,38,3.5,steel);
  cylinder(g,26,14,6,teal);
  g.restore();
  if(!needleOut)cylinder(g,hub,sleeve-hub+16,2.4,steel);
  // The wire enters through the needle hub, or straight into the sheath once the needle is out.
  if(wire){
    const back=(needleOut?sleeve:hub-10)-2;
    const tail=back-34*(1-wire.push)-4;
    line(g,Math.max(-8,tail),0,back,0,wire.color,wire.thick?wire.stiff?3.4:2.6:1.5);
  }
  cylinder(g,sleeve,17,10,pearl);
  cylinder(g,sleeve+9,37,12,teal);
  cylinder(g,sleeve+43,12,7,pearl);
  for(let i=12;i<26;i+=3)cylinder(g,sleeve+i,1.5,12,steel);
  if(!needleOut){
    cylinder(g,hub-10,31,8,steel);
    cylinder(g,hub-12,10,11,teal);
    cylinder(g,hub,6,25,steel);
    cylinder(g,hub,6,4,[gold,gold]);
  }
  g.restore();
}

export function drawHub(ctx,w,h,state,lang){
  if(w<=0||h<=0)return;
  const deg=((state.angle%360)+360)%360;
  const minute=Math.round(deg*2)%720;
  const clock=`${Math.floor(minute/60)||12}:${String(minute%60).padStart(2,'0')}`;
  const tr=lang!=='en';
  ctx.save();
  ctx.fillStyle=gradient(ctx,0,0,w,h,['#0c1c25','#14313c','#0b202a']);
  ctx.fillRect(0,0,w,h);
  const scale=Math.min(w/472,h/236);
  ctx.translate(w/2,h/2);
  ctx.scale(scale,scale);
  ctx.save();
  ctx.translate(-118,0);
  dial(ctx,deg*tau/360);
  const distal=state.distal*tau/360;
  disk(ctx,78*Math.sin(distal),-78*Math.cos(distal),5,'#76e2e3');
  ctx.restore();
  ctx.translate(8,0);
  text(ctx,state.needleOut?(tr?'İğne yok':'No needle'):state.model,0,-89,state.needleOut?15:18,state.needleOut?'#ffb79f':'#c1dadd','left');
  text(ctx,`${Math.round(deg)%360}°`,131,-89,25,gold,'right',750);
  text(ctx,clock,212,-89,24,'#f4fbfb','right');
  access(ctx,Math.max(0,state.pull-.55*state.over),state.advance,deg,state.needleOut,state.wire);
  text(ctx,(tr?'Uç ':'Tip ')+Math.round(state.distal)+'°',0,-54,18,'#76e2e3','left');
  // Side profile inset, with a fixed arc length for comparing curves.
  const sweep=(90+state.delta)*tau/360, radius=43/sweep;
  ctx.beginPath();
  ctx.moveTo(102,-36);
  ctx.lineTo(118,-36);
  ctx.arc(118,-36-radius,radius,tau/4,tau/4-sweep,true);
  ctx.strokeStyle='#e0edf1';
  ctx.lineWidth=4;
  ctx.stroke();
  disk(ctx,118+radius*Math.sin(sweep),-36-radius*(1-Math.cos(sweep)),4,gold);
  text(ctx,(state.bend>0?'+':'')+state.bend+'°',212,-54,18,gold,'right');
  // Bottom gauge: the needle, or the wire once one is loaded.
  const second=state.wire?[105,tr?'Tel':'Wire',state.wire.push,state.wire.color]:[105,tr?'İğne':'Needle',state.advance,gold];
  for(const [y,label,value,color] of [
    [82,tr?'Kılıf':'Sheath',state.pull,'#76e2e3'],second
  ]){
    text(ctx,label,0,y,15,'#dbedee','left');
    ctx.lineCap='round';
    line(ctx,68,y,212,y,'#385560',5);
    const end=68+144*value;
    line(ctx,68,y,end,y,color,5);
    disk(ctx,end,y,4.5,color);
  }
  ctx.restore();
}
