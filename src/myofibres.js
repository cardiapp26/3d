/**
 * Beating muscle fibre layer of the left ventricle. The fibres are lines on
 * the graphics card: the vertex shader evaluates the same deformation field as
 * the chamber walls (fieldAt in chamber-field.js), so tens of thousands of
 * fibres follow the beat without per-frame work on the processor.
 */
import * as THREE from 'three';
import { FIELD_TERMS, fieldTerms } from './chamber-field.js';
import { traceFibres } from './myofibre-model.js';

/** Layer colours: subendocardium, mid-wall, subepicardium. */
export const FIBRE_COLORS = Object.freeze({ endo: '#ff8a5c', mid: '#ffe2b0', epi: '#5cc4d6' });
export const FIBRE_LAYERS = Object.freeze({ all: [0, 1], endo: [0, 0.33], mid: [0.34, 0.66], epi: [0.67, 1] });
const COUNT_DESKTOP = 45000, COUNT_SMALL = 15000;

const VERTEX = /* glsl */`
  attribute vec3 fibre; attribute vec3 radial; attribute vec4 share; attribute vec2 look;
  uniform float uSqueeze, uTorsion, uTension; uniform vec3 uAxis, uDescent; uniform vec2 uRange;
  uniform vec3 uEndo, uMid, uEpi;
  varying vec3 vColor; varying vec3 vTangent; varying vec3 vView;
  #include <clipping_planes_pars_vertex>
  void main() {
    // share: descent, squeeze, rotation, depth in the wall. Keep in step with fieldAt.
    float loss = uSqueeze * share.y, angle = uTorsion * share.z, c = cos(angle), s = sin(angle);
    vec3 arm = radial * (1.0 - loss);
    vec3 moved = position - radial + arm * c + cross(uAxis, arm) * s + uDescent * share.x;
    vec3 along = fibre * c + cross(uAxis, fibre) * s + uAxis * dot(uAxis, fibre) * (1.0 - c);
    vec4 mvPosition = modelViewMatrix * vec4(moved, 1.0);
    vTangent = normalMatrix * along; vView = -mvPosition.xyz;
    float d = share.w;
    vColor = (d < 0.5 ? mix(uEndo, uMid, smoothstep(0.1, 0.5, d)) : mix(uMid, uEpi, smoothstep(0.5, 0.9, d))) * (0.55 + 0.6 * look.x) * (0.85 + 0.35 * uTension);
    gl_Position = projectionMatrix * mvPosition;
    if (d < uRange.x || d > uRange.y) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #include <clipping_planes_vertex>
  }`;
const FRAGMENT = /* glsl */`
  varying vec3 vColor; varying vec3 vTangent; varying vec3 vView;
  #include <clipping_planes_pars_fragment>
  void main() {
    #include <clipping_planes_fragment>
    // Strand lighting: a thin cylinder is brightest where the light crosses it.
    vec3 t = normalize(vTangent), l = normalize(vec3(-0.35, 0.6, 0.75)), e = normalize(vView);
    float tl = dot(t, l), te = dot(t, e), across = sqrt(max(0.0, 1.0 - tl * tl));
    float gloss = pow(max(0.0, across * sqrt(max(0.0, 1.0 - te * te)) - tl * te), 24.0);
    gl_FragColor = vec4(vColor * (0.18 + 0.72 * across * across) + vec3(1.0, 0.95, 0.88) * gloss * 0.22, 1.0);
    #include <colorspace_fragment>
  }`;

function buildGeometry({ frame, plane }, count) {
  const fibres = traceFibres(frame.wall, { count }), total = fibres.depth.length;
  const radial = new Float32Array(total * 3), share = new Float32Array(total * 4), look = new Float32Array(total * 2);
  const terms = new Float32Array(FIELD_TERMS), p = fibres.position;
  for (let i = 0; i < total; i++) {
    fieldTerms(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], frame, terms, 0, plane);
    radial.set(terms.subarray(0, 3), i * 3);
    share[i * 4] = terms[5]; share[i * 4 + 1] = terms[6]; share[i * 4 + 2] = terms[7]; share[i * 4 + 3] = fibres.depth[i];
    look[i * 2] = fibres.tint[i];
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(p, 3));
  geometry.setAttribute('fibre', new THREE.BufferAttribute(fibres.tangent, 3));
  geometry.setAttribute('radial', new THREE.BufferAttribute(radial, 3));
  geometry.setAttribute('share', new THREE.BufferAttribute(share, 4));
  geometry.setAttribute('look', new THREE.BufferAttribute(look, 2));
  geometry.setIndex(new THREE.BufferAttribute(fibres.index, 1));
  return geometry;
}

/**
 * @param {{ getField: () => ({frame: object, plane: object, coefficients: object|null, weights: object|null}|null), small?: boolean }} options
 */
export function createMyofibres({ getField, small = false }) {
  const group = new THREE.Group();
  group.name = 'LV muscle fibres (rule-based)';
  group.visible = false;
  const vec = () => ({ value: new THREE.Vector3() }), tone = hex => ({ value: new THREE.Color(hex) });
  const uniforms = { uSqueeze: { value: 0 }, uTorsion: { value: 0 }, uTension: { value: 0 }, uAxis: vec(), uDescent: vec(), uRange: { value: new THREE.Vector2(0, 1) }, uEndo: tone(FIBRE_COLORS.endo), uMid: tone(FIBRE_COLORS.mid), uEpi: tone(FIBRE_COLORS.epi) };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, clipping: true });
  let lines = null, layer = 'all';

  /** Built on first use; false while the atlas is not ready. */
  function build() {
    if (lines) return true;
    const field = getField();
    if (!field) return false;
    lines = new THREE.LineSegments(buildGeometry(field, small ? COUNT_SMALL : COUNT_DESKTOP), material);
    lines.name = group.name;
    lines.frustumCulled = false;
    lines.raycast = () => {};
    uniforms.uAxis.value.fromArray(field.frame.axis);
    group.add(lines);
    return true;
  }

  return {
    group,
    setVisible(value) { group.visible = Boolean(value) && build(); return group.visible; },
    setLayer(name) { layer = FIBRE_LAYERS[name] ? name : 'all'; uniforms.uRange.value.fromArray(FIBRE_LAYERS[layer]); },
    getLayer: () => layer,
    setClippingPlanes(planes) { material.clippingPlanes = planes; },
    /** Take the pose of the current frame. */
    sync() {
      if (!group.visible) return;
      const field = getField(), co = field?.coefficients;
      uniforms.uSqueeze.value = co ? co.radial * co.s : 0;
      uniforms.uTorsion.value = co ? co.torsion : 0;
      uniforms.uDescent.value.set(co?.dx || 0, co?.dy || 0, co?.dz || 0);
      uniforms.uTension.value = field?.weights?.ventricularContraction || 0;
    },
    /** Camera pose on the cavity centre line, just below the valve, looking to the apex. */
    insidePose() {
      const field = getField();
      if (!field) return null;
      const { frame } = field, { wall } = frame, last = wall.centre.length / 2 - 1;
      const at = t => { const k = Math.round(t * last); return new THREE.Vector3(...[0, 1, 2].map(c => frame.base[c] + frame.axis[c] * frame.length * t + wall.u[c] * wall.centre[k * 2] + wall.v[c] * wall.centre[k * 2 + 1])); };
      return { position: at(0.06), target: at(0.72) };
    },
    count: () => lines ? lines.geometry.attributes.position.count : 0,
    dispose() { lines?.geometry.dispose(); material.dispose(); },
  };
}
