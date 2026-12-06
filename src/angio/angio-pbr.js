// Shared Medical-Grade PBR Materials, Studio IBL, Thick-Walled Anatomical Cutaway Vessel Builder,
// and Ergonomic Lathe Hardware Primitives for Interventional 3D Studios (Sentinel, Closure, Bifurcation).

import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { createStudioLighting, createTissueMaterial } from '../heart-materials.js';

export { createStudioLighting };

/**
 * Create an organic wet-tissue MeshPhysicalMaterial tuned for millimeter/centimeter procedural vessels.
 */
export function createAngioTissue(
  color,
  profile = 'artery',
  { scale = 1.4, bump = 0.14, colorVar = 0.24, roughness, clearcoat, opacity = 1, side = THREE.DoubleSide } = {}
) {
  const mat = createTissueMaterial(color, profile);
  if (typeof roughness === 'number') mat.roughness = roughness;
  if (typeof clearcoat === 'number') mat.clearcoat = clearcoat;
  mat.side = side;
  if (opacity < 0.99) {
    mat.transparent = true;
    mat.opacity = opacity;
  }
  const baseCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader) => {
    baseCompile(shader);
    if (shader.uniforms.uTissueScale) shader.uniforms.uTissueScale.value = scale;
    if (shader.uniforms.uTissueBump) shader.uniforms.uTissueBump.value = bump;
    if (shader.uniforms.uTissueColorVar) shader.uniforms.uTissueColorVar.value = colorVar;
  };
  mat.customProgramCacheKey = () => `angio-tissue-${profile}-${scale.toFixed(2)}-${bump.toFixed(2)}`;
  return mat;
}

/** Injection-molded medical polymer material (catheter handles, sheaths, locks, sliders). */
export function createPolymerMat(
  color,
  { roughness = 0.26, clearcoat = 0.62, clearcoatRoughness = 0.2, metalness = 0.04, opacity = 1, emissive = '#000000', emissiveIntensity = 0 } = {}
) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat,
    clearcoatRoughness,
    transparent: opacity < 0.99,
    opacity,
    emissive,
    emissiveIntensity,
    envMapIntensity: 0.95
  });
}

/** Surgical metal (cobalt-chrome, nitinol, stainless steel, gold radiopaque markers). */
export function createMetalMat(color = '#e2e8f0', { roughness = 0.20, metalness = 0.92, envMapIntensity = 1.25 } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.15,
    envMapIntensity
  });
}

/**
 * Build a TRUE SOLID-WALLED anatomical vessel cutaway along a CatmullRomCurve3:
 * - Outer adventitia surface (r + wallT)
 * - Inner intimal lumen surface (r)
 * - Solid cut-wall cross-section ribbons along BOTH cut edges (thetaStart & thetaEnd)
 * - Annular end-cap rings at u = 0 and u = 1
 * Always looks fleshy and anatomically solid from every orbit angle!
 */
export function buildThickCutawayTube(
  curve,
  radiusFn,
  wallT = 0.22,
  {
    rings = 56,
    segs = 32,
    cutOpen = true,
    thetaStart = Math.PI * 0.64,
    thetaEnd = Math.PI * 2.36,
    outerMat,
    innerMat,
    cutMat,
    fluoroscopy = false,
    skipQuadFn = null
  } = {}
) {
  const group = new THREE.Group();
  const t0 = cutOpen ? thetaStart : 0;
  const t1 = cutOpen ? thetaEnd : Math.PI * 2;
  const zAxis = new THREE.Vector3(0, 0, 1);
  const frames = curve.computeFrenetFrames(rings, false);

  const centers = [];
  const Ns = [];
  const Bs = [];
  const rads = [];

  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const c = curve.getPointAt(u);
    const T = frames.tangents[i];
    const N = new THREE.Vector3().crossVectors(zAxis, T);
    if (N.lengthSq() < 1e-4) N.set(1, 0, 0);
    N.normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    centers.push(c);
    Ns.push(N);
    Bs.push(B);
    rads.push(typeof radiusFn === 'function' ? radiusFn(u) : radiusFn);
  }

  const pt = (i, th, r) => [
    centers[i].x + (Ns[i].x * Math.cos(th) + Bs[i].x * Math.sin(th)) * r,
    centers[i].y + (Ns[i].y * Math.cos(th) + Bs[i].y * Math.sin(th)) * r,
    centers[i].z + (Ns[i].z * Math.cos(th) + Bs[i].z * Math.sin(th)) * r
  ];

  const makeSurface = (extraR, mat, flip = false) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= rings; i++) {
      const r = rads[i] + extraR;
      for (let j = 0; j <= segs; j++) {
        const th = t0 + ((t1 - t0) * j) / segs;
        pos.push(...pt(i, th, r));
      }
    }
    const stride = segs + 1;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        if (skipQuadFn) {
          const mx = (pos[a * 3] + pos[d * 3]) * 0.5;
          const my = (pos[a * 3 + 1] + pos[d * 3 + 1]) * 0.5;
          const mz = (pos[a * 3 + 2] + pos[d * 3 + 2]) * 0.5;
          if (skipQuadFn(mx, my, mz, extraR > 0)) continue;
        }
        if (flip) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  };

  if (fluoroscopy) {
    const fMat = new THREE.MeshBasicMaterial({
      color: '#334155',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    group.add(makeSurface(wallT * 0.5, fMat, false));
    return group;
  }

  group.add(makeSurface(wallT, outerMat, false));
  group.add(makeSurface(0, innerMat, true));

  // Solid cut-face ribbons along BOTH longitudinal edges (when cutOpen === true)
  if (cutOpen) {
    const cutPos = [];
    const cutIdx = [];
    let baseV = 0;
    for (const edgeTh of [t0, t1]) {
      const startV = baseV;
      for (let i = 0; i <= rings; i++) {
        cutPos.push(...pt(i, edgeTh, rads[i]));
        cutPos.push(...pt(i, edgeTh, rads[i] + wallT));
        baseV += 2;
      }
      for (let i = 0; i < rings; i++) {
        const a = startV + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        if (skipQuadFn) {
          const mx = (cutPos[a * 3] + cutPos[d * 3]) * 0.5;
          const my = (cutPos[a * 3 + 1] + cutPos[d * 3 + 1]) * 0.5;
          const mz = (cutPos[a * 3 + 2] + cutPos[d * 3 + 2]) * 0.5;
          if (skipQuadFn(mx, my, mz, false)) continue;
        }
        cutIdx.push(a, c, b, b, c, d);
      }
    }
    // End-cap wall rings at u = 0 and u = 1
    for (const endI of [0, rings]) {
      const startV = baseV;
      for (let j = 0; j <= segs; j++) {
        const th = t0 + ((t1 - t0) * j) / segs;
        cutPos.push(...pt(endI, th, rads[endI]));
        cutPos.push(...pt(endI, th, rads[endI] + wallT));
        baseV += 2;
      }
      for (let j = 0; j < segs; j++) {
        const a = startV + j * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        cutIdx.push(a, c, b, b, c, d);
      }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cutPos, 3));
    cg.setIndex(cutIdx);
    cg.computeVertexNormals();
    group.add(new THREE.Mesh(cg, cutMat));
  }

  return group;
}

/**
 * Build a smooth LatheGeometry oriented along the X axis (great for ergonomic medical catheter handles!).
 * @param {Array<[number, number]>} pairs [x, radius] pairs from left to right
 */
export function buildErgonomicLatheX(pairs, segments = 40) {
  const pts = pairs.map(([x, r]) => new THREE.Vector2(Math.max(0.001, r), x));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.rotateZ(-Math.PI / 2); // Lathe axis Y -> +X
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a lightweight CSS2DRenderer overlay bound to a WebGL container for crisp 3D anatomical callouts.
 */
export function createLabelOverlay(container) {
  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.left = '0';
  labelRenderer.domElement.style.pointerEvents = 'none';
  container.style.position = 'relative';
  container.appendChild(labelRenderer.domElement);
  return {
    renderer: labelRenderer,
    resize(w, h) {
      labelRenderer.setSize(w, h);
    },
    render(scene, camera) {
      labelRenderer.render(scene, camera);
    },
    destroy() {
      if (labelRenderer.domElement.parentNode === container) {
        container.removeChild(labelRenderer.domElement);
      }
    }
  };
}

/** Create a crisp dark-glass floating 3D callout badge (`CSS2DObject`). */
export function make3dCallout(text, position, accent = '#7dd3fc') {
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText = [
    'padding: 2px 7px',
    'border-radius: 999px',
    'background: rgba(9, 14, 23, 0.78)',
    `border: 1px solid ${accent}`,
    'color: #f1f5f9',
    'font: 700 10.5px/1.35 system-ui, -apple-system, sans-serif',
    'letter-spacing: 0.02em',
    'white-space: nowrap',
    'backdrop-filter: blur(4px)',
    'box-shadow: 0 2px 8px rgba(0,0,0,0.45)'
  ].join(';');
  const obj = new CSS2DObject(el);
  obj.position.set(position[0], position[1], position[2]);
  return obj;
}

export function disposeThreeGroup(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse((obj) => {
      if (obj.isCSS2DObject && obj.element?.parentNode) {
        obj.element.parentNode.removeChild(obj.element);
      }
      if (obj.isInstancedMesh) obj.dispose();
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}
