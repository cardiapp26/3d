import { RECEPTORS, runCase, arterialWave, doseFraction } from './pressor-lab-model.js';
import {
  PRESSOR_CATEGORIES,
  PRESSOR_DRUGS,
  PRESSOR_RECEPTORS,
  PRESSOR_SHOCKS,
  PRESSOR_SOURCES,
  PRESSOR_TEXT,
} from './pressor-lab-data.js';
import './pressor-lab.css';

const WAVE = { w: 660, h: 190, left: 48, right: 646, top: 18, bottom: 158, hi: 185, lo: 0 };
const wx = u => WAVE.left + u * (WAVE.right - WAVE.left);
const wy = p => WAVE.bottom - (p / WAVE.hi) * (WAVE.bottom - WAVE.top);
const BEATS = 4;

// Closed-loop cardiovascular SVG paths (660 x 336 scene)
const ARTERIAL_PATH = 'M 156 112 C 156 76, 198 66, 248 68 L 486 68 C 534 68, 560 88, 560 128 L 560 154';
const VENOUS_PATH = 'M 560 198 L 560 226 C 560 250, 536 258, 490 258 L 152 258 C 110 258, 92 240, 92 204 L 92 162';

const MARKUP = `<span class="pressor-eyebrow"></span><h2></h2><p class="pressor-intro"></p>
  <div class="pressor-controls">
    <label class="pressor-field"><span data-t="shock"></span><select class="pressor-shock"></select></label>
    <label class="pressor-toggle"><input type="checkbox" class="pressor-baro" checked><span data-t="baroreflex"></span></label>
    <button type="button" class="pressor-clear"></button>
  </div>
  <p class="pressor-shock-detail"></p>
  <div class="pressor-layout">
    <div class="pressor-drugs"><strong data-t="drugs"></strong><div class="pressor-drug-list"></div></div>
    <div class="pressor-stage">
      <svg class="pressor-scene" viewBox="0 0 660 336" role="img"><title></title>
        <defs>
          <linearGradient id="pl-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fbf8f2"/>
            <stop offset="100%" stop-color="#f2ebe0"/>
          </linearGradient>
          <radialGradient id="pl-heart-halo" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stop-color="#c84b31" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#c84b31" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="pl-lv-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#c7523a"/>
            <stop offset="100%" stop-color="#8c2d1d"/>
          </linearGradient>
          <linearGradient id="pl-rv-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#6082a8"/>
            <stop offset="100%" stop-color="#3c5a7d"/>
          </linearGradient>
          <linearGradient id="pl-art-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#c04731"/>
            <stop offset="100%" stop-color="#9e3322"/>
          </linearGradient>
          <linearGradient id="pl-ven-grad" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stop-color="#4e6f96"/>
            <stop offset="100%" stop-color="#355275"/>
          </linearGradient>
        </defs>

        <rect x="2" y="2" width="656" height="332" rx="14" fill="url(#pl-bg)" stroke="#dfd6c8"/>

        <!-- Top ACC 2025 Status Header Strip -->
        <g class="pl-top-hud">
          <rect x="14" y="12" width="218" height="24" rx="12" class="pl-congestion-pill"/>
          <text x="26" y="28" class="pl-congestion-text"></text>
          <g class="pl-scai-strip" transform="translate(416 12)">
            <text x="-8" y="16" text-anchor="end" class="pl-scai-label">SCAI</text>
            <g data-scai="A" transform="translate(0 0)"><rect width="40" height="24" rx="6"/><text x="20" y="16" text-anchor="middle">A</text></g>
            <g data-scai="B" transform="translate(44 0)"><rect width="40" height="24" rx="6"/><text x="20" y="16" text-anchor="middle">B</text></g>
            <g data-scai="C" transform="translate(88 0)"><rect width="40" height="24" rx="6"/><text x="20" y="16" text-anchor="middle">C</text></g>
            <g data-scai="D" transform="translate(132 0)"><rect width="40" height="24" rx="6"/><text x="20" y="16" text-anchor="middle">D</text></g>
            <g data-scai="E" transform="translate(176 0)"><rect width="40" height="24" rx="6"/><text x="20" y="16" text-anchor="middle">E</text></g>
          </g>
        </g>

        <!-- Closed-Loop Vascular Conduits -->
        <g class="pl-vessels">
          <!-- Venous return (bottom) -->
          <path class="pl-venous-outer" d="${VENOUS_PATH}" fill="none" stroke-linecap="round"/>
          <path class="pl-venous-lumen" d="${VENOUS_PATH}" fill="none" stroke-linecap="round"/>
          <text x="330" y="244" text-anchor="middle" class="pl-zone-caption" data-scene-label="venous"></text>

          <!-- Arterial outflow (top) -->
          <path class="pl-artery-outer" d="${ARTERIAL_PATH}" fill="none" stroke-linecap="round"/>
          <path class="pressor-artery" d="${ARTERIAL_PATH}" fill="none" stroke-linecap="round"/>
        </g>

        <!-- Animated RBC & Venous Flow Particles (JS-driven along SVG path) -->
        <g class="pressor-particles"></g>
        <g class="pl-venous-particles"></g>

        <!-- Center Inset: Live Arteriolar Smooth-Muscle Wall & Lumen Cross-Section -->
        <g class="pl-arteriole-card" transform="translate(268 96)">
          <rect x="0" y="0" width="186" height="134" rx="12" fill="#ffffff" fill-opacity="0.88" stroke="#dfd6c8"/>
          <text x="93" y="17" text-anchor="middle" class="pl-zone-caption" data-scene-label="arteriole"></text>
          <!-- Outer adventitia -->
          <circle cx="93" cy="64" r="36" fill="#efe4d6" stroke="#c8b7a2" stroke-width="1.5"/>
          <!-- Smooth muscle tunica media ring (thickens when constricted!) -->
          <circle cx="93" cy="64" r="30" class="pl-media-ring"/>
          <!-- Inner lumen (radius scales live with SVR!) -->
          <circle cx="93" cy="64" r="18" class="pl-lumen-circle"/>
          <!-- Receptor tone arrows -->
          <g class="pl-tone-arrows">
            <path class="pl-arrow-in" d="M40 64 H54 M49 59 L55 64 L49 69"/>
            <path class="pl-arrow-in" d="M146 64 H132 M137 59 L131 64 L137 69"/>
          </g>
          <text x="93" y="113" text-anchor="middle" class="pressor-scene-svr"></text>
          <text x="93" y="126" text-anchor="middle" class="pl-tone-sub"></text>
        </g>

        <!-- Right Zone: End-Organ Capillary Perfusion Bed -->
        <g class="pl-organ-card" transform="translate(476 112)">
          <rect x="0" y="0" width="166" height="118" rx="12" fill="#ffffff" fill-opacity="0.88" stroke="#dfd6c8"/>
          <text x="83" y="17" text-anchor="middle" class="pl-zone-caption" data-scene-label="perfusion"></text>
          <!-- Capillary bed mesh -->
          <g class="pl-cap-bed" transform="translate(18 28)">
            <rect x="0" y="0" width="130" height="44" rx="10" class="pl-cap-fill"/>
            <path d="M10 22 C35 6, 95 6, 120 22 M10 22 C35 22, 95 22, 120 22 M10 22 C35 38, 95 38, 120 22 M38 11 C55 22, 75 22, 92 33 M38 33 C55 22, 75 22, 92 11"
                  fill="none" class="pl-cap-lines" stroke-width="1.8" stroke-linecap="round"/>
          </g>
          <text x="83" y="90" text-anchor="middle" class="pl-perf-status"></text>
          <text x="83" y="106" text-anchor="middle" class="pl-perf-sub"></text>
        </g>

        <!-- Left Zone: Anatomical 4-Chamber Beating Heart -->
        <g class="pl-heart-zone">
          <text x="122" y="54" text-anchor="middle" class="pl-zone-caption" data-scene-label="heart"></text>
          <circle cx="122" cy="148" r="68" fill="url(#pl-heart-halo)" class="pl-mvo2-halo"/>
          <g class="pressor-heart">
            <!-- Pulmonary artery trunk (behind arch) -->
            <path d="M106 116 C104 90, 120 80, 140 84" fill="none" stroke="#57789e" stroke-width="12" stroke-linecap="round"/>
            <!-- SVC entering RA -->
            <path d="M84 86 L88 118" fill="none" stroke="#4c6e94" stroke-width="11" stroke-linecap="round"/>
            <!-- Right Atrium (RA) -->
            <path class="pl-ra" d="M72 118 C64 134, 70 156, 86 158 C98 158, 105 144, 104 128 C102 114, 82 108, 72 118 Z" fill="#4f7299" stroke="#2f4a68" stroke-width="1.8"/>
            <!-- Left Atrium (LA: tints warm when PCWP > 15) -->
            <path class="pl-la" d="M138 108 C158 106, 174 118, 172 136 C170 150, 152 154, 138 148 Z" fill="#c76855" stroke="#853425" stroke-width="1.8"/>
            <!-- Right Ventricle (RV) -->
            <path class="pl-rv" d="M76 154 C74 186, 98 206, 122 212 C118 190, 114 166, 114 148 C102 146, 84 148, 76 154 Z" fill="url(#pl-rv-grad)" stroke="#2f4a68" stroke-width="1.8"/>
            <!-- Left Ventricle (LV outer muscular myocardium) -->
            <path class="pressor-heart-body" d="M114 144 C132 138, 166 142, 174 164 C180 186, 156 216, 124 218 C116 200, 112 172, 114 144 Z" fill="url(#pl-lv-grad)" stroke="#752315" stroke-width="2"/>
            <!-- LV Inner Cavity (contracts dynamically during systole!) -->
            <path class="pl-lv-cavity" d="M126 154 C138 150, 156 156, 158 170 C160 184, 146 200, 130 202 C126 188, 124 168, 126 154 Z" fill="#f9d8cf" fill-opacity="0.72"/>
            <!-- Interventricular Septum -->
            <path d="M114 146 C116 172, 119 196, 124 215" fill="none" stroke="#993a2b" stroke-width="4" stroke-linecap="round"/>
            <!-- Aortic Root & Animated Valve Leaflets -->
            <path d="M142 142 C144 124, 148 114, 156 108" fill="none" stroke="#b5452f" stroke-width="12" stroke-linecap="round"/>
            <path class="pl-aortic-valve" d="M138 134 L145 128 L152 134" fill="none" stroke="#fff7ed" stroke-width="2.4" stroke-linecap="round"/>
            <!-- Chamber micro-labels -->
            <text x="86" y="139" text-anchor="middle" class="pl-chamber-tag">RA</text>
            <text x="98" y="182" text-anchor="middle" class="pl-chamber-tag">RV</text>
            <text x="163" y="133" text-anchor="middle" class="pl-chamber-tag">LA</text>
            <text x="142" y="180" text-anchor="middle" class="pl-chamber-tag pl-lv-tag">LV</text>
          </g>
          <!-- Heart Telemetry Pill -->
          <rect x="24" y="228" width="198" height="36" rx="10" fill="#ffffff" fill-opacity="0.9" stroke="#dfd6c8"/>
          <text class="pressor-heart-label" x="78" y="244" text-anchor="middle"></text>
          <text class="pressor-scene-co" x="170" y="244" text-anchor="middle"></text>
          <text class="pl-heart-sub" x="123" y="258" text-anchor="middle"></text>
        </g>

        <!-- Bottom ACC 2025 Invasive Telemetry Strip (CPO · CI · PCWP/RAP · PAPi) -->
        <g class="pl-acc-strip" transform="translate(14 282)">
          <g class="pl-chip" data-chip="cpo" transform="translate(0 0)">
            <rect width="152" height="40" rx="9"/><text x="10" y="15" class="pl-chip-k">CPO (MAP×CO/451)</text><text x="10" y="32" class="pl-chip-v"></text>
          </g>
          <g class="pl-chip" data-chip="ci" transform="translate(160 0)">
            <rect width="152" height="40" rx="9"/><text x="10" y="15" class="pl-chip-k">CI (L/min/m²)</text><text x="10" y="32" class="pl-chip-v"></text>
          </g>
          <g class="pl-chip" data-chip="pcwp" transform="translate(320 0)">
            <rect width="152" height="40" rx="9"/><text x="10" y="15" class="pl-chip-k">PCWP / RAP (mmHg)</text><text x="10" y="32" class="pl-chip-v"></text>
          </g>
          <g class="pl-chip" data-chip="papi" transform="translate(480 0)">
            <rect width="152" height="40" rx="9"/><text x="10" y="15" class="pl-chip-k">PAPi · PP/SBP</text><text x="10" y="32" class="pl-chip-v"></text>
          </g>
        </g>
      </svg>

      <svg class="pressor-wave" viewBox="0 0 ${WAVE.w} ${WAVE.h}" role="img"><title></title>
        <defs>
          <linearGradient id="pl-wave-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#b5452f" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#b5452f" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        <rect class="pl-wave-floor" x="${WAVE.left}" y="${wy(65)}" width="${WAVE.right - WAVE.left}" height="${WAVE.bottom - wy(65)}" fill="#b5452f" fill-opacity="0.06"/>
        <g class="pressor-wave-grid"></g>
        <path class="pl-wave-area" fill="url(#pl-wave-fill)"/>
        <path class="pressor-wave-ghost" fill="none"/>
        <path class="pressor-wave-trace" fill="none"/>
        <line class="pressor-wave-map"/>
        <text class="pressor-wave-map-label" x="${WAVE.right - 6}" text-anchor="end"></text>
        <text class="pl-wave-bp-badge" x="${WAVE.right - 6}" y="20" text-anchor="end"></text>
        <circle class="pressor-wave-dot" r="5"/>
      </svg>
    </div>
  </div>
  <div class="pressor-receptors"><strong data-t="receptors"></strong><div class="pressor-bars"></div></div>
  <dl class="pressor-measures" aria-live="polite"></dl>
  <p class="pressor-flags" aria-live="polite"></p>
  <ul class="pressor-notes"></ul>
  <details class="pressor-sources"><summary data-t="sources"></summary><ol></ol></details>
  <small class="pressor-caveat"></small>`;

export function createPressorLab({ mount, getLang = () => 'tr' }) {
  let shock = 'septic', baroreflex = true, running = new Map();
  let view = null, phase = 0, flowOffset = 0, last = 0, visible = true;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.createElement('section');
  root.className = 'pressor';
  root.innerHTML = MARKUP;
  mount.append(root);
  const $ = selector => root.querySelector(selector);
  const L = value => value[getLang() === 'en' ? 'en' : 'tr'];
  const num = (value, digits = 0) =>
    value.toLocaleString(getLang() === 'en' ? 'en-GB' : 'tr-TR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  // Build arterial & venous flow particle circles once (silky JS path animation, zero SMIL glitches!)
  const artPathEl = $('.pressor-artery');
  const venPathEl = $('.pl-venous-lumen');
  const artParticleWrap = $('.pressor-particles');
  const venParticleWrap = $('.pl-venous-particles');
  const ART_COUNT = 12;
  const VEN_COUNT = 8;
  const artDots = Array.from({ length: ART_COUNT }, () => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('class', 'pressor-particle');
    c.setAttribute('r', '3.2');
    artParticleWrap.append(c);
    return c;
  });
  const venDots = Array.from({ length: VEN_COUNT }, () => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('class', 'pl-venous-particle');
    c.setAttribute('r', '2.8');
    venParticleWrap.append(c);
    return c;
  });

  for (const drug of PRESSOR_DRUGS) {
    const row = document.createElement('div');
    row.className = 'pressor-drug';
    row.dataset.drug = drug.id;
    row.style.setProperty('--accent', drug.accent);
    row.innerHTML = `<div class="pressor-drug-head">
        <button type="button" class="pressor-drug-toggle" aria-pressed="false"></button>
        <span class="pressor-drug-cat"></span>
      </div>
      <label class="pressor-dose" hidden><input type="range" min="${drug.dose.min}" max="${drug.dose.max}" step="${drug.dose.step}" value="${drug.dose.start}"><output></output></label>
      <small class="pressor-drug-label"></small>`;
    row.querySelector('.pressor-drug-toggle').addEventListener('click', () => {
      if (running.has(drug.id)) running.delete(drug.id); else running.set(drug.id, drug.dose.start);
      render();
    });
    row.querySelector('input').addEventListener('input', event => { running.set(drug.id, Number(event.target.value)); render(); });
    $('.pressor-drug-list').append(row);
  }
  $('.pressor-shock').addEventListener('change', event => { shock = event.target.value; render(); });
  $('.pressor-baro').addEventListener('change', event => { baroreflex = event.target.checked; render(); });
  $('.pressor-clear').addEventListener('click', () => { running = new Map(); render(); });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }).observe(root);
  requestAnimationFrame(tick);

  function entries() {
    return [...running].map(([id, dose]) => ({ drug: PRESSOR_DRUGS.find(drug => drug.id === id), dose }));
  }

  function tick(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (visible && view && root.offsetParent && !reducedMotion) {
      phase = (phase + dt * (view.after.hr / 60)) % BEATS;
      const coFactor = Math.max(0.18, Math.min(2.0, view.after.co / 4.8));
      flowOffset = (flowOffset + dt * 0.24 * coFactor) % 1;
      animate();
    }
    requestAnimationFrame(tick);
  }

  function animate() {
    const { after } = view;
    const beat = phase % 1;
    // Systolic contraction pulse peaking around beat = 0.16
    const sysPulse = Math.exp(-(((beat - 0.16) / 0.14) ** 2));
    const contractAmp = 0.08 + 0.18 * Math.min(1.5, after.inotropy);
    const sx = 1 - contractAmp * 0.42 * sysPulse;
    const sy = 1 - contractAmp * 0.55 * sysPulse;
    $('.pressor-heart').setAttribute('transform', `translate(124 166) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-124 -166)`);

    // Inner LV cavity visibly ejects during systole!
    const cavScale = 1 - Math.min(0.55, (0.2 + 0.28 * after.inotropy) * sysPulse);
    $('.pl-lv-cavity').setAttribute('transform', `translate(142 178) scale(${cavScale.toFixed(3)}) translate(-142 -178)`);

    // Aortic valve leaflets open cleanly during systolic ejection!
    const valveOpen = sysPulse > 0.35;
    $('.pl-aortic-valve').setAttribute('d', valveOpen ? 'M139 135 L141 124 M151 135 L149 124' : 'M138 134 L145 129 L152 134');

    // Move arterial & venous particles smoothly along closed circuit
    if (typeof artPathEl.getTotalLength === 'function') {
      const aLen = artPathEl.getTotalLength();
      const vLen = venPathEl.getTotalLength();
      if (aLen > 10 && vLen > 10) {
        for (let i = 0; i < ART_COUNT; i++) {
          const u = (flowOffset + i / ART_COUNT) % 1;
          const pt = artPathEl.getPointAtLength(u * aLen);
          artDots[i].setAttribute('cx', pt.x.toFixed(1));
          artDots[i].setAttribute('cy', pt.y.toFixed(1));
        }
        for (let i = 0; i < VEN_COUNT; i++) {
          const u = (flowOffset + i / VEN_COUNT) % 1;
          const pt = venPathEl.getPointAtLength(u * vLen);
          venDots[i].setAttribute('cx', pt.x.toFixed(1));
          venDots[i].setAttribute('cy', pt.y.toFixed(1));
        }
      }
    }

    // Arterial waveform cursor dot
    const u = phase / BEATS;
    $('.pressor-wave-dot').setAttribute('cx', wx(u));
    $('.pressor-wave-dot').setAttribute('cy', wy(arterialWave(beat, after)));
  }

  function drawScene() {
    const { after, before, profile } = view;
    const lang = getLang() === 'en' ? 'en' : 'tr';

    // Localized scene section captions
    root.querySelector('[data-scene-label="heart"]').textContent = L(PRESSOR_TEXT.sceneHeart);
    root.querySelector('[data-scene-label="arteriole"]').textContent = L(PRESSOR_TEXT.sceneArteriole);
    root.querySelector('[data-scene-label="perfusion"]').textContent = L(PRESSOR_TEXT.scenePerfusion);
    root.querySelector('[data-scene-label="venous"]').textContent = L(PRESSOR_TEXT.sceneVenous);

    // 1. Vessel Lumen Width & Arteriolar Cross-Section
    const svrNorm = Math.max(0.25, Math.min(2.2, after.svr / 1300));
    const artLumenW = Math.max(5.5, Math.min(20, 14 / Math.pow(svrNorm, 0.55)));
    $('.pl-artery-outer').setAttribute('stroke-width', (artLumenW + 7).toFixed(1));
    $('.pressor-artery').setAttribute('stroke-width', artLumenW.toFixed(1));

    const venW = Math.max(6, Math.min(20, 7 + (after.cvp / 20) * 11));
    $('.pl-venous-outer').setAttribute('stroke-width', (venW + 5).toFixed(1));
    $('.pl-venous-lumen').setAttribute('stroke-width', venW.toFixed(1));

    const crossLumenR = Math.max(8.5, Math.min(25, 18.5 / Math.pow(svrNorm, 0.52)));
    $('.pl-lumen-circle').setAttribute('r', crossLumenR.toFixed(1));
    const constrictDrive = (profile.alpha1 || 0) + (profile.v1 || 0) + (profile.at1 || 0);
    const dilateDrive = (profile.beta2 || 0) + (profile.no || 0) + (profile.pde3 || 0) + (profile.d1 || 0) + (profile.ca || 0);
    const toneSub = constrictDrive > dilateDrive + 0.15
      ? (lang === 'en' ? 'α₁ / V₁a / AT₁ constricting' : 'α₁ / V₁a / AT₁ vazokonstriksiyon')
      : dilateDrive > constrictDrive + 0.15
        ? (lang === 'en' ? 'β₂ / NO / PDE-3 dilating' : 'β₂ / NO / PDE-3 vazodilatasyon')
        : (lang === 'en' ? 'Balanced vascular tone' : 'Dengeli arteriyol tonusu');
    $('.pl-tone-sub').textContent = toneSub;
    $('.pl-tone-arrows').setAttribute('opacity', (constrictDrive > 0.15 || dilateDrive > 0.15) ? '0.9' : '0.28');

    // 2. Heart Telemetry & Myocardial O2 halo + LA Congestion Tint
    const mvo2Opacity = Math.min(0.65, Math.max(0.08, (after.mvo2 - 0.5) * 0.45));
    $('.pl-mvo2-halo').setAttribute('opacity', mvo2Opacity.toFixed(2));
    $('.pl-la').setAttribute('fill', after.pcwp > 15 ? '#c84b31' : '#c77c6a');
    $('.pl-ra').setAttribute('fill', after.cvp > 15 ? '#35547a' : '#587ca4');

    $('.pressor-heart-label').textContent = `CO ${num(after.co, 1)} L/${lang === 'en' ? 'min' : 'dk'}`;
    $('.pressor-scene-co').textContent = `HR ${num(after.hr)} /${lang === 'en' ? 'min' : 'dk'}`;
    $('.pl-heart-sub').textContent = `SV ${num(after.sv)} mL · MVO₂ ${num(after.mvo2 * 100)}%`;
    $('.pressor-scene-svr').textContent = `SVR ${num(after.svr)} dyn·s·cm⁻⁵`;

    // 3. End-Organ Capillary Perfusion Bed State
    const perfState = (after.map < 65 || after.cpo < 0.6)
      ? 'poor'
      : (after.map < 70 || after.ci < 2.2)
        ? 'border'
        : 'good';
    const organCard = $('.pl-organ-card');
    organCard.dataset.perf = perfState;
    $('.pl-perf-status').textContent = L(
      perfState === 'poor' ? PRESSOR_TEXT.perfPoor : perfState === 'border' ? PRESSOR_TEXT.perfBorder : PRESSOR_TEXT.perfGood
    );
    $('.pl-perf-sub').textContent = `${L(PRESSOR_TEXT.map)} ${num(after.map)} mmHg · PP ${Math.round(after.ppRatio * 100)}%`;

    // 4. Top Congestion Phenotype Pill & Live SCAI Stage (A-E)
    const congMap = {
      euvolemic: PRESSOR_TEXT.congestionEuvolemic,
      lv: PRESSOR_TEXT.congestionLv,
      rv: PRESSOR_TEXT.congestionRv,
      biventricular: PRESSOR_TEXT.congestionBi,
    };
    const congPill = $('.pl-congestion-pill');
    congPill.dataset.cong = after.congestion;
    $('.pl-congestion-text').textContent = L(congMap[after.congestion]);

    root.querySelectorAll('[data-scai]').forEach(g => {
      g.classList.toggle('is-active', g.dataset.scai === after.scaiStage);
    });

    // 5. Bottom ACC 2025 Telemetry Chips (CPO, CI, PCWP/RAP, PAPi)
    const setChip = (key, valText, warn) => {
      const g = root.querySelector(`[data-chip="${key}"]`);
      g.classList.toggle('is-warn', Boolean(warn));
      g.querySelector('.pl-chip-v').textContent = valText;
    };
    setChip('cpo', `${num(after.cpo, 2)} W (${num(before.cpo, 2)})`, after.cpo < 0.6);
    setChip('ci', `${num(after.ci, 2)} (${num(before.ci, 2)})`, after.ci < 2.2);
    setChip('pcwp', `${num(after.pcwp)} / ${num(after.cvp)}`, after.pcwp > 15 || after.cvp > 15);
    setChip('papi', `${num(after.papi, 1)} · ${Math.round(after.ppRatio * 100)}%`, after.papi < 0.9 || after.ppRatio < 0.25);

    root.style.setProperty('--tone', String(Math.min(1, after.svr / 1800)));
  }

  function drawWave() {
    const { after, before } = view;
    const path = state => {
      const points = [];
      for (let i = 0; i <= 240; i += 1) {
        const u = i / 240;
        points.push(`${i ? 'L' : 'M'}${wx(u).toFixed(1)} ${wy(arterialWave((u * BEATS) % 1, state)).toFixed(1)}`);
      }
      return points.join('');
    };
    const afterPath = path(after);
    $('.pressor-wave-ghost').setAttribute('d', path(before));
    $('.pressor-wave-trace').setAttribute('d', afterPath);
    $('.pl-wave-area').setAttribute('d', `${afterPath} L${WAVE.right} ${WAVE.bottom} L${WAVE.left} ${WAVE.bottom} Z`);

    $('.pressor-wave-grid').innerHTML = [150, 100, 65, 0].map(p =>
      `<line x1="${WAVE.left}" x2="${WAVE.right}" y1="${wy(p)}" y2="${wy(p)}" class="${p === 65 ? 'is-target' : ''}"/><text x="${WAVE.left - 6}" y="${wy(p) + 4}" text-anchor="end">${p}</text>`).join('')
      + `<text x="${WAVE.left - 6}" y="${WAVE.top + 4}" text-anchor="end">mmHg</text>`;
    $('.pressor-wave-map').setAttribute('x1', WAVE.left);
    $('.pressor-wave-map').setAttribute('x2', WAVE.right);
    $('.pressor-wave-map').setAttribute('y1', wy(after.map));
    $('.pressor-wave-map').setAttribute('y2', wy(after.map));
    $('.pressor-wave-map-label').setAttribute('y', Math.max(WAVE.top + 14, wy(after.map) - 6));
    $('.pressor-wave-map-label').textContent = `${L(PRESSOR_TEXT.map)} ${num(after.map)} mmHg`;
    $('.pl-wave-bp-badge').textContent = `${num(after.systolic)}/${num(after.diastolic)} (${num(after.map)}) mmHg · SCAI ${after.scaiStage}`;
  }

  function drawBars() {
    const lang = getLang() === 'en' ? 'en' : 'tr';
    $('.pressor-bars').innerHTML = PRESSOR_RECEPTORS.map(row => {
      const value = Math.min(1, view.profile[row.id] ?? 0);
      return `<div class="pressor-bar" title="${row[lang]}"><span>${row.label}</span><div class="pressor-bar-track"><i style="width:${(value * 100).toFixed(0)}%"></i></div></div>`;
    }).join('');
  }

  function drawMeasures() {
    const { after, before } = view;
    const unitMin = getLang() === 'en' ? '/min' : '/dk';
    const unitCo = getLang() === 'en' ? 'L/min' : 'L/dk';
    const cell = (label, value, base, unit, warn = false) =>
      `<div class="${warn ? 'is-warn' : ''}"><dt>${L(label)}</dt><dd>${value}${unit ? ` ${unit}` : ''} <span>(${base})</span></dd></div>`;

    // Keep MAP as the FIRST cell (preserves browser test contract!)
    $('.pressor-measures').innerHTML = [
      cell(PRESSOR_TEXT.map, num(after.map), num(before.map), 'mmHg', after.map < 65),
      cell(PRESSOR_TEXT.cpo, num(after.cpo, 2), num(before.cpo, 2), 'W', after.cpo < 0.6),
      cell(PRESSOR_TEXT.co, num(after.co, 1), num(before.co, 1), unitCo, after.co < 3.0),
      cell(PRESSOR_TEXT.ci, num(after.ci, 2), num(before.ci, 2), 'L/m²', after.ci < 2.2),
      cell(PRESSOR_TEXT.svr, num(after.svr), num(before.svr), 'dyn·s·cm⁻⁵', after.svr > 2000),
      cell(PRESSOR_TEXT.hr, num(after.hr), num(before.hr), unitMin, after.hr > 120),
      cell(PRESSOR_TEXT.sv, num(after.sv), num(before.sv), 'mL', after.sv < 40),
      cell(PRESSOR_TEXT.pcwp, `${num(after.pcwp)}/${num(after.cvp)}`, `${num(before.pcwp)}/${num(before.cvp)}`, 'mmHg', after.pcwp > 15 || after.cvp > 15),
      cell(PRESSOR_TEXT.papi, num(after.papi, 1), num(before.papi, 1), '', after.papi < 0.9),
      cell(PRESSOR_TEXT.mvo2, `${num(after.mvo2 * 100)}%`, `${num(before.mvo2 * 100)}%`, '', after.mvo2 > 1.7),
    ].join('');

    const flags = [];
    if (after.map < 65) flags.push(L(PRESSOR_TEXT.lowMap));
    if (after.cpo < 0.6) flags.push(L(PRESSOR_TEXT.lowCpo));
    if (after.hr > 120) flags.push(L(PRESSOR_TEXT.tachy));
    if (after.co < 3) flags.push(L(PRESSOR_TEXT.lowCo));
    if (after.svr > 2000 && after.co < before.co) flags.push(L(PRESSOR_TEXT.highSvr));
    if (after.ppRatio < 0.25) flags.push(L(PRESSOR_TEXT.narrowPp));
    if (after.rapPcwpRatio > 0.6 && after.cvp > 12 || after.papi < 0.9) flags.push(L(PRESSOR_TEXT.rvCongest));
    if ((shock === 'cardiogenic' || shock === 'cs_normotensive' || shock === 'cs_rv') && running.has('phenylephrine') && running.size === 1) {
      flags.push(L(PRESSOR_TEXT.pureAlphaCs));
    }
    $('.pressor-flags').textContent = flags.join(' · ');
    $('.pressor-flags').hidden = !flags.length;
  }

  function renderText() {
    root.querySelectorAll('[data-t]').forEach(node => { node.textContent = L(PRESSOR_TEXT[node.dataset.t]); });
    $('.pressor-eyebrow').textContent = L(PRESSOR_TEXT.eyebrow);
    $('h2').textContent = L(PRESSOR_TEXT.title);
    $('.pressor-intro').textContent = L(PRESSOR_TEXT.intro);
    $('.pressor-clear').textContent = L(PRESSOR_TEXT.clear);
    $('.pressor-caveat').textContent = L(PRESSOR_TEXT.caveat);
    $('.pressor-scene title').textContent = L(PRESSOR_TEXT.title);
    $('.pressor-wave title').textContent = L(PRESSOR_TEXT.wave);
    $('.pressor-shock').innerHTML = PRESSOR_SHOCKS.map(s => `<option value="${s.id}"${s.id === shock ? ' selected' : ''}>${L(s.name)}</option>`).join('');
    $('.pressor-shock-detail').textContent = L(PRESSOR_SHOCKS.find(s => s.id === shock).detail);
    $('.pressor-baro').checked = baroreflex;
    for (const drug of PRESSOR_DRUGS) {
      const row = root.querySelector(`[data-drug="${drug.id}"]`), on = running.has(drug.id);
      const unit = getLang() === 'en' ? drug.dose.unitEn : drug.dose.unit;
      row.classList.toggle('is-on', on);
      row.querySelector('.pressor-drug-toggle').textContent = L(drug.name);
      row.querySelector('.pressor-drug-toggle').setAttribute('aria-pressed', String(on));
      row.querySelector('.pressor-drug-cat').textContent = L(PRESSOR_CATEGORIES[drug.category]);
      row.querySelector('.pressor-dose').hidden = !on;
      row.querySelector('.pressor-dose input').setAttribute('aria-label', `${L(drug.name)} ${L(PRESSOR_TEXT.dose)} (${unit})`);
      row.querySelector('.pressor-dose input').value = running.get(drug.id) ?? drug.dose.start;
      row.querySelector('.pressor-dose output').textContent = `${num(running.get(drug.id) ?? drug.dose.start, drug.dose.step < 0.1 ? 3 : drug.dose.step < 1 ? 2 : 0)} ${unit}`;
      row.querySelector('.pressor-drug-label').textContent = `${L(PRESSOR_TEXT.labelRange)}: ${drug.dose.min}-${drug.dose.max} ${unit}`;
    }
    const notes = entries().map(({ drug, dose }) =>
      `<li><strong>${L(drug.name)}</strong> (${L(PRESSOR_CATEGORIES[drug.category])}) ${L(drug.note)} <em>${L(drug.label)}</em> <span>${L(PRESSOR_TEXT.dose)}: ${Math.round(doseFraction(drug, dose) * 100)}%</span></li>`);
    $('.pressor-notes').innerHTML = notes.length ? notes.join('') : `<li>${L(PRESSOR_TEXT.noDrug)}</li>`;
    $('.pressor-sources ol').innerHTML = PRESSOR_SOURCES.map(s => `<li>${s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${s.label}</a>` : s.label}</li>`).join('');
  }

  function render() {
    view = runCase(entries(), { shock, baroreflex });
    renderText(); drawScene(); drawWave(); drawBars(); drawMeasures(); animate();
  }
  render();
  return {
    refresh: render,
    setCase: patch => {
      if (patch.shock) shock = patch.shock;
      if (patch.drugs) running = new Map(Object.entries(patch.drugs));
      if ('baroreflex' in patch) baroreflex = patch.baroreflex;
      render();
    },
    readout: () => ({ ...view.after, profile: { ...view.profile } }),
  };
}

export { RECEPTORS };
