import { RECEPTORS, runCase, arterialWave, doseFraction } from './pressor-lab-model.js';
import { PRESSOR_DRUGS, PRESSOR_RECEPTORS, PRESSOR_SHOCKS, PRESSOR_SOURCES, PRESSOR_TEXT } from './pressor-lab-data.js';
import './pressor-lab.css';

const WAVE = { w: 660, h: 180, left: 46, right: 648, top: 14, bottom: 150, hi: 180, lo: 0 };
const wx = u => WAVE.left + u * (WAVE.right - WAVE.left);
const wy = p => WAVE.bottom - (p / WAVE.hi) * (WAVE.bottom - WAVE.top);
const BEATS = 4;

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
      <svg class="pressor-scene" viewBox="0 0 320 240" role="img"><title></title>
        <path class="pressor-artery" fill="none" stroke-linecap="round"/>
        <g class="pressor-particles"></g>
        <g class="pressor-heart"><path class="pressor-heart-body"/><text class="pressor-heart-label" x="86" y="156" text-anchor="middle"></text></g>
        <text class="pressor-scene-svr" x="300" y="206" text-anchor="end"></text>
        <text class="pressor-scene-co" x="20" y="206"></text>
      </svg>
      <svg class="pressor-wave" viewBox="0 0 ${WAVE.w} ${WAVE.h}" role="img"><title></title>
        <g class="pressor-wave-grid"></g>
        <path class="pressor-wave-ghost" fill="none"/><path class="pressor-wave-trace" fill="none"/>
        <line class="pressor-wave-map"/><text class="pressor-wave-map-label" x="${WAVE.right - 6}" text-anchor="end"></text>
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
  let view = null, phase = 0, last = 0, visible = true;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.createElement('section');
  root.className = 'pressor';
  root.innerHTML = MARKUP;
  mount.append(root);
  const $ = selector => root.querySelector(selector);
  const L = value => value[getLang() === 'en' ? 'en' : 'tr'];
  const num = (value, digits = 0) => value.toLocaleString(getLang() === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  for (const drug of PRESSOR_DRUGS) {
    const row = document.createElement('div');
    row.className = 'pressor-drug';
    row.dataset.drug = drug.id;
    row.style.setProperty('--accent', drug.accent);
    row.innerHTML = `<button type="button" class="pressor-drug-toggle" aria-pressed="false"></button>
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
      animate();
    }
    requestAnimationFrame(tick);
  }

  function animate() {
    const { after } = view, beat = phase % 1;
    const squeeze = 0.12 + 0.26 * Math.min(1.6, after.inotropy) * Math.exp(-(((beat - 0.16) / 0.19) ** 2));
    $('.pressor-heart').setAttribute('transform', `translate(86 108) scale(${(1 - squeeze * 0.5).toFixed(3)} ${(1 - squeeze).toFixed(3)}) translate(-86 -108)`);
    const u = phase / BEATS;
    $('.pressor-wave-dot').setAttribute('cx', wx(u));
    $('.pressor-wave-dot').setAttribute('cy', wy(arterialWave(beat, after)));
    const speed = Math.min(1.6, after.co / 5);
    $('.pressor-particles').style.setProperty('--flow', `${(3.2 / Math.max(0.25, speed)).toFixed(2)}s`);
  }

  function drawScene() {
    const { after, before } = view;
    const narrow = Math.max(5, 22 * (before.svr / after.svr) ** 0.6);
    $('.pressor-artery').setAttribute('stroke-width', narrow.toFixed(1));
    $('.pressor-artery').setAttribute('d', 'M132 108 H196 Q244 108 248 150 V186');
    const particles = $('.pressor-particles');
    particles.innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<circle class="pressor-particle" r="${Math.max(2, narrow / 5).toFixed(1)}" style="--delay:${(i * 0.64).toFixed(2)}s"><animateMotion dur="3.2s" repeatCount="indefinite" begin="${(i * 0.64).toFixed(2)}s" path="M132 108 H196 Q244 108 248 150 V186"/></circle>`).join('');
    $('.pressor-heart-body').setAttribute('d', 'M86 64c16-22 46-16 46 10 0 26-30 42-46 60-16-18-46-34-46-60 0-26 30-32 46-10z');
    $('.pressor-heart-label').textContent = `${num(after.co, 1)} L/${getLang() === 'en' ? 'min' : 'dk'}`;
    $('.pressor-scene-svr').textContent = `SVR ${num(after.svr)} dyn·s·cm⁻⁵`;
    $('.pressor-scene-co').textContent = `${num(after.hr)} /${getLang() === 'en' ? 'min' : 'dk'}`;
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
    $('.pressor-wave-ghost').setAttribute('d', path(before));
    $('.pressor-wave-trace').setAttribute('d', path(after));
    $('.pressor-wave-grid').innerHTML = [150, 100, 65, 0].map(p =>
      `<line x1="${WAVE.left}" x2="${WAVE.right}" y1="${wy(p)}" y2="${wy(p)}" class="${p === 65 ? 'is-target' : ''}"/><text x="${WAVE.left - 6}" y="${wy(p) + 4}" text-anchor="end">${p}</text>`).join('')
      + `<text x="${WAVE.left - 6}" y="${WAVE.top + 4}" text-anchor="end">mmHg</text>`;
    $('.pressor-wave-map').setAttribute('x1', WAVE.left); $('.pressor-wave-map').setAttribute('x2', WAVE.right);
    $('.pressor-wave-map').setAttribute('y1', wy(after.map)); $('.pressor-wave-map').setAttribute('y2', wy(after.map));
    $('.pressor-wave-map-label').setAttribute('y', wy(after.map) - 6);
    $('.pressor-wave-map-label').textContent = `${L(PRESSOR_TEXT.map)} ${num(after.map)} mmHg`;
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
    const cell = (label, value, base, unit) => `<div><dt>${L(label)}</dt><dd>${value}${unit ? ` ${unit}` : ''} <span>(${base})</span></dd></div>`;
    $('.pressor-measures').innerHTML = [
      cell(PRESSOR_TEXT.map, num(after.map), num(before.map), 'mmHg'),
      cell(PRESSOR_TEXT.hr, num(after.hr), num(before.hr), getLang() === 'en' ? '/min' : '/dk'),
      cell(PRESSOR_TEXT.co, num(after.co, 1), num(before.co, 1), getLang() === 'en' ? 'L/min' : 'L/dk'),
      cell(PRESSOR_TEXT.sv, num(after.sv), num(before.sv), 'mL'),
      cell(PRESSOR_TEXT.svr, num(after.svr), num(before.svr), 'dyn·s·cm⁻⁵'),
      cell(PRESSOR_TEXT.mvo2, `${num(after.mvo2 * 100)}%`, `${num(before.mvo2 * 100)}%`, ''),
    ].join('');
    const flags = [];
    if (after.map < 65) flags.push(L(PRESSOR_TEXT.lowMap));
    if (after.hr > 120) flags.push(L(PRESSOR_TEXT.tachy));
    if (after.co < 3) flags.push(L(PRESSOR_TEXT.lowCo));
    if (after.svr > 2000 && after.co < before.co) flags.push(L(PRESSOR_TEXT.highSvr));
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
      row.querySelector('.pressor-dose').hidden = !on;
      row.querySelector('.pressor-dose input').setAttribute('aria-label', `${L(drug.name)} ${L(PRESSOR_TEXT.dose)} (${unit})`);
      row.querySelector('.pressor-dose input').value = running.get(drug.id) ?? drug.dose.start;
      row.querySelector('.pressor-dose output').textContent = `${num(running.get(drug.id) ?? drug.dose.start, drug.dose.step < 0.1 ? 3 : drug.dose.step < 1 ? 2 : 0)} ${unit}`;
      row.querySelector('.pressor-drug-label').textContent = `${L(PRESSOR_TEXT.labelRange)}: ${drug.dose.min}-${drug.dose.max} ${unit}`;
    }
    const notes = entries().map(({ drug, dose }) =>
      `<li><strong>${L(drug.name)}</strong> ${L(drug.note)} <em>${L(drug.label)}</em> <span>${L(PRESSOR_TEXT.dose)}: ${Math.round(doseFraction(drug, dose) * 100)}%</span></li>`);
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
