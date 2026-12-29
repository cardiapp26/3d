// 3D heart of the PVC station: the ventricles of the atlas, the twelve sites of origin and the wave
// that leaves the selected one. The stage (camera, tools, 2D fallback) is heart-stage.js.
import * as T from 'three';
import { createModeratorBand } from '../moderator-band.js';
import { VES_REGIONS, vesRegion } from '../eps/ves-loc-model.js';
import { TIMELINE, pvcAxis } from './pvc-sites-model.js';
import { dial, pvcMapArt, pvcMapAnimator } from './pvc-sites-art.js';
import { arrivalAttribute, atlasParts, waveClock, waveMaterial } from './heart-atlas.js';
import { mountHeartStage } from './heart-stage.js';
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
const SINUS = 0, PVC = 1; // activation maps of the wave material

/** Writes the sinus beat into the `arrival` attribute; returns the function that writes the PVC from a site. */
function activation(tissue, sites) {
  const meshes = tissue.map(({geo}) => ({position:geo.attributes.position.array, index:geo.index.array}));
  const cells = tissueCells(meshes);
  for (const {geo} of tissue) arrivalAttribute(geo);
  // The last muscle is reached after `duration` ms.
  function setArrival(map, foci, duration) {
    const ways = arrivals(cells,meshes,foci.map(p => p.toArray()));
    let last = 0;
    for (const way of ways) for (const d of way) if (d < Infinity) last = Math.max(last,d);
    tissue.forEach(({geo},k) => {
      const a = geo.attributes.arrival;
      ways[k].forEach((d,i) => a.setComponent(i,map,duration*Math.min(1,d/last)));
      a.needsUpdate = true;
    });
  }
  setArrival(SINUS,[sites.fascicle,sites.moderator,v(.13,-.24,.38)],90);
  return id => setArrival(PVC,[sites[id]],vesRegion(id).width);
}

/** Adds the ventricles of the atlas to a scene; `activate` writes the arrival times of the PVC from a site. */
export function buildVentricles(gltf, world, wave = waveClock(), recovery = false) {
  const parts = atlasParts(gltf).filter(({id,layer,name}) => id !== 'la' && id !== 'ra' && (layer !== 'vessels' || ['Ascending aorta','Pulmonary trunk'].includes(name)));
  // Endpoints sampled from heart.js measured RBB, atlas SHA256 05f373a2…
  // His and posterior fascicle targets above use the same scene's tract paths.
  const band = createModeratorBand({
    septal: v(.372,-.722,.690), papillary: v(.203,-.942,1.205), rvCenter: v(-.085,-.155,.635)
  });
  const tissue = [];
  for (const {id,color,geometry} of [...parts, {id:'moderator-band', geometry:() => band.geometry}]) {
    const geo = geometry(), wall = muscle.has(id);
    // Arrival times are interpolated across the actual ventricular triangles.
    const mat = wall ? waveMaterial(0xa64c48,wave,recovery ? [5,25,200,240] : undefined,null,recovery) : new T.MeshStandardMaterial({color, roughness:.48, side:T.DoubleSide});
    if (wall) tissue.push({geo,id,mat});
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
  return {sites,tissue,wave,activate:activation(tissue,sites)};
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

function overlay(current, text) {
  return dial('',pvcAxis(current)) + VES_REGIONS.map(({id}) => `<path stroke="#fff" data-line="${id}"/>`).join('') +
    [...VES_REGIONS].sort((a,b)=> Number(a.id===current)-Number(b.id===current)).map(({id,number}) => {
      const on = id===current;
      return `<g class="rl-site" data-rl-site="${id}" data-at="${id}"><title>${text.cases[id][2]}</title>
        ${on ? '<circle data-pulse fill="none" stroke="#ffdf86" stroke-width="3" pointer-events="none"/>' : ''}
        <circle r="${on?14:11}" fill="${on?'#006d65':'#fff9ec'}" stroke="${on?'white':'#283b36'}" stroke-width="2"/>
        <text text-anchor="middle" y="4.6" font-weight="800" font-size="13" fill="${on?'white':'#18352e'}">${number}</text></g>`;
    }).join('');
}

/** Frame function of a PVC: sets the clocks of the sinus beat and of the PVC, and the ring round its site. */
function pvcFrame(id, {wave}, svg) {
  const rings = svg.querySelector('[data-pulse]'), vector = svg.querySelector('[data-pvc-vector]'), width = vesRegion(id).width;
  let shown = [];
  return ms => {
    const pvc = ms-TIMELINE.pvc, sinus = Math.max(-1000,...TIMELINE.sinus.filter(t=>t<=ms).map(t=>ms-t));
    const age = pvc>=0 && pvc<width+160 ? pvc : null, s = sinus<250 ? sinus : null;
    if (shown[0]===s && shown[1]===age) return false;
    shown = [s,age];
    wave.set({[SINUS]:s ?? undefined, [PVC]:age ?? undefined});
    const f = (age ?? -1)/width;
    rings.setAttribute('r',age===null?0:16+24*Math.min(1,f));
    rings.setAttribute('opacity',age===null?0:Math.max(0,1-f));
    vector.setAttribute('opacity',age!==null && f<1?'1':'.55');
    return true;
  };
}

export function mountPvcHeart(svg) {
  let current;
  return mountHeartStage(svg, {
    frontalVector:true, focus, radius: 6.7, apart: true, keepOut: [66,330,78],
    view: id => views[id],
    clear: wall => (wall === 'both' ? ['lv','rv'] : wall === 'none' ? [] : [wall]),
    build(gltf, world) {
      const model = buildVentricles(gltf,world);
      return {...model, points: model.sites, walls: model.tissue.filter(({id}) => id === 'lv' || id === 'rv')};
    },
    overlay(id, text) { current = id; return overlay(id,text); },
    mark(node, {key,far,transparent}) {
      node.setAttribute('opacity',far && key!==current && !transparent ? '.66' : '1');
      node.querySelector('circle:last-of-type').setAttribute('stroke-dasharray',far ? '3 2' : 'none');
    },
    select(id, model, stageSvg) {
      model.activate(id);
      return pvcFrame(id,model,stageSvg);
    },
    flat: {art: pvcMapArt, animator: pvcMapAnimator}
  });
}
