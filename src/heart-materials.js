import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Organic PBR material profiles and studio lighting for the 3D cardiac atlas.
 *
 * The local cardiovascular.glb meshes carry POSITION and NORMAL attributes only
 * (no TEXCOORD_0 UVs). Micro-surface relief is therefore computed procedurally
 * in object space via a lightweight 3D value-noise FBM gradient (Mikkelsen
 * screen-space surface gradient) inside MeshPhysicalMaterial.onBeforeCompile.
 * Because the noise is evaluated in local heart coordinates, the grain is
 * seamless, zoom-invariant, needs zero external textures and rides beating
 * vertices without swimming.
 */
export const TISSUE_PROFILES = {
  myocardium: {
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.78,
    clearcoatRoughness: 0.17,
    sheen: 0.14,
    sheenRoughness: 0.62,
    sheenColor: 0x9e3b38,
    envMapIntensity: 0.34,
    bumpScale: 24.0,
    bumpStrength: 0.19,
    clearcoatBumpFactor: 0.76,
    roughnessVar: 0.09,
    colorVar: 0.09
  },
  papillary: {
    roughness: 0.32,
    metalness: 0.0,
    clearcoat: 0.74,
    clearcoatRoughness: 0.18,
    sheen: 0.12,
    sheenRoughness: 0.60,
    sheenColor: 0x993532,
    envMapIntensity: 0.36,
    bumpScale: 28.0,
    bumpStrength: 0.17,
    clearcoatBumpFactor: 0.72,
    roughnessVar: 0.08,
    colorVar: 0.08
  },
  valve: {
    roughness: 0.46,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.34,
    sheen: 0.08,
    sheenRoughness: 0.58,
    sheenColor: 0xf0e8d8,
    envMapIntensity: 0.24,
    bumpScale: 30.0,
    bumpStrength: 0.06,
    clearcoatBumpFactor: 0.4,
    roughnessVar: 0.04,
    colorVar: 0.035
  },
  artery: {
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.58,
    clearcoatRoughness: 0.20,
    sheen: 0.10,
    sheenRoughness: 0.60,
    sheenColor: 0xd47864,
    envMapIntensity: 0.36,
    bumpScale: 24.0,
    bumpStrength: 0.10,
    clearcoatBumpFactor: 0.55,
    roughnessVar: 0.05,
    colorVar: 0.05
  },
  vein: {
    roughness: 0.38,
    metalness: 0.0,
    clearcoat: 0.46,
    clearcoatRoughness: 0.24,
    sheen: 0.10,
    sheenRoughness: 0.62,
    sheenColor: 0x7aaac4,
    envMapIntensity: 0.34,
    bumpScale: 24.0,
    bumpStrength: 0.085,
    clearcoatBumpFactor: 0.48,
    roughnessVar: 0.05,
    colorVar: 0.05
  }
};

export const SELECTION_HIGHLIGHT = {
  selected: { color: 0xd98a1f, intensity: 0.24 },
  hovered: { color: 0xb07424, intensity: 0.15 }
};

const TISSUE_GLSL_HELPERS = /* glsl */ `
varying vec3 vTissuePos;
uniform float uTissueScale;
uniform float uTissueBump;
uniform float uTissueCoatBump;
uniform float uTissueRoughVar;
uniform float uTissueColorVar;

float tissueHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float tissueNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(
      mix(tissueHash(i + vec3(0.0, 0.0, 0.0)), tissueHash(i + vec3(1.0, 0.0, 0.0)), f.x),
      mix(tissueHash(i + vec3(0.0, 1.0, 0.0)), tissueHash(i + vec3(1.0, 1.0, 0.0)), f.x),
      f.y
    ),
    mix(
      mix(tissueHash(i + vec3(0.0, 0.0, 1.0)), tissueHash(i + vec3(1.0, 0.0, 1.0)), f.x),
      mix(tissueHash(i + vec3(0.0, 1.0, 1.0)), tissueHash(i + vec3(1.0, 1.0, 1.0)), f.x),
      f.y
    ),
    f.z
  );
}

float tissueFbm(vec3 p) {
  float a = tissueNoise(p);
  float b = tissueNoise(p * 2.13 + vec3(7.3, 11.7, 5.1));
  return a * 0.65 + b * 0.35;
}
`;

export function tissueProfileFor({ id = '', layer = '', system = null, veinGroup = null } = {}) {
  if (id === 'rv-papillary' || id === 'lv-papillary') return 'papillary';
  if (id === 'eustachian-valve' || id === 'chiari-network' || layer === 'valves') return 'valve';
  if (layer === 'chambers') return 'myocardium';
  const isVein = system === 'veins' || Boolean(veinGroup) || ['pa', 'svc', 'ivc', 'cs', 'gcv', 'mcv', 'piv', 'lspv', 'lipv', 'rspv', 'ripv'].includes(id);
  if (isVein) return 'vein';
  if (layer === 'coronaries' || layer === 'vessels') return 'artery';
  return 'myocardium';
}

export function createTissueMaterial(color, profileName = 'myocardium') {
  const profile = TISSUE_PROFILES[profileName] || TISSUE_PROFILES.myocardium;
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: profile.roughness,
    metalness: profile.metalness,
    clearcoat: profile.clearcoat,
    clearcoatRoughness: profile.clearcoatRoughness,
    sheen: profile.sheen,
    sheenRoughness: profile.sheenRoughness,
    sheenColor: new THREE.Color(profile.sheenColor),
    envMapIntensity: profile.envMapIntensity,
    side: THREE.DoubleSide
  });
  mat.userData.tissueProfile = profileName;
  mat.customProgramCacheKey = () => `cardia-tissue-${profileName}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTissueScale = { value: profile.bumpScale };
    shader.uniforms.uTissueBump = { value: profile.bumpStrength };
    shader.uniforms.uTissueCoatBump = { value: profile.clearcoatBumpFactor };
    shader.uniforms.uTissueRoughVar = { value: profile.roughnessVar };
    shader.uniforms.uTissueColorVar = { value: profile.colorVar };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTissuePos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTissuePos = transformed;');

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${TISSUE_GLSL_HELPERS}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float tTissueMacro = tissueNoise(vTissuePos * (uTissueScale * 0.28));
        float tTissueH = tissueFbm(vTissuePos * uTissueScale);
        diffuseColor.rgb *= 1.0 + (tTissueMacro - 0.5) * uTissueColorVar;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (tTissueH - 0.5) * uTissueRoughVar, 0.14, 0.95);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec3 tTissuePerturb = vec3(0.0);
        {
          vec3 tSigmaX = dFdx(-vViewPosition);
          vec3 tSigmaY = dFdy(-vViewPosition);
          float tPixelScale = max(length(tSigmaX), length(tSigmaY));
          if (tPixelScale > 1e-7) {
            vec3 tSx = tSigmaX / tPixelScale;
            vec3 tSy = tSigmaY / tPixelScale;
            vec3 tR1 = cross(tSy, normal);
            vec3 tR2 = cross(normal, tSx);
            float tDet = dot(tSx, tR1);
            float tFade = smoothstep(0.002, 0.06, abs(tDet));
            if (tFade > 0.0) {
              float tDHdx = dFdx(tTissueH);
              float tDHdy = dFdy(tTissueH);
              vec3 tSurfGrad = (tDHdx * tR1 + tDHdy * tR2) / (tDet * tPixelScale * uTissueScale);
              tTissuePerturb = clamp(tSurfGrad * (uTissueBump * tFade), vec3(-0.32), vec3(0.32));
              normal = normalize(normal - tTissuePerturb);
            }
          }
        }`
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        `#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          clearcoatNormal = normalize(clearcoatNormal - tTissuePerturb * uTissueCoatBump);
        #endif`
      );
  };
  return mat;
}

/**
 * Balanced studio lighting rig with RoomEnvironment IBL and warm golden-amber
 * rim light so sulci, auricles and valve cusps keep clear sculptural depth in
 * both light clinical mode and dark studio mode.
 */
export function createStudioLighting({ scene, camera, renderer }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = envRT.texture;

  const hemi = new THREE.HemisphereLight(0xfff5ec, 0x261515, 0.46);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff6ed, 1.75);
  key.position.set(3.2, 4.8, 5.8);
  scene.add(key);

  const rimWarm = new THREE.DirectionalLight(0xffc370, 1.45);
  rimWarm.position.set(-5.0, 2.6, -3.2);
  scene.add(rimWarm);

  const rimBack = new THREE.DirectionalLight(0xffe0bd, 0.85);
  rimBack.position.set(2.4, 3.6, -5.2);
  scene.add(rimBack);

  const fillCool = new THREE.DirectionalLight(0xc8def4, 0.32);
  fillCool.position.set(-5.2, 1.4, 3.0);
  scene.add(fillCool);

  // Soft camera-attached fill illuminates interior cavities during cutaway inspection
  // without washing out exterior specular relief.
  const headlight = new THREE.PointLight(0xfff4e8, 0.38, 14, 1.5);
  camera.add(headlight);

  function setDark(dark) {
    if (dark) {
      hemi.intensity = 0.24;
      key.intensity = 1.95;
      rimWarm.intensity = 2.05;
      rimBack.intensity = 1.05;
      fillCool.intensity = 0.20;
      headlight.intensity = 0.30;
    } else {
      hemi.intensity = 0.46;
      key.intensity = 1.75;
      rimWarm.intensity = 1.45;
      rimBack.intensity = 0.85;
      fillCool.intensity = 0.32;
      headlight.intensity = 0.38;
    }
  }

  function dispose() {
    scene.environment = null;
    envRT.dispose();
  }

  return { setDark, dispose };
}
