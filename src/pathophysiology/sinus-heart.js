import * as T from 'three';
import { ATLAS_CONDUCTION as paths } from '../ecg/ecg-atlas-conduction.js';
import { atrialSpread, atrialTissue } from './atrial-heart-model.js';
import { arrivalAttribute, atlasParts, waveClock, waveMaterial, NEVER } from './heart-atlas.js';
import { buildVentricles } from './pvc-heart.js';
import { mountHeartStage } from './heart-stage.js';

export function buildSinusHeart(gltf,world,showTracts=true){
  const ventricles=buildVentricles(gltf,world,waveClock(),true);
  const walls=ventricles.tissue.filter(w=>['lv','rv'].includes(w.id));
  const atria=waveClock(), meshes={}, points={};
  for(const part of atlasParts(gltf)){
    if(!['ra','la'].includes(part.id))continue;
    const geo=part.geometry(),mat=waveMaterial(0x9a545a,atria,[4,22,56,116]);
    meshes[part.id]={position:geo.attributes.position.array,index:geo.index.array,arrival:arrivalAttribute(geo)};
    walls.push({id:part.id,mat});
    world.add(new T.Mesh(geo,mat));
  }
  const tissue=atrialTissue(meshes);
  const times=atrialSpread(tissue,'ra',tissue.foci.sinus.at);
  let end=0;
  for(const map of Object.values(times))for(const t of map)if(t<NEVER)end=Math.max(t,end);
  for(const id of ['ra','la'])times[id].forEach((t,k)=>{
    if(t<NEVER)meshes[id].arrival.setX(k,110*t/end);
  });
  // Illustrative recovery gradient from apical towards basal tissue.
  for(const {geo} of ventricles.tissue){
    const {position,arrival}=geo.attributes;
    for(let i=0;i<position.count;i++){
      arrival.setY(i,210*T.MathUtils.clamp((position.getY(i)+1.65)/2.35,0,1));
    }
  }
  if(!showTracts)return {walls,atria,ventricles,points};
  const tracts=['his','lbb','rbb','laf','lpf'].map(key=>{
    const curve=new T.CatmullRomCurve3(paths[key].map(p=>new T.Vector3(...p)));
    const geo=new T.TubeGeometry(curve,36,.018,6,false);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffe27a,depthTest:false}));
    mesh.renderOrder=4;
    world.add(mesh);
    return {geo,mesh,start:key==='his'?140:['lbb','rbb'].includes(key)?153:163};
  });
  points.sa=new T.Vector3(...paths.sa);
  points.av=new T.Vector3(...paths.avn);
  return {walls,atria,ventricles,tracts,points};
}

export function mountSinusHeart(svg){
  return mountHeartStage(svg,{
    focus:new T.Vector3(0,0,0), radius:6.6, frontalVector:true,
    view:()=>[-12,8,'none'],clear:wall=>wall==='none'?[]:['ra','la','lv','rv'],
    build:buildSinusHeart,
    overlay:()=>['sa','av'].map(key=>`<g data-at="${key}" pointer-events="none">
      <circle r="6" fill="#ffe774" stroke="#362711" stroke-width="2"/>
      <text x="-10" y="-9" text-anchor="end" font-size="16" fill="white" stroke="#163535" stroke-width="4" paint-order="stroke">${key.toUpperCase()}</text></g>`).join(''),
    select(id,{atria,ventricles,tracts},layer){
      const sa=layer.querySelector('[data-at=sa]'),av=layer.querySelector('[data-at=av]');
      return ms=>{
        sa.setAttribute('opacity',ms<45?1:.34);
        av.setAttribute('opacity',ms>85&&ms<170?1:.34);
        atria.set([ms]);
        ventricles.wave.set([ms>=170&&ms<340?ms-170:undefined,ms>=340&&ms<580?ms-340:undefined]);
        for(const {geo,mesh,start} of tracts){
          mesh.visible=ms>=start&&ms<207;
          geo.setDrawRange(0,36*Math.floor(36*T.MathUtils.clamp((ms-start)/18,0,1)));
        }
        return true;
      };
    },
    flat:{art:()=>'<text x="260" y="200" text-anchor="middle" fill="#234" font-size="25">3D · WebGL</text>',animator:()=>()=>{}}
  });
}
