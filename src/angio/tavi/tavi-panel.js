// Heart Valves & TAVI Studio · Interactive Panel (BEV/SEV, 4-Valve Fibrous Skeleton, S-Curve & Risks).

import {
  FOUR_VALVE_NOTES,
  NATIVE_MORPHOLOGIES,
  TAVI_STEPS,
  UI_TEXT,
  VALVE_PLATFORMS
} from './tavi-data.js';
import { COPLANAR_PRESETS, computeTaviState } from './tavi-sim.js';
import { createTaviScene } from './tavi-scene.js';
import { createTaviFluoro } from './tavi-fluoro.js';

export function createTaviPanel({ mount, getLang }) {
  const uiState = {
    stepIndex: 0,
    valveType: 'bev',
    morphology: 'tricuspid-as',
    depthMm: 3.0,
    memSeptumMm: 4.5,
    lcaHeightMm: 11.5,
    commissuralAligned: true,
    laoRaoDeg: COPLANAR_PRESETS.coplanar.laoRaoDeg,
    craCauDeg: null, // null = locked to coplanar S-curve; finite number = live 3D orbit tilt
    cameraMode: 'cutaway', // 'cutaway' | 'inside-valve' | 'lvot-view' | 'all-valves'
    showAllValves: false,
    showConduction: true,
    beatRunning: true,
    expandedPane: null,
    playing: false,
    showAllSteps: false
  };

  let scene3d = null;
  let fluoro = null;
  let playTimer = 0;

  mount.innerHTML = `
    <section class="tavi-hero">
      <div class="tavi-hero-text">
        <div class="tavi-kicker" data-tavi="kicker"></div>
        <h1 class="tavi-title" data-tavi="heading"></h1>
        <p class="tavi-lead" data-tavi="lead"></p>
      </div>
      <div class="tavi-morph-box">
        <label class="tavi-mini-ctrl">
          <span data-tavi="morphLabel"></span>
          <select data-tavi-morph></select>
        </label>
        <p class="tavi-morph-note" data-tavi="morphNote"></p>
      </div>
    </section>

    <div class="tavi-top-row">
      <div class="angio-sys-tabs" role="tablist" data-tavi-platforms></div>
      <div class="tavi-param-strip">
        <label class="tavi-slider-pill">
          <span data-tavi="depthLabel"></span>
          <div><input type="range" min="0" max="8" step="0.5" value="3.0" data-param="depthMm" /><strong data-val="depthMm">3.0 mm</strong></div>
        </label>
        <label class="tavi-slider-pill">
          <span data-tavi="msLabel"></span>
          <div><input type="range" min="2" max="8" step="0.5" value="4.5" data-param="memSeptumMm" /><strong data-val="memSeptumMm">4.5 mm</strong></div>
        </label>
        <label class="tavi-slider-pill">
          <span data-tavi="lcaLabel"></span>
          <div><input type="range" min="6" max="18" step="0.5" value="11.5" data-param="lcaHeightMm" /><strong data-val="lcaHeightMm">11.5 mm</strong></div>
        </label>
        <button type="button" class="angio-tool-btn active" data-tavi-comm></button>
      </div>
    </div>

    <div class="tavi-risk-row">
      <div class="tavi-risk-card" data-risk-card="ppi">
        <span data-tavi="riskPpi"></span>
        <strong data-risk-val="ppi"></strong>
      </div>
      <div class="tavi-risk-card" data-risk-card="coro">
        <span data-tavi="riskCoro"></span>
        <strong data-risk-val="coro"></strong>
      </div>
      <div class="tavi-risk-card" data-risk-card="pvl">
        <span data-tavi="riskPvl"></span>
        <strong data-risk-val="pvl"></strong>
      </div>
      <div class="tavi-risk-card" data-risk-card="hemo">
        <span data-tavi="hemoGrad"></span>
        <strong data-risk-val="hemo"></strong>
      </div>
    </div>

    <section class="tavi-stage" data-tavi-stage>
      <div class="tavi-pane tavi-pane-3d">
        <div class="tavi-pane-head">
          <span class="tavi-pane-badge" data-tavi="panel3d"></span>
          <div class="tavi-pills">
            <button type="button" class="tavi-pill active" data-cam="cutaway"></button>
            <button type="button" class="tavi-pill" data-cam="inside-valve"></button>
            <button type="button" class="tavi-pill" data-cam="lvot-view"></button>
            <button type="button" class="tavi-pill" data-cam="all-valves"></button>
          </div>
          <button type="button" class="angio-tool-btn" data-expand="3d"></button>
        </div>

        <div class="tavi-layer-bar">
          <button type="button" class="tavi-pill active" data-opt="allValves"></button>
          <button type="button" class="tavi-pill active" data-opt="conduction"></button>
          <button type="button" class="tavi-pill active" data-opt="beat"></button>
          <span class="tavi-pacing-badge" data-tavi="pacingBadge" hidden></span>
        </div>

        <div class="tavi-canvas-wrap" data-tavi-3d>
          <div class="tavi-3d-angle" data-tavi-3d-angle>LAO 12° · CAU 10°</div>
        </div>
      </div>

      <div class="tavi-pane tavi-pane-fluoro">
        <div class="tavi-pane-head">
          <span class="tavi-pane-badge" data-tavi="panelFluoro"></span>
          <div class="tavi-pills">
            <button type="button" class="tavi-pill active" data-proj="coplanar"></button>
            <button type="button" class="tavi-pill" data-proj="overlap"></button>
          </div>
          <button type="button" class="angio-tool-btn" data-expand="fluoro"></button>
        </div>

        <div class="tavi-scurve-bar">
          <span data-tavi="sCurveSlider"></span>
          <input type="range" min="-50" max="50" step="2" value="12" data-tavi-lao />
          <strong data-val="carm">LAO 12° · CAU 10°</strong>
        </div>

        <div class="tavi-canvas-wrap">
          <canvas data-tavi-fluoro></canvas>
        </div>
      </div>
    </section>

    <section class="tavi-timeline">
      <div class="tavi-scrubber-row">
        <input type="range" min="0" max="${TAVI_STEPS.length - 1}" value="0" class="tavi-scrubber" data-tavi-scrubber />
        <div class="tavi-step-dots" data-tavi-dots></div>
      </div>

      <div class="tavi-step-grid">
        <div>
          <div class="tavi-step-meta">
            <span class="tavi-step-kicker" data-tavi="stepOf"></span>
            <span class="tavi-plat-summary" data-tavi="platSummary"></span>
          </div>
          <h2 class="tavi-step-title" data-tavi="stepTitle"></h2>
          <p class="tavi-step-note" data-tavi="stepNote"></p>
        </div>
        <div class="tavi-controls">
          <button type="button" class="angio-tool-btn" data-act="undo"></button>
          <button type="button" class="tavi-primary-btn" data-act="next"></button>
          <button type="button" class="angio-tool-btn" data-act="play"></button>
          <button type="button" class="angio-tool-btn" data-act="restart"></button>
          <button type="button" class="angio-tool-btn" data-act="all"></button>
        </div>
      </div>

      <ol class="tavi-all-steps" data-tavi-all hidden></ol>
    </section>

    <section class="tavi-valves-strip">
      <h2 class="tavi-valves-title" data-tavi="valvesSectionTitle"></h2>
      <div class="tavi-valves-grid" data-tavi-valves-cards></div>
    </section>
  `;

  const q = (sel) => mount.querySelector(sel);
  const qa = (sel) => [...mount.querySelectorAll(sel)];
  const t = () => UI_TEXT[getLang()] || UI_TEXT.tr;
  const pick = (b) => (b ? (b[getLang()] || b.tr) : '');

  function formatCarmAngle(laoRaoDeg, craCauDeg) {
    const side = laoRaoDeg >= 0 ? 'LAO' : 'RAO';
    const tilt = craCauDeg >= 0 ? 'CRA' : 'CAU';
    return `${side} ${Math.round(Math.abs(laoRaoDeg))}° · ${tilt} ${Math.round(Math.abs(craCauDeg))}°`;
  }

  scene3d = createTaviScene({
    container: q('[data-tavi-3d]'),
    onOrbitAngles({ laoRaoDeg, craCauDeg }) {
      uiState.laoRaoDeg = laoRaoDeg;
      uiState.craCauDeg = craCauDeg;
      const sim = computeTaviState(uiState);
      fluoro.setState(sim);
      const label = formatCarmAngle(sim.params.laoRaoDeg, sim.params.craCauDeg);
      q('[data-val="carm"]').textContent = label;
      const badge3d = q('[data-tavi-3d-angle]');
      if (badge3d) badge3d.textContent = label;
      q('[data-tavi-lao]').value = String(Math.max(-50, Math.min(50, Math.round(sim.params.laoRaoDeg))));
      const onS = Math.abs(sim.params.craCauDeg - sim.params.coplanarCraCauDeg) <= 4;
      q('[data-proj="coplanar"]').classList.toggle('active', onS && Math.abs(sim.params.laoRaoDeg - 12) <= 3);
      q('[data-proj="overlap"]').classList.toggle('active', onS && Math.abs(sim.params.laoRaoDeg + 16) <= 3);
    }
  });
  fluoro = createTaviFluoro(q('[data-tavi-fluoro]'));

  function stopPlay() {
    uiState.playing = false;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = 0;
    }
  }

  function levelLabel(lvl) {
    const text = t();
    if (lvl === 'high') return text.riskHigh;
    if (lvl === 'moderate') return text.riskMod;
    return text.riskLow;
  }

  function pvlLabel(lvl) {
    const text = t();
    if (lvl === 'moderate') return text.pvlMod;
    if (lvl === 'mild') return text.pvlMild;
    return text.pvlNone;
  }

  function syncSim() {
    const sim = computeTaviState(uiState);
    scene3d.setOptions({
      allValves: uiState.showAllValves,
      conduction: uiState.showConduction,
      beat: uiState.beatRunning
    });
    scene3d.setState(sim);
    fluoro.setState(sim);

    const text = t();
    q('[data-tavi="morphNote"]').textContent = pick(sim.morphology.note);
    q('[data-tavi="platSummary"]').textContent = pick(sim.platform.summary);
    q('[data-tavi="stepOf"]').textContent = text.stepOf(uiState.stepIndex + 1, TAVI_STEPS.length);
    q('[data-tavi="stepTitle"]').textContent = pick(sim.step.title);
    q('[data-tavi="stepNote"]').textContent = pick(sim.step.note);
    q('[data-tavi="pacingBadge"]').hidden = !sim.devices.rapidPacing;

    // Parameter readouts
    q('[data-val="depthMm"]').textContent = `${uiState.depthMm.toFixed(1)} mm`;
    q('[data-val="memSeptumMm"]').textContent = `${uiState.memSeptumMm.toFixed(1)} mm`;
    q('[data-val="lcaHeightMm"]').textContent = `${uiState.lcaHeightMm.toFixed(1)} mm`;
    const angleLabel = formatCarmAngle(sim.params.laoRaoDeg, sim.params.craCauDeg);
    q('[data-val="carm"]').textContent = angleLabel;
    const badge3d = q('[data-tavi-3d-angle]');
    if (badge3d) {
      badge3d.textContent = angleLabel;
      badge3d.hidden = uiState.cameraMode !== 'cutaway';
    }
    q('[data-tavi-lao]').value = String(Math.max(-50, Math.min(50, Math.round(sim.params.laoRaoDeg))));

    // Risk cards
    const setRisk = (key, level, labelText) => {
      const card = q(`[data-risk-card="${key}"]`);
      card.dataset.level = level;
      q(`[data-risk-val="${key}"]`).textContent = labelText;
    };
    setRisk('ppi', sim.risks.ppiLevel, `${levelLabel(sim.risks.ppiLevel)} (~${sim.risks.ppiPct}%)`);
    setRisk('coro', sim.risks.coroLevel, levelLabel(sim.risks.coroLevel));
    setRisk('pvl', sim.risks.pvlLevel === 'none' ? 'low' : (sim.risks.pvlLevel === 'mild' ? 'moderate' : 'high'), pvlLabel(sim.risks.pvlLevel));
    setRisk('hemo', sim.stepIndex >= 5 ? 'low' : 'moderate', `${sim.risks.meanGradientMmHg} mmHg · ${sim.risks.avaCm2.toFixed(2)} cm²`);

    // Scrubber + step dots
    q('[data-tavi-scrubber]').value = String(uiState.stepIndex);
    q('[data-tavi-dots]').innerHTML = TAVI_STEPS.map((s, i) => `
      <button type="button" class="tavi-dot ${i === uiState.stepIndex ? 'active' : ''} ${i < uiState.stepIndex ? 'done' : ''}"
        data-jump="${i}" title="${i + 1}. ${pick(s.title)}">${i + 1}</button>
    `).join('');

    // All steps
    const list = q('[data-tavi-all]');
    list.hidden = !uiState.showAllSteps;
    list.innerHTML = TAVI_STEPS.map((s, i) => `
      <li class="${i === uiState.stepIndex ? 'active' : ''}">
        <button type="button" data-jump="${i}">
          <strong>${i + 1}. ${pick(s.title)}</strong>
          <span>${pick(s.note)}</span>
        </button>
      </li>
    `).join('');

    // Controls
    q('[data-act="undo"]').disabled = uiState.stepIndex === 0;
    const nextStep = TAVI_STEPS[uiState.stepIndex + 1];
    q('[data-act="next"]').textContent = nextStep ? `${pick(nextStep.action)} →` : `${text.restart} ↺`;
    q('[data-act="play"]').textContent = uiState.playing ? text.pause : text.play;
    q('[data-act="play"]').classList.toggle('active', uiState.playing);

    // Projection preset highlight
    const onS = Math.abs(sim.params.craCauDeg - sim.params.coplanarCraCauDeg) <= 4;
    q('[data-proj="coplanar"]').classList.toggle('active', onS && Math.abs(sim.params.laoRaoDeg - 12) <= 3);
    q('[data-proj="overlap"]').classList.toggle('active', onS && Math.abs(sim.params.laoRaoDeg + 16) <= 3);
  }

  function render() {
    const text = t();
    for (const key of [
      'kicker', 'heading', 'lead', 'morphLabel', 'depthLabel', 'msLabel', 'lcaLabel',
      'riskPpi', 'riskCoro', 'riskPvl', 'hemoGrad', 'panel3d', 'panelFluoro',
      'sCurveSlider', 'pacingBadge', 'valvesSectionTitle'
    ]) {
      const el = q(`[data-tavi="${key}"]`);
      if (el) el.textContent = text[key];
    }

    q('[data-tavi-platforms]').innerHTML = VALVE_PLATFORMS.map((p) => `
      <button type="button" role="tab" class="angio-sys-btn ${p.id === uiState.valveType ? 'active' : ''}"
        aria-selected="${p.id === uiState.valveType}" data-platform="${p.id}">
        ${pick(p.name)}
      </button>
    `).join('');

    q('[data-tavi-morph]').innerHTML = NATIVE_MORPHOLOGIES.map((m) => `
      <option value="${m.id}" ${m.id === uiState.morphology ? 'selected' : ''}>${pick(m.name)}</option>
    `).join('');

    const commBtn = q('[data-tavi-comm]');
    commBtn.textContent = `${text.commAlign}: ${uiState.commissuralAligned ? 'ON' : 'OFF'}`;
    commBtn.classList.toggle('active', uiState.commissuralAligned);

    q('[data-cam="cutaway"]').textContent = text.camCut;
    q('[data-cam="inside-valve"]').textContent = text.camInside;
    q('[data-cam="lvot-view"]').textContent = text.camLvot;
    q('[data-cam="all-valves"]').textContent = text.camAllValves;
    qa('[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === uiState.cameraMode));

    q('[data-opt="allValves"]').textContent = text.toggleAllValves;
    q('[data-opt="allValves"]').classList.toggle('active', uiState.showAllValves);
    q('[data-opt="conduction"]').textContent = text.toggleConduction;
    q('[data-opt="conduction"]').classList.toggle('active', uiState.showConduction);
    q('[data-opt="beat"]').textContent = text.beatToggle;
    q('[data-opt="beat"]').classList.toggle('active', uiState.beatRunning);

    q('[data-proj="coplanar"]').textContent = text.viewCoplanar;
    q('[data-proj="overlap"]').textContent = text.viewOverlap;

    qa('[data-expand]').forEach((b) => {
      b.textContent = uiState.expandedPane === b.dataset.expand ? text.collapse : text.expand;
    });
    q('[data-tavi-stage]').dataset.expanded = uiState.expandedPane || '';

    q('[data-act="undo"]').textContent = text.undo;
    q('[data-act="restart"]').textContent = text.restart;
    q('[data-act="all"]').textContent = text.allSteps;
    q('[data-act="all"]').classList.toggle('active', uiState.showAllSteps);

    q('[data-tavi-valves-cards]').innerHTML = FOUR_VALVE_NOTES.map((v) => `
      <article class="tavi-valve-card">
        <h3><i style="background:${v.color}"></i>${pick(v.name)}</h3>
        <p>${pick(v.detail)}</p>
      </article>
    `).join('');

    syncSim();
  }

  mount.addEventListener('click', (e) => {
    const platBtn = e.target.closest('[data-platform]');
    if (platBtn) {
      uiState.valveType = platBtn.dataset.platform;
      // Switch to optimal default fluoroscopy view for each platform and sync 3D orbit!
      uiState.laoRaoDeg = uiState.valveType === 'sev' ? COPLANAR_PRESETS.overlap.laoRaoDeg : COPLANAR_PRESETS.coplanar.laoRaoDeg;
      uiState.craCauDeg = null;
      const sim = computeTaviState(uiState);
      scene3d.setProjectionAngles(sim.params.laoRaoDeg, sim.params.craCauDeg);
      render();
      return;
    }

    if (e.target.closest('[data-tavi-comm]')) {
      uiState.commissuralAligned = !uiState.commissuralAligned;
      render();
      return;
    }

    const camBtn = e.target.closest('[data-cam]');
    if (camBtn) {
      uiState.cameraMode = camBtn.dataset.cam;
      if (uiState.cameraMode === 'all-valves') uiState.showAllValves = true;
      scene3d.setCameraMode(uiState.cameraMode);
      render();
      return;
    }

    const optBtn = e.target.closest('[data-opt]');
    if (optBtn) {
      const k = optBtn.dataset.opt;
      if (k === 'allValves') uiState.showAllValves = !uiState.showAllValves;
      else if (k === 'conduction') uiState.showConduction = !uiState.showConduction;
      else if (k === 'beat') uiState.beatRunning = !uiState.beatRunning;
      render();
      return;
    }

    const projBtn = e.target.closest('[data-proj]');
    if (projBtn) {
      const p = COPLANAR_PRESETS[projBtn.dataset.proj];
      if (p) {
        uiState.laoRaoDeg = p.laoRaoDeg;
        uiState.craCauDeg = null;
        const sim = computeTaviState(uiState);
        scene3d.setProjectionAngles(sim.params.laoRaoDeg, sim.params.craCauDeg);
        syncSim();
      }
      return;
    }

    const exp = e.target.closest('[data-expand]');
    if (exp) {
      uiState.expandedPane = uiState.expandedPane === exp.dataset.expand ? null : exp.dataset.expand;
      render();
      setTimeout(() => scene3d.resize(), 40);
      return;
    }

    const jump = e.target.closest('[data-jump]');
    if (jump) {
      stopPlay();
      uiState.stepIndex = Number(jump.dataset.jump) || 0;
      syncSim();
      return;
    }

    const actBtn = e.target.closest('[data-act]');
    if (actBtn) {
      const act = actBtn.dataset.act;
      if (act === 'undo') {
        stopPlay();
        uiState.stepIndex = Math.max(0, uiState.stepIndex - 1);
        syncSim();
      } else if (act === 'next') {
        stopPlay();
        uiState.stepIndex = uiState.stepIndex < TAVI_STEPS.length - 1 ? uiState.stepIndex + 1 : 0;
        syncSim();
      } else if (act === 'restart') {
        stopPlay();
        uiState.stepIndex = 0;
        syncSim();
      } else if (act === 'all') {
        uiState.showAllSteps = !uiState.showAllSteps;
        render();
      } else if (act === 'play') {
        if (uiState.playing) {
          stopPlay();
          syncSim();
        } else {
          if (uiState.stepIndex >= TAVI_STEPS.length - 1) uiState.stepIndex = 0;
          uiState.playing = true;
          syncSim();
          playTimer = setInterval(() => {
            if (uiState.stepIndex < TAVI_STEPS.length - 1) {
              uiState.stepIndex += 1;
              syncSim();
            } else {
              stopPlay();
              syncSim();
            }
          }, 1800);
        }
      }
    }
  });

  mount.addEventListener('input', (e) => {
    if (e.target.matches('[data-tavi-scrubber]')) {
      stopPlay();
      uiState.stepIndex = Number(e.target.value) || 0;
      syncSim();
    } else if (e.target.matches('[data-tavi-lao]')) {
      uiState.laoRaoDeg = Number(e.target.value) || 0;
      uiState.craCauDeg = null;
      const sim = computeTaviState(uiState);
      scene3d.setProjectionAngles(sim.params.laoRaoDeg, sim.params.craCauDeg);
      syncSim();
    } else if (e.target.matches('[data-param]')) {
      uiState[e.target.dataset.param] = Number(e.target.value);
      syncSim();
    }
  });

  q('[data-tavi-morph]').addEventListener('change', (e) => {
    uiState.morphology = e.target.value;
    syncSim();
  });

  render();

  return {
    render,
    getState: () => ({ ...uiState }),
    setCameraMode(mode) {
      uiState.cameraMode = mode;
      if (mode === 'all-valves') uiState.showAllValves = true;
      scene3d.setCameraMode(mode);
      render();
    },
    destroy() {
      stopPlay();
      scene3d?.destroy();
      fluoro?.destroy();
    }
  };
}
