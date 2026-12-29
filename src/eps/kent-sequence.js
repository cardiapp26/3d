import {beat,sample,windowMs} from './ap-signal-model.js';

// Consecutive synthetic RV-paced beats, 500 ms apart. Show the first 320 ms of each.
export const kentBeats=[148,132,114,null].map((k,i)=>{
  const b=beat('ap',i===3?'vaBlock':'vaPace','posterior');
  const a=k===null?null:k+27;
  return {...b,k,spike:k,a,auto:i===1||i===2,rf:i===1||i===2,
    cs:a===null?[null,null,null]:[a+20,a+2,a+18]};
});
export function kentOverview(t){
  const labels=[t('RF öncesi','Before RF'),'RF 1','RF 2',t('RF sonrası','After RF')];
  return `<b>${t('Sabit RV pacing · 500 ms çevrim · Her vurunun ilk 320 ms’si','Fixed RV pacing · 500 ms cycle · First 320 ms of each beat')}</b>
    <div class="kent-beats">${kentBeats.map((b,i)=>{
      const d=Array.from({length:windowMs+1},(_,ms)=>(ms?'L':'M')+ms+' '+(42-23*sample(b,ms)[6]).toFixed(2)).join('');
      return `<button data-kent="${i}">${labels[i]} · VA ${b.a===null?'—':(b.a-b.v)+' ms'}
        <svg viewBox="0 0 320 90" aria-hidden="true" style="min-width:0">
        <path stroke="#ff8194" d="M${b.v} 6V81"/>
        ${b.a===null?'':`<path stroke="#ffcd68" d="M${b.a} 6V81"/><path stroke="#52ffc4" d="M${b.k} 6V81"/>`}
        <path d="${d}" fill="none" stroke="white" stroke-width="2"/>
        </svg></button>`;
    }).join('')}</div>`;
}
export function kentText(i,t){
  return [
    t('RV uyarısı ventrikülü yakalar. Lokal V’den sonra impuls sol posterior aksesuar yoldan atriyuma döner. ABL distal kayıtta V → Kent → A sırasını izleyin.',
      'RV pacing captures the ventricle. The impulse returns via the left posterior accessory pathway. Follow V → Kent → A on distal ABL.'),
    t('RF ile ısınan yol dokusunda geçici spontan aktivite ortaya çıkabilir. Turuncu odağın ürettiği impuls, ventrikülden beklenen dalgadan önce atriyuma ulaşır. Lokal V değişmedi, A erkene geldi.',
      'RF heating can trigger transient spontaneous pathway activity. The orange focus reaches the atrium ahead of the expected ventricular wave. Local V is unchanged while A advances.'),
    t('Kent sinyali artık lokal V’den bile önce. Kent–A hâlâ 27 ms. Kısalan V–A, iki olay arasındaki zaman farkıdır. Bu vuruda A’yı başlatan V değil, otomatik odaktır.',
      'Kent now precedes local V. Kent–A remains 27 ms. The shorter V–A is a time difference. The automatic focus initiates A independently of local V.'),
    t('Bu modelde RF hasarı yolun elektriksel devamlılığını keser. Kırmızı halkada iletim durur. RV ve lokal V sürer, Kent ve retrograd A kaybolur. Başka bir retrograd yol varsayılmadığı için VA ölçülemez.',
      'In this model RF injury interrupts conduction at the red ring. RV and local V persist while Kent and retrograde A disappear. With no alternative retrograde route, VA is unmeasurable.')
  ][i];
}
