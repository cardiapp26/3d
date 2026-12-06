// Coronary Bifurcation PCI Studio · Interactive Panel & Synchronized Compare Viewports.

import {
  DEFAULT_ANATOMY,
  INTERACTIVE_TECHNIQUES,
  MEDINA_PRESETS,
  TECHNIQUES,
  TECHNIQUE_BY_ID,
  TECHNIQUE_METRICS,
  UI_TEXT
} from './bifurcation-data.js';
import { computeBifurcationState } from './bifurcation-sim.js';
import { createBifurcationScene } from './bifurcation-scene.js';
import { createBifurcationFluoro } from './bifurcation-fluoro.js';

export function createBifurcationPanel({ mount, getLang }) {
  const uiState = {
    techniqueId: 'provisional',
    stepIndex: 0,
    angleDeg: DEFAULT_ANATOMY.angleDeg,
    medina: DEFAULT_ANATOMY.medina,
    cameraMode: 'cutaway', // 'cutaway' | 'end-view' | 'fly-through' | 'ostium'
    layersMode: false,
    stentBoost: false,
    flyProgress: 0.2,
    flyBranch: 'lad',
    flyPlaying: false,
    stepPlaying: false,
    expandedPane: null, // null | '3d' | 'fluoro'
    showAllSteps: false,
    compareLeft: 'provisional',
    compareRight: 'dk-crush',
    compareMode: 'end-view' // 'cutaway' | 'end-view' | 'layers'
  };

  let mainScene = null;
  let fluoroSim = null;
  let compareSceneL = null;
  let compareSceneR = null;
  let playTimer = 0;
  let flyRaf = 0;

  mount.innerHTML = `
    <section class="bif-hero">
      <div class="bif-hero-text">
        <div class="bif-kicker" data-bif="kicker"></div>
        <h1 class="bif-title" data-bif="heading"></h1>
        <p class="bif-lead" data-bif="lead"></p>
      </div>
      <div class="bif-anatomy-bar">
        <label class="bif-mini-ctrl">
          <span data-bif="angleLabel"></span>
          <div class="bif-range-row">
            <input type="range" min="35" max="75" step="5" value="50" data-bif-angle />
            <strong data-bif="angleVal">50°</strong>
          </div>
        </label>
        <label class="bif-mini-ctrl">
          <span data-bif="medinaLabel"></span>
          <select data-bif-medina></select>
        </label>
        <div class="bif-finet-pill">
          <span data-bif="finetBadge"></span>
          <strong data-bif="finetVal">3.73 mm</strong>
        </div>
      </div>
    </section>

    <div class="angio-sys-row">
      <div class="angio-sys-tabs" role="tablist" data-bif-tech-tabs></div>
    </div>

    <section class="bif-stage" data-bif-stage>
      <div class="bif-pane bif-pane-3d" data-bif-pane="3d">
        <div class="bif-pane-head">
          <span class="bif-pane-badge" data-bif="panelCut"></span>
          <div class="bif-cam-pills" data-bif-cam-pills>
            <button type="button" class="bif-pill active" data-cam="cutaway"></button>
            <button type="button" class="bif-pill" data-cam="end-view"></button>
            <button type="button" class="bif-pill" data-cam="fly-through"></button>
            <button type="button" class="bif-pill" data-cam="ostium"></button>
            <button type="button" class="bif-pill bif-pill-layer" data-layers-toggle></button>
          </div>
          <button type="button" class="angio-tool-btn bif-expand-btn" data-expand="3d"></button>
        </div>

        <div class="bif-fly-bar" data-bif-fly-bar hidden>
          <span data-bif="flyDepth"></span>
          <input type="range" min="0" max="100" value="20" data-bif-fly-slider />
          <div class="bif-fly-branch">
            <button type="button" class="bif-pill active" data-fly-branch="lad"></button>
            <button type="button" class="bif-pill" data-fly-branch="d1"></button>
          </div>
          <button type="button" class="angio-tool-btn" data-bif-fly-auto></button>
        </div>

        <div class="bif-canvas-wrap" data-bif-3d></div>

        <div class="bif-legend">
          <span><i class="dot dot-lad"></i><em data-bif="legendLadWire"></em></span>
          <span><i class="dot dot-d1"></i><em data-bif="legendD1Wire"></em></span>
          <span><i class="dot dot-plaque"></i><em data-bif="legendPlaque"></em></span>
          <span><i class="dot dot-l1"></i><em data-bif="legend1"></em></span>
          <span><i class="dot dot-l2"></i><em data-bif="legend2"></em></span>
          <span><i class="dot dot-l3"></i><em data-bif="legend3"></em></span>
        </div>
      </div>

      <div class="bif-pane bif-pane-fluoro" data-bif-pane="fluoro">
        <div class="bif-pane-head">
          <span class="bif-pane-badge" data-bif="panelFluoro"></span>
          <div class="bif-fluoro-actions">
            <button type="button" class="angio-tool-btn" data-bif-stent-boost></button>
            <button type="button" class="angio-tool-btn bif-expand-btn" data-expand="fluoro"></button>
          </div>
        </div>
        <div class="bif-canvas-wrap bif-fluoro-wrap">
          <canvas data-bif-fluoro></canvas>
        </div>
      </div>
    </section>

    <section class="bif-timeline">
      <div class="bif-scrubber-row">
        <input type="range" min="0" max="6" value="0" class="bif-scrubber" data-bif-scrubber />
        <div class="bif-step-dots" data-bif-step-dots></div>
      </div>

      <div class="bif-step-grid">
        <div class="bif-step-card">
          <div class="bif-step-meta">
            <span class="bif-step-kicker" data-bif="stepOf"></span>
            <span class="bif-tech-summary" data-bif="techSummary"></span>
          </div>
          <h2 class="bif-step-title" data-bif="stepTitle"></h2>
          <p class="bif-step-note" data-bif="stepNote"></p>
        </div>
        <div class="bif-step-controls">
          <button type="button" class="angio-tool-btn" data-act="undo"></button>
          <button type="button" class="bif-primary-btn" data-act="next"></button>
          <button type="button" class="angio-tool-btn" data-act="play"></button>
          <button type="button" class="angio-tool-btn" data-act="restart"></button>
          <button type="button" class="angio-tool-btn" data-act="all-steps"></button>
        </div>
      </div>

      <ol class="bif-all-steps" data-bif-all-steps hidden></ol>
    </section>

    <section class="bif-compare">
      <div class="bif-compare-head">
        <div>
          <h2 class="bif-compare-title" data-bif="compareTitle"></h2>
          <p class="bif-compare-hint" data-bif="compareHint"></p>
        </div>
        <div class="bif-compare-toolbar">
          <select data-cmp-select="left"></select>
          <span class="bif-compare-sep" data-bif="compareWith"></span>
          <select data-cmp-select="right"></select>
          <div class="bif-cam-pills" data-cmp-mode-pills>
            <button type="button" class="bif-pill" data-cmp-mode="cutaway"></button>
            <button type="button" class="bif-pill active" data-cmp-mode="end-view"></button>
            <button type="button" class="bif-pill" data-cmp-mode="layers"></button>
          </div>
        </div>
      </div>

      <div class="bif-compare-grid">
        <div class="bif-cmp-card">
          <div class="bif-cmp-label" data-cmp-label="left"></div>
          <div class="bif-cmp-canvas" data-cmp-3d="left"></div>
          <div class="bif-cmp-metrics" data-cmp-metrics="left"></div>
        </div>
        <div class="bif-cmp-card">
          <div class="bif-cmp-label" data-cmp-label="right"></div>
          <div class="bif-cmp-canvas" data-cmp-3d="right"></div>
          <div class="bif-cmp-metrics" data-cmp-metrics="right"></div>
        </div>
      </div>
    </section>
  `;

  const q = (sel) => mount.querySelector(sel);
  const qa = (sel) => [...mount.querySelectorAll(sel)];
  const t = () => UI_TEXT[getLang()] || UI_TEXT.tr;
  const pick = (bilingual) => (bilingual ? (bilingual[getLang()] || bilingual.tr) : '');

  // Mount WebGL + Fluoro canvases once
  mainScene = createBifurcationScene({ container: q('[data-bif-3d]') });
  fluoroSim = createBifurcationFluoro(q('[data-bif-fluoro]'));

  compareSceneL = createBifurcationScene({
    container: q('[data-cmp-3d="left"]'),
    compact: true,
    onCameraChange: (pos, target, fov) => compareSceneR?.syncCameraFrom(pos, target, fov)
  });
  compareSceneR = createBifurcationScene({
    container: q('[data-cmp-3d="right"]'),
    compact: true,
    onCameraChange: (pos, target, fov) => compareSceneL?.syncCameraFrom(pos, target, fov)
  });

  function stopStepPlay() {
    uiState.stepPlaying = false;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = 0;
    }
  }

  function stopFlyAuto() {
    uiState.flyPlaying = false;
    if (flyRaf) {
      cancelAnimationFrame(flyRaf);
      flyRaf = 0;
    }
  }

  function renderMetricsHtml(techId) {
    const m = TECHNIQUE_METRICS[techId] || TECHNIQUE_METRICS.provisional;
    const text = t();
    const carinaText = m.carinaMetalLayers > 0
      ? `${text.layerCount(m.carinaMetalLayers)} · ${m.carinaLengthMm.toFixed(1)} mm`
      : text.none;
    const heelText = m.sbHeelCovered ? text.covered : text.bare(m.bareHeelMm.toFixed(1));
    const wallText = m.multiLayerLengthMm > 0
      ? `${text.layerCount(m.mvWallMaxLayers)} (${m.multiLayerLengthMm.toFixed(1)} mm)`
      : text.layerCount(m.mvWallMaxLayers);
    return `
      <div class="bif-m-grid">
        <div><span>${text.mOstiumLayers}</span><strong>${text.layerCount(m.sbOstiumLayers)}</strong></div>
        <div><span>${text.mClearWindow}</span><strong>${m.clearWindowPct}%</strong></div>
        <div><span>${text.mMvWall}</span><strong>${wallText}</strong></div>
        <div><span>${text.mCarina}</span><strong>${carinaText}</strong></div>
        <div><span>${text.mHeel}</span><strong class="${m.sbHeelCovered ? 'ok' : 'warn'}">${heelText}</strong></div>
      </div>
      <p class="bif-m-note">${pick(m.note)}</p>
    `;
  }

  function syncCompareScenes(resetCam = false) {
    const overrides = { angleDeg: uiState.angleDeg, medina: uiState.medina };
    const stL = computeBifurcationState(uiState.compareLeft, 'final', overrides);
    const stR = computeBifurcationState(uiState.compareRight, 'final', overrides);
    const camMode = uiState.compareMode === 'end-view' ? 'end-view' : 'cutaway';
    const isLayers = uiState.compareMode === 'layers';

    compareSceneL.setLayersMode(isLayers);
    compareSceneR.setLayersMode(isLayers);
    compareSceneL.setState(stL, { resetCamera: resetCam });
    compareSceneR.setState(stR, { resetCamera: resetCam });
    if (resetCam) {
      compareSceneL.setCameraMode(camMode);
      compareSceneR.setCameraMode(camMode);
    }

    q('[data-cmp-label="left"]').textContent = pick(TECHNIQUE_BY_ID[uiState.compareLeft].name);
    q('[data-cmp-label="right"]').textContent = pick(TECHNIQUE_BY_ID[uiState.compareRight].name);
    q('[data-cmp-metrics="left"]').innerHTML = renderMetricsHtml(uiState.compareLeft);
    q('[data-cmp-metrics="right"]').innerHTML = renderMetricsHtml(uiState.compareRight);
  }

  function syncSimulation({ resetMainCam = false, resetCompareCam = false } = {}) {
    const tech = TECHNIQUE_BY_ID[uiState.techniqueId];
    const maxStep = Math.max(0, tech.steps.length - 1);
    uiState.stepIndex = Math.max(0, Math.min(maxStep, uiState.stepIndex));

    const simState = computeBifurcationState(uiState.techniqueId, uiState.stepIndex, {
      angleDeg: uiState.angleDeg,
      medina: uiState.medina
    });

    mainScene.setLayersMode(uiState.layersMode);
    mainScene.setState(simState, { resetCamera: resetMainCam });
    fluoroSim.setState(simState);
    fluoroSim.setStentBoost(uiState.stentBoost);

    // Update step HUD
    const step = tech.steps[uiState.stepIndex];
    const text = t();
    q('[data-bif="finetVal"]').textContent = `${simState.anatomy.pmvDiamMm.toFixed(2)} mm`;
    q('[data-bif="angleVal"]').textContent = `${uiState.angleDeg}°`;
    q('[data-bif="stepOf"]').textContent = text.stepOf(uiState.stepIndex + 1, tech.steps.length);
    q('[data-bif="techSummary"]').textContent = pick(tech.summary);
    q('[data-bif="stepTitle"]').textContent = pick(step.title);
    q('[data-bif="stepNote"]').textContent = pick(step.note);

    const scrubber = q('[data-bif-scrubber]');
    scrubber.max = String(maxStep);
    scrubber.value = String(uiState.stepIndex);

    // Step dots
    const dotsWrap = q('[data-bif-step-dots]');
    dotsWrap.innerHTML = tech.steps.map((s, i) => `
      <button type="button" class="bif-dot ${i === uiState.stepIndex ? 'active' : ''} ${i < uiState.stepIndex ? 'done' : ''}"
        data-jump-step="${i}" title="${i + 1}. ${pick(s.title)}">${i + 1}</button>
    `).join('');

    // All steps list
    const list = q('[data-bif-all-steps]');
    list.hidden = !uiState.showAllSteps;
    list.innerHTML = tech.steps.map((s, i) => `
      <li class="${i === uiState.stepIndex ? 'active' : ''}">
        <button type="button" data-jump-step="${i}">
          <strong>${i + 1}. ${pick(s.title)}</strong>
          <span>${pick(s.note)}</span>
        </button>
      </li>
    `).join('');

    // Action buttons
    const nextStep = tech.steps[uiState.stepIndex + 1];
    q('[data-act="undo"]').disabled = uiState.stepIndex === 0;
    const nextBtn = q('[data-act="next"]');
    if (nextStep) {
      nextBtn.disabled = false;
      nextBtn.textContent = `${pick(nextStep.action)} →`;
    } else {
      nextBtn.disabled = false;
      nextBtn.textContent = `${text.restart} ↺`;
    }
    q('[data-act="play"]').textContent = uiState.stepPlaying ? text.pause : text.play;
    q('[data-act="play"]').classList.toggle('active', uiState.stepPlaying);

    // Fly-through bar visibility
    q('[data-bif-fly-bar]').hidden = uiState.cameraMode !== 'fly-through';
    q('[data-bif-fly-auto]').textContent = uiState.flyPlaying ? text.flyStop : text.flyAuto;
    q('[data-bif-fly-auto]').classList.toggle('active', uiState.flyPlaying);

    syncCompareScenes(resetCompareCam);
  }

  function render() {
    const text = t();
    for (const key of [
      'kicker', 'heading', 'lead', 'panelCut', 'panelFluoro', 'angleLabel', 'medinaLabel',
      'finetBadge', 'flyDepth', 'legendLadWire', 'legendD1Wire', 'legendPlaque',
      'legend1', 'legend2', 'legend3', 'compareTitle', 'compareHint', 'compareWith'
    ]) {
      const el = q(`[data-bif="${key}"]`);
      if (el) el.textContent = text[key];
    }

    // Technique tabs
    const tabWrap = q('[data-bif-tech-tabs]');
    tabWrap.innerHTML = INTERACTIVE_TECHNIQUES.map((tech) => `
      <button type="button" role="tab" class="angio-sys-btn ${tech.id === uiState.techniqueId ? 'active' : ''}"
        aria-selected="${tech.id === uiState.techniqueId}" data-tech="${tech.id}">
        ${pick(tech.name)}
      </button>
    `).join('');

    // Medina dropdown
    const medSel = q('[data-bif-medina]');
    medSel.innerHTML = MEDINA_PRESETS.map((m) => `
      <option value="${m.id}" ${m.id === uiState.medina ? 'selected' : ''}>${pick(m.label)}</option>
    `).join('');

    // Compare dropdowns
    for (const side of ['left', 'right']) {
      const sel = q(`[data-cmp-select="${side}"]`);
      const cur = side === 'left' ? uiState.compareLeft : uiState.compareRight;
      sel.innerHTML = TECHNIQUES.map((tech) => `
        <option value="${tech.id}" ${tech.id === cur ? 'selected' : ''}>${pick(tech.short)}</option>
      `).join('');
    }

    // Camera pills
    q('[data-cam="cutaway"]').textContent = text.camCutaway;
    q('[data-cam="end-view"]').textContent = text.camEndView;
    q('[data-cam="fly-through"]').textContent = text.camFly;
    q('[data-cam="ostium"]').textContent = text.camOstium;
    q('[data-layers-toggle]').textContent = text.layersToggle;
    q('[data-layers-toggle]').classList.toggle('active', uiState.layersMode);
    qa('[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === uiState.cameraMode));

    q('[data-fly-branch="lad"]').textContent = text.flyBranchLad;
    q('[data-fly-branch="d1"]').textContent = text.flyBranchD1;
    qa('[data-fly-branch]').forEach((b) => b.classList.toggle('active', b.dataset.flyBranch === uiState.flyBranch));

    // Fluoro & expand buttons
    const sbBtn = q('[data-bif-stent-boost]');
    sbBtn.textContent = text.stentBoost;
    sbBtn.classList.toggle('active', uiState.stentBoost);

    qa('[data-expand]').forEach((btn) => {
      const isExp = uiState.expandedPane === btn.dataset.expand;
      btn.textContent = isExp ? text.collapse : text.expand;
    });
    const stage = q('[data-bif-stage]');
    stage.dataset.expanded = uiState.expandedPane || '';

    // Timeline static buttons
    q('[data-act="undo"]').textContent = text.undo;
    q('[data-act="restart"]').textContent = text.restart;
    q('[data-act="all-steps"]').textContent = text.allSteps;
    q('[data-act="all-steps"]').classList.toggle('active', uiState.showAllSteps);

    // Compare mode pills
    q('[data-cmp-mode="cutaway"]').textContent = text.compareCut;
    q('[data-cmp-mode="end-view"]').textContent = text.compareEnd;
    q('[data-cmp-mode="layers"]').textContent = text.compareLayers;
    qa('[data-cmp-mode]').forEach((b) => b.classList.toggle('active', b.dataset.cmpMode === uiState.compareMode));

    syncSimulation({ resetMainCam: false, resetCompareCam: false });
  }

  // Event delegation
  mount.addEventListener('click', (e) => {
    const techBtn = e.target.closest('[data-tech]');
    if (techBtn) {
      stopStepPlay();
      uiState.techniqueId = techBtn.dataset.tech;
      uiState.stepIndex = 0;
      render();
      return;
    }

    const camBtn = e.target.closest('[data-cam]');
    if (camBtn) {
      stopFlyAuto();
      uiState.cameraMode = camBtn.dataset.cam;
      mainScene.setCameraMode(uiState.cameraMode);
      render();
      return;
    }

    if (e.target.closest('[data-layers-toggle]')) {
      uiState.layersMode = !uiState.layersMode;
      render();
      return;
    }

    const flyBranchBtn = e.target.closest('[data-fly-branch]');
    if (flyBranchBtn) {
      uiState.flyBranch = flyBranchBtn.dataset.flyBranch;
      mainScene.setFlyState(uiState.flyProgress, uiState.flyBranch);
      render();
      return;
    }

    if (e.target.closest('[data-bif-fly-auto]')) {
      if (uiState.flyPlaying) {
        stopFlyAuto();
        render();
      } else {
        uiState.flyPlaying = true;
        uiState.cameraMode = 'fly-through';
        mainScene.setCameraMode('fly-through');
        render();
        const tick = () => {
          if (!uiState.flyPlaying) return;
          uiState.flyProgress = (uiState.flyProgress + 0.0045) % 1;
          q('[data-bif-fly-slider]').value = String(Math.round(uiState.flyProgress * 100));
          mainScene.setFlyState(uiState.flyProgress, uiState.flyBranch);
          flyRaf = requestAnimationFrame(tick);
        };
        flyRaf = requestAnimationFrame(tick);
      }
      return;
    }

    if (e.target.closest('[data-bif-stent-boost]')) {
      uiState.stentBoost = !uiState.stentBoost;
      render();
      return;
    }

    const expBtn = e.target.closest('[data-expand]');
    if (expBtn) {
      const target = expBtn.dataset.expand;
      uiState.expandedPane = uiState.expandedPane === target ? null : target;
      render();
      setTimeout(() => mainScene.resize(), 40);
      return;
    }

    const jumpBtn = e.target.closest('[data-jump-step]');
    if (jumpBtn) {
      stopStepPlay();
      uiState.stepIndex = Number(jumpBtn.dataset.jumpStep) || 0;
      syncSimulation();
      return;
    }

    const actBtn = e.target.closest('[data-act]');
    if (actBtn) {
      const act = actBtn.dataset.act;
      const tech = TECHNIQUE_BY_ID[uiState.techniqueId];
      if (act === 'undo') {
        stopStepPlay();
        uiState.stepIndex = Math.max(0, uiState.stepIndex - 1);
        syncSimulation();
      } else if (act === 'next') {
        stopStepPlay();
        if (uiState.stepIndex < tech.steps.length - 1) uiState.stepIndex += 1;
        else uiState.stepIndex = 0;
        syncSimulation();
      } else if (act === 'restart') {
        stopStepPlay();
        uiState.stepIndex = 0;
        syncSimulation();
      } else if (act === 'all-steps') {
        uiState.showAllSteps = !uiState.showAllSteps;
        render();
      } else if (act === 'play') {
        if (uiState.stepPlaying) {
          stopStepPlay();
          syncSimulation();
        } else {
          if (uiState.stepIndex >= tech.steps.length - 1) uiState.stepIndex = 0;
          uiState.stepPlaying = true;
          syncSimulation();
          playTimer = setInterval(() => {
            const curTech = TECHNIQUE_BY_ID[uiState.techniqueId];
            if (uiState.stepIndex < curTech.steps.length - 1) {
              uiState.stepIndex += 1;
              syncSimulation();
            } else {
              stopStepPlay();
              syncSimulation();
            }
          }, 1500);
        }
      }
      return;
    }

    const cmpModeBtn = e.target.closest('[data-cmp-mode]');
    if (cmpModeBtn) {
      uiState.compareMode = cmpModeBtn.dataset.cmpMode;
      render();
      syncCompareScenes(true);
    }
  });

  q('[data-bif-scrubber]').addEventListener('input', (e) => {
    stopStepPlay();
    uiState.stepIndex = Number(e.target.value) || 0;
    syncSimulation();
  });

  q('[data-bif-angle]').addEventListener('input', (e) => {
    uiState.angleDeg = Number(e.target.value) || 50;
    syncSimulation();
  });

  q('[data-bif-medina]').addEventListener('change', (e) => {
    uiState.medina = e.target.value;
    syncSimulation();
  });

  q('[data-bif-fly-slider]').addEventListener('input', (e) => {
    stopFlyAuto();
    uiState.flyProgress = (Number(e.target.value) || 0) / 100;
    mainScene.setFlyState(uiState.flyProgress, uiState.flyBranch);
  });

  q('[data-cmp-select="left"]').addEventListener('change', (e) => {
    uiState.compareLeft = e.target.value;
    syncCompareScenes(false);
  });
  q('[data-cmp-select="right"]').addEventListener('change', (e) => {
    uiState.compareRight = e.target.value;
    syncCompareScenes(false);
  });

  render();
  // Initialize Compare cameras in End View (inside-stent)
  compareSceneL.setCameraMode('end-view');
  compareSceneR.setCameraMode('end-view');
  mainScene.setCameraMode('cutaway');

  return {
    render,
    getState: () => ({ ...uiState }),
    setCameraMode(mode) {
      uiState.cameraMode = mode;
      mainScene.setCameraMode(mode);
      render();
    },
    destroy() {
      stopStepPlay();
      stopFlyAuto();
      mainScene?.destroy();
      fluoroSim?.destroy();
      compareSceneL?.destroy();
      compareSceneR?.destroy();
    }
  };
}
