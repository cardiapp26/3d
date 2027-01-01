import {Vector3} from 'three';
import {projectRigid} from './angio/fluoro-projection.js';

// A detector plate of the heart in its current pose, in model coordinates and
// shared across resizes. One plate per beat phase gives the moving shadow.
// Approximate soft-tissue thickness by the span between the front and back
// surfaces along each ray. These are teaching contrasts, not CT densities.
const density=64;
const width=6*density, height=6*density;

function rasterize(mesh,angle,near,far){
  const {index,attributes:{position}}=mesh.geometry;
  mesh.updateWorldMatrix(true,false);
  const point=new Vector3();
  const vertices=Array.from({length:position.count},(_,i)=>{
    point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    const {u,v,depth}=projectRigid(-point.x,point.y,point.z,angle,0);
    return {x:width/2+u*density,y:height/2+v*density,z:depth};
  });
  const vertex=i=>vertices[index?index.getX(i):i];
  const count=index?.count??position.count;
  for(let i=0;i<count;i+=3){
    const a=vertex(i), b=vertex(i+1), c=vertex(i+2);
    const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
    const det=bx*cy-by*cx;
    if(Math.abs(det)<1e-6)continue;
    const left=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));
    const right=Math.min(width-1,Math.max(a.x,b.x,c.x));
    const top=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)));
    const bottom=Math.min(height-1,Math.max(a.y,b.y,c.y));
    for(let y=top;y<=bottom;y++){
      for(let x=left;x<=right;x++){
        const u=((x-a.x)*cy-(y-a.y)*cx)/det;
        const v=((y-a.y)*bx-(x-a.x)*by)/det;
        if(u<0||v<0||u+v>1)continue;
        const z=a.z+u*(b.z-a.z)+v*(c.z-a.z);
        const j=y*width+x;
        near[j]=Math.min(near[j],z);
        far[j]=Math.max(far[j],z);
      }
    }
  }
}

export function cardiacShadow(getMeshes,angle){
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(width,height);
  const near=new Float32Array(width*height), far=new Float32Array(width*height);
  for(const [ids,base,gain] of [
    [['ra','la','rv','lv','laa'],44,32],
    [['aorta','svc','pa'],14,16]
  ]){
    near.fill(Infinity);
    far.fill(-Infinity);
    for(const id of ids)for(const mesh of getMeshes(id))rasterize(mesh,angle,near,far);
    for(let i=0;i<near.length;i++){
      if(near[i]===Infinity)continue;
      const offset=4*i;
      pixels.data[offset]=22;
      pixels.data[offset+1]=27;
      pixels.data[offset+2]=32;
      pixels.data[offset+3]=Math.min(134,pixels.data[offset+3]+base+gain*(far[i]-near[i]));
    }
  }
  ctx.putImageData(pixels,0,0);
  const plate=document.createElement('canvas');
  plate.width=width;
  plate.height=height;
  const soft=plate.getContext('2d');
  soft.filter='blur(2px)';
  soft.drawImage(canvas,0,0);
  return (context,x,y,scale)=>{
    const w=width*scale/density,h=height*scale/density;
    context.drawImage(plate,x-w/2,y-h/2,w,h);
  };
}
