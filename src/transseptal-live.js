import * as THREE from 'three';
import {WIRES} from './transseptal-wire.js';

/*
 * The simulator's devices inside the real 3D heart: the page's own viewport is
 * moved into the simulator, opened to the atria and seen along the septum
 * (about LAO 57: RA left, LA right). Everything is put back on leaving.
 */
const HIDDEN={
  atria:['rv','lv','coronaries','conduction','valves','pa','icns','gcv','mcv','piv','phrenic','vertebrae','diaphragm','papillary'],
  whole:['coronaries','conduction','valves','papillary','pa','icns','phrenic','vertebrae','diaphragm']
};

function tube(group,name,material,radius){
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);
  mesh.name=name;
  mesh.frustumCulled=false;
  mesh.renderOrder=6;
  group.add(mesh);
  return (points,size=radius)=>{
    mesh.visible=points.length>1&&points[0].distanceToSquared(points.at(-1))>1e-7;
    if(!mesh.visible)return;
    mesh.geometry.dispose();
    mesh.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.min(140,points.length*2),size,8,false);
  };
}

function nameTag(text,position){
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.font='700 38px system-ui,sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.lineWidth=7;
  ctx.strokeStyle='rgba(9,25,30,.85)';
  ctx.strokeText(text,64,33);
  ctx.fillStyle='#f2fbf8';
  ctx.fillText(text,64,33);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}));
  tag.position.copy(position);
  tag.scale.set(.42,.21,1);
  tag.renderOrder=10;
  return tag;
}

export function createLiveHeart(heart,anatomy){
  const group=new THREE.Group();
  group.name='Transseptal simulator devices';
  const lit=(color,glow,extra)=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.3,metalness:.3,toneMapped:false,...extra});
  // Pearl, apart from the blue pigtail and CS catheters.
  const sheath=tube(group,'Sheath and dilator',lit(0xdff3ee,.35),.027);
  const needle=tube(group,'BRK needle',lit(0xf2f6f8,.5),.013);
  const wireMaterial=lit(0xffffff,.75);
  const wire=tube(group,'Guidewire',wireMaterial,.012);
  const glow=new THREE.MeshBasicMaterial({color:0xffdb75,transparent:true,opacity:.95,depthTest:false,depthWrite:false});
  const tip=new THREE.Mesh(new THREE.SphereGeometry(.027,14,10),glow);
  const wireTip=new THREE.Mesh(new THREE.SphereGeometry(.03,14,10),glow.clone());
  tip.renderOrder=wireTip.renderOrder=9;
  group.add(tip,wireTip);
  const {lowRa,midRa,routes}=anatomy;
  group.add(nameTag('RA',lowRa.clone().lerp(midRa,.45).addScaledVector(anatomy.normal,-.3)),
    nameTag('LA',anatomy.center.clone().lerp(routes.lspv[0],.62).addScaledVector(anatomy.up,-.38)),
    nameTag('LSPV',routes.lspv[2].clone().addScaledVector(anatomy.up,-.16).addScaledVector(anatomy.normal,.16)),
    nameTag('LAA',routes.laa[2].clone().addScaledVector(anatomy.up,.2)));
  heart.addOverlay(group);

  const saved={visibility:{...heart.getState().visibility},opacity:heart.getOpacity(),dark:heart.getStudioDark(),
    pose:heart.getZoomInfo(),selected:heart.getState().selected};
  let scope='atria';
  function setScope(next){
    scope=HIDDEN[next]?next:'atria';
    heart.restoreLayerVisibility({...saved.visibility});
    for(const id of HIDDEN[scope])heart.setLayer(id,false);
    heart.setOpacity(scope==='atria'?.3:.2);
  }
  // Fit both atria and the wire's course into the panel, whatever its shape.
  function frameSeptum(aspect=1){
    const {center,anterior,up}=anatomy;
    const target=center.clone().add(new THREE.Vector3(.48,.2,.12));
    const distance=Math.max(5.6,4.5/Math.max(.35,aspect));
    const eye=target.clone().addScaledVector(anterior,distance).addScaledVector(up,.12*distance);
    heart.lookFrom(eye.toArray(),target.toArray());
  }
  heart.setTransseptalLive(true);
  heart.clearSelection();
  heart.setStudioDark(true);
  setScope(scope);

  return {
    setScope,frameSeptum,getScope:()=>scope,
    draw(frame){
      sheath(frame.sheath);
      needle(frame.needle);
      tip.position.copy(frame.tip);
      const kind=frame.wire&&WIRES[frame.wire.id];
      wireTip.visible=Boolean(kind&&frame.wire.points.length);
      wire(frame.wire?.points??[],kind?.stiff?.016:kind?.thick?.013:.009);
      if(!kind)return;
      wireMaterial.color.set(kind.color);
      wireMaterial.emissive.set(kind.color);
      wireTip.material.color.set(kind.color);
      wireTip.position.copy(frame.wire.tip);
    },
    destroy(){
      group.removeFromParent();
      group.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
      heart.setTransseptalLive(false);
      heart.restoreLayerVisibility(saved.visibility);
      heart.setOpacity(saved.opacity);
      heart.setStudioDark(saved.dark);
      if(saved.selected)heart.selectStructure(saved.selected,false);
      heart.lookFrom(saved.pose.position,saved.pose.target);
    }
  };
}
