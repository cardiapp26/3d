// Parts of the cardiovascular atlas for the rhythm stations, in the frame of heart.js (chamber bounds
// centred, longest side 3.3), and the material that lights muscle as an activation wave passes.
import * as T from 'three';
import { normalizedParts, normalizeAtlasName } from '../atlas.js';

/** Atlas meshes as { id, name, layer, color, geometry() }; geometry() gives a copy in the normalized frame. */
export function atlasParts(gltf) {
  const bounds = new T.Box3(), found = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(obj => {
    if (!obj.isMesh) return;
    const name = gltf.parser.json.nodes[gltf.parser.associations.get(obj)?.nodes]?.name || obj.name;
    const part = normalizedParts.get(normalizeAtlasName(name));
    if (!part) return;
    if (part.layer === 'chambers') bounds.expandByObject(obj);
    found.push({ obj, part, name });
  });
  const center = bounds.getCenter(new T.Vector3()), scale = 3.3 / Math.max(...bounds.getSize(new T.Vector3()).toArray());
  return found.map(({ obj, part, name }) => ({
    id: part.id, name, layer: part.layer, color: part.color,
    geometry: () => obj.geometry.clone().applyMatrix4(obj.matrixWorld).translate(-center.x, -center.y, -center.z).scale(scale, scale, scale)
  }));
}

export const MAPS = 4;       // activation maps a vertex can hold
export const NEVER = 1e9;    // arrival of a vertex no wave reaches
const IDLE = -1e4;           // clock of a map that is switched off

/**
 * Clock of a wave material: `clock.value[k]` is the time on map k in ms. With `period.value` > 0 the
 * muscle holds one turning wave instead (see waveMaterial) and `clock.value.x` is the time in the turn.
 */
export function waveClock() {
  const clock = { value: new T.Vector4(IDLE, IDLE, IDLE, IDLE) }, period = { value: 0 };
  return { clock, period, set(times) { clock.value.fromArray(Array.from({ length: MAPS }, (_, k) => times[k] ?? IDLE)); } };
}

/** Adds the `arrival` attribute (MAPS times per vertex, all NEVER) to a geometry and returns it. */
export function arrivalAttribute(geo) {
  const attribute = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * MAPS).fill(NEVER), MAPS);
  geo.setAttribute('arrival', attribute);
  return attribute;
}

/** Phase of a turning wave for the `arrival` attribute: x and y of the vertex, a point on the unit circle. */
export const turnPhase = (ms, period) => [Math.cos((2 * Math.PI * ms) / period), Math.sin((2 * Math.PI * ms) / period)];

/**
 * Muscle that glows as a wave passes. Each vertex holds the time the wave reaches it on up to four
 * maps; the colour follows the wave that arrived last. Times are interpolated over the triangles.
 * A wave that turns for ever has no first and last vertex, so its time cannot be interpolated where
 * the turn closes: there x and y hold the phase as a point on the unit circle (turnPhase), 0 0 = never.
 * `glow` is the age in ms at which the front starts and ends its turn from yellow to red, and the
 * age at which the red starts and ends its fade: short for thin atria, long for the ventricles.
 * `tint` is for muscle with one map (the clock sets only its first time): two colours [front, tail],
 * each [r, g, b], for the wave where a vertex holds 1 in the second place of `arrival` and 0 elsewhere.
 * With recovery enabled the second map instead stores recovery times in ms from T onset.
 */
export function waveMaterial(color, { clock, period }, glow = [5, 29, 46, 158], tint = null, recovery = false) {
  const [yellow, red, fade, dark] = glow.map(ms => ms.toFixed(1));
  const [front, tail] = (tint ?? []).map(rgb => `vec3(${rgb.map(x => x.toFixed(3)).join(',')})`);
  const material = new T.MeshStandardMaterial({ color, roughness: 0.48, side: T.DoubleSide });
  // three.js shares a compiled program between materials whose onBeforeCompile reads the same: name what differs.
  material.customProgramCacheKey = () => `wave ${glow} ${tint} ${recovery}`;
  material.onBeforeCompile = shader => {
    shader.uniforms.clockMs = clock;
    shader.uniforms.periodMs = period;
    shader.vertexShader = 'attribute vec4 arrival; varying vec4 wave;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwave=arrival;');
    shader.fragmentShader = 'uniform vec4 clockMs; uniform float periodMs; varying vec4 wave;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec4 age = mix(vec4(-1e4), clockMs - wave, step(-5e3, clockMs) * (1. - step(1e8, wave)));
      if (periodMs > 0.) age = vec4(length(wave.xy) > .5 ? mod(clockMs.x - atan(wave.y, wave.x) / 6.2831853 * periodMs, periodMs) : -1e4, vec3(-1e4));
      float a = 1e5;
      for (int k = 0; k < 4; k++) if (k < ${recovery ? 1 : 4} && age[k] > -2.) a = min(a, age[k]);
      vec3 glow = mix(vec3(1.0,.09,.045),vec3(1.,.82,.26),1.-smoothstep(${yellow},${red},a));
      ${tint ? `glow = mix(glow, mix(${tail},${front},1.-smoothstep(${yellow},${red},a)), clamp(wave.y,0.,1.));` : ''}
      outgoingLight = mix(outgoingLight,glow + outgoingLight*.24, smoothstep(-2.,1.,a)*(1.-smoothstep(${fade},${dark},a)));
      ${recovery ? `// The second map holds recovery times relative to T onset.
      if (clockMs.y >= 0.) {
        float recovered = smoothstep(-2., 2., age.y);
        vec3 resting = outgoingLight;
        vec3 plateauColor = vec3(1.,.09,.045) + resting*.24;
        vec3 front = vec3(.15,.66,1.);
        outgoingLight = mix(plateauColor, mix(front, resting, smoothstep(4.,30.,age.y)), recovered);
      }` : ''}
      #include <opaque_fragment>`);
  };
  return material;
}
