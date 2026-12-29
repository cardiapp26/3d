import './lead-vectors.css';

export const leads=['I','II','III','aVR','aVL','aVF','V1','V2','V3','V4','V5','V6'];

// Limb axes in the frontal plane. Chest directions are approximate transverse radii.
export const axes=[0,60,120,-150,-30,90].map(deg=>{
  const a=deg*Math.PI/180;
  return [Math.cos(a),-Math.sin(a),0];
}).concat([-30,0,24,48,70,90].map(deg=>{
  const a=deg*Math.PI/180;
  return [Math.sin(a),0,Math.cos(a)];
}));

// Invert the ideal Einthoven triangle. Atlas +X is patient left, +Y superior.
export function frontal(i,ii){
  return [i,(i-2*ii)/Math.sqrt(3)];
}

// Follow the ECG templates, not a second, independently timed activation model.
export function vectorLesson(host,{lang,width,signals,atlas,seek,initial}){
  const t=(tr,en)=>lang==='en'?en:tr;
  const samples=signals.map(fn=>Array.from({length:width+1},(_,ms)=>fn(ms)));
  const scale=Math.max(...samples.flat().map(Math.abs))||1;
  const frontScale=Math.max(...samples[0].map((x,k)=>Math.hypot(...frontal(x,samples[1][k]))))||1;
  const positive=t('pozitif','positive'),negative=t('negatif','negative');
  const neutral=t('izoelektrik','isoelectric');
  const direction=sign=>sign>0?t('Pozitif kutba doğru ↑','Toward the positive pole ↑'):
    sign<0?t('Pozitif kutuptan uzağa ↓','Away from the positive pole ↓'):t('Net izdüşüm çok küçük','Little net projection');
  const rows=samples.map((values,j)=>{
    const peak=Math.max(...values.map(Math.abs));
    // Ignore tiny tails and interpolation noise when describing the phases.
    const threshold=Math.max(.025*scale,.09*peak);
    const phases=[];
    values.forEach((v,k)=>{
      if(Math.abs(v)<=threshold)return;
      const last=phases.at(-1),sign=Math.sign(v);
      if(last?.sign!==sign)phases.push({sign,k});
      else if(Math.abs(v)>Math.abs(values[last.k]))last.k=k;
    });
    const shape=phases.length>2?t('çok fazlı','multiphasic'):phases.length===2?t('bifazik','biphasic'):
      phases.length?(phases[0].sign>0?positive:negative):neutral;
    const path=values.map((v,k)=>(k?'L':'M')+(k*100/width).toFixed(1)+' '+(19-v*17/scale).toFixed(2)).join('');
    return {shape,phases,path,lead:leads[j]};
  });
  host.className='lead-vectors';
  host.innerHTML=`<strong>${t('Vektör ve derivasyonlar','Vector and leads')} · ${initial}</strong>
    <p>${t('Turkuaz ok I ve II’den hesaplanan anlık frontal bileşkedir. Mor kesikli çizgi seçili derivasyonun yaklaşık eksenini, mor ok bu eksendeki bileşeni gösterir. Her kartta sağ yön pozitif kutbu gösterir. Çizgi o derivasyondaki dalgayı, ok anlık izdüşümü gösterir.','Teal shows the instantaneous frontal resultant from I and II. The dashed purple axis points to the selected positive pole. The purple arrow shows the component along this axis. Right points to the positive pole in each card. The trace shows the waveform and the arrow its instantaneous projection.')}</p>
    <div class="lv-cards">${rows.map(r=>`<button type="button" data-axis="${r.lead}">
      <b>${r.lead}</b><svg viewBox="-2 -2 104 60" aria-hidden="true">
      <path d="M0 19H100 M0 48H100" stroke="#98b5ac"/>
      <path d="${r.path}" fill="none" stroke="currentColor" stroke-width="2.2"/>
      <path data-now stroke="#c68513" stroke-width="2" d="M0 0V38"/>
      <path data-projection stroke-width="3" fill="none"/></svg><span>${r.phases.map(p=>p.sign>0?'+':'−').join('')||'≈0'}</span></button>`).join('')}</div>
    <div class="lv-detail"><strong></strong><span></span><div></div></div>
    <label>${initial} <input type="range" min="0" max="${width}" value="0"><output></output></label>
    <small>${t('Bir derivasyon seçin. Faz düğmeleri ilgili tepeyi durdurur. İzdüşüm yön değiştirirse dalga bazal çizgiyi geçer. Dik yön veya karşıt kuvvetlerin dengelenmesi küçük sapma oluşturabilir. V1–V6 kendi örnek eğrilerinden okunur. Bu gösterim 3B dokudan hesaplanmış bir EKG değildir.','Pick a lead. Phase buttons freeze each peak. A reversal crosses the baseline. Perpendicular or cancelling forces can produce a small deflection. V1–V6 use their own example traces. These are illustrative ECGs, not computed from the 3D tissue.')}</small>
    <a href="https://www.ncbi.nlm.nih.gov/books/NBK549803/">ECG · NCBI</a>`;
  const cards=[...host.querySelectorAll('[data-axis]')];
  const cursors=cards.map(b=>b.querySelector('[data-now]'));
  const arrows=cards.map(b=>b.querySelector('[data-projection]'));
  const detail=host.querySelector('.lv-detail'),range=host.querySelector('input'),time=host.querySelector('output');
  let selected=Number(atlas?.selectedLead??6),last=-1;
  function choose(j){
    selected=j;
    if(atlas)atlas.selectedLead=j;
    const r=rows[j];
    cards.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===j)));
    detail.querySelector('strong').textContent=r.lead+' · '+r.shape;
    const steps=detail.querySelector('div');
    steps.replaceChildren();
    for(const {sign,k} of r.phases){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=k+' ms · '+direction(sign);
      button.onclick=()=>seek(k);
      steps.append(button);
    }
    draw(last);
  }
  function draw(ms){
    last=ms;
    const active=ms>=-.001&&ms<=width+.001;
    const k=Math.max(0,Math.min(width,Math.round(ms)));
    const [x,y]=frontal(samples[0][k],samples[1][k]);
    atlas?.vector(active?x/frontScale:0,active?y/frontScale:0,{
      axis:axes[selected],lead:leads[selected],value:active?samples[selected][k]/scale:0
    });
    if(!active&&host.dataset.active==='false')return;
    host.dataset.active=String(active);
    range.value=k;
    time.textContent=active?k+' ms':'—';
    for(let j=0;j<12;j++){
      const v=active?samples[j][k]/scale:0;
      const end=50+46*v,tail=end-Math.sign(v)*Math.min(5,Math.abs(v)*25);
      cursors[j].setAttribute('transform',`translate(${100*k/width} 0)`);
      arrows[j].setAttribute('stroke',v>0?'#008672':'#b43b34');
      arrows[j].setAttribute('d',Math.abs(v)<.025?'':`M50 48H${end} M${tail} 44L${end} 48L${tail} 52`);
    }
    const v=samples[selected][k]/scale;
    detail.querySelector('span').textContent=active?direction(Math.abs(v)<.025?0:v):t('Dalga aralığı dışında','Outside the wave');
  }
  if(initial==='P′')range.parentElement.remove();
  else range.oninput=()=>seek(+range.value);
  cards.forEach((b,j)=>b.onclick=()=>choose(j));
  choose(selected);
  return draw;
}
