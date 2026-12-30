import * as T from 'three';
import {mountHeartStage} from './heart-stage.js';
import {buildVentricles} from './pvc-heart.js';
import {createCycleClock,createMotionBar} from './cycle-clock.js';
import {torsadesFrame,frontalLeads,projectLead,onset,interval,windowMs} from './afterpotential-model.js';
import {breakMs,vfMs,vfDuration,fibrillationFrame} from './fibrillation-model.js';
import {addFibrillation} from './fibrillation-heart.js';
import './torsades.css';

// Map the dominant direction onto both ventricles together. The shader interpolates
// arrival times across triangles. Keep the sinus and trigger maps in x and y.
function sweep(tissue,{dx,dy}) {
  let min=Infinity,max=-Infinity;
  for(const {geo} of tissue){
    const {position:p,arrival:a}=geo.attributes;
    for(let i=0;i<p.count;i++){
      const d=p.getX(i)*dx+p.getY(i)*dy;
      min=Math.min(min,d);
      max=Math.max(max,d);
      a.setZ(i,d);
    }
  }
  for(const {geo} of tissue){
    const a=geo.attributes.arrival;
    for(let i=0;i<a.count;i++) a.setZ(i,144*(a.getZ(i)-min)/(max-min));
    a.needsUpdate=true;
  }
}

function mount(svg,vf){
  return mountHeartStage(svg,{
    focus:new T.Vector3(.12,-.06,.18),radius:6.6,frontalVector:true,
    view:()=>[-12,8],clear:wall=>wall==='none'?[]:['lv','rv'],
    build(gltf,world){
      const v=buildVentricles(gltf,world);
      v.activate('rvot-septal');
      return {...v,updateVF:vf?addFibrillation(v.tissue):null,walls:v.tissue.filter(w=>['lv','rv'].includes(w.id)),points:{}};
    },
    overlay:()=>'',
    select(id,{tissue,wave,updateVF}){
      let last=-1;
      return ms=>{
        if(updateVF){
          const current=fibrillationFrame(ms);
          updateVF(current);
          if(current.stage==='vf'){
            wave.set([]);
            return true;
          }
        }
        const frame=torsadesFrame(ms);
        if(frame.beat>=0 && frame.beat!==last) sweep(tissue,frame);
        last=frame.beat;
        wave.set([ms>=180?ms-180:undefined,ms>=600?ms-600:undefined,frame.local]);
        return true;
      };
    },
    flat:{
      art:()=>'<circle cx="260" cy="200" r="150" fill="#123638"/><path d="M110 200H410M260 50V350" stroke="#adcac5"/><text x="420" y="205">I</text><text x="248" y="374">aVF</text><path data-flat d="M260 200h120l-12 -8m12 8l-12 8" stroke="#55ffe0" stroke-width="5" fill="none"/>',
      animator:layer=>ms=>{
        const f=vf?fibrillationFrame(ms):torsadesFrame(ms);
        layer.querySelector('[data-flat]').setAttribute('transform',`translate(260 200) rotate(${Math.atan2(-f.y,f.x)*180/Math.PI}) scale(${(f.active||f.stage)?Math.hypot(f.x,f.y):0}) translate(-260 -200)`);
      }
    }
  });
}


const y=(i,frame)=>56+i*92-36*projectLead(frame,frontalLeads[i]);
function traces(duration,x,frameAt){
  return frontalLeads.map(({lead},i)=>{
    let path='';
    for(let ms=0;ms<=duration;ms+=2) path+=(ms?'L':'M')+x(ms).toFixed(2)+' '+y(i,frameAt(ms)).toFixed(2);
    return `<g><text x="6" y="${61+i*92}" fill="currentColor" font-weight="700">${lead}</text>
      <path d="${path}" fill="none" stroke="currentColor" stroke-width="2"/><circle r="5" fill="#ffdc86"/></g>`;
  }).join('');
}

export function createFibrillation(options){
  return createTorsades({...options,vf:true});
}

export function createTorsades({container,lang,vf=false}){
  const duration=vf?vfDuration:windowMs;
  const x=ms=>46+ms*520/duration;
  const frameAt=vf?fibrillationFrame:torsadesFrame;
  const root=document.createElement('section');
  root.className='tdp-lab';
  root.innerHTML=`<h3 id="tdp-title"></h3>
    ${vf?`<div class="tdp-controls" data-stages>
      <button data-jump="${onset+6*interval+72}">TdP</button>
      <button data-jump="${breakMs+340}"></button>
      <button data-jump="${vfMs+420}">VF</button>
      <button data-replay></button>
    </div>`:''}
    <div class="tdp-grid">
      <div><svg data-heart viewBox="0 0 520 400" aria-labelledby="tdp-title"></svg><p data-key></p></div>
      <div>
        <div class="tdp-controls"><button data-trigger></button><button data-prev></button><button data-next></button>
          ${frontalLeads.map(l=>`<button data-lead>${l.lead}</button>`).join('')}</div>
        <svg class="tdp-strip" aria-hidden="true" viewBox="0 0 580 300">
          <defs><pattern id="tdp-paper" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M13 0H0V13" fill="none" stroke="#345253"/></pattern></defs>
          <rect width="580" height="300" fill="url(#tdp-paper)"/>
          <rect data-band width="${x(144)-x(0)}" height="276" fill="#ffdc86" opacity=".14"/>
          <path data-cursor d="M0 0V276" stroke="#ffdc86"/>
          ${vf?`<rect x="${x(breakMs)}" width="${x(vfMs)-x(breakMs)}" height="276" fill="#ffbf69" opacity=".14"/>
            <rect x="${x(vfMs)}" width="${x(duration)-x(vfMs)}" height="276" fill="#ef778a" opacity=".1"/>
            <text x="${x(breakMs)-8}" y="16" text-anchor="end" fill="#81efd0">TdP</text>
            <text x="${x(vfMs)+8}" y="16" fill="#ffb4bf">VF</text>`:''}
          ${traces(duration,x,frameAt)}
          ${Array.from({length:duration/1000+1},(_,i)=>i).map(s=>`<text x="${x(s*1000)}" y="294" text-anchor="middle" fill="#c8ded8">${s} s</text>`).join('')}
        </svg>
        <div class="tdp-info">
          <svg aria-hidden="true" viewBox="-78 -70 156 150">
            <circle r="52" fill="#fff" stroke="#abc7bf"/><path d="M-52 0H52M0 -52V52" stroke="#abc7bf"/>
            <text x="58" y="5">I</text><text x="-12" y="71">aVF</text>
            <path data-pole-line d="M0 0H52" stroke="#9053ae" stroke-dasharray="4 3" stroke-width="3"/>
            <path data-axis d="M0 0H47L36 -6M47 0L36 6" fill="none" stroke="#126555" stroke-width="4"/>
          </svg>
          <div><strong data-angle></strong><p data-why></p></div>
        </div>
      </div>
    </div>
    <p data-note></p>`;
  container.append(root);
  const q=s=>root.querySelector(s);
  const clock=createCycleClock({bpm:60000/duration,speed:.5});
  const bar=createMotionBar(clock,{getLang:()=>lang,label:vf?{tr:'TdP → VF',en:'TdP → VF'}:{tr:'Uzun QT → VES → TdP',en:'Long QT → PVC → TdP'}});
  q('h3').after(bar.element);
  const atlas=mount(q('[data-heart]'),vf);
  const buttons=[...root.querySelectorAll('[data-lead]')];
  const rows=[...root.querySelectorAll('.tdp-strip g')];
  const t=(tr,en)=>lang==='tr'?tr:en;
  let selected=0,heart,lastReadout;
  function render(){
    heart=atlas.select('tdp',{},lang,false);
    q('h3').textContent=t('Torsades de pointes · QRS aksı neden değişir?','Torsades de pointes · Why does the QRS axis change?');
    q('[data-key]').textContent=t('Sarı uyarı cephesini, kırmızı yeni uyarılan kası gösterir. Turkuaz ok anlık QRS vektörünü, mor ok seçili derivasyondaki bileşenini gösterir.','Yellow marks the wavefront, red the newly activated muscle. Teal shows the instantaneous QRS vector, purple its component along the selected lead.');
    q('[data-trigger]').textContent=t('Tetikleyici VES','Trigger PVC');
    q('[data-prev]').textContent=t('Önceki atım','Previous beat');
    q('[data-next]').textContent=t('Sonraki atım','Next beat');
    q('[data-note]').innerHTML=t('Uzun QT’de erken art depolarizasyon bir VES tetikleyebilir. Ventriküllerin farklı zamanlarda toparlanması, uyarının her atımda farklı yollar izlemesine izin verebilir. Böylece ortalama QRS aksı değişir ve kompleksler bazal çizgi çevresinde burulur. Bu örnekte dalga cephesi ve aks dönüşü basitleştirilmiştir.','In long QT, an early afterdepolarization can trigger a PVC. Uneven recovery can let activation follow different paths on successive beats. The mean QRS axis shifts and complexes twist around the baseline. This example simplifies the wavefront and axis rotation.')+
      ' <a href="https://pubmed.ncbi.nlm.nih.gov/9416909/" target="_blank" rel="noopener">'+t('Deneysel haritalama','Experimental mapping')+'</a>';
    if(vf){
      q('h3').textContent=t('Ventriküler fibrilasyon · Torsades nasıl VF’ye dönüşebilir?','Ventricular fibrillation · How can torsades progress to VF?');
      q('[data-stages] button:nth-child(2)').textContent=t('Dalga kırılması','Wavebreak');
      q('[data-replay]').textContent=t('Geçişi oynat','Play transition');
      q('[data-key]').textContent=t('Sarı çizgiler uyarı cephelerini, kırmızı alanlar yeni uyarılan kası gösterir. VF’de ayrı QRS kompleksleri seçilemediği için aks oku kaybolur.','Yellow fronts advance across muscle that turns red after activation. The axis arrow disappears when distinct QRS complexes are lost in VF.');
      q('[data-note]').innerHTML=t('Torsades kendiliğinden sonlanabilir veya VF’ye ilerleyebilir. Bu örnekte farklı hızlarda ilerleyen dalgalar eşgüdümü kaybeder. Dalga cepheleri, geçiş süresi ve EKG eğitim amaçlı modellenmiştir.','Torsades may terminate spontaneously or progress to VF. In this example waves travelling at different speeds lose coordination. The fronts, timing and ECG are illustrative.')+
        ' <a href="https://pubmed.ncbi.nlm.nih.gov/9476589/" target="_blank" rel="noopener">'+t('Dalga kırılması','Wavebreak')+'</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/16880326/" target="_blank" rel="noopener">'+t('İnsanda VF haritalaması','Human VF mapping')+'</a>';
    }
    bar.setLanguage();
    highlight();
  }
  function highlight(){
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===selected));
      rows[i].style.color=i===selected?'#e3b8ff':'#81efd0';
    });
    q('[data-pole-line]').setAttribute('transform',`rotate(${[0,60,90][selected]})`);
  }
  function draw(state){
    const ms=state.phase*duration,f=frameAt(ms),lead=frontalLeads[selected];
    const value=projectLead(f,lead);
    bar.render(state);
    heart(ms);
    atlas.vector(f.active?f.x:0,f.active?f.y:0,{...lead,value:f.active?value:0});
    q('[data-cursor]').setAttribute('transform',`translate(${x(ms)} 0)`);
    rows.forEach((row,i)=>row.querySelector('circle').setAttribute('transform',`translate(${x(ms)} ${y(i,f)})`));
    const phase=f.stage==='vf'?'VF':f.stage==='break'?t('Geçiş','Transition'):f.beat<0?(ms<600?t('Sinüs','Sinus'):t('VES','PVC')):'TdP · '+(f.beat+1);
    const readout=lang+phase+lead.lead;
    if(readout===lastReadout)return;
    lastReadout=readout;
    q('[data-cycle-phase]').textContent=phase;
    q('[data-band]').setAttribute('x',f.beat<0?-40:x(ms-f.local));
    q('[data-axis]').setAttribute('transform',f.beat<0?'scale(0)':`rotate(${f.degrees})`);
    if(vf){
      const stage=f.stage==='vf'?2:f.stage==='break'?1:f.beat>=0?0:-1;
      root.querySelectorAll('[data-jump]').forEach((b,i)=>b.setAttribute('aria-pressed',String(stage===i)));
      q('.tdp-info svg').style.display=f.stage?'none':'';
      q('[data-prev]').hidden=q('[data-next]').hidden=Boolean(f.stage);
      if(f.stage){
        const broken=f.stage==='break';
        q('[data-angle]').textContent=broken?t('Uyarı cephesi parçalanıyor','The wavefront breaks up'):t('VF · Belirgin QRS yok','VF · No distinct QRS');
        q('[data-why]').textContent=broken?
          t('Bazı bölgeler hâlâ refrakterken komşu doku yeniden uyarılabilir. Cephe bir yerde durur, başka bir yerde ilerleyip kıvrılır. Sarı bant bu geçişi gösterir.','Some regions remain refractory while adjacent tissue can be excited again. A front stops in one region but continues and curls in another. The amber band marks this transition.'):
          t('Birden çok dalga aynı anda farklı yönlere ilerler. Elektriksel etkileri kısmen birbirini söndürür. EKG düzensizleşir ve ventriküller birlikte kasılamaz.','Multiple fronts travel in different directions. Their electrical contributions partly cancel. The ECG becomes irregular and ventricular contraction loses coordination.');
        return;
      }
    }
    q('[data-prev]').disabled=f.beat<0;
    q('[data-next]').disabled=onset+(f.beat+1)*interval+72>=(vf?breakMs:duration);
    if(f.beat<0){
      q('[data-angle]').textContent=t('Uzamış repolarizasyon','Prolonged repolarization');
      q('[data-why]').textContent=t('T dalgasını kesen erken ventriküler atımı izleyin. Sonraki atım ile ilk TdP kompleksine geçin.','Watch the premature ventricular beat interrupt the T wave. Choose Next beat to see the first TdP complex.');
      return;
    }
    const mean=f.dx*lead.axis[0]+f.dy*lead.axis[1];
    q('[data-angle]').textContent=t('Ortalama QRS aksı ','Mean QRS axis ')+f.degrees+'° · '+lead.lead;
    q('[data-why]').textContent=Math.abs(mean)<.26?t('Aks derivasyona yaklaşık dik. Net sapma küçük.','Nearly perpendicular to the lead. Net deflection is small.'):
      mean>0?t('Aks pozitif kutba yöneliyor. QRS ağırlıklı olarak pozitif.','Axis points toward the positive pole. QRS is predominantly positive.'):
        t('Aks pozitif kutuptan uzaklaşıyor. QRS ağırlıklı olarak negatif.','Axis points away from the positive pole. QRS is predominantly negative.');
  }
  buttons.forEach((button,i)=>button.onclick=()=>{selected=i;highlight();draw(clock.getState());});
  function step(delta){
    const beat=torsadesFrame(clock.getState().phase*duration).beat+delta;
    clock.seek((beat<0?645:onset+beat*interval+72)/duration);
  }
  q('[data-trigger]').onclick=()=>clock.seek(645/duration);
  q('[data-next]').onclick=()=>step(1);
  q('[data-prev]').onclick=()=>step(-1);
  if(vf){
    root.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>clock.seek(Number(b.dataset.jump)/duration));
    q('[data-replay]').onclick=()=>{
      clock.seek((breakMs-3*interval)/duration);
      clock.setPlaying(true);
    };
  }
  render();
  const unsubscribe=clock.subscribe(draw);
  return {updateLanguage(next){lang=next;render();draw(clock.getState());},destroy(){unsubscribe();clock.destroy();atlas.destroy();root.remove();}};
}
