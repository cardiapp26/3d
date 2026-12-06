// Scoring & Cutting Balloon PCI Studio · Interactive Panel & Side-by-Side 3D Compare.

import {
  DEFAULT_ANATOMY,
  DEVICE_BY_ID,
  DEVICE_METRICS,
  DEVICES,
  LESION_PRESETS,
  UI_TEXT
} from './plaque-data.js';
import { computePlaqueState } from './plaque-sim.js';
import { createPlaqueScene } from './plaque-scene.js';
import { createPlaqueVisualizer } from './plaque-fluoro.js';

export function createPlaquePanel({ mount, getLang }) {
  const uiState = {
    deviceId: 'cutting',
    stepIndex: 4, // Start right at Peak Controlled Plaque Fracture so first visual impression is dramatic!
    lesionId: DEFAULT_ANATOMY.lesionId,
    vesselDiamMm: DEFAULT_ANATOMY.vesselDiamMm,
    cameraMode: 'cutaway', // 'cutaway' | 'end-view' | 'fly-through'
    stressMode: false,
    rightMode: 'oct', // 'oct' | 'fluoro'
    flyProgress: 0.25,
    flyPlaying: false,
    stepPlaying: false,
    expandedPane: null,
    showAllSteps: false,
    compareLeft: 'plain-nc',
    compareRight: 'cutting',
    compareMode: 'end-view' // 'cutaway' | 'end-view' | 'stress'
  };

  let mainScene = null;
  let rightVis = null;
  let cmpSceneL = null;
  let cmpSceneR = null;
  let playTimer = 0;
  let flyRaf = 0;

  mount.innerHTML = `
    <section class="plq-hero">
      <div class="plq-hero-text">
        <div class="plq-kicker" data-plq="kicker"></div>
        <h1 class="plq-title" data-plq="heading"></h1>
        <p class="plq-lead" data-plq="lead"></p>
      </div>
      <div class="plq-anatomy-bar">
        <label class="plq-mini-ctrl">
          <span data-plq="lesionLabel"></span>
          <select data-plq-lesion></select>
        </label>
        <label class="plq-mini-ctrl">
          <span data-plq="diamLabel"></span>
          <div class="plq-range-row">
            <input type="range" min="2.5" max="4.0" step="0.25" value="3.0" data-plq-diam />
            <strong data-plq="diamVal">3.00 mm</strong>
          </div>
        </label>
      </div>
    </section>

    <div class="angio-sys-row">
      <div class="angio-sys-tabs" role="tablist" data-plq-device-tabs></div>
    </div>

    <div class="plq-kpi-strip" data-plq-kpis></div>

    <section class="plq-stage" data-plq-stage>
      <div class="plq-pane plq-pane-3d">
        <div class="plq-pane-head">
          <span class="plq-pane-badge" data-plq="panel3d"></span>
          <div class="plq-cam-pills">
            <button type="button" class="plq-pill active" data-cam="cutaway"></button>
            <button type="button" class="plq-pill" data-cam="end-view"></button>
            <button type="button" class="plq-pill" data-cam="fly-through"></button>
            <button type="button" class="plq-pill plq-pill-stress" data-stress-toggle></button>
          </div>
          <button type="button" class="angio-tool-btn" data-expand="3d"></button>
        </div>

        <div class="plq-fly-bar" data-plq-fly-bar hidden>
          <span data-plq="flyDepth"></span>
          <input type="range" min="0" max="100" value="25" data-plq-fly-slider />
          <button type="button" class="angio-tool-btn" data-plq-fly-auto></button>
        </div>

        <div class="plq-canvas-wrap" data-plq-3d></div>

        <div class="plq-legend">
          <span><i class="dot dot-wire"></i><em data-plq="legendWire"></em></span>
          <span><i class="dot dot-calc"></i><em data-plq="legendCalcium"></em></span>
          <span><i class="dot dot-blade"></i><em data-plq="legendBlade"></em></span>
          <span><i class="dot dot-frac"></i><em data-plq="legendFracture"></em></span>
          <span><i class="dot dot-diss"></i><em data-plq="legendDissect"></em></span>
          <span><i class="dot dot-stent"></i><em data-plq="legendStent"></em></span>
        </div>
      </div>

      <div class="plq-pane plq-pane-right">
        <div class="plq-pane-head">
          <span class="plq-pane-badge" data-plq="panelRight"></span>
          <div class="plq-cam-pills">
            <button type="button" class="plq-pill active" data-rmode="oct"></button>
            <button type="button" class="plq-pill" data-rmode="fluoro"></button>
          </div>
          <button type="button" class="angio-tool-btn" data-expand="right"></button>
        </div>
        <div class="plq-canvas-wrap plq-right-wrap">
          <canvas data-plq-right-canvas></canvas>
        </div>
      </div>
    </section>

    <section class="plq-timeline">
      <div class="plq-scrubber-row">
        <input type="range" min="0" max="6" value="4" class="plq-scrubber" data-plq-scrubber />
        <div class="plq-step-dots" data-plq-dots></div>
      </div>

      <div class="plq-step-grid">
        <div>
          <div class="plq-step-meta">
            <span class="plq-step-kicker" data-plq="stepOf"></span>
            <span class="plq-dev-summary" data-plq="devSummary"></span>
          </div>
          <h2 class="plq-step-title" data-plq="stepTitle"></h2>
          <p class="plq-step-note" data-plq="stepNote"></p>
        </div>
        <div class="plq-step-controls">
          <button type="button" class="angio-tool-btn" data-act="undo"></button>
          <button type="button" class="plq-primary-btn" data-act="next"></button>
          <button type="button" class="angio-tool-btn" data-act="play"></button>
          <button type="button" class="angio-tool-btn" data-act="restart"></button>
          <button type="button" class="angio-tool-btn" data-act="all"></button>
        </div>
      </div>

      <ol class="plq-all-steps" data-plq-all hidden></ol>
    </section>

    <section class="plq-compare">
      <div class="plq-compare-head">
        <div>
          <h2 class="plq-compare-title" data-plq="compareTitle"></h2>
          <p class="plq-compare-lead" data-plq="compareLead"></p>
        </div>
        <div class="plq-compare-controls">
          <label><span data-plq="compareLeft"></span><select data-cmp-side="left"></select></label>
          <label><span data-plq="compareRight"></span><select data-cmp-side="right"></select></label>
          <div class="plq-cam-pills">
            <button type="button" class="plq-pill" data-cmp-mode="cutaway"></button>
            <button type="button" class="plq-pill active" data-cmp-mode="end-view"></button>
            <button type="button" class="plq-pill" data-cmp-mode="stress"></button>
          </div>
        </div>
      </div>

      <div class="plq-compare-grid">
        <div class="plq-cmp-card">
          <div class="plq-cmp-label" data-cmp-title="left"></div>
          <div class="plq-cmp-viewport" data-plq-cmp-left></div>
        </div>
        <div class="plq-cmp-card">
          <div class="plq-cmp-label" data-cmp-title="right"></div>
          <div class="plq-cmp-viewport" data-plq-cmp-right></div>
        </div>
      </div>

      <div class="plq-table-wrap">
        <table class="plq-table" data-plq-table></table>
      </div>
    </section>
  `;

  const q = (sel) => mount.querySelector(sel);
  const qa = (sel) => [...mount.querySelectorAll(sel)];
  const t = () => UI_TEXT[getLang()] || UI_TEXT.tr;
  const pick = (b) => (b ? (b[getLang()] || b.tr) : '');

  mainScene = createPlaqueScene({ container: q('[data-plq-3d]') });
  rightVis = createPlaqueVisualizer(q('[data-plq-right-canvas]'));
  cmpSceneL = createPlaqueScene({ container: q('[data-plq-cmp-left]'), compact: true });
  cmpSceneR = createPlaqueScene({ container: q('[data-plq-cmp-right]'), compact: true });

  function stopStepPlay() {
    uiState.stepPlaying = false;
    if (playTimer) { clearInterval(playTimer); playTimer = 0; }
  }
  function stopFlyPlay() {
    uiState.flyPlaying = false;
    if (flyRaf) { cancelAnimationFrame(flyRaf); flyRaf = 0; }
  }

  function syncCompare() {
    const anat = { lesionId: uiState.lesionId, vesselDiamMm: uiState.vesselDiamMm };
    // Compare at peak modification (step 4) in stress/cutaway or final stent (step 6) if user is at step 6
    const cmpStep = uiState.stepIndex === 6 ? 6 : 4;
    const leftSt = computePlaqueState(uiState.compareLeft, cmpStep, anat);
    const rightSt = computePlaqueState(uiState.compareRight, cmpStep, anat);
    const cam = uiState.compareMode === 'end-view' ? 'end-view' : 'cutaway';
    const stress = uiState.compareMode === 'stress';

    cmpSceneL.setState(leftSt);
    cmpSceneL.setCameraMode(cam);
    cmpSceneL.setStressMode(stress);

    cmpSceneR.setState(rightSt);
    cmpSceneR.setCameraMode(cam);
    cmpSceneR.setStressMode(stress);

    q('[data-cmp-title="left"]').textContent = `${pick(leftSt.device.short)} · ${leftSt.metrics.focalStressX}× · MSA ${leftSt.metrics.msaPct}%`;
    q('[data-cmp-title="right"]').textContent = `${pick(rightSt.device.short)} · ${rightSt.metrics.focalStressX}× · MSA ${rightSt.metrics.msaPct}%`;
  }

  function syncSim() {
    const anat = { lesionId: uiState.lesionId, vesselDiamMm: uiState.vesselDiamMm };
    const sim = computePlaqueState(uiState.deviceId, uiState.stepIndex, anat);

    mainScene.setState(sim);
    mainScene.setStressMode(uiState.stressMode);
    rightVis.setState(sim);
    rightVis.setMode(uiState.rightMode);

    const text = t();
    q('[data-plq="diamVal"]').textContent = `${uiState.vesselDiamMm.toFixed(2)} mm`;
    q('[data-plq="stepOf"]').textContent = text.stepOf(uiState.stepIndex + 1, sim.stepCount);
    q('[data-plq="devSummary"]').textContent = pick(sim.device.summary);
    q('[data-plq="stepTitle"]').textContent = pick(sim.step.title);
    q('[data-plq="stepNote"]').textContent = pick(sim.step.note);

    // Live Clinical KPI Strip
    const m = sim.metrics;
    const isTr = getLang() !== 'en';
    q('[data-plq-kpis]').innerHTML = `
      <div class="plq-kpi"><span>${isTr ? 'Basınç' : 'Pressure'}</span><strong>${m.pressureAtm} atm</strong></div>
      <div class="plq-kpi ${m.focalStressX > 1 ? 'is-good' : 'is-warn'}"><span>${isTr ? 'Fokal Stres' : 'Focal Stress'}</span><strong>${m.focalStressX}×</strong></div>
      <div class="plq-kpi"><span>${isTr ? 'Canlı MLA' : 'Live MLA'}</span><strong>${m.currentMlaMm2.toFixed(2)} mm²</strong></div>
      <div class="plq-kpi ${m.msaPct >= 85 ? 'is-good' : (m.msaPct >= 70 ? 'is-warn' : '')}"><span>${isTr ? 'Ekspansiyon (MSA)' : 'Expansion (MSA)'}</span><strong>${m.msaPct}%</strong></div>
      <div class="plq-kpi ${m.dogBoningActive ? 'is-bad' : 'is-good'}"><span>${isTr ? 'Mekanik Yanıt' : 'Mechanical Response'}</span><strong>${
        m.dogBoningActive
          ? (isTr ? 'Dog-Boning / Diseksiyon!' : 'Dog-Boning / Dissection!')
          : (sim.plaque.fractureDepth > 0.3
            ? (isTr ? '3-Eksenli Kontrollü Kırık' : '3-Axis Controlled Fracture')
            : (isTr ? 'Hazır / Kilitli' : 'Ready / Anchored'))
      }</strong></div>
    `;

    // Scrubber + dots
    q('[data-plq-scrubber]').value = String(uiState.stepIndex);
    q('[data-plq-dots]').innerHTML = sim.device.steps.map((s, i) => `
      <button type="button" class="plq-dot ${i === uiState.stepIndex ? 'active' : ''} ${i < uiState.stepIndex ? 'done' : ''}"
        data-jump="${i}" title="${i + 1}. ${pick(s.title)}">${i + 1}</button>
    `).join('');

    const list = q('[data-plq-all]');
    list.hidden = !uiState.showAllSteps;
    list.innerHTML = sim.device.steps.map((s, i) => `
      <li class="${i === uiState.stepIndex ? 'active' : ''}">
        <button type="button" data-jump="${i}">
          <strong>${i + 1}. ${pick(s.title)}</strong>
          <span>${pick(s.note)}</span>
        </button>
      </li>
    `).join('');

    q('[data-act="undo"]').disabled = uiState.stepIndex === 0;
    const nextStep = sim.device.steps[uiState.stepIndex + 1];
    q('[data-act="next"]').textContent = nextStep ? `${pick(nextStep.action)} →` : `${text.restart} ↺`;
    q('[data-act="play"]').textContent = uiState.stepPlaying ? text.pause : text.play;
    q('[data-act="play"]').classList.toggle('active', uiState.stepPlaying);

    syncCompare();
  }

  function render() {
    const text = t();
    for (const key of [
      'kicker', 'heading', 'lead', 'lesionLabel', 'diamLabel', 'panel3d', 'panelRight',
      'flyDepth', 'compareTitle', 'compareLead', 'compareLeft', 'compareRight',
      'legendWire', 'legendCalcium', 'legendBlade', 'legendFracture', 'legendDissect', 'legendStent'
    ]) {
      const el = q(`[data-plq="${key}"]`);
      if (el) el.textContent = text[key];
    }

    q('[data-plq-lesion]').innerHTML = LESION_PRESETS.map((l) => `
      <option value="${l.id}" ${l.id === uiState.lesionId ? 'selected' : ''}>${pick(l.label)}</option>
    `).join('');

    q('[data-plq-device-tabs]').innerHTML = DEVICES.map((d) => `
      <button type="button" role="tab" class="angio-sys-btn ${d.id === uiState.deviceId ? 'active' : ''}"
        aria-selected="${d.id === uiState.deviceId}" data-device="${d.id}">
        ${pick(d.name)}
      </button>
    `).join('');

    q('[data-cam="cutaway"]').textContent = text.camCutaway;
    q('[data-cam="end-view"]').textContent = text.camEndView;
    q('[data-cam="fly-through"]').textContent = text.camFlyThrough;
    qa('[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === uiState.cameraMode));

    const sBtn = q('[data-stress-toggle]');
    sBtn.textContent = text.stressToggle;
    sBtn.classList.toggle('active', uiState.stressMode);

    q('[data-rmode="oct"]').textContent = text.modeOct;
    q('[data-rmode="fluoro"]').textContent = text.modeFluoro;
    qa('[data-rmode]').forEach((b) => b.classList.toggle('active', b.dataset.rmode === uiState.rightMode));

    q('[data-plq-fly-bar]').hidden = uiState.cameraMode !== 'fly-through';
    q('[data-plq-fly-auto]').textContent = uiState.flyPlaying ? text.stopFly : text.autoFly;

    qa('[data-expand]').forEach((b) => {
      b.textContent = uiState.expandedPane === b.dataset.expand ? text.collapse : text.expand;
    });
    q('[data-plq-stage]').dataset.expanded = uiState.expandedPane || '';

    q('[data-act="undo"]').textContent = text.undo;
    q('[data-act="restart"]').textContent = text.restart;
    q('[data-act="all"]').textContent = text.allSteps;
    q('[data-act="all"]').classList.toggle('active', uiState.showAllSteps);

    // Compare dropdowns & mode pills
    for (const side of ['left', 'right']) {
      const sel = q(`[data-cmp-side="${side}"]`);
      const cur = side === 'left' ? uiState.compareLeft : uiState.compareRight;
      sel.innerHTML = DEVICES.map((d) => `<option value="${d.id}" ${d.id === cur ? 'selected' : ''}>${pick(d.short)}</option>`).join('');
    }
    q('[data-cmp-mode="cutaway"]').textContent = text.compareCut;
    q('[data-cmp-mode="end-view"]').textContent = text.compareEnd;
    q('[data-cmp-mode="stress"]').textContent = text.compareStress;
    qa('[data-cmp-mode]').forEach((b) => b.classList.toggle('active', b.dataset.cmpMode === uiState.compareMode));

    // Benchmark Table
    q('[data-plq-table]').innerHTML = `
      <thead>
        <tr>
          <th>${text.colDevice}</th>
          <th>${text.colStress}</th>
          <th>${text.colMaxAtm}</th>
          <th>${text.colSlip}</th>
          <th>${text.colDiss}</th>
          <th>${text.colCross}</th>
          <th>${text.colMsa}</th>
        </tr>
      </thead>
      <tbody>
        ${DEVICES.map((d) => {
          const dm = DEVICE_METRICS[d.id];
          return `
            <tr class="${d.id === uiState.deviceId ? 'is-active' : ''}">
              <td><strong>${pick(d.short)}</strong></td>
              <td>${dm.stressX}</td>
              <td>${dm.maxAtm}</td>
              <td>${pick(dm.slippage)}</td>
              <td>${pick(dm.dissection)}</td>
              <td>${pick(dm.crossability)}</td>
              <td><strong>${dm.msaPct}%</strong></td>
            </tr>
          `;
        }).join('')}
      </tbody>
    `;

    syncSim();
  }

  mount.addEventListener('click', (e) => {
    const devBtn = e.target.closest('[data-device]');
    if (devBtn) {
      stopStepPlay();
      uiState.deviceId = devBtn.dataset.device;
      render();
      return;
    }
    const camBtn = e.target.closest('[data-cam]');
    if (camBtn) {
      stopFlyPlay();
      uiState.cameraMode = camBtn.dataset.cam;
      mainScene.setCameraMode(uiState.cameraMode);
      render();
      return;
    }
    if (e.target.closest('[data-stress-toggle]')) {
      uiState.stressMode = !uiState.stressMode;
      render();
      return;
    }
    const rBtn = e.target.closest('[data-rmode]');
    if (rBtn) {
      uiState.rightMode = rBtn.dataset.rmode;
      render();
      return;
    }
    if (e.target.closest('[data-plq-fly-auto]')) {
      if (uiState.flyPlaying) {
        stopFlyPlay();
      } else {
        uiState.flyPlaying = true;
        const stepFly = () => {
          if (!uiState.flyPlaying) return;
          uiState.flyProgress = (uiState.flyProgress + 0.004) % 1;
          q('[data-plq-fly-slider]').value = String(Math.round(uiState.flyProgress * 100));
          mainScene.setFlyProgress(uiState.flyProgress);
          flyRaf = requestAnimationFrame(stepFly);
        };
        flyRaf = requestAnimationFrame(stepFly);
      }
      render();
      return;
    }
    const exp = e.target.closest('[data-expand]');
    if (exp) {
      uiState.expandedPane = uiState.expandedPane === exp.dataset.expand ? null : exp.dataset.expand;
      render();
      setTimeout(() => mainScene.resize(), 40);
      return;
    }
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      stopStepPlay();
      uiState.stepIndex = Number(jump.dataset.jump) || 0;
      syncSim();
      return;
    }
    const cmpMode = e.target.closest('[data-cmp-mode]');
    if (cmpMode) {
      uiState.compareMode = cmpMode.dataset.cmpMode;
      render();
      return;
    }
    const actBtn = e.target.closest('[data-act]');
    if (actBtn) {
      const act = actBtn.dataset.act;
      const maxIdx = (DEVICE_BY_ID[uiState.deviceId] || DEVICES[0]).steps.length - 1;
      if (act === 'undo') {
        stopStepPlay();
        uiState.stepIndex = Math.max(0, uiState.stepIndex - 1);
        syncSim();
      } else if (act === 'next') {
        stopStepPlay();
        uiState.stepIndex = uiState.stepIndex < maxIdx ? uiState.stepIndex + 1 : 0;
        syncSim();
      } else if (act === 'restart') {
        stopStepPlay();
        uiState.stepIndex = 0;
        syncSim();
      } else if (act === 'all') {
        uiState.showAllSteps = !uiState.showAllSteps;
        render();
      } else if (act === 'play') {
        if (uiState.stepPlaying) {
          stopStepPlay();
          syncSim();
        } else {
          if (uiState.stepIndex >= maxIdx) uiState.stepIndex = 0;
          uiState.stepPlaying = true;
          syncSim();
          playTimer = setInterval(() => {
            if (uiState.stepIndex < maxIdx) {
              uiState.stepIndex += 1;
              syncSim();
            } else {
              stopStepPlay();
              syncSim();
            }
          }, 1800);
        }
      }
    }
  });

  mount.addEventListener('input', (e) => {
    if (e.target.matches('[data-plq-scrubber]')) {
      stopStepPlay();
      uiState.stepIndex = Number(e.target.value) || 0;
      syncSim();
    } else if (e.target.matches('[data-plq-diam]')) {
      uiState.vesselDiamMm = Number(e.target.value) || 3.0;
      syncSim();
    } else if (e.target.matches('[data-plq-fly-slider]')) {
      stopFlyPlay();
      uiState.flyProgress = (Number(e.target.value) || 0) / 100;
      mainScene.setFlyProgress(uiState.flyProgress);
    }
  });

  mount.addEventListener('change', (e) => {
    if (e.target.matches('[data-plq-lesion]')) {
      uiState.lesionId = e.target.value;
      syncSim();
    } else if (e.target.matches('[data-cmp-side]')) {
      if (e.target.dataset.cmpSide === 'left') uiState.compareLeft = e.target.value;
      else uiState.compareRight = e.target.value;
      syncCompare();
    }
  });

  render();

  return {
    render,
    destroy() {
      stopStepPlay();
      stopFlyPlay();
      mainScene?.destroy();
      rightVis?.destroy();
      cmpSceneL?.destroy();
      cmpSceneR?.destroy();
    }
  };
}
