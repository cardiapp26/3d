// Links to the authors' cases. No patient recordings are embedded in the simulator.
const cases=[
  ['Sağ serbest duvar','Right free wall','A gibi görünen erken bileşeni unipolar iniş ve lokal V ile karşılaştırın.','Compare the apparent A with the unipolar downslope and local V.',['2107986294269706545']],
  ['Sol lateral WPW','Left lateral WPW','Önce 12 derivasyonlu soruya, sonra vaka yanıtına bakın. AV düğüm ve AP üzerinden gelen ventriküler füzyonu lokal AP–V sinyal örtüşmesinden ayırın.','Open the ECG question before the answer. Distinguish ventricular fusion via the AV node and AP from local overlap of AP and V signals.',['2001603853490192398','2002196842130330062']],
  ['Para-Hisian yol','Para-Hisian pathway','His ile yolun ilişkisini inceleyin. Başarılı vakalar AV blok riskini ortadan kaldırmaz.','Inspect the relationship to His. Successful cases do not eliminate the risk of AV block.',['2099156283664253055','1976119241486078148']],
  ['Sol posterior ORT ve CS','Left posterior ORT and CS','CS dizisinde en erken A iki taraftan çevreleniyor mu? Uçta kalan en erken sinyal daha uzaktaki girişi gizleyebilir.','Is the earliest A bracketed on both sides? An earliest signal at the end of the array may miss a more distant insertion.',['2107115543367151712','2051471043106082909']],
  ['Kent potansiyeli ve otomatisite','Kent potential and automaticity','Bipolar ve unipolar sinyalleri karşılaştırın. RF sırasında VA kısalması veya spontan aktivite görülmesi tek başına kalıcı başarıyı göstermez.','Compare bipolar and unipolar signals. VA shortening or spontaneous activity during RF alone does not establish durable success.',['2034397661814567243','2002197703196131381','1996753985915552234']],
  ['Aralıklı gizli yol iletimi','Intermittent concealed conduction','Bu vakada adenozin sırasında yol iletimi belirginleşmiş. Negatif test daha sonra iletimin geri dönmesini dışlamaz.','In this case pathway conduction became evident during adenosine exposure. A negative test does not exclude later recovery.',['1975384758181110060','1975665126343672087']],
  ['ORT ve değişken AV iletimi','ORT with changing AV conduction','Yazar, dönüşümlü hızlı ve yavaş antegrad iletim bildiriyor. AH değişirken VA zamanlamasını izleyin.','The author reports alternating fast and slow forward conduction. Follow VA timing while AH changes.',['2052224606484758950']],
  ['AVNRT ayırıcı tanısı','AVNRT differential','Uzun RP’de P ile QRS örtüşmesini, çift AV yanıtını ve 2:1 blokta hangi sinyalin kaybolduğunu ayrı ayrı inceleyin.','Compare P–QRS overlap in long RP, dual AV responses and which electrogram drops out during 2:1 block.',['2094384186811396287','2001314635937399174','1989047816661180537']]
];
export function caseLinks(t){
  return `<summary>${t('Vaka arşivi · ALFIEEP1','Case archive · ALFIEEP1')}</summary>
    ${cases.map(([tr,en,note,translation,ids])=>`<p><b>${t(tr,en)}</b> · ${t(note,translation)}
    ${ids.map((id,i)=>`<a target="_blank" rel="noopener noreferrer" href="https://x.com/ALFIEEP1/status/${id}">${t('Kayıt','Tracing')} ${i+1}</a>`).join(' · ')}</p>`).join('')}
    <a href="https://pubmed.ncbi.nlm.nih.gov/10709708/">Unipolar EGM</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6872466/">Adenosine</a> · <a href="https://www.jacc.org/doi/10.1016/j.jacc.2015.08.856">ACC/AHA/HRS · SVT</a>`;
}
