import {contrastFrame,initialMotion,motionForSite,transseptalFrame,transmitTorque} from './transseptal-motion.js';
import {drawHub} from './transseptal-hub.js';
import {cardiacShadow} from './transseptal-shadow.js';
import {drawFluoro} from './transseptal-fluoro.js';
import {createRaView} from './transseptal-ra.js';
import './transseptal-simulator.css';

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
  return frame.crossed?tr('Membran geri döndü. Turkuaz uç sol atriyumda. Opak dağılımını iki açıda izleyin.','The membrane recoils. The cyan tip is in the LA. Compare contrast spread in both projections.'):
    tr('Çadırlaşmayı artırın, sonra septum tipini değiştirin. Kesikli çizgi membranın başlangıç konumudur.','Increase tenting, then compare septum types. The dashed line marks the resting membrane.');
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
  const end=x-thickness*210;
  const tip=(crossed?x:end)+extension*420;
  q('[data-sleeve]').setAttribute('d','M0 37 H'+end);
  q('[data-metal]').setAttribute('d','M24 37 H'+tip);
  q('[data-point]').setAttribute('cx',tip);
  q('[data-point]').setAttribute('fill',crossed?'#79f5ff':'#ffdb75');
  for(const el of ['[data-sleeve]','[data-metal]','[data-point]']){
    q(el).setAttribute('visibility',contact&&inside?'visible':'hidden');
  }
}

export function createTransseptalSimulator({getHeart,getLang,syncCatheterUI}){
  const launchers=document.querySelectorAll('.ts-open');
  const dialog=document.createElement('dialog');
  dialog.id='ts-simulator';
  dialog.setAttribute('aria-labelledby','ts-sim-title');
  document.body.append(dialog);
  const state={...initialMotion,septum:'normal',tenting:0,distal:150,model:'BRK-1',bend:0,shadow:.8,overlay:true,cs:true,pigtail:true};
  let anatomy,ra,frame,animation=0,start=0,elapsed=0,lang;
  let moving=0,last=0,held=null;
  const trail=[];
  let shadows,bolus=0,injectedAt=0;
  const tr=(a,b)=>lang==='tr'?a:b;
  const q=s=>dialog.querySelector(s);
  const all=s=>dialog.querySelectorAll(s);
  const format=value=>Math.round(value*100)+'%';
  const observer=new ResizeObserver(()=>{if(dialog.open&&ra)render();});
  function build(){
    const titles=tr(['Femoral giriş · BRK','Sağ oblik · RAO 30°','Sol oblik · LAO 30°','Sağ atriyum · Fossa ovalis'],
      ['Femoral access · BRK','Right oblique · RAO 30°','Left oblique · LAO 30°','Right atrium · Fossa ovalis']);
    const names=tr(['SVC','Sağ atriyum','Fossa','Çadırlaşma','Geçiş'],['SVC','Right atrium','Fossa','Tenting','Crossing']);
    const scenarios=tr(['Normal','Gevşek (floppy)','Kalın-fibrotik'],['Normal','Floppy','Thick / fibrotic']);
    const ranges=[
      ['bend',tr('Uç kıvrımı Δ','Curve offset'),-15,15],
      ['angle',tr('BRK dönüşü','BRK rotation'),90,210],
      ['pull',tr('Kılıfı geri çek','Sheath pullback'),0,100],
      ['advance',tr('İğneyi ilerlet','Needle advance'),0,100]
    ];
    const actions=tr(['İt','Çek','↶ Tork','Tork ↷'],['Push','Pull','↶ Torque','Torque ↷']);
    dialog.innerHTML=`
      <div class="ts-top"><h2 id="ts-sim-title">${tr('Transseptal geçiş','Transseptal crossing')}</h2>
        <div class="ts-cases" role="group" aria-label="Septum">Septum
          ${['normal','floppy','fibrotic'].map((key,i)=>`<button data-septum="${key}">${scenarios[i]}</button>`).join('')}
        </div>
        <button data-play></button><button data-reset>${tr('Sıfırla','Reset')}</button>
        <button data-close>${tr('Kapat','Close')}</button></div>
      <div class="ts-response">
        <svg viewBox="0 0 218 74" role="img" aria-label="${tr('Septum kesiti','Septal section')}">
          <path d="M201 0 Q189 37 201 74 H218 V0Z" fill="#a75359" stroke="#ffa78e" stroke-width="2"/>
          <path d="M76 0 V74" stroke="#b3cbd2" stroke-dasharray="3 3"/>
          <path data-membrane fill="none" stroke="#ef997f"/>
          <path data-sleeve stroke="#69aadb" stroke-width="9"/>
          <path data-metal stroke="#fff" stroke-width="3"/>
          <circle data-point cy="37" r="3.5" fill="#ffdb75"/>
          <g fill="#c1dade" font-size="13" font-weight="700"><text x="10" y="18">RA</text><text x="169" y="18">LA</text></g>
        </svg>
        <p data-response></p>
        <label>${tr('Kılıfla çadırlaşma','Sheath tenting')} <output data-value="tenting"></output>
          <input aria-label="${tr('Kılıfla çadırlaşma','Sheath tenting')}" type="range" min="0" max="100" step="1" data-knob="tenting">
        </label>
        <button data-dye>${tr('İğneden opak ver','Inject contrast')}</button>
      </div>
      <div class="ts-layout">
        <div class="ts-monitors">${titles.map((title,i)=>`<figure><figcaption><b>0${i+1}</b> ${title}</figcaption>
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
        <a href="https://assets.radcliffecardiology.com/s3fs-public/article-pdf/2023-08/AER_Santangeli_WEB.pdf#page=2" target="_blank" rel="noopener">${tr('BRK kıvrımları','BRK profiles')}</a></div>`;
    q('[data-close]').onclick=()=>dialog.close();
    q('[data-reset]').onclick=()=>{manual();state.bend=0;setPhase(2);};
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
      state[key]=Number(input.value)/(key==='pull'||key==='advance'||key==='tenting'?100:1);
      animateMotion();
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
    const canvases=all('canvas');
    ra=createRaView(canvases[3]);
    observer.observe(q('.ts-monitors'));
    for(const index of [0,3]){
      const canvas=canvases[index];
      let shaft;
      const move=e=>{
        if(!canvas.hasPointerCapture(e.pointerId)||state.advance>0||state.tenting>0)return;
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
        if(!e.isPrimary||e.button!==0||state.advance>0||state.tenting>0)return;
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
  function setPhase(index){
    if(index<3){
      trail.length=0;
      const center=motionForSite({anterior:0,superior:0},state);
      Object.assign(state,center,{tenting:0,distal:center.angle,pull:[0,.44,center.pull][index]});
    }else if(frame.contact&&frame.inside&&state.distal===state.angle){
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
    const dt=clamp(now-last,0,80);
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
    frame.trail=trail;
    frame.shadows=shadows;
    frame.shadow=state.shadow;
    const blocked=!contact||!inside||distal!==angle;
    const phase=!contact?(pull<.26?0:1):!inside?-1:crossed?4:frame.resisted?5:frame.tent>0?3:2;
    const status=tr(['Üst ana toplardamar','Sağ atriyum','Fossa ile temas','Septumda çadırlaşma','İğne ucu sol atriyumda','Direnç · geçiş yok'],
      ['Superior vena cava','Right atrium','Fossa contact','Septal tenting','Needle tip in left atrium','Resistance · no crossing'])[phase]??tr('Fossa dışında','Outside the fossa');
    const locked=advance>0||frame.tenting>0;
    const text=(selector,value)=>{const el=q(selector);if(el.textContent!==value)el.textContent=value;};
    const location=[];
    if(Math.abs(frame.lateral)>.18)location.push(frame.lateral>0?tr('Ön','Anterior'):tr('Arka','Posterior'));
    if(Math.abs(frame.height)>.18)location.push(frame.height>0?tr('Üst','Superior'):tr('Alt','Inferior'));
    text('[data-position]',contact?(location.join(' · ')||tr('Merkez','Central')):'');
    text('[data-status]',status);
    for(const b of all('[data-septum]'))b.setAttribute('aria-pressed',String(b.dataset.septum===frame.septum));
    text('[data-phase="4"]',frame.septum==='fibrotic'?tr('Geçiş denemesi','Attempt crossing'):tr('Geçiş','Crossing'));
    q('[data-dye]').disabled=blocked||!!held;
    text('[data-dye]',bolus?tr('Tekrar opak ver','Repeat contrast'):tr('İğneden opak ver','Inject contrast'));
    text('[data-response]',blocked?tr('Çadırlaşma ve opak için simülasyonda fossa teması gerekir.','Tenting and contrast require stable fossa contact in this simulation.'):explain(frame,tr));
    drawSection(frame,q);
    dialog.dataset.contrast=frame.contrast?.kind??'';
    dialog.dataset.septum=frame.septum;
    dialog.dataset.stage=String(phase);
    text('[data-play]',animation?tr('Duraklat','Pause'):elapsed?tr('Sürdür','Resume'):tr('Senaryoyu oynat','Play scenario'));
    text('[data-hint]',locked?tr('Yeniden konumlandırmak için iğne ve çadırlaşma ayarlarını sıfırlayın.','Set needle and tenting to zero to reposition.'):
      distal!==angle?tr('Tork iletiliyor. Turkuaz nokta ucun dönüşünü gösterir.','Torque transmitting. The teal dot tracks tip rotation.'):
      phase===-1?tr('Fossa dışında geçiş kilitli. Dördüncü görüntüde membrana dokunun.','Crossing locked outside the fossa. Tap the membrane in view 4.'):
      tr('Hareket için basılı tutun. 1. görüntüde kadranı veya kılıfı, 4. görüntüde ucu sürükleyin.','Hold to move. Drag the dial or shaft in view 1, or the tip in view 4.'));
    for(const b of all('[data-phase]')){
      b.setAttribute('aria-pressed',String(+b.dataset.phase===(phase===5?4:phase)));
      b.disabled=+b.dataset.phase>=3&&blocked;
    }
    for(const b of all('[data-model]'))b.setAttribute('aria-pressed',String(b.dataset.model===state.model));
    for(const b of all('[data-motion],[data-model]'))b.disabled=locked;
    for(const input of all('[data-knob]')){
      const key=input.dataset.knob;
      const value=frame[key];
      const degrees=key==='angle'||key==='bend';
      input.disabled=key==='advance'?blocked:key==='tenting'?blocked||advance>0:locked;
      input.value=degrees?Math.round(value):Math.round(value*100);
      const prefix=key==='bend'&&value>0?'+':'';
      text(`[data-value="${key}"]`,degrees?prefix+Math.round(value)+'°':format(value));
    }
    text('[data-opacity]',format(state.shadow));
    q('[data-shadow]').value=Math.round(state.shadow*100);
    for(const input of all('[data-layer-key]'))input.checked=state[input.dataset.layerKey];
    const hub=q('[data-view="0"]');
    paint(hub,(ctx,w,h)=>drawHub(ctx,w,h,frame,lang));
    drawProjections();
    ra.draw(frame,lang);
  }
  function drawProjections(){
    const right=q('[data-view="1"]'),left=q('[data-view="2"]');
    paint(right,(ctx,w,h)=>drawFluoro(ctx,w,h,frame,'RAO'));
    paint(left,(ctx,w,h)=>drawFluoro(ctx,w,h,frame,'LAO'));
  }
  function stop(){cancelAnimationFrame(animation);animation=0;}
  function showBolus(now){
    frame.contrast=contrastFrame(frame,Math.max(0,now-injectedAt));
    if(frame.contrast){
      drawProjections();
      bolus=requestAnimationFrame(showBolus);
    }else{
      bolus=0;
      render();
    }
  }
  function clearBolus(){cancelAnimationFrame(bolus);bolus=0;}
  function manual(){stop();clearBolus();elapsed=0;held=null;}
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
    if(!elapsed)trail.length=0;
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
    if(elapsed>=11200){elapsed=0;animation=0;}
    else animation=requestAnimationFrame(tick);
    render();
  }
  function open(){
    anatomy=getHeart()?.getTransseptalAnatomy();
    if(!anatomy)return;
    const meshes=id=>getHeart().getMeshes(id);
    shadows??={RAO:cardiacShadow(meshes,-30),LAO:cardiacShadow(meshes,30)};
    const {cs,pigtail}=getHeart().getCatheterVisibility();
    Object.assign(state,{cs,pigtail});
    dialog.showModal();
    build();
    render();
    dialog.scrollTop=0;
    q('[data-close]').focus({preventScroll:true});
  }
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('close',()=>{
    manual();cancelMotion();observer.disconnect();ra?.destroy();ra=null;
    dialog.replaceChildren();
  });
  function setLanguage(){
    lang=getLang()==='tr'?'tr':'en';
    for(const b of launchers)b.textContent=tr('4 kameralı simülatör','4-camera simulator');
  }
  setLanguage();
  const viewport=document.querySelector('#viewport');
  function updateReady(){for(const b of launchers)b.disabled=viewport.dataset.modelReady!=='true';}
  new MutationObserver(updateReady).observe(viewport,{attributes:true,attributeFilter:['data-model-ready']});
  updateReady();
  for(const b of launchers)b.onclick=open;
  return {setLanguage,setActive(active){
    for(const b of launchers)b.hidden=!active;
    if(!active&&dialog.open)dialog.close();
  }};
}
