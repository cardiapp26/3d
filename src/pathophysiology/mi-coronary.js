import {createMiHeart} from './mi-heart.js';
import heart from '../assets/pharmacology-heart.webp';
import {territory,offset} from './mi-vector-model.js';

const arteries=['LAD','RCA','LCx'];
export function createCoronaryLesson({container,lang},paper){
  const root=document.createElement('section');
  root.className='mi-view mi-cor';
  container.append(root);
  const t=(tr,en)=>lang==='en'?en:tr;
  const atlas=createMiHeart();
  let rv=false;
  let vessel=0,level=1,proximal=true,inferior=false,baseline=false;
  let tour=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,timer;
  const buttons=(key,items,current)=>`<div class="mi-buttons">${items.map((v,j)=>`<button data-action="${key}" value="${j}" aria-pressed="${current===j}">${v}</button>`).join('')}</div>`;
  function branch(){
    const end=inferior?535:385;
    const block=proximal?144:301;
    const flow=baseline?end:block;
    return `<svg class="mc-branch" viewBox="0 0 600 105" role="img" aria-label="${t('LCx ve OM kan akışı','LCx and OM blood flow')}">
      <g stroke-width="12" fill="none" stroke-linecap="round">
        <path d="M72 34H${end}M217 34Q234 80 300 80" stroke="#63777b"/>
        <path d="M72 34H${flow}${baseline||!proximal?'M217 34Q234 80 300 80':''}" stroke="#c94f51"/>
        <path class="mc-flow" d="M72 34H${flow}${baseline||!proximal?'M217 34Q234 80 300 80':''}" stroke="#ffd6a0" stroke-width="5" stroke-dasharray="5 20"/>
      </g>
      ${baseline?'':`<path d="M${block-10} 24l20 20m0 -20l-20 20" stroke="#fff" stroke-width="5"/>`}
      <text x="16" y="40">LCx</text><text x="318" y="86">OM</text>
      <text x="580" y="81" text-anchor="end">${inferior?t('Alt duvara uzanır','Inferior supply'):t('Alt duvara uzanmaz','No inferior supply')}</text>
    </svg>`;
  }
  function anatomy(){
    const [cx,cy]=[[104,115],[134,169],[163,223]][level];
    const [outer,inner]=[[86,62],[80,54],[54,29]][level];
    const wall=(from,to)=>{
      const r=(outer+inner)/2;
      const point=a=>[180+r*Math.sin(a*Math.PI/180),161-r*Math.cos(a*Math.PI/180)];
      return `<path d="M${point(from)} A${r} ${r} 0 0 1 ${point(to)}" fill="none" stroke="#ffad56" stroke-width="${outer-inner}" />`;
    };
    const region=vessel===0?wall(-78,32):vessel===1?wall(145,240):
      wall(proximal?43:108,inferior?205:144);
    const rv=180-outer;
    return `<div class="mc-anatomy">
      <svg viewBox="0 0 280 310" role="img" aria-label="${t('Kalpte kesit düzeyi','Slice level on heart')}">
        <image href="${heart}" x="35" y="12" width="210" height="270"/>
        <g class="mc-plane" style="transform:translate(${cx}px,${cy}px) rotate(-27deg)">
          <ellipse rx="110" ry="21" fill="#85ffe950" stroke="#91ffde" stroke-width="2"/><path d="M-110 0H110" stroke="white" stroke-dasharray="5 5"/>
        </g>
        <text x="140" y="300">${t('Kısa eksen kesiti','Short-axis plane')}</text>
      </svg>
      <svg viewBox="0 0 320 310" role="img" aria-label="${t('Sol ventrikül duvarları','Left ventricular walls')}">
        <path d="M${rv+35} ${161-outer+8} C15 95 18 234 ${rv+35} ${161+outer-8}Z" fill="#722f41" stroke="${vessel===1&&rv&&!baseline?'#ffad56':'#e29b89'}" stroke-width="9"/>
        <circle cx="180" cy="161" r="${outer}" fill="#c9706a"/>
        ${baseline?'':region}
        <g class="mc-lumen">
          <circle cx="180" cy="161" r="${inner}" fill="#622638" stroke="#ffbfaa" stroke-width="2"/>
          ${level===1?'<g fill="#df9282" stroke="#ffcfb4" stroke-width="2"><ellipse cx="214" cy="145" rx="13" ry="16"/><ellipse cx="160" cy="194" rx="15" ry="12"/></g>':level===0?'<path d="M122 161Q180 59 238 161Q180 245 122 161M122 161Q180 193 238 161Q180 118 122 161" fill="#f0ba99" fill-rule="evenodd" stroke="#ffe6cf" stroke-width="3"/>':''}
        </g>
        ${vessel===1&&!baseline?`<g transform="rotate(${rv?28:145} 174 161)"><path d="M174 161V97" stroke="#75ffda" stroke-width="6"/><path d="M174 79l-10 21h20Z" fill="#75ffda"/></g>`:''}
        <text x="180" y="50">${t('Ön','Anterior')}</text><text x="180" y="281">${t('Alt','Inferior')}</text>
        <text x="68" y="166">${t('Sağ V','RV')}</text><text x="285" y="166">${t('Yan','Lat.')}</text>
        <text x="180" y="23">${arteries[vessel]}</text>
      </svg></div>`;
  }
  function render(){
    const lcx=vessel===2;
    const model=territory(arteries[vessel],vessel===1?rv:proximal,inferior);
    const levels=[t('Mitral kapak','Mitral valve'),t('Papiller kaslar','Papillary muscles'),t('Apeks','Apex')];
    const landmarks=[t('Bazalde mitral kapak yaprakçıklarını izleyin.','At the base, identify the mitral leaflets.'),t('Ortada sol ventrikül boşluğu ve içinde iki papiller kas kesiti görülür.','The midventricular cavity contains two papillary muscle profiles.'),t('Apekse yaklaştıkça boşluk küçülür ve papiller kaslar kesitten çıkar.','Toward the apex the cavity narrows and the papillary muscles disappear.')];
    const clues=[
      t('V2–V4’te belirgin ST yükselmesi ön duvar hasarını ve LAD tıkanmasını düşündürür.','Prominent V2–V4 elevation suggests anterior injury and LAD occlusion.'),
      t('II, III ve aVF’de ST yükselmesi inferior hasarı gösterir. III > II ve aVL’de karşılıklı çökme RCA lehinedir. LCx de inferior enfarktüse yol açabilir.','II, III and aVF elevation indicates inferior injury. III > II with reciprocal aVL depression favors RCA. LCx can also cause inferior infarction.'),
      (proximal?t('OM bölgesi etkilenir. V5–V6’da ST yükselir. ','The OM territory is involved. ST rises in V5–V6. '):t('OM dalı korunur. Lateral yükselme sınırlıdır. ','The OM branch is spared. Lateral elevation is limited. '))+
      (inferior?t('İnferior bileşen II, III ve aVF’yi yükseltir ve aVL’deki yükselmeyi maskeleyebilir.','The inferior component elevates II, III and aVF and may mask elevation in aVL.'):t('Bu örnekte inferior duvar korunur.','The inferior wall is spared in this example.'))
    ];
    const oldPlane=root.querySelector('.mc-plane')?.style.transform;
    root.innerHTML=`<h3>${t('Hangi damar, hangi duvar?','Which artery, which wall?')}</h3>
      <div class="mi-buttons">${arteries.map((a,j)=>`<button data-action="vessel" value="${j}" aria-pressed="${j===vessel}">${j+1} · ${a}</button>`).join('')}
      <button data-action="tour" aria-pressed="${tour}">${tour?t('Turu durdur','Pause tour'):t('Sırayla oynat','Play tour')}</button>
      <button data-action="baseline" aria-pressed="${baseline}">${t('İskemi öncesi','Before ischemia')}</button></div>
      ${lcx?`<div class="mc-options"><div>${t('Tıkanma yeri · obtüs marjinal dal (OM)','Occlusion relative to obtuse marginal (OM) branch')}${buttons('proximal',[t('OM öncesi','Before OM'),t('OM sonrası','After OM')],proximal?0:1)}</div>
      <div>${t('LCx inferior duvarı besliyor mu?','Does LCx supply the inferior wall?')}${buttons('inferior',[t('Evet','Yes'),t('Hayır','No')],inferior?0:1)}</div></div>`:''}
      ${vessel===1?`<div class="mc-options">${buttons('rv',[t('Distal RCA','Distal RCA'),t('Proksimal RCA + sağ V','Proximal RCA + RV')],Number(rv))}
      <div>${baseline?'ST ≈ 0':rv?t('Sağ ventrikül hasarı vektörü öne çeker. V1’de çökme azalabilir veya ST yükselebilir. Sağ V4R ek bilgi verir.','RV injury pulls the vector anteriorly. V1 depression may decrease or reverse. V4R can add information.'):t('Posterior bileşen V1–V3’ten uzaklaşır. Bu örnekte ST çöker.','The posterior component points away from V1–V3, producing depression here.')}</div>
      </div>`:''}
      <p class="mi-reason">${baseline?t('Referans kaydı. Tıkanma örneğine dönmek için aynı düğmeye tekrar basın.','Reference ECG. Press again to restore the occlusion.'):clues[vessel]}</p>
      <div class="mi-sync"><div class="mi-slot"></div><div>      <div class="mi-paper">${paper(model,baseline?0:2)}</div>
      <small>25 mm/s · 5 mm/mV · ${t('ST (mm) · Gri çizgi referans','ST (mm) · Grey reference trace')}</small>
</div></div>
      ${lcx?branch():''}
      ${anatomy()}${buttons('level',levels,level)}
      <p>${landmarks[level]} ${t('Turuncu alan olası risk bölgesinin şematik izdüşümüdür. Kesit seçimi EKG’yi değiştirmez.','Orange marks a schematic territory at risk. Slice selection does not change the ECG.')}</p>
      <p class="mi-note">${lcx?t('V1–V3’te ST çökmesi posterior tutulumun karşılıklı bulgusu olabilir. V7–V9 ek bilgi sağlayabilir. Dört örnek, vektörlerin nasıl birleşebileceğini gösterir. aVL tek başına tıkanma düzeyini belirlemez.','V1–V3 depression may reflect posterior involvement. V7–V9 can add information. These four examples illustrate vector summation. aVL alone cannot determine the occlusion site.'):t('Koroner dağılım kişiden kişiye değişir. EKG bulguları sorumlu damarı kesinleştirmez.','Coronary supply varies. ECG findings alone cannot establish the culprit vessel.')}</p>
      <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6931954/">ST · RCA / LCx</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6931956/">ACS · ECG</a> · <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2019.02.027">ASE · TTE</a>`;
    const site=lcx?(proximal?'lcx':'distal')+(inferior?'Inf':''):vessel===1?(rv?'rv':'rca'):'lad';
    atlas.update(root.querySelector('.mi-slot'),site,baseline?0:2,lang);
    const plane=root.querySelector('.mc-plane');
    if(oldPlane&&!matchMedia('(prefers-reduced-motion: reduce)').matches)plane.animate([{transform:oldPlane},{transform:plane.style.transform}],{duration:600});
    if(!baseline)root.querySelectorAll('[data-ecg]').forEach(svg=>{
      if(Math.abs(offset(model,svg.dataset.ecg,model.angle))>=.1)svg.style.backgroundColor='#ffedd1';
    });
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    if(tour&&visible)timer=setTimeout(()=>{vessel=(vessel+1)%3;render();},8000);
  }
  root.onclick=e=>{
    const key=e.target.dataset.action,n=+e.target.value;
    if(!key)return;
    tour=key==='tour'&&!tour;
    if(key==='baseline')baseline=!baseline;
    else if(key!=='level')baseline=false;
    if(key==='rv')rv=!!n;
    if(key==='level')level=n;
    if(key==='vessel')vessel=n;
    if(key==='proximal')proximal=!n;
    if(key==='inferior')inferior=!n;
    render();
    root.querySelector(`[data-action="${key}"][value="${n}"]`)?.focus({preventScroll:true});
  };
  const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule();});
  render();observer.observe(root);
  return {updateLanguage(next){lang=next;render();},destroy(){atlas.destroy();clearTimeout(timer);observer.disconnect();root.remove();}};
}
