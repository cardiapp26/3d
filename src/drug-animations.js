import { AP_DRUGS } from './ap-lab-data.js';
import { drugConduction } from './drug-conduction.js';
import { drugMechanism } from './drug-mechanism.js';
import './drug-animations.css';

const drugs=[
  ['control','İlaçsız','Baseline'],['atropine','Atropin','Atropine'],['adenosine','Adenozin','Adenosine'],
  ['epinephrine','Adrenalin','Epinephrine'],['isoprenaline','İsuprel (izoprenalin)','Isuprel (isoproterenol)'],
  ...AP_DRUGS.filter(d=>d.id!=='adenosine').map(d=>[d.id,d.name.tr,d.name.en])
];
const mechanisms=[
  ['ace','ACE inhibitörü · Öksürük','ACE inhibitor · Cough'],
  ['gtn','Perlinganit','Perlinganit'],
  ['ufh','Standart heparin','Unfractionated heparin'],['lmwh','DMAH','LMWH'],
  ['warfarin','Varfarin','Warfarin'],['dabigatran','Dabigatran','Dabigatran'],
  ['rivaroxaban','Rivaroksaban','Rivaroxaban'],['apixaban','Apiksaban','Apixaban'],
  ['asa','Asetilsalisilik asit','Aspirin'],
  ['clopidogrel','Klopidogrel','Clopidogrel'],['prasugrel','Prasugrel','Prasugrel'],['ticagrelor','Tikagrelor','Ticagrelor'],
  ['tirofiban','Tirofiban','Tirofiban'],['abciximab','Abciximab','Abciximab']
];

export function createDrugAnimations(host,getLang){
  const el=document.createElement('section');
  el.className='drug-movie';
  host.append(el);
  const t=(tr,en)=>getLang()==='en'?en:tr;
  const selected={conduction:'atropine',mechanisms:'ace'};
  let topic,frame,visible=false,last,time=0,draw,treated=true;
  let reversal='';
  let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const get=s=>el.querySelector(s);
  function paint(){
    draw(time/8);
    get('input').value=time;
  }
  function tick(now){
    time=(time+Math.min(80,now-last)/1000)%8;
    last=now;
    paint();
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    if(el.hidden)return;
    get('[data-run]').textContent=playing?t('Duraklat','Pause'):t('Oynat','Play');
    paint();
    last=performance.now();
    if(visible&&playing)frame=requestAnimationFrame(tick);
  }
  function show(id,agent){
    topic=id;
    el.hidden=!Object.hasOwn(selected,id);
    if(el.hidden){sync();return;}
    const ep=id==='conduction',options=ep?drugs:mechanisms;
    if(options.some(([v])=>v===agent)){selected[id]=agent;reversal='';treated=true;time=0;}
    const key=selected[id];
    const antidote={
      warfarin:t('K₁ vitamini','Vitamin K₁'),dabigatran:t('İdarusizumab','Idarucizumab'),
      rivaroxaban:'Andexanet alfa',apixaban:'Andexanet alfa'
    }[key];
    const modes=antidote?[['specific',antidote]]:[];
    if(antidote&&key!=='dabigatran')modes.push(['pcc',t('4 faktörlü PCC','4-factor PCC')]);
    el.innerHTML=`<div class="dm-controls">${options.map(([value,tr,en])=>`<button data-agent="${value}" aria-pressed="${key===value}">${t(tr,en)}</button>`).join('')}</div>
      ${antidote?`<div class="dm-controls"><strong>${t('Etkiyi geri çevir','Reversal')}</strong>
        ${[['',t('İlaç etkisi','Drug effect')],...modes].map(([mode,name])=>`<button data-reversal="${mode}" aria-pressed="${treated&&reversal===mode}">${name}</button>`).join('')}</div>`:''}
      <div class="dm-controls"><button data-run></button><button data-replay>↻ ${t('Başa al','Restart')}</button>
      ${ep?'':`<button data-compare aria-pressed="${!treated}">${treated?t('İlaçsız göster','Show baseline'):reversal?t('Geri çevirmeyi göster','Show reversal'):t('İlacı göster','Show drug')}</button>`}
      <input aria-label="${t('Animasyon zamanı','Animation time')}" type="range" min="0" max="7.999" step=".001"></div>
      <div data-scene></div>`;
    const active = get('[data-agent][aria-pressed=true]');
    if (active) {
      const row = active.parentElement;
      row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    }
    draw=(ep?drugConduction:drugMechanism)(get('[data-scene]'),key,t,treated,treated?reversal:'');
    sync();
  }
  el.onclick=e=>{
    const d=e.target.dataset;
    if(d.agent){history.replaceState(null,'','#/'+topic+'/'+d.agent);selected[topic]=d.agent;reversal='';treated=true;time=playing?0:3.5;show(topic);return;}
    if(d.reversal!=null){reversal=d.reversal;treated=true;time=playing?0:6.6;show(topic);return;}
    if(d.compare!=null){treated=!treated;show(topic);return;}
    if(d.run!=null)playing=!playing;
    if(d.replay!=null){time=0;playing=true;}
    sync();
  };
  el.oninput=e=>{time=+e.target.value;playing=false;sync();};
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(el);
  return {show};
}
