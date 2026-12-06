// Sentinel Cerebral Embolic Protection Studio · Interactive UI Panel.

import {
  ARCH_VARIANTS,
  COMPONENTS_LEGEND,
  PHASES,
  SENTINEL_STEPS,
  UI_TEXT
} from './sentinel-data.js';
import { computeSentinelState } from './sentinel-sim.js';
import { createSentinelArchScene, createSentinelHandleScene } from './sentinel-scene.js';

export function createSentinelPanel({ mount, getLang }) {
  const uiState = {
    stepIndex: 0,
    archType: 'type1',
    fluoroscopy: false,
    expandedPane: null, // null | 'arch' | 'handle'
    playing: false,
    showAllSteps: false,
    visibility: Object.fromEntries(COMPONENTS_LEGEND.map((c) => [c.id, true]))
  };

  let archScene = null;
  let handleScene = null;
  let playTimer = 0;

  mount.innerHTML = `
    <section class="sen-hero">
      <div class="sen-hero-text">
        <div class="sen-kicker" data-sen="kicker"></div>
        <h1 class="sen-title" data-sen="heading"></h1>
        <p class="sen-lead" data-sen="lead"></p>
      </div>
      <div class="sen-arch-picker">
        <label class="sen-mini-ctrl">
          <span data-sen="archLabel"></span>
          <select data-sen-arch></select>
        </label>
        <p class="sen-arch-note" data-sen="archNote"></p>
      </div>
    </section>

    <div class="sen-phase-bar" data-sen-phases></div>

    <section class="sen-stage" data-sen-stage>
      <div class="sen-pane sen-pane-arch" data-sen-pane="arch">
        <div class="sen-pane-head">
          <span class="sen-pane-badge" data-sen="panelArch"></span>
          <div class="sen-pane-actions">
            <button type="button" class="angio-tool-btn" data-sen-fluoro></button>
            <button type="button" class="angio-tool-btn" data-expand="arch"></button>
          </div>
        </div>
        <div class="sen-canvas-wrap" data-sen-arch-3d></div>
        <div class="sen-inside-bar">
          <span class="sen-inside-title" data-sen="whatsInside"></span>
          <div class="sen-inside-chips" data-sen-chips></div>
        </div>
      </div>

      <div class="sen-pane sen-pane-handle" data-sen-pane="handle">
        <div class="sen-pane-head">
          <span class="sen-pane-badge" data-sen="panelHandle"></span>
          <div class="sen-lock-pills">
            <span class="sen-lock-pill" data-lock="front"></span>
            <span class="sen-lock-pill" data-lock="rear"></span>
          </div>
          <button type="button" class="angio-tool-btn" data-expand="handle"></button>
        </div>
        <div class="sen-canvas-wrap" data-sen-handle-3d></div>
        <div class="sen-handle-guide">
          <span><strong>Slider 1</strong> · Prox Filter</span>
          <span><strong>Knob 2</strong> · Articulation</span>
          <span><strong>Rear</strong> · Retract / Torque</span>
          <span><strong>Slider 3</strong> · Dist Filter</span>
        </div>
      </div>
    </section>

    <section class="sen-timeline">
      <div class="sen-scrubber-row">
        <input type="range" min="0" max="${SENTINEL_STEPS.length - 1}" value="0" class="sen-scrubber" data-sen-scrubber />
        <div class="sen-step-dots" data-sen-dots></div>
      </div>

      <div class="sen-step-grid">
        <div>
          <div class="sen-step-kicker" data-sen="stepOf"></div>
          <h2 class="sen-step-title" data-sen="stepTitle"></h2>
          <p class="sen-step-note" data-sen="stepNote"></p>
          <p class="sen-unprotected" data-sen="unprotectedNote"></p>
        </div>
        <div class="sen-controls">
          <button type="button" class="angio-tool-btn" data-act="undo"></button>
          <button type="button" class="sen-primary-btn" data-act="next"></button>
          <button type="button" class="angio-tool-btn" data-act="play"></button>
          <button type="button" class="angio-tool-btn" data-act="restart"></button>
          <button type="button" class="angio-tool-btn" data-act="all"></button>
        </div>
      </div>

      <ol class="sen-all-steps" data-sen-all hidden></ol>
    </section>
  `;

  const q = (sel) => mount.querySelector(sel);
  const qa = (sel) => [...mount.querySelectorAll(sel)];
  const t = () => UI_TEXT[getLang()] || UI_TEXT.tr;
  const pick = (b) => (b ? (b[getLang()] || b.tr) : '');

  archScene = createSentinelArchScene({ container: q('[data-sen-arch-3d]') });
  handleScene = createSentinelHandleScene({ container: q('[data-sen-handle-3d]') });

  function stopPlay() {
    uiState.playing = false;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = 0;
    }
  }

  function syncSim() {
    const sim = computeSentinelState(uiState.stepIndex, uiState.archType);
    archScene.setFluoroscopy(uiState.fluoroscopy);
    archScene.setState(sim);
    handleScene.setState(sim);

    const text = t();
    const archObj = ARCH_VARIANTS.find((a) => a.id === uiState.archType) || ARCH_VARIANTS[0];
    q('[data-sen="archNote"]').textContent = pick(archObj.note);
    q('[data-sen="panelArch"]').textContent = sim.devices.tableMode ? text.panelTable : text.panelArch;
    q('[data-sen="stepOf"]').textContent = text.stepOf(uiState.stepIndex + 1, SENTINEL_STEPS.length);
    q('[data-sen="stepTitle"]').textContent = pick(sim.step.title);
    q('[data-sen="stepNote"]').textContent = pick(sim.step.effect);
    q('[data-sen="unprotectedNote"]').hidden = sim.step.phase !== 'tavr';

    // Lock badges
    const fl = q('[data-lock="front"]');
    const rl = q('[data-lock="rear"]');
    const flOpen = sim.handle.frontLock === 'open';
    const rlOpen = sim.handle.rearLock === 'open';
    fl.textContent = `${text.frontLockLabel}: ${flOpen ? text.lockOpen : text.lockClosed}`;
    fl.classList.toggle('open', flOpen);
    rl.textContent = `${text.rearLockLabel}: ${rlOpen ? text.lockOpen : text.lockClosed}`;
    rl.classList.toggle('open', rlOpen);

    // Phase bar active highlight
    qa('[data-phase]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.phase === sim.step.phase);
    });

    // Scrubber + dots
    q('[data-sen-scrubber]').value = String(uiState.stepIndex);
    q('[data-sen-dots]').innerHTML = SENTINEL_STEPS.map((s, i) => `
      <button type="button" class="sen-dot ${i === uiState.stepIndex ? 'active' : ''} ${i < uiState.stepIndex ? 'done' : ''}"
        data-jump="${i}" title="${i + 1}. ${pick(s.title)}">${i + 1}</button>
    `).join('');

    // All steps list
    const list = q('[data-sen-all]');
    list.hidden = !uiState.showAllSteps;
    list.innerHTML = SENTINEL_STEPS.map((s, i) => `
      <li class="${i === uiState.stepIndex ? 'active' : ''}">
        <button type="button" data-jump="${i}">
          <strong>${i + 1}. ${pick(s.title)}</strong>
          <span>${pick(s.effect)}</span>
        </button>
      </li>
    `).join('');

    // Controls
    q('[data-act="undo"]').disabled = uiState.stepIndex === 0;
    const nextStep = SENTINEL_STEPS[uiState.stepIndex + 1];
    q('[data-act="next"]').textContent = nextStep ? `${pick(nextStep.action)} →` : `${text.restart} ↺`;
    q('[data-act="play"]').textContent = uiState.playing ? text.pause : text.play;
    q('[data-act="play"]').classList.toggle('active', uiState.playing);
  }

  function render() {
    const text = t();
    for (const key of ['kicker', 'heading', 'lead', 'archLabel', 'panelHandle', 'whatsInside', 'unprotectedNote']) {
      const el = q(`[data-sen="${key}"]`);
      if (el) el.textContent = text[key];
    }

    q('[data-sen-arch]').innerHTML = ARCH_VARIANTS.map((a) => `
      <option value="${a.id}" ${a.id === uiState.archType ? 'selected' : ''}>${pick(a.name)}</option>
    `).join('');

    q('[data-sen-phases]').innerHTML = PHASES.map((p) => {
      const firstIdx = SENTINEL_STEPS.findIndex((s) => s.phase === p.id);
      return `<button type="button" class="angio-sys-btn" data-phase="${p.id}" data-jump="${Math.max(0, firstIdx)}">${pick(p.label)}</button>`;
    }).join('');

    q('[data-sen-chips]').innerHTML = COMPONENTS_LEGEND.map((c) => `
      <button type="button" class="sen-chip ${uiState.visibility[c.id] ? 'active' : ''}"
        aria-pressed="${uiState.visibility[c.id]}" data-vis="${c.id}">
        <i style="background:${c.color}"></i>${pick(c.label)}
      </button>
    `).join('');

    const fBtn = q('[data-sen-fluoro]');
    fBtn.textContent = text.fluoroToggle;
    fBtn.classList.toggle('active', uiState.fluoroscopy);

    qa('[data-expand]').forEach((b) => {
      b.textContent = uiState.expandedPane === b.dataset.expand ? text.collapse : text.expand;
    });
    q('[data-sen-stage]').dataset.expanded = uiState.expandedPane || '';

    q('[data-act="undo"]').textContent = text.undo;
    q('[data-act="restart"]').textContent = text.restart;
    q('[data-act="all"]').textContent = text.allSteps;
    q('[data-act="all"]').classList.toggle('active', uiState.showAllSteps);

    syncSim();
  }

  mount.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      stopPlay();
      uiState.stepIndex = Number(jump.dataset.jump) || 0;
      syncSim();
      return;
    }

    const visBtn = e.target.closest('[data-vis]');
    if (visBtn) {
      const id = visBtn.dataset.vis;
      uiState.visibility[id] = !uiState.visibility[id];
      archScene.setVisibility(id, uiState.visibility[id]);
      render();
      return;
    }

    if (e.target.closest('[data-sen-fluoro]')) {
      uiState.fluoroscopy = !uiState.fluoroscopy;
      render();
      return;
    }

    const exp = e.target.closest('[data-expand]');
    if (exp) {
      uiState.expandedPane = uiState.expandedPane === exp.dataset.expand ? null : exp.dataset.expand;
      render();
      setTimeout(() => {
        archScene.resize();
        handleScene.resize();
      }, 40);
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
        uiState.stepIndex = uiState.stepIndex < SENTINEL_STEPS.length - 1 ? uiState.stepIndex + 1 : 0;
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
          if (uiState.stepIndex >= SENTINEL_STEPS.length - 1) uiState.stepIndex = 0;
          uiState.playing = true;
          syncSim();
          playTimer = setInterval(() => {
            if (uiState.stepIndex < SENTINEL_STEPS.length - 1) {
              uiState.stepIndex += 1;
              syncSim();
            } else {
              stopPlay();
              syncSim();
            }
          }, 1700);
        }
      }
    }
  });

  q('[data-sen-scrubber]').addEventListener('input', (e) => {
    stopPlay();
    uiState.stepIndex = Number(e.target.value) || 0;
    syncSim();
  });

  q('[data-sen-arch]').addEventListener('change', (e) => {
    uiState.archType = e.target.value;
    syncSim();
  });

  render();

  return {
    render,
    getState: () => ({ ...uiState }),
    destroy() {
      stopPlay();
      archScene?.destroy();
      handleScene?.destroy();
    }
  };
}
