// 3D heart of a rhythm station: the atlas in a canvas that orbits, an SVG layer of labels that follow
// the model, the viewing tools, and the 2D figure when the atlas cannot load. A station supplies:
//   focus, radius            point the camera looks at, and its distance
//   build(gltf, world)       => model { walls: [{ id, mat }], points: { key: Vector3 } }; walls can turn transparent
//   view(id)                 => [azimuth, elevation, wall, zoom]: degrees from anterior and above the transverse plane;
//                            zoom is optional, a factor on the camera distance (below 1: closer)
//   clear(wall), glass       ids of the walls that turn transparent for a wall name, and their opacity (default .24)
//   overlay(id, text, model) => SVG markup; a node with data-at="key" follows model.points[key]
//   apart, keepOut           true keeps the nodes from overlapping (leader in data-line="key"); [x, y, r] stays free
//   mark(node, state)        optional styling of a node; state = { key, far, transparent, facing }: facing points to the camera
//   select(id, model, svg)   writes the activation of a case; => frame(ms) => true when the picture changed
//   flat: { art, animator }  the 2D figure
//   timing(id, model)        optional: the times the model shows for a case; the stage gives them as timing(id), null without the atlas
//   ready()                  optional: called once, when the atlas model is built
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { ATLAS_URL } from '../atlas.js';

const TOOLS = '<button type="button">−</button><button type="button">+</button><button type="button" data-visual-action="reset">↺</button><button type="button" aria-pressed="false"></button><span></span>';
const KEY_TURN = { ArrowLeft: -15, ArrowRight: 15, ArrowUp: -15, ArrowDown: 15 };

export function mountHeartStage(svg, station) {
  const stage = document.createElement('div'), bar = document.createElement('div'), status = document.createElement('output');
  stage.className = 'rl-stage';
  bar.className = 'visual-tools rl-tools';
  bar.innerHTML = TOOLS;
  svg.before(bar, stage);
  stage.append(svg, status);
  svg.setAttribute('aria-hidden', 'true');
  const [minus, plus, reset, glass] = bar.querySelectorAll('button');
  const { focus, radius } = station, size = svg.viewBox.baseVal;
  const world = new T.Scene(), camera = new T.PerspectiveCamera(36, size.width / size.height, 0.1, 40);
  camera.position.copy(focus).add(new T.Vector3(0.1, 1, radius));
  const light = new T.DirectionalLight(0xfff3e5, 2.3);
  light.position.set(-4, 6, 3);
  camera.add(light);
  world.add(camera, new T.HemisphereLight(0xfff7f2, 0xe9b8ba, 0.85));
  const decoder = new DRACOLoader().setDecoderPath('/draco/');
  let model, renderer, orbit, current, text, english, frame, fallback, markers = [];
  let stopped = false, now = 0, flat = false, transparent = false, flight = 0;

  function interrupt() {
    cancelAnimationFrame(flight);
    flight = 0;
    stage.removeAttribute('data-turning');
  }
  function showWall(wall = 'none') {
    const clear = new Set(station.clear(wall));
    transparent = clear.size > 0;
    stage.dataset.wall = wall;
    glass.setAttribute('aria-pressed', String(transparent));
    for (const { mat, id } of model.walls) {
      const on = clear.has(id);
      mat.transparent = on;
      mat.opacity = on ? station.glass ?? 0.24 : 1;
      mat.depthWrite = !on;
      mat.needsUpdate = true;
    }
    paint();
  }
  /** Turns the camera to the view of the current case, by the shorter way round. */
  function focusCase(animate = true) {
    if (!model) return; // the tools work before the atlas arrives
    interrupt();
    const [azimuth, elevation, wall, zoom = 1] = station.view(current);
    showWall(wall);
    const start = new T.Spherical().setFromVector3(camera.position.clone().sub(focus));
    const end = new T.Spherical(radius * zoom, T.MathUtils.degToRad(90 - elevation), T.MathUtils.degToRad(azimuth));
    const delta = end.theta - start.theta, arc = Math.atan2(Math.sin(delta), Math.cos(delta));
    const duration = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? Math.min(720, 260 * Math.hypot(arc, end.phi - start.phi, end.radius - start.radius)) : 0;
    const begin = performance.now();
    function turn(time) {
      const t = duration > 16 ? T.MathUtils.clamp((time - begin) / duration, 0, 1) : 1, k = t * t * (3 - 2 * t);
      const pose = t === 1 ? end : new T.Spherical(T.MathUtils.lerp(start.radius, end.radius, k), T.MathUtils.lerp(start.phi, end.phi, k), start.theta + arc * k);
      camera.position.setFromSpherical(pose).add(focus);
      orbit.update();
      if (t < 1) { flight = requestAnimationFrame(turn); return; }
      flight = 0;
      stage.removeAttribute('data-turning');
      paint();
    }
    stage.dataset.turning = current;
    turn(begin);
  }
  /** A free place near (x, y): on a spiral, clear of the places taken and of the station's keep-out circle. */
  function freePlace(x, y, used) {
    const [kx, ky, kr] = station.keepOut ?? [0, 0, -1];
    for (let i = 0; i < 240; i++) {
      const r = 6 * Math.sqrt(i), a = x + r * Math.cos(i * 2.4), b = y + r * Math.sin(i * 2.4);
      if (Math.hypot(a - kx, b - ky) > kr && used.every(([u, w]) => Math.hypot(a - u, b - w) > 29)) return [a, b];
    }
    return [x, y];
  }
  // Project the anatomical frontal plane through the same camera as the atlas.
  let arrow, pole, component, vx=0, vy=0, selected;
  function setArrow(node,dx,dy){
    const length=Math.hypot(dx,dy);
    node.setAttribute('visibility',length<4?'hidden':'visible');
    node.setAttribute('transform',`rotate(${Math.atan2(dy,dx)*180/Math.PI})`);
    const h=Math.min(12,length*.5);
    const d=`M0 0H${length} M${length-h} ${-h*.6}L${length} 0L${length-h} ${h*.6}`;
    for(const path of node.children)path.setAttribute('d',d);
  }
  function vector(x,y,lead){
    vx=x; vy=y; selected=lead;
    if(!model || !arrow || !lead)return;
    const a=focus.clone().project(camera);
    const project=(axis,k)=>{
      const b=focus.clone().addScaledVector(axis,k).project(camera);
      return [(b.x-a.x)*size.width/2,(a.y-b.y)*size.height/2];
    };
    arrow.parentNode.setAttribute('transform',`translate(${(1+a.x)*size.width/2} ${(1-a.y)*size.height/2})`);
    setArrow(arrow,...project(new T.Vector3(x,y,lead.z??0),1.05));
    const axis=new T.Vector3(...lead.axis);
    const [u,v]=project(axis,1.35);
    pole.firstElementChild.setAttribute('d',`M0 0L${u} ${v}`);
    pole.lastElementChild.setAttribute('transform',`translate(${u} ${v})`);
    pole.lastElementChild.textContent=lead.lead+' +';
    setArrow(component,...project(axis,lead.value*1.05));
  }
  function paint() {
    if (!model || stopped) return;
    camera.updateMatrixWorld();
    const used = [], facing = camera.position.clone().sub(focus).normalize();
    for (const { key, node, line } of markers) {
      const point = model.points[key], p = point.clone().project(camera);
      station.mark?.(node, { key, far: point.clone().sub(focus).dot(facing) < 0, transparent, facing });
      const x = (1 + p.x) * size.width / 2, y = (1 - p.y) * size.height / 2;
      const [a, b] = station.labelPosition?.(key, x, y) ?? (station.apart ? freePlace(x, y, used) : [x, y]);
      used.push([a, b]);
      node.setAttribute('transform', `translate(${a} ${b})`);
      line?.setAttribute('d', `M${x} ${y}L${a} ${b}`);
    }
    vector(vx,vy,selected);
    renderer.render(world, camera);
  }
  /** Draws the labels of the current case and writes its activation. */
  function refresh() {
    svg.innerHTML = station.overlay(current, text, model);
    // The last node in the drawing lies on top: it takes its place first.
    if(station.frontalVector){
      svg.insertAdjacentHTML('beforeend',`<g pointer-events="none" fill="none" stroke-linejoin="round" stroke-linecap="round">
        <g data-pole><path stroke="#e3c7ff" stroke-width="2.5" stroke-dasharray="4 5"/>
          <text fill="#f5e8ff" stroke="#422357" stroke-width="4" paint-order="stroke" text-anchor="middle" font-size="16" font-weight="800"/></g>
        <g data-frontal-arrow><path stroke="#09353b" stroke-width="8"/><path stroke="#55ffe0" stroke-width="4"/></g>
        <g data-component><path stroke="#451559" stroke-width="7"/><path stroke="#dfa4ff" stroke-width="3.5"/></g>
      </g>`);
      pole=svg.querySelector('[data-pole]');
      component=svg.querySelector('[data-component]');
      arrow=svg.querySelector('[data-frontal-arrow]');
    }
    markers = [...svg.querySelectorAll('[data-at]')].reverse().map(node => ({ node, key: node.dataset.at, line: svg.querySelector(`[data-line="${node.dataset.at}"]`) }));
    frame = station.select(current, model, svg);
    paint();
  }
  function draw(ms) {
    now = ms;
    if (fallback) return fallback(ms);
    if (model && frame(ms)) renderer.render(world, camera);
  }
  function resize() {
    if (!renderer || stopped) return;
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    paint();
  }
  const observer = new ResizeObserver(resize);
  function release() {
    interrupt();
    observer.disconnect();
    orbit?.dispose();
    world.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    renderer?.dispose();
    renderer?.forceContextLoss(); // browsers keep only about 16 WebGL contexts
    decoder.dispose();
  }
  function controls(canvas) {
    orbit = new OrbitControls(camera, canvas);
    orbit.target.copy(focus);
    orbit.enablePan = false;
    orbit.minDistance = radius * 0.52;
    orbit.maxDistance = radius * 1.5;
    orbit.update();
    orbit.addEventListener('start', interrupt);
    orbit.addEventListener('change', paint);
    const zoom = k => {
      interrupt();
      camera.position.sub(focus).multiplyScalar(k).add(focus);
      orbit.update();
    };
    plus.onclick = () => zoom(0.82);
    minus.onclick = () => zoom(1 / 0.82);
    reset.onclick = () => focusCase(false);
    canvas.onkeydown = event => {
      if (event.key === 'Home') { event.preventDefault(); focusCase(false); return; }
      const degrees = KEY_TURN[event.key];
      if (!degrees) return;
      event.preventDefault();
      interrupt();
      const offset = new T.Spherical().setFromVector3(camera.position.clone().sub(focus));
      offset[event.key === 'ArrowUp' || event.key === 'ArrowDown' ? 'phi' : 'theta'] += degrees * Math.PI / 180;
      camera.position.setFromSpherical(offset.makeSafe()).add(focus);
      orbit.update();
    };
  }
  async function start() {
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const canvas = renderer.domElement;
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-labelledby', svg.getAttribute('aria-labelledby'));
      stage.prepend(canvas);
      controls(canvas);
      glass.disabled = true;
      observer.observe(stage);
      const gltf = await new GLTFLoader().setDRACOLoader(decoder).loadAsync(ATLAS_URL);
      if (stopped) return;
      model = station.build(gltf, world);
      glass.disabled = false;
      glass.onclick = () => showWall(transparent ? 'none' : station.view(current)[2] ?? 'both');
      status.hidden = true;
      refresh();
      focusCase(false);
      draw(now);
      station.ready?.();
      stage.dataset.ready = 'true';
    } catch (error) {
      if (stopped) return;
      console.error(error);
      release();
      renderer = null;
      model = null;
      showDiagram();
    }
  }
  // Without the atlas the map is an ordinary 2D figure: it leaves the stage, so the page adds
  // its usual zoom tools, and it is visible to screen readers again.
  function showDiagram() {
    bar.querySelectorAll('button').forEach(button => button.remove());
    svg.removeAttribute('aria-hidden');
    stage.replaceWith(svg);
    flat = true;
    select(current, text, english ? 'en' : 'tr');
    draw(now);
  }
  function select(id, t, lang, refocus = true) {
    current = id; text = t; english = lang === 'en';
    const tr = (a, b) => (english ? b : a);
    if (flat) {
      svg.innerHTML = station.flat.art(svg.getAttribute('aria-labelledby'), id, t);
      fallback = station.flat.animator(svg, id);
      bar.querySelector('span').textContent = tr('3B atlas açılamadı · 2B şema', '3D atlas unavailable · 2D diagram');
      return draw;
    }
    status.textContent = tr('3B atlas yükleniyor…', 'Loading 3D atlas…');
    bar.querySelector('span').textContent = tr('360° döndür · Sürükle veya okları kullan', '360° orbit · Drag or use arrows');
    glass.textContent = tr('Saydam', 'Transparent');
    [minus, plus, reset].forEach((button, i) => button.setAttribute('aria-label', tr(['Küçült', 'Büyüt', 'Odak görünümüne dön'], ['Zoom out', 'Zoom in', 'Restore site view'])[i]));
    if (model) { refresh(); if (refocus) focusCase(); }
    return draw;
  }
  queueMicrotask(() => { if (!stopped) start(); });
  return { select, vector, timing: id => (model && station.timing ? station.timing(id, model) : null), destroy() { stopped = true; release(); } };
}
