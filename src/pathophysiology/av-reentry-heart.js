// 3D heart of the AV junction station: the atlas with the wave of the selected rhythm on the atria and
// the ventricles, the conduction system and the accessory pathway as lines, and the impulse that runs
// along them. The stage (camera, tools, 2D fallback) is heart-stage.js.
import * as T from 'three';
import { ATLAS_CONDUCTION as C } from '../ecg/ecg-atlas-conduction.js';
import { reentryMapAnimator, reentryMapArt } from './av-reentry-art.js';
import { cyclePhase, runHead } from './av-reentry-model.js';
import { GLOW, VENTRICLES, beatClock, reentryOnAtlas, reentryWalls } from './av-reentry-heart-model.js';
import { NEVER, arrivalAttribute, atlasParts, waveClock, waveMaterial } from './heart-atlas.js';
import { mountHeartStage } from './heart-stage.js';

const ATRIA = ['ra', 'la'], CHAMBERS = ['ra', 'la', 'lv', 'rv'];
const VEINS = new Set(['svc', 'lspv', 'lipv', 'rspv', 'ripv']);
const CORONARY_SINUS = 'cs'; // the only coronary vessel drawn: arteries on the walls would read as conduction lines
const TRUNKS = ['Ascending aorta', 'Pulmonary trunk'];
const RESTING = { atria: 0x86485a, ventricles: 0xa64c48 };
const OVER_PATHWAY = [[0.55, 1, 0.78], [0.03, 0.6, 0.42]]; // front and tail of the wave in muscle excited over an accessory pathway

// Azimuth from anterior, elevation above the transverse plane (degrees), the wall that turns to glass
// and the zoom. The Kent bundle is seen from the left and behind, the Mahaim fibre from the right
// and in front, the AV node from the right through the right atrium.
const KENT_SIDE = [128, 14], MAHAIM_SIDE = [-38, 4], NODE_SIDE = [-62, 8, 'ra', 0.62];
const VIEWS = {
  normal: [18, 12], wpw: KENT_SIDE, 'mahaim-sinus': MAHAIM_SIDE, orthodromic: KENT_SIDE, antidromic: KENT_SIDE, mahaim: MAHAIM_SIDE,
  avnrt: NODE_SIDE, 'avnrt-atypical': NODE_SIDE
};

// Lines of the conduction system: colour at rest, colour of the running impulse, radius. The colours
// are those of the ladder diagram: node fast pathway blue, slow pathway orange, accessory pathway green.
const HIS_PURKINJE = { color: 0xd9b45c, hot: 0xfff4cf };
const LINES = {
  his: { ...HIS_PURKINJE, radius: 0.03 }, rbb: { ...HIS_PURKINJE, radius: 0.019 }, lbb: { ...HIS_PURKINJE, radius: 0.019 },
  fast: { color: 0x3b8be0, hot: 0xdbeeff, radius: 0.027 }, slow: { color: 0xe08a1e, hot: 0xffe6bd, radius: 0.027 },
  kent: { color: 0x12a37c, hot: 0xd8fff2, radius: 0.045 }, mahaim: { color: 0x12a37c, hot: 0xd8fff2, radius: 0.025 }
};
const ACCESSORY = ['kent', 'mahaim'];
/** Side each chamber is seen from: its name is hidden when the camera looks at the other side of the heart. */
const FACES = { ra: [-0.8, 0, 0.6], la: [0.2, 0.2, -1], rv: [-0.2, -0.2, 1], lv: [1, -0.2, 0] };
const TRAIL = 0.38;  // share of a line that glows behind the impulse
const BEHIND = 0.6;  // opacity of a line where a wall hides it
const LINE_VERTEX = `varying float along; varying vec3 facing;
  void main() { along = uv.x; facing = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const LINE_FRAGMENT = `uniform vec3 base, hot; uniform float head, way, strength, alpha; varying float along; varying vec3 facing;
  void main() {
    float behind = (head - along) * way, lit = head < 0. ? 0. : step(0., behind) * (1. - smoothstep(0., ${TRAIL}, behind));
    gl_FragColor = vec4(mix(base * strength * (.6 + .4 * abs(facing.z)), hot, lit), alpha);
    #include <colorspace_fragment>
  }`;
/** Two meshes of one shape: drawn as it is where it is in view, and faintly where a wall hides it. */
function throughWalls(geometry, material) {
  const solid = material(1, {}), hidden = material(BEHIND, { transparent: true, depthWrite: false, depthFunc: T.GreaterDepth });
  return [new T.Mesh(geometry, solid), new T.Mesh(geometry, hidden)];
}

/** A line of the conduction system and the impulse on it. `lines` are its polylines; they conduct together. */
function conductionLine(lines, { color, hot, radius }) {
  const shared = { base: { value: new T.Color(color) }, hot: { value: new T.Color(hot) }, head: { value: -1 }, way: { value: 1 }, strength: { value: 1 } };
  const material = (alpha, extra) => new T.ShaderMaterial({ uniforms: { ...shared, alpha: { value: alpha } }, vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, ...extra });
  const group = new T.Group(), curves = lines.map(line => new T.CatmullRomCurve3(line.map(p => new T.Vector3(...p)), false, 'centripetal'));
  const sparks = curves.map(curve => {
    group.add(...throughWalls(new T.TubeGeometry(curve, 14 * curve.points.length, radius, 8), material));
    const spark = new T.Mesh(new T.SphereGeometry(radius * 2.1, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }));
    spark.renderOrder = 2;
    group.add(spark);
    return spark;
  });
  return {
    group,
    /** Shows or hides the line; a line the rhythm does not use is drawn weaker. */
    use(visible, used) {
      group.visible = visible;
      shared.strength.value = used ? 1 : 0.45;
    },
    /** @param {{ at: number, reverse: boolean } | null} head place of the impulse, or null when none runs */
    run(head) {
      shared.head.value = head ? head.at : -1;
      shared.way.value = head?.reverse ? -1 : 1;
      sparks.forEach((spark, k) => {
        spark.visible = Boolean(head);
        if (head) spark.position.copy(curves[k].getPointAt(head.at));
      });
    }
  };
}

/** The sinus node and the AV node: small bodies, seen through the walls. */
function nodes() {
  const body = (at, radius, color) => throughWalls(new T.SphereGeometry(radius, 18, 14).translate(...at), (opacity, extra) => new T.MeshBasicMaterial({ color, opacity, ...extra }));
  return [...body(C.sa, 0.07, 0xffe0ab), ...body(C.avn, 0.062, 0xe0b04c)];
}

function build(gltf, world) {
  const clocks = { atria: waveClock(), ventricles: waveClock() }, walls = [], muscle = [];
  for (const { id, name, layer, color, geometry } of atlasParts(gltf)) {
    if (layer === 'vessels' && !VEINS.has(id) && !TRUNKS.includes(name)) continue;
    if (layer === 'coronaries' && id !== CORONARY_SINUS) continue;
    const geo = geometry(), atrium = ATRIA.includes(id), ventricle = VENTRICLES.includes(id);
    const mat = atrium ? waveMaterial(RESTING.atria, clocks.atria, GLOW.atria)
      : ventricle ? waveMaterial(RESTING.ventricles, clocks.ventricles, GLOW.ventricles, OVER_PATHWAY)
        : new T.MeshStandardMaterial({ color, roughness: 0.48, side: T.DoubleSide });
    if (atrium || ventricle) muscle.push({ id, geo, arrival: arrivalAttribute(geo) });
    if (CHAMBERS.includes(id)) walls.push({ id, mat });
    world.add(new T.Mesh(geo, mat));
  }
  const mesh = ({ id, geo }) => ({ id, position: geo.attributes.position.array, index: geo.index.array });
  const atria = Object.fromEntries(ATRIA.map(id => [id, muscle.find(part => part.id === id)])), ventricles = muscle.filter(part => VENTRICLES.includes(part.id));
  const heart = reentryWalls({ ra: mesh(atria.ra), la: mesh(atria.la), ventricles: ventricles.map(mesh) });
  const lines = Object.fromEntries(Object.entries(heart.paths).map(([path, list]) => [path, conductionLine(list, LINES[path])]));
  world.add(...Object.values(lines).map(line => line.group), ...nodes());
  const fibre = heart.paths.mahaim[0], anchors = {
    ra: [-1.5, -0.3, 0.3], la: [-0.1, 0.5, -1.05], rv: [-0.15, -0.45, 1.2], lv: [1.15, -0.5, 0.15],
    sa: C.sa, avn: C.avn, his: C.his.at(-1), kent: heart.paths.kent[0][1], mahaim: fibre[fibre.length >> 1],
    fast: heart.paths.fast[0][0], slow: heart.paths.slow[0][0]
  };
  return { clocks, walls, atria, ventricles, heart, lines, points: Object.fromEntries(Object.entries(anchors).map(([key, p]) => [key, new T.Vector3(...p)])) };
}

const halo = 'stroke="#10201d" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round"';
const uses = (rhythm, path) => rhythm.runs.some(run => run.path === path);
function overlay(id, text, model) {
  const rhythm = reentryOnAtlas(model.heart, id);
  const chamber = key => `<g data-at="${key}" data-avr-chamber="${key}"><text y="5" text-anchor="middle" fill="#fff" font-size="16" font-weight="800" ${halo}>${key.toUpperCase()}</text></g>`;
  const name = (key, word, fill, x = 9, y = 4) => `<g data-at="${key}" data-avr-name="${key}"><text x="${x}" y="${y}" text-anchor="${x < 0 ? 'end' : 'start'}" fill="${fill}" font-size="11.5" font-weight="700" ${halo}>${word}</text></g>`;
  return [
    ...['ra', 'la', 'rv', 'lv'].map(chamber),
    // The node and the His bundle lie close together: one name stands above its point, the other below.
    name('sa', 'SA', '#ffe9c4', -9), name('avn', text.map.lens, '#ffe2a0', -8, -7), name('his', 'His', '#ffe2a0', 8, 16),
    ...ACCESSORY.filter(path => uses(rhythm, path)).map(path => name(path, path === 'kent' ? 'Kent' : 'Mahaim', '#d8fff2', 11)),
    ...(uses(rhythm, 'slow') ? [name('fast', text.map.fast, '#a9d3ff'), name('slow', text.map.slow, '#ffcf8c')] : [])
  ].join('');
}

/** Writes a map into the `arrival` attribute of its parts; => the earliest time of the map. */
function writeMap(parts, times, pathway) {
  let first = Infinity;
  parts.forEach(({ arrival }, k) => {
    const out = arrival.array.fill(NEVER);
    times[k].forEach((t, i) => {
      out[4 * i] = t;
      if (pathway) out[4 * i + 1] = pathway[k][i];
      if (t < first) first = t;
    });
    arrival.needsUpdate = true;
  });
  return first;
}

/** Frame function of a rhythm: sets the clocks of the atrial and the ventricular wave and moves the impulses. */
function frame(id, model) {
  const rhythm = reentryOnAtlas(model.heart, id), { cycle } = rhythm, { clocks } = model;
  const first = {
    atria: writeMap(ATRIA.map(key => model.atria[key]), ATRIA.map(key => rhythm.atrial.map.times[key])),
    ventricles: writeMap(model.ventricles, rhythm.ventricular.map.times, rhythm.ventricular.map.pathway)
  };
  const lines = Object.entries(model.lines).map(([path, line]) => {
    const runs = rhythm.runs.filter(run => run.path === path);
    line.use(runs.length > 0 || !ACCESSORY.includes(path), runs.length > 0);
    return { line, runs };
  });
  let shown = NaN;
  return now => {
    if (now === shown) return false;
    shown = now;
    const phase = cyclePhase(rhythm, now);
    clocks.atria.set([beatClock(phase, first.atria, cycle)]);
    clocks.ventricles.set([beatClock(phase, first.ventricles, cycle)]);
    lines.forEach(({ line, runs }) => line.run(runHead(runs, phase, cycle)));
    return true;
  };
}

/**
 * @param {SVGSVGElement} svg the map of the station
 * @param {{ changed?: () => void }} [lab] changed is called when the atlas is built: from then on
 *   timing(id) of the result gives the rhythm on the atlas, and the ECG strip is drawn from it
 */
export function mountAvReentryHeart(svg, { changed } = {}) {
  return mountHeartStage(svg, {
    focus: new T.Vector3(-0.05, 0, 0.05), radius: 7.1,
    timing: (id, model) => reentryOnAtlas(model.heart, id), ready: changed,
    view: id => VIEWS[id],
    clear: wall => (wall === 'none' ? [] : wall === 'both' ? CHAMBERS : [wall]),
    build, overlay, select: frame,
    // The name of a chamber on the far side of the heart would stand on the wrong wall.
    mark(node, { facing }) {
      const side = FACES[node.dataset.avrChamber];
      if (side) node.setAttribute('visibility', facing.dot(new T.Vector3(...side).normalize()) > 0 ? 'visible' : 'hidden');
    },
    flat: { art: reentryMapArt, animator: reentryMapAnimator }
  });
}
