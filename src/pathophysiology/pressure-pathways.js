import { baseline, pressures } from './pressure-model.js';
import atlas from './pressure-atlas.webp';

// Each viewport isolates one illustration from the transparent atlas.
function organ(x,y,width,height,viewBox) {
  return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${viewBox}" overflow="hidden" aria-hidden="true">
    <image href="${atlas}" width="1774" height="887"/>
  </svg>`;
}

function route(key,d,color) {
  return `<g stroke="${color}">
    <path d="${d}" opacity=".32" stroke-width="1.5"/>
    <path data-${key} d="${d}" stroke-width="4" stroke-dasharray="2 18"/>
  </g>`;
}

// Enlarged sensory endings in the adventitia, with a qualitative afferent recording.
function receptorDetail(t) {
  return `<div class="bp-receptors">
    <div>
      <strong>${t('Baroreseptörler','Baroreceptors')}</strong>
      <div>${t('Karotis sinüsü → IX (glossofaringeal)','Carotid sinus → IX (glossopharyngeal)')}</div>
      <div>${t('Aort kavsi → X (vagus)','Aortic arch → X (vagus)')}</div>
      <div>→ ${t('Medulla · Soliter traktus çekirdeği (NTS)','Medulla · Nucleus tractus solitarius (NTS)')}</div>
    </div>
    <div>
      <svg viewBox="0 0 310 98" aria-hidden="true" fill="none">
        <g data-stretch>
          <circle cx="50" cy="49" r="39" stroke="#e79573" stroke-width="8"/>
          <circle cx="50" cy="49" r="31" stroke="#b94848" stroke-width="11" fill="#681b2a"/>
          <circle cx="50" cy="49" r="25" stroke="#ffbc98" stroke-width="2"/>
          <g stroke="#ffe58c" stroke-width="2.6" stroke-linecap="round">
            <path d="M111 49H92Q87 16 62 10M92 49Q85 77 54 90M85 29L70 22M78 76L60 80M92 48L82 41M90 58L80 63"/>
            <path d="M73 14L58 17M74 81L64 91"/>
          </g>
        </g>
        <path d="M102 49H305" stroke="#ffe58c" opacity=".48"/>
        <path data-firing stroke="#ffe58c" stroke-width="1.8" stroke-linejoin="round"/>
        <text x="203" y="90">${t('Aferent uyarı','Afferent firing')}</text>
      </svg>
      <div data-stretch-label></div>
    </div>
  </div>`;
}

function endings(x,y,rotation) {
  return `<g transform="translate(${x} ${y}) rotate(${rotation})">
    <circle r="16" fill="#632019" fill-opacity=".44" stroke-width="1.2"/>
    <path d="M16 0H6Q-1 -11 -10 -10M6 0Q-1 11 -10 10M6 0H-9M-3 -7L-5 -13M-3 7L-5 13M-3 0L-8 -4M-3 0L-8 4"/>
  </g>`;
}

// Representative sites of action, not histological localizations.
const sites = {
  ace:[357,226,'ACE'], at1:[303,286,'AT₁'], calcium:[402,286,'Ca²⁺'],
  ncc:[668,192,'NCC'], heart:[149,265,'β₁'], kidney:[589,173,'β₁'], mr:[627,267,'MR']
};
const targets = [['ace'],['at1'],['calcium'],['ncc'],['heart','kidney'],['mr']];
export function pathwayMarkup(drug,lang) {
  const t=(a,b)=>lang==='en'?b:a;
  const mark=(id)=>{
    const [x,y,name]=sites[id];
    return `<g transform="translate(${x} ${y})" data-node="${id}" data-mode="block">
      <circle r="22" stroke="#ffdb82" stroke-width="3" fill="#932f34"/>
      <text y="5" font-size="15">${name}</text></g>`;
  };
  return `<div class="bp-live"><span>${t('Başlangıç','Baseline')} <b>120/80</b></span>
    <span>→ <b data-live></b> mmHg</span><span data-hr></span></div>
    <svg viewBox="0 0 720 405" role="img" aria-label="${t('Barorefleks ve RAAS etki bölgeleri','Baroreflex and RAAS target sites')}" fill="none" stroke-linecap="round">
    <defs>
      <linearGradient id="bp-tube" x2="0" y2="1">
        <stop stop-color="#ffba9e"/><stop offset=".12" stop-color="#bc5755"/><stop offset=".5" stop-color="#742b39"/>
        <stop offset=".87" stop-color="#b84b52"/><stop offset="1" stop-color="#f79480"/>
      </linearGradient>
      <linearGradient id="bp-blood" x2="0" y2="1">
        <stop stop-color="#420e22"/><stop offset=".5" stop-color="#962b39"/><stop offset="1" stop-color="#4a1125"/>
      </linearGradient>
      <radialGradient id="bp-cell"><stop stop-color="#a6292e"/><stop offset=".7" stop-color="#ff8772"/><stop offset="1" stop-color="#de4436"/></radialGradient>
      <clipPath id="bp-channel"><rect data-lumen x="251" y="298" width="217" height="30"/></clipPath>
    </defs>
    <g data-heart>${organ(12,30,210,342,'0 0 518 844')}</g>
    ${organ(285,12,158,154,'520 145 665 648')}
    ${organ(493,65,213,290,'1218 90 556 757')}
    <g data-node="pressure" stroke="#ffe58c" stroke-width="2">
      ${endings(146,60,-15)}${endings(126,125,0)}
    </g>
    <path d="M79 36H107L137 57M188 101L141 119M603 52L593 79M326 163L370 139" stroke="#d8ede7" stroke-width="1.2"/>
    <text x="79" y="27">${t('Karotis sinüsü','Carotid sinus')}</text>
    <text x="218" y="102">${t('Aort kavsi','Aortic arch')}</text>
    <text x="605" y="43">${t('Adrenal korteks','Adrenal cortex')}</text>
    <text x="302" y="181">${t('Beyin sapı','Brainstem')}</text>
    ${route('aff','M161 56C246 27 245 137 376 138M142 125Q241 119 376 138','#ffe58c')}
    ${route('sym','M376 140C340 212 242 179 157 260M380 141Q462 183 401 286M382 141Q507 106 589 173','#79e7d3')}
    ${route('raas','M589 173C555 235 461 225 357 226Q310 236 303 286M357 226C434 225 465 63 594 84M596 84Q734 158 627 267','#ffb668')}
    <text x="467" y="245">Renin</text>
    <text x="269" y="246">Ang II</text>
    <g aria-hidden="true">
      <rect x="251" y="278" width="217" height="70" rx="5" fill="url(#bp-tube)" stroke="#ffa992"/>
      <path d="M255 285H464M255 341H464" stroke="#ffd3a8" opacity=".55" stroke-width="2"/>
      <path d="M259 289H461M259 337H461" stroke="#75232f" stroke-width="3" stroke-dasharray="11 6"/>
      <g clip-path="url(#bp-channel)">
        <rect x="251" y="278" width="217" height="70" fill="url(#bp-blood)"/>
        <g data-cells fill="url(#bp-cell)">${Array.from({length:8},(_,i)=>`<ellipse rx="9" ry="5" cy="${308+10*(i%2)}"/>`).join('')}</g>
      </g>
      <path data-intima stroke="#ffc5a4" stroke-width="2"/>
    </g>
    <text x="360" y="376">${t('Direnç arteriyolü','Resistance arteriole')}</text>
    <text x="112" y="392">${t('Kalp','Heart')}</text>
    <text x="618" y="376">${t('Böbrek','Kidney')}</text>
    <g data-urine fill="#a2e8f7"><path d="M537 353q-12 18 0 18q12 0 0-18"/></g>
    ${(targets[drug]||[]).map(mark).join('')}
    </svg>
    <div class="bp-key">
      <span style="color:#ffe58c">${t('Baroreseptör uyarısı','Baroreceptor input')}</span>
      <span style="color:#79e7d3">${t('Sempatik yanıt','Sympathetic output')}</span>
      <span style="color:#ffb668">RAAS</span>
    </div>
    ${receptorDetail(t)}
    <p data-response></p>`;
}

export function animateOrgans(host,drug,lang,values) {
  const find=s=>host.querySelector(s);
  const cells=[...host.querySelectorAll('ellipse')];
  const t=(a,b)=>lang==='en'?b:a;
  const messages=[
    t('Basınç düşer. Karotis sinüsü ve aort kavsi daha az gerilir. Beyin sapına giden uyarılar seyrekleşir.','Pressure falls. Less stretch at the carotid sinus and aortic arch reduces firing to the brainstem.'),
    t('Barorefleks · Sempatik etkinlik artar, vagal etkinlik azalır. Kalp hızlanır ve arteriyol daralır.','Baroreflex · Sympathetic tone rises and vagal tone falls. The heart speeds up and the arteriole narrows.'),
    t('RAAS · Böbrekten renin salınır. Ang I, ACE ile Ang II’ye dönüşür. Ang II damarları daraltır ve adrenal bezden aldosteron salınımını artırır.','RAAS · The kidney releases renin. ACE converts Ang I into Ang II, which constricts vessels and stimulates adrenal aldosterone release.'),
    t('Aldosteron · Böbrekte sodyum ve su tutulumu artar. Venöz dönüş ve atım hacmi toparlanır.','Aldosterone · Renal sodium and water retention rise. Venous return and stroke volume recover.')
  ];
  let elapsed=0, last=0, raf, angle=0, frozen=false, visible=false;
  let firing=0, previous=0, signalTravel=0;
  const spikes=[];
  const manual=drug<0 && values.some((x,i)=>x!==baseline[i]);
  const draw=()=>{
    const sec=elapsed%16, step=Math.floor(sec/4);
    const reflex=drug<0&&!manual;
    const k=Math.min(1,elapsed/3);
    const mix=(a,b,f)=>a+(b-a)*f;
    const stops=[[70,70,19],[70,56,19],[84,56,20],[80,56,21],[70,70,19]];
    const state=values.map((x,i)=>reflex && i<3 ? mix(stops[step][i],stops[step+1][i],sec/4-step):mix(baseline[i],x,k));
    const {sys,dia,map}=pressures(state);
    find('[data-live]').textContent=sys+'/'+dia;
    find('[data-hr]').textContent=Math.round(state[0])+' /min';
    find('[data-response]').textContent=reflex ? messages[step] : t('Debi','Output')+' '+(state[0]*state[1]/1000).toFixed(2)+' L/min · '+t('Direnç','Resistance')+' '+state[2].toFixed(1)+' mmHg·min/L · '+t('Atım hacmi','Stroke volume')+' '+Math.round(state[1])+' mL';
    const pulse=Math.max(0,Math.sin(angle))**4;
    // Illustrative stretch and pulse-synchronous discharges, not measured firing rates.
    const stretch=Math.max(-1,Math.min(1,(map-93)/25));
    const radius=0.94+.09*stretch+.07*pulse;
    find('[data-stretch]').setAttribute('transform',`translate(50 49) scale(${radius}) translate(-50 -49)`);
    find('[data-stretch-label]').textContent= Math.abs(map-93)<3
      ? t('Duvar gerilimi ve uyarı sıklığı ≈ başlangıç','Stretch and firing near baseline')
      : map<93 ? t('Duvar gerilimi ↓ · Uyarı sıklığı ↓','Wall stretch ↓ · Firing rate ↓')
        : t('Duvar gerilimi ↑ · Uyarı sıklığı ↑','Wall stretch ↑ · Firing rate ↑');
    const drive=(1+.8*stretch)*(1.4+8*pulse);
    signalTravel+=(elapsed-previous)*(35+15*stretch);
    firing+=Math.min(.08,elapsed-previous)*drive;
    previous=elapsed;
    if(firing>=1){spikes.push(elapsed); firing%=1;}
    while(spikes.length && elapsed-spikes[0]>3) spikes.shift();
    find('[data-firing]').setAttribute('d',spikes.map(time=>
      `M${106+64*(elapsed-time)} 49l1 -34 2 43 2 -9`).join(' '));
    const scale=1-.045*pulse*state[1]/70;
    find('[data-heart]').setAttribute('transform',`translate(146 88) scale(${scale}) translate(-146 -88)`);
    const width=Math.min(54,Math.max(12,30+(19-state[2])*3+3*pulse));
    find('[data-lumen]').setAttribute('height',width);
    find('[data-lumen]').setAttribute('y',313-width/2);
    find('[data-intima]').setAttribute('d',`M251 ${313-width/2}H468M251 ${313+width/2}H468`);
    cells.forEach((e,i)=>e.setAttribute('cx',241+(i*30+elapsed*75)%237));
    for(const [key,active,speed] of [['aff',step===0,14],['sym',step===1,42],['raas',step>=2,28]]){
      const path=find('[data-'+key+']');
      path.style.strokeDashoffset=key==='aff' ? -signalTravel : -elapsed*speed;
      if(key==='aff') path.style.strokeDasharray='2 '+(19-10*stretch);
      path.style.opacity=reflex ? (active ? 1 : key==='aff' ? .65 : .2) : (key==='raas' && [0,1,4].includes(drug) ? .35 : .85);
    }
    const kidneyLoss=drug===3 || drug===5;

    find('[data-urine]').style.fill=kidneyLoss?'#fff2a9':'#a2e8f7';
    const drop=(elapsed*(kidneyLoss?1.7:.7))%1;
    find('[data-urine]').setAttribute('transform',`translate(0 ${drop*30})`);
    find('[data-urine]').style.opacity=(1-drop)*(reflex&&step===3 ? .2 : 1);
  };
  function tick(now){
    const dt=last?Math.min(.08,(now-last)/1000):0;
    last=now;
    elapsed+=dt;
    angle+=dt*2*Math.PI*(Number.parseInt(find('[data-hr]').textContent)||70)/60;
    draw();
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);
    last=0;
    if(visible&&!frozen)raf=requestAnimationFrame(tick);
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  observer.observe(host);
  draw();
  return {pause(value){frozen=value;if(value&&!elapsed){elapsed=3;draw();}sync();},destroy(){observer.disconnect();cancelAnimationFrame(raf);}};
}
