import {findings,sites,profile,course,maneuvers,valveFlow,updateValve} from './valve-findings.js';
import {examFindings} from '../valve-links.js';
import atlas from './ar-exam.webp';
import './valve-exam.css';

const signs=[
  ['murmur','Aort yetersizliği','Aortic regurgitation',
    'Diyaframı sol sternal kenarda 3. veya 4. interkostal aralığa yerleştirin. Hasta öne eğilmişken ekspirasyon sonunda dinleyin.',
    'Listen with the diaphragm in the third or fourth left intercostal space beside the sternum, with the patient leaning forward at end expiration.',
    'A2’den hemen sonra aorttan sol ventriküle geri akım başlar. Basınç farkı azaldıkça tiz, üfleyici üfürüm hafifler.',
    'Just after A2, blood flows back from the aorta into the left ventricle. As the pressure gradient falls, the high-pitched blowing murmur fades.'],
  ['apex','Apeks vurusu','Apical impulse',
    'Apeks vurusunun yerini ve yayılımını karşılaştırın. Kesikli halka normal konumu gösterir.',
    'Compare the location and area of the apical impulse. The dashed circle marks the usual position.',
    'Kronik hacim yükü sol ventrikülü genişletebilir. Apeks vurusu aşağıya ve hastanın soluna kayabilir, daha geniş alanda ve güçlü hissedilebilir.',
    'Chronic volume overload can dilate the left ventricle. The impulse may move down and toward the patient’s left, becoming more diffuse and forceful.'],
  ['corrigan','Corrigan nabzı','Corrigan’s pulse',
    'Boyunda karotis arterinin hızla yükselip çöken vurusunu izleyin.',
    'Watch the carotid artery for a brisk rise followed by rapid collapse.',
    'Artmış toplam atım hacmi sistolde güçlü bir dalga oluşturur. Diyastolde kan hem çevreye hem de sol ventriküle aktığı için aort basıncı hızla düşer.',
    'A larger total stroke volume produces a bounding upstroke. In diastole, blood runs off to both the periphery and the left ventricle, rapidly lowering aortic pressure.'],
  ['quincke','Quincke bulgusu','Quincke’s sign',
    'Hafif bası altında tırnak yatağının pembe ve soluk bölgeleri arasındaki sınırı izleyin.',
    'Watch the border between the pink and pale areas of the nail bed under gentle pressure.',
    'Geniş nabız basıncı, her atımla tırnak yatağındaki kızarma ve soluklaşmayı belirginleştirebilir.',
    'A wide pulse pressure can make alternating flushing and blanching of the nail bed visible with each beat.']
];

const a2=.36;

const impulse=u=>Math.sin(Math.PI*Math.min(1,u/.38))**2;
function wave(u,abnormal){
  const peak=abnormal ? .13 : .18;
  if(u<peak)return Math.sin(Math.PI*u/peak/2)**2;
  const rate=abnormal?4:1.8;
  return Math.expm1(rate*(1-u))/Math.expm1(rate*(1-peak));
}

// One-second teaching loop. The visual and audible murmur share an envelope.
function soundLoop(ctx,model){
  const {rumble,click,split,intensity}=model;
  const lowRate=1-Math.exp(-2*Math.PI*(rumble?145:750)/ctx.sampleRate);
  const highRate=1-Math.exp(-2*Math.PI*(rumble?35:220)/ctx.sampleRate);
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  const samples=buffer.getChannelData(0);
  let low=0,high=0;
  function closure(u,hz){
    return u<0?0:.45*Math.sin(2*Math.PI*hz*u)*Math.exp(-48*u);
  }
  for(let i=0;i<samples.length;i++){
    const u=i/samples.length,noise=Math.random()*2-1;
    low+=(noise-low)*lowRate;
    high+=(noise-high)*highRate;
    samples[i]=closure(u,85)+closure(u-a2,125)+intensity(u)*(low-high)*(rumble?1.6:.85)
      +(click?closure(u-click,230):0)+(split?closure(u-model.end,165):0);
  }
  const node=ctx.createBufferSource();
  node.buffer=buffer;
  node.loop=true;
  node.connect(ctx.destination);
  return node;
}

function mount({container,lang},[id,tr,en,howTr,howEn,whyTr,whyEn]){
  const t=(a,b)=>lang==='en'?b:a;
  const lesion=sites[id]?id:'murmur';
  const murmur=id==='murmur'||!!sites[id],apex=id==='apex',neck=id==='corrigan',nail=id==='quincke';
  const el=document.createElement('section');
  el.className='valve-exam';
  container.append(el);
  const get=k=>el.querySelector('[data-'+k+']');
  let model,maneuver=false;
  let abnormal=true,phase=.43,running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible=false,frame,last,ctx,source,offset,listen=false,disposed=false;
  const x=u=>22+356*u;
  function render(){
    const [cx,cy]=sites[id] || (murmur?[376,430]:abnormal?[538,588]:[480,505]);
    model=profile(lesion,abnormal,maneuver);
    const title=sites[id]?t(tr,en):t('Aort yetersizliği','Aortic regurgitation');
    const [causeTr,causeEn,courseTr,courseEn]=course[lesion];
    const finding=examFindings[lesion];
    const slug=id==='mvp'?'mitral-valve-prolapse-mvp':sites[id]?en.toLowerCase().replaceAll(' ','-'):'aortic-regurgitation';
    const view=neck?'625 0 668 887':nail?'1295 0 479 887':'0 0 620 887';
    const [left,,width]=view.split(' ');
    const curve=Array.from({length:713},(_,i)=>{
      const u=i/712;
      const amplitude=30*Math.exp(-50*u)+(u>=a2?31*Math.exp(-60*(u-a2)):0)+27*model.intensity(u)
        +(model.click&&u>=model.click?36*Math.exp(-85*(u-model.click)):0)
        +(model.split&&u>=model.end?25*Math.exp(-65*(u-model.end)):0);
      const vibration=Math.sin(163*u*2*Math.PI)*.7+Math.sin(277*u*2*Math.PI)*.3;
      const signal=apex?impulse(u):wave(u,abnormal);
      return (i?'L':'M')+x(u)+' '+(murmur?132-amplitude*vibration:178-signal*(abnormal?93:52)).toFixed(2);
    }).join('');
    el.innerHTML=`<h3>${t(tr,en)}</h3>
      <div class="ve-tools"><button data-condition="normal" aria-pressed="${!abnormal}">${t('Normal','Normal')}</button>
      <button data-condition="${sites[id]?id:'ar'}" aria-pressed="${abnormal}">${title}</button>
      ${maneuvers[id]&&abnormal?`<button data-maneuver aria-pressed="${maneuver}">${t(...maneuvers[id])}</button>`:''}</div>
      <p>${t(howTr,howEn)}</p>
      <div class="ve-stage">
        <svg viewBox="${view}" aria-hidden="true">
          <clipPath id="ve-crop"><rect x="${left}" width="${width}" height="887"/></clipPath>
          <image clip-path="url(#ve-crop)" href="${atlas}" width="1774" height="887"/>
          ${neck?`<path data-motion d="M967 625Q1000 433 980 358L964 322" fill="none" stroke="#ffaf86" stroke-linecap="round"/>`:
            nail?`<clipPath id="ve-plate"><path d="M1413 131Q1524 29 1654 127L1652 327Q1645 416 1533 401Q1410 405 1413 317Z"/></clipPath>
              <g clip-path="url(#ve-plate)"><rect data-motion x="1400" width="280" height="420" fill="#b52238"/><ellipse data-blanch cx="1533" rx="180" ry="123" fill="#fff6df" opacity=".72"/></g>`:
            `<circle cx="${cx}" cy="${cy}" data-motion fill="#ffce6b" fill-opacity=".27" stroke="#ffdf8d" stroke-width="8"/>
            ${apex?'<circle cx="480" cy="505" r="34" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="8 7"/>':
            `<g transform="translate(${cx} ${cy})"><path d="M19 -12Q178 -167 128 -340" fill="none" stroke="#14232b" stroke-width="17"/><circle r="35" fill="#1b3541" stroke="#cde0dc" stroke-width="9"/><circle r="21" fill="#b7ced0"/></g>`}` }
        </svg>
        <svg viewBox="0 0 400 245" aria-hidden="true">
          <rect x="22" y="43" width="${356*a2}" height="151" fill="#ffffff0e"/>
          <text x="85" y="25">${t('Sistol','Systole')}</text><text x="266" y="25">${t('Diyastol','Diastole')}</text>
          <path stroke="#769397" d="M22 43V194H378M${x(a2)} 43V194" fill="none"/>
          <text x="24" y="66">S1</text><text x="${x(a2)}" y="66">${id==='murmur'?'A2':model.split?'A2':'S2'}</text>
          ${model.split?'<text x="173" y="92">P2</text>':''}
          ${model.click?`<text x="${x(model.click)}" y="92">${id==='ms'?t('Açılma','Snap'):t('Klik','Click')}</text>`:''}
          <path d="${curve}" fill="none" stroke="#83efd0" stroke-width="2"/>
          <path data-cursor stroke="#ffdc87" stroke-width="2"/>
          <text x="200" y="223" data-caption/>
        </svg>
        ${valveFlow(lesion,t)}
      </div>
      <div class="ve-tools"><button data-play></button><button data-time=".18">${t('Sistol','Systole')}</button><button data-time=".43">${t('Erken diyastol','Early diastole')}</button>
      ${model.rumble?`<button data-time=".91">${t('Geç diyastol','Late diastole')}</button>`:''}
      ${murmur?'<button data-listen></button>':''}</div>
      <input type="range" min="0" max="1" step=".001" data-cycle aria-label="${t('Kalp döngüsü','Cardiac cycle')}">
      ${abnormal?`<div class="ve-course">
        <div><b>${t('Neden','Cause')}</b><p>${t(causeTr,causeEn)}</p></div>
        <div><b>${t('Bulgu nasıl oluşur?','Why this finding?')}</b><p>${t(whyTr,whyEn)}</p></div>
        <div><b>${t('Olası seyir','Possible course')}</b><p>${t(courseTr,courseEn)}</p></div>
      </div>`:`<p class="ve-explain">${t('Normal örnekte patolojik üfürüm yoktur.','No pathologic murmur in this normal example.')}</p>`}
      <small>${t('Hareketler abartılı, sesler sentetiktir. Üfürüm şiddeti tek başına hastalığın derecesini göstermez.','Motion is exaggerated and audio is synthetic. Loudness alone does not grade disease severity.')}</small>
      <p>${finding?`<a data-exam-case href="../exam/?lang=${lang}#/mode/exam?finding=${finding}">${t('3B muayenede incele','Explore in 3D exam')}</a> · `:''}
      <a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/${slug}">MSD Manual · ${title}</a>
      ${nail?'<a href="https://www.ncbi.nlm.nih.gov/books/NBK557494/">Quincke sign</a>':''}</p>`;
    get('cycle').oninput=e=>{phase=Number(e.target.value);running=false;sync();};
    sync();
  }
  function draw(){
    updateValve(el,lesion,model,abnormal,phase,t);
    const strength=wave(phase,abnormal)*(abnormal?1:.38);
    const mark=get('motion');
    if(neck){
      mark.setAttribute('stroke-width',14+32*strength);
      mark.style.opacity=.1+.58*strength;
    }else if(nail){
      mark.style.opacity=.04+.43*strength;
      get('blanch').setAttribute('cy',100-68*strength);
    }else{
      const amount=murmur?(model.intensity(phase)):impulse(phase)*(abnormal?1:.32);
      mark.setAttribute('r',(murmur?40:18)+amount*62);
      mark.style.opacity=.35+.65*amount;
    }
    get('cursor').setAttribute('d',`M${x(phase)} 74V195`);
    get('cycle').value=phase;
    const label=model.rumble?t('Diyastolik rulman','Diastolic rumble'):
      id==='mvp'?t('Geç sistolik üfürüm','Late systolic murmur'):
      ['as','ps'].includes(id)?t('Ejeksiyon üfürümü','Ejection murmur'):
      ['tr','mr'].includes(id)?t('Holosistolik üfürüm','Holosystolic murmur'):t('Azalan diyastolik üfürüm','Diastolic decrescendo');
    get('caption').textContent=apex?t('Apeks hareketi','Apical impulse'):murmur?(model.intensity(phase)>.02?label:t('Kalp sesleri','Heart sounds')):t('Göreli nabız genliği','Relative pulse amplitude');
  }
  function tick(now){
    phase=source?(ctx.currentTime-offset)%1:(phase+Math.min(80,now-last)/1000)%1;
    last=now;
    draw();
    frame=requestAnimationFrame(tick);
  }
  function stop(){cancelAnimationFrame(frame);source?.stop();source?.disconnect();source=null;}
  function sync(){
    stop();
    get('play').textContent=running?t('Duraklat','Pause'):t('Oynat','Play');
    if(murmur)get('listen').textContent=listen?t('Sesi kapat','Mute'):t('Dinle','Listen');
    draw();
    if(!visible||!running)return;
    if(listen&&ctx?.state==='running'){
      source=soundLoop(ctx,model);
      offset=ctx.currentTime-phase;
      source.start(0,phase%1);
    }
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  el.onclick=async e=>{
    const d=e.target.dataset;
    if(d.condition){abnormal=d.condition!=='normal';maneuver=false;render();return;}
    if(d.maneuver!=null){maneuver=!maneuver;render();return;}
    if(d.time){phase=+d.time;running=false;}
    else if(d.play!=null)running=!running;
    else if(d.listen!=null){
      if(!listen){
        try{ctx??=new AudioContext();await ctx.resume();}
        catch{get('listen').textContent=t('Ses kullanılamıyor','Audio unavailable');return;}
        if(disposed)return;
        running=true;
      }
      listen=!listen;
    }else return;
    sync();
  };
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  render();
  observer.observe(el);
  return {updateLanguage(next){lang=next;render();},destroy(){disposed=true;observer.disconnect();stop();ctx?.close();el.remove();}};
}
export const valveExamTopics=[...signs,...findings].map(sign=>[...sign.slice(0,3),opts=>mount(opts,sign)]);
