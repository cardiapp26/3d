// Illustrative paired pressures, not fitted patient data or a severity scale.
export function mountPulsePressure(root,t) {
  const cases = [
    [120,80,t('Normal','Normal'),t('Aort sistolde genişler. Diyastolde kapak kapanır ve aortun elastik geri çekilmesi ileri akımı sürdürür.','The aorta expands in systole. In diastole the valve closes and elastic recoil sustains forward flow.')],
    [160,50,t('Aort yetersizliği','Aortic regurgitation'),t('Kronik, kompanse aort yetersizliğinde sol ventrikül her sistolde geri dönen kanı da pompalar. Toplam atım hacmi artar ve sistolik basınç yükselir. Diyastolde kan hem çevreye hem de kapanamayan kapaktan ventriküle akar. Aort basıncı daha hızlı düşer.','In compensated chronic regurgitation the left ventricle also pumps the returning blood. Total stroke volume increases, raising systolic pressure. During diastole blood flows both to the periphery and back through the leaking valve, so aortic pressure falls faster.')],
    [160,75,t('Aort sertliği','Aortic stiffness'),t('Aynı atım hacminde sert aort daha az genişler. Basınç sistolde daha fazla yükselir. Diyastolde kapak kapalıdır, geri kaçış olmaz.','For the same stroke volume a stiff aorta expands less. Pressure rises more in systole. The valve closes in diastole without backflow.')],
    [150,80,t('Artmış atım hacmi','Increased stroke volume'),t('Dinamik egzersizde kasılma gücü ve atım hacmi artabilir. Sistolik basınç yükselirken çalışan kaslardaki damar genişlemesi diyastolik basıncı başlangıca yakın tutabilir.','During dynamic exercise stronger contraction can increase stroke volume. Systolic pressure rises while vasodilation in active muscle can keep diastolic pressure near baseline.')]
  ];
  const el=document.createElement('section');
  el.className='bp-wide bp-pulse';
  el.innerHTML=`<h3>${t('Nabız basıncı neden genişler?','Why does pulse pressure widen?')}</h3>
    <div class="bp-actions">${cases.map((v,i)=>`<button data-case="${i}">${v[2]}</button>`).join('')}</div>
    <div class="bp-read"><span>${t('Sistolik − diyastolik','Systolic − diastolic')}</span><b class="bp-number" data-difference></b></div>
    <div class="pp-stage">
    <svg viewBox="0 0 280 300" aria-hidden="true">
      <defs>
        <linearGradient id="pp-wall"><stop stop-color="#943249"/><stop offset=".4" stop-color="#fdab8c"/><stop offset="1" stop-color="#a6404d"/></linearGradient>
        <radialGradient id="pp-lv"><stop stop-color="#b43145"/><stop offset="1" stop-color="#56132b"/></radialGradient>
      </defs>
      <path data-chamber fill="url(#pp-lv)" stroke="url(#pp-wall)" stroke-width="18"/>
      <path data-valve fill="none" stroke="#ffe1b6" stroke-width="5" stroke-linecap="round"/>
      <path data-stream stroke-linecap="round" stroke-dasharray="3 14"/>
      <path data-tip/>
      <text x="22" y="46">${t('Aort','Aorta')}</text>
      <text x="12" y="139">${t('Kapak','Valve')}</text>
      <path d="M64 134L103 124" stroke="#ffdfab"/>
      <text x="140" y="263" text-anchor="middle">${t('Sol ventrikül','Left ventricle')}</text>
      <text data-direction x="140" y="290" text-anchor="middle"/>
    </svg>
    <svg viewBox="0 0 400 300" aria-hidden="true">
      <text x="12" y="24">mmHg</text>
      <text x="92" y="24">${t('Sistol','Systole')}</text><text x="219" y="24">${t('Diyastol','Diastole')}</text>
      <rect x="47" y="36" width="108" height="192" fill="#ffffff0d"/>
      ${[40,80,120,160].map(p=>`<text x="6" y="${282-p*1.35}">${p}</text><path d="M47 ${276-p*1.35}H347" stroke="#36565a"/>`).join('')}
      <path d="M155 36V228" stroke="#84a7a6" stroke-dasharray="3 5"/>
      <path data-normal fill="none" stroke="#c2d3d2" stroke-width="2" stroke-dasharray="6 4"/>
      <path data-wave fill="none" stroke="#78efd1" stroke-width="3"/>
      <path data-span stroke="#ffd581" stroke-width="2" fill="none"/>
      <text data-gap x="374" text-anchor="middle" style="fill:#ffd581"/>
      <path data-time stroke="#fff" opacity=".6"/><circle data-dot r="5" fill="#fff"/>
      <text x="47" y="258" style="fill:#c2d3d2">┄ 120/80</text>
      <text x="165" y="258" data-legend style="fill:#78efd1"/>
      <text x="47" y="287">${t('Bir kalp döngüsü · yavaş çekim','One cardiac cycle · slow motion')}</text>
    </svg></div>
    <div class="bp-actions"><button data-play></button><button data-at="0.16">${t('Sistol','Systole')}</button><button data-at="0.6">${t('Diyastol','Diastole')}</button></div>
    <p data-reason></p>
    <small>${t('Değerler ve akım temsili. Akut ağır aort yetersizliğinde nabız basıncı genişlemeyebilir.','Illustrative pressures and flow. Acute severe regurgitation may lack a wide pulse pressure.')}</small>
    <div class="bp-sources"><a href="https://pubmed.ncbi.nlm.nih.gov/9413349/">Hemodynamic changes of aortic regurgitation</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8029839/">Wide pulse pressure</a></div>`;
  root.append(el);
  const get=k=>el.querySelector('[data-'+k+']');
  let index=1, phase=.6, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame,last,visible=false;
  const y=p=>276-p*1.35;
  function pressure(i,u){
    const [sys,dia]=cases[i];
    const rate=i===1?1.7:.85;
    const v=(u-.16)/.84;
    const fraction=u<.16 ? Math.sin(u/.16*Math.PI/2)**2 :
      Math.expm1(rate*(1-v))/Math.expm1(rate);
    const notch=i===1?0:4*Math.exp(-(((u-.36)/.014)**2));
    return dia+(sys-dia)*fraction-notch;
  }
  const wave=i=>Array.from({length:301},(_,j)=>(j?'L':'M')+(47+j)+' '+y(pressure(i,j/300))).join('');
  get('normal').setAttribute('d',wave(0));
  function select(i){
    index=i;
    const [sys,dia,name,reason]=cases[i];
    el.querySelectorAll('[data-case]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    get('difference').textContent=sys+' − '+dia+' = '+(sys-dia)+' mmHg';
    get('legend').textContent='━ '+name;
    get('reason').textContent=reason;
    get('wave').setAttribute('d',wave(i));
    get('span').setAttribute('d',`M348 ${y(sys)}h10m-5 0V${y(dia)}m-5 0h10`);
    get('gap').setAttribute('y',y((sys+dia)/2)+5);
    get('gap').textContent=sys-dia;
  }
  function draw(){
    const eject=phase<.36, leak=!eject && index===1;
    const x=47+300*phase;
    get('time').setAttribute('d',`M${x} 36V228`);
    get('dot').setAttribute('cx',x);
    get('dot').setAttribute('cy',y(pressure(index,phase)));
    const fill=eject?1-phase/.36:(phase-.36)/.64;
    const size=52+fill*[20,36,20,30][index];
    const expansion=(pressure(index,phase)-cases[index][1])*[.25,.14,.035,.22][index];
    const left=107-expansion,right=173+expansion;
    get('chamber').setAttribute('d',`M${left} 9Q${left} 82 103 108Q110 135 ${140-size} 170C${108-size} 270 ${172+size} 270 ${140+size} 170Q170 135 177 108Q${right} 82 ${right} 9`);
    const gap=eject?27:leak?7:0;
    get('valve').setAttribute('d',`M104 123Q112 ${eject?108:134} ${140-gap} ${eject?92:115}M176 123Q168 ${eject?108:134} ${140+gap} ${eject?92:115}`);
    const color=leak?'#ffce72':'#83ffe1';
    const stream=get('stream');
    stream.setAttribute('d',eject?'M140 205V47':leak?'M140 52V195':'');
    stream.setAttribute('stroke',color);
    stream.setAttribute('stroke-width',leak?7:[9,16,9,13][index]);
    stream.setAttribute('stroke-dashoffset',-phase*550);
    get('tip').setAttribute('fill',color);
    get('tip').setAttribute('d',eject?'M127 49L140 28L153 49Z':leak?'M129 192L140 210L151 192Z':'');
    get('direction').textContent=eject?t('Sistol · ileri akım','Systole · forward flow'):leak?t('Diyastol · geri kaçış','Diastole · regurgitation'):t('Diyastol · kapak kapalı','Diastole · valve closed');
    get('direction').style.fill=color;
  }
  function tick(now){
    phase=(phase+Math.min(80,now-last)/4000)%1;
    last=now;
    draw();
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    get('play').textContent=playing?t('Duraklat','Pause'):t('Oynat','Play');
    draw();
    last=performance.now();
    if(visible && playing)frame=requestAnimationFrame(tick);
  }
  el.onclick=e=>{
    const d=e.target.dataset;
    if(d.case!=null)select(+d.case);
    else if(d.play!=null)playing=!playing;
    else if(d.at!=null){playing=false;phase=+d.at;}
    else return;
    sync();
  };
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  select(index);
  sync();
  observer.observe(el);
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
}
