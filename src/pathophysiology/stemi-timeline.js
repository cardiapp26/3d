import { createMiHeart } from './mi-heart.js';
import { CLINICAL_CONDITIONS, sampleConditionLeadMv } from '../ecg/clinical-ecg-simulator.js';
import { MI_STAGES, applyMiStage } from '../ecg/ecg-mi-evolution.js';

const stages = [{ id: 'before', tr: 'Olay öncesi', en: 'Before onset' }, ...MI_STAGES];
const details = {
  tr: ['Referans atım. ST segmenti bazal çizgide.', 'T dalgası genişler ve yükselir.', 'ST segmenti yükselir. Bu örnekte R küçülür ve Q belirir.', 'ST yüksekliği azalır. T ters döner, Q belirginleşir.', 'ST bazale döner. Bu örnekte Q kalır, T negatifliği azalır.'],
  en: ['Reference beat with ST at baseline.', 'The T wave broadens and rises.', 'ST rises. In this example R shrinks and a Q wave appears.', 'ST elevation recedes. T inverts and Q becomes prominent.', 'ST returns to baseline. Here Q persists and T inversion diminishes.']
};
const normal = CLINICAL_CONDITIONS.find(c => c.id === 'normal_sinus');
const anterior = CLINICAL_CONDITIONS.find(c => c.id === 'anterior_stemi');
const duration = 4400;

// Align all rows to the same 75 bpm clock. Four beats, 200 px/s and 80 px/mV.
export function stemiSamples(index) {
  const condition = index ? applyMiStage(anterior, stages[index].id) : normal;
  return Array.from({ length: 1281 }, (_, i) => sampleConditionLeadMv(condition, 'V4', (i % 320) / 400, 0, 75));
}

function plot(canvas, index, reference) {
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  for (let i = 0; i <= 640; i += 8) {
    ctx.strokeStyle = i % 40 ? '#f8dfd9' : '#eebcb2';
    ctx.lineWidth = i % 40 ? .55 : .85;
    ctx.beginPath();
    ctx.moveTo(i,0); ctx.lineTo(i,128);
    if (i <= 128) { ctx.moveTo(0,i); ctx.lineTo(640,i); }
    ctx.stroke();
  }
  function trace(values, ghost) {
    ctx.setLineDash(ghost ? [4,3] : []);
    ctx.strokeStyle = ghost ? '#879697' : index ? '#133d3a' : '#137568';
    ctx.lineWidth = ghost ? 1.3 : 2.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    values.forEach((mv,i) => ctx.lineTo(i/2,72-80*mv));
    ctx.stroke();
  }
  if (index) trace(reference,true);
  const values = stemiSamples(index);
  trace(values,false);
  if (index) {
    // Highlight T, ST, inverted T and Q respectively, in beat-relative seconds.
    const [from,to] = [[0,0],[.39,.59],[.335,.412],[.41,.57],[.249,.302]][index];
    ctx.strokeStyle = '#bb3f23';
    ctx.lineWidth = 2.9;
    for (let beat=0;beat<4;beat++) {
      ctx.beginPath();
      for (let i=Math.round(from*400);i<=Math.round(to*400);i++) {
        const j=beat*320+i;
        ctx.lineTo(j/2,72-80*values[j]);
      }
      ctx.stroke();
    }
  }
}

export function createStemiTimeline(root, cascade, clock, initialLang, topicList = root) {
  const nav = document.createElement('div'), panel = document.createElement('section');
  nav.className = 'preset-pill-group';
  nav.innerHTML = '<button type="button" class="preset-pill"></button><button type="button" class="preset-pill"></button>';
  panel.className = 'stemi-sequence';
  panel.hidden = true;
  topicList.prepend(nav);
  root.append(panel);
  const [first, second] = nav.children;
  let lang = initialLang, index = 0, elapsed = 0, frame = 0, last, resume = false;
  const tr = (a,b) => lang === 'tr' ? a : b;
  const reference = stemiSamples(0);
  panel.innerHTML = `<header><h3></h3><button class="preset-pill" type="button"></button></header>
    <p></p><div class="mi-sync"><div class="mi-slot"></div><div class="stemi-rows">${stages.map(s=>`<button type="button" data-mi="${s.id}">
    <span><strong></strong><small></small></span>
    <span class="stemi-paper"><canvas width="1280" height="256" aria-hidden="true"></canvas><i></i></span>
    </button>`).join('')}</div></div><footer><span></span> <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5063911/" target="_blank" rel="noopener noreferrer"></a></footer>`;
  const play = panel.querySelector('header button');
  const rows = [...panel.querySelectorAll('[data-mi]')];
  let atlas;
  function display() {
    atlas?.update(panel.querySelector('.mi-slot'),'lad',index,lang);
    panel.classList.toggle('is-playing', Boolean(frame));
    rows.forEach((row,i) => row.setAttribute('aria-pressed',String(index === i)));
    play.textContent = frame ? tr('Ⅱ Duraklat','Ⅱ Pause') : elapsed >= duration ? tr('↻ Tekrar','↻ Replay') : tr('▶ Oynat','▶ Play');
    sweep();
  }
  function sweep() {
    atlas?.sweep(elapsed*8000/duration);
    rows[index].style.setProperty('--sweep', (100*elapsed/duration)+'%');
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    display();
  }
  function tick(now) {
    elapsed += Math.max(0,Math.min(100,now-last));
    last = now;
    if (elapsed >= duration) {
      if (index === rows.length-1) { elapsed = duration; stop(); return; }
      index++;
      elapsed = 0;
      display();
    }
    sweep();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    if (frame) return;
    if (elapsed >= duration) { index = 0; elapsed = 0; }
    last = performance.now();
    frame = requestAnimationFrame(tick);
    display();
  }
  play.onclick = () => frame ? stop() : start();
  rows.forEach((row,i) => {
    plot(row.querySelector('canvas'),i,reference);
    row.onclick = () => { index=i; elapsed=0; stop(); };
  });
  function open(show) {
    if (show === !panel.hidden) return;
    if (show) { resume = clock.getState().playing; clock.setPlaying(false); }
    panel.hidden = !show;
    if(show)atlas??=createMiHeart();
    cascade.hidden = show;
    first.setAttribute('aria-pressed', String(!show));
    second.setAttribute('aria-pressed', String(show));
    if(show)display();
    if (!show) { stop(); clock.setPlaying(resume); }
    else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) start();
  }
  first.onclick = () => open(false);
  second.onclick = () => open(true);
  first.setAttribute('aria-pressed','true');
  second.setAttribute('aria-pressed','false');
  function updateLanguage(next) {
    lang = next;
    first.textContent = tr('İskemik kaskad','Ischemic cascade');
    second.textContent = tr('STEMI · EKG evrimi','STEMI · ECG evolution');
    panel.querySelector('h3').textContent = tr('Anterior STEMI zamanla nasıl değişir?', 'How does anterior STEMI evolve?');
    panel.querySelector('p').textContent = tr('V4 · Kesik çizgi olay öncesi EKG’yi, kırmızı bölüm değişen dalgayı gösterir. İncelemek için bir evre seçin.', 'V4 · Dashes show the baseline ECG. Red highlights the change. Select a stage to compare.');
    rows.forEach((row,i) => {
      row.querySelector('strong').textContent = stages[i][lang];
      row.querySelector('small').textContent = details[lang][i];
    });
    panel.querySelector('footer span').textContent = tr('Sentetik örnek. Evreler ve süreler yaklaşık olup reperfüzyonla değişebilir. Her hastada Q dalgası gelişmez.', 'Synthetic example. Timing and patterns vary with reperfusion. Q waves do not always develop.');
    panel.querySelector('a').textContent = tr('Kaynak','Source');
    display();
  }
  updateLanguage(lang);
  return { updateLanguage, destroy(){stop();atlas?.destroy();} };
}
