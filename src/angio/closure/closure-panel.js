// Vascular Closure Devices Studio · Interactive UI Panel (5 devices, 17 mistake simulations, Intraluminal camera).

import {
  CLOSURE_DEVICES,
  DEVICE_BY_ID,
  HIGHLIGHT_PARTS,
  UI_TEXT
} from './closure-data.js';
import { computeClosureState } from './closure-sim.js';
import { createClosureGroinScene, createClosureHandsScene } from './closure-scene.js';

export function createClosurePanel({ mount, getLang }) {
  const uiState = {
    deviceId: 'proglide',
    stepIndex: 0,
    activeMistakeId: null,
    cameraMode: 'cutaway', // 'cutaway' | 'intraluminal' | 'top'
    highlightId: null,
    expandedPane: null, // null | 'inside' | 'hands'
    playing: false,
    showAllSteps: false
  };

  let groinScene = null;
  let handsScene = null;
  let playTimer = 0;

  mount.innerHTML = `
    <section class="clo-hero">
      <div class="clo-hero-text">
        <div class="clo-kicker" data-clo="kicker"></div>
        <h1 class="clo-title" data-clo="heading"></h1>
        <p class="clo-lead" data-clo="lead"></p>
      </div>
      <div class="clo-safe-pill" data-clo="safeZoneNote"></div>
    </section>

    <div class="angio-sys-row">
      <div class="angio-sys-tabs" role="tablist" data-clo-devices></div>
    </div>

    <div class="clo-phase-row" data-clo-phases></div>

    <section class="clo-stage" data-clo-stage>
      <div class="clo-pane clo-pane-inside">
        <div class="clo-pane-head">
          <span class="clo-pane-badge" data-clo="panelInside"></span>
          <div class="clo-pills">
            <button type="button" class="clo-pill active" data-cam="cutaway"></button>
            <button type="button" class="clo-pill" data-cam="intraluminal"></button>
            <button type="button" class="clo-pill" data-cam="top"></button>
          </div>
          <div class="clo-pane-tools">
            <button type="button" class="angio-tool-btn" data-zoom="inside-out">−</button>
            <button type="button" class="angio-tool-btn" data-zoom="inside-in">+</button>
            <button type="button" class="angio-tool-btn" data-expand="inside"></button>
          </div>
        </div>

        <div class="clo-bleed-bar" data-clo-bleed hidden></div>
        <div class="clo-canvas-wrap" data-clo-inside-3d></div>

        <div class="clo-hi-bar">
          <span class="clo-hi-title" data-clo="whatsInside"></span>
          <div class="clo-hi-chips" data-clo-hi-chips></div>
        </div>
      </div>

      <div class="clo-pane clo-pane-hands">
        <div class="clo-pane-head">
          <span class="clo-pane-badge" data-clo="panelHands"></span>
          <div class="clo-pane-tools">
            <button type="button" class="angio-tool-btn" data-zoom="hands-out">−</button>
            <button type="button" class="angio-tool-btn" data-zoom="hands-in">+</button>
            <button type="button" class="angio-tool-btn" data-expand="hands"></button>
          </div>
        </div>
        <div class="clo-canvas-wrap" data-clo-hands-3d></div>
        <div class="clo-dev-summary" data-clo="devSummary"></div>
      </div>
    </section>

    <section class="clo-mistake-banner" data-clo-mistake hidden>
      <div class="clo-mistake-kicker" data-clo="mistakeHeader"></div>
      <h3 class="clo-mistake-title" data-clo="mistakeTitle"></h3>
      <p class="clo-mistake-body" data-clo="mistakeBody"></p>
      <p class="clo-mistake-bailout" data-clo="mistakeBailout"></p>
      <button type="button" class="clo-mistake-undo" data-act="clear-mistake"></button>
    </section>

    <section class="clo-timeline">
      <div class="clo-scrubber-row">
        <input type="range" min="0" max="13" value="0" class="clo-scrubber" data-clo-scrubber />
        <div class="clo-step-dots" data-clo-dots></div>
      </div>

      <div class="clo-step-grid">
        <div>
          <div class="clo-step-kicker" data-clo="stepOf"></div>
          <h2 class="clo-step-title" data-clo="stepTitle"></h2>
          <p class="clo-step-note" data-clo="stepNote"></p>
          <div class="clo-mistake-btns" data-clo-mistake-btns></div>
        </div>
        <div class="clo-controls">
          <button type="button" class="angio-tool-btn" data-act="undo"></button>
          <button type="button" class="clo-primary-btn" data-act="next"></button>
          <button type="button" class="angio-tool-btn" data-act="play"></button>
          <button type="button" class="angio-tool-btn" data-act="restart"></button>
          <button type="button" class="angio-tool-btn" data-act="all"></button>
        </div>
      </div>

      <ol class="clo-all-steps" data-clo-all hidden></ol>
    </section>
  `;

  const q = (sel) => mount.querySelector(sel);
  const qa = (sel) => [...mount.querySelectorAll(sel)];
  const t = () => UI_TEXT[getLang()] || UI_TEXT.tr;
  const pick = (b) => (b ? (b[getLang()] || b.tr) : '');

  groinScene = createClosureGroinScene({ container: q('[data-clo-inside-3d]') });
  handsScene = createClosureHandsScene({ container: q('[data-clo-hands-3d]') });

  function stopPlay() {
    uiState.playing = false;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = 0;
    }
  }

  function syncSim() {
    const dev = DEVICE_BY_ID[uiState.deviceId];
    uiState.stepIndex = Math.max(0, Math.min(dev.steps.length - 1, uiState.stepIndex));
    const sim = computeClosureState(uiState.deviceId, uiState.stepIndex, uiState.activeMistakeId);
    groinScene.setState(sim);
    handsScene.setState(sim);

    const text = t();
    q('[data-clo="devSummary"]').textContent = pick(dev.summary);
    q('[data-clo="stepOf"]').textContent = text.stepOf(uiState.stepIndex + 1, dev.steps.length);
    q('[data-clo="stepTitle"]').textContent = pick(sim.step.title);
    q('[data-clo="stepNote"]').textContent = pick(sim.step.note);

    // Bleed-back live indicator bar
    const bleedEl = q('[data-clo-bleed]');
    if (sim.bleedBack === 'brisk' || sim.bleedBack === 'drip') {
      bleedEl.hidden = false;
      bleedEl.dataset.state = 'active';
      bleedEl.textContent = text.bleedActive;
    } else if (sim.bleedBack === 'stopped') {
      bleedEl.hidden = false;
      bleedEl.dataset.state = 'stopped';
      bleedEl.textContent = text.bleedStopped;
    } else {
      bleedEl.hidden = true;
    }

    // Active mistake diagnostic card
    const mBox = q('[data-clo-mistake]');
    if (sim.mistake) {
      mBox.hidden = false;
      q('[data-clo="mistakeTitle"]').textContent = pick(sim.mistake.title);
      q('[data-clo="mistakeBody"]').textContent = pick(sim.mistake.whatHappened);
      q('[data-clo="mistakeBailout"]').textContent = pick(sim.mistake.bailout);
    } else {
      mBox.hidden = true;
    }

    // Mistake trigger buttons for current step (if any!)
    const mistakes = sim.step.mistakes || [];
    q('[data-clo-mistake-btns]').innerHTML = mistakes.map((m) => `
      <button type="button" class="clo-mistake-btn ${uiState.activeMistakeId === m.id ? 'active' : ''}" data-trigger-mistake="${m.id}">
        ⚠ ${pick(m.label)}
      </button>
    `).join('');

    // Phase bar
    qa('[data-phase]').forEach((b) => b.classList.toggle('active', b.dataset.phase === sim.step.phase));

    // Scrubber + dots
    const scrub = q('[data-clo-scrubber]');
    scrub.max = String(dev.steps.length - 1);
    scrub.value = String(uiState.stepIndex);
    q('[data-clo-dots]').innerHTML = dev.steps.map((s, i) => `
      <button type="button" class="clo-dot ${i === uiState.stepIndex ? 'active' : ''} ${i < uiState.stepIndex ? 'done' : ''} ${s.mistakes?.length ? 'has-mistake' : ''}"
        data-jump="${i}" title="${i + 1}. ${pick(s.title)}">${i + 1}</button>
    `).join('');

    // All steps list
    const list = q('[data-clo-all]');
    list.hidden = !uiState.showAllSteps;
    list.innerHTML = dev.steps.map((s, i) => `
      <li class="${i === uiState.stepIndex ? 'active' : ''}">
        <button type="button" data-jump="${i}">
          <strong>${i + 1}. ${pick(s.title)}</strong>
          <span>${pick(s.note)}</span>
        </button>
      </li>
    `).join('');

    // Controls
    q('[data-act="undo"]').disabled = uiState.stepIndex === 0 && !uiState.activeMistakeId;
    const nextStep = dev.steps[uiState.stepIndex + 1];
    const nextBtn = q('[data-act="next"]');
    nextBtn.disabled = Boolean(sim.mistake);
    nextBtn.textContent = nextStep ? `${pick(nextStep.action)} →` : `${text.restart} ↺`;
    q('[data-act="play"]').textContent = uiState.playing ? text.pause : text.play;
    q('[data-act="play"]').disabled = Boolean(sim.mistake);
    q('[data-act="play"]').classList.toggle('active', uiState.playing);
  }

  function render() {
    const text = t();
    const dev = DEVICE_BY_ID[uiState.deviceId];
    for (const key of ['kicker', 'heading', 'lead', 'safeZoneNote', 'panelInside', 'panelHands', 'whatsInside', 'mistakeHeader']) {
      const el = q(`[data-clo="${key}"]`);
      if (el) el.textContent = text[key];
    }

    q('[data-clo-devices]').innerHTML = CLOSURE_DEVICES.map((d) => `
      <button type="button" role="tab" class="angio-sys-btn ${d.id === uiState.deviceId ? 'active' : ''}"
        aria-selected="${d.id === uiState.deviceId}" data-device="${d.id}">
        ${pick(d.name)} <span class="clo-dev-badge">${pick(d.badge)}</span>
      </button>
    `).join('');

    q('[data-clo-phases]').innerHTML = dev.phases.map((p) => {
      const first = dev.steps.findIndex((s) => s.phase === p.id);
      return `<button type="button" class="clo-phase-pill" data-phase="${p.id}" data-jump="${Math.max(0, first)}">${pick(p.label)}</button>`;
    }).join('');

    const hiParts = HIGHLIGHT_PARTS[uiState.deviceId] || [];
    q('[data-clo-hi-chips]').innerHTML = hiParts.map((p) => `
      <button type="button" class="clo-hi-chip ${uiState.highlightId === p.id ? 'active' : ''}"
        aria-pressed="${uiState.highlightId === p.id}" data-hi="${p.id}">
        ${pick(p.label)}
      </button>
    `).join('');

    q('[data-cam="cutaway"]').textContent = text.camCutaway;
    q('[data-cam="intraluminal"]').textContent = text.camIntraluminal;
    q('[data-cam="top"]').textContent = text.camTop;
    qa('[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === uiState.cameraMode));

    qa('[data-expand]').forEach((b) => {
      b.textContent = uiState.expandedPane === b.dataset.expand ? text.collapse : text.expand;
    });
    q('[data-clo-stage]').dataset.expanded = uiState.expandedPane || '';

    q('[data-act="undo"]').textContent = text.undo;
    q('[data-act="restart"]').textContent = text.restart;
    q('[data-act="all"]').textContent = text.allSteps;
    q('[data-act="all"]').classList.toggle('active', uiState.showAllSteps);
    q('[data-act="clear-mistake"]').textContent = text.mistakeUndo;

    syncSim();
  }

  mount.addEventListener('click', (e) => {
    const devBtn = e.target.closest('[data-device]');
    if (devBtn) {
      stopPlay();
      uiState.deviceId = devBtn.dataset.device;
      uiState.stepIndex = 0;
      uiState.activeMistakeId = null;
      uiState.highlightId = null;
      uiState.cameraMode = uiState.deviceId === 'fig8' ? 'top' : 'cutaway';
      groinScene.setCameraMode(uiState.cameraMode);
      render();
      return;
    }

    const camBtn = e.target.closest('[data-cam]');
    if (camBtn) {
      uiState.cameraMode = camBtn.dataset.cam;
      groinScene.setCameraMode(uiState.cameraMode);
      render();
      return;
    }

    const hiBtn = e.target.closest('[data-hi]');
    if (hiBtn) {
      uiState.highlightId = groinScene.setHighlight(hiBtn.dataset.hi);
      render();
      return;
    }

    const zBtn = e.target.closest('[data-zoom]');
    if (zBtn) {
      const z = zBtn.dataset.zoom;
      if (z === 'inside-in') groinScene.zoom(0.84);
      else if (z === 'inside-out') groinScene.zoom(1.18);
      else if (z === 'hands-in') handsScene.zoom(0.84);
      else if (z === 'hands-out') handsScene.zoom(1.18);
      return;
    }

    const exp = e.target.closest('[data-expand]');
    if (exp) {
      uiState.expandedPane = uiState.expandedPane === exp.dataset.expand ? null : exp.dataset.expand;
      render();
      setTimeout(() => {
        groinScene.resize();
        handsScene.resize();
      }, 40);
      return;
    }

    const mBtn = e.target.closest('[data-trigger-mistake]');
    if (mBtn) {
      stopPlay();
      uiState.activeMistakeId = uiState.activeMistakeId === mBtn.dataset.triggerMistake ? null : mBtn.dataset.triggerMistake;
      syncSim();
      return;
    }

    const jump = e.target.closest('[data-jump]');
    if (jump) {
      stopPlay();
      uiState.activeMistakeId = null;
      uiState.stepIndex = Number(jump.dataset.jump) || 0;
      syncSim();
      return;
    }

    const actBtn = e.target.closest('[data-act]');
    if (actBtn) {
      const act = actBtn.dataset.act;
      const dev = DEVICE_BY_ID[uiState.deviceId];
      if (act === 'clear-mistake') {
        uiState.activeMistakeId = null;
        syncSim();
      } else if (act === 'undo') {
        stopPlay();
        if (uiState.activeMistakeId) uiState.activeMistakeId = null;
        else uiState.stepIndex = Math.max(0, uiState.stepIndex - 1);
        syncSim();
      } else if (act === 'next') {
        stopPlay();
        uiState.activeMistakeId = null;
        uiState.stepIndex = uiState.stepIndex < dev.steps.length - 1 ? uiState.stepIndex + 1 : 0;
        syncSim();
      } else if (act === 'restart') {
        stopPlay();
        uiState.activeMistakeId = null;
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
          if (uiState.stepIndex >= dev.steps.length - 1) uiState.stepIndex = 0;
          uiState.playing = true;
          syncSim();
          playTimer = setInterval(() => {
            const cur = DEVICE_BY_ID[uiState.deviceId];
            if (uiState.stepIndex < cur.steps.length - 1) {
              uiState.stepIndex += 1;
              syncSim();
            } else {
              stopPlay();
              syncSim();
            }
          }, 1600);
        }
      }
    }
  });

  q('[data-clo-scrubber]').addEventListener('input', (e) => {
    stopPlay();
    uiState.activeMistakeId = null;
    uiState.stepIndex = Number(e.target.value) || 0;
    syncSim();
  });

  render();

  return {
    render,
    getState: () => ({ ...uiState }),
    setCameraMode(mode) {
      uiState.cameraMode = mode;
      groinScene.setCameraMode(mode);
      render();
    },
    destroy() {
      stopPlay();
      groinScene?.destroy();
      handsScene?.destroy();
    }
  };
}
