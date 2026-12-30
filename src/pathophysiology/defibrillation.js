import {Vector3} from 'three';
import {mountHeartStage} from './heart-stage.js';
import {buildSinusHeart} from './sinus-heart.js';
import {addFibrillation} from './fibrillation-heart.js';
import {createCycleClock,createMotionBar} from './cycle-clock.js';
import {defibFrame,duration,shock,reverse,end,restart,playDuration,timeAt,phaseAt} from './defibrillation-model.js';
import {traces,traceY} from './rhythm-strip.js';
import './torsades.css';

const x=ms=>46+520*ms/duration;
const stages={
  vf:['VF','VF','Sarı dalga cepheleri aynı anda farklı yönlere ilerler. Ventriküller eş güdümlü uyarılamaz.','Yellow fronts travel in different directions. Ventricular activation is uncoordinated.'],
  first:['Şok · Faz 1','Shock · Phase 1','Elektrik alanı zar potansiyelini bölgesel olarak değiştirir. Turuncu depolarizasyonu, mavi hiperpolarizasyonu gösterir. EKG’deki sivri sapma şok artefaktıdır.','The field changes membrane voltage unevenly. Orange shows depolarization and blue hyperpolarization. The sharp ECG deflection is shock artifact.'],
  second:['Şok · Faz 2','Shock · Phase 2','Akım yön değiştirir. İkinci faz, ilk fazın oluşturduğu kutuplaşma farklarını azaltabilir. Yeterli miktarda doku geçici olarak uyarılamaz hale gelince VF dalgaları ilerleyemez.','Current reverses. The second phase can reduce polarization differences left by the first. When enough tissue becomes refractory, VF wavefronts cannot propagate.'],
  pause:['Şok sonrası','After shock','Mor renk dokunun uyarılabilirliğinin geçici olarak azalmasını simgeler. EKG kısa süre sessiz görünür. VF’nin sonlanması için yeni bir dalganın yeniden giriş başlatmaması gerekir.','Purple indicates transiently reduced excitability. The ECG briefly appears quiet. For VF to terminate, new fronts must not reinitiate reentry.'],
  organised:['Organize ritim','Organized rhythm','Bu örnekte sinüs uyarısı atriyumlara (P), ardından ventriküllere (QRS) yayılır. Mavi cephe ventrikül repolarizasyonunu (T) gösterir.','In this example sinus activation spreads across the atria (P), then the ventricles (QRS). Blue marks ventricular repolarization (T).'],
  recur:['VF yeniden başladı','VF resumes','Yeni dalgalar toparlanma süreleri farklı bölgelerde yeniden giriş oluşturabilir. Düzenli QRS kompleksleri görülmez.','New waves can reinitiate reentry in regions with different recovery times. There are no regular QRS complexes.']
};

function mount(svg,frameAt,tr){
  return mountHeartStage(svg,{
    focus:new Vector3(),radius:6.6,view:()=>[-12,8],
    clear:wall=>wall==='none'?[]:['lv','rv','la','ra'],
    build(gltf,world){
      const model=buildSinusHeart(gltf,world,false);
      return {...model,field:addFibrillation(model.ventricles.tissue,true)};
    },
    overlay:()=>'',
    select(id,{field,atria,ventricles}){
      return ms=>{
        const f=frameAt(ms),u=f.local;
        field(f);
        atria.set([u>=20 && u<180?u-20:undefined]);
        ventricles.wave.set([u>=180 && u<350?u-180:undefined,u>=350 && u<590?u-350:undefined]);
        return true;
      };
    },
    flat:{
      art:()=>'<text x="260" y="200" font-size="24" text-anchor="middle" fill="#154537"/>',
      animator:layer=>ms=>{layer.firstChild.textContent=tr(...stages[frameAt(ms).stage]);}
    }
  });
}

export function createDefibrillation({container,lang}){
  let recurs=false,heart,rows,previous;
  const tr=(a,b)=>lang==='tr'?a:b;
  const frameAt=ms=>defibFrame(ms,recurs);
  const root=document.createElement('section');
  root.className='tdp-lab';
  root.innerHTML=`<h3 id="defib-title"></h3>
    <div class="tdp-controls"><button data-outcome></button><button data-outcome></button><button data-play-shock></button></div>
    <div class="tdp-grid">
      <div><svg viewBox="0 0 520 400" data-heart aria-labelledby="defib-title"></svg><p data-legend></p></div>
      <div>
        <div class="tdp-controls" data-stops></div>
        <svg class="tdp-strip" aria-hidden="true" viewBox="0 0 580 300">
          <defs><pattern id="defib-grid" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M13 0H0V13" fill="none" stroke="#345253"/></pattern></defs>
          <rect width="580" height="300" fill="url(#defib-grid)"/>
          <rect x="${x(shock)-4}" width="8" height="276" fill="#ffbf69" opacity=".28"/>
          <text data-shock-label x="${x(shock)+9}" y="19" fill="#ffdc86"></text>
          <g data-traces color="#81efd0"></g>
          <path data-cursor d="M0 0V276" stroke="#ffdc86"/>
          ${Array.from({length:9},(_,i)=>`<text x="${x(i*1000)}" y="294" text-anchor="middle" fill="#c8ded8">${i} s</text>`).join('')}
        </svg>
        <div class="tdp-info">
          <svg aria-hidden="true" viewBox="0 0 120 98">
            <path d="M3 46H117" stroke="#8da69d"/>
            <path d="M3 46H16V10L66 24V76L104 65V46H117" fill="none" stroke="#126555" stroke-width="3"/>
            <text x="27" y="39">1</text><text x="79" y="61">2</text>
            <text x="60" y="94" text-anchor="middle" font-size="12">12 ms</text>
            <path data-pulse d="M0 3V80" stroke="#be4c25" stroke-width="3"/>
          </svg>
          <div><strong data-title></strong><p data-why></p></div>
        </div>
      </div>
    </div>
    <p data-note></p>`;
  container.append(root);
  const q=s=>root.querySelector(s);
  const atlas=mount(q('[data-heart]'),frameAt,tr);
  const clock=createCycleClock({bpm:60000/playDuration,speed:.5,loop:false});
  const bar=createMotionBar(clock,{getLang:()=>lang,label:{tr:'VF → Bifazik şok',en:'VF → Biphasic shock'}});
  q('h3').after(bar.element);
  const outcomes=root.querySelectorAll('[data-outcome]');
  function render(){
    previous=null;
    heart=atlas.select('defib',{},lang,false);
    q('h3').textContent=tr('Defibrilasyon VF’yi nasıl sonlandırır?','How does defibrillation terminate VF?');
    q('[data-shock-label]').textContent=tr('Şok','Shock');
    q('[data-play-shock]').textContent=tr('Şoku yeniden oynat','Replay shock');
    q('[data-legend]').textContent=tr('Bifazik akımın iki fazını küçük grafikte izleyin. Şok anı 100 kat yavaşlatılır. EKG’nin zaman ölçeği sabittir.','Follow both phases of the biphasic current in the inset. The shock is slowed 100-fold. The ECG time scale stays fixed.');
    q('[data-note]').innerHTML=tr('Şokun amacı VF’yi sonlandırmaktır. Organize elektriksel ritim tek başına nabzın veya dolaşımın geri döndüğünü kanıtlamaz. Renkler, süreler ve EKG eğitim amaçlıdır.','The shock aims to terminate VF. Organized electrical activity alone does not establish a pulse or return of circulation. Colors, timings and ECG are illustrative.')+
      ' <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3984906/" target="_blank" rel="noopener">'+tr('Mekanizma','Mechanism')+'</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/10488935/" target="_blank" rel="noopener">'+tr('Şok sonrası ritimler','Postshock rhythms')+'</a>';
    outcomes.forEach((b,i)=>{
      b.textContent=i?tr('VF tekrarı','VF recurrence'):tr('VF sonlanır','VF terminates');
      b.setAttribute('aria-pressed',String(Boolean(i)===recurs));
    });
    const stops={vf:1200,first:shock+3,second:reverse+2,pause:end+130,[recurs?'recur':'organised']:restart+216};
    q('[data-stops]').innerHTML=Object.keys(stops).map(id=>`<button data-stop="${id}">${tr(...stages[id])}</button>`).join('');
    for(const b of root.querySelectorAll('[data-stop]'))b.onclick=()=>clock.seek(phaseAt(stops[b.dataset.stop]));
    q('[data-traces]').innerHTML=traces(duration,x,frameAt,1);
    rows=root.querySelectorAll('[data-traces] circle');
    bar.setLanguage();
  }
  function draw(state){
    const ms=timeAt(state.phase),f=frameAt(ms);
    bar.render(state);
    heart(ms);
    q('[data-cursor]').setAttribute('transform',`translate(${x(ms)} 0)`);
    rows.forEach((node,i)=>node.setAttribute('transform',`translate(${x(ms)} ${traceY(i,f)})`));
    q('[data-pulse]').setAttribute('transform',f.field?`translate(${ms<reverse?16+(ms-shock)*50/7:66+(ms-reverse)*38/5} 0)`:'scale(0)');
    q('[data-cycle-phase]').textContent=f.field?(ms-shock).toFixed(1)+' ms · ÷100':(ms/1000).toFixed(2)+' s';
    if(previous===f.stage)return;
    previous=f.stage;
    const [a,b,c,d]=stages[f.stage];
    q('[data-title]').textContent=tr(a,b);
    q('[data-why]').textContent=tr(c,d);
    for(const button of root.querySelectorAll('[data-stop]'))button.setAttribute('aria-pressed',String(button.dataset.stop===f.stage));
  }
  function replay(){
    clock.seek(phaseAt(shock-500));
    clock.setPlaying(true);
  }
  q('[data-play-shock]').onclick=replay;
  outcomes.forEach((b,i)=>b.onclick=()=>{recurs=Boolean(i);render();replay();});
  render();
  const unsubscribe=clock.subscribe(draw);
  return {updateLanguage(next){lang=next;render();draw(clock.getState());},destroy(){unsubscribe();clock.destroy();atlas.destroy();root.remove();}};
}
