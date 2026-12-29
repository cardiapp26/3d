import * as T from 'three';
import {atlasParts} from './heart-atlas.js';
import {mountHeartStage} from './heart-stage.js';
import {arteryTree,buildCoronaryBranches,tubeComponents,trunkPoint} from '../coronary-branches.js';
import {buildSchematicDiagonals} from '../coronary-diagonals.js';
const heart=new URL('../assets/pharmacology-heart.webp',import.meta.url).href;

// Approximate epicardial territories in the chamber-normalized atlas frame.
// Each ellipsoid masks existing myocardial vertices only. No patient perfusion data.
const inferior=[.56,-1.16,-.26,1.02,.56,.78];
const posterior=[1.05,-.72,-.59,.64,.68,.57];
const lateral=[1.49,-.22,.04,.58,.83,.77];
const sites={
  d1:{name:'D1',view:[51,14],lv:[[1.32,.07,.64,.5,.64,.39]]},
  lad:{name:'LAD',view:[26,7],lv:[[1,-.54,1.12,.66,1.31,.65]],rv:[[.78,-.32,1.19,.32,1.02,.35]]},
  rca:{name:'RCA',view:[-125,-54],lv:[inferior]},
  rv:{name:'RCA + RV',view:[-44,-21],lv:[inferior],rv:[[-.67,-.28,.93,.79,.91,.66]]},
  lcx:{name:'LCx',view:[121,5],lv:[posterior,lateral]},
  lcxInf:{name:'LCx',view:[130,-25],lv:[posterior,lateral,inferior]},
  distal:{name:'LCx',view:[142,-18],lv:[posterior]},
  distalInf:{name:'LCx',view:[149,-38],lv:[posterior,inferior]}
};
const artery=id=>id==='rv'?'rca':sites[id].name.toLowerCase();
const centre=m=>m.geometry.boundingBox.getCenter(new T.Vector3());
function build(gltf,world){
  const meshes={},walls=[];
  for(const p of atlasParts(gltf)){
    if(!['rv','lv','la','ra','lm','lad','lcx','rca','rcc','rpl'].includes(p.id)&&!['Ascending aorta','Pulmonary trunk'].includes(p.name))continue;
    const geo=p.geometry();
    geo.computeBoundingBox();
    const muscle=p.id==='lv'||p.id==='rv';
    const mat=new T.MeshStandardMaterial({color:muscle?0xffffff:p.layer==='chambers'?0x974852:p.color,roughness:.71,side:T.DoubleSide,vertexColors:muscle});
    if(muscle)geo.setAttribute('color',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3));
    const mesh=new T.Mesh(geo,mat);
    meshes[p.id]=mesh;
    world.add(mesh);
    if(p.layer==='chambers'||p.layer==='vessels')walls.push({id:p.id,mat});
  }
  const {diagonals}=buildCoronaryBranches(meshes);
  const diag=buildSchematicDiagonals({...meshes,diagonals});
  diag.material.dispose();
  diag.material=new T.MeshStandardMaterial({vertexColors:true});
  const dc=new T.BufferAttribute(new Float32Array(diag.geometry.attributes.position.count*3),3);
  diag.geometry.setAttribute('color',dc);
  meshes.d1=diag;
  world.add(diag);
  const paths={d1:diag.userData.centerlines[0].slice(0,11)};
  const points={d1:diag.userData.centerlines[0][10]};
  for(const [id,targets] of Object.entries({lad:{lad:.17},rca:{rv:.18,rca:.82},lcx:{lcx:.23,distal:.42}})){
    const tree=arteryTree(tubeComponents(meshes[id].geometry),centre(id==='rca'?meshes.rcc:meshes.lm));
    for(const [key,f] of Object.entries(targets)){
      paths[key]=Array.from({length:49},(_,i)=>trunkPoint(tree,tree.arc.at(-1)*f*i/48));
      points[key]=paths[key].at(-1);
    }
  }
  points.lcxInf=points.lcx;
  points.distalInf=points.distal;
  const clot=new T.Mesh(new T.SphereGeometry(.067,24,16),new T.MeshStandardMaterial({color:0xff3015,emissive:0x880000}));
  world.add(clot);
  const flow=new T.Mesh(new T.SphereGeometry(.043,12,10),new T.MeshBasicMaterial({color:0x96fff1}));
  world.add(flow);
  return {points,meshes,walls,clot,paths,flow};
}
function shade(model,id,phase){
  const base=new T.Color(0xb75855),tint=new T.Color([0xb75855,0xffbe44,0xff7017,0xc04594,0xc4c9d8][phase]);
  const color=new T.Color();
  for(const side of ['lv','rv']){
    const attrs=model.meshes[side].geometry.attributes;
    const p=attrs.position,areas=sites[id][side]||[];
    for(let i=0;i<p.count;i++){
      let weight=0;
      if(phase)for(const [x,y,z,a,b,c] of areas){
        const d=((p.getX(i)-x)/a)**2+((p.getY(i)-y)/b)**2+((p.getZ(i)-z)/c)**2;
        weight=Math.max(weight,1-T.MathUtils.smoothstep(d,.55,1.06));
      }
      color.copy(base).lerp(tint,weight).toArray(attrs.color.array,3*i);
    }
    attrs.color.needsUpdate=true;
  }
  const diag=model.meshes.d1;
  const {names,byVertex}=diag.userData.branches;
  const dc=diag.geometry.attributes.color;
  const gold=new T.Color(0xffec77),red=new T.Color(0xb6392b);
  for(let j=0;j<dc.count;j++){
    (phase&&id==='d1'&&names[byVertex[j]].abbr==='D1'?gold:red).toArray(dc.array,3*j);
  }
  dc.needsUpdate=true;
  for(const key of ['lad','lcx','rca']){
    const mat=model.meshes[key].material;
    const active=phase&&key===artery(id);
    mat.color.set(active?0xffec77:0xb6392b);
    mat.emissive.set(active?0x967100:0x270400);
  }
  model.clot.visible=phase>0&&phase<4;
  model.clot.position.copy(model.points[id]);
}
export function createMiHeart(){
  const host=document.createElement('div');
  host.className='mi-atlas';
  host.innerHTML='<strong id="mi-heart-title"></strong><svg viewBox="0 0 520 400" aria-labelledby="mi-heart-title"></svg><small></small>';
  let current,phase,language,draw;
  const stage=mountHeartStage(host.querySelector('svg'),{
    focus:new T.Vector3(.1,-.04,.2),radius:6.85,build,
    view:id=>[...sites[id].view,id==='lad'||id==='lcx'||id==='lcxInf'?'expose':undefined],
    clear:key=>key==='none'?[]:key==='expose'?['la','pa']:['la','ra','pa','aorta','rv'],
    overlay:id=>`<g data-at="${id}"><circle r="16" stroke="#fff" stroke-width="3" fill="none"/><circle r="11" stroke="#ff3421" stroke-width="4" fill="none"/></g>`,
    select(id,model,svg){
      shade(model,id,phase);
      svg.querySelector('g').style.display=phase&&phase!==4?'':'none';
      const path=model.paths[id.replace('Inf','')];
      model.flow.visible=phase>0&&phase<4;
      model.flow.position.copy(path[0]);
      let last=-1;
      return ms=>{
        if(!model.flow.visible||Math.abs(ms-last)<40)return false;
        last=ms;
        const u=(ms%2000)/2000*(path.length-1);
        const i=Math.floor(u);
        model.flow.position.lerpVectors(path[i],path[i+1],u-i);
        return true;
      };
    },
    mark(node,{far}){node.style.opacity=far?.32:1;},
    flat:{art:()=>`<image href="${heart}" width="520" height="400"/>`,animator:()=>()=>{}}
  });
  function update(parent,id,n,lang){
    if(host.parentNode!==parent)parent.append(host);
    if(current===id&&phase===n&&language===lang)return;
    const turn=current!==id;
    current=id;phase=n;language=lang;
    const tr=lang==='tr';
    const labels=tr?['Başlangıç','Erken iskemi','Akut hasar','Subakut dönem','Olası skar']:['Baseline','Early ischemia','Acute injury','Subacute','Possible scar'];
    host.dataset.vessel=id;
    host.dataset.stage=n;
    host.querySelector('strong').textContent=sites[id].name+' · '+labels[n];
    host.querySelector('small').textContent=(n&&n<4?(tr?'Halka · tıkanma. ':'Ring · occlusion. '):'')+(tr?'Boyalı miyokard yaklaşık bölgeyi gösterir.':'Myocardial shading shows an approximate territory.')+(id==='d1'?(tr?' D1 uzantısı şematiktir.':' D1 extension is schematic.'):'');
    draw=stage.select(id,{},lang,turn);
    draw(0);
  }
  return {update,sweep:ms=>draw?.(ms),destroy:stage.destroy};
}
