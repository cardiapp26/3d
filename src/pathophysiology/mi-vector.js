import { createCoronaryLesson } from './mi-coronary.js';
import heart from '../assets/pharmacology-heart.webp';
import {axes,cases,offset,beat} from './mi-vector-model.js';
import './mi-vector.css';

const names=[['D1 · Güney Afrika bayrağı','D1 · South African flag'],['İnferior MI','Inferior MI'],['İnferolateral MI','Inferolateral MI'],['Anterior MI','Anterior MI']];
const notes=[
 ['LAD’nin ilk diyagonal dalı (D1) yüksek lateral duvarı besler. I, aVL ve V2’de yükselme ile III’te çökme, 3 × 4 düzende bayrak desenini oluşturur. D1 tıkanmasını düşündürür, tek başına kanıtlamaz.','The first diagonal branch (D1) of the LAD supplies the high lateral wall. Elevation in I, aVL and V2 with depression in III forms the flag in a 3 × 4 layout. It suggests but does not prove D1 occlusion.'],
 ['İnferior duvara yönelen vektör II, III ve aVF’ye yaklaşır. aVL karşıdan bakar. Bu örnekte III’teki yükselme II’den fazladır.','The inferior vector points toward II, III and aVF and away from aVL. Here elevation in III exceeds II.'],
 ['I ve II arasındaki +30° yönünü −aVR gösterir. Bu örnekte inferior ve lateral derivasyonlarda yükselme, aVR’de çökme izlenir.','−aVR looks between I and II at +30°. Here inferior and lateral leads show elevation while aVR shows depression.'],
 ['Ön duvar hasarı göğüs derivasyonlarında, özellikle V2–V4’te belirgindir. Frontal vektör tek başına bu bölgeyi gösteremez.','Anterior injury stands out in precordial leads, particularly V2–V4. The frontal vector alone cannot represent this territory.']
];
const stages=[['Başlangıç','Baseline'],['Hiperakut T','Hyperacute T'],['Akut ST','Acute ST'],['Subakut','Subacute'],['Geç dönem','Late']];
const why=[
 ['İskemi öncesi referans atım. ST bazal çizgide.','Reference beat before ischemia. ST is at baseline.'],
 ['Erken iskemi repolarizasyonu değiştirir. T dalgası geniş tabanlı ve belirgin hale gelebilir.','Early ischemia alters repolarization. T waves may become broad and prominent.'],
 ['İskemik ve sağlam hücrelerin membran potansiyelleri farklılaşır. Hasar akımı, ST’nin bazal çizgiye göre yer değiştirmesine yol açar.','Differences in membrane potential between ischemic and healthy cells produce injury currents, shifting ST relative to baseline.'],
 ['ST gerilerken repolarizasyon değişikliği T’yi ters çevirebilir. Elektriksel katkısını kaybeden dokuda R küçülebilir ve Q belirginleşebilir.','As ST recedes, altered repolarization may invert T. Loss of electrical contribution can reduce R and reveal Q waves.'],
 ['Bu örnekte ST düzelir, Q kalır. Reperfüzyon seyri değiştirebilir. Her enfarktüste Q gelişmez.','Here ST normalizes and Q persists. Reperfusion may alter the course. Q waves do not develop in every infarct.']
];
const leads=['I','aVR','V1','V4','II','aVL','V2','V5','III','aVF','V3','V6'];
function mount({container,lang},c,i){
  const root=document.createElement('section');
  root.className='mi-view';
  container.append(root);
  const t=pair=>pair[lang==='en'?1:0];
  const get=s=>root.querySelector(s);
  let angle=c.angle,stage=2,mirror=c.mirror,frame,then,elapsed=0,visible=false;
  let running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const xy=(a,r)=>[160+r*Math.cos(a*Math.PI/180),160+r*Math.sin(a*Math.PI/180)];
  const strip=(lead,flip)=>renderLead(c,angle,stage,lead,flip);
  function plot(animate=false){
    const prev=animate?[...root.querySelectorAll('.mi-trace')].map(p=>p.getAttribute('d')):[];
    get('.mi-paper').innerHTML=leads.map(l=>strip(l)).join('');
    get('.mi-pair').innerHTML=strip(mirror)+strip(mirror,-1);
    if(prev.length)root.querySelectorAll('.mi-trace').forEach((p,j)=>{
      const morph=document.createElementNS('http://www.w3.org/2000/svg','animate');
      morph.setAttribute('attributeName','d');
      morph.setAttribute('from',prev[j]);
      morph.setAttribute('to',p.getAttribute('d'));
      morph.setAttribute('dur','0.8s');
      p.append(morph);
      morph.beginElement();
    });
    root.dataset.flag=String(i===0&&stage===2&&angle===c.angle);
    root.dataset.occluded=String(stage!==0);
    get('output').textContent=angle+'°';
    get('.mi-arrow').setAttribute('transform',`rotate(${angle} 160 160)`);
    get('.mi-arrow').style.opacity=[0,.55,1,.5,0][stage];
    get('.mi-focus').style.opacity=[0,.45,1,.7,.35][stage];
    get('.mi-reason').textContent=t(why[stage]);
    get('.mi-note').textContent=angle===c.angle?t(['Patofizyoloji · Akut örnek · ','Acute example · '])+t(notes[i]):t(['Serbest açı · Yalnızca ekstremite derivasyonları değişir. Göğüs derivasyonları seçilen olguda sabit kalır.','Free angle · Only limb leads change. Chest leads stay fixed for this case.']);
    root.querySelectorAll('[data-phase]').forEach((b,j)=>b.setAttribute('aria-pressed',j===stage));
    root.querySelectorAll('[data-mirror]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mirror===mirror));
    sweep();
  }
  function sweep(){root.style.setProperty('--sweep',((elapsed%2000)/10)+'px');}
  function tick(now){
    elapsed+=Math.min(100,now-then);then=now;
    if(elapsed>=6000){elapsed=0;stage=(stage+1)%5;plot(true);}
    sweep();frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    get('[data-play]').textContent=running?t(['Duraklat','Pause']):t(['Oynat','Play']);
    then=performance.now();
    if(visible&&running)frame=requestAnimationFrame(tick);
  }
  function render(){
    const [x,y]=c.focus;
    root.innerHTML=`<h3>${t(names[i])}</h3>
      <div class="mi-buttons"><button data-play></button>${stages.map((s,j)=>`<button data-phase="${j}">${t(s)}</button>`).join('')}</div>
      <p class="mi-reason"></p>
      <div class="mi-layout"><div>
      <svg class="mi-wheel" viewBox="0 0 320 320">
        <circle cx="160" cy="160" r="119" fill="none" stroke="#668482"/>
        ${Object.entries(axes).flatMap(([l,a])=>[ [l,a],...(['III','aVL','aVR'].includes(l)?[['−'+l,a+180]]:[]) ]).map(([l,a])=>{
          const [cx,cy]=xy(a,137);
          return `<path d="M160 160L${xy(a,119)}" stroke="#86aaa3" stroke-dasharray="4 3"/><text x="${cx}" y="${cy+5}" fill="${l.startsWith('−')?'#ffd37b':'#efffff'}" text-anchor="middle">${l}</text>`;
        }).join('')}
        <image href="${heart}" x="79" y="59" width="162" height="210"/>
        <ellipse class="mi-focus" cx="${x}" cy="${y}" rx="29" ry="22" fill="#ff573a99" stroke="#ffae85" stroke-dasharray="4 3"/>
        ${i===0?'<path d="M142 137Q192 132 208 192M142 137Q175 155 181 231" stroke="#f5c294" stroke-width="4" fill="none"/><circle class="mi-clot" cx="164" cy="139" r="7" fill="#a22421" stroke="white"/><text x="149" y="127" fill="white" stroke="#123c3b" stroke-width="3" paint-order="stroke">D1</text>':''}
        <g class="mi-arrow"><path d="M160 160H251" stroke="#073431" stroke-width="10"/><path d="M160 160H251" stroke="#76ffdd" stroke-width="6"/><path d="M271 160L248 149V171Z" fill="#76ffdd"/></g>
      </svg>
      <label>${t(['Frontal ST açısı','Frontal ST angle'])} <output></output><input type="range" min="-180" max="180" value="${angle}"></label>
      <button data-reset>${t(['Olguya dön','Restore case'])}</button></div>
      <div><div class="mi-paper"></div><small>25 mm/s · 5 mm/mV · ${t(['ST (mm) · Gri çizgi başlangıç kaydı','ST (mm) · Grey trace shows baseline'])}</small></div></div>
      <p class="mi-note"></p>
      <div class="mi-layout"><div><b>${t(['Karşı yönden bak','Reverse polarity'])}</b>
      <div class="mi-buttons">${['III','aVL','aVR'].map(l=>`<button data-mirror="${l}">−${l}</button>`).join('')}</div>
      ${t(['Tüm kayıt ters çevrilir. ST çökmesi karşı yönden yükselme görünümü verir. Yeni bir elektrot veya bağımsız tanı ölçütü eklenmez.','The entire trace flips. ST depression appears as elevation from the opposite direction. This adds no electrode or independent diagnostic criterion.'])}</div>
      <div class="mi-pair"></div></div>
      <p><small>${t(['Şematik örnekler. Evrelerin süresi ve sırası değişebilir. Canlandırma hızı klinik zamanı göstermez.','Illustrative examples. Stage timing and order vary. Playback does not represent clinical time.'])}</small></p>
      <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA · Cabrera</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12040377/">D1 · South African flag</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10691881/">ACC · ECG</a>`;
    plot();sync();
  }
  root.onclick=e=>{
    const d=e.target.dataset;
    if(d.play!=null){running=!running;sync();return;}
    if(d.phase!=null)stage=+d.phase;
    else if(d.mirror)mirror=d.mirror;
    else if(d.reset!=null){angle=c.angle;stage=2;mirror=c.mirror;get('input').value=angle;}
    else return;
    elapsed=0;running=false;plot();sync();
  };
  root.oninput=e=>{angle=+e.target.value;stage=2;running=false;plot();sync();};
  const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();});
  render();observer.observe(root);
  return {updateLanguage(next){lang=next;render();},destroy(){observer.disconnect();cancelAnimationFrame(frame);root.remove();}};
}
export const miTopics=cases.map((c,i)=>[c.id,...names[i],opts=>mount(opts,c,i)]);

function renderLead(c,angle,stage,lead,flip=1){
    const path=n=>Array.from({length:201},(_,j)=>`${j?'L':'M'}${j} ${(76-50*flip*beat(c,lead,angle,n,j*4)).toFixed(2)}`).join('');
    const st=flip*offset(c,lead,angle)*[0,.22,1,.25,0][stage];
    const color=st>.035?'#b73625':st<-.035?'#1262ab':'#183c39';
    return `<svg viewBox="0 0 200 130" data-ecg="${flip<0?'−':''}${lead}" style="color:${color}">
      <path d="M0 76H200" stroke="#829994" stroke-dasharray="3 3"/>
      <path d="${path(0)}" fill="none" stroke="#96a9ac" stroke-width="1.5"/>
      <path class="mi-trace" d="${path(stage)}" fill="none" stroke="currentColor" stroke-width="2"/>
      <text x="6" y="21" fill="currentColor">${flip<0?'−':''}${lead}</text>
      <text x="195" y="21" text-anchor="end" fill="currentColor">${Math.abs(st)<.01?'0':(st>0?'↑ ':'↓ ')+Math.abs(st*5).toFixed(1)}</text>
      <circle cx="85" cy="${76-50*flip*beat(c,lead,angle,stage,340)}" r="3.5" fill="currentColor"/>
      <path class="mi-cursor" d="M0 0V130" stroke="#008970" opacity=".6"/></svg>`;
  }

miTopics.push(['coronary-map','LAD · RCA · LCx ve EKO','LAD · RCA · LCx and echo',
  opts=>createCoronaryLesson(opts,(c,stage)=>leads.map(l=>renderLead(c,c.angle,stage,l)).join(''))]);

function territoryQuiz({container,lang}){
  const root=document.createElement('section');
  root.className='mi-view';
  container.append(root);
  const t=(tr,en)=>lang==='tr'?tr:en;
  const questions=[
    [cases[3],'Anterior','Anterior','V1–V4',['V1','V2','V3','V4']],
    [cases[1],'İnferior','Inferior','II, III, aVF',['II','III','aVF']],
    [{angle:0,gain:.21,chest:[0,0,0,0,.17,.19]},'Lateral','Lateral','I, aVL, V5–V6',['I','aVL','V5','V6']],
    [{angle:0,gain:0,chest:[-.12,-.24,-.17,-.04,0,0]},'Posterior şüphesi','Possible posterior','V1–V3 ↓ → V7–V9',['V1','V2','V3']],
    [cases[0],'Yüksek lateral · D1','High lateral · D1','I, aVL, V2 ↑ · III ↓',['I','aVL','V2','III']],
    [{angle:65,gain:.25,chest:[0,0,0,0,.18,.21]},'İnferolateral','Inferolateral','II, III, aVF, V5–V6',['II','III','aVF','V5','V6']]
  ];
  let order=[],step=0,answer=null,score=0;
  function restart(){
    order=questions.map((_,j)=>j);
    for(let j=order.length-1;j>0;j--){
      const k=Math.floor(Math.random()*(j+1));
      [order[j],order[k]]=[order[k],order[j]];
    }
    step=score=0;
    answer=null;
  }
  function show(){
    const index=order[step], [c,tr,en,clues,marked]=questions[index];
    const answered=answer!==null;
    root.innerHTML=`<h3>${step+1}/6 · ${t('Hangi bölgeyi düşünürsün?','Which territory fits best?')}</h3>
      <p>${t('Önce ST yükselmesi ve çökmesinin dağılımını karşılaştır.','Compare the distribution of ST elevation and depression.')}</p>
      <div class="mi-paper">${leads.map(l=>renderLead(c,c.angle,2,l)).join('')}</div>
      <small>25 mm/s · 5 mm/mV · ST (mm) · ${t('Gri çizgi başlangıç kaydı','Grey baseline trace')}</small>
      <div class="mi-buttons">${questions.map((q,j)=>`<button data-answer="${j}" aria-pressed="${j===answer}" ${answered?'disabled':''}>${t(q[1],q[2])}</button>`).join('')}</div>
      ${answered?`<div class="mi-reason" role="status"><b>${answer===index?t('Doğru','Correct'):t('Örnekteki yanıt','Example answer')} · ${t(tr,en)}</b><br>${clues} · ${t('Doğru sayısı','Score')} ${score}/${step+1}</div>
      <button data-next>${step===5?t('Yeni tur','Restart'):t('Sonraki kayıt','Next ECG')}</button>`:''}
      <p><small>${t('Sentetik kayıtlar. Gerçek hastada bölgeler örtüşebilir. EKG tek başına sorumlu damarı kesinleştirmez.','Synthetic tracings. Territories can overlap. ECG alone cannot establish the culprit vessel.')}</small></p>
      <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6931954/">ECG · MI</a> · <a href="https://x.com/KagawaECG/status/2127206604944892036">KagawaECG</a>`;
    if(answered)for(const l of marked)root.querySelector(`[data-ecg="${l}"]`).style.backgroundColor='#ffe4bd';
  }
  root.onclick=e=>{
    if(e.target.dataset.answer!=null&&answer===null){
      answer=+e.target.dataset.answer;
      if(answer===order[step])score++;
    }else if(e.target.dataset.next!=null){
      if(++step===questions.length)restart();
      answer=null;
    }else return;
    show();
    root.querySelector('[data-next], [data-answer]:enabled')?.focus({preventScroll:true});
  };
  restart();show();
  return {updateLanguage(next){lang=next;show();},destroy(){root.remove();}};
}
miTopics.push(['quiz','6 EKG · Kendini sına','6 ECGs · Self-test',territoryQuiz]);
