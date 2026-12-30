// One illustrative recording window. Times in ms, membrane potential in mV.
// ECG is a separate tissue-level example, not a scaled intracellular voltage.
export const duration = 1200;
const ease = x => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, x)))) / 2;
const pulse = (ms, start, peak, end) => ms < peak
  ? ease((ms-start)/(peak-start)) : ease((end-ms)/(end-peak));

function action(ms, initial = -90) {
  if (ms < 0) return -90;
  if (ms < 6) return initial + (32-initial)*ease(ms/6);
  if (ms < 28) return 32-21*ease((ms-6)/22);
  if (ms < 180) return 11-14*ease((ms-28)/152);
  return -3-87*ease((ms-180)/120);
}

export function dadFrame(ms, triggered) {
  const beat = ms-180;
  const ectopic = triggered && ms >= 740;
  const local = ectopic ? ms-740 : beat;
  const leak = pulse(ms,600,700,860);
  const ca = .08 + .9*pulse(beat,12,105,380) + (triggered ? .46 : .25)*leak
    + (triggered ? .76*pulse(ms,752,852,1130) : 0);
  const vm = ectopic ? action(local,-65) : action(beat)
    + (triggered ? 25 : 15)*pulse(ms,630,740,895);
  const ecg = .13*pulse(ms,20,70,115) - .12*pulse(beat,0,12,23)
    + pulse(beat,15,36,53) - .27*pulse(beat,44,61,85) + .3*pulse(beat,170,252,326)
    + (ectopic ? 1.1*pulse(local,0,48,103) - .53*pulse(local,83,116,154)
      - .34*pulse(local,175,266,361) : 0);
  return {vm, ecg, ca, local, leak,
    shortening: .28*pulse(beat,45,174,415) + (triggered ? .21*pulse(ms-740,45,174,415) : 0),
    step: ms<180 ? 0 : ms<480 ? 1 : ms<600 ? 2 : ms<630 ? 3 : ms<740 ? 4 : 5};
}

export function dadChart(t, triggered) {
  const x = ms => 76+ms*.45;
  const y = [v=>94-65*v, v=>192-(v+90)*.56, v=>277-v*42];
  const rows = ['ca','vm','ecg'];
  const colors = ['#ffb5dc','#88e7cf','#f3f8fd'];
  const traces = rows.map((key,i)=>{
    const d = Array.from({length:601},(_,j)=>{
      const ms = j*2;
      return (j?'L':'M')+x(ms).toFixed(1)+' '+y[i](dadFrame(ms,triggered)[key]).toFixed(2);
    }).join('');
    return `<path data-trace="${key}" d="${d}" fill="none" stroke="${colors[i]}" stroke-width="3"/>`;
  }).join('');
  return `<svg viewBox="0 0 640 364" role="img" aria-label="${t('Sitozolik kalsiyum, aksiyon potansiyeli ve EKG','Cytosolic calcium, action potential and ECG')}">
    <rect width="640" height="364" fill="#102b35"/>
    <rect x="346" width="63" y="14" height="302" fill="#ffcf73" opacity=".12"/>
    ${[0,200,400,600,800,1000,1200].map(ms=>`<path d="M${x(ms)} 16V318" stroke="#35525b"/>
      <text x="${x(ms)}" y="344" text-anchor="middle">${ms}</text>`).join('')}
    <text x="14" y="344">ms</text>
    <path d="M10 105H630M10 210H630" stroke="#48606a"/>
    <text x="12" y="62" fill="#ffb5dc">Ca²⁺</text>
    <text x="180" y="127" fill="#88e7cf">${t("Aksiyon potansiyeli","Action potential")}</text>
    <text x="12" y="145" fill="#88e7cf">Vₘ</text><text x="12" y="166">mV</text>
    <text x="12" y="282">${t('EKG','ECG')}</text>
    <path d="M76 178H616" stroke="#ffcf73" stroke-dasharray="6 6"/>
    <text x="81" y="171" fill="#ffcf73">−65</text>
    <text x="350" y="124" fill="#ffcf73">DAD</text>
    <text x="346" y="31" fill="#ffcf73">RyR2</text>
    <text x="144" y="236">QRS</text>
    <text x="462" y="235" fill="#ffcf73">${triggered?t('VES','PVC'):t('Ek QRS yok','No extra QRS')}</text>
    ${traces}
    <g data-cursor><path d="M0 10V318" stroke="#ffcf73" stroke-width="2"/>
      ${rows.map(()=>'<circle r="5" fill="#ffcf73" stroke="#102b35"/>').join('')}</g></svg>`;
}

export function dadCaption(t, step, triggered) {
  return [
    t('Na⁺/K⁺ pompasının güçlü inhibisyonu hücre içi Na⁺’yı artırır. NCX ile net Ca²⁺ atılımı azalır ve SR aşırı dolar.',
      'Strong Na⁺/K⁺ pump inhibition raises intracellular Na⁺. Net Ca²⁺ extrusion via NCX falls and the SR becomes overloaded.'),
    t('Sinüs vurusu ventrikülü uyarır. L tipi Ca²⁺ girişi RyR2’yi açar. İlk QRS normaldir.',
      'A sinus beat activates the ventricle. L-type Ca²⁺ entry opens RyR2. The first QRS is normal.'),
    t('Repolarizasyon tamamlandı. Hücre faz 4’te, depo hâlâ aşırı yüklü.',
      'Repolarization is complete. The cell is in phase 4 with an overloaded store.'),
    t('Yeni bir aksiyon potansiyeli olmadan RyR2 açılır. Sitozolik Ca²⁺ yeniden yükselir.',
      'RyR2 opens spontaneously without a new action potential. Cytosolic Ca²⁺ rises again.'),
    t('Ca²⁺ artışı ileri NCX akımını güçlendirir. 1 Ca²⁺ dışarı, 3 Na⁺ içeri. Net +1 yük girişi gecikmiş art depolarizasyonu (DAD) oluşturur.',
      'Rising Ca²⁺ drives forward NCX. One Ca²⁺ exits and three Na⁺ enter. Net entry of one positive charge produces a delayed afterdepolarization (DAD).'),
    triggered ? t('Eşik aşılınca hızlı Na⁺ kanalları açılır. Tetiklenen uyarı çevre miyokarda yayılırsa EKG’de erken, geniş QRS görülür.',
      'At threshold fast Na⁺ channels open. If the triggered impulse propagates, a premature wide QRS appears on the ECG.')
      : t('DAD eşik altında söner. Yeni aksiyon potansiyeli oluşmaz. Yüzey EKG’sinde ek QRS yoktur.',
        'The DAD subsides below threshold. No new action potential or extra surface QRS occurs.')
  ][step];
}
