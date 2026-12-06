import * as THREE from 'three';
import { TAVI_CUSP_AZIMUTHS_DEG } from './tavi-data.js';
import { createTissueMaterial } from '../../heart-materials.js';

const TAU = Math.PI * 2;
const RCC = THREE.MathUtils.degToRad(TAVI_CUSP_AZIMUTHS_DEG.RCC);
const LCC = THREE.MathUtils.degToRad(TAVI_CUSP_AZIMUTHS_DEG.LCC);
const STJ = 21;
const WALL = 1.45;
const smoothstep = (u) => u * u * (3 - 2 * u);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function rootRadiusAt(y, theta) {
  const ellipse = 0.52 * Math.cos(2 * (theta - 0.25));
  if (y < 0) return 12.2 + ellipse + 1.6 * smoothstep(clamp01(-y / 18));
  if (y > STJ) return 13.1 + ellipse * 0.35 + 1.9 * smoothstep(clamp01((y - STJ) / 19));
  const level = y / STJ;
  const sinus = Math.sin(Math.PI * level) ** 1.4;
  const lobe = 0.5 + 0.5 * Math.cos(3 * (theta - RCC));
  return 12.2 + ellipse * (1 - 0.65 * level) + 0.9 * smoothstep(level) + sinus * (1.65 + 3.65 * lobe);
}

function wallPoint(theta, y, offset = 0) {
  const radius = rootRadiusAt(y, theta) + offset;
  return [radius * Math.cos(theta), y, radius * Math.sin(theta)];
}

function geometry(positions, indices, dynamic = false) {
  const mesh = new THREE.BufferGeometry();
  const attribute = new THREE.Float32BufferAttribute(positions, 3);
  if (dynamic) attribute.setUsage(THREE.DynamicDrawUsage);
  mesh.setAttribute('position', attribute);
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

function addQuad(indices, a, b, c, d) {
  indices.push(a, b, c, c, b, d);
}

function strip(group, rows, material, closed = false) {
  const positions = rows.flat(2);
  const indices = [];
  const steps = rows[0].length;
  for (let row = 0; row < rows.length - 1; row++) {
    for (let j = 0; j < steps - Number(!closed); j++) {
      const k = (j + 1) % steps;
      addQuad(indices, row * steps + j, row * steps + k, (row + 1) * steps + j, (row + 1) * steps + k);
    }
  }
  group.add(new THREE.Mesh(geometry(positions, indices), material));
}

function softTissue(color, scale = 0.84, relief = 0.16, variation = 0.46) {
  const tissue = createTissueMaterial(color, 'artery');
  tissue.clearcoat = 0.14;
  tissue.clearcoatRoughness = 0.45;
  tissue.roughness = 0.57;
  const compile = tissue.onBeforeCompile;
  tissue.onBeforeCompile = (shader) => {
    compile(shader);
    shader.uniforms.uTissueScale.value = scale;
    shader.uniforms.uTissueBump.value = relief;
    shader.uniforms.uTissueColorVar.value = variation;
    shader.uniforms.uTissueRoughVar.value = 0.19;
    shader.fragmentShader = shader.fragmentShader.replaceAll(
      'vTissuePos *',
      '(vTissuePos * vec3(0.84, 1.7, 0.84)) *'
    );
  };
  tissue.customProgramCacheKey = () => 'tavi-millimetre-tissue';
  return tissue;
}

function axisSamples(min, max, divisions, boundaries) {
  return [...new Set([
    ...Array.from({ length: divisions + 1 }, (_, i) => min + ((max - min) * i) / divisions),
    ...boundaries
  ])].sort((a, b) => a - b);
}

function ostium(theta, y, width, height) {
  const halfAngle = width / rootRadiusAt(y, theta);
  return {
    theta, y, width, height, halfAngle,
    left: theta - halfAngle * 1.22, right: theta + halfAngle * 1.22,
    bottom: y - height * 1.22, top: y + height * 1.22
  };
}

function addCoronary(root, port, angles, levels, intima, adventitia, riskLevel, isLca) {
  const { theta, y, width, height, halfAngle, left, right, bottom, top } = port;
  const horizontal = angles.filter((angle) => angle >= left && angle <= right);
  const vertical = levels.filter((level) => level > bottom && level < top);
  const contour = [
    ...horizontal.map((angle) => [angle, bottom]),
    ...vertical.map((level) => [right, level]),
    ...horizontal.slice().reverse().map((angle) => [angle, top]),
    ...vertical.slice().reverse().map((level) => [left, level])
  ];
  const profiles = contour.map(([angle, level]) => {
    const bearing = Math.atan2((level - y) / (height * 1.22), (angle - theta) / (halfAngle * 1.22));
    return { angle, level, u: Math.cos(bearing), v: Math.sin(bearing) };
  });
  const ring = (mapper) => profiles.map(mapper);
  const mouth = (offset, dilation = 1) => ring(({ u, v }) => wallPoint(theta + u * halfAngle * dilation, y + v * height * dilation, offset));
  const perimeter = (offset) => ring(({ angle, level }) => wallPoint(angle, level, offset));
  strip(root, [perimeter(0), mouth(0)], intima, true);
  strip(root, [perimeter(WALL), mouth(WALL, 1.18)], adventitia, true);

  const turn = isLca ? -1 : 1;
  const branch = (distance, dilation) => ring(({ u, v }) => {
    const swing = turn * 0.018 * distance;
    const angle = theta + swing + u * halfAngle * dilation;
    const radius = rootRadiusAt(y, theta) + distance;
    const drop = distance * (0.08 + 0.017 * distance);
    return [radius * Math.cos(angle), y - drop + v * height * dilation, radius * Math.sin(angle)];
  });
  const inner = softTissue('#4b1522');
  const outer = softTissue('#ae5556');
  const rim = softTissue(isLca && riskLevel === 'high' ? '#dc6775' : '#ad5260');
  strip(root, [mouth(0), mouth(0.44, 0.96)], rim, true);
  strip(root, [mouth(0.44, 0.96), branch(2.3, 0.91), branch(5, 0.77), branch(9, 0.65), branch(15, 0.56)], inner, true);
  strip(root, [mouth(WALL, 1.18), branch(2.3, 1.18), branch(5, 1.01), branch(9, 0.88), branch(15, 0.76)], outer, true);
  strip(root, [branch(15, 0.56), branch(15, 0.76)], rim, true);
}

export function buildAorticRootShell(cutOpen, lcaHeightMm, riskLevel, { yMax = 40 } = {}) {
  const root = new THREE.Group();
  const start = cutOpen ? Math.PI * 0.72 : Math.PI * 0.68;
  const end = cutOpen ? Math.PI * 2.28 : start + TAU;
  const minY = -18;
  const leftHeight = Number.isFinite(lcaHeightMm) ? lcaHeightMm : 11.5;
  const ports = [ostium(LCC, leftHeight, 2.25, 1.84), ostium(RCC + TAU, 14.2, 1.9, 1.58)];
  const maxY = Math.max(yMax, ...ports.map(({ top }) => top + 0.35));
  const angles = axisSamples(start, end, 100, ports.flatMap(({ left, right }) => [left, right]));
  const levels = axisSamples(minY, maxY, 92, ports.flatMap(({ bottom, top }) => [bottom, top]));
  const intima = softTissue('#743037', 0.93, 0.13, 0.36);
  const adventitia = softTissue('#995359', 0.64, 0.22, 0.62);
  const section = softTissue('#bf8179', 1.16, 0.16, 0.48);
  const indices = [];
  const stride = angles.length;
  for (let i = 0; i < levels.length - 1; i++) {
    const y = (levels[i] + levels[i + 1]) / 2;
    for (let j = 0; j < stride - 1; j++) {
      const theta = (angles[j] + angles[j + 1]) / 2;
      if (ports.some((port) => theta > port.left && theta < port.right && y > port.bottom && y < port.top)) continue;
      const a = i * stride + j;
      addQuad(indices, a, a + stride, a + 1, a + stride + 1);
    }
  }

  [0, WALL].forEach((offset, layer) => {
    const vertices = levels.flatMap((y) => angles.flatMap((theta) => wallPoint(theta, y, offset)));
    root.add(new THREE.Mesh(geometry(vertices, indices), layer ? adventitia : intima));
  });
  for (const y of [minY, maxY]) {
    strip(root, [angles.map((theta) => wallPoint(theta, y)), angles.map((theta) => wallPoint(theta, y, WALL))], section);
  }
  if (cutOpen) {
    for (const theta of [start, end]) {
      strip(root, [levels.map((y) => wallPoint(theta, y)), levels.map((y) => wallPoint(theta, y, WALL))], section);
    }
  }
  // The basal ring is a measurement plane, distinct from the scalloped cusp insertion.
  const basalRing = angles.map((theta) => new THREE.Vector3(...wallPoint(theta, 0, -0.13)));
  root.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(basalRing), 96, 0.13, 6, false),
    new THREE.MeshStandardMaterial({ color: '#62a6ad', roughness: 0.67, emissive: '#1f3d42' })
  ));
  ports.forEach((port, index) => addCoronary(root, port, angles, levels, intima, adventitia, riskLevel, index === 0));
  return root;
}

function cuspSectors(morphologyId) {
  if (morphologyId === 'bicuspid-0') return [[RCC - Math.PI / 3, Math.PI], [RCC + Math.PI * 2 / 3, Math.PI]];
  if (morphologyId === 'bicuspid-1') {
    return [[LCC - Math.PI / 3, TAU * 2 / 3, 0.5], [RCC + Math.PI / 3, TAU / 3]];
  }
  return Array.from({ length: 3 }, (_, i) => [RCC - Math.PI / 3 + i * TAU / 3, TAU / 3]);
}

function cuspPoint(sector, u, v, opening, target) {
  const [start, span] = sector;
  const theta = start + span * u;
  const midCusp = Math.sin(Math.PI * u);
  const commissureY = 10.3;
  const attachmentY = commissureY * (1 - midCusp ** 0.84);
  const attachmentR = rootRadiusAt(attachmentY, theta) - 0.07;
  const tipDepth = Math.min(1, midCusp * (span > Math.PI ? 1.18 : 1.46));
  const closedTipR = THREE.MathUtils.lerp(attachmentR, 0.52, tipDepth);
  const openTipR = rootRadiusAt(commissureY + 1.35 * midCusp, theta) - 0.95 * midCusp;
  const tipR = THREE.MathUtils.lerp(closedTipR, openTipR, opening);
  const tipY = commissureY - 2.3 * midCusp + 3.65 * opening * midCusp;
  const belly = Math.sin(Math.PI * v) * midCusp;
  // Convex sinus-facing belly, with the complete basal attachment fixed throughout the cycle.
  const bow = 1.85 * (1 - opening) * belly;
  const radius = Math.min(
    rootRadiusAt(THREE.MathUtils.lerp(attachmentY, tipY, v), theta) - 0.06,
    THREE.MathUtils.lerp(attachmentR, tipR, v) + bow
  );
  return target.set(
    Math.cos(theta) * radius,
    THREE.MathUtils.lerp(attachmentY, tipY, v) - 1.45 * belly * (1 - opening),
    Math.sin(theta) * radius
  );
}

// Overlapping low plaques extend from the hinge into the leaflet belly. The fused
// cusp has an additional elongated calcified ridge along its seam.
function plaqueProfile(u, v, sector, index) {
  const deposits = [
    [0.28 + 0.045 * index, 0.24, 0.12, 0.18, 0.59],
    [0.38 + 0.025 * index, 0.31, 0.105, 0.15, 0.45],
    [0.49 + 0.038 * index, 0.36, 0.11, 0.14, 0.62],
    [0.63 - 0.055 * index, 0.48, 0.073, 0.16, 0.39],
    [0.70 - 0.022 * index, 0.24 + 0.08 * index, 0.067, 0.14, 0.46],
    [0.77 - 0.052 * index, 0.32 + 0.07 * index, 0.052, 0.09, 0.32],
  ];
  if (sector[2] != null) deposits.push(
    [sector[2], 0.44, 0.031, 0.38, 0.93],
    [sector[2] + 0.018, 0.57, 0.037, 0.24, 0.69]
  );
  const grain = Math.sin(120 * u + 25 * v + index * 1.7) * Math.sin(86 * v - 20 * u);
  let height = 0;
  for (const [x, y, width, length, depth] of deposits) {
    const falloff = 1 - Math.hypot((u - x) / width, (v - y) / length) + 0.18 * grain;
    height = Math.max(height, depth * smoothstep(clamp01(falloff * 1.65)));
  }
  return height * smoothstep(clamp01(v * 15));
}

export function buildNativeLeaflets(morphologyId, pinning) {
  const group = new THREE.Group();
  const leaflet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, side: THREE.DoubleSide });
  const mineral = new THREE.Color('#ddcbae');
  const margin = new THREE.Color();
  const fibrousBase = new THREE.Color('#a77160');
  const freeMargin = new THREE.Color('#d9ba96');
  const point = new THREE.Vector3();
  const uv = [];
  const indices = [];
  const along = 48;
  const across = 24;
  for (let i = 0; i <= across; i++) {
    for (let j = 0; j <= along; j++) {
      const u = j / along;
      const v = i / across;
      uv.push([u, v]);
      if (i < across && j < along) {
        const a = i * (along + 1) + j;
        addQuad(indices, a, a + 1, a + along + 1, a + along + 2);
      }
    }
  }

  const movers = cuspSectors(morphologyId).map((sector, index) => {
    const mesh = geometry(new Float32Array(uv.length * 3), indices, true);
    const profile = uv.map(([u, v]) => plaqueProfile(u, v, sector, index));
    const colors = uv.flatMap(([u, v], i) => {
      const tissue = Math.min(1, 0.10 + v * 0.82 + Math.sin(u * 52 + 4 * v) * 0.08);
      const fleck = Math.sin(u * 283 + v * 143) * Math.cos(v * 131 - u * 82);
      margin.copy(fibrousBase).lerp(freeMargin, tissue)
        .lerp(mineral, smoothstep(clamp01(profile[i] * 4.7)))
        .multiplyScalar(1 + fleck * (0.035 + profile[i] * 0.20));
      return [margin.r, margin.g, margin.b];
    });
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const cusp = new THREE.Mesh(mesh, leaflet);
    cusp.frustumCulled = false;
    group.add(cusp);
    let previous = -1;
    return (systole, damping) => {
      const stiffness = sector[2] != null ? 0.37 : 0.52;
      const biasedOpening = pinning * 0.97;
      const opening = biasedOpening + (1 - biasedOpening) * systole * damping * stiffness;
      if (Math.abs(opening - previous) < 0.001) return;
      previous = opening;
      const positions = mesh.attributes.position;
      uv.forEach(([u, v], i) => {
        cuspPoint(sector, u, v, opening, point);
        positions.setXYZ(i, point.x, point.y, point.z);
      });
      mesh.computeVertexNormals();
      const normals = mesh.attributes.normal;
      profile.forEach((depth, i) => {
        if (depth === 0) return;
        positions.setXYZ(
          i,
          positions.getX(i) - normals.getX(i) * depth,
          positions.getY(i) - normals.getY(i) * depth,
          positions.getZ(i) - normals.getZ(i) * depth
        );
      });
      positions.needsUpdate = true;
      mesh.computeVertexNormals();
    };
  });

  for (const move of movers) move(0, 1);
  return { group, movers };
}
