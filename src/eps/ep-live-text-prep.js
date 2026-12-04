// Practical cards of the live EP laboratory (ep-live-prep-ui.js), read before a run: patient preparation
// (Handbook 1.2B, p. 5; the indifferent plate as the RF return, 8.1B), sedation and two common baseline findings
// (Handbook 1.2B; 2.1C, p. 17; Tracing 2.3a-ii, p. 28), and the purposes and limits of programmed ventricular
// stimulation with the cardioversion of an induced VT (Handbook ch. 7, pp. 154-155; 7.3D, p. 161).
// Practice notes from the handbook, not a guideline: no class of recommendation is given.
// Merged into LIVE_TEXT[lang] as `prep` (ep-live-text.js); shockTip is the cardioversion button's tooltip.

const SHOCK = {
  tr: 'VT hemodinamik çöküşe yol açarsa senkronize kardiyoversiyon yapılır. Pek çok operatör şoktan önce hasta tümüyle bilincini kaybedene kadar birkaç saniye bekler; çoğu, midazolam gibi amnezik etkili bir intravenöz sedatif verir. İyi tolere edilen VT\'de pace ile sonlandırma denenir (el kitabı 7.3D).',
  en: 'If VT causes hemodynamic collapse, synchronized cardioversion is performed. Many operators wait a few seconds until the patient is fully unconscious before the shock, and most give an intravenous sedative with amnestic properties, such as midazolam. A well-tolerated VT is pace-terminated instead (Handbook 7.3D).'
};

export const PREP_TEXT = Object.freeze({
  tr: {
    shockTip: SHOCK.tr,
    cards: [
      {
        id: 'prep',
        title: 'Çalışmadan önce: hasta hazırlığı (el kitabı 1.2B)',
        items: [
          'Antiaritmik ilaçlar mümkünse çalışmadan en az dört yarı ömür önce kesilir (çoğu ilaç için 2-3 gün); olası istisna AV düğüm ablasyonudur.',
          'Amiodaron uzun yarı ömrü nedeniyle özel bir sorundur: amiodaron kullananlarda ve ilaçsızken ağır aritmi belirtisi olanlarda kesme kararı olgu bazında verilir.',
          'En az 6 saat (genellikle bir gece) açlık: dehidratasyon süren taşikardinin kötü tolere edilmesine yol açabilir, uzun işlemde IV sıvı yararlıdır. Damar yolu hasta laboratuvara gelmeden açılır; enstrümantasyon sırasında vazovagal reaksiyon sıktır.',
          'Laboratuvarda: 12 derivasyon için yüzey elektrotları, invaziv izlem yoksa noninvaziv kan basıncı manşonu, sedatif verilecekse sürekli nabız oksimetrisi; dış şok olasılığı belirginse uzaktan defibrilasyon pedleri (pek çok merkezde rutin).',
          'Ablasyon planlanıyorsa deriye nötr (indifferent) elektrot plağı yapıştırılır: RF akımı kateter ucuyla bu plak arasında akar (el kitabı 8.1B).'
        ]
      },
      {
        id: 'sedation',
        title: 'Sedasyon ve iki sık bazal bulgu (el kitabı 1.2B, 2.1C, Trase 2.3a-ii)',
        items: [
          'Premedikasyon, sedasyon ve anestezi uygulaması laboratuvardan laboratuvara değişir. Bazıları her ilacın aritmi indüklenebilirliğini etkileyebileceğini savunur; indüklenemezliğin bilinen bir sorun olduğu olgularda (ör. normal kalpte VT) bu ilaçlardan kaçınılabilir.',
          'El kitabı yazarlarının çoğu işlemdeki uygulaması: premedikasyon ve/veya titre edilen bilinçli sedasyon (benzodiazepin ile opiat, bir antiemetikle birlikte). Genel anestezi nadiren gerekir: psikolojik nedenler (genç erişkin ve çocuk) ya da dış kardiyoversiyona olanak vermek için.',
          'İyi sedatize hastada artmış vagal tonus nedeniyle AH aralığının uzun olması sıktır (normal 55–125 ms). Doğrulamak gerekirse atropin verilir: vagal kaynaklı uzama kısalır (el kitabı 2.1C).',
          'Atriyal ekstrastimulustan sonraki ilk spontan atımlar çoğu zaman sinüs düğümünden değil alçak atriyal septum çevresinden çıkar: aVF\'de ters P, en erken A proksimal CS\'de. Bu sık görülen bir bulgudur (Trase 2.3a-ii).'
        ]
      },
      {
        id: 'pvs',
        title: 'Programlı ventriküler uyarım: amaçlar ve sınırlar (el kitabı bölüm 7, s. 154-155)',
        items: [
          'Konvansiyonel yöntemlerle incelenebilen tek ventriküler aritmi monomorfik VT\'dir. Sürekli olmayan VT, polimorfik VT (ör. uzun QT sendromlarında torsade de pointes) ve primer VF\'de EP testinin değeri çok daha azdır.',
          '(i) Risk altında sayılan hastalarda VT indüklenebilirliğini değerlendirmek: geçirilmiş VT, açıklanamayan senkop ya da yapısal kalp hastalığıyla birlikte sürekli olmayan ventriküler aritmi.',
          '(ii) VT\'yi tanımlamak ve tedavi seçimine yardım etmek.',
          '(iii) Kateter haritalama ve ablasyon.',
          '(iv) Tedavinin etkinliğini değerlendirmek.',
          'Endikasyonlar hızla değişmektedir; el kitabı kesin bir liste vermez. Hasta seçimi güncel kılavuzlara göre yapılır; bu kart öneri sınıfı vermez.',
          SHOCK.tr
        ]
      }
    ]
  },
  en: {
    shockTip: SHOCK.en,
    cards: [
      {
        id: 'prep',
        title: 'Before the study: patient preparation (Handbook 1.2B)',
        items: [
          'Antiarrhythmic drugs are stopped where possible at least four half-lives before the study (for most drugs 2-3 days), with the possible exception of AV node ablation.',
          'Amiodarone is a particular problem because of its long half-life: for patients on amiodarone, or with severe arrhythmic symptoms off drugs, stopping is decided case by case.',
          'Fasting for at least 6 hours (usually overnight): the dehydration can make sustained tachycardias poorly tolerated, and IV fluid helps in long procedures. IV access is obtained before the patient arrives; vasovagal reactions are common during instrumentation.',
          'In the laboratory: surface electrodes for the 12-lead ECG, a non-invasive blood pressure cuff unless invasive monitoring is planned, continuous pulse oximetry if sedatives are given, and remote defibrillation pads if external shocks are likely (routine in many centres).',
          'If ablation is intended an indifferent skin electrode plate is placed: the RF current flows between the catheter tip and this plate (Handbook 8.1B).'
        ]
      },
      {
        id: 'sedation',
        title: 'Sedation and two common baseline findings (Handbook 1.2B, 2.1C, Tracing 2.3a-ii)',
        items: [
          'Practice on premedication, sedation and anesthesia differs between laboratories. Some hold that any medication may affect the inducibility of arrhythmias; these drugs may be avoided where non-inducibility is a known problem (e.g. normal heart VT).',
          'The handbook authors\' practice for most procedures: premedication and/or titrated conscious sedation (a benzodiazepine with an opiate, plus an antiemetic). General anesthesia is rarely necessary: for psychological reasons (young adults and children) or to permit external cardioversion.',
          'A well-sedated patient often has a prolonged AH interval from enhanced vagal tone (normal 55–125 ms). If confirmation is needed atropine is given: a vagal prolongation shortens (Handbook 2.1C).',
          'After an atrial extrastimulus the first spontaneous beats often arise around the low atrial septum rather than the sinus node: inverted P in aVF, earliest A at the proximal CS. This is a common finding (Tracing 2.3a-ii).'
        ]
      },
      {
        id: 'pvs',
        title: 'Programmed ventricular stimulation: purposes and limits (Handbook ch. 7, pp. 154-155)',
        items: [
          'Monomorphic VT is the only ventricular arrhythmia that can be studied by conventional methods. EP testing is of much less value in non-sustained VT, polymorphic VT (such as torsade de pointes in the long QT syndromes) or primary VF.',
          '(i) To evaluate the inducibility of VT in patients thought to be at risk: previous VT, unexplained syncope, or non-sustained ventricular arrhythmias with structural heart disease.',
          '(ii) To characterize the VT and assist in the choice of therapy.',
          '(iii) For catheter mapping and ablation.',
          '(iv) To evaluate the efficacy of treatment.',
          'The indications are evolving rapidly and the handbook gives no dogmatic list. Patients are selected by current guidelines; this card gives no class of recommendation.',
          SHOCK.en
        ]
      }
    ]
  }
});
