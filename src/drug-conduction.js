import heart from './assets/conduction-heart.webp';
import { AP_DRUGS } from './ap-lab-data.js';
import { combineEffects,resolveCell,DEFAULT_PARAMS,buildTrace } from './ap-lab-model.js';

const agents={
  atropine:['M₂ ⊘',1.45,125,'Vagal fren kalkar. İnfranodal blok düzelmeyebilir.','Vagal restraint falls. Infranodal block may persist.'],
  epinephrine:['β₁ · α₁ · β₂',1.65,118,'β₁ → cAMP ↑ → If ve Ca²⁺ akımı ↑. Damar yanıtı α₁ ve β₂ dengesine bağlıdır.','β₁ raises cAMP, If and calcium current. Vascular tone depends on the α₁ and β₂ balance.'],
  isoprenaline:['β₁ · β₂',1.9,110,'β₁ kalbi hızlandırır. β₂ damar düz kasını gevşetir. Doğrudan α etkisi yoktur.','β₁ accelerates the heart. β₂ relaxes vascular smooth muscle. No direct α action.']
};

export function drugConduction(el,id,t){
  const d=AP_DRUGS.find(v=>v.id===id),agent=agents[id],cls=d?.cls;
  const ad=id==='adenosine',beta=id==='epinephrine'||id==='isoprenaline';
  const tr=t(true,false);
  const name=agent?.[0]||({IA:'Na⁺ / K⁺',IB:'Na⁺',IC:'Na⁺',II:'β₁',III:'K⁺',IV:'Ca²⁺'}[cls])||({digoxin:'Na⁺/K⁺ ATPaz',magnesium:'Mg²⁺',adenosine:'A₁ · Gi'}[id])||t('İlaçsız','Baseline');
  const substrate=id==='magnesium'?{apd:1.4,ead:.7}:null;
  const fx=combineEffects([substrate,d?.fx||{phase4:agent?.[1]||1,nodalCa:beta?1.15:1}]);
  const fast=['IA','IB','IC'].includes(cls);
  const slow=fx.nodalCa<1;
  const pr=agent?.[2]||(slow?200:160);
  const qrs=cls==='IC'?134:cls==='IA'?112:90;
  const qt=cls==='III'||cls==='IA'?475:cls==='IB'?355:380;
  const cycle=agent?Math.round(860/agent[1]*1.16):slow?1080:860;
  const hp=ad?t('AV blokta aşağıya uyarı ulaşmaz. Doğrudan His–Purkinje etkisi azdır.','AV block interrupts input. Little direct His–Purkinje effect.'):
    beta?t('Otomatiklik ↑. Alt odaklar hızlanabilir. İletim artışı AV düğümdekinden daha sınırlıdır.','Automaticity ↑. Escape foci may speed up. Conduction enhancement is smaller than at the AV node.'):
    fast?(cls==='IB'?t('İskemik dokuda Na⁺ blokajı daha belirgin. Normal QRS az değişir.','Greater Na⁺ block in ischemia. Little QRS change at rest.'):t('Na⁺ blokajı → faz 0 yavaşlar. İletim yavaşlayıp QRS genişleyebilir.','Na⁺ block slows phase 0. Conduction slows and QRS may widen.')):
    cls==='III'?t('Repolarizasyon uzar. QT uzaması iletim yavaşlamasından farklıdır.','Repolarization lengthens. QT prolongation differs from slower conduction.'):
    id==='digoxin'?t('Toksisitede Ca²⁺ yükü tetiklenmiş aktiviteye yol açabilir.','Calcium overload in toxicity can trigger ectopy.'):
    t('Hızlı iletimde belirgin doğrudan değişim modellenmedi.','No major direct change in fast conduction modeled.');
  const info=agent?t(agent[3],agent[4]):d?.note[tr?'tr':'en']||t('Normal sinüs iletimi','Normal sinus conduction');
  const cell=fast||cls==='III'||id==='magnesium'?'purkinje':'nodal';
  function trace(effect){
    const shape=resolveCell(cell,DEFAULT_PARAMS,effect);
    const samples=buildTrace(shape,effect,{ead:id==='magnesium'}).samples;
    return samples.map(({t:ms,v},i)=>(i?'L':'M')+(82+ms/5).toFixed(1)+' '+(317-v*.66).toFixed(1)).join('');
  }
  // A six second illustrative strip, with a single transient adenosine response.
  const beats=[];
  for(let at=180;at<5900;){
    const blocked=ad&&at>1500&&at<3800;
    beats.push({at,blocked,delay:ad?160:pr});
    at+=ad?(blocked?1130:860):cycle;
  }
  const x=ms=>82+ms*.08;
  const gauss=(u,w)=>Math.exp(-((u/w)**2));
  let ecg='';
  for(let ms=0;ms<=6000;ms+=2){
    let v=0;
    for(const b of beats){
      const dt=ms-b.at,r=(dt-b.delay)/qrs;
      v+=7*gauss(dt-32,19);
      if(!b.blocked)v+=-6*gauss(r-.14,.09)+41*gauss(r-.39,.12)-12*gauss(r-.68,.12)+11*gauss(dt-b.delay-qt+83,48);
    }
    ecg+=(ms?'L':'M')+x(ms).toFixed(2)+' '+(215-v).toFixed(1);
  }
  el.innerHTML=`<div class="dm-info"><b>${name}</b> · ${info}</div>
    <div class="dm-cards">${[
      [t('Sinüs düğümü','Sinus node'),ad?t('Geçici yavaşlama veya duraklama','Transient slowing or pause'):agent?t('Otomatiklik ↑ · Faz 4 daha dik','Automaticity ↑ · Steeper phase 4'):slow?t('Otomatiklik ↓','Automaticity ↓'):t('Hız sabit tutuldu','Rate held constant')],
      [t('AV düğüm','AV node'),ad?t('Geçici blok · P var, QRS yok','Transient block · P without QRS'):agent?t('İletim hızlanır · PR ↓','Faster conduction · PR ↓'):slow?t('İletim yavaşlar · PR ↑','Slower conduction · PR ↑'):t('AV gecikmesi sabit','AV delay held constant')],
      ['His–Purkinje',hp]
    ].map(([k,v])=>`<div><b>${k}</b><br>${v}</div>`).join('')}</div>
    <div class="dm-dark dm-ep">
    <svg viewBox="0 0 300 400"><image href="${heart}" width="300" height="389"/>
      <path d="M53 124Q98 165 80 221L95 217L119 224L135 276L211 347L261 321" fill="none" stroke="#ffdf8c" stroke-width="3"/>
      ${[[53,124,'SA'],[80,221,'AV'],[211,347,'Purkinje']].map(([a,b,c],i)=>`<circle data-node="${i}" cx="${a}" cy="${b}" r="9" stroke="white" stroke-width="2"/><text x="${a-28}" y="${b+27}" stroke="#102934" stroke-width="4" paint-order="stroke">${c}</text>`).join('')}
      <text data-status x="150" y="393" text-anchor="middle"/></svg>
    <svg viewBox="0 0 580 410">
      <text x="82" y="24">${t('İletim · 6 saniye','Conduction · 6 seconds')}</text>
      ${['SA','AV','His–P',t('EKG','ECG')].map((v,i)=>`<text x="10" y="${[56,99,142,220][i]}">${v}</text><path stroke="#48676b" d="M82 ${[50,93,136,215][i]}H562"/>`).join('')}
      ${beats.map(b=>`<path stroke="${b.blocked?'#ff967b':'#85f5d3'}" stroke-width="3" fill="none" d="M${x(b.at)} 50L${x(b.at+70)} 93${b.blocked?'m-5 -5l10 10m0 -10l-10 10':'L'+x(b.at+b.delay)+' 136'}"/>`).join('')}
      <path d="${ecg}" fill="none" stroke="#92f6d9" stroke-width="2"/>
      <path data-now stroke="#ffe68b" stroke-width="2"/>
      <text x="10" y="272">${cell==='nodal'?'SA':'Purkinje'} · ${t('Aksiyon potansiyeli · 2,4 sn','Action potential · 2.4 s')}</text>
      <path d="${trace(combineEffects([substrate]))}" fill="none" stroke="#d9dddd" stroke-dasharray="4 4" stroke-width="2"/>
      <path d="${trace(fx)}" fill="none" stroke="#ffc276" stroke-width="2.5"/><path data-apnow stroke="white"/>
      <text x="82" y="404">${t('Kesikli çizgi · İlaçsız','Dashed · Baseline')}</text></svg></div>
    <small>${t('Şematik örnek. PR tüm AV iletimi kapsar. His–Purkinje sırası iletilen uyarıyı gösterir. Alttaki hücre modeli ayrı zaman ölçeğindedir.','Illustrative example. PR includes the full AV conduction interval. The His–Purkinje row shows conducted beats. The cell model has its own time scale.')}</small>
    <a href="#/antiarrhythmics">${t('İyon kanallarını incele','Explore ion channels')}</a> · <a href="https://doi.org/10.1161/CIR.0000000000000628">ACC/AHA/HRS</a> · <a href="https://doi.org/10.1161/CIRCEP.118.006953">Adenosine</a>`;
  const get=s=>el.querySelector(s);
  return u=>{
    const ms=u*6000;
    const b=beats.filter(v=>v.at<=ms).at(-1);
    const dt=b?ms-b.at:-1;
    const block=b?.blocked&&dt>=70&&dt<650;
    const active=dt<0?-1:dt<70?0:dt<b.delay?1:!b.blocked&&dt<b.delay+qrs?2:-1;
    el.querySelectorAll('[data-node]').forEach((n,i)=>{
      n.setAttribute('fill',block&&i===1?'#fd624a':active===i?'#ffec86':'#214952');
      n.setAttribute('r',active===i||block&&i===1?15:8);
    });
    get('[data-status]').textContent=block?t('AV blok','AV block'):['SA','AV','His–Purkinje'][active]||'';
    get('[data-now]').setAttribute('d',`M${x(ms)} 36V235`);
    get('[data-apnow]').setAttribute('d',`M${82+(ms%2400)/5} 285V383`);
  };
}
