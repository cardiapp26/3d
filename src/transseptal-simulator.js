import {contrastFrame,initialMotion,motionForSite,transseptalFrame,transmitTorque} from './transseptal-motion.js';
import {drawHub} from './transseptal-hub.js';
import {createBeat} from './transseptal-beat.js';
import {createLiveHeart} from './transseptal-live.js';
import {drawFluoro} from './transseptal-fluoro.js';
import {createRaView} from './transseptal-ra.js';
import {RAIL,WIRES,chooseWire,moveSheath,pushWire,wireGate} from './transseptal-wire.js';
import {drawEcgTrace,ecgPhaseAt} from './ecg-trace.js';
import {fromRoot} from './cardia-pages.js';
import './transseptal-simulator.css';

/** Address of the simulator page; the lesson keeps #/mode/transseptal. */
export const SIMULATOR_HASH='#/mode/transseptal?panel=simulator';
const LESSON_HASH='#/mode/transseptal';

const controls={
  push:['pull',-.015], pull:['pull',.015], ccw:['angle',-3], cw:['angle',3]
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function paint(canvas,draw){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  draw(ctx,w,h);
}

function explain(frame,tr){
  if(frame.contrast){
    if(frame.contrast.kind==='la')return tr('Opak sol atriyuma yayılıp siliniyor. Bu görüntü tek başına klinik doğrulama sağlamaz.','Contrast disperses in the LA and washes out. This image alone cannot confirm clinical position.');
    if(frame.contrast.kind==='stain')return tr('Lokal boyanma kalıyor. Sol atriyuma serbest dağılım yok. Bu örnekte uç dokuda.','Staining persists locally without free spread into the LA. In this case the tip is in tissue.');
    return tr('Opak sağ atriyum tarafında septumun şeklini çiziyor. Sol atriyuma geçiş yok.','Contrast outlines the septum on the RA side. No passage into the LA.');
  }
  if(frame.resisted)return tr('Bu örnekte geçiş olmadı. Biriken kuvvet aniden boşalırsa uç karşı duvara sıçrayabilir.','No crossing in this example. Abrupt release of stored force can drive the tip into the opposite wall.');
  if(frame.septum==='fibrotic')return tr('Kalın, skarlı doku bu örnekte az esniyor. Aynı hareketle geçiş gerçekleşmeyebilir.','This thick, scarred septum yields little. The same movement may fail to cross.');
  if(frame.septum==='floppy')return tr('Gevşek septum geniş bir alanda esner. Çadırlaşma arttıkça sol atriyumun karşı duvarına kalan mesafe azalır.','The floppy septum bows over a wide area. Deep tenting narrows the gap to the opposite LA wall.');
  if(frame.crossed&&frame.over>0)return tr('Kılıf ve dilatatör septumu iğnenin üzerinden geçti. Ucu arka duvardan uzak tutun, LSPV yönüne çevirin.','Sheath and dilator followed the needle across. Keep the tip off the posterior wall and turned toward the LSPV.');
  if(frame.crossed&&frame.needleOut)return tr('Kılıf RA tarafında, iğne dışarıda. Septumu geçen tek şey tel.','The sheath is on the RA side and the needle is out. Only the wire crosses the septum.');
  return frame.crossed?tr('Membran geri döndü. Turkuaz uç sol atriyumda. Opak dağılımını iki açıda izleyin.','The membrane recoils. The cyan tip is in the LA. Compare contrast spread in both projections.'):
    tr('Çadırlaşmayı artırın, sonra septum tipini değiştirin. Kesikli çizgi membranın başlangıç konumudur.','Increase tenting, then compare septum types. The dashed line marks the resting membrane.');
}

// What the wire does now, or why it will not move.
function explainWire(frame,note,tr){
  const wire=frame.wire, inch=wire?.inch;
  if(note==='rail')return tr('Geçişi şu an yalnız tel tutuyor. Teli değiştirmeden önce kılıfı yeniden LA’ya ilerletin.','Only the wire holds the crossing. Advance the sheath back into the LA before changing wires.');
  if(note==='access')return tr('İğne dışarıda. Tel septumun ötesinde değilken kılıf çekilirse geçiş kaybolur. Önce teli LA’ya ilerletin.','The needle is out. Pulling the sheath without a wire across loses the crossing. Advance the wire into the LA first.');
  if(!wire)return frame.over>=1?tr('Kılıf LA’da. Destek için 0,032″ J tel veya 0,035″ Amplatz seçin; iğne çıkarılır.','The sheath is in the LA. Choose the 0.032″ J wire or 0.035″ Amplatz for support; the needle comes out.'):
    tr('Tel seçip ilerletin. 0,014″ floppy iğnenin içinden geçer, 0,032″ ve 0,035″ için iğne çıkarılır.','Choose a wire and advance it. The 0.014″ floppy runs inside the needle; 0.032″ and 0.035″ need the needle out.');
  switch(wire.place){
    case 'needle':return tr(`${inch} tel BRK iğnesinin içinden geçmez. Önce kılıfı LA’ya ilerletin, sonra iğne çıkarılır.`,`The ${inch} wire does not fit through the BRK needle. Advance the sheath into the LA first, then the needle comes out.`);
    case 'septum':return tr('Tel ucu septuma dayandı, ilerlemiyor. İğne LA’ya geçmeden 0,014″ tel serbest kaymaz.','The wire tip meets the septum and does not advance. The 0.014″ wire slides freely only once the needle is in the LA.');
    case 'svc':return tr(`${inch} tel SVC’de. Kılıf ve dilatatör bu telin üzerinden SVC’ye taşınır.`,`The ${inch} wire is in the SVC. The sheath and dilator follow it there.`);
    case 'ra':return tr('Tel RA tarafında, yukarı SVC’ye kayıyor. Septumu geçmedi.','The wire stays on the RA side and runs up toward the SVC. It has not crossed.');
    case 'la':return tr('Tel LA içinde. LAO’da izleyin: LSPV’ye giren tel kalp gölgesinin dışına çıkar, LAA’daki tel gölgenin içinde kalır.','The wire is in the LA. Watch LAO: a wire in the LSPV leaves the heart shadow, one in the LAA stays within it.');
    case 'laa':return tr('Tel öne, LAA’ya yöneldi. LAA duvarı incedir: geri çekin, kılıfı saat yönünde arkaya çevirip LSPV’yi hedefleyin.','The wire turned anterior into the LAA. Its wall is thin: pull back, turn the sheath clockwise (posterior) and aim for the LSPV.');
    case 'lspv':
      if(wire.stiff)return frame.over<1?tr('Kılıf geri çekildi, geçişi Amplatz tutuyor. Yeni kılıf bu ray üzerinden ilerler.','The sheath is back and the Amplatz holds the crossing. A new sheath follows this rail.'):
        tr('Amplatz LSPV’de. Sert gövde kılıfı düzleştirir ve destek verir; yumuşak uç vende kalmalı.','Amplatz in the LSPV. The stiff body straightens and supports the sheath; keep the soft tip in the vein.');
      return wire.thick?tr('J uç LSPV’de, kalp gölgesinin dışında. Kılıf bu telin üzerinden ilerletilir veya değiştirilir.','The J tip is in the LSPV, beyond the heart shadow. The sheath is advanced or exchanged over it.'):
        tr('Floppy uç LSPV’de, kalp gölgesinin dışında: LA’da olduğunuzu destekler. Kılıf bu rayla daha güvenli ilerler.','Floppy tip in the LSPV, beyond the heart shadow: this supports an LA position and gives the sheath a rail.');
    default:return tr('Teli ilerletin.','Advance the wire.');
  }
}

// Local section normal to the fossa. The LA wall is illustrative, not a measurement.
function drawSection(frame,q){
  const {tent,spread,thickness,contact,inside,extension,crossed}=frame;
  const x=76+tent*420;
  const membrane=q('[data-membrane]');
  const points=[];
  for(let y=0;y<=74;y+=2){
    const d=(y-37)/36;
    points.push((76+tent*420*Math.exp(-d*d/spread)).toFixed(1)+','+y);
  }
  membrane.setAttribute('d','M'+points.join(' L'));
  membrane.setAttribute('stroke-width',thickness*420);
  membrane.setAttribute('stroke',frame.septum==='fibrotic'?'#ffdcbb':'#f59882');
  const face=x-thickness*210;
  const {over,wire}=frame;
  const end=face+over*(68+thickness*210);
  const tip=over?Math.max(end-6,x+extension*420*(1-over)):(crossed?x:face)+extension*420;
  q('[data-sleeve]').setAttribute('d','M0 37 H'+end);
  q('[data-metal]').setAttribute('d','M24 37 H'+tip);
  q('[data-point]').setAttribute('cx',tip);
  q('[data-point]').setAttribute('fill',crossed?'#79f5ff':'#ffdb75');
  const shown=contact&&inside;
  q('[data-sleeve]').setAttribute('visibility',shown?'visible':'hidden');
  for(const el of ['[data-metal]','[data-point]'])q(el).setAttribute('visibility',shown&&!frame.needleOut?'visible':'hidden');
  const path=q('[data-guidewire]');
  path.setAttribute('visibility',shown&&wire?.push?'visible':'hidden');
  if(!shown||!wire?.push)return;
  const from=frame.needleOut?end:Math.max(tip,end);
  const up=wire.place!=='laa';
  path.setAttribute('d',crossed?`M${from} 37 C${from+18} 37 ${up?172:176} ${up?30:44} ${up?190:192} ${up?-6:80}`:`M${from} 37 C${from+2} 24 ${from-14} 20 ${from-15} -6`);
  path.setAttribute('stroke',wire.color);
  path.setAttribute('stroke-width',wire.stiff?3.4:wire.thick?2.6:1.5);
  path.setAttribute('stroke-dasharray',`${wire.push} 2`);
}

const ICONS={
  zoom:'<svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>'
};

export function createTransseptalSimulator({getHeart,getLang,syncCatheterUI}){
  const launchers=document.querySelectorAll('.ts-open');
  const viewport=document.querySelector('#viewport');
  // A page of its own in the site shell: header, module menu and page list stay in view.
  const page=document.createElement('section');
  page.id='ts-simulator';
  page.hidden=true;
  page.setAttribute('aria-labelledby','ts-sim-title');
  document.querySelector('.workspace').before(page);
  const home=document.createComment('3D viewport');
  const fresh=()=>({...initialMotion,septum:'normal',tenting:0,distal:150,model:'BRK-1',bend:0,shadow:.8,overlay:true,cs:true,pigtail:true});
  const state=fresh();
  const beat=createBeat(getHeart);
  let anatomy,ra,live,frame,animation=0,start=0,elapsed=0,lang;
  let moving=0,last=0,held=null;
  let active=false,running=false,dirty=false,drawn=-2,note=null,before=null,unsubscribe=null;
  const trail=[];
  let bolus=0,injectedAt=0;
  const tr=(a,b)=>lang==='tr'?a:b;
  const q=s=>page.querySelector(s);
  const all=s=>page.querySelectorAll(s);
  const format=value=>Math.round(value*100)+'%';
  const observer=new ResizeObserver(()=>{if(running)redraw();});
  function build(){
    const titles=tr(['Femoral giriş · BRK','Sağ oblik · RAO 30°','Sol oblik · LAO 30°','Sağ atriyum · Fossa ovalis'],
      ['Femoral access · BRK','Right oblique · RAO 30°','Left oblique · LAO 30°','Right atrium · Fossa ovalis']);
    const names=tr(['SVC','Sağ atriyum','Fossa','Çadırlaşma','Geçiş','Kılıf LA’da'],['SVC','Right atrium','Fossa','Tenting','Crossing','Sheath in LA']);
    const scenarios=tr(['Normal','Gevşek (floppy)','Kalın-fibrotik'],['Normal','Floppy','Thick / fibrotic']);
    const ranges=[
      ['bend',tr('Uç kıvrımı Δ','Curve offset'),-15,15],
      ['angle',tr('BRK dönüşü','BRK rotation'),90,210],
      ['pull',tr('Kılıfı geri çek','Sheath pullback'),0,100],
      ['advance',tr('İğneyi ilerlet','Needle advance'),0,100]
    ];
    const actions=tr(['İt','Çek','↶ Tork','Tork ↷'],['Push','Pull','↶ Torque','Torque ↷']);
    const wires=[['',tr('Telsiz','No wire')],['floppy',tr('0,014″ Floppy','0.014″ Floppy')],['j032',tr('0,032″ J uç','0.032″ J tip')],['amplatz',tr('0,035″ Amplatz','0.035″ Amplatz')]];
    const zoom=i=>`<button type="button" class="ts-zoom" data-zoom="${i}" aria-pressed="false" aria-label="${tr('Görüntüyü büyüt','Enlarge view')}" title="${tr('Görüntüyü büyüt','Enlarge view')}">${ICONS.zoom}</button>`;
    page.innerHTML=`
      <div class="ts-top">
        <a class="ts-back" href="${LESSON_HASH}" data-close>← ${tr('3D derse dön','Back to 3D lesson')}</a>
        <div class="ts-heading"><nav aria-label="${tr('Konum','Breadcrumb')}"><a href="${fromRoot('./angio/')}">${tr('Anjiyografi','Angiography')}</a> / <a href="${LESSON_HASH}">${tr('Transseptal geçiş','Transseptal access')}</a></nav>
          <h2 id="ts-sim-title">${tr('Transseptal simülatör','Transseptal simulator')}</h2></div>
        <div class="ts-cases" role="group" aria-label="Septum">Septum
          ${['normal','floppy','fibrotic'].map((key,i)=>`<button data-septum="${key}">${scenarios[i]}</button>`).join('')}
        </div>
        <button data-play></button><button data-reset>${tr('Sıfırla','Reset')}</button></div>
      <div class="ts-response">
        <svg viewBox="0 0 218 74" role="img" aria-label="${tr('Septum kesiti','Septal section')}">
          <path d="M201 0 Q189 37 201 74 H218 V0Z" fill="#a75359" stroke="#ffa78e" stroke-width="2"/>
          <path d="M76 0 V74" stroke="#b3cbd2" stroke-dasharray="3 3"/>
          <path data-membrane fill="none" stroke="#ef997f"/>
          <path data-sleeve stroke="#69aadb" stroke-width="9"/>
          <path data-metal stroke="#fff" stroke-width="3"/>
          <circle data-point cy="37" r="3.5" fill="#ffdb75"/>
          <path data-guidewire fill="none" pathLength="1" visibility="hidden"/>
          <g fill="#c1dade" font-size="13" font-weight="700"><text x="10" y="18">RA</text><text x="169" y="18">LA</text></g>
        </svg>
        <p data-response></p>
        <label>${tr('Kılıfla çadırlaşma','Sheath tenting')} <output data-value="tenting"></output>
          <input aria-label="${tr('Kılıfla çadırlaşma','Sheath tenting')}" type="range" min="0" max="100" step="1" data-knob="tenting">
        </label>
        <button data-dye>${tr('İğneden opak ver','Inject contrast')}</button>
        <div class="ts-wire">
          <div class="ts-wires" role="group" aria-label="${tr('Kılavuz tel','Guidewire')}"><span>${tr('Kılavuz tel','Guidewire')}</span>
            ${wires.map(([id,label])=>`<button type="button" data-wire="${id}"${id?` style="--wire:${WIRES[id].color}"`:''}>${label}</button>`).join('')}</div>
          <label>${tr('Teli ilerlet','Advance wire')} <output data-value="push"></output>
            <input aria-label="${tr('Teli ilerlet','Advance wire')}" type="range" min="0" max="100" step="1" data-knob="push"></label>
          <div class="ts-targets" role="group" aria-label="${tr('Telin yönü','Wire direction')}">
            <button type="button" data-target="lspv">${tr('Arka · LSPV','Posterior · LSPV')}</button><button type="button" data-target="laa">${tr('Ön · LAA','Anterior · LAA')}</button></div>
          <label>${tr('Kılıfı LA’ya ilerlet','Sheath into LA')} <output data-value="over"></output>
            <input aria-label="${tr('Kılıfı LA’ya ilerlet','Sheath into LA')}" type="range" min="0" max="100" step="1" data-knob="over"></label>
          <p data-wire-note role="status"></p>
        </div>
      </div>
      <div class="ts-layout">
        <div class="ts-monitors">
          <figure class="ts-heart" data-figure="heart"><figcaption><span><b>♥</b>${tr('Atan kalp','Beating heart')}</span>
              <span class="ts-scope" role="group" aria-label="${tr('Kalp kesiti','Heart section')}"><button type="button" data-scope="atria">${tr('Atriyumlar','Atria')}</button><button type="button" data-scope="whole">${tr('Tüm kalp','Whole heart')}</button>
              <button type="button" data-septum-view title="${tr('Septuma dön','Back to the septum')}" aria-label="${tr('Septuma dön','Back to the septum')}">↺</button></span>${zoom('heart')}</figcaption>
            <div class="ts-heart-slot"></div>
            <div class="ts-beat">
              <button type="button" data-beat></button>
              <label>${tr('Hız','Rate')} <output data-rate-value></output><input type="range" min="40" max="150" step="1" data-rate aria-label="${tr('Kalp hızı','Heart rate')}"></label>
              <canvas data-ecg role="img" aria-label="${tr('Şematik DII, sürükleyerek fazı seçin','Schematic lead II, drag to pick the phase')}"></canvas>
              <span data-interval></span>
            </div></figure>
          ${titles.map((title,i)=>`<figure data-figure="${i}"><figcaption><span><b>0${i+1}</b>${title}</span>${zoom(i)}</figcaption>
          <canvas data-view="${i}" aria-label="${title}"></canvas></figure>`).join('')}</div>
        <section class="ts-console">
          <div class="ts-readout"><strong data-status role="status"></strong> <span data-position></span></div>
          <div class="ts-phases">${names.map((name,i)=>`<button data-phase="${i}">${name}</button>`).join('')}</div>
          <div class="ts-models"><button data-model="BRK-1">BRK-1</button><button data-model="BRK-2">BRK-2</button></div>
          <div class="ts-actions">${Object.keys(controls).map((key,i)=>`<button data-motion="${key}">${actions[i]}</button>`).join('')}</div>
          ${ranges.map(([key,label,min,max])=>`<label>${label}<output data-value="${key}"></output>
            <input aria-label="${label}" type="range" min="${min}" max="${max}" step="1" data-knob="${key}"></label>`).join('')}
          <p data-hint></p>
          <fieldset><legend>${tr('Skopi katmanları','Fluoroscopy layers')}</legend>
            ${[['cs',tr('CS · Dekapolar','CS · Decapolar')],['pigtail',tr('NCC · Pigtail','NCC · Pigtail')],['overlay',tr('Fossa sınırı · Eğitim','Fossa outline · Teaching')]].map(([key,label])=>`<label><input type="checkbox" data-layer-key="${key}">${label}</label>`).join('')}
            <label class="ts-contrast">${tr('Kalp silüeti','Heart shadow')}<output data-opacity></output>
              <input type="range" min="0" max="100" step="5" data-shadow aria-label="${tr('Kalp silüeti','Heart shadow')}">
            </label>
          </fieldset>
          <p>${tr('Sarı halka ve iz iğne ucunu, kesikli çizgi fossa sınırını gösterir. Δ seçilen modelin başlangıç kıvrımına göre farktır.','Gold ring and trail mark the tip. Dashed outline marks the fossa. Δ is relative to the selected model’s starting curve.')}</p>
        </section>
      </div>
      <div class="ts-foot">${tr('Eğitim modeli · Açılar ve hareketler örnektir. Skopi görüntüleri sentetiktir. Klinik doğrulama sağlamaz.','Teaching model · Illustrative angles and motion. Synthetic fluoroscopy cannot confirm clinical position.')}
        <a href="https://academic.oup.com/europace/article/28/5/euag021/8697897" target="_blank" rel="noopener">EHRA 2026</a>
        <a href="https://www.heartrhythmjournal.com/article/S1547-5271%2824%2900261-3/fulltext" target="_blank" rel="noopener">EHRA/HRS 2024</a>
        <a href="https://www.mdpi.com/2227-9059/14/9/1952" target="_blank" rel="noopener">${tr('Opak dağılımı','Contrast')}</a>
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9724844/" target="_blank" rel="noopener">${tr('Zor septum','Difficult septum')}</a>
        <a href="https://assets.radcliffecardiology.com/s3fs-public/article-pdf/2023-08/AER_Santangeli_WEB.pdf#page=2" target="_blank" rel="noopener">${tr('BRK kıvrımları','BRK profiles')}</a>
        <a href="https://www.hmpgloballearningnetwork.com/site/jic/articles/guidewire-technique-transseptal-puncture" target="_blank" rel="noopener">${tr('İğne içinden 0,014″ tel','0.014″ wire through the needle')}</a>
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10692349/" target="_blank" rel="noopener">${tr('Destek teli','Support wire')}</a></div>`;
    setReady(false);
    q('.ts-heart-slot').append(viewport);
    q('[data-reset]').onclick=()=>{manual();Object.assign(state,{bend:0,wire:null,wireTo:'lspv'});setPhase(2);};
    for(const b of all('[data-wire]'))b.onclick=()=>{manual();apply(chooseWire(state,frame,b.dataset.wire));};
    for(const b of all('[data-target]'))b.onclick=()=>{
      manual();
      // Redirecting means pulling the wire back into the LA first.
      state.wireTo=b.dataset.target;
      state.push=Math.min(state.push,RAIL);
      render();
    };
    for(const b of all('[data-scope]'))b.onclick=()=>{live.setScope(b.dataset.scope);render();};
    q('[data-septum-view]').onclick=()=>live.frameSeptum(viewport.clientWidth/viewport.clientHeight);
    for(const b of all('[data-zoom]'))b.onclick=()=>{
      const box=q('.ts-monitors'),on=box.dataset.zoomed!==b.dataset.zoom;
      if(on)box.dataset.zoomed=b.dataset.zoom;else delete box.dataset.zoomed;
      for(const f of all('[data-figure]'))f.classList.toggle('is-zoomed',on&&f.dataset.figure===b.dataset.zoom);
      for(const z of all('[data-zoom]'))z.setAttribute('aria-pressed',String(on&&z===b));
    };
    q('[data-beat]').onclick=()=>{
      const heart=getHeart();
      heart.setBeating(!heart.getCycleState().playing);
    };
    q('[data-rate]').oninput=e=>getHeart().setBpm(Number(e.target.value));
    const ecg=q('[data-ecg]');
    let resume=null;
    const seek=e=>getHeart().seekCycle(ecgPhaseAt(ecg,e.clientX,getHeart().getCycleState().bpm));
    ecg.onpointerdown=e=>{
      const heart=getHeart();
      resume=heart.getCycleState().playing;
      heart.setBeating(false);
      ecg.setPointerCapture(e.pointerId);
      seek(e);
    };
    ecg.onpointermove=e=>{if(resume!==null)seek(e);};
    ecg.onpointerup=ecg.onpointercancel=()=>{if(resume)getHeart().setBeating(true);resume=null;};
    q('[data-play]').onclick=toggle;
    for(const b of all('[data-septum]'))b.onclick=()=>{
      manual();
      state.septum=b.dataset.septum;
      trail.length=0;
      render();
    };
    q('[data-dye]').onclick=()=>{
      stop();
      held=null;
      cancelAnimationFrame(bolus);
      injectedAt=performance.now();
      bolus=requestAnimationFrame(showBolus);
      render();
    };
    for(const b of all('[data-phase]'))b.onclick=()=>{manual();setPhase(+b.dataset.phase);};
    for(const b of all('[data-model]'))b.onclick=()=>{
      manual();
      state.model=b.dataset.model;
      render();
    };
    for(const b of all('[data-motion]')){
      const action=b.dataset.motion;
      b.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||b.disabled)return;
        manual();
        b.setPointerCapture(e.pointerId);
        held=action;
        nudge(action,1);
        animateMotion();
      };
      b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{
        if(held===action)held=null;
      };
      b.onclick=e=>{
        if(e.detail===0){manual();nudge(action,1);animateMotion();}
      };
    }
    for(const input of all('[data-knob]'))input.oninput=()=>{
      manual();
      const key=input.dataset.knob;
      const value=Number(input.value)/(key==='angle'||key==='bend'?1:100);
      if(key==='over')apply(moveSheath(state,frame,value));
      else if(key==='push')apply(pushWire(state,frame,value));
      else{state[key]=value;animateMotion();}
    };
    q('[data-shadow]').oninput=e=>{state.shadow=Number(e.target.value)/100;render();};
    for(const input of all('[data-layer-key]'))input.onchange=()=>{
      const key=input.dataset.layerKey;
      state[key]=input.checked;
      if(key!=='overlay'){
        getHeart().setCatheterVisible(key,state[key]);
        syncCatheterUI();
      }
      render();
    };
    const canvases=[0,1,2,3].map(i=>q(`[data-view="${i}"]`));
    for(const canvas of canvases)observer.observe(canvas);
    for(const index of [0,3]){
      const canvas=canvases[index];
      let shaft;
      const move=e=>{
        if(!canvas.hasPointerCapture(e.pointerId)||fixed())return;
        const box=canvas.getBoundingClientRect();
        const x=e.clientX-box.left,y=e.clientY-box.top;
        if(index===3){
          const hit=ra.pointAt(x/box.width,y/box.height,frame);
          if(!hit)return;
          const motion=motionForSite(hit,state);
          state.distal=state.angle=clamp(motion.angle,90,210);
          state.pull=clamp(motion.pull,.61,1);
        }else if(shaft){
          state.pull=clamp(shaft.pull-(e.clientX-shaft.x)/shaft.scale/110,0,1);
        }else{
          const cx=box.width/2-118*Math.min(box.width/472,box.height/236);
          const angle=(Math.atan2(x-cx,box.height/2-y)*180/Math.PI+360)%360;
          state.angle=clamp(Math.round(angle),90,210);
        }
        animateMotion();
      };
      canvas.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||fixed())return;
        shaft=null;
        if(index===0){
          const box=canvas.getBoundingClientRect();
          const scale=Math.min(box.width/472,box.height/236);
          const x=(e.clientX-box.left-box.width/2)/scale;
          const y=(e.clientY-box.top-box.height/2)/scale;
          if(x>=0&&x<218&&Math.abs(y-12)<40)shaft={pull:state.pull,x:e.clientX,scale};
          else if(Math.hypot(x+118,y)>110||y<0)return;
        }
        manual();
        canvas.setPointerCapture(e.pointerId);
        move(e);
      };
      canvas.onpointermove=move;
    }
  }
  // Once anything has passed or tented the septum the shaft is no longer repositioned.
  const fixed=()=>state.advance>0||state.tenting>0||state.over>0;
  function apply({refused=null,...changes}){
    note=refused;
    Object.assign(state,changes);
    render();
  }
  function setPhase(index){
    const thick=Boolean(WIRES[state.wire]?.thick);
    if(index===5){
      if(frame.crossed)Object.assign(state,moveSheath(state,frame,1));
      render();
      return;
    }
    Object.assign(state,{over:0,push:0,needleOut:thick});
    if(index<3){
      trail.length=0;
      const center=motionForSite({anterior:0,superior:0},state);
      Object.assign(state,center,{tenting:0,distal:center.angle,pull:[0,.44,center.pull][index]});
    }else if(frame.contact&&frame.inside&&state.distal===state.angle){
      // Needle steps need the needle back in the dilator.
      if(thick)Object.assign(state,{wire:null,needleOut:false});
      if(index===3){
        state.tenting=.9;
        state.advance=0;
      }else state.advance=.98;
    }
    render();
  }
  function nudge(action,factor){
    const [key,step]=controls[action];
    state[key]=key==='pull'?clamp(state.pull+step*factor,0,1):clamp(state.angle+step*factor,90,210);
  }
  function animateMotion(){
    if(!moving&&(held||state.distal!==state.angle)){
      last=performance.now();
      moving=requestAnimationFrame(updateMotion);
    }
    render();
  }
  function updateMotion(now){
    moving=0;
    const dt=clamp(now-last,0,250);
    if(held)nudge(held,dt/65);
    state.distal=transmitTorque(state.distal,state.angle,dt);
    animateMotion();
  }
  function render(){
    frame=transseptalFrame(anatomy,state);
    const {angle,distal,pull,advance,crossed,contact,inside}=frame;
    if(!trail.length||trail.at(-1).distanceTo(frame.tip)>.001){
      trail.push(frame.tip);
      if(trail.length>20)trail.shift();
    }
    frame.contrast=bolus?contrastFrame(frame,performance.now()-injectedAt):null;
    frame.trail=[...trail];
    frame.shadow=state.shadow;
    const {over,needleOut,wire}=frame;
    if(wire)wire.inch=tr(wire.size.replace('.',','),wire.size)+'″';
    const blocked=!contact||!inside||distal!==angle;
    const phase=!contact?(pull<.26?0:1):!inside?-1:over>0?6:crossed?4:frame.resisted?5:frame.tent>0?3:2;
    const rail=crossed&&needleOut&&over<.3;
    const status=rail?tr('Septumu yalnız tel geçiyor','Only the wire is across'):tr(['Üst ana toplardamar','Sağ atriyum','Fossa ile temas','Septumda çadırlaşma','İğne ucu sol atriyumda','Direnç · geçiş yok','Kılıf sol atriyumda'],
      ['Superior vena cava','Right atrium','Fossa contact','Septal tenting','Needle tip in left atrium','Resistance · no crossing','Sheath in left atrium'])[phase]??tr('Fossa dışında','Outside the fossa');
    const locked=fixed();
    const wired=Boolean(wire?.push);
    const text=(selector,value)=>{const el=q(selector);if(el.textContent!==value)el.textContent=value;};
    const location=[];
    if(Math.abs(frame.lateral)>.18)location.push(frame.lateral>0?tr('Ön','Anterior'):tr('Arka','Posterior'));
    if(Math.abs(frame.height)>.18)location.push(frame.height>0?tr('Üst','Superior'):tr('Alt','Inferior'));
    text('[data-position]',contact?(location.join(' · ')||tr('Merkez','Central')):'');
    text('[data-status]',status);
    for(const b of all('[data-septum]'))b.setAttribute('aria-pressed',String(b.dataset.septum===frame.septum));
    text('[data-phase="4"]',frame.septum==='fibrotic'?tr('Geçiş denemesi','Attempt crossing'):tr('Geçiş','Crossing'));
    q('[data-dye]').disabled=blocked||!!held||rail;
    text('[data-dye]',bolus?tr('Tekrar opak ver','Repeat contrast'):needleOut?tr('Kılıftan opak ver','Inject via sheath'):tr('İğneden opak ver','Inject contrast'));
    const gate=wireGate(frame,state.wire);
    for(const b of all('[data-wire]'))b.setAttribute('aria-pressed',String((b.dataset.wire||null)===state.wire));
    for(const b of all('[data-target]')){
      b.disabled=!crossed||!state.wire;
      b.setAttribute('aria-pressed',String(b.dataset.target===state.wireTo));
    }
    text('[data-wire-note]',explainWire(frame,note,tr));
    page.dataset.wire=state.wire??'';
    page.dataset.wirePlace=wire?.place??'';
    page.dataset.wireAlert=String(Boolean(note||wire?.place==='laa'||gate.reason));
    for(const b of all('[data-scope]'))b.setAttribute('aria-pressed',String(b.dataset.scope===live.getScope()));
    text('[data-response]',blocked?tr('Çadırlaşma ve opak için simülasyonda fossa teması gerekir.','Tenting and contrast require stable fossa contact in this simulation.'):explain(frame,tr));
    drawSection(frame,q);
    page.dataset.contrast=frame.contrast?.kind??'';
    page.dataset.septum=frame.septum;
    page.dataset.stage=String(phase);
    text('[data-play]',animation?tr('Duraklat','Pause'):elapsed?tr('Sürdür','Resume'):tr('Senaryoyu oynat','Play scenario'));
    text('[data-hint]',locked?tr('Yeniden konumlandırmak için tel, kılıf, iğne ve çadırlaşmayı geri alın veya Fossa adımına basın.','To reposition, take back wire, sheath, needle and tenting, or press Fossa.'):
      distal!==angle?tr('Tork iletiliyor. Turkuaz nokta ucun dönüşünü gösterir.','Torque transmitting. The teal dot tracks tip rotation.'):
      phase===-1?tr('Fossa dışında geçiş kilitli. Dördüncü görüntüde membrana dokunun.','Crossing locked outside the fossa. Tap the membrane in view 4.'):
      tr('Hareket için basılı tutun. 1. görüntüde kadranı veya kılıfı, 4. görüntüde ucu sürükleyin.','Hold to move. Drag the dial or shaft in view 1, or the tip in view 4.'));
    for(const b of all('[data-phase]')){
      const index=+b.dataset.phase;
      b.setAttribute('aria-pressed',String(index===(phase===5?4:phase===6?5:phase)));
      b.disabled=index>=3&&blocked||index===5&&!crossed;
    }
    for(const b of all('[data-model]'))b.setAttribute('aria-pressed',String(b.dataset.model===state.model));
    for(const b of all('[data-motion],[data-model]'))b.disabled=locked;
    for(const input of all('[data-knob]')){
      const key=input.dataset.knob;
      const value=key==='push'?wire?.push??0:frame[key];
      const degrees=key==='angle'||key==='bend';
      input.disabled=key==='advance'?blocked||needleOut||over>0||wired:key==='tenting'?blocked||advance>0||wired:
        key==='over'?!crossed:key==='push'?!gate.max:locked;
      input.value=degrees?Math.round(value):Math.round(value*100);
      const prefix=key==='bend'&&value>0?'+':'';
      text(`[data-value="${key}"]`,degrees?prefix+Math.round(value)+'°':format(value));
    }
    text('[data-opacity]',format(state.shadow));
    q('[data-shadow]').value=Math.round(state.shadow*100);
    for(const input of all('[data-layer-key]'))input.checked=state[input.dataset.layerKey];
    paint(q('[data-view="0"]'),(ctx,w,h)=>drawHub(ctx,w,h,frame,lang));
    redraw();
  }
  // All views are drawn by the 3D heart's frame loop, after the heart has taken
  // its pose: operator changes ask for a frame, the beat brings its own.
  function redraw(){dirty=true;getHeart().requestRender();}
  function present(){
    const stamp=beat.stamp();
    if(!running||!frame||!dirty&&stamp===drawn)return;
    dirty=false;
    drawn=stamp;
    const now=beat.move(frame);
    for(const [index,view] of [[1,'RAO'],[2,'LAO']]){
      now.shadows={[view]:beat.shadow(view)};
      paint(q(`[data-view="${index}"]`),(ctx,w,h)=>drawFluoro(ctx,w,h,now,view));
    }
    ra.draw(now,lang);
    live.draw(now);
  }
  function showCycle(cycle){
    if(!running)return;
    const button=q('[data-beat]');
    const label=cycle.playing?tr('❚❚ Durdur','❚❚ Pause'):tr('♥ Kalbi çalıştır','♥ Start beat');
    if(button.textContent!==label)button.textContent=label;
    button.disabled=cycle.reducedMotion;
    button.title=cycle.reducedMotion?tr('Sisteminizde hareket azaltma açık','Reduced motion is on in your system'):'';
    q('[data-rate-value]').textContent=cycle.bpm;
    const rate=q('[data-rate]');
    if(document.activeElement!==rate)rate.value=cycle.bpm;
    q('[data-interval]').textContent=tr(cycle.interval?.nameTr,cycle.interval?.name)??'';
    page.dataset.beating=String(cycle.playing);
    drawEcgTrace(q('[data-ecg]'),cycle);
  }
  function stop(){cancelAnimationFrame(animation);animation=0;}
  function showBolus(now){
    frame.contrast=contrastFrame(frame,Math.max(0,now-injectedAt));
    if(frame.contrast){
      redraw();
      bolus=requestAnimationFrame(showBolus);
    }else{
      bolus=0;
      render();
    }
  }
  function clearBolus(){cancelAnimationFrame(bolus);bolus=0;}
  function manual(){stop();clearBolus();elapsed=0;held=null;note=null;}
  function cancelMotion(){
    held=null;
    cancelAnimationFrame(moving);
    moving=0;
    state.distal=state.angle;
  }
  window.addEventListener('blur',()=>{held=null;});
  function toggle(){
    if(animation){stop();render();return;}
    cancelMotion();clearBolus();
    if(!elapsed){
      trail.length=0;
      Object.assign(state,{wire:null,push:0,over:0,needleOut:false,wireTo:'lspv'});
    }
    start=performance.now()-elapsed;
    animation=requestAnimationFrame(tick);
  }
  function tick(now){
    elapsed=now-start;
    const ramp=(a,b)=>{const t=clamp((elapsed-a)/(b-a),0,1);return t*t*(3-2*t);};
    const center=motionForSite({anterior:0,superior:0},state).pull;
    const rotation=delay=>120+42*ramp(300+delay,2400+delay)-30*ramp(3300+delay,4900+delay)+18*ramp(5200+delay,6600+delay);
    state.angle=rotation(0);
    state.distal=rotation(180);
    state.pull=center*ramp(300,3800)-.075*ramp(4000,5100)+.075*ramp(5400,6700);
    state.tenting=.9*ramp(7100,8900);
    state.advance=.98*ramp(9250,11000);
    // Wire part: the floppy confirms through the needle, the sheath follows, the Amplatz takes over.
    const crossed=elapsed>11200&&frame.crossed;
    if(crossed){
      const exchanged=elapsed>17600;
      state.wire=exchanged?'amplatz':'floppy';
      state.needleOut=exchanged;
      state.push=exchanged?ramp(17800,20600):ramp(11400,13600)*(1-ramp(16400,17500));
      state.over=ramp(14000,16000);
    }
    if(elapsed>=(crossed?20800:11200)&&(crossed||!frame.crossed)){elapsed=0;animation=0;}
    else animation=requestAnimationFrame(tick);
    render();
  }
  function enter(){
    if(active)return;
    active=true;
    lang=getLang()==='tr'?'tr':'en';
    before={title:document.title,scroll:window.scrollY};
    document.title=tr('Transseptal simülatör • Cardia','Transseptal simulator • Cardia');
    document.documentElement.dataset.tsSimulator='open';
    viewport.before(home);
    page.hidden=false;
    build();
    window.scrollTo(0,0);
    getHeart()?.ready.then(begin).catch(()=>{});
  }
  // The atlas is loaded: measure it, take over the 3D view and start the beat.
  function begin(){
    if(!active||running)return;
    const heart=getHeart();
    anatomy=heart.getTransseptalAnatomy();
    if(!anatomy)return;
    Object.assign(state,fresh());
    const {cs,pigtail}=heart.getCatheterVisibility();
    Object.assign(state,{cs,pigtail});
    before.playing=heart.getCycleState().playing;
    live=createLiveHeart(heart,anatomy);
    running=true;
    attach();
    beat.prepare(redraw);
    heart.setFrameListener(present);
    unsubscribe=heart.subscribeCycle(showCycle);
    heart.setBeating(true);
  }
  // Before the atlas is ready only the way back works.
  function setReady(on){
    if(on)page.dataset.ready='';else delete page.dataset.ready;
    for(const el of all('.ts-response,.ts-layout,.ts-cases,[data-play],[data-reset]'))el.inert=!on;
  }
  // Views bound to the current markup; also after a language switch.
  function attach(){
    ra=createRaView(q('[data-view="3"]'));
    live.frameSeptum(viewport.clientWidth/Math.max(1,viewport.clientHeight));
    setReady(true);
    render();
    showCycle(getHeart().getCycleState());
  }
  function detach(){
    observer.disconnect();
    ra?.destroy();
    ra=null;
    home.after(viewport);
  }
  function leave(){
    if(!active)return;
    active=false;
    const heart=getHeart();
    manual();cancelMotion();beat.stop();
    unsubscribe?.();
    unsubscribe=null;
    detach();
    home.remove();
    if(running){
      running=false;
      heart.setFrameListener(null);
      live.destroy();
      live=null;
      heart.setBeating(before.playing);
      syncCatheterUI();
    }
    frame=null;
    page.replaceChildren();
    page.hidden=true;
    delete document.documentElement.dataset.tsSimulator;
    document.title=before.title;
    window.scrollTo(0,before.scroll);
  }
  function setLanguage(){
    const next=getLang()==='tr'?'tr':'en';
    const changed=next!==lang;
    lang=next;
    for(const b of launchers)b.textContent=tr('Simülatör sayfasını aç','Open simulator page');
    if(!active||!changed)return;
    detach();
    build();
    if(running)attach();
  }
  setLanguage();
  for(const b of launchers)b.onclick=()=>{location.hash=SIMULATOR_HASH;};
  return {setLanguage,isOpen:()=>active,
    /** Follow the address: the simulator page is open or not. */
    setOpen(on){if(on)enter();else leave();},
    setActive(on){
      for(const b of launchers)b.hidden=!on;
      if(!on)leave();
    }};
}
