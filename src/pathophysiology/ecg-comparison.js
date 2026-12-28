import {beat} from './mi-vector-model.js';
import './ecg-comparison.css';

const bell=(x,m,w)=>Math.exp(-.5*((x-m)/w)**2);
const path=(count,sample)=>Array.from({length:count+1},(_,j)=>(j?'L':'M')+j+' '+sample(j).toFixed(2)).join('');
const trace=(d,color='#15473f',width=2)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;
const ref=(href,title)=>`<a href="${href}">${title}</a>`;
const research='https://pubmed.ncbi.nlm.nih.gov/';
const acc='https://pmc.ncbi.nlm.nih.gov/articles/PMC10691881/';

function chest(t,index){
  const posterior=index===0;
  const chest=posterior?[-.14,-.24,-.17,-.04,0,0,.09,.13,.08]:[.15,.11,.01,-.05,-.13,-.19];
  const model={chest};
  const strips=chest.map((st,i)=>{
    const lead='V'+(i+1);
    const y=(j,acute)=>{
      const ms=j*4;
      const v=i<6?beat(model,lead,0,acute?2:0,ms):
        .1*bell(ms,112,19)+.53*bell(ms,268,10)-.12*bell(ms,294,8)+.17*bell(ms,498,45)
        +(acute?st*Math.max(0,Math.min(1,(ms-302)/18,(540-ms)/142)):0);
      return 83-50*v;
    };
    return `<svg viewBox="0 0 200 140" data-chest="${lead}">
      <path d="M0 83H200" stroke="#8c9997" stroke-dasharray="4"/>
      ${trace(path(200,j=>y(j,false)),'#a2adac',1.6)}
      ${trace(path(200,j=>y(j,true)))}
      <text x="6" y="19">${lead}</text>
      <text x="194" y="19" text-anchor="end" fill="${st<0?'#12558e':'#ab3c23'}">${st>0?'+':''}${st.toFixed(2)}</text>
      <circle cx="85" cy="${y(85,true)}" r="4" fill="#bb5817"/>
      <path class="ec-scan" d="M0 0V140" stroke="#1c9682"/></svg>`;
  });
  return {
    title:t('ST değişimi göğüs boyunca nasıl dağılıyor?','How does ST shift across the chest?'),
    tabs:[t('Posterior tutulum','Posterior involvement'),'Precordial swirl'],
    figure:`<div class="ec-chest">${strips.slice(0,6).join('')}</div>
      ${posterior?`<h4>${t('Sırttan ek kayıt · V7–V9','Additional posterior recording · V7–V9')}</h4><div class="ec-chest">${strips.slice(6).join('')}</div>`:''}
      <small>25 mm/s · 5 mm/mV · ST (mV) · ${t('Gri çizgi başlangıç kaydı','Grey baseline recording')}</small>
      <div class="ec-bars">${chest.map((v,j)=>`<div>V${j+1}<span style="--shift:${Math.abs(v)*180}px" class="${v<0?'negative':'positive'}"></span></div>`).join('')}</div>`,
    reason:posterior?t('En belirgin çökme V2’de. Arkadaki hasar vektörü ön göğüs elektrotlarından uzaklaşır. Bu örnekte sırttaki V7–V9 aynı değişimi yükselme olarak kaydeder.','Depression peaks in V2. The posterior injury vector points away from anterior electrodes. In this example V7–V9 record elevation over the back.'):
      t('V1–V2’deki yükselme V5–V6’ya doğru çökmeye dönüşüyor. Bu dar QRS’li, hipertrofisiz örüntü LAD tıkanmasıyla ilişkilendirilmiştir.','Elevation in V1–V2 gives way to depression in V5–V6. This narrow-QRS pattern without hypertrophy has been associated with LAD occlusion.'),
    note:posterior?t('V1–V3 çökmesi tek başına posterior enfarktüsü doğrulamaz. V7–V9 gerçek ek derivasyonlardır. V1–V3’ü ters çevirmekle aynı kayıt elde edilmez.','V1–V3 depression alone cannot confirm posterior infarction. V7–V9 are additional recordings, not mathematical inversions.'):
      t('Araştırma bulgusu. Duyarlılığı düşüktür. Tek başına damar tanısı koydurmaz ve yokluğu akut tıkanmayı dışlamaz.','Investigational finding with low sensitivity. It cannot establish the culprit vessel or exclude occlusion when absent.'),
    sources:ref(acc,'ACC · ACS')+' · '+ref(research+'40319770/','Precordial swirl · 2025')
  };
}

function serial(t,index){
  const amplitude=[0,.26,-.08][index];
  const rows=['II','III','aVF'].map((lead,i)=>{
    const curve=a=>path(440,j=>{
      const x=j-120;
      return 79-68*(.12*bell(x,-69,10)+[.78,.67,.725][i]*bell(x,0,7)-.09*bell(x,17,5)+a*bell(x,30,5)+.22*bell(x,133,26));
    });
    return `<svg viewBox="0 0 440 110"><rect x="137" width="27" height="110" fill="#fbd08c80"/>
      <text x="8" y="24">${lead}</text><path d="M0 79H440" stroke="#9baaa6"/>
      ${trace(curve(0),'#a8b4b4')}${trace(curve(amplitude))}
      <circle cx="150" cy="${79-68*amplitude}" r="4" fill="#b54824"/>
      ${index===1?'<path d="M190 25L155 53" stroke="#b54824" stroke-width="2"/><text x="194" y="27">N</text>':''}</svg>`;
  });
  return {
    title:t('Çentik QRS içinde mi, ST üzerinde mi?','Is the notch in the QRS or the ST segment?'),
    tabs:[t('Önceki kayıt','Prior recording'),t('Yeni çentik','New notch'),t('Kontrol EKG','Repeat ECG')],
    figure:`<div class="ec-serial">${rows.join('')}</div>`,
    reason:[t('Önceki kayıtta QRS sonunu inceleyin. Turuncu alan üç derivasyonda aynı zaman aralığını işaretliyor.','Inspect the terminal QRS. Orange marks the same time window in each lead.'),
      t('Yeni pozitif çentik QRS’nin sonunda, T dalgasından önce beliriyor. Öne sürülen mekanizma iskemik bölgenin geç aktivasyonudur.','A new positive deflection appears at the end of QRS before the T wave. Delayed activation of ischemic tissue is a proposed mechanism.'),
      t('Bu örnekte çentik küçülerek s dalgasına dönüştü. Önceki ve sonraki kayıtları aynı bölgede karşılaştırın.','The notch has evolved into a small s wave. Compare the same region across recordings.')][index],
    note:t('N dalgası bazı NSTEMI serilerinde LCx lezyonlarıyla ilişkilendirilmiştir. Her çentik N dalgası değildir. Bağımsız bir STEMI ölçütü değildir.','An N wave has been linked to LCx lesions in some NSTEMI cohorts. Not every notch is an N wave. It is not a standalone STEMI criterion.'),
    sources:ref(research+'21663984/','Delayed activation · NSTEMI')+' · '+ref('https://doi.org/10.1088/1361-6579/acddc8','ECG · NSTEMI')
  };
}

const pr=[160,240,280,null,160];
function wenckebach(t,index){
  const x=i=>75+120*i;
  const signal=path(670,j=>104-pr.reduce((sum,d,i)=>{
    const a=j-x(i),v=a-.15*(d??0);
    return sum+13*bell(a,0,2.8)+(d===null?0:60*bell(v,0,1.6)-14*bell(v,3.2,1.2)+17*bell(v,36,7));
  },0));
  const ladder=pr.map((d,i)=>{
    const end=x(i)+.15*(d??170);
    return `<text x="${x(i)}" y="22" text-anchor="middle">${d===null?t('Blok','Block'):d+' ms'}</text>
      <path d="M${x(i)} 124V157L${end} ${d===null?195:226}${d===null?'':'v24'}" fill="none" stroke="${i===index?'#ffca71':'#99d9ce'}" stroke-width="3"/>
      ${d===null?`<path d="M${end-7} 188l14 14m0 -14l-14 14" stroke="#ff9075" stroke-width="4"/>`:''}`;
  }).join('');
  return {
    title:t('Wenckebach · Hangi P iletilmedi?','Wenckebach · Which P was blocked?'),
    tabs:pr.map((d,i)=>'P'+(i+1)),
    figure:`<svg class="ec-ladder" viewBox="0 0 670 270">
      <rect width="670" height="124" fill="#fff8f1"/><rect x="${x(index)-16}" width="104" height="270" fill="#f5bf6a44"/>
      <path d="M0 104H670" stroke="#bbb"/>${trace(signal)}
      <path d="M40 157H661M40 226H661" stroke="#749b98"/>${ladder}
      <g fill="white"><text x="8" y="149">A</text><text x="8" y="197">AV</text><text x="8" y="249">V</text></g></svg>
      <small>${t('A · Atriyum / AV · İleti / V · Ventrikül. P–P aralığı 800 ms.','A · Atrium / AV · Conduction / V · Ventricle. P–P interval 800 ms.')}</small>`,
    reason:[t('İlk P ventriküle iletilir.','The first P conducts.'),t('AV iletimi gecikir. PR 80 ms uzar.','AV conduction slows. PR lengthens by 80 ms.'),t('PR 40 ms daha uzar. Artış küçüldüğü için R–R kısalır.','PR increases another 40 ms. The smaller increment shortens R–R.'),t('P zamanında gelir ama onu QRS izlemez.','P arrives on time but no QRS follows.'),t('Duraklamadan sonra iletim toparlanır. PR yeniden 160 ms olur.','Conduction recovers after the pause. PR returns to 160 ms.')][index],
    note:t('Klasik 4:3 Mobitz I örneği. Alt çizimde yatay uzaklık iletim süresini gösterir. Gerçek atımlarda PR artışları değişebilir.','Classic 4:3 Mobitz I example. Horizontal delay represents conduction time. Actual PR increments vary.'),
    sources:ref('https://www.ncbi.nlm.nih.gov/books/NBK482359/','Second-degree AV block')
  };
}

function mount({container,lang},lesson){
  const root=document.createElement('section');
  root.className='mi-view ec-study';
  container.append(root);
  const t=(tr,en)=>lang==='en'?en:tr;
  let index=0,visible=false,timer,hidden=false;
  let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function render(){
    clearTimeout(timer);
    const {title,tabs,reason,figure,note,sources}=lesson(t,index);
    root.classList.toggle('ec-paused',!playing);
    root.innerHTML=`<h3>${title}</h3><div class="mi-buttons">
      <button data-play>${playing?t('Duraklat','Pause'):t('Oynat','Play')}</button>
      ${tabs.map((tab,j)=>`<button data-step="${j}" aria-pressed="${index===j}">${tab}</button>`).join('')}
      <button data-cover>${hidden?t('Açıklamayı göster','Reveal explanation'):t('Açıklamayı gizle','Hide explanation')}</button></div>
      ${figure}<p class="mi-reason" ${hidden?'hidden':''}>${reason}</p>
      <p>${note}</p><small>${t('Eğitim simülasyonu · ','Teaching simulation · ')}${sources}</small>`;
    if(visible&&playing)timer=setTimeout(()=>{index=(index+1)%tabs.length;render();},lesson===wenckebach?2600:6500);
  }
  root.onclick=e=>{
    const d=e.target.dataset;
    if(d.step!=null){index=+d.step;playing=false;}
    else if(d.play!=null)playing=!playing;
    else if(d.cover!=null){hidden=!hidden;playing=false;}
    else return;
    render();
    root.querySelector(d.step!=null?`[data-step="${index}"]`:d.play!=null?'[data-play]':'[data-cover]').focus({preventScroll:true});
  };
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;render();});
  render();observer.observe(root);
  return {updateLanguage(next){lang=next;render();},destroy(){observer.disconnect();clearTimeout(timer);root.remove();}};
}
export const createSerialQrs=opts=>mount(opts,serial);
export const createChestComparison=opts=>mount(opts,chest);
export const createWenckebach=opts=>mount(opts,wenckebach);
