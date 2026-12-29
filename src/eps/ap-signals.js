import {kentBeats,kentOverview,kentText} from './kent-sequence.js';
import {caseLinks} from './ap-signal-cases.js';
import {beat,windowMs,signals,sites,maneuvers,retroModes,sample,distalComponents} from './ap-signal-model.js';
import {mountSignalHeart} from './ap-signal-heart.js';

const names={
  right:['Sağ serbest duvar','Right free wall'],posteroseptal:['Sol posteroseptal','Left posteroseptal'],
  posterior:['Sol posterior · gizli','Left posterior · concealed'],ort:['ORT · CS çevreleme','ORT · CS bracketing'],
  shortCS:['ORT · Kısa CS dizisi','ORT · Limited CS coverage'],vaPace:['V pacing · VA +','V pacing · VA +'],vaBlock:['V pacing · VA blok','V pacing · VA block'],
  ap:['AP potansiyeli','AP potential'],v:['Erken lokal V','Early local V'],fusion:['AP + V füzyonu','AP + V fusion'],
  baseline:['Referans','Baseline'],atrial:['Atriyal S2 · A–AP blok','Atrial S2 · A–AP block'],
  ventricular:['Ventriküler S2','Ventricular S2'],distal:['Atriyal S2 · AP–V blok','Atrial S2 · AP–V block'],
  shift:['Kateter kayması','Catheter shift'],lateral:['Sol lateral','Left lateral'],his:['Para-Hisian','Para-Hisian'],high:['Yüksek sol anterior','High left anterior']
};
const channels=['ECG','STIM','CS 9–10','CS 5–6','CS 1–2','RV','ABL d','ABL p','ABL uni','ABL d · ref'];
const colors=['#fff','#ffcb63','#88eb96','#88eb96','#88eb96','#ff777b','#f5f8ff','#bdb1ff','#ffdf75','#8fa9ce'];
const x=t=>104+t*2;
const y=i=>61+i*52;
function chart(b,ref){
  const rows=channels.map(()=>[]);
  for(let k=0;k<=windowMs*2;k++){
    const t=k/2;
    [...sample(b,t),sample(ref,t)[6]].forEach((v,i)=>rows[i].push((k?'L':'M')+x(t)+' '+(y(i)-v*17).toFixed(1)));
  }
  return `<svg viewBox="0 0 760 572" aria-label="ECG · CS · RV · ABL">
    ${Array.from({length:17},(_,i)=>`<path d="M${x(i*20)} 36V552" stroke="#233451"/>`).join('')}
    ${rows.map((points,i)=>`<text x="6" y="${y(i)+4}" fill="${colors[i]}">${channels[i]}</text><path d="${points.join('')}" fill="none" stroke="${colors[i]}" stroke-width="2"/>`).join('')}
    ${[[b.a,'A','#ffcd68'],[b.spike,'AP','#52ffc4'],[b.v,'V','#ff8194'],[b.stim,'S₂','#eee']].filter(([ms])=>ms!==null).map(([ms,label,c],i)=>`<g class="aps-mark"><path stroke="${c}" stroke-dasharray="4 5" d="M${x(ms)} 38V552"/><text fill="${c}" text-anchor="middle" x="${x(ms)}" y="${i%2?31:14}">${label}</text></g>`).join('')}
    <path stroke="#fff" d="M${x(b.qrs)} 33v12" /><path data-needle d="M0 38V552" stroke="#f5c45e" stroke-width="2"/>
    ${[0,80,160,240,320].map(ms=>`<text fill="#b4c3dd" text-anchor="middle" x="${x(ms)}" y="567">${ms}</text>`).join('')}<text x="6" y="567" fill="#b4c3dd">ms</text></svg>`;
}

// Show how the unobserved teaching components add up to the distal bipolar trace.
function detail(b){
  const paths=[[],[],[],[]];
  for(let k=0;k<=800;k++){
    const parts=distalComponents(b,40+k/4);
    parts.push(parts.reduce((s,v)=>s+v,0));
    parts.forEach((v,i)=>paths[i].push((k?'L':'M')+(70+k)+' '+(40+56*i-v*19).toFixed(2)));
  }
  return `<svg viewBox="0 0 880 253">
    ${paths.map((p,i)=>`<text x="4" y="${45+56*i}" fill="${['#ffcd68','#52ffc4','#ff8194','white'][i]}">${['A','AP','V','ABL d'][i]}</text>
      <path d="${p.join('')}" stroke="${['#ffcd68','#52ffc4','#ff8194','white'][i]}" stroke-width="2.4" fill="none"/>`).join('')}
    ${[60,80,100,120,140,160,180,200,220].map(ms=>`<path stroke="#547190" opacity=".4" d="M${70+(ms-40)*4} 0v227"/><text x="${70+(ms-40)*4}" y="247" text-anchor="middle" fill="#adbed2">${ms}</text>`).join('')}
    <path data-detail-needle stroke="#ffd565" stroke-width="2" d="M0 0V225"/></svg>`;
}

export function createApSignals(doc){
  const element=doc.createElement('section');
  element.className='aps';
  element.hidden=true;
  let lang,site='lateral',signal='fusion',mode='baseline',ms=94,playing=false;
  let heart,draw,b,frame,last,quiz=false,feedback='';
  const t=(tr,en)=>lang==='en'?en:tr;
  let kent=0;
  const q=s=>element.querySelector(s);
  function paint(){
    draw({beat:b,t:ms});
    q('[data-needle]').setAttribute('transform',`translate(${x(ms)} 0)`);
    const needle=q('[data-detail-needle]');
    if(needle){
      needle.setAttribute('visibility',ms>=40&&ms<=240?'visible':'hidden');
      needle.setAttribute('transform',`translate(${70+(ms-40)*4} 0)`);
    }
    q('input').value=ms;
    q('.aps-controls output').textContent=Math.round(ms)+' ms';
    const phase=b.stim!==null&&ms>=b.stim&&ms<b.stim+10?(mode==='kent'?'RV':'S₂'):
      b.a!==null&&Math.abs(ms-b.a)<7?'A':Math.abs(ms-b.v)<6?'V':
      b.k!==null&&Math.abs(ms-b.k)<7?'AP':ms>b.a&&ms<b.v&&b.proximal?'A × AP':
      ms>94&&ms<b.v&&b.distal?'AP × V':'';
    q('.aps-phase').textContent=b.blocked&&ms>=b.v+12?t('Blok','Block'):phase;
  }
  function tick(now){
    ms+=Math.min(80,now-last)/(mode==='kent'?13:24);
    if(ms>=windowMs){
      ms%=windowMs;
      if(mode==='kent'){
        kent=(kent+1)%kentBeats.length;
        updateKent();
      }
    }
    last=now;
    paint();
    frame=requestAnimationFrame(tick);
  }
  function play(on){
    cancelAnimationFrame(frame);
    playing=on;
    q('[data-play]').textContent=on?t('Duraklat','Pause'):t('Oynat','Play');
    if(on){ last=performance.now();frame=requestAnimationFrame(tick); }
  }
  function explain(){
    if(b.retro)return ({
      ort:t('ORT’de ileri iletim AV düğümden geçer. Gizli yol V → AP → A yönünde iletir. CS 5–6’daki erken A’yı iki yandaki daha geç A sinyalleri çevreler.','In ORT the AV node conducts forward. The concealed pathway conducts V → AP → A. The earliest A on CS 5–6 is bracketed by later atrial signals on both sides.'),
      shortCS:t('Dizi kısa kalınca en erken A distal uçta görünür. Girişin diğer yanını örneklemeden kesin konum söylenemez. CS çevrelemeyi seçin.','Limited coverage places the earliest A at the distal end. The other side remains unsampled. Compare with CS bracketing.'),
      vaPace:t('V pacing ile önce V, sonra AP ve A görülür. Bu örnekte retrograd dönüş gizli yol üzerindendir.','V pacing produces V, AP, then A. The concealed pathway conducts retrogradely in this example.'),
      vaBlock:t('V yakalanır fakat bu kesitte retrograd AP veya A yoktur. Tek bir bloklu vuru kalıcı yol kaybını kanıtlamaz.','V is captured without a retrograde AP or A in this excerpt. One blocked beat cannot establish durable loss of conduction.')
    })[mode];
    const siteNote={
      right:t('ABL uni’deki hızlı negatif inişi bipolar V ile karşılaştırın. A gibi görünen erken bileşen ventriküler olabilir.','Compare the steep negative unipolar deflection with bipolar V. An apparently atrial component may be ventricular.'),
      posteroseptal:t('Bipolar ve unipolar ABL kayıtlarını birlikte izleyin. Tek başına QRS normalleşmesi sivri sinyalin kökenini belirlemez.','Compare bipolar and unipolar ABL. QRS normalization alone does not identify the spike.'),
      lateral:t('Mitral annülüste yeşil yol atriyum ile ventrikülü bağlar. Mor kateterin beyaz elektrotları lokal sinyali kaydeder.','The green pathway crosses the mitral annulus. White electrodes on the purple catheter record the local signal.'),
      his:t('His demeti turuncu. Yakınındaki sinyal His potansiyeli de olabilir. Kateter teması geçici yol bloğu yapabilir. İletim sistemi hasarı riski vardır.','Orange marks the His bundle. A nearby deflection may be His activity. Contact can transiently block the AP. The conduction system is at risk.'),
      high:t('Yüksek anterior giriş, mavi CS elektrotlarından uzakta. CS’de ayrı A ve V görülmesi bu yerleşimi düşündürebilir ancak tek başına lokalize etmez.','The high anterior insertion lies beyond the blue CS electrodes. Separated CS signals can suggest this location but cannot establish it.')
    };
    const reading={
      baseline:{
        ap:t('A’dan sonra keskin AP ve ardından ayrı lokal V görülür. AP adayını V’den ayırmak için ventriküler S2’yi deneyin.','A sharp AP candidate follows A and precedes a separate local V. Try ventricular S2 to separate them.'),
        v:t('Distal elektrot yolu ayrı kaydetmiyor. Sivri sinyal erken lokal V. Yüzeydeki hızlı QRS yükselişinden önce olması tek başına AP kanıtı değildir.','The distal electrode records early local V without a discrete AP. Preceding the steep QRS upstroke does not prove an AP potential.'),
        fusion:t('AP ile lokal V arası yalnızca 7 ms. İki sinyal üst üste biniyor. AP–V blok örneğinde hangisinin geride kaldığını izleyin.','AP and local V are only 7 ms apart and overlap. Try AP–V block to see which component remains.')
      }[signal],
      atrial:t('Atriyal S2 sonrası A korunur, yol girişinde blok oluşur. Preeksitasyon kaybolur. V normal iletimle geç gelir. A ile aday potansiyel arasındaki tam blok, ayrı bir V gösterilebildiğinde AP lehine güçlü bir bulgudur.','After atrial S2, A persists but pathway entry fails. Preexcitation disappears and V arrives late via normal conduction. Complete A–candidate block with a separate V supports AP origin.'),
      distal:b.spike===null?t('AP ayrı kaydedilmiyor. Erken sinyal geç V ile birlikte yer değiştirir.','No separate AP is recorded. The early signal moves with the delayed V.'):t('Yolun distalinde blok var. AP 94 ms’de kalır, lokal V 218 ms’ye gecikir. Ayrışma görünür, ancak bölünmüş atriyal sinyal de bu yanıtı taklit edebilir.','Distal block leaves AP at 94 ms while local V moves to 218 ms. A split atrial signal can mimic this response.'),
      ventricular:b.spike===null?t('Lokal V, S2 ile 79 ms’ye ilerler. Eski yerinde bağımsız bir potansiyel kalmaz.','Local V advances to 79 ms with S2. No independent potential remains at its former time.'):t('Bu örnekte S2 lokal V’yi 79 ms’ye ilerletir. A ve AP sabit kalır. V ile ayrışma görülür. Bu yanıt atriyal kökeni tek başına dışlamaz.','S2 advances local V to 79 ms without resetting A or AP in this example. Separation from V alone cannot exclude an atrial component.'),
      shift:t('Kateter ventriküle kaydı. A küçüldü, V büyüdü. Yüzeyde preeksitasyon sürüyor. Kayıt değişikliği yol bloğu anlamına gelmez.','The catheter moves toward the ventricle. A shrinks and V grows while preexcitation persists. A recording change alone cannot establish block.')
    };
    return siteNote[site]+' '+reading[mode];
  }
  function updateKent(){
    b=kentBeats[kent];
    q('.aps-wave').innerHTML=chart(b,kentBeats[0]);
    q('.aps-wave').classList.toggle('kent-rf',b.rf);
    q('.aps-answer').innerHTML=`<b>${kent+1}/4 · ${b.rf?'RF ON':'RF OFF'} · V 123 ms · Kent ${b.k??'—'} · A ${b.a??'—'} · <span class="kent-progress">VA ${b.blocked?'—':(b.a-b.v)+' ms'}</span></b><p>${kentText(kent,t)}</p>`;
    element.querySelectorAll('[data-kent]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===kent)));
    const svg=q('.aps-wave svg');
    if(b.a!==null)svg.insertAdjacentHTML('beforeend',`<path stroke="#ffe074" stroke-width="2" d="M${x(b.v)} 389v8H${x(b.a)}v-8"/><text fill="#ffe074" x="${x(b.a)+12}" y="401">VA ${b.a-b.v} ms</text>`);
  }
  function render(refocus=false){
    b=beat(signal,mode,site);
    const ref=beat(signal,b.retro?'ort':'baseline',site);
    const buttons=(ids,key,active)=>ids.map(id=>`<button data-${key}="${id}" aria-pressed="${id===active}">${t(...names[id])}</button>`).join('');
    q('h2').textContent=t('Aksesuar yol potansiyeli mi, erken lokal V mi?','Accessory pathway potential or early local V?');
    q('.aps-options').innerHTML=`<div>${buttons([...sites,'posterior'],'site',site)}</div><div>${quiz?'':buttons(signals,'signal',signal)}<button data-quiz>${quiz?t('Derse dön','End quiz'):t('Kendini sına','Test yourself')}</button></div><div>${buttons(maneuvers,'mode',mode)}</div>`;
    if(b.retro){
      q('.aps-options').innerHTML=`<div>${buttons([...sites,'posterior'],'site',site)}</div><div>${buttons(retroModes,'mode',mode)}</div>`;
    }
    q('.aps-options div').insertAdjacentHTML('beforeend',`<button data-mode="kent" aria-pressed="${mode==='kent'}">${t('Kent otomatisitesi · RF','Kent automaticity · RF')}</button>`);
    q('.aps-wave').classList.remove('kent-rf');
    q('.aps-wave').innerHTML=chart(b,ref);
    q('.aps-detail').innerHTML=quiz?'':`<b>${t('ABL distal · Sentetik bileşenler ve toplam sinyal (40–240 ms)','Distal ABL · Synthetic components and sum (40–240 ms)')}</b>${detail(b)}`;
    q('.aps-wave').onclick=e=>{
      const bounds=q('.aps-wave svg').getBoundingClientRect();
      ms=Math.max(0,Math.min(windowMs,Math.round(((e.clientX-bounds.left)*760/bounds.width-104)/2)));
      play(false);paint();
    };
    element.classList.toggle('aps-quiz',quiz);
    q('.aps-answer').innerHTML=quiz?`<b>${t('Referans ABL d sinyali nedir? Manevraları karşılaştırın.','Identify the reference ABL d signal. Compare maneuvers.')}</b><div>${buttons(signals,'answer',null)}</div>${feedback}`:
      `<b>${feedback}${t('Lokal V','Local V')} · ${ref.v} → ${b.v} ms &nbsp; | &nbsp; AP · ${b.spike??'—'} ${b.spike?'ms':''}</b><p>${explain()}</p>`;
    q('input').setAttribute('aria-label',t('Kayıt zamanı','Recording time'));
    q('.aps-note').innerHTML=t('Kayıtta bir ana tıklayarak durdurun. Kırmızı halka blok yerini gösterir. Sentetik kayıtlar lokal A’ya hizalıdır. En alt satır değişmeyen referanstır. Beyaz işaret QRS başlangıcıdır. ABL d/p distal/proksimal elektrotları gösterir. Elektrot konumları ve süreler temsilidir.','Click the strip to freeze a moment. Red ring marks block. Synthetic excerpts aligned on local A. Bottom row is the fixed reference. White tick marks QRS onset. ABL d/p denotes distal/proximal electrodes. Electrode positions and timing are illustrative.')+
      ' <a href="https://pubmed.ncbi.nlm.nih.gov/7551303/">Pacing</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8835724/">Para-Hisian</a> · '+
      ['2137512366753432041','1972590005181882854','1968569357107097792'].map((id,i)=>`<a href="https://x.com/BozorgiAli/status/${id}">Bozorgi ${i+1}</a>`).join(' · ');
    if(b.retro)q('.aps-note').firstChild.textContent=t('Sentetik V–A kayıtları. Referans ORT vurusudur. Zamanlar ms cinsindendir. ','Synthetic V–A excerpts. Reference is an ORT beat. Times in ms. ');
    if(mode==='kent'){
      q('h2').textContent=t('Kent otomatisitesi · RF sırasında VA neden kısalır?','Kent automaticity · Why does VA shorten during RF?');
      q('.aps-detail').innerHTML=kentOverview(t);
      q('.aps-note').innerHTML=t('Sentetik örnek. VA, ABL distal lokal V ile A arasında ölçülür. Alt satır RF öncesi referanstır. VA kısalması tek başına otomatisiteyi veya kalıcı başarıyı kanıtlamaz.',
        'Synthetic example. VA is measured between local V and A on distal ABL. Bottom row shows baseline. VA shortening alone cannot prove automaticity or durable success.')+
        ' <a href="https://pubmed.ncbi.nlm.nih.gov/17707531/">RF</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/11942599/">Kent</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC1586161/">VA</a>';
      updateKent();
    }
    q('details').innerHTML=caseLinks(t);
    draw=heart.select(site,b,lang,refocus);
    paint();
    play(playing);
  }
  element.onclick=e=>{
    const d=e.target.closest('button')?.dataset;
    if(!d)return;
    if('kent' in d){
      play(false);kent=+d.kent;updateKent();ms=b.k??135;paint();return;
    }
    if(d.mode==='kent'){
      site='posterior';mode='kent';quiz=false;kent=0;ms=0;
      playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
      render(true);return;
    }
    if('play' in d)return play(!playing);
    if(d.answer){
      if(d.answer!==signal){feedback=t('Tekrar deneyin. V ile birlikte kayan bileşeni arayın.','Try again. Look for the component that tracks V.');render();return;}
      quiz=false;feedback=t('Doğru. ','Correct. ');
    }else if('quiz' in d){
      quiz=!quiz;feedback='';mode='baseline';
      if(quiz)signal=signals[Math.floor(Math.random()*3)];
     }else if(d.site){
      site=d.site;
      quiz=false;
      mode=site==='posterior'?'ort':'baseline';
      if(site==='right')signal='v';
      if(site==='posteroseptal')signal='ap';
    }
    else if(d.mode)mode=d.mode;
    else if(d.signal)signal=d.signal;
    else return;
    if(!d.answer)feedback='';
    ms=playing?0:mode==="ventricular"?79:94;
    render(Boolean(d.site));
  };
  return {element,setActive(active,next){
    element.hidden=!active;
    if(!active&&!heart)return;
    if(!active){cancelAnimationFrame(frame);heart?.destroy();heart=null;element.replaceChildren();return;}
    if(heart&&lang===next)return;
    lang=next;
    if(!heart){
      element.innerHTML=`<h2 id="aps-title"></h2><div class="aps-options"></div>
      <div class="aps-controls"><button data-play></button><input type="range" min="0" max="320"><output></output><strong class="aps-phase"></strong></div>
      <div class="aps-grid"><div class="aps-heart"><svg viewBox="0 0 520 400" aria-labelledby="aps-title"></svg></div><div class="aps-wave"></div></div>
      <div class="aps-answer"></div><div class="aps-detail"></div><p class="aps-note"></p><details></details>`;
      heart=mountSignalHeart(q('svg'));
      q('input').oninput=e=>{play(false);ms=+e.target.value;paint();};
      playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
      render(true);
    }else render();
  }};
}
