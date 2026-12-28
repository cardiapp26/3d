export const findings=[
  ['as','Aort darlığı','Aortic stenosis',
    'Sağ 2. interkostal aralıkta sternum yanında diyaframla dinleyin. Üfürüm karotislere yayılabilir.',
    'Use the diaphragm at the right second intercostal space beside the sternum. Listen for radiation toward the carotids.',
    'Dar aort kapağından geçen sistolik akım hızlanıp yavaşlarken kaba üfürüm önce artar sonra azalır. Karotis nabzı küçük ve geç olabilir.',
    'Flow accelerates then slows through the narrowed aortic valve, producing a harsh diamond-shaped systolic murmur. The carotid pulse may be small and delayed.'],
  ['ms','Mitral darlığı','Mitral stenosis',
    'Hasta sol yanına yatarken apeksi çanla hafifçe dinleyin. Ekspirasyon sonunda düşük frekanslı rulmana odaklanın.',
    'Use the bell lightly at the apex in the left lateral position. Listen at end expiration for a low rumble.',
    'Hareketli darlıklı kapakta S2’den sonra açılma sesi duyulabilir. Sinüs ritminde atriyal kasılma rulmanı sistol öncesinde artırır. Atriyal fibrilasyonda bu vurgu kaybolur.',
    'A mobile stenotic valve can produce an opening snap after S2. In sinus rhythm atrial contraction accentuates the rumble before S1. This accentuation is lost in atrial fibrillation.'],
  ['mr','Mitral yetersizliği','Mitral regurgitation',
    'Apekste diyaframla dinleyin. Sol aksillaya yayılımı ve izometrik el sıkmayla değişimi izleyin.',
    'Listen with the diaphragm at the apex. Follow radiation toward the left axilla and compare sustained handgrip.',
    'Sol ventrikülden sol atriyuma sistol boyunca geri akım, S1’den S2’ye kadar üfleyici bir üfürüm oluşturabilir. El sıkma ard yükü artırarak üfürümü güçlendirebilir.',
    'Backflow from the left ventricle to the left atrium can produce a blowing murmur from S1 to S2. Handgrip raises afterload and can intensify it.'],
  ['mvp','Mitral kapak prolapsusu','Mitral valve prolapse',
    'Apekste diyaframla sistolik kliğe ve onu izleyen geç sistolik üfürüme odaklanın.',
    'Use the diaphragm at the apex. Listen for a systolic click followed by a late systolic murmur.',
    'Ayağa kalkınca sol ventrikül doluşu azalır. Prolapsus daha erken başlar, klik S1’e yaklaşır ve eşlik eden kaçak üfürümü uzar.',
    'Standing reduces left ventricular filling. Prolapse occurs sooner, moving the click closer to S1 and lengthening the associated regurgitant murmur.'],
  ['ts','Triküspit darlığı','Tricuspid stenosis',
    'Sol alt sternal kenarda çanla dinleyin. İnspiryumda diyastolik rulmanı karşılaştırın.',
    'Listen with the bell at the lower left sternal border. Compare the diastolic rumble during inspiration.',
    'İnspiryumda sağ kalbe venöz dönüş artar. Darlıklı triküspit kapaktan geçen akım arttıkça rulman belirginleşebilir. Sinüs ritminde juguler a dalgası büyük olabilir.',
    'Inspiration increases right-sided venous return. More flow through the narrowed valve can accentuate the rumble. Prominent jugular a waves may accompany sinus rhythm.'],
  ['tr','Triküspit yetersizliği','Tricuspid regurgitation',
    'Sol alt sternal kenarda sistolik üfürümü dinleyin. İnspiryumla artışa dikkat edin.',
    'Listen along the lower left sternal border for a systolic murmur that grows louder during inspiration.',
    'Sağ ventrikülden sağ atriyuma kaçak holosistolik üfürüme neden olabilir. İnspiryumla artış Carvallo bulgusudur. Juguler venlerde belirgin sistolik v dalgaları görülebilir.',
    'Backflow into the right atrium can cause a holosystolic murmur. Inspiratory augmentation is Carvallo’s sign. Prominent systolic jugular v waves may be visible.'],
  ['ps','Pulmoner darlık','Pulmonary stenosis',
    'Sol 2. interkostal aralıkta sternum yanında diyaframla dinleyin. İnspiryumla karşılaştırın.',
    'Use the diaphragm at the upper left sternal border in the second intercostal space. Compare inspiration.',
    'Sağ ventrikülün darlıklı kapaktan kan atması sistolik ejeksiyon üfürümü oluşturur. Uzamış ejeksiyon P2’yi geciktirip S2 çiftleşmesini genişletebilir.',
    'Right ventricular ejection through a narrowed valve produces a systolic ejection murmur. Prolonged ejection can delay P2 and widen the split of S2.'],
  ['pr','Pulmoner yetersizlik','Pulmonary regurgitation',
    'Sol üst sternal kenarda diyaframla P2’nin hemen sonrasını dinleyin.',
    'Listen with the diaphragm at the upper left sternal border immediately after P2.',
    'Pulmoner hipertansiyonda pulmoner arterden sağ ventriküle kaçak tiz, giderek azalan erken diyastolik Graham Steell üfürümüne neden olabilir.',
    'With pulmonary hypertension, backflow from the pulmonary artery to the right ventricle may produce a high-pitched early diastolic decrescendo, the Graham Steell murmur.']
];

export const sites={as:[250,350],ms:[480,505],mr:[480,505],mvp:[480,505],ts:[382,508],tr:[382,508],ps:[376,350],pr:[376,350]};
export const maneuvers={mr:['El sıkma','Handgrip'],mvp:['Ayağa kalkma','Standing'],ts:['İnspiryum','Inspiration'],tr:['İnspiryum','Inspiration'],ps:['İnspiryum','Inspiration']};

// Normalized cardiac cycle. The same intensity drives sound, chest marker and trace.
export function profile(id,active,maneuver){
  const rumble=id==='ms'||id==='ts';
  const click=id==='mvp'?(maneuver ? .12:.22):id==='ms' ? .44:0;
  const end=id==='ps'&&active ? .42:.36;
  const level=maneuvers[id]&&!maneuver ? .64:1;
  function intensity(u){
    if(!active)return 0;
    if(id==='as'||id==='ps'){
      return u>.045&&u<end-.012?level*Math.sin(Math.PI*(u-.045)/(end-.057)):0;
    }
    if(id==='mr'||id==='tr'||id==='mvp')return u>(click||.01)&&u<end?level:0;
    if(rumble){
      const onset=id==='ms' ? .46:.44;
      return u<onset?0:level*(.69*Math.exp(-6*(u-onset))+.78*Math.max(0,(u-.8)/.2));
    }
    return u<end+.012?0:Math.exp(-6*(u-end-.012))*(1-u)/.628;
  }
  return {intensity,rumble,click:active?click:0,split:active&&id==='ps',end};
}

// Typical examples; etiology and progression vary between patients.
export const course={
  murmur:['Kapakçık hasarı veya aort kökü genişlemesi kapanmayı bozar.','Leaflet damage or a dilated aortic root prevents coaptation.',
    'Kronik hacim yükü sol ventrikülü genişletir. Zamanla kasılma gücü azalabilir ve efor dispnesi gelişebilir.','Chronic volume overload dilates the left ventricle. Contractility may decline and exertional dyspnea can develop.'],
  as:['Kalsifikasyon kapakçıkların açılmasını kısıtlar.','Calcification restricts leaflet opening.',
    'Basınç yükü sol ventrikül hipertrofisine yol açar. İleri evrede efor dispnesi, angina veya senkop gelişebilir.','Pressure overload promotes left ventricular hypertrophy. Exertional dyspnea, angina or syncope may develop.'],
  ms:['Romatizmal komissür füzyonu diyastolik doluşu engeller.','Rheumatic commissural fusion obstructs diastolic filling.',
    'Sol atriyum basıncı artar. Atriyum genişledikçe atriyal fibrilasyon ve pulmoner hipertansiyon gelişebilir.','Left atrial pressure rises. Atrial enlargement, atrial fibrillation and pulmonary hypertension may follow.'],
  mr:['Kapakçık hasarı veya ventrikül genişlemesi sistolik kapanmayı bozar.','Leaflet injury or ventricular dilation prevents systolic closure.',
    'Kronik kaçak sol atriyum ve ventrikülü genişletebilir. Pulmoner konjesyon ve atriyal fibrilasyon gelişebilir.','Chronic regurgitation can enlarge the left atrium and ventricle. Pulmonary congestion and atrial fibrillation may follow.'],
  mvp:['Gevşek kapakçıklar sistolde sol atriyuma doğru bombeleşir.','Redundant leaflets bulge into the left atrium in systole.',
    'Çoğu olgu stabil kalır. Korda kopması veya ilerleyen dejenerasyon mitral kaçağı artırabilir.','Many cases remain stable. Chordal rupture or progressive degeneration can worsen regurgitation.'],
  ts:['Romatizmal kapak hasarı sağ atriyumun boşalmasını kısıtlayabilir.','Rheumatic leaflet damage can obstruct right atrial emptying.',
    'Sağ atriyum basıncı artar. Sistemik venöz konjesyon, ödem ve asit gelişebilir.','Rising right atrial pressure can lead to systemic venous congestion, edema and ascites.'],
  tr:['Sağ kalp genişlemesi anülüsü gererek kapanmayı bozabilir.','Right heart enlargement can stretch the annulus and impair coaptation.',
    'Hacim yükü sağ ventrikülü daha da genişletebilir. Karaciğer konjesyonu ve periferik ödem gelişebilir.','Volume overload can further dilate the right ventricle. Hepatic congestion and peripheral edema may follow.'],
  ps:['Doğuştan kapakçık füzyonu sağ ventrikül çıkışını daraltabilir.','Congenital leaflet fusion can obstruct right ventricular outflow.',
    'Basınç yükü sağ ventrikül hipertrofisine yol açar. Ağır darlıkta efor kapasitesi azalabilir.','Pressure loading promotes right ventricular hypertrophy. Severe obstruction can limit exercise capacity.'],
  pr:['Pulmoner hipertansiyon pulmoner anülüsü genişleterek kaçağa yol açabilir.','Pulmonary hypertension can dilate the pulmonary annulus and cause leakage.',
    'Önemli kronik kaçak sağ ventrikülü genişletebilir ve sağ kalp yetersizliğine ilerleyebilir.','Significant chronic regurgitation can dilate the right ventricle and progress to right heart failure.']
};

// Display the two sides of the valve in the direction of normal flow.
export function valveFlow(id,t){
  const chambers={
    a:[t('Sol ventrikül','Left ventricle'),t('Aort','Aorta')],
    m:[t('Sol atriyum','Left atrium'),t('Sol ventrikül','Left ventricle')],
    t:[t('Sağ atriyum','Right atrium'),t('Sağ ventrikül','Right ventricle')],
    p:[t('Sağ ventrikül','Right ventricle'),t('Pulmoner arter','Pulmonary artery')]
  };
  const side=id==='murmur'?'a':id[0];
  const [from,to]=chambers[side];
  return `<svg class="ve-flow" viewBox="0 0 520 112" aria-hidden="true">
    <path d="M16 28H504M16 84H504" stroke="#be7564" stroke-width="6" stroke-linecap="round"/>
    <text x="85" y="61">${from}</text><text x="430" y="61">${to}</text>
    <path data-leaflets stroke="#ffddbc" fill="none" stroke-width="5" stroke-linecap="round"/>
    <path data-jet stroke-linecap="round" stroke-dasharray="2 10"/>
    <path data-arrow/>
    <text x="260" y="106" data-flow-label/>
  </svg>`;
}

export function updateValve(el,id,model,abnormal,u,t){
  const outflow=['murmur','as','ps','pr'].includes(id);
  const open=outflow ? u<model.end : u>=model.end;
  const tight=open && abnormal && ['as','ms','ps','ts'].includes(id);
  const leak=!open && abnormal && model.intensity(u)>0 && !['as','ms','ps','ts'].includes(id);
  const bow=id==='mvp'&&leak ? -24:0;
  const gap=open?(tight?6:22):leak?5:0;
  const tip=open?284:260+bow;
  el.querySelector('[data-leaflets]').setAttribute('d',`M246 28Q260 28 ${tip} ${56-gap}M246 84Q260 84 ${tip} ${56+gap}`);
  const jet=el.querySelector('[data-jet]');
  const arrow=el.querySelector('[data-arrow]');
  const label=el.querySelector('[data-flow-label]');
  const color=leak?'#ffc36c':'#85f5df';
  jet.setAttribute('d',leak?'M338 56H188':open?'M182 56H329':'');
  jet.setAttribute('stroke',color);
  jet.setAttribute('stroke-width',leak||tight?5:10);
  jet.setAttribute('stroke-dashoffset',-u*(tight?280:160));
  jet.style.opacity=leak ? .3+.7*model.intensity(u) : 1;
  arrow.setAttribute('fill',color);
  arrow.setAttribute('d',leak?'M193 47L178 56L193 65Z':open?'M326 47L341 56L326 65Z':'');
  label.style.fill=color;
  label.textContent=leak?t('Geri kaçış','Regurgitant flow'):tight?t('Dar açıklıktan ileri akım','Forward flow through a narrowed valve'):open?t('İleri akım','Forward flow'):t('Kapalı','Closed');
}
