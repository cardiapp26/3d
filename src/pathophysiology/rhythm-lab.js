// Shell shared by the rhythm stations (atrial rhythms, AV junction and accessory pathways, PVC sites):
// rhythm buttons, one clock, the heart map and the ECG in step, a reading and a comparison table.
// A scene supplies the content:
//   { key, text, groups: [[group, [ids]]], initial, sources: [[url, name]],
//     map: { view, art(prefix, id, t), animator(svg, id), mount?(svg, { changed }) },
//     strip(prefix, id, t, timing?) => { markup, height, rows },
//     stripAnimator(svg, rows, id)?, followCursor?, rows(id, t) => [cells] }
// A map with mount draws itself: mount gives { select(id, t, lang, refocus) => draw(ms), destroy(), timing?(id) }.
// timing(id) gives the times the map shows when it has its own (a 3D heart that closes a circuit on its
// own walls), or null; the strip is then drawn with them. The map calls changed() when they arrive.
import { createCycleClock, createMotionBar } from './cycle-clock.js';
import { ECG, WINDOW_MS, ecgX, stripAnimator } from './rhythm-ecg.js';
import './rhythm-lab.css';

let sequence = 0;

function markup(prefix, scene) {
  return `
    <div class="rl-cases">
      ${scene.groups.map(([group, ids]) => `<div class="rl-group" role="group" aria-labelledby="${prefix}-${group}">
        <span id="${prefix}-${group}" data-rl-group="${group}"></span>
        <div class="preset-pill-group">${ids.map(id => `<button class="preset-pill" type="button" data-rl-case="${id}"></button>`).join('')}</div>
      </div>`).join('')}
    </div>
    <details class="rl-reading lesson-note"><summary><strong data-rl-name aria-live="polite"></strong></summary><span data-rl-insight></span></details>
    <div class="rl-figures">
      <figure><figcaption id="${prefix}-map" data-rl-label="figure"></figcaption>
        <svg viewBox="0 0 ${scene.map.view.width} ${scene.map.view.height}" role="img" aria-labelledby="${prefix}-map" data-rl-map></svg>
        <ul class="rl-legend"></ul></figure>
      <figure><figcaption id="${prefix}-strip" data-rl-label="strip"></figcaption>
        <div class="rl-strip-scroll"><svg viewBox="0 0 ${ECG.width} 400" role="img" aria-labelledby="${prefix}-strip" data-rl-strip></svg></div></figure>
    </div>
    <div class="rl-table-scroll"><table class="rl-table"><thead><tr></tr></thead><tbody></tbody></table></div>
    <div class="rl-points"></div>
    <p class="rl-scope" data-rl-label="scope"></p>
    <details><summary data-rl-label="sources"></summary>${scene.sources.map(([href, name]) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${name}</a>`).join('')}</details>`;
}

export function createRhythmLab({ container, lang = 'tr', scene }) {
  let language = lang === 'en' ? 'en' : 'tr', current = scene.initial, drawMap = null, drawStrip = null;
  const prefix = `rl-${scene.key}-${++sequence}`, ids = scene.groups.flatMap(([, list]) => list);
  const clock = createCycleClock({ bpm: 60000 / WINDOW_MS, speed: 0.25 });
  const motion = createMotionBar(clock, { getLang: () => language, label: { tr: scene.text.tr.clock, en: scene.text.en.clock } });
  // Phase 1 wraps to the start of the strip; keep the last seekable frame inside it.
  motion.element.querySelector('[data-cycle-scrub]').max = '0.995';
  const root = document.createElement('section');
  root.className = 'rl';
  root.dataset.rl = scene.key;
  root.innerHTML = markup(prefix, scene);
  container.append(root);

  const $ = selector => root.querySelector(selector);
  $('.rl-reading').after(motion.element);
  const buttons = [...root.querySelectorAll('[data-rl-case]')], mapSvg = $('[data-rl-map]'), stripSvg = $('[data-rl-strip]'), scroller = $('.rl-strip-scroll');

  const vectorHost=document.createElement('div');
  let drawVectors;
  if(scene.vectors) $('.rl-figures').after(vectorHost);
  const model = scene.map.mount?.(mapSvg, { changed: () => { if (drawMap) { renderStrip(); draw(); } } });
  function draw(state = clock.getState()) {
    motion.render(state);
    if (!drawMap) return;
    const now = state.phase * WINDOW_MS;
    drawMap(now);
    drawStrip(now);
    drawVectors?.(now);
    // On narrow screens the strip is wider than its box: keep the cursor in view.
    if (scene.followCursor !== false && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = (ecgX(now) / ECG.width) * scroller.scrollWidth - scroller.clientWidth / 2;
    }
  }

  /** Draws the ECG of the current case, with the times of the mounted map when it has its own. */
  function renderStrip() {
    const strip = scene.strip(`${prefix}-s`, current, scene.text[language], model?.timing?.(current) ?? undefined);
    stripSvg.setAttribute('viewBox', `0 0 ${ECG.width} ${strip.height}`);
    stripSvg.innerHTML = strip.markup;
    drawStrip = (scene.stripAnimator ?? stripAnimator)(stripSvg, strip.rows, current);
  }

  function renderCase(refocus = true) {
    const t = scene.text[language], [name, insight] = t.cases[current];
    root.dataset.rlCurrent = current;
    $('[data-rl-name]').textContent = name;
    $('[data-rl-insight]').textContent = insight;
    buttons.forEach(b => {
      const on = b.dataset.rlCase === current;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    root.querySelectorAll('[data-rl-row]').forEach(row => row.classList.toggle('is-current', row.dataset.rlRow === current));
    if (!model) mapSvg.innerHTML = scene.map.art(`${prefix}-m`, current, t);
    renderStrip();
    drawMap = model ? model.select(current, t, language, refocus) : scene.map.animator(mapSvg, current);
    drawVectors=scene.vectors?.(vectorHost,current,language,model,ms=>clock.seek(ms/WINDOW_MS));
    clock.refresh();
    draw();
  }

  function renderLanguage() {
    const t = scene.text[language];
    root.querySelectorAll('[data-rl-label]').forEach(node => { node.textContent = t[node.dataset.rlLabel]; });
    root.querySelectorAll('[data-rl-group]').forEach(node => { node.textContent = t.groups[node.dataset.rlGroup]; });
    buttons.forEach(b => { b.textContent = t.cases[b.dataset.rlCase][2]; });
    $('.rl-legend').innerHTML = t.legend.map(([color, text]) => `<li><i style="--rl-key:${color}"></i>${text}</li>`).join('');
    $('.rl-table thead tr').innerHTML = t.columns.map(c => `<th scope="col">${c}</th>`).join('');
    $('.rl-table tbody').innerHTML = ids.map(id => `<tr data-rl-row="${id}"><th scope="row"><button type="button" data-rl-pick="${id}">${t.cases[id][0]}</button></th>${scene.rows(id, t).map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('');
    $('.rl-points').innerHTML = t.points.map(([title, text]) => `<div><h3>${title}</h3><p>${text}</p></div>`).join('');
    motion.setLanguage();
    renderCase(false);
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-rl-case], [data-rl-pick], [data-rl-site]');
    if (!button) return;
    const { rlCase, rlPick, rlSite } = button.dataset;
    current = rlCase ?? rlPick ?? rlSite;
    renderCase();
    if (rlPick) root.querySelector('.rl-reading').scrollIntoView({ block: 'nearest' });
  });
  renderLanguage();
  const unsubscribe = clock.subscribe(draw);

  return {
    updateLanguage(next) { language = next === 'en' ? 'en' : 'tr'; renderLanguage(); },
    destroy() { model?.destroy(); unsubscribe(); clock.destroy(); root.remove(); }
  };
}
