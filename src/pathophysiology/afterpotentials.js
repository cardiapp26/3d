import {createCycleClock, createMotionBar} from './cycle-clock.js';
import {dadFrame} from './digoxin-dad.js';
import {eadFrame, rhythm, windowMs} from './afterpotential-model.js';
import './afterpotentials.css';

const outcomes = [
  ['local','Yalnız EAD','Local EAD'],
  ['single','Tek VES','Single PVC'],
  ['tdp','Torsades de pointes','Torsades de pointes']
];
const stops = [
  [200,'Ca²⁺ girişi','Ca²⁺ entry'],[455,'Toparlanma','Recovery'],
  [555,'EAD'],[690,'DAD'],[1570,'Ritim','Rhythm']
];
const line = (length,x,y) => Array.from({length:length/2+1},(_,i)=>
  (i?'L':'M')+x(i*2).toFixed(2)+' '+y(i*2).toFixed(2)).join('');
const x = ms=>58+ms*.45;
const y = vm=>164-(vm+90)*.83;
const stripX = ms=>14+ms*.243;

function panel(early) {
  const vm = ms=>early ? eadFrame(ms).voltage : dadFrame(ms,false).vm;
  const start=early?505:630, end=early?610:865;
  return `<div class="ad-panel">
    <h3></h3>
    <svg viewBox="0 0 530 204" role="img" aria-label="${early?'EAD':'DAD'}">
      <rect x="${x(start)}" y="49" width="${x(end)-x(start)}" height="121" fill="#ffcd7028"/>
      ${[0,250,500,750,1000].map(ms=>`<path d="M${x(ms)} 52V172" stroke="#37505b"/>
        <text x="${x(ms)}" y="192" text-anchor="middle">${ms}</text>`).join('')}
      <text x="12" y="192">ms</text><text x="12" y="64">mV</text>
      ${[0,-90].map(v=>`<text x="9" y="${y(v)+5}">${v}</text><path d="M58 ${y(v)}H508" stroke="#58707b"/>`).join('')}
      <text x="12" y="30" font-weight="bold">${early?'Caᵥ1.2':'RyR2 → NCX'}</text>
      <path d="M125 20H171M221 20H266" stroke="#84adba" stroke-width="10"/>
      <g data-gate stroke="#ffb8d9" stroke-width="13" stroke-linecap="round">
        <path d="M178 9V32"/><path d="M214 9V32"/></g>
      <g data-ions>${Array.from({length:3},(_,i)=>`<circle cx="${190+6*i}" r="3.5" fill="${early?'#ffb8d9':'#80d8ff'}"/>`).join('')}</g>
      <text data-status x="278" y="29" fill="#ffdc8a"></text>
      <path d="${line(1000,x,ms=>y(vm(ms)))}" fill="none" stroke="${early?'#ffba90':'#8cebd9'}" stroke-width="3"/>
      <text x="${x(start)}" y="${early?74:129}" fill="#ffdc8a">${early?'EAD':'DAD'}</text>
      <g data-pointer><path d="M0 50V172" stroke="#ffdc8a" stroke-opacity=".55" stroke-width="1.5"/><circle r="5" fill="#ffdc8a"/></g>
    </svg>
    <p></p></div>`;
}

export function createAfterpotentials({container,lang}) {
  const root=document.createElement('section');
  root.className='ad-lab';
  container.append(root);
  const t=(tr,en=tr)=>lang==='en'?en:tr;
  const clock=createCycleClock({bpm:60000/windowMs,speed:.5});
  const bar=createMotionBar(clock,{getLang:()=>lang,label:{tr:'Ortak zaman',en:'Shared time'}});
  const q=s=>root.querySelector(s);
  let mode='tdp';
  root.innerHTML=`<div class="preset-pill-group">${outcomes.map(([id])=>`<button class="preset-pill" data-outcome="${id}"></button>`).join('')}</div>
    <div class="ad-panels">${panel(true)}${panel(false)}</div>
    <div class="preset-pill-group">${stops.map(([ms])=>`<button class="preset-pill" data-seek-ms="${ms}"></button>`).join('')}</div>
    <strong data-rhythm-title></strong>
    <svg class="ad-strip" viewBox="0 0 1000 146" role="img">
      ${Array.from({length:41},(_,i)=>`<path d="M${stripX(i*100)} 10V124" stroke="${i%5?'#264651':'#426573'}"/>`).join('')}
      <path d="M14 73H986" stroke="#58707b"/>
      <rect x="${stripX(600)}" y="10" width="46" height="114" fill="#ffcc722a" data-highlight/>
      <path data-signal fill="none" stroke="#96efd9" stroke-width="3"/>
      <text x="17" y="141">0</text>${[1,2,3,4].map(i=>`<text x="${stripX(1000*i)}" y="141" text-anchor="middle">${i} s</text>`).join('')}
      <g data-sweep><path d="M0 7V124" stroke="#ffdb7b" stroke-width="2"/><circle r="5" fill="#ffdb7b"/></g>
    </svg>
    <p data-story></p><details><summary></summary><p></p>
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4411259/">I꜀ₐ,ₗ · EAD</a> ·
    <a href="https://www.jacc.org/doi/full/10.1016/j.jacep.2023.10.033">JACC EP · EAD / DAD</a></details>`;
  q('.ad-panels').before(bar.element);
  const panels=[...root.querySelectorAll('.ad-panel')].map(el=>({
    title:el.querySelector('h3'),note:el.querySelector('p'),status:el.querySelector('[data-status]'),
    pointer:el.querySelector('[data-pointer]'),gate:el.querySelector('[data-gate]'),ions:el.querySelector('[data-ions]')
  }));
  const sweep=q('[data-sweep]'),time=q('[data-cycle-phase]');
  const signalY=ms=>73-41*rhythm(ms,mode);
  function draw(state) {
    bar.render(state);
    const ms=state.phase*windowMs;
    const u=Math.min(ms,1000);
    const ead=eadFrame(u), dad=dadFrame(u,false);
    time.textContent=Math.round(ms)+' ms';
    panels.forEach(({pointer,gate,ions,status},i)=>{
      const opening=i?dad.leak:ead.opening;
      pointer.setAttribute('transform',`translate(${x(u)} 0)`);
      pointer.lastElementChild.setAttribute('cy',y(i?dad.vm:ead.voltage));
      gate.children[0].setAttribute('transform',`translate(${12*(1-opening)} 0)`);
      gate.children[1].setAttribute('transform',`translate(${-12*(1-opening)} 0)`);
      ions.setAttribute('opacity',opening);
      ions.setAttribute('transform',`translate(0 ${u%48})`);
      const label=i ? (u<600?t('SR aşırı yüklü','SR overloaded'):u<630?t('Spontan Ca²⁺ salınımı','Spontaneous Ca²⁺ release'):u<865?'NCX · 3 Na⁺ ↓ / 1 Ca²⁺ ↑':t('Eşik altı','Below threshold'))
        : u<180?t('Kapalı','Closed'):u<280?t('Açık · Ca²⁺ ↓','Open · Ca²⁺ ↓'):u<390?t('İnaktif','Inactivated'):u<505?t('İnaktivasyondan çıkış','Recovery from inactivation'):u<622?t('Tekrar açık · Ca²⁺ ↓','Reopened · Ca²⁺ ↓'):t('Kapalı','Closed');
      if(status.textContent!==label) status.textContent=label;
    });
    sweep.setAttribute('transform',`translate(${stripX(ms)} 0)`);
    sweep.lastElementChild.setAttribute('cy',signalY(ms));
  }
  function render(){
    bar.setLanguage();
    outcomes.forEach(([id,tr,en])=>{
      const btn=q(`[data-outcome="${id}"]`);
      btn.textContent=t(tr,en);
      btn.classList.toggle('active',id===mode);
      btn.setAttribute('aria-pressed',String(id===mode));
    });
    stops.forEach(([ms,tr,en])=>q(`[data-seek-ms="${ms}"]`).textContent=t(tr,en));
    panels[0].title.textContent=t('EAD · Repolarizasyon sırasında','EAD · During repolarization');
    panels[1].title.textContent=t('DAD · Repolarizasyondan sonra','DAD · After repolarization');
    panels[0].note.textContent=t('Örnekte IKr azalır. Repolarizasyon yavaşlayınca bazı L tipi kanallar inaktivasyondan çıkar. Voltaj hâlâ açılmaya uygundur. Yeniden Ca²⁺ girişi faz 2–3’te voltajı yükseltir.','Here reduced IKr slows repolarization. Some L-type channels recover from inactivation while voltage still permits activation. Renewed Ca²⁺ entry raises voltage in phase 2–3.');
    panels[1].note.textContent=t('Faz 4’te aşırı yüklü depodan RyR2 yoluyla Ca²⁺ salınır. NCX bir Ca²⁺ çıkarırken üç Na⁺ alır. Net içe akım DAD oluşturur. Bu örnekte eşik aşılmaz.','In phase 4 an overloaded store releases Ca²⁺ via RyR2. NCX imports three Na⁺ per Ca²⁺ exported. Net inward current produces a subthreshold DAD here.');
    const title=t('Uzun QT · Yüzey EKG’si · Üst paneller ilk 1 saniye','Long QT · Surface ECG · First second shown above');
    q('[data-rhythm-title]').textContent=title;
    q('.ad-strip').setAttribute('aria-label',title);
    q('[data-highlight]').setAttribute('opacity',mode==='local'?0:1);
    q('[data-signal]').setAttribute('d',line(windowMs,stripX,signalY));
    q('[data-story]').textContent=mode==='local'
      ? t('EAD yerel kalır. Uzun QT’ye rağmen ek QRS oluşmaz.','The EAD remains local. No extra QRS occurs despite QT prolongation.')
      : mode==='single'?t('EAD kaynaklı uyarı yayılır ve T dalgası üzerine bir VES düşer. Bu örnekte taşikardi sürmez.','An EAD-triggered impulse propagates as a PVC on the T wave. Tachycardia does not persist here.')
      : t('Sarı bantta VES, T dalgasına denk gelir. Bazı bölgeler toparlanmışken diğerleri hâlâ refrakterdir. Tek yönlü blok ve yeniden giriş, değişen odaklarla birlikte torsades’i sürdürebilir. QRS genliği ve polaritesinin değişimini izleyin.','A PVC falls on the T wave in the gold band. Some regions have recovered while others remain refractory. Unidirectional block and reentry, together with changing foci, may sustain torsades. Note changing QRS amplitude and polarity.');
    q('summary').textContent=t('Model ve kaynaklar','Model and sources');
    q('details p').textContent=t('Üst paneller ilk saniyeyi gösterir. EKG yalnızca EAD senaryosuna aittir. Bunlar temsili eğrilerdir. Her uzun QT’de EAD, her EAD’de torsades gelişmez.','Upper panels show the first second. Only the EAD scenario drives the example ECG. These are illustrative traces. Long QT does not always produce EADs, and EADs do not always trigger torsades.');
    draw(clock.getState());
  }
  outcomes.forEach(([id])=>q(`[data-outcome="${id}"]`).onclick=()=>{mode=id;render();});
  stops.forEach(([ms])=>q(`[data-seek-ms="${ms}"]`).onclick=()=>clock.seek(ms/windowMs));
  render();
  const unsubscribe=clock.subscribe(draw);
  return {updateLanguage(next){lang=next;render();},destroy(){unsubscribe();clock.destroy();root.remove();}};
}
