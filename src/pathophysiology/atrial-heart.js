import { laaOrifice } from '../la-landmarks.js';
// 3D heart of the atrial rhythm station: the atria of the atlas with their veins, the wave of the
// selected rhythm, the circuit round its annulus and the foci. The ventricles turn to glass when the
// view is from their side. The stage (camera, tools, 2D fallback) is heart-stage.js.
import * as T from 'three';
import { ATLAS_CONDUCTION } from '../ecg/ecg-atlas-conduction.js';
import { loopBeats } from './activation-mesh.js';
import { WINDOW_MS } from './rhythm-ecg.js';
import { CIRCUITS, atrialRhythm, frontAngle } from './atrial-rhythms-model.js';
import { atrialMapAnimator, atrialMapArt, fociFrame, focusMark, focusNumbers } from './atrial-rhythms-art.js';
import { NEVER, RINGS, atrialMaps, atrialSpread, atrialTissue, ringPoint3d } from './atrial-heart-model.js';
import { arrivalAttribute, atlasParts, turnPhase, waveClock, waveMaterial } from './heart-atlas.js';
import { mountHeartStage } from './heart-stage.js';

const ATRIA = ['ra', 'la'];
const VEINS = new Set(['svc', 'lspv', 'lipv', 'rspv', 'ripv', 'cs']); // drawn solid in every view
const TRUNKS = ['Ascending aorta', 'Pulmonary trunk'];
const GLASS = 'ventricles'; // everything else: it hides the annuli from the ventricular side

// Azimuth from anterior and elevation above the transverse plane (degrees). An annulus is seen en
// face from its ventricle, in LAO with caudal tilt; there the ventricles are glass.
const VIEWS = {
  sinus: [-115, 18],
  'typical-ccw': [56, -20, GLASS], 'typical-cw': [56, -20, GLASS],
  'mitral-ccw': [46, -20, GLASS], 'mitral-cw': [46, -20, GLASS],
  'at-crista': [-110, 8], 'at-csos': [-165, -28], 'at-rspv': [178, 12], 'at-lspv': [165, 12],
  mat: [-170, 8]
};
/** Where the names stand, in the frame of heart.js. */
const ANCHORS = {
  ra: [-1.5, -0.25, -0.15], la: [-0.2, 0.35, -1], svc: [-1.09, 1.72, -0.2], ivc: [-1.2, -1.22, -0.3],
  tv: RINGS.tricuspid.centre, mv: RINGS.mitral.centre, cti: ringPoint3d(RINGS.tricuspid, 180, 0.7), cs: [0.2, -0.68, -1.04],
  lspv: [0.85, 0.95, -1.05], lipv: [0.55, 0.08, -1.42], rspv: [-1.3, 0.82, -1.1], ripv: [-0.62, 0.22, -1.36],
  his: ATLAS_CONDUCTION.avn
};
/** Side a name is read from: it is hidden when the camera looks at the other side of the heart. */
const BACK = [0, 0, -1];
const FACES = {
  tv: RINGS.tricuspid.normal, his: RINGS.tricuspid.normal, cti: RINGS.tricuspid.normal, mv: RINGS.mitral.normal,
  cs: [0.1, -0.6, -0.8], lspv: BACK, lipv: BACK, rspv: BACK, ripv: BACK
};
const GLOW = [2, 12, 18, 66]; // the atria are activated in about 100 ms: a short tail keeps the front apart from it
const RESTING = 0x86485a;      // excitable muscle, as in the legend of the map
const NAMES = [['ra', 'RA', true], ['la', 'LA', true], ['svc', 'SVC'], ['ivc', 'IVC'], ['tv', 'TV'], ['mv', 'MV'], ['cti', 'CTI'], ['cs'], ['lspv', 'LSPV'], ['lipv', 'LIPV'], ['rspv', 'RSPV'], ['ripv', 'RIPV']];

const RING_LIFT = 0.07; // the drawn path lies this far on the ventricular side of the annulus
const UP = new T.Vector3(0, 1, 0);

/** Path of a circuit: a ring along the annulus, arrowheads and the head of the front. */
function circuitRing(name, seeds) {
  const normal = new T.Vector3(...RINGS[name].normal).normalize(), count = seeds.length;
  let path = seeds.map(seed => new T.Vector3(...seed.at));
  // The annulus has fewer vertices than seeds: smooth the steps away.
  for (let pass = 0; pass < 2; pass++) {
    path = path.map((_, i) => [-2, -1, 0, 1, 2].reduce((sum, d) => sum.add(path[(i + d + count) % count]), new T.Vector3()).multiplyScalar(0.2));
  }
  path.forEach(p => p.addScaledVector(normal, RING_LIFT));
  const at = degrees => {
    const f = ((((degrees % 360) + 360) % 360) * count) / 360, i = Math.floor(f);
    return path[i % count].clone().lerp(path[(i + 1) % count], f - i);
  };
  const group = new T.Group(), white = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path, true), 144, 0.012, 6, true), white));
  const cones = Array.from({ length: 6 }, (_, k) => {
    const angle = 30 + 60 * k, cone = new T.Mesh(new T.ConeGeometry(0.05, 0.14, 14), white);
    cone.position.copy(at(angle));
    cone.userData.ccw = at(angle - 4).sub(at(angle + 4)).normalize(); // a counterclockwise front runs to smaller angles
    group.add(cone);
    return cone;
  });
  const head = new T.Mesh(new T.SphereGeometry(0.055, 16, 12), new T.MeshBasicMaterial({ color: 0xfff3b8 }));
  group.add(head);
  group.visible = false;
  return {
    group, head, at,
    point(direction) { cones.forEach(cone => cone.quaternion.setFromUnitVectors(UP, cone.userData.ccw.clone().multiplyScalar(direction === 'cw' ? -1 : 1))); }
  };
}

function build(gltf, world) {
  const wave = waveClock(), walls = [], atria = {};
  for (const { id, name, layer, color, geometry } of atlasParts(gltf)) {
    if (layer === 'vessels' && !VEINS.has(id) && !TRUNKS.includes(name)) continue;
    const geo = geometry(), muscle = ATRIA.includes(id);
    const mat = muscle ? waveMaterial(RESTING, wave, GLOW) : new T.MeshStandardMaterial({ color, roughness: 0.48, side: T.DoubleSide });
    if (muscle) atria[id] = geo;
    else if (!VEINS.has(id)) walls.push({ id: GLASS, mat });
    world.add(new T.Mesh(geo, mat));
  }
  ATRIA.forEach(id => arrivalAttribute(atria[id]));
  const tissue = atrialTissue(Object.fromEntries(ATRIA.map(id => [id, { position: atria[id].attributes.position.array, index: atria[id].index.array }])));
  const rings = Object.fromEntries(Object.keys(RINGS).map(name => [name, circuitRing(name, tissue.rings[name])]));
  Object.values(rings).forEach(ring => world.add(ring.group));
  const points = Object.fromEntries([
    ...Object.entries(ANCHORS).map(([key, p]) => [key, new T.Vector3(...p)]),
    ...Object.entries(tissue.foci).map(([site, focus]) => [`focus-${site}`, new T.Vector3(...focus.at)])
  ]);
  return { wave, walls, atria, tissue, rings, points };
}

const halo = 'stroke="#10201d" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round"';
function overlay(id, text) {
  const rhythm = atrialRhythm(id), foci = rhythm.kind === 'focus' ? Object.entries(focusNumbers(rhythm)) : [];
  const name = ([key, word = text.map[key], big]) => `<g data-at="${key}"><text y="4" text-anchor="middle" fill="${big ? '#fff' : '#fbeedd'}" font-size="${big ? 16 : 11.5}" font-weight="${big ? 800 : 650}" ${halo}>${word}</text></g>`;
  return `${NAMES.map(name).join('')}
    <g data-at="his"><circle data-atr-his r="5" fill="#ffd166" stroke="#3a2230" stroke-width="1.4"/><text x="11" y="4" fill="#fbeedd" font-size="11.5" font-weight="650" ${halo}>His</text></g>
    ${foci.map(([site, word]) => focusMark(site, word, `data-at="focus-${site}"`)).join('')}`;
}

/** Writes the maps of a rhythm into the `arrival` attribute of the atria. */
function writeMaps(atria, { period, maps }) {
  for (const id of ATRIA) {
    const arrival = atria[id].attributes.arrival, out = arrival.array;
    out.fill(NEVER);
    maps.forEach((map, k) => map[id].forEach((t, i) => {
      if (!period) { out[4 * i + k] = t; return; }
      [out[4 * i], out[4 * i + 1]] = t < NEVER ? turnPhase(t, period) : [0, 0];
    }));
    arrival.needsUpdate = true;
  }
}

/** Frame function of a rhythm: sets the clocks of its waves, the head of the circuit, the foci and the His mark. */
function frame(id, model, svg) {
  const rhythm = atrialRhythm(id), maps = atrialMaps(model.tissue, id), { wave, rings } = model, ring = rings[rhythm.circuit];
  writeMaps(model.atria, maps);
  wave.period.value = maps.period;
  Object.values(rings).forEach(other => { other.group.visible = other === ring; });
  ring?.point(rhythm.direction);
  const beats = loopBeats(maps.beats, WINDOW_MS), ripple = fociFrame(svg, loopBeats(rhythm.beats, WINDOW_MS)), his = svg.querySelector('[data-atr-his]');
  let shown = NaN;
  return now => {
    if (now === shown) return false;
    shown = now;
    if (ring) {
      wave.set([now]);
      ring.head.position.copy(ring.at(frontAngle(CIRCUITS[rhythm.circuit], now, rhythm.cycle, rhythm.direction).angle));
    } else {
      wave.set(maps.maps.map((_, k) => { const beat = beats.findLast(b => b.map === k && b.t <= now); return beat && now - beat.t; }));
      ripple(now);
    }
    const toHis = rhythm.ventricular.some(v => now > v - 60 && now < v + 20);
    his.setAttribute('fill', toHis ? '#ffffff' : '#ffd166');
    his.setAttribute('r', toHis ? '7.5' : '5');
    return true;
  };
}

export function mountAtrialHeart(svg) {
  return mountHeartStage(svg, {
    focus: new T.Vector3(-0.3, 0.1, -0.3), radius: 6.9, glass: 0.05,
    view: id => VIEWS[id],
    clear: wall => (wall === 'none' ? [] : [GLASS]),
    build, overlay, select: frame,
    mark(node, { key, facing }) {
      const side = FACES[key];
      node.setAttribute('visibility', !side || facing.dot(new T.Vector3(...side).normalize()) > -0.1 ? 'visible' : 'hidden');
    },
    flat: { art: atrialMapArt, animator: atrialMapAnimator }
  });
}

// PAC teaching sites on the chamber meshes. Follow the anterior pouch landmark
// used in bachmann.js, then snap to a vertex so the marker and wave agree.
function appendageSite(position){
  const points=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i));
  const upper=points.sort((a,b)=>b.y-a.y).slice(0,Math.ceil(points.length*.45));
  const pouch=upper.sort((a,b)=>b.z-a.z).slice(0,Math.ceil(upper.length*.08));
  const centre=pouch.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(pouch.length);
  return pouch.reduce((a,b)=>a.distanceToSquared(centre)<b.distanceToSquared(centre)?a:b);
}

export function mountPacHeart(svg,flat){
  const views={raa:[-42,21,GLASS,1.02],rspv:[-166,14,undefined,.87],septum:[-72,10,'septum',.98],
    ripv:[-157,-10,GLASS,.9],lspv:[165,12,undefined,.92],lipv:[155,-10,GLASS,.9],
    laa:[70,24,GLASS,.95],crista:[-110,8,GLASS,.95],csos:[-165,-28,'septum',.94]};
  return mountHeartStage(svg,{
    frontalVector:true, focus:new T.Vector3(-.46,.4,-.32),radius:6.3,glass:.17,
    view:id=>views[id],
    clear:wall=>wall==='none'?[]:wall==='septum'?[GLASS,'ra']:[GLASS],
    build(gltf,world){
      const model=build(gltf,world);
      const {tissue,points}=model;
      points.raa=appendageSite(model.atria.ra.attributes.position);
      for(const site of ['rspv','lspv','csos','crista']) points[site]=points['focus-'+site];
      const pos=model.atria.la.attributes.position;
      const vertices=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
      const snap=target=>vertices.reduce((a,b)=>a.distanceToSquared(target)<b.distanceToSquared(target)?a:b);
      // Approximate inferior ostia on atrial tissue, proximal to the vein labels.
      points.ripv=snap(new T.Vector3(-.64,.12,-1.18));
      points.lipv=snap(new T.Vector3(.43,.12,-1.16));
      points.laa=snap(laaOrifice(vertices)?.tip ?? new T.Vector3(.85,.45,.5));
      points.septum=new T.Vector3(...tissue.bridges.fossa.ra.at);
      world.traverse(o=>{
        if(o.geometry===model.atria.ra)model.walls.push({id:'ra',mat:o.material});
      });
      return model;
    },
    overlay:(id,label)=>`<g data-at="${id}"><circle r="12" stroke="white" fill="none" stroke-width="2"/><circle r="5" fill="#ffcd49" stroke="#502509"/><text y="-20" text-anchor="middle" font-size="16" font-weight="700" fill="white" ${halo}>${label}</text></g>`,
    select(id,{points,atria,tissue,wave}){
      if(!tissue.maps.has(id)){
        const map=atrialSpread(tissue,['rspv','ripv','lspv','lipv','laa'].includes(id)?'la':'ra',points[id].toArray());
        // Normalize the two atria together to the illustrative 110 ms P′ window.
        let end=0;
        for(const times of Object.values(map))for(const ms of times)if(ms<NEVER)end=Math.max(end,ms);
        for(const times of Object.values(map))times.forEach((ms,j)=>{if(ms<NEVER)times[j]=ms*110/end;});
        tissue.maps.set(id,map);
      }
      writeMaps(atria,{period:0,maps:[tissue.maps.get(id)]});
      return ms=>{wave.set([ms]);return true;};
    },
    flat
  });
}
