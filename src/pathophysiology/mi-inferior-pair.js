import {cabreraST,inferiorPair,inferiorReading} from './mi-vector-model.js';

// Inferior infarction seen twice: the territory tilts toward III (RCA) or II (LCx)
// and the limb leads, read in Cabrera order, follow. Everything is computed from one angle.
const ink={RCA:'#1f7fd0',LCx:'#4f9a2f',free:'#b0660f'};
const rad=Math.PI/180;
const at=(a,r)=>[150+r*Math.cos(a*rad),150+r*Math.sin(a*rad)];
const pt=(a,r)=>at(a,r).map(v=>v.toFixed(1)).join(' ');
const outer=92,inner=58,half=58;
const mm=st=>Math.abs(st)<.02?'0':(st>0?'↑ ':'↓ ')+Math.abs(st*5).toFixed(1);
const sector=(a,b,r1,r2)=>`M${pt(a,r1)}A${r1} ${r1} 0 0 1 ${pt(b,r1)}L${pt(b,r2)}A${r2} ${r2} 0 0 0 ${pt(a,r2)}Z`;

function slice(key,angle,leads,t){
  const color=ink[key],top=Math.max(...leads.map(l=>l.st));
  const from=angle-half,to=angle+half;
  return `<svg class="mp-slice" viewBox="12 22 290 280" role="img" aria-label="${t('Kısa eksen kesiti ve derivasyon yönleri','Short-axis slice and lead directions')}">
    <defs><pattern id="mp-hatch-${key}" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#f6d9d2"/><path d="M0 0V7" stroke="#c05a4c" stroke-width="2"/></pattern></defs>
    <path d="M${pt(-112,outer-3)}C48 -2 -18 88 ${pt(174,outer-3)}" fill="#f4e1dc" stroke="#8d6a63" stroke-width="7"/>
    <circle cx="150" cy="150" r="${outer}" fill="#eebfb3" stroke="#8d6a63" stroke-width="2"/>
    <path d="${sector(from,to,outer,inner)}" fill="url(#mp-hatch-${key})"/>
    <path data-territory d="${sector(from,to,outer,outer-11)}" fill="${color}"/>
    <circle cx="150" cy="150" r="${inner}" fill="#fff8f4" stroke="#8d6a63" stroke-width="2"/>
    <g fill="#eebfb3" stroke="#8d6a63" stroke-width="2"><circle cx="${at(-42,inner-9)[0]}" cy="${at(-42,inner-9)[1]}" r="12"/><circle cx="${at(108,inner-9)[0]}" cy="${at(108,inner-9)[1]}" r="12"/></g>
    <g class="mp-walls"><text x="150" y="76">${t('Ön','Ant.')}</text><text x="53" y="88">RV</text></g>
    ${leads.map(l=>{
      const up=l.st>.035,[x,y]=at(l.axis,126);
      return `<path d="M150 150L${pt(l.axis,107)}" stroke="${up?color:'#61767a'}" stroke-width="${up?2.4:1.4}" ${up?'':'stroke-dasharray="4 3"'}/>
      ${up?`<circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="${color}" stroke-width="${(1.5+5*l.st/top).toFixed(1)}"/>`:''}
      <text x="${x}" y="${y+5}" fill="${up?'#123a36':'#4d6265'}"${l.label.length>3?' font-size="12"':''}>${l.label}</text>`;
    }).join('')}
    <g data-vector transform="rotate(${angle} 150 150)"><path d="M150 150H190" stroke="#fff" stroke-width="9"/><path d="M150 150H188" stroke="${color}" stroke-width="5"/><path d="M204 150L185 140V160Z" fill="${color}" stroke="#fff" stroke-width="1.5"/></g>
  </svg>`;
}

// QRS to the end of T, with the vertical scale opened up so the ST steps compare at a glance.
const t0=190,t1=650;
function trace(l,key,mirror){
  const x=ms=>((ms-t0)*200/(t1-t0)).toFixed(1);
  const y=v=>(62-58*v).toFixed(1);
  const path=(fn,from,to)=>Array.from({length:(to-from)/5+1},(_,i)=>{const ms=from+i*5;return `${i?'L':'M'}${x(ms)} ${y(fn(ms))}`;}).join('');
  const shown=Math.abs(l.st)>.035;
  const color=!shown?'#183c39':l.st>0?ink[key]:'#5f7388';
  return `<div class="mp-row" data-lead="${l.label}" data-st="${l.st.toFixed(3)}"><b>${l.label}</b>
    <svg viewBox="0 0 200 86" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 62H200" stroke="#829994" stroke-dasharray="3 3"/>
      ${shown?`<path d="M${x(310)} 62L${path(l.beat,310,430).slice(1)}L${x(430)} 62Z" fill="${color}" opacity=".6"/>`:''}
      <path d="${path(l.beat,t0,t1)}" fill="none" stroke="#173b37" stroke-width="2"/>
      ${mirror?`<path data-mirror-trace d="${path(ms=>-mirror.beat(ms),310,t1)}" fill="none" stroke="#c0364f" stroke-width="2" stroke-dasharray="5 4"/>`:''}
    </svg><output style="color:${color}">${mm(l.st)}</output></div>`;
}

export function createInferiorPair({container,lang}){
  const root=document.createElement('section');
  root.className='mi-view mp-view';
  container.append(root);
  const t=(tr,en)=>lang==='en'?en:tr;
  let mirror=false,free=90;
  const card=(key,angle,title,text)=>{
    const leads=cabreraST(angle),iii=leads.find(l=>l.label==='III');
    return `<article class="mp-card" data-pair="${key}" style="--ink:${ink[key]}"><h4>${title}</h4>
      <div class="mp-body">${slice(key,angle,leads,t)}<div class="mp-leads">${leads.map(l=>trace(l,key,mirror&&l.label==='aVL'?iii:null)).join('')}</div></div>
      <p>${text}</p></article>`;
  };
  function verdict(){
    const {favors}=inferiorReading(free);
    if(!favors)return t('<b>III ≈ II, I ≈ 0.</b> Vektör aVF’yi gösteriyor. Ekstremite derivasyonları damarı ayırt ettirmez.','<b>III ≈ II, I ≈ 0.</b> The vector points at aVF. The limb leads do not separate the arteries.');
    return favors==='RCA'?t('<b>III > II, I’de çökme.</b> Vektör sağa kaydı: RCA lehine.','<b>III > II, ST depression in I.</b> The vector moved rightward: favors RCA.'):
      t('<b>II > III, I’de çökme yok.</b> Vektör sola kaydı: LCx lehine.','<b>II > III, no ST depression in I.</b> The vector moved leftward: favors LCx.');
  }
  const freeCard=()=>card('free',free,`${t('Vektör','Vector')} ${free}°`,verdict());
  function render(){
    root.innerHTML=`<h3>${t('İnferior MI · RCA mı, LCx mi?','Inferior MI · RCA or LCx?')}</h3>
      <p class="mi-reason">${t('Derivasyonları 30° aralıklı anatomik sırayla okuyun: aVL → I → −aVR → II → aVF → III. ST yükselmesi hasarlı duvara en dik bakan derivasyonda en fazladır, uzaklaştıkça azalır.','Read the leads in anatomical order, 30° apart: aVL → I → −aVR → II → aVF → III. ST elevation is greatest in the lead that faces the injured wall and falls off with distance.')}</p>
      <div class="mi-buttons"><button type="button" data-mirror-toggle aria-pressed="${mirror}">${t('aVL üstüne III’ün aynasını çiz','Overlay mirrored III on aVL')}</button></div>
      <div class="mp-pair">
        ${card('RCA',inferiorPair.RCA,t('RCA · vektör III’e bakar','RCA · vector faces III'),t('<b>III > aVF > II.</b> aVL karşıdan bakar ve III’ün aynasına yaklaşır. I de çöker, −aVR bazal çizgide kalır.','<b>III > aVF > II.</b> aVL looks from the opposite side and comes close to a mirrored III. Lead I is depressed too, −aVR stays near baseline.'))}
        ${card('LCx',inferiorPair.LCx,t('LCx · vektör II’ye bakar','LCx · vector faces II'),t('<b>II > aVF ≈ −aVR > III.</b> Vektör aVL’ye dik olduğu için aVL’de belirgin çökme olmaz. −aVR’de yükselme, aVR’de çökme demektir.','<b>II > aVF ≈ −aVR > III.</b> The vector is at right angles to aVL, so aVL shows no clear depression. Elevation in −aVR means depression in aVR.'))}
      </div>
      <p class="mi-note"><b>${t('Kısa yol: I = II − III.','Shortcut: I = II − III.')}</b> ${t('III, II’den yüksekse I’de ST çökmek zorundadır. İki ayrı bulgu değil, aynı vektörün iki yüzüdür.','When ST is higher in III than in II, lead I must be depressed. These are not two findings but one vector seen twice.')}</p>
      <div class="mp-turn">
      <label><b>${t('Vektörü kendin çevir','Turn the vector yourself')}</b> · ${t('frontal ST yönü','frontal ST direction')} <output data-angle></output><input type="range" min="40" max="140" step="1" value="${free}" aria-label="${t('Frontal ST yönü','Frontal ST direction')}"></label>
        <div class="mp-free"></div>
      </div>
      <p class="mi-note">${t('Damarı kesinleştirmez. Bir seride III > II, RCA olgularının %78’inde, LCx olgularının da %44’ünde görüldü. Baskın LCx I’de çökme yapabilir. RCA düşünülüyorsa V4R ek bilgi verir.','This does not settle the artery. In one series III > II was present in 78% of RCA but also 44% of LCx cases. A dominant LCx can depress lead I. V4R adds information when RCA is suspected.')}</p>
      <p><small>${t('Şematik. 5 mm/mV, ST mm olarak yazılır. Kısa eksen kesiti ile frontal düzlem aynı düzlem değildir; okların kesite çizilmesi yön duygusu içindir. Besleme alanı kişiden kişiye değişir.','Illustrative. 5 mm/mV, ST given in mm. The short-axis slice is not the frontal plane; the arrows are drawn on it for orientation. Coronary supply varies.')}</small></p>
      <a href="https://doi.org/10.1016/s0002-9149(97)00678-4">III / II · aVL / I</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/12861960/">${t('RCA 60, LCx 60 olgu','60 RCA, 60 LCx cases')}</a> · <a href="https://doi.org/10.1016/j.amjcard.2004.05.053">${t('I ve baskın LCx','Lead I and dominant LCx')}</a> · <a href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA · Cabrera</a>`;
    turn();
  }
  function turn(){
    root.querySelector('.mp-free').innerHTML=freeCard();
    root.querySelector('[data-angle]').textContent=free+'°';
  }
  root.onclick=e=>{
    if(!e.target.closest('[data-mirror-toggle]'))return;
    mirror=!mirror;
    render();
    root.querySelector('[data-mirror-toggle]').focus({preventScroll:true});
  };
  root.oninput=e=>{free=+e.target.value;turn();};
  render();
  return {updateLanguage(next){lang=next;render();},destroy(){root.remove();}};
}
