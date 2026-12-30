import { dadFrame, dadChart, dadCaption, duration } from './digoxin-dad.js';
import { createCycleClock, createMotionBar } from './cycle-clock.js';
import './ion-balance.css';

const cases = [
  ['Normal','Normal','Na⁺ ve K⁺ gradyanları korunur. Gevşemede SERCA, Ca²⁺’yı depoya geri alır. NCX, hücreye giren Ca²⁺ yükünün büyük bölümünü dışarı taşır.',
    'Na⁺ and K⁺ gradients are maintained. During relaxation SERCA returns Ca²⁺ to storage. NCX removes most of the Ca²⁺ load that entered the cell.'],
  ['ATP azalması','ATP depletion','ATP ciddi azalınca Na⁺/K⁺ pompası ve SERCA yavaşlar. Hücre içinde Na⁺ artar, K⁺ azalır. NCX ile Ca²⁺ atılımı zorlaşır. Diyastolde Ca²⁺ yüksek kalır, gevşeme gecikir ve kasılma zayıflayabilir.',
    'Severe ATP depletion slows the Na⁺/K⁺ pump and SERCA. Cellular Na⁺ rises and K⁺ falls. NCX clears less Ca²⁺. Diastolic Ca²⁺ remains elevated, relaxation slows and contraction may weaken.'],
  ['Digoksin','Digoxin','Digoksin Na⁺/K⁺ pompasını kısmen inhibe eder. Hücre içi Na⁺ artınca NCX’in Ca²⁺ atma gücü azalır. SERCA depoya daha fazla Ca²⁺ taşır. Sonraki vuruda RyR2 daha fazla Ca²⁺ salar ve kasılma güçlenir. Aşırı yüklenme spontan salınım ve aritmiye yol açabilir.',
    'Digoxin partially inhibits the Na⁺/K⁺ pump. Higher intracellular Na⁺ reduces the drive for Ca²⁺ extrusion by NCX. SERCA stores more Ca²⁺. More is released through RyR2 on subsequent beats, strengthening contraction. Overload can trigger spontaneous release and arrhythmias.'],
  ['Digoksin toksisitesi','Digoxin toxicity',
    'Pompa inhibisyonu → Na⁺ birikimi → azalmış Ca²⁺ atılımı → SR’de Ca²⁺ yüklenmesi. Sarı bant spontan salınım ve DAD aralığını gösterir. Kesikli çizgi temsili eşiktir.',
    'Pump inhibition → Na⁺ accumulation → less Ca²⁺ extrusion → SR Ca²⁺ overload. Gold shading marks spontaneous release and DAD. The dashed line is an illustrative threshold.']
];

// Relative teaching curves, not measured concentrations or kinetic rate constants.
function transient(phase, peak, end) {
  const u = Math.max(0, Math.min(1, phase < peak ? phase / peak : (end - phase) / (end - peak)));
  return (1 - Math.cos(Math.PI * u)) / 2;
}

export function createIonBalance({container, lang}) {
  const root = document.createElement('section');
  root.className = 'ion-lab';
  container.append(root);
  const clock = createCycleClock({bpm: 50, speed: .25});
  const bar = createMotionBar(clock, {getLang: () => lang, label: {tr:'Ventrikül hücresi', en:'Ventricular cell'}});
  const t = (tr,en) => lang === 'en' ? en : tr;
  const q = s => root.querySelector(s);
  let mode = 0, triggered = true;
  let cursor, markers;
  const routes = [
    // x, start, end, particles per packet, ion, time window
    [74,157,54,3,'Na',0,.5], [122,54,157,2,'K',.5,1],
    [292,54,157,3,'Na',.32,.62], [340,157,54,1,'Ca',.62,.92],
    [535,54,184,1,'Ca',0,.2], [535,310,182,5,'Ca',.1,.34],
    [300,202,310,2,'Ca',.34,.84]
  ];
  const protein = (x,y,name,color) => `<g transform="translate(${x} ${y})">
    <rect x="-56" y="-19" width="112" height="38" rx="16" fill="${color}" stroke="#d8f6ef"/>
    <text text-anchor="middle" y="6" font-weight="700">${name}</text></g>`;
  root.innerHTML = `<div class="preset-pill-group">${cases.map((_,i)=>`<button class="preset-pill" data-ion-mode="${i}"></button>`).join('')}</div>
    <div class="ion-comparison" hidden>
      <button class="preset-pill" data-trigger="0"></button>
      <button class="preset-pill" data-trigger="1"></button>
      <button class="preset-pill" data-jump-dad></button>
      <output data-ion-time></output>
    </div>
    <div class="ion-layout"><div class="ion-picture">
    <svg viewBox="0 0 640 364" role="img">
      <defs>
        <pattern id="ion-lipid" width="10" height="24" patternUnits="userSpaceOnUse">
          <path stroke="#8bbab5" stroke-width="2" d="M3 4v16M7 4v16"/>
          <circle cx="5" cy="4" r="4" fill="#bbdfd8"/><circle cx="5" cy="20" r="4" fill="#bbdfd8"/>
        </pattern>
        <linearGradient id="ion-fluid" x2="0" y2="1"><stop stop-color="#123842"/><stop offset="1" stop-color="#0d222e"/></linearGradient>
      </defs>
      <rect width="640" height="364" fill="url(#ion-fluid)"/>
      <path fill="#1d4d57" d="M0 0H640V100H0Z"/>
      <path fill="#302c55" d="M204 364V299Q204 252 246 252H640V364Z"/>
      <path fill="url(#ion-lipid)" d="M0 96H640V120H0Z M230 240H640V264H230Z"/>
      <text x="16" y="24" data-out></text><text x="16" y="191" data-in></text>
      <text x="223" y="348" data-store></text>
      <g font-weight="700"><text x="32" y="47" fill="#81d5ff">3 Na⁺ ↑</text><text x="105" y="47" fill="#ffc589">2 K⁺ ↓</text>
      <text x="246" y="47" fill="#81d5ff">3 Na⁺ ↓</text><text x="324" y="47" fill="#fbb3df">Ca²⁺ ↑</text>
      <text x="508" y="47" fill="#fbb3df">Ca²⁺ ↓</text></g>
      ${protein(98,108,'Na⁺/K⁺','#176753')}${protein(316,108,'NCX','#305b90')}${protein(535,108,'Caᵥ1.2','#834476')}
      ${protein(300,252,'SERCA','#176753')}${protein(535,252,'RyR2','#834476')}
      <g fill="#ffe689"><text x="164" y="146" data-pump></text><text x="365" y="233" data-atp></text></g>
      <rect data-ryr-glow x="475" y="229" width="120" height="46" rx="19" fill="none" stroke="#ffcf73" stroke-width="4" opacity="0"/>
      <rect data-ncx-glow x="256" y="85" width="120" height="46" rx="19" fill="none" stroke="#ffcf73" stroke-width="4" opacity="0"/>
      <g data-reserve fill="#fbb3df">${Array.from({length:18},(_,i)=>`<circle cx="${400+i%9*25}" cy="${293+Math.floor(i/9)*19}" r="5"/>`).join('')}</g>
      <g data-packets>${routes.map(([x,, ,n,ion])=>`<g fill="${{Na:'#81d5ff',K:'#ffc589',Ca:'#fbb3df'}[ion]}">${Array.from({length:n},(_,i)=>`<circle cx="${x+(i-(n-1)/2)*12}" r="5"/>`).join('')}</g>`).join('')}</g>
      <text x="16" y="229" data-muscle></text>
      <g data-fibre stroke-width="5"><path d="M14 248v60m166-60v60" stroke="#f59a83"/>
        <path d="M14 259h58m-58 38h58m108-38h-58m58 38h-58" stroke="#fbce9c"/>
        <path d="M51 278h92" stroke="#88e7cf" stroke-width="10"/></g>
      <text x="213" y="185" fill="#fbb3df">Ca²⁺</text>
      <rect x="261" y="173" width="190" height="12" rx="6" fill="#44606f"/>
      <rect data-calcium x="261" y="173" height="12" rx="6" fill="#fbb3df"/>
    </svg></div>
    <div class="ion-picture" data-dad-chart hidden></div>
    <div class="ion-reading"><h3></h3><p data-explain></p><p data-phase></p><p data-key></p></div></div>
    <details><summary></summary><p data-note></p>
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3948048/">CaMKII-dependent regulation of cardiac Na⁺ homeostasis</a> ·
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7963133/">ESC · Calcium cycling</a> ·
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7498719/">RyR2 · NCX · DAD</a> ·
    <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4767196/">Cardiac glycoside poisoning</a></details>`;
  q('.preset-pill-group').after(bar.element);
  const buttons = [...root.querySelectorAll('[data-ion-mode]')];
  const packets = [...q('[data-packets]').children];
  const reserve = [...q('[data-reserve]').children];
  const calcium = q('[data-calcium]'), fibre = q('[data-fibre]');
  const chart = q('[data-dad-chart]');
  const time = q('[data-ion-time]');
  const phaseLabel = bar.element.querySelector('[data-cycle-phase]');
  const phaseText = q('[data-phase]');
  const ryrGlow = q('[data-ryr-glow]'), ncxGlow = q('[data-ncx-glow]');
  let last = -1;
  function draw(state) {
    bar.render(state);
    const u = state.phase;
    const low = mode === 1, dig = mode >= 2;
    const ms = u*duration;
    const dad = mode===3 ? dadFrame(ms,triggered) : null;
    ryrGlow.setAttribute('opacity',dad && ms>=600 && ms<690 ? 1 : 0);
    ncxGlow.setAttribute('opacity',dad && ms>=630 && ms<740 ? 1 : 0);
    if (dad) {
      cursor.setAttribute('transform',`translate(${76+ms*.45} 0)`);
      markers[0].setAttribute('cy',94-65*dad.ca);
      markers[1].setAttribute('cy',192-(dad.vm+90)*.56);
      markers[2].setAttribute('cy',277-dad.ecg*42);
      time.textContent = `${Math.round(ms)} ms · ${Math.round(dad.vm)} mV`;
    }
    const ca = transient(u,.29,low ? 1 : .79);
    calcium.setAttribute('width',190*(dad?.ca ?? ((low ? .34 : .08)+ca*(low ? .33 : dig ? .91 : .62))));
    const shortening = dad?.shortening ?? transient(u,.41,low ? 1 : .92)*(low ? .09 : dig ? .32 : .22);
    fibre.setAttribute('transform',`translate(${97*shortening} 0) scale(${1-shortening} 1)`);
    const stored = (low ? 8 : dig ? 18 : 13)*(1-.65*(dad?.ca ?? ca));
    reserve.forEach((dot,i)=>dot.setAttribute('opacity',i<stored ? 1 : .08));
    routes.forEach(([,from,to,, ,start,end],i)=>{
      if (dad) {
        // Diastolic release precedes the NCX burst. No L-type opening until a triggered beat.
        const release = ms>=600 && ms<690;
        const burst = ms>=630 && ms<740;
        const progress = [
          u*2, u*2-1,
          burst ? ((ms-630)/55)%1 : (dad.local-100)/140,
          burst ? ((ms-630)/55)%1 : (dad.local-100)/140,
          dad.local/66,
          release ? (ms-600)/90 : (dad.local-12)/90,
          (ms>=690 && ms<740 ? ms-690 : dad.local-110)/65
        ][i];
        const packet = packets[i];
        const visible = progress>=0 && progress<(i===6 ? 4 : 1);
        packet.style.opacity = visible ? 1 : 0;
        if (visible) packet.setAttribute('transform',`translate(0 ${from+(to-from)*(progress%1)})`);
        return;
      }
      const repeats = i<2 ? [4,1,2][mode] : i<4 ? [3,1,2][mode] : i===6 ? [4,1,6][mode] : 1;
      const phase = i<4 ? (u*repeats)%1 : u;
      const progress = (phase-start)/(end-start);
      const packet = packets[i];
      packet.style.opacity = progress>=0 && progress<1 ? 1 : 0;
      const fraction = (progress*(i===6 ? repeats : 1))%1;
      packet.setAttribute('transform',`translate(0 ${from+(to-from)*fraction})`);
    });
    if (dad) {
      if (last===dad.step) return;
      last=dad.step;
      phaseLabel.textContent = [t('Ca²⁺ yükü','Ca²⁺ overload'),t('Sinüs vurusu','Sinus beat'),
        t('Faz 4','Phase 4'),'RyR2','NCX → DAD',triggered?t('VES','PVC'):t('Eşik altı','Below threshold')][last];
      phaseText.textContent = dadCaption(t,last,triggered);
      return;
    }
    const step = u<.1 ? 0 : u<.34 ? 1 : u<.84 ? 2 : 3;
    if(step===last) return;
    last=step;
    phaseLabel.textContent=[
      t('Ca²⁺ girişi','Ca²⁺ entry'),t('Depodan salınım','SR release'),t('Geri alım','Reuptake'),t('Diyastol','Diastole')][step];
    phaseText.textContent=[
      t('L tipi kanal açılır. Az miktarda Ca²⁺ hücreye girer.','L-type channels open. A small amount of Ca²⁺ enters.'),
      t('Giren Ca²⁺, RyR2 kanalını açar. Depodan salınan Ca²⁺ troponine bağlanır ve kasılmayı başlatır.','Trigger Ca²⁺ opens RyR2. Released Ca²⁺ binds troponin and initiates contraction.'),
      t('SERCA, 1 ATP ile 2 Ca²⁺ iyonunu depoya taşır. NCX ileri yönde 3 Na⁺ alırken 1 Ca²⁺ atar.','SERCA returns 2 Ca²⁺ per ATP to the SR. Forward NCX brings in 3 Na⁺ for each Ca²⁺ exported.'),
      t('Na⁺/K⁺ pompası tüm döngü boyunca 1 ATP harcayarak 3 Na⁺ çıkarır ve 2 K⁺ alır.','Throughout the cycle the Na⁺/K⁺ pump exports 3 Na⁺ and imports 2 K⁺ per ATP.')
    ][step];
  }
  function render() {
    buttons.forEach((btn,i)=>{
      btn.textContent=t(...cases[i]);
      btn.setAttribute('aria-pressed',String(i===mode));
      btn.classList.toggle('active',i===mode);
    });
    const toxic = mode===3;
    root.classList.toggle('ion-toxic',toxic);
    q('.ion-comparison').hidden = chart.hidden = !toxic;
    if (toxic) {
      q('[data-trigger="0"]').textContent = t('Eşik altı DAD','Subthreshold DAD');
      q('[data-trigger="1"]').textContent = t('DAD → VES','DAD → PVC');
      q('[data-jump-dad]').textContent = t('DAD anında dur','Pause at DAD');
      root.querySelectorAll('[data-trigger]').forEach(btn=>{
        const on = Boolean(Number(btn.dataset.trigger))===triggered;
        btn.classList.toggle('active',on);
        btn.setAttribute('aria-pressed',String(on));
      });
      chart.innerHTML = dadChart(t,triggered);
      cursor = q('[data-cursor]');
      markers = cursor.querySelectorAll('circle');
    }
    q('h3').textContent=buttons[mode].textContent;
    q('[data-explain]').textContent=t(...cases[mode].slice(2));
    q('[data-out]').textContent=t('Hücre dışı','Extracellular');
    q('[data-in]').textContent=t('Sitozol','Cytosol');
    q('[data-store]').textContent=t('Sarkoplazmik retikulum · Ca²⁺ deposu','Sarcoplasmic reticulum · Ca²⁺ store');
    q('[data-muscle]').textContent=t('Sarkomer','Sarcomere');
    q('[data-atp]').textContent=mode===1 ? 'ATP ↓' : 'ATP';
    q('[data-pump]').textContent=mode===3 ? t('Güçlü blok','Strong block') : mode===2 ? t('Kısmi blok','Partial block') : q('[data-atp]').textContent;
    q('[data-key]').textContent=t('Mavi Na⁺ · Turuncu K⁺ · Pembe serbest Ca²⁺. Çubuk sitozolik Ca²⁺ düzeyini gösterir.','Blue Na⁺ · Orange K⁺ · Pink free Ca²⁺. The bar shows cytosolic Ca²⁺.');
    q('svg').setAttribute('aria-label',t('Ventrikül hücresinde iyon akışları','Ion transport in a ventricular cell'));
    q('summary').textContent=t('Model ve kaynaklar','Model and sources');
    q('[data-note]').textContent=t('Hareketler şematiktir. Senaryolar birkaç atım sonrası olası yanıtı gösterir. NCX doğrudan ATP tüketmez ve voltaj ile iyon gradyanlarına göre tersine dönebilir. Burada ileri yön gösterilir.','Schematic animation of possible responses after several beats. NCX uses no ATP directly and can reverse with voltage and ion gradients. Forward mode is shown.');
    bar.setLanguage();
    last=-1;
    draw(clock.getState());
  }
  q('[data-jump-dad]').onclick = () => clock.seek(710/duration);
  root.querySelectorAll('[data-trigger]').forEach(btn=>btn.onclick=()=>{
    triggered = btn.dataset.trigger==='1';
    render();
  });
  buttons.forEach((btn,i)=>btn.onclick=()=>{ mode=i; render(); });
  render();
  const unsubscribe=clock.subscribe(draw);
  return { updateLanguage(next){lang=next;render();}, destroy(){unsubscribe();clock.destroy();root.remove();} };
}
