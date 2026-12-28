import { mountPulsePressure } from './pulse-pressure.js';
import { mountParadox } from './pulsus-paradoxus.js';
import armUrl from './cuff-arm.webp';
import { pathwayMarkup, animateOrgans } from './pressure-pathways.js';
import { baseline, pressures, phaseAt, pulse, soundSamples } from './pressure-model.js';
import { agents } from './pressure-drugs.js';

const clamp = x => Math.max(0,Math.min(1,x));
const phases = [
  ['Sessiz · Arter kapalı','I · İlk net vuruş','II · Üfürüm benzeri ses','III · Belirgin vuruş','IV · Boğuk ses','V · Ses kayboldu'],
  ['Silent · Artery closed','I · First clear taps','II · Swishing','III · Distinct taps','IV · Muffled taps','V · Sounds disappear']
];
const controls = [
  ['Kalp hızı','Heart rate',55,100,1,'/min'],
  ['Atım hacmi','Stroke volume',55,85,1,'mL'],
  ['Sistemik direnç','Systemic resistance',15,24,.5,'mmHg·min/L'],
  ['Arteriyel uyum','Arterial compliance',1,2.5,.05,'mL/mmHg']
];

export function createPressureLab({container,lang}) {
  const root = document.createElement('section');
  root.className='bp-lab';
  container.append(root);
  const tr=(a,b)=>lang==='en'?b:a;
  const $=s=>root.querySelector(s);
  let values=[...baseline], bp=pressures(values), cuff=100, drug=-1;
  let audio, audible=false, running=false, beat=0, last=0, raf, visible=true, struck=false, flash=0;
  const arm=new Image();
  arm.src=armUrl;
  const buffers=[];
  let organs, stopPulse;
  let frozen=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function motion() {
    organs?.pause(frozen);
    $('[data-pathways]').classList.toggle('bp-frozen',frozen);
    $('[data-motion-bp]').textContent=frozen?tr('Akışı oynat','Play flow'):tr('Akışı duraklat','Pause flow');
  }
  function sound(n) {
    if (!audible || audio?.state!=='running') return;
    if (!buffers[n]) {
      const data=soundSamples(n,audio.sampleRate);
      buffers[n]=audio.createBuffer(1,data.length,audio.sampleRate);
      buffers[n].copyToChannel(data,0);
    }
    const source=audio.createBufferSource();
    source.buffer=buffers[n];
    source.connect(audio.destination);
    source.start();
  }

  function render() {
    stopPulse?.();
    root.innerHTML=`
      <section class="bp-sim">
        <div class="bp-actions"><button data-auto></button><button data-sound></button>
          <button data-reset>${tr('Sıfırla','Reset')}</button></div>
        <div class="bp-read"><div>${tr('Manşet','Cuff')} <b data-cuff></b> mmHg</div><strong data-phase></strong></div>
        <canvas width="1200" height="1090" role="img" aria-label="${tr('Manşet altındaki brakiyal arter ve basınç eğrisi','Brachial artery under the cuff and pressure trace')}"></canvas>
        <label>${tr('Manşet basıncı','Cuff pressure')} · mmHg<input data-slider type="range" min="0" step="1"></label>
        <div class="bp-actions">${['> SKB','I','II','III','IV','V'].map((x,i)=>`<button data-jump="${i}">${!i?tr('Kapalı','Closed'):x}</button>`).join('')}</div>
        <p data-explain></p>
        <small>${tr('Manşet yaklaşık 2 mmHg/sn iner. Sesler sentetiktir. II–IV sınırları temsili, I ve V eşikleri idealize edilmiştir.','Cuff falls about 2 mmHg/s. Sounds are synthesized. Phases II–IV are illustrative and I/V thresholds idealized.')}</small>
      </section>
      <section class="bp-model"><h3>${tr('Basıncı ne belirler?', 'What sets pressure?')}</h3>
        <div class="bp-number" data-bp></div><div data-stats></div>
        ${controls.map(([a,b,min,max,step,unit],i)=>`<label>${tr(a,b)} <b data-val="${i}"></b> ${unit}<input type="range" min="${min}" max="${max}" step="${step}" data-param="${i}"></label>`).join('')}
        <p>${tr('Debi = hız × atım hacmi. Ortalama arter basıncı (OAB) ≈ debi × direnç. Nabız basıncı ≈ atım hacmi / arteriyel uyum.','Output = rate × stroke volume. Mean arterial pressure (MAP) ≈ output × resistance. Pulse pressure ≈ stroke volume / arterial compliance.')}</p>
        <small>${tr('Uyumu azaltın. Aynı debide sert arter daha az genişler, sistolik ve diyastolik basınç farkı artar.','Reduce compliance. At fixed output a stiff artery expands less, widening pulse pressure.')}</small>
      </section>
      <section class="bp-wide bp-regulation"><h3>${tr('Basınç düşünce vücut nasıl yanıt verir?', 'How does the body respond to falling pressure?')}</h3>
        <div class="bp-columns">
          <div><b>${tr('Saniyeler · Barorefleks','Seconds · Baroreflex')}</b><p>${tr('Karotis sinüsü ve aort kavsi daha az gerilir → beyin sapına uyarı azalır → sempatik etkinlik artar, vagal etkinlik azalır. Kalp hızlanır, kasılma artar. Venler ve arteriyoller daralır. Basınç yükselince yanıt tersine döner.','Less stretch in the carotid sinus and aortic arch reduces brainstem input. Sympathetic activity rises and vagal tone falls. Rate and contractility rise, veins and arterioles constrict. Rising pressure reverses this response.')}</p></div>
          <div><b>${tr('Dakikalar · RAAS ve ADH','Minutes · RAAS and ADH')}</b><p>${tr('Böbrek perfüzyonu düşünce renin artar → anjiyotensin II damarları daraltır ve aldosteronu artırır. Aldosteron sodyum tutar. Belirgin hacim kaybında ADH suyun geri emilimini artırır.','Reduced renal perfusion stimulates renin. Angiotensin II constricts vessels and stimulates aldosterone, retaining sodium. With substantial volume loss, ADH increases water reabsorption.')}</p></div>
          <div><b>${tr('Saatler ve günler · Hacim','Hours to days · Volume')}</b><p>${tr('Sodyum ve su tutulumu → venöz dönüş ve dolum artar → atım hacmi artabilir. Basınç yükseldiğinde böbreğin sodyum atılımı artar. Atriyum gerilince ANP de sodyum atılımını destekler.','Sodium and water retention increase venous return and filling, which can increase stroke volume. Higher pressure promotes renal sodium loss. Atrial stretch releases ANP, also promoting sodium excretion.')}</p></div>
        </div>
      </section>
      <section class="bp-wide bp-organs"><h3>${tr('Kalp, damar ve böbrek · Barorefleks ve RAAS', 'Heart, vessels and kidneys · Baroreflex and RAAS')}</h3>
        <div class="bp-actions">${agents.map((a,i)=>`<button data-drug="${i}">${tr(a[0],a[1])}</button>`).join('')}</div>
        <div class="bp-flow-tools"><button data-drug="-1">${tr('İlaçsız karşılaştır','Without drug')}</button>
          <button data-motion-bp></button></div>
        <div data-target-summary aria-live="polite"></div>
        <small>${tr('İlaçsız döngüde basınç düşüşü ve toparlanmayı izleyin. İlaç seçildiğinde kırmızı halkalar hedefleri gösterir. Süreler ve değerler örnektir.',
          'Watch pressure fall and recover without medication. Choose a drug to see its targets in red. Timing and values are illustrative.')}</small>
        <div data-pathways></div>
        <div data-effect aria-live="polite"></div>
        <small>${tr('Her seçim başlangıç değerlerinden tek bir değişkeni örnek olarak azaltır. Refleksler otomatik uygulanmaz. Sağ atriyum basıncı ihmal edilir. İlaç dozu, etki büyüklüğü veya hasta yanıtı tahmin edilmez.','Each selection lowers one variable from baseline for illustration. Reflexes are not applied automatically. Right atrial pressure is omitted. This does not predict dosing, drug potency or patient response.')}</small>
        <p class="bp-sources"><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11409525/">AHA · ${tr('Ölçüm','Measurement')}</a> · <a href="https://doi.org/10.1126/sciadv.adi4252">Korotkoff</a> · <a href="https://www.ncbi.nlm.nih.gov/books/NBK538172/">${tr('Barorefleks','Baroreflex')}</a> · <a href="https://www.ncbi.nlm.nih.gov/books/NBK556056/">Renin</a> · <a href="https://www.ncbi.nlm.nih.gov/books/NBK538509/">${tr('Regülasyon','Regulation')}</a> · <a href="https://www.ncbi.nlm.nih.gov/books/NBK554579/">${tr('İlaçlar','Drugs')}</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8099365/">${tr('Ödem','Edema')}</a></p>
      </section>`;
    root.prepend($('[data-pathways]').closest('section'));
    const wide=mountPulsePressure(root,tr);
    const narrow=mountPulsePressure(root,tr,true);
    const paradox=mountParadox(root,tr);
    stopPulse=()=>{wide();narrow();paradox();};
    $('canvas').getContext('2d').scale(2,2);
    update();
    draw(clamp((bp.dia+bp.pp*pulse(beat)-cuff+1)/8));
  }

  function update() {
    bp=pressures(values);
    $('[data-bp]').textContent=bp.sys+' / '+bp.dia+' mmHg';
    $('[data-stats]').textContent=tr('OAB ','MAP ')+Math.round(bp.map)+' mmHg · '+tr('Debi ','CO ')+bp.co.toFixed(2)+' L/min';
    controls.forEach((_,i)=>{
      const input=$(`[data-param="${i}"]`);
      input.value=values[i];
      input.parentNode.classList.toggle('bp-target',agents[drug]?.[2]===i);
      $(`[data-val="${i}"]`).textContent=values[i];
    });
    root.querySelectorAll('[data-drug]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.drug===drug)));
    const flow=$('[data-pathways]');
    const key=[drug,lang,...values].join('/');
    if(flow.dataset.selection!==key){
      organs?.destroy();
      flow.dataset.selection=key;
      flow.innerHTML=pathwayMarkup(drug,lang);
      organs=animateOrgans(flow,drug,lang,values);
      motion();
    }
    const a=agents[drug];
    const summary=$('[data-target-summary]');
    summary.hidden=!a;
    if(a) {
      const labels=[...flow.querySelectorAll('[data-mode="block"] text')].map(b=>b.textContent);
      summary.innerHTML=`<b>${tr(a[0],a[1])} ⊣ ${labels.join(' + ')}</b><br>${tr(a[3],a[4])}`;
    }
    $('[data-effect]').innerHTML=a ? `<p><b>${tr('Modelde','Model')} · ${tr(...controls[a[2]])} ↓</b> · 120/80 → ${bp.sys}/${bp.dia} mmHg</p><div class="bp-columns"><div><b>${tr('Etki yolu','Action')}</b><p>${tr(a[3],a[4])}</p></div><div><b>${tr('Olası yan etkilerin mekanizması','Possible adverse effects')}</b><p>${tr(a[5],a[6])}</p></div></div>` : `<p>${tr('Etki ve yan etki mekanizmalarını karşılaştırmak için bir sınıf seçin.', 'Select a class to compare mechanisms of action and adverse effects.')}</p>`;
    $('[data-slider]').max=bp.sys+30;
    $('[data-auto]').textContent=running?tr('Duraklat','Pause'):paused?tr('Devam','Resume'):tr('Manşeti indir','Deflate cuff');
    $('[data-sound]').textContent=audible?tr('Sesi kapat','Mute'):tr('Sesi aç','Enable sound');
    $('[data-sound]').setAttribute('aria-pressed',String(audible));
    readout();
  }

  function readout() {
    const n=phaseAt(cuff,bp);
    $('[data-slider]').value=Math.round(cuff);
    $('[data-cuff]').textContent=Math.ceil(cuff);
    $('[data-phase]').textContent=phases[lang==='en'?1:0][n];
    root.querySelectorAll('[data-jump]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.jump===n)));
    $('[data-explain]').textContent=n===0?tr('Manşet sistolik basıncın üzerinde. Arter kapalı, ses yok.', 'Cuff above systolic pressure. The artery is closed and silent.'):n===5?tr('Manşet diyastolik basınca indiğinde arter tüm döngü boyunca açık kalır ve ses kaybolur. Erişkinde genellikle bu değer diyastolik basınçtır.','At diastolic pressure the artery stays open throughout the beat and sounds disappear. This usually marks adult diastolic pressure.'):tr('İlk vuruş sistolik basıncı işaretler. Arter her nabızda açılırken çevre dokuya iletilen titreşimleri duyarsınız. IV. fazda ses boğuklaşır.','First taps mark systolic pressure. Each pulse opens the artery, transmitting vibrations to surrounding tissue. Sounds soften in phase IV.');
  }

  function draw(open) {
    const c=$('canvas').getContext('2d');
    c.fillStyle='#102f34'; c.fillRect(0,0,600,545);
    const label=(s,x,y,color='#eff8ef')=>{
      c.fillStyle=color; c.font='600 17px system-ui'; c.fillText(s,x,y);
    };
    const line=(x,y,x2,y2,color,width=1)=>{
      c.beginPath(); c.moveTo(x,y); c.lineTo(x2,y2); c.strokeStyle=color; c.lineWidth=width; c.stroke();
    };
    const pressure=bp.dia+bp.pp*pulse(beat);
    if(arm.naturalWidth)c.drawImage(arm,0,-25,600,300);
    label(tr('Manşet','Cuff'),112,27,'#ffda84');
    label(tr('Stetoskop','Stethoscope'),228,27);
    label(tr('Brakiyal arter','Brachial artery'),390,27,'#ffb5a3');
    line(149,35,149,73,'#ffda84',1.6);
    line(272,35,241,103,'#fff',1.5);
    line(418,34,276,123,'#ffb5a3',1.5);
    const oval=(x,y,w,h,fill,stroke,width=1)=>{
      c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);
      if(fill){c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    };
    // The viewing window is aligned with the artery beneath the cuff.
    c.fillStyle='#071c29';c.beginPath();c.roundRect(91,107,112,27,8);c.fill();
    for(const side of [-1,1]){
      const y=121+side*(1.5+open*6);
      line(92,y-2,203,y+2,'#ff927e',3);
    }
    if(open)line(92,119,203,123,'#b82f40',12*open);
    if(flash>0){
      c.save();c.globalAlpha=flash;
      for(let i=0;i<3;i++){
        const r=18+6*i+(1-flash)*16;
        oval(239,124,r,r,null,'#ffec87',2);
      }
      c.restore();
    }
    c.fillStyle='#0b242b';c.fillRect(0,202,600,153);
    for(const x of [95,200])line(x,138,x===95?92:310,235,'#ffd57899',1.3);
    label(tr('Manşet altında','Under the cuff'),131,225,'#ffda84');
    label(tr('Enine kesit','Cross section'),466,225);
    const radius=x=>24-(1-open)*24*clamp((x-39)/78)*clamp((372-x)/80);
    for(const side of [-1,1]){
      const edge=285+side*(10+24*open);
      const outside=285+side*49;
      const g=c.createLinearGradient(0,outside,0,edge);
      g.addColorStop(0,'#253c5a');g.addColorStop(1,'#7395a7');
      c.fillStyle=g;c.beginPath();c.roundRect(92,Math.min(edge,outside),218,Math.abs(edge-outside),6);c.fill();
      for(const x of [127,201,275]){
        line(x,outside,x,edge,'#ffe0a0',2);
        for(const dx of [-4,4])line(x+dx,edge+side*5,x,edge,'#ffe0a0',2);
      }
    }
    const blood=c.createLinearGradient(0,261,0,309);
    blood.addColorStop(0,'#491026');blood.addColorStop(.5,'#a62d40');blood.addColorStop(1,'#531729');
    for(const [pad,color] of [[8,'#d37168'],[4,'#ffc2a2'],[0,blood]]){
      c.beginPath();
      for(let x=12;x<=412;x+=2)c.lineTo(x,285-radius(x)-pad);
      for(let x=412;x>=12;x-=2)c.lineTo(x,285+radius(x)+pad);
      c.closePath();c.fillStyle=color;c.fill();
    }
    c.save();c.clip();
    for(let i=0;i<14;i++){
      const x=10+(i*30+travel)%420, r=radius(x);
      if(r<1)continue;
      oval(x,285+Math.sin(i*9)*r*.55,8,Math.min(4,r*.37),'#cf4744','#ff9484',1.6);
    }
    c.restore();
    const ry=32*open,rx=47-15*open;
    oval(515,285,rx+10,ry+10,'#ca665b','#f69f84',3);
    oval(515,285,rx+4,ry+4,'#ffc29d');
    if(open)oval(515,285,rx,ry,blood);
    else line(469,285,561,285,'#742436',2);
    label(open===0?tr('Kapalı','Closed'):open<1?tr('Kısmen açık','Partial'):tr('Açık','Open'),469,347,'#ffda84');
    c.save();c.translate(0,220);
    label(tr('Arter · mmHg','Artery · mmHg')+'  '+Math.round(pressure),16,160,'#ff9e90');
    label(tr('Manşet','Cuff')+' '+Math.ceil(cuff),391,160,'#ffda84');
    const y=p=>194+90*(bp.sys-p)/bp.pp;
    for(const p of [bp.sys,bp.dia]){
      label(String(p),14,y(p)+6);
      line(58,y(p),580,y(p),'#567276');
    }
    c.beginPath();
    for(let x=58;x<=580;x++){
      const u=(beat+3*(x-58)/522)%1;
      c.lineTo(x,y(bp.dia+bp.pp*pulse(u)));
    }
    c.strokeStyle='#ff9e90';c.lineWidth=3;c.stroke();
    const h=Math.max(172,Math.min(309,y(cuff)));
    c.setLineDash([8,5]);line(58,h,580,h,'#ffda84',2);c.setLineDash([]);
    oval(580,y(pressure),5,5,'#fff','#ff9e90',2);
    if(h!==y(cuff))label(h===172?'↑':'↓',580,h+4,'#ffda84');
    c.restore();
  }

  let travel=0;
  function tick(now) {
    if (!visible) return;
    const dt=Math.min(.08,(now-last)/1000);
    last=now;
    beat+=dt*values[0]/60;
    if(beat>=1){beat-=1;struck=false;}
    if(running){
      const prev=Math.ceil(cuff), phase=phaseAt(cuff,bp);
      cuff-=2*dt;
      if(cuff<=bp.dia-8){ running=false; cuff=bp.dia-8; update(); }
      else if(prev!==Math.ceil(cuff)||phase!==phaseAt(cuff,bp))readout();
    }
    const n=phaseAt(cuff,bp), pressure=bp.dia+bp.pp*pulse(beat);
    // Catch the systolic peak even if two animation frames straddle it.
    const crossedPeak=beat>=.2 && beat-dt*values[0]/60<.2;
    const peak=crossedPeak?bp.sys:pressure;
    const open=n===5?1:n===0||peak<cuff?0:clamp((peak-cuff+2)/10);
    flash=n===0||n===5?0:Math.max(0,flash-dt*4);
    if(!struck && n>0 && n<5 && open>0){
      struck=true; flash=1; sound(n);
    }
    travel+=dt*open*(55+200*pulse(beat));
    draw(open);
    raf=requestAnimationFrame(tick);
  }
  function recenter(){
    running=false;
    cuff=Math.round((bp.sys+bp.dia)/2);
  }
  root.oninput=e=>{
    const {param,slider}=e.target.dataset;
    if(slider!=null){paused=false;running=false;cuff=Number(e.target.value);}
    else if(param!=null){
      paused=false;drug=-1; values[param]=Number(e.target.value);bp=pressures(values);recenter();
    } else return;
    update();
  };
  let paused=false;
  root.onclick=async e=>{
    const b=e.target.closest('button');
    if(!b || b.closest('.bp-pulse,.bp-paradox'))return;
    const d=b.dataset;
    if(d.motionBp!=null){frozen=!frozen;motion();return;}
    if(d.sound!=null){
      if(audible){audible=false;await audio.suspend();}
      else {
        try {audio??=new AudioContext();await audio.resume();audible=true;}
        catch {b.textContent=tr('Ses kullanılamıyor','Audio unavailable');return;}
      }
    } else if(d.auto!=null){
      if(!running && !paused)cuff=bp.sys+12;
      running=!running; paused=!running;
    } else {
      paused=false;
      running=false;
      if(d.jump!=null)cuff=Math.round(bp.sys-[ -12,0,.32*bp.pp,.62*bp.pp,.91*bp.pp,bp.pp ][+d.jump]);
      if(d.drug!=null||d.reset!=null){
        if(d.drug!=null) delete $('[data-pathways]').dataset.selection;
        drug=d.drug!=null?+d.drug:-1;
        values=[...baseline];
        if(drug>=0){
          const key=agents[drug][2];
          values[key]=[60,60,16][key];
        }
        bp=pressures(values);recenter();
      }
    }
    update();
  };
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    cancelAnimationFrame(raf);
    if(visible){last=performance.now();raf=requestAnimationFrame(tick);}
  });
  render();
  observer.observe($('.bp-sim'));
  return {
    updateLanguage(next){lang=next;observer.disconnect();render();observer.observe($('.bp-sim'));},
    destroy(){stopPulse();organs?.destroy();visible=false;observer.disconnect();cancelAnimationFrame(raf);audio?.close();root.remove();}
  };
}
