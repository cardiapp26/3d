import * as THREE from 'three';

// A local, right-handed close-up of the atlas septal frame. +Z faces the RA.
// Lengths here are fractions of the measured fossa radius, not clinical units.
const v = (x,y,z) => new THREE.Vector3(x,y,z);
const { smoothstep, clamp } = THREE.MathUtils;
const bell = u => Math.exp(-u*u);

function septalSurface() {
  const geometry = new THREE.PlaneGeometry(9, 6, 252, 168);
  const position = geometry.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(3*position.count), 3);
  const depth = new Float32Array(position.count);
  const wall = new THREE.Color(0x8b3740), membrane = new THREE.Color(0xe7a38a);
  const rim = new THREE.Color(0xce6756), shadow = new THREE.Color(0x54202e);
  const c = new THREE.Color();
  for (let i=0; i<position.count; i++) {
    const x=position.getX(i), y=position.getY(i);
    const r=Math.hypot(x/1.16,y);
    const a=Math.atan2(y,x);
    const grain=Math.sin(10*x+3*y)*Math.cos(5*y-2*x);
    const fold=Math.sin(28*r+2*Math.sin(4*a)+grain)*Math.cos(3*a);
    // The superior limbus casts a much stronger relief than the inferior rim.
    const edge=r-.018*Math.sin(3*a)-.011*Math.sin(7*a);
    const muscular=smoothstep(edge,.85,1.13);
    const relief=bell((edge-1.05)/.105)*(.68+.3*Math.sin(a));
    depth[i]=.075*muscular+.225*relief+.016*fold*muscular+.013*grain+
      .035*Math.sin(5*a+3*r)*muscular+.05*(1-Math.cos(4*y))*muscular;
    c.copy(membrane).lerp(wall,muscular).lerp(rim,relief)
      .lerp(shadow,.32*bell((edge-.90)/.07)+.65*smoothstep(r,1.35,3.2))
      .multiplyScalar(1+.06*grain+.035*fold+.024*Math.sin(47*x+5*grain+9*y));
    colors.setXYZ(i,c.r,c.g,c.b);
  }
  geometry.setAttribute('color',colors);
  const mesh = new THREE.Mesh(geometry,new THREE.MeshPhongMaterial({
    vertexColors:true, specular:0x533635, shininess:32
  }));
  const baseColors=colors.array.slice();
  const scar=new THREE.Color(0xffdcc1);
  const thin=new THREE.Color(0xb9636c);
  let last='',profile='';
  function deform(point,amount,{septum,spread}){
    const key=[septum,amount,amount&&point.x,amount&&point.y].join('/');
    if(key===last)return;
    last=key;
    for(let i=0; i<position.count; i++){
      const x=position.getX(i),y=position.getY(i);
      const distance2=(x-point.x)**2+(y-point.y)**2;
      const r=Math.hypot(x/1.16,y);
      const membrane=1-smoothstep(r,.73,1.03);
      const fiber=.55*Math.sin(37*x+3*Math.sin(8*y)+Math.cos(13*x+17*y))
        +.45*Math.cos(19*y-31*x+Math.sin(y*27));
      if(profile!==septum){
        c.fromArray(baseColors,3*i);
        if(septum==='fibrotic')c.lerp(scar,membrane*(.64+.16*fiber));
        if(septum==='floppy')c.lerp(thin,.38*membrane);
        colors.setXYZ(i,c.r,c.g,c.b);
      }
      const texture=septum==='fibrotic'?.017*fiber:septum==='floppy'?.041*Math.sin(9*x+4*y):0;
      const displacement=amount*Math.exp(-distance2/spread)*(1-smoothstep(r,1,1.17));
      position.setZ(i,depth[i]+texture*membrane-displacement);
    }
    if(profile!==septum)colors.needsUpdate=true;
    profile=septum;
    position.needsUpdate=true;
    geometry.computeVertexNormals();
  }
  return {mesh,deform};
}

function makeTube(scene,material,radius){
  const tube=new THREE.Mesh(new THREE.BufferGeometry(),material);
  tube.frustumCulled=false;
  scene.add(tube);
  return points=>{
    tube.visible=points.length>1 && points[0].distanceToSquared(points.at(-1))>1e-8;
    if(!tube.visible)return;
    const curve=new THREE.CatmullRomCurve3(points);
    tube.geometry.dispose();
    tube.geometry=new THREE.TubeGeometry(curve,Math.min(96,Math.max(8,points.length*2)),radius,12,false);
  };
}

function compass(scene){
  const textureCanvas=document.createElement('canvas');
  const ctx=textureCanvas.getContext('2d');
  const texture=new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
    map:texture,depthTest:false,depthWrite:false,transparent:true
  }));
  sprite.renderOrder=10;
  scene.add(sprite);
  let previous='';
  return (camera,w,h,lang,crossed,anteriorRight)=>{
    const key=[w,h,lang,crossed,anteriorRight].join('/');
    if(previous===key)return;
    previous=key;
    // Reallocate the GPU texture when the canvas dimensions change.
    if(textureCanvas.width!==w*2||textureCanvas.height!==h*2)texture.dispose();
    textureCanvas.width=w*2;
    textureCanvas.height=h*2;
    ctx.scale(2,2);
    const font=clamp(h*.048,10,13);
    ctx.textBaseline='middle';
    ctx.font='600 '+font+'px system-ui, sans-serif';
    function label(text,x,y,align='center',color='#fff5ea'){
      const width=ctx.measureText(text).width+12;
      const start=align==='right'?x-width:align==='left'?x:x-width/2;
      ctx.fillStyle='rgba(40,13,22,.66)';
      ctx.beginPath();
      ctx.roundRect(start,y-font*.85,width,font*1.7,5);
      ctx.fill();
      ctx.textAlign='center';
      ctx.fillStyle=color;
      ctx.fillText(text,start+width/2,y);
    }
    const tr=lang==='tr';
    const ant=tr?'Ön':'Ant', post=tr?'Arka':'Post';
    label(anteriorRight?post:ant,7,h/2,'left');
    label(anteriorRight?ant:post,w-7,h/2,'right');
    label(tr?'Üst':'Sup',w/2,16);
    label(tr?'Alt':'Inf',w/2,h-16);
    if(crossed)label(w<260?'LA':tr?'LA · saydam uç':'LA · ghost tip',w-7,h-16,'right','#80faff');
    sprite.scale.set(camera.right-camera.left,camera.top-camera.bottom,1);
    texture.needsUpdate=true;
  };
}

export function createRaView(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x411323);
  const camera=new THREE.OrthographicCamera(-2,2,1,-1,.01,18);
  // Obliquity separates the distal metal tip from its contact point in projection.
  camera.position.set(-3.75,1.3,6);
  camera.lookAt(0,0,0);
  const key=new THREE.DirectionalLight(0xfff6ed,2.25);
  key.position.set(-2,4,4);
  const fill=new THREE.DirectionalLight(0xffded5,.75);
  fill.position.set(3,-1,1);
  scene.add(key,fill,new THREE.HemisphereLight(0xfff1e8,0xe0a694,1.12));
  const surface=septalSurface();
  scene.add(surface.mesh);
  const sheath=makeTube(scene,new THREE.MeshPhongMaterial({color:0x3876a8,specular:0xb7f4ff,shininess:60}),.091);
  const steel=new THREE.MeshPhongMaterial({color:0xc4d7e1,specular:0xffffff,shininess:70});
  const needle=makeTube(scene,steel,.032);
  const ghostMaterial=new THREE.MeshBasicMaterial({
    color:0x5beaff,transparent:true,opacity:.79,depthTest:false,depthWrite:false
  });
  const wireMaterial=new THREE.MeshPhongMaterial({specular:0xffffff,shininess:60});
  const wire=makeTube(scene,wireMaterial,.03);
  // Past the membrane the wire shows through it, like the needle tip.
  const wireGhostMaterial=ghostMaterial.clone();
  const wireGhost=makeTube(scene,wireGhostMaterial,.026);
  const ghost=makeTube(scene,ghostMaterial,.029);
  const ghostTip=new THREE.Mesh(new THREE.SphereGeometry(.041,16,10),ghostMaterial);
  ghostTip.renderOrder=5;
  const collar=new THREE.Mesh(new THREE.CylinderGeometry(.055,.092,.15,20),steel);
  const marker=new THREE.Mesh(new THREE.TorusGeometry(.14,.012,8,44),
    new THREE.MeshBasicMaterial({transparent:true,opacity:.88,depthTest:false,depthWrite:false}));
  marker.renderOrder=3;
  scene.add(marker,ghostTip,collar);
  const labels=compass(scene);
  const right=v(),relative=v();
  const yAxis=v(0,1,0);
  let width=0,height=0;
  function draw(frame,lang){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(width!==w||height!==h){
      width=w;height=h;
      renderer.setSize(w,h,false);
      const halfHeight=Math.max(1.48,1.55*h/w);
      camera.top=halfHeight;
      camera.bottom=-halfHeight;
      camera.right=halfHeight*w/h;
      camera.left=-camera.right;
      camera.updateProjectionMatrix();
    }
    const {center,normal,up,anterior,radius,contact,crossed,inside,rest=frame,shift}=frame;
    right.crossVectors(normal,up).normalize();
    const local=p=>{
      relative.subVectors(p,center);
      return v(relative.dot(right),relative.dot(up),-relative.dot(normal)).divideScalar(radius);
    };
    // The wall keeps its shape and rides the beat as one piece. Tenting is applied in the wall's own frame.
    const beat=shift?local(center.clone().add(shift)):v();
    surface.mesh.position.copy(beat);
    const target=local(rest.target);
    target.z=-frame.tent/radius;
    surface.deform(target,frame.tent/radius,frame);
    target.add(beat);
    const points=frame.sheath.map(local);
    sheath(points);
    // Once the sheath has followed, its end lies beyond the membrane.
    collar.visible=points.length>1&&!frame.over;
    if(collar.visible){
      const end=points.at(-1), direction=end.clone().sub(points.at(-2)).normalize();
      collar.position.copy(end).addScaledVector(direction,-.075);
      collar.quaternion.setFromUnitVectors(yAxis,direction);
    }
    needle(frame.needle.map(local));
    marker.visible=contact;
    marker.position.copy(target);
    marker.material.color.set(!inside||frame.resisted?0xff6359:0xffdf79);
    const tip=local(frame.tip);
    const beyond=crossed&&frame.sheath.at(-1).clone().sub(frame.target).dot(normal)>.01;
    ghost(!crossed?[]:beyond?[target,points.at(-1),...(frame.needle.length?[tip]:[])]:frame.needle.length?[target,tip]:[]);
    ghostTip.visible=crossed;
    ghostTip.position.copy(tip);
    const path=frame.wire?.points??[];
    if(path.length){
      wireMaterial.color.set(frame.wire.color);
      wireGhostMaterial.color.set(frame.wire.color);
    }
    // Only the stretch near the membrane: the LA course belongs to the other views.
    const way=(crossed?path.filter(p=>p.distanceTo(frame.target)<2.7*radius):path).map(local);
    wire(crossed?[]:way);
    wireGhost(crossed?way:[]);
    labels(camera,w,h,lang,crossed,right.dot(anterior)>0);
    renderer.render(scene,camera);
  }
  function destroy(){
    scene.traverse(o=>{
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function pointAt(x,y,frame){
    const ray=new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(2*x-1,1-2*y),camera);
    const hit=ray.ray.intersectPlane(new THREE.Plane(v(0,0,1),0),v());
    return hit && {anterior:hit.x*Math.sign(right.dot(frame.anterior)),superior:hit.y};
  }
  return {draw,pointAt,destroy};
}
