// Each row follows a fall in perfusion. Highlighted changes compare the same
// stimulus with vs without a drug, not absolute hormone concentrations.
const effects = [
  { targets:['ace'], changes:['ang2','at1','tone','aldo','mr','retention','volume'] },
  { targets:['at1'], changes:['tone','aldo','mr','retention','volume'] },
  { targets:['calcium'], changes:['resistance'] },
  { targets:['ncc'], changes:['distal','filling'] },
  { targets:['heart','kidney'], changes:['output','renin','ang1','ang2','at1','tone','aldo','mr','retention','volume'] },
  { targets:['mr'], changes:['retention','volume'] }
];

export function pathwayMarkup(drug, lang) {
  const t=(a,b)=>lang==='en'?b:a;
  const effect=effects[drug];
  const node=(key,title,normal,reduced,step,blocked) => {
    const target=effect?.targets.includes(key), changed=effect?.changes.includes(key);
    const mode=target?'block':changed?'lower':'signal';
    const caption=target ? blocked : changed ? reduced : normal;
    return `<li data-node="${key}" data-mode="${mode}" style="--step:${step}">
      <b>${title}</b><span>${target?'⊣ ':''}${caption}</span></li>`;
  };
  const row=(title,...nodes)=>`<div class="bp-route"><h4>${title}</h4><ol>${nodes.join('')}</ol></div>`;
  const low=t('Daha az','Less');
  const blocked=t('Bloke','Blocked');
  return [
    row(t('Barorefleks · Saniyeler','Baroreflex · Seconds'),
      node('pressure',t('Arter basıncı','Blood pressure'),t('Düşer','Falls'),null,0),
      node('stretch',t('Karotis ve aort','Carotid and aorta'),t('Gerilme ↓','Stretch ↓'),null,1),
      node('afferent',t('IX ve X. sinir','Nerves IX and X'),t('Uyarı sıklığı ↓','Firing rate ↓'),null,2),
      node('medulla',t('Beyin sapı','Brainstem'),t('Sempatik ↑ · Vagus ↓','Sympathetic ↑ · Vagal ↓'),null,3)),
    row(t('Sempatik yanıt · Kalp ve damar paralel çalışır','Sympathetic response · Parallel cardiac and vascular branches'),
      node('heart',t('Kalp · β₁','Heart · β₁'),t('Hız ve kasılma ↑','Rate and force ↑'),null,4,blocked),
      node('output',t('Kalp debisi','Cardiac output'),t('Artar','Increases'),t('Artış sınırlı','Rise limited'),5),
      node('calcium',t('Arteriyol · L tipi Ca²⁺','Arteriole · L-type Ca²⁺'),t('Kasılma ↑','Contraction ↑'),null,4,blocked),
      node('resistance',t('Damar direnci','Resistance'),t('Artar','Increases'),t('Artış sınırlı','Rise limited'),5)),
    row(t('RAAS · Düşük böbrek perfüzyonu ve sempatik uyarı','RAAS · Low renal perfusion and sympathetic input'),
      node('kidney',t('Böbrek · β₁','Kidney · β₁'),t('Uyarı ↑','Input ↑'),null,4,blocked),
      node('renin',t('Renin','Renin'),t('Salınım ↑','Release ↑'),t('β₁ uyarısı ↓','β₁ input ↓'),5),
      node('ang1',t('Anjiyotensinojen','Angiotensinogen'),t('Ang I oluşur','Forms Ang I'),t('Ang I ↓','Ang I ↓'),6),
      node('ace','ACE','Ang I → Ang II',null,7,t('Dönüşüm ↓','Conversion ↓')),
      node('ang2','Ang II',t('Artar','Increases'),low,8),
      node('at1','AT₁',t('Aktif','Active'),t('Uyarı ↓','Input ↓'),9,blocked)),
    row(t('AT₁ yanıtı · Damar ve adrenal korteks','AT₁ response · Vascular and adrenal branches'),
      node('tone',t('Arteriyol','Arteriole'),t('Daralma ↑','Constriction ↑'),t('Daralma ↓','Constriction ↓'),10),
      node('aldo',t('Aldosteron','Aldosterone'),t('Salınım ↑','Release ↑'),t('AT₁ uyarısı ↓','AT₁ input ↓'),10),
      node('mr',t('Toplayıcı kanal · MR','Collecting duct · MR'),t('Etkinlik ↑','Activity ↑'),low,11,blocked),
      node('retention',t('Na⁺ ve su','Na⁺ and water'),t('Tutulum ↑','Retention ↑'),t('Tutulum ↓','Retention ↓'),12),
      node('volume',t('Dolaşan hacim','Blood volume'),t('Artar','Increases'),t('Artış sınırlı','Rise limited'),13)),
    row(t('Distal tübül · RAAS’tan ayrı ilaç hedefi','Distal tubule · Separate drug target outside RAAS'),
      node('ncc','Na⁺/Cl⁻ · NCC',t('Taşıyıcı aktif','Transport active'),null,0,blocked),
      node('distal',t('Sodyum','Sodium'),t('Geri emilim','Reabsorption'),t('Geri emilim ↓','Reabsorption ↓'),1),
      node('filling',t('Ventrikül dolumu','Ventricular filling'),t('Hacimle desteklenir','Supported by volume'),t('Erken dönemde ↓','Initially ↓'),2))
  ].join('');
}
