// Interactive PV Loop & MCS Hemodynamics Studio Panel
// Implements the full CathMath-inspired two-column studio + bilingual TR/EN Cardia clinical polish:
// - 6 hemodynamic sliders with hover/focus clinical tooltips
// - 15 stackable drugs (5 categories) + 18 disease states (6 categories) + 5 MCS devices (4 categories)
// - Auto-captured Ghost Baseline Loop + Snapshot / Clear Ghost / Reset Baseline
// - Smooth 380ms parameter morphing on preset clicks
// - Floating glassmorphic Hemodynamic Indices HUD (1x / 1.28x zoom, color-coded bands, AV-closed warning)
// - Optional synchronized Wiggers waveform strip + PVA energetics shading
// - Interactive 5-question board-style Clinical Vignette Quiz + Collapsible Closed-Loop Model Reference

import { solvePvLoop } from './pvloop-engine.js';
import {
  PVLOOP_SHELL_TEXT,
  SLIDER_DEFS,
  DRUG_GROUPS,
  DISEASE_GROUPS,
  MCS_GROUPS,
  WORKED_EXAMPLES,
  QUIZ_ITEMS
} from './pvloop-data.js';
import { SCENARIO_GROUPS, SCENARIO_LIST, SCENARIO_TEXT, ALL_SCENARIOS } from './pvloop-scenarios.js';
import { ALL_DRUGS, ALL_DISEASES, composePvParams, scenarioState, scenarioGhostState } from './pvloop-compose.js';
import { createPvLoopCanvas } from './pvloop-canvas.js';

export { composePvParams };

const ALL_MCS = Object.fromEntries(MCS_GROUPS.flatMap((g) => g.items).map((m) => [m.id, m]));

// Live metric formatting for the example-case card: [label, value formatter, unit]
const CASE_METRICS = Object.freeze({
  edv: ['EDV', (m) => Math.round(m.edv), 'mL'],
  esv: ['ESV', (m) => Math.round(m.esv), 'mL'],
  sv: ['SV', (m) => Math.round(m.sv), 'mL'],
  fwdSv: ['Fwd SV', (m) => Math.round(m.fwdSv), 'mL'],
  ef: ['EF', (m) => m.ef.toFixed(0), '%'],
  co: ['CO', (m) => m.co.toFixed(1), 'L/min'],
  deviceLmin: ['Device', (m) => m.deviceLmin.toFixed(1), 'L/min'],
  ao: ['Ao', (m) => `${Math.round(m.aoSys)}/${Math.round(m.aoDia)}`, 'mmHg'],
  map: ['MAP', (m) => Math.round(m.map), 'mmHg'],
  peakPlv: ['LV peak', (m) => Math.round(m.peakPlv), 'mmHg'],
  edp: ['LVEDP', (m) => m.edp.toFixed(0), 'mmHg'],
  pcwp: ['PCWP', (m) => Math.round(m.pcwp), 'mmHg'],
  rap: ['RAP', (m) => Math.round(m.rap), 'mmHg'],
  avMeanGrad: ['AV ΔP mean', (m) => Math.round(m.avMeanGrad), 'mmHg'],
  mvMeanGrad: ['MV ΔP mean', (m) => Math.round(m.mvMeanGrad), 'mmHg'],
  regurgVol: ['RVol (RF)', (m) => `${Math.round(m.regurgVol)} (${Math.round(m.rfPct)}%)`, 'mL'],
  eaEes: ['Ea/Ees', (m) => m.eaEes.toFixed(2), ''],
  pva: ['PVA', (m) => Math.round(m.pva), 'mmHg·mL']
});

function bandClass(metric, val) {
  if (metric === 'ef') return val >= 55 && val <= 72 ? 'ok' : (val >= 40 ? 'warn' : 'bad');
  if (metric === 'co') return val >= 4.0 && val <= 8.0 ? 'ok' : (val >= 3.2 ? 'warn' : 'bad');
  if (metric === 'map') return val >= 65 && val <= 112 ? 'ok' : (val >= 58 && val <= 125 ? 'warn' : 'bad');
  if (metric === 'pcwp') return val <= 13 ? 'ok' : (val <= 18 ? 'warn' : 'bad');
  if (metric === 'rap') return val <= 8 ? 'ok' : (val <= 14 ? 'warn' : 'bad');
  if (metric === 'eaEes') return val >= 0.45 && val <= 1.3 ? 'ok' : (val <= 1.7 ? 'warn' : 'bad');
  return '';
}

export function createPvLoopStudio({ mount, getLang = () => 'tr', onLangChange } = {}) {
  let lang = getLang() === 'en' ? 'en' : 'tr';
  const pick = (obj) => (obj ? (obj[lang] || obj.tr || '') : '');

  const state = {
    theme: 'dark',
    diseaseId: null,
    scenarioId: null,
    drugIds: [],
    mcsId: null,
    manualOverrides: {},
    exampleIndex: -1,
    ghostResult: null,
    hudLarge: false,
    quizIndex: 0,
    quizChoice: null,
    display: {
      showEspvr: true,
      showEdpvr: true,
      showEa: true,
      showPva: false,
      showPhase: true,
      animate: !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
      showWiggers: false
    }
  };

  let displayedParams = composePvParams(state);
  let targetParams = { ...displayedParams };
  let currentResult = solvePvLoop(displayedParams);
  let tweenRaf = 0;

  mount.innerHTML = `
    <div class="pvl-studio" data-pvl-root data-theme="dark">
      <div class="pvl-topbar">
        <div class="pvl-title-block">
          <h1 class="pvl-title" data-pvl-title></h1>
          <p class="pvl-subtitle" data-pvl-subtitle></p>
        </div>
        <div class="pvl-top-actions">
          <button type="button" class="pvl-btn pvl-btn-accent" data-pvl-example></button>
          <button type="button" class="pvl-btn" data-pvl-reset></button>
          <button type="button" class="pvl-btn" data-pvl-theme></button>
          <div class="pvl-lang-toggle" role="group" aria-label="Language">
            <button type="button" class="pvl-lang-btn" data-pvl-lang="tr">TR</button>
            <button type="button" class="pvl-lang-btn" data-pvl-lang="en">EN</button>
          </div>
        </div>
      </div>

      <div class="pvl-workspace">
        <aside class="pvl-sidebar" aria-label="Controls">
          <details class="pvl-card pvl-card-scenarios" open>
            <summary class="pvl-card-head">
              <span data-pvl-sec="scenarios"></span>
              <button type="button" class="pvl-mini-clear" data-clear="scenario" hidden></button>
            </summary>
            <div class="pvl-card-body" data-pvl-scenarios></div>
          </details>

          <details class="pvl-card" open>
            <summary class="pvl-card-head"><span data-pvl-sec="params"></span></summary>
            <div class="pvl-card-body pvl-sliders" data-pvl-sliders></div>
          </details>

          <details class="pvl-card" open>
            <summary class="pvl-card-head">
              <span data-pvl-sec="drugs"></span>
              <button type="button" class="pvl-mini-clear" data-clear="drugs" hidden></button>
            </summary>
            <div class="pvl-card-body" data-pvl-drugs></div>
          </details>

          <details class="pvl-card" open>
            <summary class="pvl-card-head">
              <span data-pvl-sec="diseases"></span>
              <button type="button" class="pvl-mini-clear" data-clear="disease" hidden></button>
            </summary>
            <div class="pvl-card-body" data-pvl-diseases></div>
          </details>

          <details class="pvl-card" open>
            <summary class="pvl-card-head">
              <span data-pvl-sec="mcs"></span>
              <button type="button" class="pvl-mini-clear" data-clear="mcs" hidden></button>
            </summary>
            <div class="pvl-card-body" data-pvl-mcs></div>
          </details>

          <details class="pvl-card">
            <summary class="pvl-card-head"><span data-pvl-sec="display"></span></summary>
            <div class="pvl-card-body pvl-toggles" data-pvl-display></div>
          </details>

          <details class="pvl-card" open>
            <summary class="pvl-card-head"><span data-pvl-sec="compare"></span></summary>
            <div class="pvl-card-body pvl-compare-row" data-pvl-compare></div>
          </details>
        </aside>

        <section class="pvl-stage-col">
          <div class="pvl-canvas-wrap" data-pvl-stage>
            <canvas class="pvl-canvas" data-pvl-canvas role="img" aria-label="Pressure-Volume Loop"></canvas>

            <div class="pvl-state-badge" data-pvl-badge hidden>
              <div class="pvl-badge-title" data-pvl-badge-title></div>
              <div class="pvl-badge-chips" data-pvl-badge-chips></div>
              <p class="pvl-badge-note" data-pvl-badge-note hidden></p>
            </div>

            <div class="pvl-hud" data-pvl-hud>
              <div class="pvl-hud-controls">
                <button type="button" class="pvl-hud-zoom" data-hud-zoom="out" aria-label="Smaller">−</button>
                <button type="button" class="pvl-hud-zoom" data-hud-zoom="in" aria-label="Larger">+</button>
              </div>
              <div class="pvl-hud-rows" data-pvl-hud-rows></div>
              <p class="pvl-hud-refusal" data-pvl-refusal hidden></p>
            </div>
          </div>

          <div class="pvl-wiggers-wrap" data-pvl-wiggers-wrap hidden>
            <canvas class="pvl-wiggers-canvas" data-pvl-wiggers-canvas role="img" aria-label="Synchronized Wiggers waveforms"></canvas>
          </div>
        </section>
      </div>

      <section class="pvl-below">
        <article class="pvl-case-card" data-pvl-case hidden aria-live="polite"></article>
        <div class="pvl-quiz-card" data-pvl-quiz></div>
        <details class="pvl-about-card" data-pvl-about></details>
        <p class="pvl-disclaimer" data-pvl-disclaimer></p>
      </section>

      <div class="pvl-tooltip" data-pvl-tooltip hidden role="tooltip"></div>
    </div>
  `;

  const root = mount.querySelector('[data-pvl-root]');
  const q = (sel) => root.querySelector(sel);
  const renderer = createPvLoopCanvas({
    pvCanvas: q('[data-pvl-canvas]'),
    wiggersCanvas: q('[data-pvl-wiggers-canvas]')
  });

  function ensureAutoGhost() {
    if (!state.ghostResult) {
      state.ghostResult = solvePvLoop(displayedParams);
    }
  }

  function animateToTarget(nextTarget, instant = false) {
    cancelAnimationFrame(tweenRaf);
    targetParams = { ...nextTarget };
    const startParams = { ...displayedParams };
    const startTs = performance.now();
    const duration = instant ? 0 : 380;

    // Discrete parameters (MCS, valve orifices, pericardial offset) switch immediately so physics topology stays coherent
    const morphKeys = ['ees', 'rs', 'vs', 'b', 'hr', 'v0', 'rvGain', 'edpA', 'periOffset'];
    const step = (now) => {
      const u = duration <= 0 ? 1 : Math.min(1, (now - startTs) / duration);
      const ease = 1 - Math.pow(1 - u, 3);
      const blended = { ...targetParams };
      for (const k of morphKeys) {
        if (Number.isFinite(startParams[k]) && Number.isFinite(targetParams[k])) {
          blended[k] = startParams[k] + (targetParams[k] - startParams[k]) * ease;
        }
      }
      displayedParams = blended;
      currentResult = solvePvLoop(displayedParams);
      renderer.setData(currentResult, state.ghostResult);
      syncSliderValues();
      renderHud();
      if (u < 1) {
        tweenRaf = requestAnimationFrame(step);
      }
    };
    step(startTs);
  }

  function syncSliderValues() {
    for (const def of SLIDER_DEFS) {
      const inp = q(`[data-sl="${def.key}"]`);
      const out = q(`[data-sl-val="${def.key}"]`);
      if (inp && document.activeElement !== inp) inp.value = String(displayedParams[def.key]);
      if (out) out.textContent = `${Number(displayedParams[def.key]).toFixed(def.decimals)}`;
    }
  }

  function renderHud() {
    const m = currentResult.metrics;
    const T = PVLOOP_SHELL_TEXT[lang];
    const noBand = !m.avOpens;

    const rows = [
      ['EDV', `${Math.round(m.edv)}`, 'mL', ''],
      ['SV', `${Math.round(m.sv)}`, 'mL', '']
    ];
    if (m.regurgVol > 2 || m.deviceLmin > 0.1 || !m.avOpens) {
      rows.push(['Fwd SV', `${Math.round(m.fwdSv)}`, 'mL', '']);
    }
    rows.push(
      ['EF', `${m.ef.toFixed(1)}`, '%', noBand ? '' : bandClass('ef', m.ef)],
      ['CO', `${m.co.toFixed(1)}`, 'L/min', bandClass('co', m.co)]
    );
    if (m.deviceLmin > 0.1) {
      rows.push(['Device', `${m.deviceLmin.toFixed(1)}`, 'L/min', 'mcs']);
    }
    rows.push(
      ['Ao', `${Math.round(m.aoSys)}/${Math.round(m.aoDia)}`, 'mmHg', ''],
      ['MAP', `${Math.round(m.map)}`, 'mmHg', bandClass('map', m.map)],
      ['ESP', `${Math.round(m.esp)}`, 'mmHg', ''],
      ['EDP', `${m.edp.toFixed(1)}`, 'mmHg', ''],
      ['PCWP', `${Math.round(m.pcwp)}`, 'mmHg', bandClass('pcwp', m.pcwp)],
      ['RAP', `${Math.round(m.rap)}`, 'mmHg', bandClass('rap', m.rap)],
      ['Ea', `${m.ea.toFixed(2)}`, 'mmHg/mL', ''],
      ['Ea/Ees', `${m.eaEes.toFixed(2)}`, '', noBand ? '' : bandClass('eaEes', m.eaEes)],
      ['SW', `${Math.round(m.sw)}`, 'mmHg·mL', '']
    );
    if (state.display.showPva) {
      rows.push(['PVA', `${Math.round(m.pva)}`, 'mmHg·mL', '']);
    }
    if (m.avMeanGrad >= 18) {
      rows.push(['AV ΔP', `${Math.round(m.avMeanGrad)}`, 'mmHg', 'bad']);
    }
    if (m.mvMeanGrad >= 5) {
      rows.push(['MV ΔP', `${Math.round(m.mvMeanGrad)}`, 'mmHg', m.mvMeanGrad >= 10 ? 'bad' : 'warn']);
    }
    if (m.regurgVol > 4) {
      rows.push(['RVol', `${Math.round(m.regurgVol)} (${Math.round(m.rfPct)}%)`, 'mL', 'warn']);
    }

    q('[data-pvl-hud-rows]').innerHTML = rows.map(([k, v, u, cls]) => `
      <div class="pvl-hud-row">
        <span class="pvl-hud-key">${k}</span>
        <span class="pvl-hud-val ${cls ? `is-${cls}` : ''}">${v} <small>${u}</small></span>
      </div>
    `).join('');

    const refusal = q('[data-pvl-refusal]');
    refusal.hidden = m.avOpens;
    refusal.textContent = T.avClosedWarning;
    renderCaseLive();
  }

  // True when the user has moved away from the case as defined (sliders, extra/removed drugs or a different device)
  function caseModified() {
    const sc = state.scenarioId ? ALL_SCENARIOS[state.scenarioId] : null;
    if (!sc) return false;
    const sameDrugs = state.drugIds.length === sc.drugs.length && sc.drugs.every((d) => state.drugIds.includes(d));
    return Object.keys(state.manualOverrides).length > 0 || !sameDrugs || (state.mcsId || null) !== (sc.mcs || null);
  }

  function renderCaseLive() {
    const sc = state.scenarioId ? ALL_SCENARIOS[state.scenarioId] : null;
    const grid = q('[data-pvl-case-live]');
    if (!sc || !grid) return;
    const m = currentResult.metrics;
    grid.innerHTML = sc.metrics.filter((k) => CASE_METRICS[k]).map((k) => {
      const [label, fmt, unit] = CASE_METRICS[k];
      return `<div class="pvl-case-metric" data-case-metric="${k}"><span>${label}</span><strong>${fmt(m)}</strong><small>${unit}</small></div>`;
    }).join('');
  }

  function renderCase() {
    const card = q('[data-pvl-case]');
    const sc = state.scenarioId ? ALL_SCENARIOS[state.scenarioId] : null;
    if (!sc) {
      card.hidden = true;
      card.innerHTML = '';
      return;
    }
    const S = SCENARIO_TEXT[lang];
    const idx = SCENARIO_LIST.findIndex((x) => x.id === sc.id);
    let ghostNote = '';
    if (sc.ghostNote) ghostNote = pick(sc.ghostNote);
    else if (sc.ghost === 'normal') ghostNote = S.ghostNormal;
    else if (sc.ghost) ghostNote = S.ghostUntreated;
    card.hidden = false;
    card.dataset.tone = sc.tone;
    card.innerHTML = `
      <div class="pvl-case-head">
        <span class="pvl-case-kicker">${S.kicker} · ${idx + 1}/${SCENARIO_LIST.length}</span>
        <div class="pvl-quiz-nav">
          <button type="button" class="pvl-btn pvl-btn-sm" data-case-nav="-1" aria-label="${S.prev}">‹</button>
          <button type="button" class="pvl-btn pvl-btn-sm" data-case-nav="1" aria-label="${S.next}">›</button>
        </div>
      </div>
      <h2 class="pvl-case-title">${pick(sc.label)}</h2>
      <p class="pvl-case-summary">${pick(sc.summary)}</p>
      <div class="pvl-case-cols">
        <section><h3>${S.shapeTitle}</h3><p>${pick(sc.shape)}</p></section>
        <section><h3>${S.expectTitle}</h3><p>${pick(sc.expect)}</p></section>
      </div>
      <h3 class="pvl-case-live-title">${S.liveTitle}</h3>
      <div class="pvl-case-live" data-pvl-case-live></div>
      ${ghostNote ? `<p class="pvl-case-foot">${ghostNote}</p>` : ''}
      ${caseModified() ? `<p class="pvl-case-foot is-warn">${S.modified}</p>` : ''}
    `;
    renderCaseLive();
  }

  function applyScenario(id) {
    const next = scenarioState(id);
    if (!next) return;
    Object.assign(state, next, { exampleIndex: -1 });
    const ghost = scenarioGhostState(id);
    state.ghostResult = ghost ? solvePvLoop(composePvParams(ghost)) : null;
    applyState(false);
  }

  function renderBadge() {
    const badge = q('[data-pvl-badge]');
    const parts = [];
    const chipParts = [];
    let tone = 'drug';

    const sc = state.scenarioId ? ALL_SCENARIOS[state.scenarioId] : null;
    if (sc) {
      parts.push(pick(sc.label));
      chipParts.push(pick(sc.chip));
      tone = sc.mcs ? 'mcs' : 'disease';
    } else if (state.diseaseId && ALL_DISEASES[state.diseaseId]) {
      parts.push(pick(ALL_DISEASES[state.diseaseId].label));
      chipParts.push(pick(ALL_DISEASES[state.diseaseId].chips));
      tone = 'disease';
    }
    if (state.mcsId && ALL_MCS[state.mcsId] && state.mcsId !== sc?.mcs) {
      parts.push(pick(ALL_MCS[state.mcsId].label));
      chipParts.push(pick(ALL_MCS[state.mcsId].chips));
      tone = 'mcs';
    }
    for (const id of state.drugIds) {
      if (sc?.drugs?.includes(id)) continue;
      if (ALL_DRUGS[id]) {
        parts.push(pick(ALL_DRUGS[id].label));
        chipParts.push(pick(ALL_DRUGS[id].chips));
      }
    }

    if (!parts.length) {
      badge.hidden = true;
      return;
    }
    badge.hidden = false;
    badge.dataset.tone = tone;
    q('[data-pvl-badge-title]').textContent = parts.join(' + ');
    q('[data-pvl-badge-chips]').textContent = chipParts.join(' · ');

    const noteEl = q('[data-pvl-badge-note]');
    if (state.exampleIndex >= 0 && WORKED_EXAMPLES[state.exampleIndex]) {
      noteEl.hidden = false;
      noteEl.textContent = pick(WORKED_EXAMPLES[state.exampleIndex].note);
    } else {
      noteEl.hidden = true;
    }
  }

  function renderQuiz() {
    const T = PVLOOP_SHELL_TEXT[lang];
    const item = QUIZ_ITEMS[state.quizIndex];
    const answered = state.quizChoice !== null;
    const isCorrect = state.quizChoice === item.answer;

    q('[data-pvl-quiz]').innerHTML = `
      <div class="pvl-quiz-head">
        <span class="pvl-quiz-kicker">${T.quizKicker} · ${state.quizIndex + 1}/${QUIZ_ITEMS.length}</span>
        <div class="pvl-quiz-nav">
          <button type="button" class="pvl-btn pvl-btn-sm" data-quiz-nav="-1">${T.quizPrev}</button>
          <button type="button" class="pvl-btn pvl-btn-sm" data-quiz-nav="1">${T.quizNext}</button>
        </div>
      </div>
      <p class="pvl-quiz-stem">${pick(item.stem)}</p>
      <div class="pvl-quiz-choices">
        ${item.choices.map((c, idx) => {
          let cls = 'pvl-quiz-opt';
          if (answered) {
            if (idx === item.answer) cls += ' is-correct';
            else if (idx === state.quizChoice) cls += ' is-wrong';
          }
          return `<button type="button" class="${cls}" data-quiz-opt="${idx}" ${answered ? 'disabled' : ''}>${pick(c)}</button>`;
        }).join('')}
      </div>
      ${answered ? `
        <div class="pvl-quiz-explain ${isCorrect ? 'is-correct' : 'is-wrong'}">
          <strong>${isCorrect ? T.quizCorrect : T.quizWrong}</strong> ${pick(item.explain)}
        </div>
      ` : ''}
    `;
  }

  function renderAbout() {
    const T = PVLOOP_SHELL_TEXT[lang];
    const body = lang === 'en' ? `
      <summary>${T.aboutTitle}</summary>
      <div class="pvl-about-grid">
        <div><h4>Closed-Loop Elastance Engine</h4><p>Unlike open-loop diagrams where EDV and Ea are set independently, this simulator integrates a 4-compartment closed cardiovascular loop (LV, systemic arterial Windkessel, venous reservoir, pulmonary circulation) over multiple cardiac cycles to beat-to-beat steady state. Stressed blood volume (Vs) is conserved, so EDV, PCWP, RAP, MAP, and Ea emerge organically.</p></div>
        <div><h4>Valve Hydraulics (Gorlin)</h4><p>Aortic and mitral valves follow pressure-gradient square-root orifice flow. Reducing AVA creates a true systolic LV-to-Ao pressure gradient; adding MR EROA causes immediate systolic backflow into the left atrium (eliminating vertical IVC); adding AR EROA causes diastolic aortic-to-LV backflow (eliminating vertical IVR and widening pulse pressure).</p></div>
        <div><h4>Mechanical Circulatory Support (MCS)</h4><p>IABP inflates in diastole and deflates pre-systole to lower afterload. Impella CP/5.0 continuously drains LV blood into the aorta across the entire cycle, abolishing isovolumic limbs and triangularizing the PV loop while dropping EDP/PCWP and PVA (MVO₂). VA-ECMO returns venous blood into the aorta, raising MAP but increasing LV afterload (the ECMO paradox); ECPELLA adds Impella venting to offload the distended LV.</p></div>
      </div>
    ` : `
      <summary>${T.aboutTitle}</summary>
      <div class="pvl-about-grid">
        <div><h4>Kapalı Devre Elastans Motoru</h4><p>EDV ve Ea\'nın bağımsız ayarlandığı açık devre şemalarının aksine bu simülatör 4 kompartmanlı kapalı dolaşımı (LV, sistemik arteriyel Windkessel, venöz rezervuar, pulmoner dolaşım) çoklu kalp döngüleri boyunca kararlı duruma kadar integre eder. Stresli kan hacmi (Vs) korunur; dolayısıyla EDV, PCWP, RAP, MAP ve Ea fizyolojik olarak kendiliğinden oluşur.</p></div>
        <div><h4>Kapak Hidroliği (Gorlin)</h4><p>Aort ve mitral kapaklar basınç farkının karekökü ile orantılı orifis akımı kullanır. AVA küçüldüğünde gerçek sistolik LV-Ao gradyanı doğar; MY (EROA) eklendiğinde sistol başında sol atriyuma geri akım başlar (dikey İVK kaybolur); AY (EROA) eklendiğinde diyastolde aortadan LV\'ye geri doluş olur (dikey İVG kaybolur, nabız basıncı genişler).</p></div>
        <div><h4>Mekanik Dolaşım Desteği (MCS)</h4><p>IABP diyastolde şişip sistol öncesinde sönerek ard yükü azaltır. Impella CP/5.0 tüm döngü boyunca LV\'den aortaya sürekli kan çekerek izovolümik fazları siler, döngüyü sola kaydırıp üçgenleştirir ve EDP/PCWP ile PVA\'yı (MVO₂) düşürür. VA-ECMO sistemik akımı kurtarır ancak ard yükü artırarak LV distansiyonuna yol açar (ECMO paradoksu); ECPELLA ise Impella venting ekleyerek LV\'yi boşaltır.</p></div>
      </div>
    `;
    q('[data-pvl-about]').innerHTML = body;
  }

  function renderSidebar() {
    const T = PVLOOP_SHELL_TEXT[lang];
    q('[data-pvl-title]').textContent = T.title;
    q('[data-pvl-subtitle]').textContent = T.subtitle;
    q('[data-pvl-example]').textContent = state.exampleIndex >= 0
      ? `${T.exampleBtn} (${state.exampleIndex + 1}/${WORKED_EXAMPLES.length})`
      : `${T.exampleBtn} (1/${WORKED_EXAMPLES.length})`;
    q('[data-pvl-reset]').textContent = T.resetBtn;
    q('[data-pvl-theme]').textContent = state.theme === 'dark' ? T.themeLight : T.themeDark;
    q('[data-pvl-disclaimer]').textContent = T.disclaimer;

    root.querySelectorAll('[data-pvl-lang]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.pvlLang === lang);
    });

    q('[data-pvl-sec="scenarios"]').textContent = SCENARIO_TEXT[lang].section;
    q('[data-pvl-sec="params"]').textContent = T.secParams;
    q('[data-pvl-sec="drugs"]').textContent = T.secDrugs;
    q('[data-pvl-sec="diseases"]').textContent = T.secDiseases;
    q('[data-pvl-sec="mcs"]').textContent = T.secMcs;
    q('[data-pvl-sec="display"]').textContent = T.secDisplay;
    q('[data-pvl-sec="compare"]').textContent = T.secCompare;

    const clrDrugs = q('[data-clear="drugs"]');
    clrDrugs.textContent = T.clear;
    clrDrugs.hidden = state.drugIds.length === 0;
    const clrDis = q('[data-clear="disease"]');
    clrDis.textContent = T.clear;
    clrDis.hidden = !state.diseaseId;
    const clrSc = q('[data-clear="scenario"]');
    clrSc.textContent = T.clear;
    clrSc.hidden = !state.scenarioId;
    const clrMcs = q('[data-clear="mcs"]');
    clrMcs.textContent = T.clear;
    clrMcs.hidden = !state.mcsId;

    // 0. Hemodynamic example cases
    q('[data-pvl-scenarios]').innerHTML = SCENARIO_GROUPS.map((g) => `
      <div class="pvl-group">
        <div class="pvl-group-lbl">${pick(g.label)}</div>
        <div class="pvl-pill-wrap">
          ${g.items.map((item) => `
            <button type="button" class="pvl-pill pvl-pill-disease pvl-pill-scenario is-tone-${g.tone} ${state.scenarioId === item.id ? 'is-active' : ''}" data-scenario="${item.id}" aria-pressed="${state.scenarioId === item.id}">${pick(item.label)}</button>
          `).join('')}
        </div>
      </div>
    `).join('');

    // 1. Sliders
    q('[data-pvl-sliders]').innerHTML = SLIDER_DEFS.map((def) => `
      <div class="pvl-slider-row">
        <div class="pvl-slider-head">
          <span class="pvl-slider-sym">${def.symbol}</span>
          <button type="button" class="pvl-info-btn" data-tip-key="${def.key}" aria-label="${pick(def.name)}">i</button>
          <input type="range" class="pvl-range" data-sl="${def.key}" min="${def.min}" max="${def.max}" step="${def.step}" value="${displayedParams[def.key]}">
          <span class="pvl-slider-val" data-sl-val="${def.key}">${Number(displayedParams[def.key]).toFixed(def.decimals)}</span>
          <span class="pvl-slider-unit">${def.unit}</span>
        </div>
      </div>
    `).join('');

    // 2. Stackable Drugs
    q('[data-pvl-drugs]').innerHTML = DRUG_GROUPS.map((g) => `
      <div class="pvl-group">
        <div class="pvl-group-lbl">${pick(g.label)}</div>
        <div class="pvl-pill-wrap">
          ${g.items.map((item) => `
            <button type="button" class="pvl-pill pvl-pill-drug ${state.drugIds.includes(item.id) ? 'is-active' : ''}" data-drug="${item.id}">${pick(item.label)}</button>
          `).join('')}
        </div>
      </div>
    `).join('');

    // 3. Disease States
    q('[data-pvl-diseases]').innerHTML = DISEASE_GROUPS.map((g) => `
      <div class="pvl-group">
        <div class="pvl-group-lbl">${pick(g.label)}</div>
        <div class="pvl-pill-wrap">
          ${g.items.map((item) => `
            <button type="button" class="pvl-pill pvl-pill-disease is-tone-${g.tone} ${state.diseaseId === item.id ? 'is-active' : ''}" data-disease="${item.id}">${pick(item.label)}</button>
          `).join('')}
        </div>
      </div>
    `).join('');

    // 4. MCS Devices
    q('[data-pvl-mcs]').innerHTML = MCS_GROUPS.map((g) => `
      <div class="pvl-group">
        <div class="pvl-group-lbl">${pick(g.label)}</div>
        <div class="pvl-pill-wrap">
          ${g.items.map((item) => `
            <button type="button" class="pvl-pill pvl-pill-mcs ${state.mcsId === item.id ? 'is-active' : ''}" data-mcs="${item.id}">${pick(item.label)}</button>
          `).join('')}
        </div>
      </div>
    `).join('');

    // 5. Display toggles
    const toggleDefs = [
      ['showEspvr', T.togEspvr],
      ['showEdpvr', T.togEdpvr],
      ['showEa', T.togEa],
      ['showPva', T.togPva],
      ['showPhase', T.togPhase],
      ['animate', T.togAnimate],
      ['showWiggers', T.togWiggers]
    ];
    q('[data-pvl-display]').innerHTML = toggleDefs.map(([key, label]) => `
      <label class="pvl-check">
        <input type="checkbox" data-tog="${key}" ${state.display[key] ? 'checked' : ''}>
        <span>${label}</span>
      </label>
    `).join('');

    // 6. Compare controls
    q('[data-pvl-compare]').innerHTML = `
      <button type="button" class="pvl-btn pvl-btn-sm" data-cmp="snapshot">${state.ghostResult ? T.updateSnapshot : T.snapshot}</button>
      ${state.ghostResult ? `<button type="button" class="pvl-btn pvl-btn-sm" data-cmp="clear-ghost">${T.clearGhost}</button>` : ''}
      <button type="button" class="pvl-btn pvl-btn-sm" data-cmp="reset-base">${T.resetBaseline}</button>
    `;

    q('[data-pvl-wiggers-wrap]').hidden = !state.display.showWiggers;
    q('[data-pvl-hud]').classList.toggle('is-large', state.hudLarge);
    renderBadge();
    renderCase();
    renderHud();
    renderQuiz();
    renderAbout();
  }

  function applyState(instant = false) {
    const next = composePvParams(state);
    renderSidebar();
    animateToTarget(next, instant);
  }

  // Tooltip handlers
  const tipEl = q('[data-pvl-tooltip]');
  function showTip(btn) {
    const def = SLIDER_DEFS.find((d) => d.key === btn.dataset.tipKey);
    if (!def) return;
    tipEl.innerHTML = `<strong>${pick(def.name)}</strong><p>${pick(def.tip)}</p>`;
    tipEl.hidden = false;
    const rect = btn.getBoundingClientRect();
    const left = Math.min(window.innerWidth - 290, Math.max(12, rect.right + 10));
    const top = Math.min(window.innerHeight - 130, Math.max(12, rect.top - 8));
    tipEl.style.left = `${left}px`;
    tipEl.style.top = `${top}px`;
  }
  const hideTip = () => { tipEl.hidden = true; };

  root.addEventListener('mouseover', (e) => {
    const btn = e.target.closest('[data-tip-key]');
    if (btn) showTip(btn);
  });
  root.addEventListener('mouseout', (e) => {
    if (e.target.closest('[data-tip-key]')) hideTip();
  });
  root.addEventListener('focusin', (e) => {
    const btn = e.target.closest('[data-tip-key]');
    if (btn) showTip(btn);
  });
  root.addEventListener('focusout', (e) => {
    if (e.target.closest('[data-tip-key]')) hideTip();
  });

  // Slider direct input (instant, zero lag)
  root.addEventListener('input', (e) => {
    const sl = e.target.closest('[data-sl]');
    if (!sl) return;
    const key = sl.dataset.sl;
    const val = Number(sl.value);
    const wasModified = caseModified();
    state.manualOverrides[key] = val;
    state.exampleIndex = -1;
    if (state.scenarioId && !wasModified) renderCase();
    displayedParams = composePvParams(state);
    currentResult = solvePvLoop(displayedParams);
    renderer.setData(currentResult, state.ghostResult);
    syncSliderValues();
    renderHud();
    renderBadge();
  });

  // Display checkbox toggles
  root.addEventListener('change', (e) => {
    const tog = e.target.closest('[data-tog]');
    if (!tog) return;
    const key = tog.dataset.tog;
    state.display[key] = tog.checked;
    q('[data-pvl-wiggers-wrap]').hidden = !state.display.showWiggers;
    renderer.setOptions(state.display);
    renderHud();
  });

  // Delegated clicks
  root.addEventListener('click', (e) => {
    const langBtn = e.target.closest('[data-pvl-lang]');
    if (langBtn) {
      lang = langBtn.dataset.pvlLang === 'en' ? 'en' : 'tr';
      renderer.setOptions({ lang });
      renderSidebar();
      onLangChange?.(lang);
      return;
    }

    if (e.target.closest('[data-pvl-theme]')) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = state.theme;
      renderer.setOptions({ theme: state.theme });
      renderSidebar();
      return;
    }

    if (e.target.closest('[data-pvl-reset]')) {
      state.scenarioId = null;
      state.diseaseId = null;
      state.drugIds = [];
      state.mcsId = null;
      state.manualOverrides = {};
      state.exampleIndex = -1;
      state.ghostResult = null;
      applyState(false);
      return;
    }

    if (e.target.closest('[data-pvl-example]')) {
      ensureAutoGhost();
      state.exampleIndex = (state.exampleIndex + 1) % WORKED_EXAMPLES.length;
      const ex = WORKED_EXAMPLES[state.exampleIndex];
      state.scenarioId = null;
      state.diseaseId = ex.disease;
      state.drugIds = [...ex.drugs];
      state.mcsId = ex.mcs;
      state.manualOverrides = {};
      applyState(false);
      return;
    }

    const clr = e.target.closest('[data-clear]');
    if (clr) {
      e.preventDefault();
      e.stopPropagation();
      const what = clr.dataset.clear;
      if (what === 'drugs') state.drugIds = [];
      if (what === 'disease' || what === 'scenario') {
        state.diseaseId = null;
        state.scenarioId = null;
      }
      if (what === 'mcs') state.mcsId = null;
      state.manualOverrides = {};
      state.exampleIndex = -1;
      applyState(false);
      return;
    }

    const drugBtn = e.target.closest('[data-drug]');
    if (drugBtn) {
      ensureAutoGhost();
      const id = drugBtn.dataset.drug;
      if (state.drugIds.includes(id)) state.drugIds = state.drugIds.filter((x) => x !== id);
      else state.drugIds = [...state.drugIds, id];
      state.manualOverrides = {};
      state.exampleIndex = -1;
      applyState(false);
      return;
    }

    const scBtn = e.target.closest('[data-scenario]');
    if (scBtn) {
      const id = scBtn.dataset.scenario;
      if (state.scenarioId === id) {
        state.scenarioId = null;
        state.diseaseId = null;
        state.drugIds = [];
        state.mcsId = null;
        state.manualOverrides = {};
        applyState(false);
      } else {
        applyScenario(id);
      }
      return;
    }

    const caseNav = e.target.closest('[data-case-nav]');
    if (caseNav) {
      const idx = SCENARIO_LIST.findIndex((x) => x.id === state.scenarioId);
      const n = SCENARIO_LIST.length;
      applyScenario(SCENARIO_LIST[(idx + Number(caseNav.dataset.caseNav) + n) % n].id);
      return;
    }

    const disBtn = e.target.closest('[data-disease]');
    if (disBtn) {
      ensureAutoGhost();
      const id = disBtn.dataset.disease;
      state.diseaseId = state.diseaseId === id && !state.scenarioId ? null : id;
      state.scenarioId = null;
      state.manualOverrides = {};
      state.exampleIndex = -1;
      applyState(false);
      return;
    }

    const mcsBtn = e.target.closest('[data-mcs]');
    if (mcsBtn) {
      ensureAutoGhost();
      const id = mcsBtn.dataset.mcs;
      state.mcsId = state.mcsId === id ? null : id;
      state.manualOverrides = {};
      state.exampleIndex = -1;
      applyState(false);
      return;
    }

    const cmp = e.target.closest('[data-cmp]');
    if (cmp) {
      const act = cmp.dataset.cmp;
      if (act === 'snapshot') {
        state.ghostResult = solvePvLoop(displayedParams);
        renderer.setData(currentResult, state.ghostResult);
        renderSidebar();
      } else if (act === 'clear-ghost') {
        state.ghostResult = null;
        renderer.setData(currentResult, null);
        renderSidebar();
      } else if (act === 'reset-base') {
        state.scenarioId = null;
        state.diseaseId = null;
        state.drugIds = [];
        state.mcsId = null;
        state.manualOverrides = {};
        state.exampleIndex = -1;
        applyState(false);
      }
      return;
    }

    const zoomBtn = e.target.closest('[data-hud-zoom]');
    if (zoomBtn) {
      state.hudLarge = zoomBtn.dataset.hudZoom === 'in';
      q('[data-pvl-hud]').classList.toggle('is-large', state.hudLarge);
      return;
    }

    const qOpt = e.target.closest('[data-quiz-opt]');
    if (qOpt) {
      state.quizChoice = Number(qOpt.dataset.quizOpt);
      renderQuiz();
      return;
    }

    const qNav = e.target.closest('[data-quiz-nav]');
    if (qNav) {
      const dir = Number(qNav.dataset.quizNav);
      state.quizIndex = (state.quizIndex + dir + QUIZ_ITEMS.length) % QUIZ_ITEMS.length;
      state.quizChoice = null;
      renderQuiz();
    }
  });

  // Initial render
  renderer.setOptions({ ...state.display, theme: state.theme, lang });
  renderer.setData(currentResult, null);
  renderSidebar();

  return {
    setLanguage(next) {
      lang = next === 'en' ? 'en' : 'tr';
      renderer.setOptions({ lang });
      renderSidebar();
    },
    destroy() {
      cancelAnimationFrame(tweenRaf);
      renderer.destroy();
    }
  };
}
