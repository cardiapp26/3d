import {mountShockHeart} from './shock-heart.js';
import {createCycleClock,createMotionBar} from './cycle-clock.js';
import {duration,shockTimeline} from './defibrillation-model.js';
import {afFrame,cardioversionFrame,peaks,rPeak,tPeak} from './cardioversion-model.js';
import {traces,traceY} from './rhythm-strip.js';
import './torsades.css';

const x=ms=>46+520*ms/duration;
const zoom=ms=>42+(ms-rPeak+130)*1.05;
const labels={
  af:['Atriyal fibrilasyon','Atrial fibrillation','Atriyumlarda düzensiz uyarılar var. AV düğümden geçen uyarılar ventriküllerde ayrı QRS kompleksleri oluşturur. R–R aralıkları değişkendir.','Atrial activity is disorganized. Impulses conducted through the AV node produce distinct QRS complexes at irregular intervals.'],
  wait:['R’yi bekle','Await R','SYNC modunda cihaz QRS komplekslerini işaretler. Şok komutu iki atım arasına gelirse cihaz bir sonraki R dalgasını bekler.','In SYNC mode the device marks detected QRS complexes. If a shock is requested between beats, it waits for the next R wave.'],
  missed:['R dalgası geçti','R wave passed','Bu örnekte şok R dalgasına senkronize edilmedi. Ventriküller repolarizasyona ilerliyor.','In this example the shock was not synchronized to R. The ventricles are approaching repolarization.'],
  vulnerable:['T dalgası','T wave','Mavi cephe ventriküllerin toparlanmasını gösterir. Bazı bölgeler yeniden uyarılabilirken diğerleri hâlâ refrakterdir.','Blue marks ventricular recovery. Some regions are excitable again while others remain refractory.'],
  shock:['R’ye senkron şok','R-synchronized shock','R dalgası ventrikül depolarizasyonunu işaretler. Uyarılan kas refrakter döneme girer. Şokun QRS ile eşleştirilmesi, T dalgasının duyarlı dönemine denk gelme riskini azaltır.','The R wave marks ventricular depolarization. Activated muscle becomes refractory. Timing the shock to the QRS reduces the risk of hitting the vulnerable part of the T wave.'],
  mistimed:['T’de şok','Shock on T','Şok, toparlanan bölgede yeni bir uyarı başlatabilir. Komşu refrakter doku iletimi bir yönde engelleyebilir.','The shock can excite recovered tissue. Adjacent refractory tissue can block propagation in one direction.'],
  pause:['Şok sonrası','After shock','Bu örnekte şok atriyal fibrilasyonu sonlandırdı. Kısa bir aradan sonra sinüs düğümü ritmi devralıyor.','Here the shock terminated atrial fibrillation. After a brief pause the sinus node takes over.'],
  sinus:['Sinüs ritmi','Sinus rhythm','Atriyumlar birlikte uyarılır (P). Düzenli QRS ve T dalgaları geri döner.','Coordinated atrial activation produces P waves. Regular QRS complexes and T waves return.'],
  reentry:['Yeniden giriş','Reentry','Uyarı mor renkteki geçici blok bölgesinin çevresinden dolaşır. Doku toparlanınca uyarı geri dönebilir ve yeni dalgalara ayrılabilir.','The front curls around a transient block in purple. As tissue recovers, activation can return and break into new wavefronts.'],
  vf:['VF','VF','Çok sayıda dalga aynı anda yayılıyor. Ayrı QRS kompleksleri kayboldu. T dalgasına denk gelen her şok VF oluşturmaz.','Multiple wavefronts propagate together. Distinct QRS complexes disappear. A shock on T does not always cause VF.']
};

// Unshocked reference beat keeps the underlying R and T visible through the artifact.
function reference(){
  let d='';
  for(let ms=rPeak-130;ms<=rPeak+370;ms++){
    d+=(d?'L':'M')+zoom(ms).toFixed(1)+' '+(traceY(1,afFrame(ms))-77).toFixed(1);
  }
  return `<svg class="tdp-strip" viewBox="0 0 580 112" aria-hidden="true">
    <rect x="${zoom(tPeak)-43}" width="86" height="112" fill="#9c4c54" opacity=".43"/>
    <text x="9" y="77" fill="white">II</text>
    <path d="${d}" stroke="#8bead0" stroke-width="2.4" fill="none"/>
    <text x="${zoom(rPeak)-20}" y="25" fill="#9ef9dc">R</text>
    <text x="${zoom(tPeak)-20}" y="43" fill="#ffccbc">T</text>
    <path data-target d="M0 5V105M-6 5H6L0 13Z" stroke="#ffda78" fill="#ffda78" stroke-width="2"/>
    <path data-zoom-cursor d="M0 16V105" stroke="white" stroke-dasharray="4 3"/>
  </svg>`;
}

export function createCardioversion({container,lang}){
  let onT=false,shock=rPeak,timeline=shockTimeline(shock),heart,rows,previous;
  const tr=(a,b)=>lang==='tr'?a:b;
  const frameAt=ms=>cardioversionFrame(ms,onT);
  const root=document.createElement('section');
  root.className='tdp-lab';
  root.innerHTML=`<h3 id="sync-title"></h3>
    <div class="tdp-controls"><button data-case></button><button data-case></button><button data-replay></button></div>
    <div class="tdp-grid">
      <div><svg viewBox="0 0 520 400" data-heart aria-labelledby="sync-title"></svg><p data-key></p></div>
      <div>
        <div class="tdp-controls" data-stops></div>
        <svg class="tdp-strip" aria-hidden="true" viewBox="0 0 580 300">
          <defs><pattern id="sync-grid" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M13 0H0V13" fill="none" stroke="#345253"/></pattern></defs>
          <rect width="580" height="300" fill="url(#sync-grid)"/>
          <g data-marks fill="#81efd0">${peaks.map(p=>`<path d="M${x(p)} 14l-5 -9h10Z"/>`).join('')}</g>
          <rect data-shock width="6" height="276" fill="#ffce72" opacity=".4"/>
          <text data-label y="18" fill="#ffdc86"></text>
          <g data-traces color="#81efd0"></g>
          <path data-cursor d="M0 0V276" stroke="#ffdc86"/>
          ${Array.from({length:9},(_,i)=>`<text x="${x(i*1000)}" y="294" text-anchor="middle" fill="#c8ded8">${i} s</text>`).join('')}
        </svg>
        <p data-caption></p>${reference()}
      </div>
    </div>
    <div class="tdp-info"><div><strong data-title></strong><p data-why></p></div></div>
    <p data-note></p>`;
  container.append(root);
  const q=s=>root.querySelector(s);
  const atlas=mountShockHeart(q('[data-heart]'),frameAt,id=>tr(...labels[id]),true);
  const clock=createCycleClock({bpm:60000/timeline.playDuration,speed:.5,loop:false});
  const bar=createMotionBar(clock,{getLang:()=>lang,label:{tr:'Şok zamanlaması',en:'Shock timing'}});
  q('h3').after(bar.element);
  const cases=root.querySelectorAll('[data-case]');
  function render(){
    previous=null;
    shock=onT?tPeak:rPeak;
    timeline=shockTimeline(shock);
    heart=atlas.select('sync',{},lang,false);
    q('h3').textContent=tr('Senkronize kardiyoversiyon · Neden R dalgası?','Synchronized cardioversion · Why the R wave?');
    cases[0].textContent=tr('SYNC · R’ye şok','SYNC · Shock on R');
    cases[1].textContent=tr('Hatalı zamanlama · T’ye şok','Mistimed shock on T');
    cases.forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===onT)));
    q('[data-replay]').textContent=tr('Geçişi oynat','Replay transition');
    q('[data-key]').textContent=tr('Sarı uyarı cephesini, kırmızı yeni uyarılan kası, mavi repolarizasyonu gösterir. Şok sırasında turuncu ve mavi bölgeler zıt kutuplaşmayı gösterir.','Yellow marks activation fronts, red newly activated muscle and blue repolarization. During the shock, orange and blue show opposite polarizations.');
    q('[data-caption]').textContent=tr('Şoksuz referans atım · Sarı çizgi şok anı, pembe bant duyarlı dönem','Unshocked reference beat · Gold marks shock timing, pink the vulnerable period');
    q('[data-note]').innerHTML=tr('Şok 100 kat yavaşlatılır. EKG ölçeği sabittir. Zamanlar ve sonuçlar örnektir.','The shock is slowed 100-fold. ECG time scale stays fixed. Timing and outcomes are illustrative.')+
      ' <a href="https://www.ahajournals.org/doi/full/10.1161/CIR.0000000000001193" target="_blank" rel="noopener">ACC/AHA 2023</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/11201498/" target="_blank" rel="noopener">'+tr('Duyarlı dönem','Vulnerable window')+'</a>';
    q('[data-target]').setAttribute('transform',`translate(${zoom(shock)} 0)`);
    q('[data-shock]').setAttribute('x',x(shock)-3);
    q('[data-label]').setAttribute('x',x(shock)+8);
    q('[data-label]').textContent=tr('Şok','Shock')+(onT?' · T':' · R');
    q('[data-marks]').style.display=onT?'none':'';
    const stops=onT?{af:900,vulnerable:tPeak-20,mistimed:shock+3,reentry:shock+160,vf:shock+860}:
      {af:900,wait:rPeak-140,shock:shock+3,pause:shock+120,sinus:shock+1016};
    q('[data-stops]').innerHTML=Object.keys(stops).map(id=>`<button data-stop="${id}">${id==='af'?'AF':tr(...labels[id])}</button>`).join('');
    for(const b of root.querySelectorAll('[data-stop]'))b.onclick=()=>clock.seek(timeline.phaseAt(stops[b.dataset.stop]));
    q('[data-traces]').innerHTML=traces(duration,x,frameAt,1);
    rows=root.querySelectorAll('[data-traces] circle');
    bar.setLanguage();
  }
  function draw(state){
    const ms=timeline.timeAt(state.phase),f=frameAt(ms);
    bar.render(state);
    heart(ms);
    q('[data-cursor]').setAttribute('transform',`translate(${x(ms)} 0)`);
    q('[data-zoom-cursor]').setAttribute('transform',ms>=rPeak-130&&ms<=shock?`translate(${zoom(ms)} 0)`:'scale(0)');
    rows.forEach((node,i)=>node.setAttribute('transform',`translate(${x(ms)} ${traceY(i,f)})`));
    q('[data-cycle-phase]').textContent=f.field?(ms-shock).toFixed(1)+' ms · ÷100':(ms/1000).toFixed(2)+' s';
    const id=f.stage==='shock'&&onT?'mistimed':f.stage;
    if(previous===id)return;
    previous=id;
    const [a,b,c,d]=labels[id];
    q('[data-title]').textContent=tr(a,b);
    q('[data-why]').textContent=tr(c,d);
    for(const button of root.querySelectorAll('[data-stop]'))button.setAttribute('aria-pressed',String(button.dataset.stop===id));
  }
  function replay(){
    clock.seek(timeline.phaseAt(rPeak-700));
    clock.setPlaying(true);
  }
  q('[data-replay]').onclick=replay;
  cases.forEach((b,i)=>b.onclick=()=>{onT=Boolean(i);render();replay();});
  render();
  const unsubscribe=clock.subscribe(draw);
  return {updateLanguage(next){lang=next;render();draw(clock.getState());},destroy(){unsubscribe();clock.destroy();atlas.destroy();root.remove();}};
}
