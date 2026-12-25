// Text of the AVNRT, AVRT, WPW and Mahaim station. Both languages have the same shape (unit test).
// cases: [name, reading, short name on the button]; rows: [descending limb, ascending limb, QRS, P wave].
export const REENTRY_TEXT = {
  tr: {
    clock: 'AV kavşak', figure: 'Kalpte ileti yolları ve uyarının yayılımı', strip: 'EKG ve merdiven diyagramı · 25 mm/sn · 10 mm/mV',
    groups: { sinus: 'Sinüs ritmi', avrt: 'Aksesuar yollu taşikardi (AVRT)', avnrt: 'AV düğüm reentrisi (AVNRT)' },
    map: { fast: 'Hızlı yol', slow: 'Yavaş yol', lens: 'AV düğüm', pseudoS: 'yalancı S', pseudoR: 'yalancı r′' },
    legend: [['#ffe08a', 'His-Purkinje üzerinden uyarılan duvar'], ['#38d0a4', 'Aksesuar yol üzerinden uyarılan duvar'], ['#3b8be0', 'AV düğüm, hızlı yol'], ['#e08a1e', 'AV düğüm, yavaş yol'], ['#12a37c', 'Kent / Mahaim']],
    columns: ['Ritim', 'Aşağı inen kol', 'Yukarı çıkan kol', 'QRS', 'P dalgası'],
    cases: {
      normal: ['Normal sinüs ritmi', 'Uyarı ventriküle yalnız AV düğümden geçer. Düğüm uyarıyı geciktirir, His-Purkinje sistemi iki ventrikülü hızla ve birlikte uyarır. QRS dardır.', 'Normal'],
      wpw: ['WPW: Kent demeti ile sinüs ritmi', 'Uyarı aynı anda iki yoldan iner. Kent demeti geciktirmez; sol lateral duvar erken uyarılır ve delta dalgası oluşur. PR kısalır. QRS iki cephenin füzyonudur: yeşil alan Kent üzerinden, sarı alan His-Purkinje üzerinden uyarılır.', 'WPW (Kent)'],
      'mahaim-sinus': ['Mahaim (atriyofasiküler yol) ile sinüs ritmi', 'Yol, triküspit anulusun lateralinde AV düğüm benzeri bir yapıdan başlar ve sağ dalın distaline bağlanır. İletisi yavaş ve dekrementaldir. Bu yüzden sinüs ritminde preeksitasyon çok azdır veya yoktur.', 'Mahaim'],
      orthodromic: ['Ortodromik AVRT', 'Uyarı AV düğümden iner, Kent demetinden atriyuma geri çıkar. Ventrikül normal yoldan uyarıldığı için QRS dardır. Önce ventrikül, sonra atriyum uyarılır; P dalgası QRS\'ten sonra, ST segmentinde ayrı görülür.', 'Ortodromik AVRT'],
      antidromic: ['Antidromik AVRT', 'Yön terstir: uyarı Kent demetinden iner, AV düğümden geri çıkar. Ventrikülün tamamı yol üzerinden uyarılır; QRS geniş ve tam preeksitedir. Görünümü ventriküler taşikardiye benzer.', 'Antidromik AVRT'],
      mahaim: ['Mahaim taşikardisi (atriyofasiküler antidromik)', 'Uyarı atriyofasiküler yoldan sağ ventrikül apeksine iner, sağ dal ve AV düğüm üzerinden geri çıkar. Sağ ventrikül önce uyarılır; QRS sol dal bloğu biçimindedir. Yol yalnız aşağı yönde iletir.', 'Mahaim taşikardisi'],
      avnrt: ['Tipik AVNRT (yavaş-hızlı)', 'Devre AV düğüm bölgesindedir. Uyarı yavaş yoldan iner, hızlı yoldan geri çıkar. Atriyum ve ventrikül hemen hemen aynı anda uyarılır. P dalgası QRS içinde veya hemen sonundadır: inferiorda yalancı S, V1\'de yalancı r′.', 'Tipik (yavaş-hızlı)'],
      'avnrt-atypical': ['Atipik AVNRT (hızlı-yavaş)', 'Yön terstir: uyarı hızlı yoldan iner, yavaş yoldan geri çıkar. Atriyum geç uyarılır; RP aralığı PR aralığından uzundur. İnferior derivasyonlarda P negatiftir. Fokal AT ve yavaş ileten septal yol ile karışabilir.', 'Atipik (hızlı-yavaş)']
    },
    rows: {
      normal: ['AV düğüm', 'Yok', 'Dar', 'QRS\'ten önce, PR normal'],
      wpw: ['Kent ve AV düğüm birlikte', 'Yok', 'Delta dalgası, füzyon', 'QRS\'ten önce, PR kısa'],
      'mahaim-sinus': ['AV düğüm; Mahaim geç kalır', 'Yok', 'Normal veya hafif preeksite', 'QRS\'ten önce, PR genellikle normal'],
      orthodromic: ['AV düğüm', 'Kent', 'Dar (dal bloğu yoksa)', 'QRS\'ten sonra, ayrı; RP kısa'],
      antidromic: ['Kent', 'AV düğüm veya ikinci yol', 'Geniş, tam preeksite', 'Retrograd, çoğu kez seçilemez'],
      mahaim: ['Mahaim', 'Sağ dal, His, AV düğüm', 'Geniş, sol dal bloğu biçimli', 'Retrograd, çoğu kez seçilemez'],
      avnrt: ['Yavaş yol', 'Hızlı yol', 'Dar', 'QRS içinde veya hemen sonunda'],
      'avnrt-atypical': ['Hızlı yol', 'Yavaş yol', 'Dar', 'Sonraki QRS\'ten önce; RP uzun']
    },
    points: [
      ['QRS\'i inen kol belirler', 'Uyarı AV düğümden inerse ve dal bloğu yoksa QRS dardır. Aksesuar yoldan inerse QRS geniştir. Orto ve antidromik adları bu yönü anlatır; yol aynı yoldur.'],
      ['P dalgasını çıkan kol belirler', 'Bir seride P dalgası AVRT\'lerin %68\'inde QRS\'ten ayrıydı. V1\'de yalancı r′ AVNRT\'lerin %58\'inde, inferiorda yalancı S %14\'ünde görüldü (Kalbfleisch 1993). EKG tek başına olguların yaklaşık beşte birinde yanıltır.'],
      ['Ne kadar sık?', 'Preeksitasyonlu 807 hastalık bir seride antidromik taşikardi hastaların %8\'inde uyarılabildi (Brembilla-Perrot 2013). Bu ritimlerde ortodromik AVRT en sık görülendir.'],
      ['Güvenlik uyarısı', 'Preeksite atriyal fibrilasyonda AV düğüm blokeri vermeyin: ileti Kent üzerinden hızlanabilir ve ventriküler fibrilasyon gelişebilir. Hemodinami bozuksa senkronize kardiyoversiyon uygulayın.']
    ],
    scope: 'Kalp gerçek atlas anatomisidir; ileti yolları ve üzerindeki yayılım şematik bir öğretim modelidir, hasta kaydı içermez. Kent demeti sol lateral mitral halkada, Mahaim lifi lateral triküspit halkada örneklendi; başka konumda delta ve P dalgasının yönü değişir. Süreler model değerleridir; 3B kalpte P ve QRS başlangıcı EKG şeridinden yaklaşık 30 ms kadar ayrılabilir.',
    sources: 'Kaynaklar'
  },
  en: {
    clock: 'AV junction', figure: 'Conduction pathways and the spread of activation in the heart', strip: 'ECG and ladder diagram · 25 mm/s · 10 mm/mV',
    groups: { sinus: 'Sinus rhythm', avrt: 'Accessory pathway tachycardia (AVRT)', avnrt: 'AV nodal reentry (AVNRT)' },
    map: { fast: 'Fast pathway', slow: 'Slow pathway', lens: 'AV node', pseudoS: 'pseudo S', pseudoR: 'pseudo r′' },
    legend: [['#ffe08a', 'Wall activated over His-Purkinje'], ['#38d0a4', 'Wall activated over the accessory pathway'], ['#3b8be0', 'AV node, fast pathway'], ['#e08a1e', 'AV node, slow pathway'], ['#12a37c', 'Kent / Mahaim']],
    columns: ['Rhythm', 'Descending limb', 'Ascending limb', 'QRS', 'P wave'],
    cases: {
      normal: ['Normal sinus rhythm', 'The impulse reaches the ventricles only through the AV node. The node delays it; the His-Purkinje system then activates both ventricles fast and together. The QRS is narrow.', 'Normal'],
      wpw: ['WPW: sinus rhythm with a Kent bundle', 'The impulse goes down two ways at once. The Kent bundle does not delay it; the left lateral wall is activated early and makes the delta wave. The PR shortens. The QRS is a fusion of two fronts: green tissue is activated over Kent, yellow tissue over His-Purkinje.', 'WPW (Kent)'],
      'mahaim-sinus': ['Sinus rhythm with a Mahaim (atriofascicular) pathway', 'The pathway starts from a node-like structure on the lateral tricuspid annulus and joins the distal right bundle branch. It conducts slowly and decrementally. In sinus rhythm preexcitation is therefore minimal or absent.', 'Mahaim'],
      orthodromic: ['Orthodromic AVRT', 'The impulse goes down the AV node and returns to the atria over the Kent bundle. The ventricles are activated the normal way, so the QRS is narrow. Ventricles first, atria second: the P wave stands apart after the QRS, in the ST segment.', 'Orthodromic AVRT'],
      antidromic: ['Antidromic AVRT', 'The direction is reversed: down the Kent bundle, back up the AV node. All of the ventricular muscle is activated from the pathway; the QRS is wide and fully preexcited. It looks like ventricular tachycardia.', 'Antidromic AVRT'],
      mahaim: ['Mahaim tachycardia (atriofascicular, antidromic)', 'The impulse goes down the atriofascicular pathway to the right ventricular apex and returns over the right bundle branch and the AV node. The right ventricle is activated first; the QRS has a left bundle branch block pattern. The pathway conducts only downwards.', 'Mahaim tachycardia'],
      avnrt: ['Typical AVNRT (slow-fast)', 'The circuit lies in the AV nodal region. The impulse goes down the slow pathway and returns over the fast pathway. Atria and ventricles are activated almost together. The P wave is inside the QRS or at its very end: a pseudo S in the inferior leads, a pseudo r′ in V1.', 'Typical (slow-fast)'],
      'avnrt-atypical': ['Atypical AVNRT (fast-slow)', 'The direction is reversed: down the fast pathway, back up the slow pathway. The atria are activated late; the RP interval is longer than the PR interval. The P wave is negative in the inferior leads. Focal AT and a slowly conducting septal pathway can look the same.', 'Atypical (fast-slow)']
    },
    rows: {
      normal: ['AV node', 'None', 'Narrow', 'Before the QRS, normal PR'],
      wpw: ['Kent and AV node together', 'None', 'Delta wave, fusion', 'Before the QRS, short PR'],
      'mahaim-sinus': ['AV node; Mahaim comes late', 'None', 'Normal or slightly preexcited', 'Before the QRS, PR usually normal'],
      orthodromic: ['AV node', 'Kent', 'Narrow (without bundle branch block)', 'After the QRS, separate; short RP'],
      antidromic: ['Kent', 'AV node or a second pathway', 'Wide, fully preexcited', 'Retrograde, often not visible'],
      mahaim: ['Mahaim', 'Right bundle branch, His, AV node', 'Wide, left bundle branch block pattern', 'Retrograde, often not visible'],
      avnrt: ['Slow pathway', 'Fast pathway', 'Narrow', 'Inside the QRS or at its very end'],
      'avnrt-atypical': ['Fast pathway', 'Slow pathway', 'Narrow', 'Before the next QRS; long RP']
    },
    points: [
      ['The descending limb sets the QRS', 'Down the AV node, the QRS is narrow unless there is bundle branch block. Down the accessory pathway, the QRS is wide. The names orthodromic and antidromic describe this direction; the pathway is the same.'],
      ['The ascending limb sets the P wave', 'In one series the P wave stood apart from the QRS in 68% of AVRTs. A pseudo r′ in V1 was seen in 58% and a pseudo S in the inferior leads in 14% of AVNRTs (Kalbfleisch 1993). The ECG alone misleads in about one case in five.'],
      ['How common?', 'In a series of 807 patients with preexcitation, antidromic tachycardia was inducible in 8% (Brembilla-Perrot 2013). Orthodromic AVRT is the most common of these tachycardias.'],
      ['Safety warning', 'Do not give an AV nodal blocker in preexcited atrial fibrillation: conduction over Kent can speed up and ventricular fibrillation can follow. If the patient is unstable, use synchronized cardioversion.']
    ],
    scope: 'The heart is real atlas anatomy; the conduction pathways and the spread on it are a schematic teaching model without patient recordings. The Kent bundle is placed on the left lateral mitral annulus and the Mahaim fibre on the lateral tricuspid annulus as examples; elsewhere the delta and P wave directions change. The intervals are model values; on the 3D heart the onset of the P wave and of the QRS can differ from the ECG strip by up to about 30 ms.',
    sources: 'Sources'
  }
};
