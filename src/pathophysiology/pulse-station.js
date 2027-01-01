import arm from './cuff-arm.webp';
import './pulse-station.css';

// Dimensionless contours. Time is a fraction of one beat. Amplitude is relative
// to a normal pulse, not arterial pressure or a calibrated peripheral recording.
const normal=[[0,0],[.16,1],[.34,.56],[.39,.39],[.44,.46],[1,0]];
const patterns=[
  ['regular','Normal nabız','Normal pulse',
    'Düzenli aralıklar ve benzer güçte atımlar. Hızlı yükselişi daha yavaş bir iniş izler. Küçük dikrotik çentik ikinci bir kalp atımı değildir.',
    'Even spacing and similar strength. A brisk upstroke gives way to a slower decline. The small dicrotic notch belongs to the same beat.'],
  ['tardus','Parvus et tardus','Parvus et tardus',
    'Küçük ve geç tepe. İleri aort darlığında sol ventrikülün boşalması uzayabilir. Gecikmiş yükseliş en iyi karotiste değerlendirilir.',
    'Small, late peak. Severe aortic stenosis can prolong ventricular ejection. The delayed upstroke is best assessed at the carotid.',
    [[0,0],[.36,.49],[.49,.26],[.54,.28],[1,0]]],
  ['collapsing','Sıçrayıcı nabız','Collapsing pulse',
    'Hızla yükselir ve çöker. Kronik aort yetersizliğinde artan toplam atım hacmi ve diyastolik geri kaçış bu nabzı oluşturabilir.',
    'A forceful rise followed by rapid collapse. Increased total stroke volume and diastolic runoff can produce this pattern in chronic aortic regurgitation.',
    [[0,0],[.1,1.42],[.29,.35],[.39,.12],[.55,.05],[1,0]]],
  ['bisferiens','Pulsus bisferiens','Pulsus bisferiens',
    'İki tepe de aort kapağı kapanmadan önce oluşur. Karotiste belirgin olabilir. Aort yetersizliği veya obstrüktif hipertrofik kardiyomiyopatide görülebilir.',
    'Both peaks precede aortic valve closure. Often clearer at the carotid, this pattern can occur in aortic regurgitation or obstructive hypertrophic cardiomyopathy.',
    [[0,0],[.1,1.18],[.19,.57],[.3,1.08],[.39,.35],[.46,.38],[1,0]]],
  ['dicrotic','Dikrotik nabız','Dicrotic pulse',
    'İlk tepe sistolde, ikinci belirgin dalga kapak kapandıktan sonra diyastoldedir. Düşük debili durumlarda görülebilir.',
    'The first peak is systolic. A prominent second wave follows valve closure in diastole. This can occur in low-output states.',
    [[0,0],[.16,.83],[.39,.17],[.55,.62],[1,0]]],
  ['alternans','Pulsus alternans','Pulsus alternans',
    'Zaman aralıkları eşitken güçlü ve zayıf atımlar birbirini izler. Sol ventrikül sistolik işlev bozukluğunda atım hacmi dönüşümlü değişebilir.',
    'Strong and weak pulses alternate at equal intervals. Stroke volume can alternate in severe left ventricular systolic dysfunction.'],
  ['bigeminy','Bigemine nabız','Bigeminal pulse',
    'Erken ve zayıf bir atımı daha uzun bir ara izler. Alternanstan farklı olarak aralıklar kısa ve uzun şeklinde değişir. Bazı erken atımlar bilekte hissedilmeyebilir.',
    'An early weak beat is followed by a longer pause. Unlike alternans, the intervals alternate short and long. Some premature beats may be missed at the wrist.'],
  ['irregular','Düzensiz nabız','Irregularly irregular pulse',
    'Aralıklar ve nabız gücü öngörülemez biçimde değişir. Atriyal fibrilasyonda doluş süresi atımdan atıma değişir. Ritim tanısı için EKG gerekir.',
    'Intervals and strength vary without a repeating pair. In atrial fibrillation, filling time varies between beats. Rhythm diagnosis requires an ECG.'],
  ['respiratory','Pulsus paradoksus','Pulsus paradoxus',
    'İnspiryumda nabız zayıflar, ekspiryumda güçlenir. Sakin spontan solunumda sistolik basınç düşüşü 10 mmHg’yi aşar. Tamponadda septum hareketini Kan basıncı bölümünde inceleyin.',
    'The pulse weakens with inspiration and recovers on expiration. Systolic pressure falls by more than 10 mmHg during quiet spontaneous inspiration. See Blood pressure for septal motion in tamponade.']
];

function mount({container,lang},[id,tr,en,explanation,english,points=normal]){
  const t=(a,b)=>lang==='en'?b:a;
  const lengths=id==='irregular'?[.62,1.37,.84,.58,1.19,1.02,.76,1.62]:
    Array.from({length:8},(_,i)=>id==='bigeminy'?(i%2?1.35:.65):1);
  const beats=[];
  let start=0;
  lengths.forEach((duration,i)=>{
    let strength=1;
    if(id==='irregular')strength=[1.12,.42,1.16,.68,.4,.92,.83,.61][i];
    if(id==='respiratory')strength=[1,.86,.66,.49,.49,.66,.86,1][i];
    if(id==='alternans'||id==='bigeminy')strength=i%2 ? .42 : 1.04;
    beats.push({start,duration,strength});
    start+=duration;
  });
  const width=beats.length;
  const beatAt=u=>beats.find(b=>u<b.start+b.duration)||beats.at(-1);
  function sample(u){
    const b=beatAt(u);
    const f=(u-b.start)/Math.min(1,b.duration);
    if(f>=1)return 0;
    // Continuous diastolic runoff without spurious intermediate shoulders.
    if(points===normal && f>=.44)return .46*b.strength*Math.expm1(3*(1-f))/Math.expm1(3*.56);
    const j=points.findIndex(([at])=>at>f);
    const [a,p]=points[j-1], [z,q]=points[j];
    const k=(f-a)/(z-a);
    return b.strength*(p+(q-p)*k*k*(3-2*k));
  }
  const x=u=>18+604*u/width, y=v=>187-100*v;
  const trace=Array.from({length:1201},(_,i)=>{
    const u=width*i/1200;
    return (i?'L':'M')+x(u).toFixed(2)+' '+y(sample(u)).toFixed(2);
  }).join('');
  const panel=document.createElement('section');
  panel.className='pulse-demo';
  container.append(panel);
  let time=0, speed=1, running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame,last,visible=false;
  const get=name=>panel.querySelector('[data-'+name+']');
  const phases=[
    [.08,'Hızlı yükseliş','Upstroke','Sol ventrikül aortaya kan pompalar. Arter duvarı gerilir. Bileğe ulaşan basınç dalgası radyal arteri genişletir.','Left ventricular ejection stretches the aorta. The pressure wave reaches the wrist and distends the radial artery.'],
    [.16,'Sistolik tepe','Systolic peak','Basınç en yüksek düzeye ulaşır. Tepeyi atım hacmi, arterlerin esnekliği ve geri yansıyan dalgalar şekillendirir. Ejeksiyon yavaşlayınca basınç düşmeye başlar.','Pressure peaks. Stroke volume, arterial compliance and reflected waves shape this peak. Pressure begins to fall as ejection slows.'],
    [.39,'Dikrotik çentik','Dicrotic notch','Ejeksiyon biterken aort kökünde kısa süreli ters akım ve aort kapağının kapanması keskin bir çentik oluşturur. Dalga bileğe ilerlerken çentik gecikir ve yumuşar.','Brief flow reversal and aortic valve closure produce an incisura at the aortic root as ejection ends. The notch is delayed and smoothed on its way to the wrist.'],
    [.44,'Dikrotik dalga','Dicrotic wave','Çentikten sonraki küçük yükselişi arterlerin elastik geri yaylanması ve yansıyan dalgalar şekillendirir. Aynı atımın erken diyastolik bölümüdür.','Elastic recoil and reflected waves shape the small rise after the notch. It belongs to early diastole of the same beat.'],
    [.71,'Diyastolik iniş','Diastolic decay','Aort kapağı kapalıyken gerilmiş arterler kanı küçük damarlara doğru itmeye devam eder. Basınç giderek düşer. Düşüş hızını damar direnci ve arteriyel esneklik belirler.','With the aortic valve closed, stretched arteries continue driving blood into smaller vessels. Pressure falls at a rate determined by peripheral resistance and arterial compliance.']
  ];
  let selectedPhase=2;
  function detail(){
    const path=Array.from({length:401},(_,i)=> (i?'L':'M')+(20+i*1.3)+' '+(172-130*sample(i/400)).toFixed(2)).join('');
    return `<h4>${t('Tek atımın şeklini ne belirler?','What shapes a single beat?')}</h4>
      <div class="pulse-screen"><svg viewBox="0 0 560 200" aria-hidden="true">
      <path d="M20 172H540" stroke="#719996"/><path d="${path}" stroke="#83f5cf" stroke-width="3" fill="none"/>
      ${phases.map(([f],i)=>{
        const x=20+520*f,y=172-130*sample(f),a=x+[27,0,-28,24,0][i],b=y+[0,-25,30,-34,-35][i];
        return `<path d="M${x} ${y}L${a} ${b}" stroke="#ffd384"/><circle cx="${x}" cy="${y}" r="4" fill="#ffd384"/><text x="${a}" y="${b+6}" text-anchor="middle" stroke="#123337" paint-order="stroke" stroke-width="6">${i+1}</text>`;
      }).join('')}
      <circle data-zoom r="8" fill="#ffe0a2" stroke="#102f34" stroke-width="2"/></svg></div>
      <div class="pulse-controls">${phases.map((v,i)=>`<button data-phase="${i}">${i+1} · ${t(v[1],v[2])}</button>`).join('')}</div>
      <p data-reason aria-live="polite"></p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7614613/">VascAgeNet · ${t('Nabız dalgası analizi','Pulse wave analysis')}</a><br>`;
  }
  function explain(){
    const v=phases[selectedPhase];
    panel.querySelectorAll('[data-phase]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selectedPhase)));
    get('reason').textContent=t(v[3],v[4]);
  }
  function render(){
    const double=id==='bisferiens'||id==='dicrotic';
    const resp=id==='respiratory';
    panel.innerHTML=`<h3>${t(tr,en)}</h3>
      <p>${t(explanation,english)}</p>
      <div class="pulse-screen">
        <svg viewBox="0 0 640 216" aria-hidden="true">
          <defs><linearGradient id="pulse-area" x2="0" y2="1"><stop stop-color="#62f7cc" stop-opacity=".35"/><stop offset="1" stop-color="#62f7cc" stop-opacity="0"/></linearGradient></defs>
          <image href="${arm}" x="-527" y="-122" width="992" height="496"/>
          <circle cx="169" cy="111" r="12" fill="#ffd47f" opacity=".48" data-ring/>
          <circle cx="169" cy="111" r="5" fill="#fff9df"/>
          <path d="M169 102V42H75" stroke="#ffdf98" fill="none" stroke-width="2"/>
          <text x="20" y="29">${t('Radiyal nabız','Radial pulse')}</text>
          <circle cx="550" cy="106" r="65" fill="#0b262d" stroke="#3f6768"/>
          <circle cx="550" cy="106" r="31" fill="#9e3240" stroke="#f9a580" stroke-width="10" data-radius/>
          <text x="550" y="199" text-anchor="middle">${t('Arter kesiti','Artery section')}</text>
        </svg>
        <svg viewBox="0 0 640 225" aria-hidden="true">
          ${resp?`<rect width="302" height="180" x="18" y="10" fill="#6999d42b"/><text x="95" y="30">${t('İnspiryum','Inspiration')}</text><text x="401" y="30">${t('Ekspiryum','Expiration')}</text>`:
            `<text x="18" y="28">${t('Göreli genlik','Relative amplitude')}</text>`}
          ${beats.map(({start},i)=>`<path d="M${x(start)} 40V193" stroke="#476668"/><text x="${x(start)+4}" y="214">${i+1}</text>
          ${double?`<path d="M${x(start+.39)} 40V187" stroke="#ffcf79" stroke-width="2" stroke-dasharray="4 3"/>`:''}`).join('')}
          <path d="M18 187H622" stroke="#769998"/>
          <path d="${trace}L622 187H18Z" fill="url(#pulse-area)"/>
          <path d="${trace}" stroke="#83f5cf" fill="none" stroke-width="3"/>
          <path data-sweep stroke="#fff" opacity=".65"/>
          <circle data-point r="6" fill="#ffe0a2"/>
        </svg>
        <div>${double?t('Sarı kesikli çizgi · Aort kapağının kapanışı','Yellow dashes · Aortic valve closure'):t('1–8 · Ardışık nabızlar','1–8 · Consecutive pulses')}</div>
      </div>
      <div class="pulse-controls"><button data-toggle></button><button data-next>${t('Sonraki tepe','Next peak')}</button>
      ${[.25,.5,1].map(v=>`<button data-rate="${v}" aria-pressed="${v===speed}">${v}×</button>`).join('')}</div>
      <label>${t('Dalga üzerinde ilerle','Scrub the waveform')}<input data-scrub type="range" min="0" max="8" step=".001"></label>
      ${id==='regular'?detail():''}
      <small>${t('Öğretim modeli. Damar hareketi büyütülmüştür. Dalga biçimi ölçüm yerine göre değişir.','Teaching model with exaggerated vessel motion. Contours vary by recording site.')}</small>
      <p><a href="https://www.ncbi.nlm.nih.gov/books/NBK278/">Clinical Methods · Pulse</a> · <a href="https://www.ncbi.nlm.nih.gov/books/NBK563208/">Pulsus Bisferiens</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7539677/">ESC</a></p>`;
    if(id==='regular')explain();
    get('scrub').oninput=e=>{time=+e.target.value;running=false;sync();};
    sync();
  }
  function draw(){
    const amplitude=sample(time);
    if(id==='regular'){
      get('zoom').setAttribute('cx',20+520*(time===width?1:time%1));
      get('zoom').setAttribute('cy',172-130*amplitude);
    }
    get('point').setAttribute('cx',x(time));
    get('point').setAttribute('cy',y(amplitude));
    get('sweep').setAttribute('d',`M${x(time)} 37V191`);
    get('radius').setAttribute('r',26+amplitude*19);
    get('ring').setAttribute('r',9+amplitude*23);
    get('scrub').value=time;
  }
  function tick(now){
    // The first frame can carry a timestamp from before sync(): never step back past zero.
    time=(time+Math.max(0,Math.min(80,now-last))*speed/800)%width;
    last=now;
    draw();
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    get('toggle').textContent=running?t('Duraklat','Pause'):t('Oynat','Play');
    draw();
    last=performance.now();
    if(visible&&running)frame=requestAnimationFrame(tick);
  }
  const peaks=beats.flatMap(b=>points.slice(1,-1).filter(([at,v],i)=>
    v>points[i][1] && v>points[i+2][1] && (at<.39||id==='dicrotic')
  ).map(([at])=>b.start+at*Math.min(1,b.duration)));
  panel.onclick=e=>{
    const d=e.target.dataset;
    if(d.toggle!=null)running=!running;
    else if(d.phase!=null){
      selectedPhase=+d.phase;
      time=Math.min(width-1,Math.floor(time))+phases[selectedPhase][0];
      running=false;
      explain();
    }
    else if(d.next!=null){time=peaks.find(v=>v>time+.001)??peaks[0];running=false;}
    else if(d.rate){speed=+d.rate;panel.querySelectorAll('[data-rate]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.rate===speed)));}
    else return;
    sync();
  };
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  render();
  observer.observe(panel);
  return {updateLanguage(next){lang=next;render();},destroy(){observer.disconnect();cancelAnimationFrame(frame);panel.remove();}};
}
export const pulseTopics=patterns.map(pattern=>[...pattern.slice(0,3),opts=>mount(opts,pattern)]);
