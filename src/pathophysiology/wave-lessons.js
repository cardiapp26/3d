// Educational waveforms, normalized amplitudes. No clinical localization classifier.
const curve=(x,y,f,n)=>Array.from({length:n+1},(_,j)=>(j?'L':'M')+(x+j)+' '+(y-f(j/n)).toFixed(2)).join('');
const g=(p,m,w)=>Math.exp(-.5*((p-m)/w)**2);
function lesson({container,lang},kind){
  const pac=kind==='pac',root=document.createElement('section');
  root.className='mi-view wave-lesson';
  container.append(root);
  const t=(tr,en)=>lang==='en'?en:tr;
  let index=0,run=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,timer;
  function render(){
    const choices=pac?[t('Sağ atriyal apendiks','Right atrial appendage'),t('Sağ üst pulmoner ven','Right superior pulmonary vein'),t('Septal odak','Septal focus')]:
      [t('Yüksek R','Tall R'),t('ST çökmesi','ST depression'),t('Asimetrik T','Asymmetric T'),t('Bazale dönüş','Return to baseline')];
    const text=pac?[
      t('Sağ atriyal apendiksten çıkan uyarı V1’den uzaklaşır. Bu örnekte P′, V1’de negatifken V3–V6 boyunca giderek pozitifleşir.','Activation from the right atrial appendage moves away from V1. Here P′ is negative in V1 and becomes progressively positive across V3–V6.'),
      t('Arkadan öne doğru aktivasyon V1’de pozitif P′ oluşturabilir. Sinüs P dalgasının iki fazlı görünümüyle karşılaştırın.','Posterior to anterior activation can produce an upright P′ in V1. Compare the biphasic sinus P wave.'),
      t('Septuma yakın bir odakta V1’de önce negatif sonra pozitif P′ görülebilir. Sağ ve sol septal odaklar benzer görünebilir.','A septal focus can show a negative then positive P′ in V1. Right and left septal sites can look similar.')
    ]:[
      t('Sol ventrikül hipertrofisinde lateral derivasyonlarda R voltajı artabilir. Yüksek voltaj tek başına tanı koydurmaz.','Left ventricular hypertrophy can increase lateral R voltage. Voltage alone is not diagnostic.'),
      t('Değişen aktivasyon ve repolarizasyon nedeniyle ST, baskın R’ye ters yönde aşağı eğimli ve kavisli olabilir.','Altered activation and repolarization can give a curved downsloping ST segment opposite the dominant R.'),
      t('Negatif T dalgasında iniş yavaş, bazale dönüş daha diktir. Her iki eğimi karşılaştırın.','The inverted T descends gradually and returns more steeply. Compare both slopes.'),
      t('T dalgasının sonunda kısa bir pozitif taşma görülebilir. Bu özellik her kayıtta bulunmaz.','A small terminal positive overshoot may appear. It is not obligatory.')
    ];
    root.innerHTML=`<h3>${pac?t('Atriyal erken vuru · P′ nereden geliyor?','Premature atrial beat · Where does P′ originate?'):t('V5–V6 · Sol ventrikül hipertrofisinde strain','V5–V6 · Left ventricular hypertrophy with strain')}</h3>
    <div class="mi-buttons"><button data-play>${run?t('Duraklat','Pause'):t('Oynat','Play')}</button>${choices.map((v,i)=>`<button data-index="${i}" aria-pressed="${i===index}">${v}</button>`).join('')}</div>
    <p class="mi-reason">${text[index]}</p>
    ${pac?atrial(index,t)+timing(t):strain(index)}
    <p>${pac?t('Baş tarafından görünüm · Ön göğüs aşağıda. Solda sinüs P, sağda erken P′. Yalnızca atriyal dalgalar büyütülmüştür. P′ önceki T içinde gizlenebilir. Morfoloji odağı kesinleştirmez.','View from the head · Anterior chest below. Sinus P on the left, premature P′ on the right. Only atrial waves are magnified. P′ may be buried in the preceding T. Morphology cannot prove the origin.'):t('Gri çizgi karşılaştırma örneğidir. Strain ile akut iskemi birlikte bulunabilir. Bu çizim akut koroner sendromu dışlamaz.','Grey is a comparison trace. Strain and acute ischemia may coexist. This illustration cannot exclude acute coronary syndrome.')}</p>
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/${pac?'PMC4356716':'PMC8101826'}/">${pac?'P wave morphology · Focal AT':'ECG · LVH'}</a>`;
    root.classList.toggle('stopped',!run);
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    if(run&&visible)timer=setTimeout(()=>{index=(index+1)%(pac?3:4);render();},6000);
  }
  root.onclick=e=>{
    if(e.target.dataset.play!=null)run=!run;
    else if(e.target.dataset.index!=null){run=false;index=+e.target.dataset.index;}
    else return;
    render();
  };
  const obs=new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule();});
  render();obs.observe(root);
  return {updateLanguage(next){lang=next;render();},destroy(){clearTimeout(timer);obs.disconnect();root.remove();}};
}
export const createPacView=opts=>lesson(opts,'pac');
export const createStrainView=opts=>lesson(opts,'strain');

function atrial(i,t){
  const [x,y]=[[103,181],[146,85],[150,143]][i];
  return `<div class="wave-grid"><svg viewBox="0 0 330 320" style="background:#113437;border-radius:14px;fill:white;text-anchor:middle">
  <ellipse cx="165" cy="152" rx="149" ry="126" fill="none" stroke="#668f90" stroke-width="6"/>
  <text x="165" y="48">${t('Omurga','Spine')}</text>
  <path d="M148 84Q162 120 191 112L228 81M210 133L245 144" stroke="#dc8e89" stroke-width="17" fill="none"/>
  <ellipse cx="193" cy="127" rx="51" ry="39" fill="#b95660"/><ellipse cx="115" cy="150" rx="40" ry="51" fill="#397b9b"/>
  <text x="110" y="146">RA</text><text x="192" y="130">LA</text>
  <path d="M${x} ${y}L${[196,121,190][i]} ${[124,198,180][i]}" stroke="#ffe987" stroke-width="4" class="wave-flow"/>
  <circle cx="${x}" cy="${y}" r="7" fill="#ffcc64" stroke="white"/>
  ${[[125,274],[178,278],[225,267],[268,243],[298,210],[313,167]].map(([a,b],j)=>`<circle cx="${a}" cy="${b}" r="6" fill="#74e6ca"/><text x="${a}" y="${b+23}">V${j+1}</text>`).join('')}</svg>
  <svg viewBox="0 0 315 320"><text x="74" y="20">P</text><text x="224" y="20">P′</text>
  ${Array.from({length:6},(_,j)=>{
    const base=51+j*47;
    const sinus=p=>j===0?15*g(p,.41,.09)-11*g(p,.61,.09):14*g(p,.5,.13);
    const ectopic=p=>i===2&&j<2?-16*g(p,.38,.08)+14*g(p,.61,.1):[[-16,-8,4,10,14,17],[17,18,17,16,14,13],[0,0,8,10,13,14]][i][j]*g(p,.5,.14);
    return `<text x="1" y="${base-5}">V${j+1}</text><path d="M30 ${base}H310" stroke="#abc4bd"/><path d="${curve(33,base,sinus,100)}" stroke="#697e83" fill="none" stroke-width="3"/><path d="${curve(180,base,ectopic,100)}" stroke="#a73332" stroke-width="3" fill="none"/>`;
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
function timing(t){
  return `<svg class="pac-time" viewBox="0 0 500 114">
    <path d="M12 67H488" stroke="#a9bbb5"/>
    <path d="${curve(10,67,x=>22*g(x,.0625,.013)+22*g(x,.47917,.013)+16*g(x,.73958,.017),480)}" stroke="#115e53" fill="none" stroke-width="3"/>
    <path d="M440 33V81M365 80V92H440V80" stroke="#a34234" stroke-dasharray="4 2" fill="none" stroke-width="2"/>
    <text x="40" y="33">P</text><text x="240" y="33">P</text><text x="358" y="36" fill="#9f291b">P′</text>
    <text x="440" y="24">${t('Beklenen P','Expected P')}</text>
    <text x="140" y="89">800 ms</text><text x="300" y="89">500 ms</text>
    <text x="403" y="110">${t('300 ms erken','300 ms early')}</text>
    <path class="mi-cursor" d="M0 39V76" stroke="#d0832b" stroke-width="3"/>
  </svg>`;
}
