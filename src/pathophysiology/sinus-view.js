import { createCycleClock, createMotionBar } from './cycle-clock.js';
import { axes, leads } from './lead-vectors.js';
import { mountSinusHeart } from './sinus-heart.js';
import { cycle, stages, sinusVector, voltage } from './sinus-model.js';
import './sinus.css';

const explanations=[
  ['Sinüs düğümünden çıkan uyarı önce sağ, sonra sol atriyuma yayılır. Aşağı ve sola yönelen bileşke II’de pozitif P oluşturur. V1’de geç sol atriyal aktivasyon negatif olabilir.',
   'Sinus activation spreads from the right to the left atrium. The inferior and leftward resultant makes P upright in II. Late left atrial activation can turn P negative in V1.'],
  ['PR segmentinde AV düğüm iletimi yavaşlatır. His demeti ve dalları uyarıyı ventriküllere taşır. İletim dokusunun küçük kütlesi yüzeyde çok az sapma oluşturur.',
   'AV nodal delay is followed by conduction through the His bundle and branches. These small structures generate little surface voltage during the PR segment.'],
  ['Septum önce soldan sağa aktive olur. V1’de küçük r, V6’da küçük q oluşur. Ardından sol ventrikülün büyük kas kütlesi baskın gelir. V1’de derin S, V6’da yüksek R görülür.',
   'Left-to-right septal activation gives a small r in V1 and q in V6. The larger left ventricular mass then dominates, giving a deep S in V1 and tall R in V6.'],
  ['Ventrikül hücrelerinin çoğu depolarizedir. Aralarındaki voltaj farkı küçük olduğundan ST segmenti bazal çizgiye yakındır.',
   'Most ventricular cells are depolarized. Small voltage differences between regions keep ST close to baseline.'],
  ['Ventriküller farklı zamanlarda toparlanır. Repolarizasyonun elektriksel işareti depolarizasyonun tersidir. Toparlanma sırası da ters olduğunda T ve ana QRS aynı yönde olabilir. II ve V6’yı karşılaştırın.',
   'Ventricular regions recover at different times. Repolarization has the opposite electrical sign to depolarization. Reversing the sequence as well can give T the same polarity as the main QRS. Compare II and V6.'],
  ['Toparlanma tamamlandı. Bir sonraki sinüs uyarısına kadar net elektriksel vektör sıfıra yakındır.',
   'Recovery is complete. The net electrical vector is near zero until the next sinus impulse.']
];

function trace(j){
  const y=ms=>76-48*voltage(sinusVector(ms),axes[j],j);
  const d=Array.from({length:401},(_,i)=>(i?'L':'M')+i*.5+' '+y(i*2).toFixed(2)).join('');
  return `<button type="button" data-sinus-lead="${leads[j]}"><b>${leads[j]}</b>
    <svg aria-hidden="true" viewBox="0 0 200 132">
    <path d="M0 76H200" stroke="#bbb"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4"/>
    <path data-line-time d="M0 0V132" stroke="#ba7620" stroke-width="1.6"/>
    <circle r="4" fill="#ad501d"/></svg></button>`;
}

export function createSinusView({container,lang}){
  const root=document.createElement('section');
  root.className='rl sinus-view';
  container.append(root);
  const t=(tr,en)=>lang==='en'?en:tr;
  const clock=createCycleClock({bpm:75,speed:.25});
  const bar=createMotionBar(clock,{getLang:()=>lang,label:{tr:'Sinüs · 75/dk',en:'Sinus · 75 bpm'}});
  root.innerHTML=`<h3></h3><div class="sinus-steps">${stages.map(([name])=>`<button type="button" class="preset-pill">${name}</button>`).join('')}<output></output></div>
    <p class="rl-reading"></p>
    <div class="rl-figures">
      <figure><figcaption id="sinus-atlas"></figcaption><svg aria-labelledby="sinus-atlas" viewBox="0 0 520 400"></svg>
        <p class="sinus-key"></p><strong class="sinus-value"></strong></figure>
      <figure><figcaption class="sinus-label"></figcaption><div class="sinus-leads">${[0,3,6,9,1,4,7,10,2,5,8,11].map(trace).join('')}</div>
      <svg aria-hidden="true" class="sinus-detail" viewBox="0 0 600 156">
        <g fill="#146454" font-size="16" font-weight="700" text-anchor="middle">
          <text x="41" y="19">P</text><text x="161" y="19">QRS</text><text x="348" y="19">T</text>
          <text x="562" y="19" data-selected-name></text>
        </g>
        <path d="M0 86H600" stroke="#a5b6b1"/>
        <path data-detail-wave stroke="#143d39" stroke-width="2.5" fill="none"/>
        <path data-detail-time d="M0 23V154" stroke="#b96614" stroke-width="2"/>
        <circle r="4.5" fill="#ad501d"/>
      </svg></figure>
    </div><small></small>
    <a href="https://www.merckmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography">Merck Manual · Electrocardiography</a>`;
  const q=s=>root.querySelector(s);
  q('h3').after(bar.element);
  const atlas=mountSinusHeart(q('svg'));
  const steps=[...root.querySelectorAll('.sinus-steps button')];
  const cards=leads.map(lead=>{
    const button=q(`[data-sinus-lead="${lead}"]`);
    return {button,line:button.querySelector('path[data-line-time]'),dot:button.querySelector('circle')};
  });
  let selected=1,heart,previous=-1;
  function draw(state=clock.getState()){
    bar.render(state);
    const ms=Math.floor(state.phase*cycle+.00001);
    const stage=stages.findLastIndex(([,start])=>ms>=start);
    if(previous!==stage){
      previous=stage;
      steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stage)));
      q('.rl-reading').textContent=t(...explanations[stage]);
    }
    q('output').textContent=ms+' ms';
    const v=sinusVector(ms);
    const value=voltage(v,axes[selected],selected);
    // Enlarge small vectors for legibility, preserving angles and component ratios.
    const gain=1/Math.max(.25,Math.hypot(...v));
    heart(ms);
    atlas.vector(v[0]*gain,v[1]*gain,{z:v[2]*gain,lead:leads[selected],axis:axes[selected],value:value*gain/(selected>=3&&selected<6?Math.sqrt(3)/2:1)});
    cards.forEach(({line,dot},j)=>{
      line.setAttribute('transform',`translate(${ms/4} 0)`);
      dot.setAttribute('cx',ms/4);
      dot.setAttribute('cy',76-48*voltage(v,axes[j],j));
    });
    q('[data-detail-time]').setAttribute('transform',`translate(${ms*.75} 0)`);
    const dot=q('.sinus-detail circle');
    dot.setAttribute('cx',ms*.75);
    dot.setAttribute('cy',86-48*value);
    const sign=Math.abs(value)<.005?t('Bazal çizgi','Baseline'):value>0?t('Pozitif kutba doğru','Toward the positive pole'):t('Pozitif kutuptan uzağa','Away from the positive pole');
    q('.sinus-value').textContent=`${leads[selected]} · ${value.toFixed(2)} mV · ${sign}`;
  }
  function localize(){
    previous=-1;
    bar.setLanguage();
    q('h3').textContent=t('Normal sinüs ritmi · Bir vurunun oluşumu','Normal sinus rhythm · One heartbeat');
    q('#sinus-atlas').textContent=t('3B kalp · Sarı uyarı cephesi, mavi toparlanma','3D heart · Yellow activation, blue recovery');
    q('.sinus-label').textContent=t('12 derivasyon · İncelemek için birini seçin','12 leads · Select one to explore');
    q('.sinus-key').textContent=t('Turkuaz ok net elektriksel vektörü, mor ok seçilen eksendeki izdüşümünü gösterir. Kesikli çizgi pozitif kutba uzanır.','Teal shows the net electrical vector. Purple shows its projection onto the selected axis. The dotted line points to the positive pole.');
    q('small').textContent=t('Faz seçerek animasyonu durdurun. PR 170 ms · QRS 90 ms · QT 380 ms. Tek bir temsili dipolden üretilen EKG. Göğüs eksenleri ve toparlanma sırası yaklaşık, küçük oklar büyütülmüştür.','Select a phase to pause. PR 170 ms · QRS 90 ms · QT 380 ms. ECG from a single illustrative dipole. Chest axes and recovery sequence are approximate. Small arrows are enlarged.');
    heart=atlas.select('sinus',{},lang,false);
    draw();
  }
  steps.forEach((b,i)=>b.onclick=()=>clock.seek(stages[i][2]/cycle));
  function select(i){
    selected=i;
    q('[data-selected-name]').textContent=leads[i];
    q('[data-detail-wave]').setAttribute('d',Array.from({length:cycle+1},(_,ms)=>
      (ms?'L':'M')+ms*.75+' '+(86-48*voltage(sinusVector(ms),axes[i],i)).toFixed(2)).join(''));
    cards.forEach(({button},j)=>button.setAttribute('aria-pressed',String(j===i)));
    draw();
  }
  cards.forEach(({button},i)=>button.onclick=()=>select(i));
  localize();
  select(selected);
  const unsubscribe=clock.subscribe(draw);
  return {updateLanguage(next){lang=next;localize();},destroy(){unsubscribe();clock.destroy();atlas.destroy();root.remove();}};
}
