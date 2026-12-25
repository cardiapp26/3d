// Three.js view of the virtual coronary page: translucent heart shell, aortic root and the
// coronary tree as territory-coloured tubes with lesion narrowing and marker rings, segment
// number labels, and a camera on the detector side of the C-arm beam (virtual-camera.js).
// Renders on demand. Dragging reports C-arm angle changes; a click reports the picked vessel.

import * as THREE from 'three';
import { cameraBasis, toScene } from './virtual-camera.js';
import { buildVesselTube, buildLesionRing, buildShell, buildAorticRoot, clearGroup } from './virtual-meshes.js';
import { TERRITORY_COLORS } from './virtual-names.js';
import { BASE_CENTRE, APEX } from './virtual-surface.js';

const CAMERA_FOV = 30;
const CAMERA_DISTANCE = 10.5;
/** Look-at point: between the base centre and the apex, raised towards the ostia (model frame). */
const TARGET_MODEL = Object.freeze(BASE_CENTRE.map((x, i) => x + (APEX[i] - x) * 0.32 + (i === 1 ? 0.12 : 0)));
const DRAG_THRESHOLD_PX = 4;
const LESION_COLOR = '#dc2626';

function createMaterials() {
  const tube = color => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.05, emissive: color, emissiveIntensity: 0.12 });
  return {
    lad: tube(TERRITORY_COLORS.lad),
    lcx: tube(TERRITORY_COLORS.lcx),
    rca: tube(TERRITORY_COLORS.rca),
    other: tube('#cbd5e1'),
    ring: new THREE.MeshStandardMaterial({ color: LESION_COLOR, emissive: LESION_COLOR, emissiveIntensity: 0.55 }),
    shell: new THREE.MeshStandardMaterial({ color: '#e8a598', roughness: 0.8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    aorta: new THREE.MeshStandardMaterial({ color: '#f3c1b5', roughness: 0.7, transparent: true, opacity: 0.32, depthWrite: false })
  };
}

function createRenderer(mount) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'vc-3d-canvas';
  mount.prepend(renderer.domElement);
  return renderer;
}

function createLights(scene, camera) {
  scene.add(new THREE.HemisphereLight('#e2e8f0', '#1e293b', 1.4));
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(2, 3, 4);
  camera.add(key);
  scene.add(camera);
}

function labelLayer(mount) {
  const layer = document.createElement('div');
  layer.className = 'vc-labels';
  layer.setAttribute('aria-hidden', 'true');
  mount.appendChild(layer);
  return layer;
}

/**
 * Creates the 3D view in a mount element.
 * @param {{mount:HTMLElement, onDrag:(dx:number, dy:number, phase:'start'|'move'|'end') => void,
 *   onPick:(vesselId:string, posFraction:number) => void}} options
 * @returns {{setTree:Function, setView:Function, setLabels:Function, render:Function, resize:Function,
 *   projectModel:Function, dispose:Function, stats:() => {lastRenderMs:number}}}
 */
export function createVirtualScene({ mount, onDrag, onPick }) {
  const renderer = createRenderer(mount);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60);
  const target = new THREE.Vector3(...toScene(TARGET_MODEL));
  const mats = createMaterials();
  createLights(scene, camera);
  const shell = new THREE.Group();
  shell.add(buildShell(mats.shell), buildAorticRoot(mats.aorta));
  const tree = new THREE.Group();
  scene.add(shell, tree);
  const labels = labelLayer(mount);
  const raycaster = new THREE.Raycaster();
  let vessels = [];
  let showLabels = true;
  let lastRenderMs = 0;

  function setView(alpha, beta) {
    const { toCamera, up } = cameraBasis(alpha, beta);
    camera.up.set(...up);
    camera.position.copy(target).addScaledVector(new THREE.Vector3(...toCamera), CAMERA_DISTANCE);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  function setTree(list, lesions) {
    clearGroup(tree);
    vessels = list;
    for (const v of list) {
      const lesion = lesions.find(l => l.vesselId === v.id) || null;
      tree.add(buildVesselTube(v, lesion, mats[v.territory] || mats.other));
      if (lesion) tree.add(buildLesionRing(v, lesion.posFraction, mats.ring));
    }
    labels.replaceChildren(...list.filter(v => v.ahaSegment).map(v => {
      const el = document.createElement('span');
      el.className = 'vc-label';
      el.textContent = String(v.ahaSegment);
      el.dataset.vesselId = v.id;
      el.style.borderColor = TERRITORY_COLORS[v.territory] || '#94a3b8';
      return el;
    }));
  }

  /** Canvas position (CSS px) of a model point. */
  function projectModel(p) {
    const q = new THREE.Vector3(...toScene(p)).project(camera);
    const { clientWidth: w, clientHeight: h } = renderer.domElement;
    return { x: (q.x + 1) / 2 * w, y: (1 - q.y) / 2 * h, ndcX: q.x, ndcY: q.y };
  }

  function placeLabels() {
    labels.hidden = !showLabels;
    if (!showLabels) return;
    const byId = new Map(vessels.map(v => [v.id, v]));
    for (const el of labels.children) {
      const v = byId.get(el.dataset.vesselId);
      const mid = v.points[Math.floor(v.points.length / 2)];
      const s = projectModel(mid);
      el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
    }
  }

  function render() {
    const t0 = performance.now();
    renderer.render(scene, camera);
    placeLabels();
    lastRenderMs = performance.now() - t0;
  }

  function resize() {
    const w = Math.max(1, mount.clientWidth);
    const h = Math.max(1, mount.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the heart in view on tall (phone) panes: widen the vertical field when the pane is narrow.
    camera.fov = w < h ? CAMERA_FOV * Math.min(1.6, h / w) : CAMERA_FOV;
    camera.updateProjectionMatrix();
    render();
  }

  function pick(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(tree.children, false).find(h => h.object.userData.vesselId);
    if (!hit) return;
    const v = vessels.find(x => x.id === hit.object.userData.vesselId);
    if (!v) return;
    let best = 0;
    let bestD = Infinity;
    v.points.forEach((p, i) => {
      const d = hit.point.distanceToSquared(new THREE.Vector3(...toScene(p)));
      if (d < bestD) { bestD = d; best = i; }
    });
    onPick(v.id, best / (v.points.length - 1));
  }

  const drag = { id: null, x: 0, y: 0, moved: false };
  const el = renderer.domElement;
  const onDown = e => {
    drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; drag.moved = false;
    el.setPointerCapture(e.pointerId);
  };
  const onMove = e => {
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    if (!drag.moved) onDrag(0, 0, 'start');
    drag.moved = true;
    onDrag(dx, dy, 'move');
  };
  const onUp = e => {
    if (drag.id !== e.pointerId) return;
    drag.id = null;
    if (drag.moved) onDrag(0, 0, 'end');
    else pick(e.clientX, e.clientY);
  };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);

  function dispose() {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onUp);
    clearGroup(tree);
    clearGroup(shell);
    Object.values(mats).forEach(m => m.dispose());
    renderer.dispose();
    el.remove();
    labels.remove();
  }

  return {
    setTree,
    setView,
    setLabels: on => { showLabels = on; },
    render,
    resize,
    projectModel,
    dispose,
    stats: () => ({ lastRenderMs, geometries: renderer.info.memory.geometries, markers: tree.children.filter(c => c.userData.marker).length, tubes: tree.children.filter(c => !c.userData.marker).length })
  };
}
