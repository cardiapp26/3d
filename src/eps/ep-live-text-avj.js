// Text of the live case 'af-avj' (ep-live-substrates.js; staged RF response in ep-live-rf.js): permanent AF with a
// poorly controlled ventricular rate, AV node ablation (Handbook 8.2A, pp. 179-181, Tracings 8.2a-i and 8.2a-ii) and
// pacing after it (8.2B, p. 182). ep-live-text.js merges the case into LIVE_CASE_TEXT and uses AVJ_TEXT for the RF
// status line. The 10-20 s to complete block and the >80/min lower rate are the handbook's; the other numbers are
// teaching values of the model (AVJ_RF).
import { AVJ_RF } from './ep-live-rf.js';
import { LIVE_CASES } from './ep-live-substrates.js';

const s = (ms) => ms / 1000;
const LIVE_RECUR_MS = LIVE_CASES['af-avj'].af.recurMs;
const BLOCK_S = s(AVJ_RF.blockAt), RECOVER_S = s(AVJ_RF.recoverMs);

const AVJ_HINTS = {
  tr: [
    'Kalıcı AF, kötü kontrol edilen ventrikül hızı: AF baştan beri sürer, yüzeyde organize atriyal aktivite yok, QRS\'ler düzensiz ve hızlı (ortalama RR ~360 ms, öğretim değeri). His kanalında her iletilen QRS\'den önce küçük bir His vardır.',
    'AV düğüm ablasyonu (el kitabı 8.2A) daha çok kalıcı AF ve kötü kontrol edilen hızlarda yapılır; amaç taşikardiye bağlı semptomları azaltıp yaşam kalitesini artırmaktır. Antiaritmik ilaç gereksinimini kaldırır ama ömür boyu pil bağımlılığı yaratır: yaşlı hastalara uygundur, gençlerde genellikle son çaredir.',
    'Hedef His-Purkinje sistemi değil kompakt AV düğümdür ("His ablasyonu" adı yanıltıcıdır): His-Purkinje sistemi genellikle dakikada 40 civarında kavşak kaçış ritmi verir; pacing gereksinimini kaldırmaz ama yararlı bir güvenlik desteğidir. Yer: en iyi His kaydından anulusa paralel yaklaşık 1 cm geri çekilir; A ve V elektrogramları benzer amplitüdde, His ancak görünür (Trase 8.2a-i; Koch üçgeni sekmesinde "AV kavşak ablasyonu" modu). AF\'de His görülmeyebilir, atriyal elektrogramlar daha küçüktür: anatomik işaretler kullanılır.',
    `Ablasyonda "Kompakt AV düğüm" hedefini seçip RF başlatın (Trase 8.2a-ii): saniyeler içinde kavşak taşikardisi başlar (burada ${s(AVJ_RF.junctionalAt)} s\'de, siklus ${AVJ_RF.junctionalCl[0]} ms) ve giderek yavaşlar; ardından Wenckebach AV blok dönemi gelir (AF uzun gecikmelerle ve düşen atımlarla iletilir), en sonunda tam AV blok. Başarılı noktada bile tam blok 10-20 s veya daha uzun RF gerektirebilir; bu olguda ${BLOCK_S} s sürekli RF gerekir.`,
    `Blok yalnız sürekli RF ile oluşur: RF\'yi ${BLOCK_S} s dolmadan durdurursanız AV iletim ${RECOVER_S} s içinde eski hızlı yanıtına döner ve sonraki uygulama sıfırdan başlar. Başka hedeflerde RF etkisizdir. Hastada ilk yer başarısız olursa His\'e daha yakın hedeflenir; nadiren His sol taraftan (retrograd aortik yol) ablate edilir.`,
    'Tam blokta kaçış ritmi olmayabilir (Trase 8.2a-ii D); bu yüzden ikinci kateter RV\'yi uyarır ve blok olunca ventrikül pacing açılır (E). Bu olguda blok sonrası dar QRS\'li kavşak kaçışı dakikada ~40\'tır: stimülatörden RV pacing ile yedek ritmi deneyin.',
    'Pil modu (el kitabı 8.2B): kalıcı AF\'de atriyal lead gereksizdir, ventriküler hız yanıtlı VVIR olağandır. Paroksismal AF\'de sinüs ritminde AV senkronu sağlayan, atriyal taşiaritmi algılanınca talep modlu ventriküler moda (örneğin VVIR) "mod değiştiren" DDD sistemi yararlı olabilir. Hasta pile bağımlı kalacağından taburculuktan önce güvenilir ventrikül pacingi doğrulanır; işlemden sonra pil kontrolü yapılır.',
    'Bazı merkezler AV düğüm ablasyonunu pil takılmasından bir-iki ay sonra yapar: bu evrede lead yer değiştirmesi çok nadirdir, bazı hastalar yalnız pacing ile o kadar düzelir ki ablasyon gerekmez ve her iki işlem çoğu zaman günübirlik yapılabilir.',
    'Ablasyondan sonra pil bozukluğu ya da lead yer değiştirmesi olmadan nadir ani ölüm bildirilmiştir; hızlı ventrikül yanıtı birden normal ya da düşük hıza inen hastalarla sınırlı görünür. Olası neden, ventrikül repolarizasyonunun yavaş paced ritme uyumuna bağlı polimorfik VT\'dir (edinsel uzun QT\'nin bir biçimi). Bu yüzden birçok merkez ilk birkaç hafta alt hızı 80/dk\'nın üstüne programlar; ablasyon sırasında sinüs ritmi ya da iyi kontrol edilen hız varsa bu önlem gereksiz olabilir.',
    `Kardiyoversiyon sinüs ritmini yalnız kısa süre getirir: kalıcı AF ${s(LIVE_RECUR_MS)} s sonra döner (öğretim değeri).`
  ],
  en: [
    'Permanent AF with a poorly controlled ventricular rate: AF runs from the start, no organized atrial activity on the surface, irregular and rapid QRS complexes (mean RR ~360 ms, a teaching value). On the His channel a small His precedes every conducted QRS.',
    'AV node ablation (Handbook 8.2A) is chiefly used in permanent AF with poorly controlled ventricular rates; the goal is a better quality of life through fewer tachycardia-related symptoms. It removes the need for antiarrhythmic drugs but creates lifelong pacemaker dependence: best suited to older patients, generally a treatment of last resort in younger ones.',
    'The target is the compact AV node, not the His-Purkinje system (the name "His bundle ablation" misleads): the His-Purkinje system usually provides a junctional escape rhythm around 40 beats/min, which does not obviate pacing but is a useful safety backup. Site: from the best His bundle electrogram withdraw about 1 cm, roughly parallel to the tricuspid annulus, to where the atrial and ventricular electrograms are of comparable amplitude and the His is just visible (Tracing 8.2a-i; the Koch triangle tab, "AV junction ablation" mode). In AF the His may not be identifiable and atrial electrograms are smaller: anatomical landmarks guide.',
    `In the ablation box choose "Compact AV node" and start RF (Tracing 8.2a-ii): within seconds a junctional tachycardia appears (here at ${s(AVJ_RF.junctionalAt)} s, cycle ${AVJ_RF.junctionalCl[0]} ms) and gradually slows; a period of Wenckebach AV block follows (the AF conducts with long delays and dropped beats), and finally complete AV block. Even at the successful site complete block may take 10-20 s or more of RF; this case needs ${BLOCK_S} s of continuous RF.`,
    `Block comes only with sustained RF: stop before ${BLOCK_S} s and AV conduction returns to its rapid response within ${RECOVER_S} s, and the next application starts again from zero. RF at the other targets has no effect. In a patient, if the first site fails, aim nearer the His bundle; occasionally the His is ablated from the left side (retrograde aortic approach).`,
    'Complete block may come without an escape rhythm (Tracing 8.2a-ii D), so a second catheter paces the RV and ventricular pacing is switched on once block is achieved (E). In this case the escape after block is a narrow junctional rhythm at ~40/min: try backup RV pacing from the stimulator.',
    'Pacing mode (Handbook 8.2B): in permanent AF an atrial lead is redundant and ventricular rate-responsive pacing (VVIR) is usual. In paroxysmal AF a dual chamber (DDD) system can keep AV synchrony in sinus rhythm and "mode-switch" to a demand ventricular mode (e.g. VVIR) when atrial tachyarrhythmias are detected. The patient becomes pacing-dependent, so reliable ventricular pacing is confirmed before discharge and the pacemaker is checked after the procedure.',
    'Some centers ablate the AV node a month or two after pacemaker implantation: lead displacement is then very rare, a few patients improve enough with pacing alone that ablation is no longer needed, and each procedure can often be a day case.',
    'Rare unexpected cardiac arrest or sudden death has been reported after AV node ablation without pacemaker malfunction or lead displacement, seemingly limited to patients whose sustained rapid rates were allowed to fall at once to normal or low rates. Polymorphic VT from the adaptation of ventricular repolarization to a slower paced rhythm (a form of acquired long QT syndrome) is a possible culprit, so many centers program a lower rate above 80 beats/min for the first few weeks; this may be unnecessary if the patient is in sinus rhythm or has a well controlled rate at the time of ablation.',
    `Cardioversion restores sinus rhythm only briefly: the permanent AF returns ${s(LIVE_RECUR_MS)} s later (a teaching value).`
  ]
};

/** The permanent AF case of the live laboratory (AV junction ablation). */
export const AVJ_CASE_TEXT = Object.freeze({
  'af-avj': {
    tr: { name: 'Kalıcı AF, hızlı ventrikül yanıtı (AV kavşak ablasyonu)', hints: AVJ_HINTS.tr },
    en: { name: 'Permanent AF, rapid ventricular response (AV junction ablation)', hints: AVJ_HINTS.en }
  }
});

/** Status line while staged AV junction RF runs (ep-live-panel.js passes rf().staged to LIVE_TEXT rfRunning). */
export const AVJ_TEXT = Object.freeze({
  tr: { rfRunning: (name) => `RF uygulanıyor: ${name}. Kavşak taşikardisi, Wenckebach, sonra tam AV blok: bu olguda ${BLOCK_S} s sürekli RF gerekir (el kitabı: başarılı noktada bile 10-20 s veya daha uzun). Erken durdurursanız AV iletim düzelir.` },
  en: { rfRunning: (name) => `RF on: ${name}. Junctional tachycardia, Wenckebach, then complete AV block: this case needs ${BLOCK_S} s of continuous RF (Handbook: 10-20 s or more even at the successful site). Stop early and AV conduction recovers.` }
});
