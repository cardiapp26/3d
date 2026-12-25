import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { createModeratorBand } from '../moderator-band.js';
import { ATLAS_URL, normalizedParts, normalizeAtlasName } from '../atlas.js';
import { VES_REGIONS, vesRegion } from '../eps/ves-loc-model.js';
import { TIMELINE, pvcAxis } from './pvc-sites-model.js';
import { dial, pvcMapArt, pvcMapAnimator } from './pvc-sites-art.js';
import { arrivals, tissueCells } from './tissue-spread.js';

// Same chamber-centred coordinates as heart.js. Approximate ventricular exits,
// not leaflet centres. Snap each target to tissue on the specified mesh.
const targets = {
  'rvot-septal': ['rv', -.12,.44,.45], 'rvot-free': ['rv', .27,.43,1.06],
  'lvot-cusp': ['lv', -.19,.46,.02], 'lv-summit': ['lv', .44,.73,.13],
  'para-his': ['rv', -.375,.361,.27], tricuspid: ['rv', -.96,-.81,.25],
  mitral: ['lv', .83,.13,-.39], crux: ['lv', -.46,-.66,-.38],
  'papillary-al': ['lv', 1.18,-.39,.56], 'papillary-pm': ['lv-papillary', .96,-.84,-.19],
  fascicle: ['lv', .531,-.657,.291], moderator: ['moderator-band', .249,-.791,.952]
};
const muscle = new Set(['moderator-band','lv','rv','lv-papillary','rv-papillary']);
const v = (x,y,z) => new T.Vector3(x,y,z);
const focus = v(.12,-.06,.18);

/** Writes the sinus beat into the `arrival` attribute; returns the function that writes the PVC from a site. */
function activation(tissue, sites) {
  const meshes = tissue.map(({geo}) => ({position:geo.attributes.position.array, index:geo.index.array}));
  const cells = tissueCells(meshes);
  for (const {geo} of tissue) geo.setAttribute('arrival',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
  // Component 0 holds the sinus beat, component 1 the PVC. The last muscle is reached after `duration` ms.
  function setArrival(component, foci, duration) {
    const ways = arrivals(cells,meshes,foci.map(p => p.toArray()));
    let last = 0;
    for (const way of ways) for (const d of way) if (d < Infinity) last = Math.max(last,d);
    tissue.forEach(({geo},k) => {
      const a = geo.attributes.arrival;
      ways[k].forEach((d,i) => a.setComponent(i,component,duration*Math.min(1,d/last)));
      a.needsUpdate = true;
    });
  }
  setArrival(0,[sites.fascicle,sites.moderator,v(.13,-.24,.38)],90);
  return id => setArrival(1,[sites[id]],vesRegion(id).width);
}

/** Adds the ventricles of the atlas to a scene; `activate` writes the arrival times of the PVC from a site. */
export function buildVentricles(gltf, world, time) {
  const bounds = new T.Box3(), parts = [], tissue = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(obj => {
    if (!obj.isMesh) return;
    const name = gltf.parser.json.nodes[gltf.parser.associations.get(obj)?.nodes]?.name || obj.name;
    const part = normalizedParts.get(normalizeAtlasName(name));
    if (!part) return;
    if (part.layer === 'chambers') bounds.expandByObject(obj);
    if (part.id !== 'la' && part.id !== 'ra' && (part.layer !== 'vessels' || ['Ascending aorta','Pulmonary trunk'].includes(name))) parts.push({obj,part});
  });
  const center = bounds.getCenter(v()), scale = 3.3 / Math.max(...bounds.getSize(v()).toArray());
  // Endpoints sampled from heart.js measured RBB, atlas SHA256 05f373a2…
  // His and posterior fascicle targets above use the same scene's tract paths.
  const band = createModeratorBand({
    septal: v(.372,-.722,.690), papillary: v(.203,-.942,1.205), rvCenter: v(-.085,-.155,.635)
  });
  parts.push({part:{id:'moderator-band'}, normalized:band.geometry});
  for (const {obj,part,normalized} of parts) {
    const geo = normalized ?? obj.geometry.clone().applyMatrix4(obj.matrixWorld);
    if (!normalized) geo.translate(-center.x,-center.y,-center.z).scale(scale,scale,scale);
    const wall = muscle.has(part.id);
    const mat = new T.MeshStandardMaterial({color: wall ? 0xa64c48 : part.color, roughness:.48, side:T.DoubleSide});
    if (wall) {
      // Interpolate arrival times across the actual ventricular triangles.
      mat.onBeforeCompile = shader => {
        shader.uniforms.clockMs = time;
        shader.vertexShader = 'attribute vec2 arrival; varying vec2 wave;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwave=arrival;');
        shader.fragmentShader = 'uniform vec2 clockMs; varying vec2 wave;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
          vec2 age = clockMs - wave;
          float a = max(age.x,age.y);
          vec3 glow = mix(vec3(1.0,.09,.045),vec3(1.,.82,.26),1.-smoothstep(5.,29.,a));
          outgoingLight = mix(outgoingLight,glow + outgoingLight*.24, smoothstep(-2.,1.,a)*(1.-smoothstep(46.,158.,a)));
          #include <opaque_fragment>`);
      };
      tissue.push({geo,id:part.id,mat});
    }
    world.add(new T.Mesh(geo,mat));
  }
  const sites = {};
  for (const [id,[part,x,y,z]] of Object.entries(targets)) {
    const target = v(x,y,z), point = v();
    let best = Infinity;
    for (const {geo,id:key} of tissue) {
      if (part !== key) continue;
      const p = geo.attributes.position;
      for (let i=0;i<p.count;i++) {
        point.fromBufferAttribute(p,i);
        const d = point.distanceToSquared(target);
        if (d < best) { best = d; sites[id] = point.clone(); }
      }
    }
    if (!sites[id]) throw Error('Missing atlas landmark ' + id);
  }
  return {sites,tissue,activate:activation(tissue,sites)};
}

// Atlas view presets: azimuth from anterior, elevation above the transverse
// plane (degrees), and the intervening ventricular wall, if any.
const views = {
  'rvot-septal': [-35, 27, 'rv'],
  'rvot-free': [12, 16],
  'lvot-cusp': [-128, 48, 'lv'],
  'lv-summit': [62, 36],
  'para-his': [-78, 36, 'rv'],
  tricuspid: [-76, -18, 'rv'],
  mitral: [126, 31, 'lv'],
  crux: [-147, -32],
  'papillary-pm': [143, -29, 'lv'],
  'papillary-al': [73, -12, 'lv'],
  fascicle: [115, -30, 'lv'],
  moderator: [-12, -31, 'rv']
};

export function mountPvcHeart(svg) {
  const stage = document.createElement('div'), bar = document.createElement('div');
  stage.className = 'pvc-stage';
  bar.className = 'visual-tools pvc-tools';
  bar.innerHTML = '<button type="button">−</button><button type="button">+</button><button type="button" data-visual-action="reset">↺</button><button type="button" aria-pressed="false"></button><span></span>';
  svg.before(bar,stage);
  stage.append(svg);
  svg.setAttribute('aria-hidden','true');
  const status = document.createElement('output');
  stage.append(status);
  const [minus,plus,reset,glass] = bar.querySelectorAll('button');
  const world = new T.Scene(), camera = new T.PerspectiveCamera(36,1.3,.1,40);
  camera.position.copy(focus).add(v(.1,1,6.7));
  const light = new T.DirectionalLight(0xfff3e5,2.3);
  light.position.set(-4,6,3);
  camera.add(light);
  world.add(camera,new T.HemisphereLight(0xfff7f2,0xe9b8ba,.85));
  const time = {value:new T.Vector2()};
  const decoder = new DRACOLoader().setDecoderPath('/draco/');
  let model, renderer, orbit, current, text, stopped = false, now = 0, flat = false, fallback, english, transparent = false;
  let rings, vector, markers;
  let flight = 0;
  function interrupt() {
    cancelAnimationFrame(flight);
    flight = 0;
    stage.removeAttribute('data-turning');
  }
  function showWall(wall = 'none') {
    transparent = wall !== 'none';
    stage.dataset.wall = wall;
    glass.setAttribute('aria-pressed', String(transparent));
    for (const {mat,id} of model.tissue) {
      if (id !== 'lv' && id !== 'rv') continue;
      const clear = wall === 'both' || wall === id;
      mat.transparent = clear;
      mat.opacity = clear ? .24 : 1;
      mat.depthWrite = !clear;
      mat.needsUpdate = true;
    }
    paint();
  }
  function focusSite(animate = true) {
    if (!model) return; // the tools work before the atlas arrives
    interrupt();
    const [azimuth, elevation, wall] = views[current];
    showWall(wall);
    const start = new T.Spherical().setFromVector3(camera.position.clone().sub(focus));
    const end = new T.Spherical(6.7, T.MathUtils.degToRad(90-elevation), T.MathUtils.degToRad(azimuth));
    const delta = end.theta - start.theta;
    const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
    const duration = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? Math.min(720, 260 * Math.hypot(arc, end.phi-start.phi, end.radius-start.radius)) : 0;
    const begin = performance.now();
    function turn(now) {
      const t = duration > 16 ? T.MathUtils.clamp((now-begin)/duration, 0, 1) : 1;
      const k = t*t*(3-2*t);
      const pose = t === 1 ? end : new T.Spherical(
        T.MathUtils.lerp(start.radius,end.radius,k),
        T.MathUtils.lerp(start.phi,end.phi,k), start.theta + arc*k);
      camera.position.setFromSpherical(pose).add(focus);
      orbit.update();
      if (t < 1) flight = requestAnimationFrame(turn);
      else {
        flight = 0;
        stage.removeAttribute('data-turning');
        paint();
      }
    }
    stage.dataset.turning = current;
    turn(begin);
  }
  function paint() {
    if (!model || stopped) return;
    camera.updateMatrixWorld();
    const used = [];
    const facing = camera.position.clone().sub(focus).normalize();
    for (const {id,node,line} of markers) {
      const p = model.sites[id].clone().project(camera);
      const far = model.sites[id].clone().sub(focus).dot(facing) < 0;
      node.setAttribute('opacity',far && id!==current && !transparent ? '.66' : '1');
      node.querySelector('circle:last-of-type').setAttribute('stroke-dasharray',far ? '3 2' : 'none');
      const x = (1+p.x)*260, y = (1-p.y)*200;
      let a = x, b = y;
      // Keep projected landmarks distinct, with leaders back to their exact positions.
      for (let i=0;i<240;i++) {
        const r = 6*Math.sqrt(i);
        a = x + r*Math.cos(i*2.4); b = y + r*Math.sin(i*2.4);
        if (Math.hypot(a-66,b-330)>78 && used.every(([u,w]) => Math.hypot(a-u,b-w)>29)) break;
      }
      used.push([a,b]);
      node.setAttribute('transform',`translate(${a} ${b})`);
      line.setAttribute('d',`M${x} ${y}L${a} ${b}`);
    }
    renderer.render(world,camera);
  }
  function labels() {
    svg.innerHTML = dial('',pvcAxis(current)) + VES_REGIONS.map(({id}) => `<path stroke="#fff" data-line="${id}"/>`).join('') +
      [...VES_REGIONS].sort((a,b)=> Number(a.id===current)-Number(b.id===current)).map(({id,number}) => {
        const on = id===current;
        return `<g class="rl-site" data-rl-site="${id}"><title>${text.cases[id][2]}</title>
          ${on ? '<circle data-pulse fill="none" stroke="#ffdf86" stroke-width="3" pointer-events="none"/>' : ''}
          <circle r="${on?14:11}" fill="${on?'#006d65':'#fff9ec'}" stroke="${on?'white':'#283b36'}" stroke-width="2"/>
          <text text-anchor="middle" y="4.6" font-weight="800" font-size="13" fill="${on?'white':'#18352e'}">${number}</text></g>`;
      }).join('');
    markers = [...svg.querySelectorAll('[data-rl-site]')].reverse().map(node=>{
      const id = node.dataset.rlSite;
      return {node,id,line:svg.querySelector(`[data-line="${id}"]`)};
    });
    rings = svg.querySelector('[data-pulse]');
    vector = svg.querySelector('[data-pvc-vector]');
    model.activate(current);
    paint();
  }
  function draw(ms) {
    now = ms;
    if (fallback) return fallback(ms);
    if (!model) return;
    const pvc = ms-TIMELINE.pvc, width = vesRegion(current).width;
    const sinus = Math.max(-1000,...TIMELINE.sinus.filter(t=>t<=ms).map(t=>ms-t));
    const age = pvc>=0 && pvc<width+160 ? pvc : -1000;
    const prev = time.value;
    const s = sinus<250 ? sinus : -1000;
    if (prev.x===s && prev.y===age) return;
    prev.set(s,age);
    const f = age/width;
    rings.setAttribute('r',age<0?0:16+24*Math.min(1,f));
    rings.setAttribute('opacity',age<0?0:Math.max(0,1-f));
    vector.setAttribute('opacity',age>=0 && f<1?'1':'.55');
    renderer.render(world,camera);
  }
  function resize() {
    if (!renderer || stopped) return;
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    paint();
  }
  const observer = new ResizeObserver(resize);
  function release() {
    interrupt();
    observer.disconnect();
    orbit?.dispose();
    world.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    renderer?.dispose();
    renderer?.forceContextLoss(); // browsers keep only about 16 WebGL contexts
    decoder.dispose();
  }
  async function start() {
    try {
      renderer = new T.WebGLRenderer({antialias:true,alpha:true});
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      const canvas = renderer.domElement;
      canvas.tabIndex=0;
      canvas.setAttribute('role','img');
      canvas.setAttribute('aria-labelledby',svg.getAttribute('aria-labelledby'));
      stage.prepend(canvas);
      orbit = new OrbitControls(camera,canvas);
      orbit.target.copy(focus);
      orbit.enablePan=false;
      orbit.minDistance=3.5;
      orbit.maxDistance=10;
      orbit.update();
      orbit.addEventListener('start',interrupt);
      orbit.addEventListener('change',paint);
      function zoom(k) {
        interrupt();
        camera.position.sub(focus).multiplyScalar(k).add(focus);
        orbit.update();
      }
      plus.onclick=()=>zoom(.82);
      minus.onclick=()=>zoom(1/.82);
      reset.onclick=()=>focusSite(false);
      canvas.onkeydown=e=>{
        const degrees = {ArrowLeft:-15,ArrowRight:15,ArrowUp:-15,ArrowDown:15}[e.key];
        if (e.key==='Home') { e.preventDefault(); return focusSite(false); }
        if (!degrees) return;
        e.preventDefault();
        interrupt();
        const offset = new T.Spherical().setFromVector3(camera.position.clone().sub(focus));
        offset[e.key==='ArrowUp'||e.key==='ArrowDown'?'phi':'theta']+=degrees*Math.PI/180;
        camera.position.setFromSpherical(offset.makeSafe()).add(focus);
        orbit.update();
      };
      glass.disabled = true;
      observer.observe(stage);
      const gltf = await new GLTFLoader().setDRACOLoader(decoder).loadAsync(ATLAS_URL);
      if (stopped) return;
      model = buildVentricles(gltf,world,time);
      glass.disabled=false;
      glass.onclick=()=>showWall(transparent ? 'none' : views[current][2] ?? 'both');
      status.hidden=true;
      labels();
      focusSite(false);
      draw(now);
      stage.dataset.ready='true';
    } catch (error) {
      if (stopped) return;
      console.error(error);
      release();
      renderer=null;
      model=null;
      showDiagram();
    }
  }
  // Without the atlas the map is an ordinary 2D figure: it leaves the stage, so the page adds
  // its usual zoom tools, and it is visible to screen readers again.
  function showDiagram() {
    bar.querySelectorAll('button').forEach(button=>button.remove());
    svg.removeAttribute('aria-hidden');
    stage.replaceWith(svg);
    flat=true;
    select(current,text,english?'en':'tr');
    draw(now);
  }
  function select(id,t,lang,refocus = true) {
    current=id; text=t; english=lang==='en';
    const tr=(a,b)=>english?b:a;
    if (flat) {
      svg.innerHTML=pvcMapArt(svg.getAttribute('aria-labelledby'),id,t);
      fallback=pvcMapAnimator(svg,id);
      bar.querySelector('span').textContent=tr('3B atlas açılamadı · 2B şema','3D atlas unavailable · 2D diagram');
      return draw;
    }
    status.textContent=tr('3B atlas yükleniyor…','Loading 3D atlas…');
    bar.querySelector('span').textContent=tr('360° döndür · Sürükle veya okları kullan','360° orbit · Drag or use arrows');
    glass.textContent=tr('Saydam','Transparent');
    [minus,plus,reset].forEach((button,i)=>button.setAttribute('aria-label',tr(['Küçült','Büyüt','Odak görünümüne dön'],['Zoom out','Zoom in','Restore site view'])[i]));
    if (model) { time.value.set(NaN,NaN); labels(); if (refocus) focusSite(); }
    return draw;
  }
  queueMicrotask(()=>{ if (!stopped) start(); });
  return {select,destroy(){stopped=true;release();}};
}
