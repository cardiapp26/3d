import { baseline, pressures } from './pressure-model.js';
// Projected teaching anatomy. Targets indicate representative sites of action.
const sites = {
  ace:[288,170,'ACE'], at1:[343,277,'AT₁'], calcium:[279,277,'Ca²⁺'],
  ncc:[546,149,'NCC'], heart:[108,206,'β₁'], kidney:[471,180,'β₁'], mr:[525,220,'MR']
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
    <svg viewBox="0 0 620 350" aria-hidden="true" fill="none" stroke-linecap="round">
    <defs>
      <radialGradient id="bp-muscle" cx=".36" cy=".24" r=".8"><stop stop-color="#ffaba0"/><stop offset=".52" stop-color="#c95859"/><stop offset="1" stop-color="#742738"/></radialGradient>
      <linearGradient id="bp-tube" x2="0" y2="1"><stop stop-color="#962e39"/><stop offset=".34" stop-color="#ff9281"/><stop offset="1" stop-color="#a13740"/></linearGradient>
    </defs>
    <g stroke="#d46a62" stroke-width="15">
      <path d="M114 177C82 67 211 66 211 145V278H415" stroke-width="28"/>
      <path d="M210 197H495M139 100L127 51L105 31M127 51L145 25M167 95L170 54M196 109L216 74"/>
    </g>
    <path d="M112 164C89 77 202 69 207 143V260M227 194H476" stroke="#ffaaa1" stroke-width="5"/>
    <g data-node="pressure" stroke="#ffe58c" stroke-width="4"><circle cx="127" cy="51" r="10"/><circle cx="161" cy="95" r="9"/></g>
    <text x="67" y="65">${t('Karotis','Carotid')}</text>
    <g fill="#d69a8b" stroke="#ffceb3" stroke-width="2">
      <path d="M316 96L314 72C287 79 271 62 283 43Q285 25 307 24Q321 6 343 23Q368 19 374 42Q395 61 368 75L339 75L334 96Z"/>
      <path d="M306 25Q292 42 314 51L306 67M343 24Q326 34 338 54L331 69M369 44Q350 38 354 59" fill="none"/>
    </g>
    <text x="328" y="118">${t('Beyin sapı','Brainstem')}</text>
    <path data-aff d="M138 51Q220 5 312 83M171 95Q227 54 312 83" stroke="#ffe58c" stroke-width="3" stroke-dasharray="4 9"/>
    <path data-sym d="M317 86Q186 93 113 206M337 85Q428 84 469 180M337 85Q420 134 341 267" stroke="#79e7d3" stroke-width="3" stroke-dasharray="5 9"/>
    <g stroke="#75acc6" stroke-width="25"><path d="M65 119L69 201M107 194Q130 120 175 137"/></g>
    <g data-heart>
      <path d="M51 183C62 152 97 155 112 168Q138 123 165 173C202 184 206 245 182 277Q165 300 114 270C62 252 27 218 51 183Z" fill="url(#bp-muscle)" stroke="#f09983" stroke-width="2"/>
      <path d="M126 163Q143 184 153 223L179 274M146 205Q164 203 183 216M153 224L133 248M131 178Q75 183 62 215" stroke="#ffcd8f" stroke-width="4"/>
      <path d="M133 167Q145 182 159 222L183 264" stroke="#6a3855" stroke-width="3"/>
    </g>
    <text x="111" y="318">${t('Kalp','Heart')}</text>
    <path d="M485 180Q445 161 467 115Q487 76 538 95C609 115 600 263 533 279Q459 297 457 240Q454 213 485 208Z" fill="url(#bp-muscle)" stroke="#f6a18e" stroke-width="3"/>
    <path d="M480 96Q503 44 548 86Q517 81 480 96Z" fill="#ffc877"/>
    <path d="M480 136Q506 98 546 130Q581 173 547 243Q512 270 484 239L506 206L508 162Z" fill="#823043"/>
    <path d="M493 129L512 166L548 130M558 176L515 191L548 238M487 237L515 191L512 166M515 191Q484 193 483 278" stroke="#ffc295" stroke-width="8"/>
    <path d="M480 190Q496 143 532 151Q569 139 550 168L524 178V236" stroke="#ffeab7" stroke-width="4"/>
    <text x="520" y="49">${t('Adrenal bez','Adrenal gland')}</text>
    <text x="530" y="318">${t('Böbrek','Kidney')}</text>
    <path data-raas d="M471 180Q391 207 288 170Q313 236 343 277M288 170Q371 107 495 83M526 85Q591 114 525 220" stroke="#ffbc6d" stroke-dasharray="4 10" stroke-width="4"/>
    <text x="386" y="221">Ang II</text>
    <rect x="238" y="247" width="188" height="62" rx="18" fill="url(#bp-tube)"/>
    <rect data-lumen x="237" y="262" width="190" height="32" fill="#762136"/>
    <g data-cells fill="#ff9589">${Array.from({length:6},(_,i)=>`<ellipse rx="8" ry="4" cy="${275+6*(i%2)}"/>`).join('')}</g>
    <text x="332" y="333">${t('Arteriyol','Arteriole')}</text>
    <g data-urine fill="#a2e8f7"><path d="M483 283q-15 21 0 21q15 0 0-21"/></g>
    ${(targets[drug]||[]).map(mark).join('')}
    </svg>
    <div class="bp-key">${t('Sarı · Baroreseptörler　 Turkuaz · Sempatik sinyaller　 Turuncu · RAAS','Yellow · Baroreceptors　 Teal · Sympathetic signals　 Orange · RAAS')}</div>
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
  const manual=drug<0 && values.some((x,i)=>x!==baseline[i]);
  const draw=()=>{
    const sec=elapsed%16, step=Math.floor(sec/4);
    const reflex=drug<0&&!manual;
    const k=Math.min(1,elapsed/3);
    const mix=(a,b,f)=>a+(b-a)*f;
    const stops=[[70,70,19],[70,56,19],[84,56,20],[80,56,21],[70,70,19]];
    const state=values.map((x,i)=>reflex && i<3 ? mix(stops[step][i],stops[step+1][i],sec/4):mix(baseline[i],x,k));
    const {sys,dia}=pressures(state);
    find('[data-live]').textContent=sys+'/'+dia;
    find('[data-hr]').textContent=Math.round(state[0])+' /min';
    find('[data-response]').textContent=reflex ? messages[step] : t('Debi','Output')+' '+(state[0]*state[1]/1000).toFixed(2)+' L/min · '+t('Direnç','Resistance')+' '+state[2].toFixed(1)+' mmHg·min/L · '+t('Atım hacmi','Stroke volume')+' '+Math.round(state[1])+' mL';
    const pulse=Math.max(0,Math.sin(angle))**4;
    const scale=1-.09*pulse*state[1]/70;
    find('[data-heart]').setAttribute('transform',`translate(122 218) scale(${scale}) translate(-122 -218)`);
    const width=Math.max(12,30+(19-state[2])*3+3*pulse);
    find('[data-lumen]').setAttribute('height',width);
    find('[data-lumen]').setAttribute('y',278-width/2);
    cells.forEach((e,i)=>e.setAttribute('cx',246+(i*29+elapsed*75)%172));
    for(const [key,active,speed] of [['aff',step===0,14],['sym',step===1,42],['raas',step>=2,28]]){
      const path=find('[data-'+key+']');
      path.style.strokeDashoffset=-elapsed*speed;
      path.style.opacity=reflex ? active?1:.2 : key==='raas' && [0,1,4].includes(drug) ? .35 : .85;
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
