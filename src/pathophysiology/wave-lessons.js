import { leads, vectorLesson } from './lead-vectors.js';
import {mountPacHeart} from './atrial-heart.js';
// Educational waveforms, normalized amplitudes. No clinical localization classifier.
const curve=(x,y,f,n)=>Array.from({length:n+1},(_,j)=>(j?'L':'M')+(x+j)+' '+(y-f(j/n)).toFixed(2)).join('');
const g=(p,m,w)=>Math.exp(-.5*((p-m)/w)**2);
function lesson({container,lang},kind){
  const pac=kind==='pac',root=document.createElement('section');
  root.className='mi-view wave-lesson';
  container.append(root);
  const t=(tr,en)=>lang==='en'?en:tr;
  let index=0,run=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,timer;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sites=['raa','rspv','septum','ripv','lspv','lipv','laa','crista','csos'];
  let atlas,draw,vectors,frame,last,ms=reduced?48:0;
  const host=document.createElement('div');
  host.className='mi-atlas';
  function paint(){
    draw(ms);
    vectors(ms);
    const u=Math.min(1,ms/110);
    root.querySelector('[data-wave]').setAttribute('transform',`translate(${180+100*u} 0)`);
    root.querySelector('[data-pac-progress]').setAttribute('width',100*u);
    root.querySelector('.pac-time .pac-cursor').setAttribute('transform',`translate(${351.25+ms*.25} 0)`);
    root.querySelector('[data-ms]').textContent=Math.round(ms)+' ms';
    root.querySelector('input').value=ms;
  }
  function tick(now){
    if(!host.querySelector('[data-turning]')&&!host.querySelector('.rl-stage:not([data-ready])')){
      ms=(ms+Math.min(now-last,80)/32)%160;
      paint();
    }
    last=now;
    frame=requestAnimationFrame(tick);
  }
  function render(){
    const choices=pac?[t('Sağ atriyal apendiks','Right atrial appendage'),t('Sağ üst pulmoner ven','Right superior pulmonary vein'),t('Septal odak','Septal focus'),
      t('Sağ alt pulmoner ven','Right inferior pulmonary vein'),
      t('Sol üst pulmoner ven','Left superior pulmonary vein'),
      t('Sol alt pulmoner ven','Left inferior pulmonary vein'),
      t('Sol atriyal apendiks','Left atrial appendage'),'Crista terminalis',
      t('Koroner sinüs ostiumu','Coronary sinus ostium')]:
      [t('Yüksek R','Tall R'),t('ST çökmesi','ST depression'),t('Asimetrik T','Asymmetric T'),t('Bazale dönüş','Return to baseline')];
    const text=pac?[
      t('Sağ atriyal apendiksten çıkan uyarı V1’den uzaklaşır. Bu örnekte P′, V1’de negatifken V3–V6 boyunca giderek pozitifleşir.','Activation from the right atrial appendage moves away from V1. Here P′ is negative in V1 and becomes progressively positive across V3–V6.'),
      t('Arkadan öne doğru aktivasyon V1’de pozitif P′ oluşturabilir. Sinüs P dalgasının iki fazlı görünümüyle karşılaştırın.','Posterior to anterior activation can produce an upright P′ in V1. Compare the biphasic sinus P wave.'),
      t('Septuma yakın bir odakta V1’de önce negatif sonra pozitif P′ görülebilir. Sağ ve sol septal odaklar benzer görünebilir.','A septal focus can show a negative then positive P′ in V1. Right and left septal sites can look similar.'),
      t('I ve V1 pozitif. Bu örnekte aşağı yönlü bileşen daha küçük olduğu için II, III ve aVF sağ üst vene göre daha düşük.','I and V1 are upright. Less downward activation here gives smaller inferior waves than in the right superior vein example.'),
      t('Sağa ve öne yayılım I’de küçük negatif, V1’de pozitif P′ oluşturuyor. II ve V1’deki çift tepeye bakın.','Rightward and anterior spread gives a small negative I and upright V1. Look for two peaks in II and V1.'),
      t('V1 pozitif ve çentikli. II, III ve aVF bu örnekte sol üst vene göre daha küçük. Üst ve alt ven örüntüleri örtüşebilir.','V1 is upright and notched. Inferior waves here are smaller than in the left superior example. Superior and inferior patterns overlap.'),
      t('Uyarı soldan sağa ilerlerken I ve aVL belirgin negatif, V1 pozitif. Sol pulmoner venlerle karşılaştırın.','Left-to-right spread produces strongly negative I and aVL with upright V1. Compare the left pulmonary veins.'),
      t('Crista terminalisin üst kısmı sinüs düğümüne yakın olduğundan P′ sinüs P’sine benzeyebilir. I ve II pozitif, V1 iki fazlı.','The upper crista lies near the sinus node. P′ can resemble sinus P with upright I and II and biphasic V1.'),
      t('Aşağıdan yukarıya yayılım II, III ve aVF’de derin negatif P′ oluşturur. aVR pozitif. V1 iki fazlı, V3–V6 negatif.','Upward activation gives deeply negative inferior waves and positive aVR. V1 is biphasic and V3–V6 are negative.')
    ]:[
      t('Sol ventrikül hipertrofisinde lateral derivasyonlarda R voltajı artabilir. Yüksek voltaj tek başına tanı koydurmaz.','Left ventricular hypertrophy can increase lateral R voltage. Voltage alone is not diagnostic.'),
      t('Değişen aktivasyon ve repolarizasyon nedeniyle ST, baskın R’ye ters yönde aşağı eğimli ve kavisli olabilir.','Altered activation and repolarization can give a curved downsloping ST segment opposite the dominant R.'),
      t('Negatif T dalgasında iniş yavaş, bazale dönüş daha diktir. Her iki eğimi karşılaştırın.','The inverted T descends gradually and returns more steeply. Compare both slopes.'),
      t('T dalgasının sonunda kısa bir pozitif taşma görülebilir. Bu özellik her kayıtta bulunmaz.','A small terminal positive overshoot may appear. It is not obligatory.')
    ];
    root.innerHTML=`<h3>${pac?t('Atriyal erken vuru · P′ nereden geliyor?','Premature atrial beat · Where does P′ originate?'):t('V5–V6 · Sol ventrikül hipertrofisinde strain','V5–V6 · Left ventricular hypertrophy with strain')}</h3>
    <div class="mi-buttons"><button data-play>${run?t('Duraklat','Pause'):t('Oynat','Play')}</button>${choices.map((v,i)=>`<button data-index="${i}" aria-pressed="${i===index}">${v}</button>`).join('')}</div>
    <p class="mi-reason">${text[index]}</p>
    ${pac?atrial(sites[index])+`<label class="pac-control">P′ <input type="range" min="0" max="160" step="1"><b data-ms></b></label>
    <small>${t('Sarı · Uyarı cephesi / Kırmızı · Yeni uyarılmış atriyum','Yellow · Wavefront / Red · Recently activated atrium')}</small><div data-vectors></div>`+timing(t,sites[index]):strain(index)}
    <p>${pac?t('Solda sinüs P, sağda erken P′. Yalnızca atriyal dalgalar büyütülmüştür. P′ önceki T içinde gizlenebilir. P′ örnekleri temsili olup 110 ms’ye ölçeklenmiştir. Morfoloji odağı kesinleştirmez.','Sinus P on the left, premature P′ on the right. Only atrial waves are magnified. P′ may be buried in the preceding T. Illustrative P′ waves are scaled to 110 ms. Morphology cannot prove the origin.'):t('Gri çizgi karşılaştırma örneğidir. Strain ile akut iskemi birlikte bulunabilir. Bu çizim akut koroner sendromu dışlamaz.','Grey is a comparison trace. Strain and acute ischemia may coexist. This illustration cannot exclude acute coronary syndrome.')}</p>
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/${pac?'PMC4356716':'PMC8101826'}/">${pac?'P wave morphology · Focal AT':'ECG · LVH'}</a>${pac?' · <a href="https://pubmed.ncbi.nlm.nih.gov/15862424/">CS ostium · Kistler et al.</a>':''}`;
    if(pac){
      const selected = root.querySelector('.mi-buttons [aria-pressed=true]');
      const strip = selected.parentElement;
      if (strip.scrollWidth > strip.clientWidth) {
        strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
      }
      root.querySelector('.wave-grid').prepend(host);
      if(!atlas){
        host.innerHTML='<strong id="pac-site"></strong><svg viewBox="0 0 520 400" aria-labelledby="pac-site"></svg>';
        atlas=mountPacHeart(host.querySelector('svg'),{
          art:()=>`<g transform="translate(55 0) scale(1.25)">${flatMap(index,t)}</g>`,
          animator:()=>()=>{}
        });
      }
      host.querySelector('strong').textContent=choices[index];
      host.dataset.pacSite=sites[index];
      draw=atlas.select(sites[index],sites[index]==='septum'?'Septum':sites[index].toUpperCase(),lang);
      vectors=vectorLesson(root.querySelector('[data-vectors]'),{
        lang,width:110,signals:leads.map((_,j)=>k=>sample(sites[index],j,k/110)),
        atlas,initial:'P′',seek
      });
      paint();
    }
    root.classList.toggle('stopped',!run);
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if(pac){
      if(run&&visible){last=performance.now();frame=requestAnimationFrame(tick);}
      return;
    }
    if(run&&visible)timer=setTimeout(()=>{index=(index+1)%4;render();},6000);
  }
  root.oninput=e=>{
    if(pac&&e.target.matches('.pac-control input'))seek(+e.target.value);
  };
  function seek(value){
    run=false;ms=value;schedule();paint();
    root.querySelector('[data-play]').textContent=t('Oynat','Play');
  };
  root.onclick=e=>{
    if(e.target.dataset.play!=null){
      run=!run;
      if(pac){e.target.textContent=run?t('Duraklat','Pause'):t('Oynat','Play');schedule();return;}
    }
    else if(e.target.dataset.index!=null){run=pac&&!reduced;ms=reduced?48:0;index=+e.target.dataset.index;}
    else return;
    render();
  };
  const obs=new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule();});
  render();obs.observe(root);
  return {updateLanguage(next){lang=next;render();},destroy(){atlas?.destroy();cancelAnimationFrame(frame);clearTimeout(timer);obs.disconnect();root.remove();}};
}
export const createPacView=opts=>lesson(opts,'pac');
export const createStrainView=opts=>lesson(opts,'strain');

function flatMap(i,t){
  const [x,y]=[[103,181],[146,85],[150,143],[147,109],[228,81],[245,144],[238,158],[83,124],[137,186]][i];
  return `<g fill="white" text-anchor="middle">
  <ellipse cx="165" cy="152" rx="149" ry="126" fill="none" stroke="#668f90" stroke-width="6"/>
  <text x="165" y="48">${t('Omurga','Spine')}</text>
  <path d="M148 84Q162 120 191 112L228 81M210 133L245 144" stroke="#dc8e89" stroke-width="17" fill="none"/>
  <ellipse cx="193" cy="127" rx="51" ry="39" fill="#b95660"/><ellipse cx="115" cy="150" rx="40" ry="51" fill="#397b9b"/>
  <text x="110" y="146">RA</text><text x="192" y="130">LA</text>
  <path d="M${x} ${y}L${[196,121,190,122,121,119,99,199,185][i]} ${[124,198,180,182,193,169,142,192,92][i]}" stroke="#ffe987" stroke-width="4" class="wave-flow"/>
  <circle cx="${x}" cy="${y}" r="7" fill="#ffcc64" stroke="white"/>
  ${[[125,274],[178,278],[225,267],[268,243],[298,210],[313,167]].map(([a,b],j)=>`<circle cx="${a}" cy="${b}" r="6" fill="#74e6ca"/><text x="${a}" y="${b+23}">V${j+1}</text>`).join('')}</g>`;
}
// Relative amplitudes in I, II and V1–V6. Derive the other limb leads at each sample.
const profiles={
  sinus:[9,15,0,12,13,14,14,14],
  raa:[10,13,-16,-8,4,10,14,17],
  rspv:[9,18,17,18,17,16,14,13],
  septum:[4,6,0,0,8,10,13,14],
  ripv:[7,9,15,16,15,14,12,11],
  lspv:[-2,16,17,16,15,14,11,9],
  lipv:[-3,7,15,14,13,12,9,7],
  laa:[-13,6,16,14,11,7,3,1],
  crista:[11,16,0,10,12,13,14,15],
  csos:[3,-17,0,-6,-10,-12,-14,-15]
};

function sample(site,j,p){
  const [a,b,...chest]=profiles[site];
  const peak=g(p,.5,.14);
  const split=g(p,.36,.09)+.9*g(p,.63,.1);
  const leftPV=site==='lspv'||site==='lipv';
  const I=a*peak,II=b*(leftPV?split:peak);
  if(j<6)return [I,II,II-I,-(I+II)/2,I-II/2,II-I/2][j];
  if(j===6&&(site==='sinus'||site==='crista'))
    return 15*g(p,.41,.09)-(site==='sinus'?11:7)*g(p,.61,.09);
  if((site==='septum'&&j<=7)||(site==='csos'&&j===6))
    return -16*g(p,.38,.08)+14*g(p,.61,.1);
  return chest[j-6]*(leftPV&&j===6?split:peak);
}
function atrial(site){
  return `<div class="wave-grid"><svg viewBox="0 0 640 320">
  <defs><clipPath id="pac-progress"><rect data-pac-progress x="180" y="26" height="290"/></clipPath></defs>
  <path data-wave d="M0 26V310 M320 26V310" stroke="#cb8614" stroke-width="1.6"/>
  ${[0,320].map(x=>`<text x="${x+74}" y="20">P</text><text x="${x+224}" y="20">P′</text>`).join('')}
  ${leads.map((lead,j)=>{
    const base=51+j%6*47;
    const sinus=p=>sample('sinus',j,p);
    const ectopic=p=>sample(site,j,p);
    return `<g data-lead="${lead}" transform="translate(${j<6?0:320} 0)"><text y="${base-5}">${lead}</text><path d="M34 ${base}H310" stroke="#abc4bd"/><path d="${curve(40,base,sinus,100)}" stroke="#697e83" fill="none" stroke-width="3"/><path d="${curve(180,base,ectopic,100)}" stroke="#dfc7bf" stroke-width="2" fill="none"/><path clip-path="url(#pac-progress)" d="${curve(180,base,ectopic,100)}" stroke="#a73332" stroke-width="3" fill="none"/></g>`;
  }).join('')}</svg></div>`;
}
function strain(i){
  const [x,w]=[[116,58],[174,102],[276,96],[372,48]][i];
  return `<svg viewBox="0 0 540 330" class="strain-trace">
  <rect x="${x}" width="${w}" height="330" fill="#ffc56866"/>
  ${[110,271].map((y,j)=>{
    const qrs=p=>10*g(p,.102,.023)-9*g(p,.24,.01)+(90-j*8)*g(p,.269,.009)-12*g(p,.295,.009);
    const rep=p=>p<.31?0:-12*Math.min(1,(p-.31)/.04)*Math.min(1,Math.max(0,(.69-p)/.065))-28*g(p,.606,p<.606?.083:.034)+6*g(p,.703,.017);
    return `<text x="12" y="${y-66}">V${j+5}</text><path d="M0 ${y}H540" stroke="#849a9a" stroke-dasharray="4 4"/><path d="${curve(12,y,p=>qrs(p)*.6+21*g(p,.56,.06),510)}" stroke="#99abab" fill="none" stroke-width="2"/><path d="${curve(12,y,p=>qrs(p)+rep(p),510)}" fill="none" stroke="#13483d" stroke-width="3"/>`;
  }).join('')}</svg>`;
}

// Two sinus activations 800 ms apart, followed by a PAC at 500 ms.
function timing(t,site){
  return `<svg class="pac-time" viewBox="0 0 500 114">
    <path d="M12 67H488" stroke="#a9bbb5"/>
    <path d="${curve(10,67,x=>sample("sinus",1,(480*x-16.25)/27.5)+sample("sinus",1,(480*x-216.25)/27.5)+sample(site,1,(480*x-341.25)/27.5),480)}" stroke="#115e53" fill="none" stroke-width="3"/>
    <path d="M440 33V81M365 88V92H440V80" stroke="#a34234" stroke-dasharray="4 2" fill="none" stroke-width="2"/>
    <text x="12" y="52">II</text><text x="40" y="33">P</text><text x="240" y="33">P</text><text x="358" y="36" fill="#9f291b">P′</text>
    <text x="440" y="24">${t('Beklenen P','Expected P')}</text>
    <text x="140" y="89">800 ms</text><text x="300" y="89">500 ms</text>
    <text x="403" y="110">${t('300 ms erken','300 ms early')}</text>
    <path class="pac-cursor" d="M0 39V76" stroke="#d0832b" stroke-width="3"/>
  </svg>`;
}
