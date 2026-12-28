import { pulse } from './pressure-model.js';

// Six beats per breath. Compare the same cardiac phase at either respiratory extreme.
export function mountParadox(root,t) {
  const el=document.createElement('section');
  el.className='bp-wide bp-paradox';
  const inhale=t('İnspiryum','Inspiration'), exhale=t('Ekspiryum','Expiration');
  const y=p=>252-(p-50)*2.4;
  el.innerHTML=`<h3>${t('Pulsus paradoksus · Nefes alırken sistolik basınç neden düşer?','Pulsus paradoxus · Why does systolic pressure fall during inspiration?')}</h3>
    <div class="bp-actions">
      <button data-mode-pp="normal">${t('Normal solunum','Normal breathing')}</button>
      <button data-mode-pp="tamponade">${t('Kalp tamponadı','Cardiac tamponade')}</button>
    </div>
    <div class="bp-read"><span>${t('Sistolik basınç · Ekspiryum − inspiryum','Systolic pressure · Expiration − inspiration')}</span><b class="bp-number" data-drop></b></div>
    <div class="pp-stage">
      <svg viewBox="0 0 320 300" aria-hidden="true">
        <defs>
          <radialGradient id="px-muscle"><stop stop-color="#792d41"/><stop offset=".82" stop-color="#be5654"/><stop offset="1" stop-color="#ffac83"/></radialGradient>
          <radialGradient id="px-right"><stop stop-color="#2879a6"/><stop offset="1" stop-color="#103751"/></radialGradient>
          <radialGradient id="px-left"><stop stop-color="#be3848"/><stop offset="1" stop-color="#681833"/></radialGradient>
        </defs>
        <text x="160" y="23" text-anchor="middle" data-phase-pp/>
        <ellipse cx="160" cy="146" rx="149" ry="111" stroke="#caecf1" stroke-width="2" fill="#408aab" data-sac-pp/>
        <ellipse cx="160" cy="146" rx="131" ry="89" fill="url(#px-muscle)" data-heart-pp/>
        <path data-rv fill="url(#px-right)"/><path data-lv fill="url(#px-left)"/>
        <path data-ref fill="none" stroke="#ffeabc" stroke-width="2" stroke-dasharray="4 4"/>
        <path data-septum fill="none" stroke="#ffb481" stroke-width="12" stroke-linecap="round"/>
        <text x="87" y="150" text-anchor="middle">${t('Sağ','RV')}</text>
        <text x="225" y="150" text-anchor="middle">${t('Sol','LV')}</text>
        <path data-shift stroke="#ffea8f" stroke-width="3" fill="none"/>
        <text x="160" y="278" text-anchor="middle" data-caption/>
      </svg>
      <svg viewBox="0 0 410 300" aria-hidden="true">
        <text x="5" y="22">mmHg</text>
        <text x="92" y="22">${inhale}</text><text x="268" y="22">${exhale}</text>
        <rect data-band x="44" y="34" width="174" height="222" fill="#80f2e214"/>
        ${[50,70,90,110,130].map(p=>`<text x="6" y="${y(p)+5}">${p}</text><path d="M44 ${y(p)}H392" stroke="#436669"/>`).join('')}
        <path d="M218 34V256" stroke="#8aaead" stroke-dasharray="4 4"/>
        <path data-limits stroke="#ffda84" stroke-dasharray="5 5"/>
        <path data-trace fill="none" stroke="#82f3d7" stroke-width="3"/>
        <path data-cursor stroke="white" opacity=".65"/><circle data-marker fill="white" r="4"/>
        <circle data-peak fill="none" stroke="#ffda84" stroke-width="3" r="7"/>
        <text x="218" y="281" text-anchor="middle" style="fill:#ffda84" data-current/>
      </svg>
    </div>
    <div class="bp-actions"><button data-run></button>
      <button data-position="0">${t('Ekspiryum sonu','End expiration')}</button>
      <button data-position="3">${t('İnspiryum sonu','End inspiration')}</button>
    </div>
    <label>${t('Solunum döngüsünü incele','Scrub the respiratory cycle')}<input type="range" min="0" max="6" step=".01" data-breath></label>
    <small>${t('Kısa eksen kesiti · Kesikli çizgi aynı kalp fazında ekspiryum sonundaki septumu gösterir.','Short-axis view · Dashes show the end-expiratory septum at the same cardiac phase.')}</small>
    <div class="bp-columns"><div><b>${inhale}</b><p data-in></p></div><div><b>${exhale}</b><p data-out></p></div></div>
    <p>${t('Sakin, spontan solunumda sistolik basıncın inspiryumda 10 mmHg’den fazla düşmesine pulsus paradoksus denir. İki farklı atımın sistolik tepesini karşılaştırın. Değerler ve hareketler temsilidir.','Pulsus paradoxus is a fall in systolic pressure of more than 10 mmHg during quiet spontaneous inspiration. Compare the systolic peaks of two different beats. Values and motion are illustrative.')}</p>
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7539677/">ESC · ${t('Perikard hastalıkları kılavuzu','Pericardial disease guidelines')}</a>`;
  root.append(el);
  const get=k=>el.querySelector('[data-'+k+']');
  let tamponade=true, time=3, running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible=false,frame,last;
  const inspiration=u=>(1-Math.cos(Math.PI*u/3))/2;
  const systolic=u=>(tamponade?102:120)-(tamponade?18:5)*inspiration(u);
  function pressure(u){
    const diastolic=(tamponade?68:80)-inspiration(u)*(tamponade?5:2);
    return diastolic+(systolic(Math.floor(u))-diastolic)*pulse(u%1);
  }
  function scenario(){
    el.querySelectorAll('[data-mode-pp]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.modePp==='tamponade')===tamponade)));
    const high=systolic(0),low=systolic(3);
    get('drop').textContent=high+' − '+low+' = '+(high-low)+' mmHg';
    get('limits').setAttribute('d',`M44 ${y(high)}H392M44 ${y(low)}H392`);
    get('trace').setAttribute('d',Array.from({length:601},(_,i)=>(i?'L':'M')+(44+i*.58)+' '+y(pressure(i/100))).join(''));
    get('sac-pp').style.opacity=tamponade?1:0;
    get('caption').textContent=tamponade?t('Mavi halka · Perikard sıvısı','Blue rim · Pericardial fluid'):t('Normal perikard','Normal pericardium');
    get('in').textContent=t('Göğüs içi basınç düşer, sağ kalbe venöz dönüş artar. ','Intrathoracic pressure falls and venous return to the right heart rises. ')+(tamponade?
      t('Basınçlı perikard sıvısı kalbin dışa genişlemesini sınırlar. Sağ ventrikül dolarken septum sol ventriküle doğru kayar. Sol ventrikülün doluşu ve atım hacmi azalır, sistolik basınç düşer.','Pressurized pericardial fluid limits outward expansion. As the RV fills, the septum shifts toward the LV. LV filling, stroke volume and systolic pressure fall.'):
      t('Sağ ventrikül dışa doğru da genişleyebilir. Septum az yer değiştirir ve sistolik basınç hafif düşer.','The RV can also expand outward. Septal shift and the fall in systolic pressure are small.'));
    get('out').textContent=t('Sağ kalbe venöz dönüş inspiryuma göre azalır. Septum geri döner. Sol ventrikül daha iyi dolar, atım hacmi ve sistolik basınç yeniden artar.','Right heart venous return decreases relative to inspiration. The septum returns, LV filling improves, and stroke volume and systolic pressure rise again.');
  }
  function draw(){
    const beat=time%1;
    const breath=inspiration(time);
    const contraction=beat<.36?Math.sin(Math.PI*beat/.72)**2:Math.cos(Math.PI*(beat-.36)/1.28)**2;
    const k=tamponade?1:0;
    const top=75+15*contraction, bottom=292-top;
    const base=100+18*contraction, bend=base+breath*(tamponade?94:14);
    const septum=x=>`M165 ${top}C${x} ${top+12} ${x} ${bottom-12} 165 ${bottom}`;
    const right=8+22*contraction-(1-k)*breath*16;
    const left=316-22*contraction;
    get('heart-pp').setAttribute('rx',131+(1-k)*breath*7-4*contraction);
    get('rv').setAttribute('d',septum(bend)+`C${right} ${bottom} ${right} ${top} 165 ${top}Z`);
    get('lv').setAttribute('d',septum(bend)+`C${left} ${bottom+10} ${left} ${top-10} 165 ${top}Z`);
    get('septum').setAttribute('d',septum(bend));
    get('ref').setAttribute('d',septum(base));
    const mid=41.25+.75*bend;
    get('shift').setAttribute('d',mid>149 && tamponade?`M132 146H${mid-9}l-6 -5m6 5l-6 5`:'');
    get('phase-pp').textContent=time===0||time===6?t('Ekspiryum sonu','End expiration'):time===3?t('İnspiryum sonu','End inspiration'):time<3?inhale:exhale;
    get('band').setAttribute('x',time<=3?44:218);
    const x=44+58*time;
    get('cursor').setAttribute('d',`M${x} 34V256`);
    get('marker').setAttribute('cx',x);
    get('marker').setAttribute('cy',y(pressure(time)));
    const cycle=Math.floor(time)%6;
    get('peak').setAttribute('cx',44+58*(cycle+.2));
    get('peak').setAttribute('cy',y(systolic(cycle)));
    get('current').textContent=t('Atımın sistolik tepesi','Beat systolic peak')+' · '+Math.round(systolic(cycle))+' mmHg';
    get('breath').value=time;
  }
  function tick(now){
    time=(time+Math.min(80,now-last)/1500)%6;
    last=now;
    draw();
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    get('run').textContent=running?t('Duraklat','Pause'):t('Oynat','Play');
    draw();
    last=performance.now();
    if(visible && running)frame=requestAnimationFrame(tick);
  }
  function seek(value){time=Number(value);running=false;sync();}
  get('breath').oninput=e=>seek(e.target.value);
  el.onclick=e=>{
    const d=e.target.dataset;
    if(d.position!=null)return seek(d.position);
    if(d.modePp){tamponade=d.modePp==='tamponade';scenario();}
    else if(d.run!=null)running=!running;
    else return;
    sync();
  };
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  scenario();
  sync();
  observer.observe(el);
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
}
