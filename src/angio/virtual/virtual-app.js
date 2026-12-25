// Virtual coronary page: state and wiring of the 3D view, the cine, the toolbar and the lesion
// control. The page state is an immutable object replaced on each change; the URL hash mirrors it.

import { buildCarmSvg } from '../carm-model.js';
import { STANDARD_ANGIO_VIEWS } from '../angio-data.js';
import { injectionSeconds } from '../fluoroscopy-sim.js';
import { generateCoronaryTree, referenceCoronaryTree, allVessels } from './virtual-generator.js';
import { randomSeed } from './virtual-rng.js';
import { decodeVirtualHash, encodeVirtualHash } from './virtual-url.js';
import { clampAngles, dragAngles, angleLabel } from './virtual-camera.js';
import { makeLesion, upsertLesion, removeLesion, toRendererLesion, keepLesionsIn, availableTypes } from './virtual-lesions.js';
import { lesionReadouts } from './virtual-readout.js';
import { mainVesselTrees, MAIN_VESSEL_IDS } from './virtual-segments.js';
import { createVirtualScene } from './virtual-scene.js';
import { createCine } from './virtual-cine.js';
import { gizmoSvg } from './virtual-gizmo.js';
import { toolbarHtml, viewsHtml, anatomyHtml, bindControls } from './virtual-controls.js';
import { lesionFormHtml, lesionListHtml, bindLesionPanel } from './virtual-lesion-panel.js';
import { textOf } from './virtual-text.js';
import { layoutHtml } from './virtual-layout.js';

const DEFAULT_DRAFT = Object.freeze({ vesselId: 'pLAD', posFraction: 0.5, pct: 75, type: 'concentric' });
const STATUS_MS = 2200;

const treeFor = (seed, reference) => (reference ? referenceCoronaryTree() : generateCoronaryTree(seed));

function initialState(lang) {
  const url = decodeVirtualHash(typeof location !== 'undefined' ? location.hash : '');
  const seed = url.seed ?? randomSeed();
  const tree = treeFor(seed, url.reference);
  const lesions = keepLesionsIn(url.lesions, tree.both);
  return Object.freeze({ lang, ...url, seed, tree, lesions, playing: true, draft: DEFAULT_DRAFT });
}

/**
 * Mounts the page.
 * @param {{mount:HTMLElement, getLang:() => string}} options
 * @returns {{render:() => void, destroy:() => void, debug:() => object}}
 */
export function createVirtualApp({ mount, getLang }) {
  let s = initialState(getLang());
  mount.innerHTML = layoutHtml();
  const q = sel => mount.querySelector(sel);
  const ui = {
    toolbar: q('[data-vc-toolbar]'), views: q('[data-vc-views]'), angle: q('[data-vc-angle]'), gizmo: q('[data-vc-gizmo]'),
    carm: q('[data-vc-carm]'), lesions: q('[data-vc-lesions]'), anatomy: q('[data-vc-anatomy]'), stage: q('[data-vc-stage]')
  };
  let dragStart = null;
  let statusTimer = 0;

  const vessels3d = () => allVessels(s.tree).filter(v => !s.mainOnly || MAIN_VESSEL_IDS.has(v.id));
  const renderTrees = () => (s.mainOnly ? mainVesselTrees(s.tree) : s.tree);
  const rendererLesions = () => s.lesions.map(l => toRendererLesion(l, s.tree.both));

  const scene = createVirtualScene({
    mount: q('[data-vc-3d]'),
    onDrag: (dx, dy, phase) => onDrag(dx, dy, phase),
    onPick: (id, f) => openLesion(id, f)
  });
  const cine = createCine({
    canvas: q('[data-vc-cine]'),
    getState: () => ({
      vesselTrees: renderTrees(), system: s.system, alpha: s.alpha, beta: s.beta, activeLesions: rendererLesions(),
      catheterRoute: s.route, showLabels: s.labels, isTr: s.lang !== 'en'
    }),
    onPick: (id, f) => openLesion(id, f)
  });

  function set(patch, { url = true } = {}) {
    const prev = s;
    s = Object.freeze({ ...s, ...patch });
    if (prev.tree !== s.tree || prev.lesions !== s.lesions || prev.mainOnly !== s.mainOnly) scene.setTree(vessels3d(), s.lesions);
    if (prev.alpha !== s.alpha || prev.beta !== s.beta || prev.tree !== s.tree) scene.setView(s.alpha, s.beta);
    scene.setLabels(s.labels);
    scene.render();
    refreshPanels(prev);
    cine.redraw();
    if (url) writeUrl();
  }

  function refreshPanels(prev) {
    const tx = textOf(s.lang);
    const anglesOnly = prev && Object.keys(s).every(k => k === 'alpha' || k === 'beta' || s[k] === prev[k]);
    if (!anglesOnly) {
      ui.toolbar.innerHTML = toolbarHtml(s, tx);
      ui.anatomy.innerHTML = anatomyHtml(s.tree, tx);
      ui.lesions.innerHTML = lesionFormHtml({ vessels: s.tree.both, draft: s.draft, isTr: s.lang !== 'en', tx });
    }
    ui.views.innerHTML = viewsHtml(s, tx, s.lang !== 'en');
    ui.angle.textContent = angleLabel(s.alpha, s.beta);
    ui.gizmo.innerHTML = gizmoSvg(s.alpha, s.beta, tx.gizmo);
    ui.carm.innerHTML = buildCarmSvg(s.alpha, s.beta, s.lang !== 'en');
    renderLesionList(tx);
  }

  function renderLesionList(tx) {
    const list = ui.lesions.querySelector('[data-vc-lesion-list]');
    if (!list) return;
    const trees = renderTrees();
    const readouts = lesionReadouts(trees, s.system, s.lesions, s.alpha, s.beta);
    const shownIds = new Set((trees[s.system] || []).map(v => v.id));
    list.innerHTML = lesionListHtml({ lesions: s.lesions, readouts, vessels: s.tree.both, shownIds, isTr: s.lang !== 'en', tx });
  }

  function writeUrl() {
    const hash = encodeVirtualHash(s);
    if (location.hash !== hash) history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
  }

  function onDrag(dx, dy, phase) {
    if (phase === 'start') dragStart = { alpha: s.alpha, beta: s.beta };
    if (phase === 'move' && dragStart) {
      const next = dragAngles(dragStart, dx, dy);
      if (next.alpha !== s.alpha || next.beta !== s.beta) set(next, { url: false });
    }
    if (phase === 'end') { dragStart = null; writeUrl(); }
  }

  function openLesion(vesselId, posFraction) {
    if (!s.tree.both.some(v => v.id === vesselId)) return;
    set({ draft: { ...s.draft, vesselId, posFraction: Math.max(0.02, Math.min(0.98, posFraction)) } }, { url: false });
    const form = ui.lesions;
    form.classList.add('vc-flash');
    setTimeout(() => form.classList.remove('vc-flash'), 700);
    form.querySelector('[data-vc-lesion="segment"]')?.focus({ preventScroll: true });
    if (form.getBoundingClientRect().top > innerHeight) form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function addLesion() {
    const types = availableTypes(s.tree.both, s.draft.vesselId, s.draft.posFraction);
    const type = types.includes(s.draft.type) ? s.draft.type : 'concentric';
    const lesion = makeLesion({ ...s.draft, type, severeAlpha: s.alpha, severeBeta: s.beta });
    set({ lesions: upsertLesion(s.lesions, lesion) });
  }

  function newTree(seed, reference) {
    const tree = treeFor(seed, reference);
    set({ seed, reference, tree, lesions: keepLesionsIn(s.lesions, tree.both) });
  }

  function status(text) {
    const el = ui.toolbar.querySelector('[data-vc-status]');
    if (!el) return;
    el.textContent = text;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { el.textContent = ''; }, STATUS_MS);
  }

  async function copyLink() {
    writeUrl();
    const tx = textOf(s.lang);
    try {
      await navigator.clipboard.writeText(location.href);
      status(tx.copied);
    } catch (_) {
      status(tx.copyFailed);
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else ui.stage.requestFullscreen?.().catch(() => {});
  }

  const actions = {
    new: () => newTree(randomSeed(), false),
    ref: on => newTree(s.seed, Boolean(on)),
    system: id => set({ system: id }),
    view: id => { const v = STANDARD_ANGIO_VIEWS.find(x => x.id === id); if (v) set(clampAngles(v.alpha, v.beta)); },
    route: id => set({ route: id }),
    inject: () => cine.inject(injectionSeconds(s.system, rendererLesions(), renderTrees())),
    play: () => { cine.setPlaying(!s.playing); set({ playing: !s.playing }, { url: false }); },
    labels: on => set({ labels: Boolean(on) }),
    main: on => set({ mainOnly: Boolean(on) }),
    fullscreen: toggleFullscreen,
    copy: copyLink
  };

  const unbindControls = bindControls(mount.querySelector('[data-vc-controls]'), { onAction: (act, value) => actions[act]?.(value) });
  const unbindLesions = bindLesionPanel(ui.lesions, {
    onDraft: patch => set({ draft: { ...s.draft, ...patch } }, { url: false }),
    onAdd: addLesion,
    onRemove: id => set({ lesions: removeLesion(s.lesions, id) }),
    onClear: () => set({ lesions: [] })
  });
  const observer = new ResizeObserver(() => scene.resize());
  observer.observe(q('[data-vc-3d]'));
  const onFullscreen = () => scene.resize();
  document.addEventListener('fullscreenchange', onFullscreen);
  const onHash = () => { if (location.hash !== encodeVirtualHash(s)) applyHash(); };
  window.addEventListener('hashchange', onHash);

  function applyHash() {
    const url = decodeVirtualHash(location.hash);
    const seed = url.seed ?? s.seed;
    const tree = seed === s.seed && url.reference === s.reference ? s.tree : treeFor(seed, url.reference);
    set({ ...url, seed, tree, lesions: keepLesionsIn(url.lesions, tree.both) });
  }

  scene.setTree(vessels3d(), s.lesions);
  scene.setView(s.alpha, s.beta);
  set({}, { url: true });
  refreshPanels(null);
  scene.resize();

  return {
    render: () => { s = Object.freeze({ ...s, lang: getLang() }); refreshPanels(null); cine.redraw(); },
    destroy: () => {
      unbindControls(); unbindLesions(); observer.disconnect();
      document.removeEventListener('fullscreenchange', onFullscreen);
      window.removeEventListener('hashchange', onHash);
      cine.dispose(); scene.dispose();
    },
    debug: () => ({ state: s, cine: cine.frameStats(), scene: scene.stats(), regions: cine.regions(), project3d: p => scene.projectModel(p) })
  };
}
