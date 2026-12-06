// PV Loop & MCS studio · One-click hemodynamic example cases (bilingual TR/EN).
// Each case layers `params` on top of its disease preset (see pvloop-compose.js), may add drugs or an MCS device,
// and names a ghost loop for comparison ('normal' baseline or the same patient 'untreated').
// Parameters were tuned against the closed-loop engine; scripts/test-hemo-pvloop-scenarios.mjs locks the key outputs,
// so the "expect" text below always describes what the model really produces.
// `metrics` lists the live HUD values shown on the case card (keys of solvePvLoop().metrics, plus 'ao' for Ao sys/dia).

const w = (tr, en) => Object.freeze({ tr, en });

export const SCENARIO_TEXT = Object.freeze({
  tr: {
    section: 'Hemodinamik Örnek Vakalar',
    kicker: 'HEMODİNAMİK ÖRNEK VAKA',
    shapeTitle: 'PV döngüsünün şekli',
    expectTitle: 'Beklenen bulgular',
    liveTitle: 'Modelin canlı değerleri',
    ghostNormal: 'Kesikli hayalet döngü: normal referans.',
    ghostUntreated: 'Kesikli hayalet döngü: aynı hasta, ilaç/MCS öncesi.',
    prev: 'Önceki vaka',
    next: 'Sonraki vaka',
    modified: 'Vaka parametreleri elle değiştirildi; beklenen değerler artık birebir geçerli değil.'
  },
  en: {
    section: 'Hemodynamic Example Cases',
    kicker: 'HEMODYNAMIC EXAMPLE CASE',
    shapeTitle: 'PV-loop shape',
    expectTitle: 'Expected findings',
    liveTitle: 'Live model values',
    ghostNormal: 'Dashed ghost loop: normal reference.',
    ghostUntreated: 'Dashed ghost loop: same patient before drugs/MCS.',
    prev: 'Previous case',
    next: 'Next case',
    modified: 'Case parameters were changed manually; the expected values no longer apply exactly.'
  }
});

export const SCENARIO_GROUPS = Object.freeze([
  {
    id: 'reference', label: w('Referans', 'Reference'), tone: 'remodel',
    items: [
      {
        id: 'sc-normal',
        label: w('Normal erişkin', 'Normal adult'),
        disease: null, params: {}, drugs: [], mcs: null, ghost: null,
        chip: w('Normal istirahat hemodinamisi', 'Normal resting hemodynamics'),
        summary: w('Sağlıklı erişkinde istirahat hemodinamisi. Diğer vakaları karşılaştırmak için referans döngüdür; "Mevcut Döngüyü Sabitle" ile hayalet olarak saklanabilir.', 'Resting hemodynamics of a healthy adult. Use it as the reference loop for every other case; "Snapshot Current Loop" keeps it as a ghost.'),
        shape: w('Dört kenarlı döngü: dikey izovolümik kasılma ve gevşeme kenarları, sol üst köşe ESPVR doğrusuna değer (sistol sonu), sağ alt köşe EDPVR eğrisinin düz kısmında oturur (diyastol sonu).', 'Four-sided loop: vertical isovolumic contraction and relaxation limbs, the upper-left corner touches the ESPVR (end-systole), and the lower-right corner sits on the flat part of the EDPVR (end-diastole).'),
        expect: w('EDV ≈ 140 mL, ESV ≈ 60 mL, SV ≈ 80 mL, EF ≈ %57, CO ≈ 5.6 L/dk, Ao ≈ 124/85 mmHg, LVEDP ve PCWP ≈ 10 mmHg, RAP ≈ 5 mmHg, Ea/Ees ≈ 0.6.', 'EDV ≈ 140 mL, ESV ≈ 60 mL, SV ≈ 80 mL, EF ≈ 57%, CO ≈ 5.6 L/min, Ao ≈ 124/85 mmHg, LVEDP and PCWP ≈ 10 mmHg, RAP ≈ 5 mmHg, Ea/Ees ≈ 0.6.'),
        metrics: ['edv', 'sv', 'ef', 'co', 'ao', 'edp', 'pcwp', 'eaEes']
      }
    ]
  },
  {
    id: 'hf', label: w('Kalp Yetmezliği', 'Heart Failure'), tone: 'hf',
    items: [
      {
        id: 'sc-hfref',
        label: w('KY: HFrEF', 'HF: HFrEF'),
        disease: 'hfref', params: { rs: 1.25 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('↓Ees · Dilate LV · EF ≈ %27', '↓Ees · Dilated LV · EF ≈ 27%'),
        summary: w('Düşük ejeksiyon fraksiyonlu kronik kalp yetmezliği (iskemik veya dilate KMP). Kontraktilite azalmış, Frank-Starling rezervi sıvı tutulumu ve LV dilatasyonu ile kullanılıyor.', 'Chronic heart failure with reduced ejection fraction (ischemic or dilated cardiomyopathy). Contractility is low and the ventricle leans on Frank-Starling reserve through fluid retention and dilatation.'),
        shape: w('ESPVR yatıklaşmış (düşük Ees) ve V₀ sağa kaymış; döngü bütünüyle sağa kayar, dar ve uzun yerine kısa ve geniş hacimlidir. SV küçük, EDP yüksek: diyastol sonu köşesi EDPVR\'nin dikleşen kısmına çıkar.', 'Flattened ESPVR (low Ees) with V₀ shifted right; the whole loop moves rightward with a small stroke width relative to its volume. End-diastole climbs onto the steep part of the EDPVR, so EDP is high.'),
        expect: w('EF ≈ %27 (<40), EDV ≈ 205 mL, ESV ≈ 150 mL, SV ≈ 55 mL, LVEDP ve PCWP ≈ 19 mmHg, CO ≈ 4.8 L/dk, Ao ≈ 119/91 mmHg (dar nabız basıncı), Ea/Ees > 2 (ventrikül-arter uyumsuzluğu).', 'EF ≈ 27% (<40), EDV ≈ 205 mL, ESV ≈ 150 mL, SV ≈ 55 mL, LVEDP and PCWP ≈ 19 mmHg, CO ≈ 4.8 L/min, Ao ≈ 119/91 mmHg (narrow pulse pressure), Ea/Ees > 2 (ventricular-arterial uncoupling).'),
        metrics: ['edv', 'esv', 'sv', 'ef', 'co', 'edp', 'pcwp', 'eaEes']
      },
      {
        id: 'sc-hfpef',
        label: w('KY: HFpEF', 'HF: HFpEF'),
        disease: 'hfpef', params: {}, drugs: [], mcs: null, ghost: 'normal',
        chip: w('Dik EDPVR · EF korunmuş · ↑LVEDP', 'Steep EDPVR · Preserved EF · ↑LVEDP'),
        summary: w('Korunmuş ejeksiyon fraksiyonlu kalp yetmezliği: yaşlı, hipertansif hasta. Sistolik fonksiyon ve ESPVR normal ya da dik; asıl sorun artmış diyastolik sertlik ve arteriyel sertliktir.', 'Heart failure with preserved ejection fraction in an older hypertensive patient. Systolic function and ESPVR are normal or steep; the core problem is increased diastolic and arterial stiffness.'),
        shape: w('EDPVR yukarı-sola kaymış ve dikleşmiş: normal hatta küçük EDV yüksek EDP üretir. Döngü dar ve yukarıdadır; sistolik köşe normal ESPVR üzerinde, EF korunur. Küçük bir hacim artışı bile basıncı belirgin yükseltir.', 'EDPVR shifted up and left and steepened: a normal or small EDV produces a high EDP. The loop is narrow and sits high; the end-systolic corner lies on a normal ESPVR and EF is preserved. Small volume gains raise pressure steeply.'),
        expect: w('EF ≈ %55 (≥50), EDV ≈ 112 mL (normal/küçük), LVEDP ve PCWP ≈ 21 mmHg, SV ≈ 62 mL, CO ≈ 4.6 L/dk, Ao ≈ 128/97 mmHg (hipertansif).', 'EF ≈ 55% (≥50), EDV ≈ 112 mL (normal or small), LVEDP and PCWP ≈ 21 mmHg, SV ≈ 62 mL, CO ≈ 4.6 L/min, Ao ≈ 128/97 mmHg (hypertensive).'),
        metrics: ['edv', 'sv', 'ef', 'co', 'ao', 'edp', 'pcwp']
      },
      {
        id: 'sc-restrictive',
        label: w('Restriktif KMP', 'Restrictive CMP'),
        disease: null, params: { ees: 3.0, rs: 1.3, vs: 1100, b: 0.065, hr: 92, v0: 5, edpA: 0.5, rvGain: 0.45 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('Çok dik EDPVR · Küçük LV · Düşük SV', 'Very steep EDPVR · Small LV · Low SV'),
        summary: w('İnfiltratif restriktif kardiyomiyopati (ör. kardiyak amiloidoz). Duvar kalın, boşluk küçük, diyastolik sertlik çok yüksek; EF korunmuş görünse de atım hacmi küçük ve debi sınırlıdır.', 'Infiltrative restrictive cardiomyopathy (e.g. cardiac amyloidosis). Thick walls, a small cavity and very high diastolic stiffness; EF looks preserved but stroke volume is small and output is limited.'),
        shape: w('Küçük ve sola yerleşik döngü; EDPVR neredeyse dikey bir duvar gibi yükselir. Diyastolik doluş kısa bir hacim aralığında yüksek basınca çıkar, SV dar bir bant halindedir. HFpEF\'in uç ve düşük debili biçimi gibi düşünülebilir.', 'Small, leftward loop with an EDPVR rising almost like a wall. Diastolic filling reaches high pressure over a short volume range, so the stroke band is narrow. Think of it as the extreme, low-output end of HFpEF.'),
        expect: w('EDV ≈ 62 mL, SV ≈ 31 mL, EF ≈ %50, LVEDP ve PCWP ≈ 19 mmHg, RAP ≈ 9 mmHg, CO ≈ 2.8 L/dk, Ao ≈ 77/62 mmHg (düşük ve dar nabız basıncı).', 'EDV ≈ 62 mL, SV ≈ 31 mL, EF ≈ 50%, LVEDP and PCWP ≈ 19 mmHg, RAP ≈ 9 mmHg, CO ≈ 2.8 L/min, Ao ≈ 77/62 mmHg (low, narrow pulse pressure).'),
        metrics: ['edv', 'sv', 'ef', 'co', 'ao', 'edp', 'pcwp', 'rap']
      }
    ]
  },
  {
    id: 'aortic', label: w('Aort Kapağı', 'Aortic Valve'), tone: 'valve',
    items: [
      {
        id: 'sc-as',
        label: w('Ciddi aort darlığı', 'Severe aortic stenosis'),
        disease: 'as', params: {}, drugs: [], mcs: null, ghost: 'normal',
        chip: w('AVA 0.72 cm² · LV tepe ≫ Ao sistolik', 'AVA 0.72 cm² · Peak LV ≫ Ao systolic'),
        summary: w('Yüksek gradyanlı ciddi aort darlığı, konsantrik hipertrofi ile kompanse. Kontraktilite korunmuş; LV darlığı aşmak için aortadan çok daha yüksek basınç üretir.', 'High-gradient severe aortic stenosis compensated by concentric hypertrophy. Contractility is preserved; the LV must generate far more pressure than the aorta to push blood across the valve.'),
        shape: w('Uzun ve dar döngü: ejeksiyon fazı 200 mmHg üzerine çıkar, aort basıncı ise normal kalır (LV-Ao sistolik gradyanı). Dik ESPVR ile atım hacmi korunur; hipertrofi EDPVR\'yi dikleştirdiği için EDP hafif yüksektir.', 'Tall, narrow loop: the ejection phase climbs above 200 mmHg while aortic pressure stays normal (systolic LV-Ao gradient). A steep ESPVR keeps stroke volume; hypertrophy steepens the EDPVR so EDP is mildly raised.'),
        expect: w('LV tepe basıncı ≈ 225 mmHg, Ao ≈ 130/92 mmHg, ortalama AV gradyanı ≈ 70 mmHg (≥40), EF ≈ %64, SV ≈ 78 mL, LVEDP ≈ 15 mmHg.', 'Peak LV pressure ≈ 225 mmHg, Ao ≈ 130/92 mmHg, mean AV gradient ≈ 70 mmHg (≥40), EF ≈ 64%, SV ≈ 78 mL, LVEDP ≈ 15 mmHg.'),
        metrics: ['peakPlv', 'ao', 'avMeanGrad', 'ef', 'sv', 'edp']
      },
      {
        id: 'sc-lflg-as',
        label: w('Düşük akım düşük gradyanlı AD', 'Low-flow low-gradient AS'),
        disease: 'as', params: { ees: 1.1, rs: 1.30, vs: 1100, b: 0.022, hr: 80, v0: 30, ava: 0.8, rvGain: 0.85 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('AVA 0.8 cm² · Gradyan <40 · EF ≈ %22', 'AVA 0.8 cm² · Gradient <40 · EF ≈ 22%'),
        summary: w('Klasik düşük akım düşük gradyanlı aort darlığı: kapak alanı ciddi darlık düzeyinde ama zayıf LV yeterli akım üretemediği için ortalama gradyan 40 mmHg altında kalır.', 'Classic low-flow, low-gradient aortic stenosis: the valve area is in the severe range, but the weak LV cannot generate enough flow, so the mean gradient stays below 40 mmHg.'),
        shape: w('HFrEF döngüsüne benzer: yatık ESPVR, sağa kaymış ve dilate LV, küçük SV. Ejeksiyon kenarı aort basıncının üzerinde seyreder (gradyan var) ama AD döngüsündeki uzun tepe yoktur.', 'Looks like an HFrEF loop: flat ESPVR, rightward dilated LV, small SV. The ejection limb still runs above aortic pressure (a gradient exists) but without the tall peak of high-gradient AS.'),
        expect: w('AVA 0.8 cm² iken ortalama gradyan ≈ 34 mmHg (<40), SV ≈ 45 mL (SVi <35 mL/m²), EF ≈ %22, EDV ≈ 210 mL, LVEDP ≈ 21 mmHg, CO ≈ 4.4 L/dk.', 'With AVA 0.8 cm², mean gradient ≈ 34 mmHg (<40), SV ≈ 45 mL (SVi <35 mL/m²), EF ≈ 22%, EDV ≈ 210 mL, LVEDP ≈ 21 mmHg, CO ≈ 4.4 L/min.'),
        metrics: ['avMeanGrad', 'sv', 'ef', 'edv', 'edp', 'co']
      },
      {
        id: 'sc-lflg-dobutamine',
        label: w('DDGAD + dobutamin stres', 'LFLG AS + dobutamine stress'),
        disease: 'as', params: { ees: 1.1, rs: 1.30, vs: 1100, b: 0.022, hr: 80, v0: 30, ava: 0.8, rvGain: 0.85 }, drugs: ['dobutamine'], mcs: null, ghost: 'untreated',
        chip: w('Kontraktil rezerv · Gradyan ≥40 · Gerçek ciddi AD', 'Contractile reserve · Gradient ≥40 · True severe AS'),
        summary: w('Aynı hastada düşük doz dobutamin stres testi. Kontraktil rezerv varsa (SV artışı ≥%20) akım artar; kapak alanı sabit kaldığı için gradyan 40 mmHg üzerine çıkar ve darlığın gerçekten ciddi olduğu (psödo-ciddi değil) gösterilir.', 'Low-dose dobutamine stress in the same patient. With contractile reserve (SV rise ≥20%) flow increases; because the valve area is fixed the gradient rises above 40 mmHg, proving true severe (not pseudo-severe) stenosis.'),
        shape: w('ESPVR dikleşir, döngü sola genişler ve ejeksiyon kenarı yukarı uzar: LV tepe basıncı ile aort arasındaki fark büyür. Hayalet döngü dobutamin öncesi durumu gösterir.', 'ESPVR steepens, the loop widens leftward and the ejection limb grows taller: the gap between peak LV and aortic pressure widens. The ghost loop shows the pre-dobutamine state.'),
        expect: w('Ortalama gradyan ≈ 34 → ≈ 55 mmHg, SV ≈ 45 → ≈ 56 mL (≈ %24 artış = kontraktil rezerv), LV tepe ≈ 150 → ≈ 210 mmHg, AVA sabit 0.8 cm².', 'Mean gradient ≈ 34 → ≈ 55 mmHg, SV ≈ 45 → ≈ 56 mL (≈ 24% rise = contractile reserve), peak LV ≈ 150 → ≈ 210 mmHg, AVA fixed at 0.8 cm².'),
        metrics: ['avMeanGrad', 'sv', 'peakPlv', 'ef', 'co']
      },
      {
        id: 'sc-ar-chronic',
        label: w('Kronik ciddi aort yetmezliği', 'Chronic severe aortic regurgitation'),
        disease: 'ar', params: { ees: 2.0, rs: 0.75, vs: 1000, b: 0.013, hr: 70, v0: 22, arEroa: 0.30 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('Dev EDV · Geniş nabız basıncı · İVG yok', 'Huge EDV · Wide pulse pressure · No IVR'),
        summary: w('Kronik ciddi aort yetmezliği: yıllar içinde eksantrik hipertrofi ile LV büyük ve kompliyan hale gelmiş. Total SV çok büyük ama yaklaşık yarısı diyastolde geri kaçar.', 'Chronic severe aortic regurgitation: years of eccentric hypertrophy have made the LV large and compliant. Total SV is huge, but almost half of it leaks back in diastole.'),
        shape: w('Gerçek izovolümik gevşeme yoktur: aort kapağı kapanır kapanmaz aortadan LV\'ye geri akım başlar, sol kenar eğikleşir. Mitral açılmadan doluş başladığı için döngü çok geniştir ve sağa kaymıştır; kompliyan LV\'de EDP neredeyse normaldir. Aort diyastolik basıncı düşük, nabız basıncı geniş.', 'No true isovolumic relaxation: as soon as the aortic valve closes, blood leaks from the aorta into the LV, slanting the left limb. Filling starts before mitral opening, so the loop is very wide and shifted right; in the compliant LV, EDP stays near normal. Aortic diastolic pressure is low and pulse pressure wide.'),
        expect: w('EDV ≈ 260 mL, total SV ≈ 170 mL, ileri SV ≈ 100 mL, regürjitan hacim ≈ 75 mL (RF ≈ %42), Ao ≈ 140/51 mmHg (nabız basıncı ≈ 90), EF ≈ %65, LVEDP ≈ 9 mmHg.', 'EDV ≈ 260 mL, total SV ≈ 170 mL, forward SV ≈ 100 mL, regurgitant volume ≈ 75 mL (RF ≈ 42%), Ao ≈ 140/51 mmHg (pulse pressure ≈ 90), EF ≈ 65%, LVEDP ≈ 9 mmHg.'),
        metrics: ['edv', 'sv', 'fwdSv', 'regurgVol', 'ao', 'edp']
      },
      {
        id: 'sc-ar-acute',
        label: w('Akut ciddi aort yetmezliği', 'Acute severe aortic regurgitation'),
        disease: 'ar', params: { ees: 2.8, rs: 0.85, vs: 1000, b: 0.028, hr: 112, v0: 8, arEroa: 0.45 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('Normal boyutlu LV · LVEDP çok yüksek · Taşikardi', 'Normal-size LV · Very high LVEDP · Tachycardia'),
        summary: w('Akut ciddi aort yetmezliği (endokardit, aort diseksiyonu). Uyum sağlamamış normal boyutlu ve sert LV ani hacim yüküne giriyor; taşikardi ile kompanse etmeye çalışıyor. Acil cerrahi durum.', 'Acute severe aortic regurgitation (endocarditis, aortic dissection). A non-adapted, normal-size, stiff LV suddenly receives a large volume load and relies on tachycardia. A surgical emergency.'),
        shape: w('İVG kaybı kronik AY ile aynıdır, ancak döngü sağa değil yukarı kayar: geri akım sert LV\'yi EDPVR\'nin dik kısmına iter, diyastol sonu köşesi çok yüksek basınçtadır. LVEDP sol atriyum basıncını aşar (erken mitral kapanma), bu yüzden PCWP LVEDP\'den düşüktür. Nabız basıncı kronik AY\'deki kadar geniş değildir.', 'IVR is lost as in chronic AR, but the loop shifts up rather than right: backflow pushes the stiff LV onto the steep EDPVR, so end-diastole sits at very high pressure. LVEDP exceeds LA pressure (premature mitral closure), so PCWP stays below LVEDP. Pulse pressure is not as wide as in chronic AR.'),
        expect: w('EDV ≈ 165 mL (normal LV boyutu), LVEDP ≈ 33 mmHg, PCWP ≈ 16 mmHg (< LVEDP), RF ≈ %52, ileri SV ≈ 55 mL, Ao ≈ 123/64 mmHg, KH 112/dk.', 'EDV ≈ 165 mL (normal LV size), LVEDP ≈ 33 mmHg, PCWP ≈ 16 mmHg (< LVEDP), RF ≈ 52%, forward SV ≈ 55 mL, Ao ≈ 123/64 mmHg, HR 112 bpm.'),
        metrics: ['edv', 'edp', 'pcwp', 'fwdSv', 'regurgVol', 'ao']
      }
    ]
  },
  {
    id: 'mitral', label: w('Mitral Kapak', 'Mitral Valve'), tone: 'valve',
    items: [
      {
        id: 'sc-mr-chronic',
        label: w('Kronik ciddi mitral yetmezlik', 'Chronic severe mitral regurgitation'),
        disease: 'mr', params: { ees: 2.2, rs: 0.85, vs: 950, b: 0.016, hr: 78, v0: 22, mrEroa: 0.45 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('İVK yok · Büyük EDV · Normal PCWP', 'No IVC · Large EDV · Normal PCWP'),
        summary: w('Kronik kompanse primer mitral yetmezlik (ör. prolapsus). Dilate ve kompliyan LV ile büyümüş sol atriyum, büyük regürjitan hacmi düşük basınçla taşıyor.', 'Chronic compensated primary mitral regurgitation (e.g. prolapse). A dilated, compliant LV and an enlarged left atrium carry a large regurgitant volume at low pressure.'),
        shape: w('Gerçek izovolümik kasılma yoktur: LV basıncı yükselir yükselmez düşük basınçlı sol atriyuma kan kaçar, sağ kenar sola eğilir ve hacim aort kapağı açılmadan azalmaya başlar. Döngü geniş ve sağa kaymıştır; sistol sonu köşesi ESPVR\'ye daha düşük ard yükte ulaşır. Total EF yüksek ama ileri SV belirgin düşüktür.', 'No true isovolumic contraction: as soon as LV pressure rises, blood escapes into the low-pressure left atrium, the right limb slants leftward and volume falls before the aortic valve opens. The loop is wide and shifted right; end-systole reaches the ESPVR at a lower afterload. Total EF is high, forward SV clearly lower.'),
        expect: w('EDV ≈ 200 mL, total SV ≈ 120 mL, ileri SV ≈ 88 mL, regürjitan hacim ≈ 48 mL (RF ≈ %35), EF ≈ %61, LVEDP ≈ 7 mmHg, PCWP ≈ 8 mmHg.', 'EDV ≈ 200 mL, total SV ≈ 120 mL, forward SV ≈ 88 mL, regurgitant volume ≈ 48 mL (RF ≈ 35%), EF ≈ 61%, LVEDP ≈ 7 mmHg, PCWP ≈ 8 mmHg.'),
        metrics: ['edv', 'sv', 'fwdSv', 'regurgVol', 'ef', 'pcwp']
      },
      {
        id: 'sc-mr-acute',
        label: w('Akut ciddi mitral yetmezlik', 'Acute severe mitral regurgitation'),
        disease: 'mr', params: { ees: 2.3, rs: 0.9, vs: 1200, b: 0.030, hr: 115, v0: 8, mrEroa: 0.9 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('Normal LV · ↑↑PCWP · Düşük ileri akım', 'Normal LV · ↑↑PCWP · Low forward flow'),
        summary: w('Akut ciddi mitral yetmezlik (papiller kas rüptürü, korda kopması). LV ve sol atriyum henüz büyümemiştir; geri akım küçük atriyumda basıncı hızla yükseltir ve akut pulmoner ödeme yol açar.', 'Acute severe mitral regurgitation (papillary muscle rupture, chordal rupture). Neither LV nor LA has dilated yet; the regurgitant jet quickly raises pressure in the small atrium and causes acute pulmonary edema.'),
        shape: w('İVK kaybı kronik MY ile aynıdır, ancak LV normal boyuttadır: döngü sağa kaymaz, diyastol sonu köşesi EDPVR\'de yukarı çıkar. Ejeksiyonun yarısından fazlası sol atriyuma gider, aort basıncı düşük kalır.', 'IVC is lost as in chronic MR, but the LV is normal in size: the loop does not shift right, and end-diastole rides up the EDPVR. More than half of each ejection goes to the left atrium, so aortic pressure stays low.'),
        expect: w('EDV ≈ 140 mL, LVEDP ≈ 22 mmHg, PCWP ≈ 23 mmHg, RF ≈ %53, ileri SV ≈ 49 mL, total EF ≈ %67 (yanıltıcı biçimde yüksek), Ao ≈ 105/80 mmHg, KH 115/dk.', 'EDV ≈ 140 mL, LVEDP ≈ 22 mmHg, PCWP ≈ 23 mmHg, RF ≈ 53%, forward SV ≈ 49 mL, total EF ≈ 67% (misleadingly high), Ao ≈ 105/80 mmHg, HR 115 bpm.'),
        metrics: ['edv', 'edp', 'pcwp', 'fwdSv', 'regurgVol', 'ef', 'ao']
      },
      {
        id: 'sc-ms',
        label: w('Ciddi mitral darlık', 'Severe mitral stenosis'),
        disease: 'ms', params: { ees: 2.9, rs: 1.0, vs: 1350, b: 0.026, hr: 105, v0: 10, mva: 0.75, rvGain: 0.9 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('MVA 0.75 cm² · PCWP ≫ LVEDP', 'MVA 0.75 cm² · PCWP ≫ LVEDP'),
        summary: w('Romatizmal ciddi mitral darlık, taşikardi ile (ör. hızlı AF). Sorun LV\'de değil, LV doluşundadır: sol atriyum ve pulmoner basınç yüksek, LV yetersiz dolar.', 'Severe rheumatic mitral stenosis with tachycardia (e.g. rapid AF). The problem is not the LV but LV filling: left atrial and pulmonary pressures are high while the LV underfills.'),
        shape: w('Küçük ve sola kaymış döngü: EDV düşük ve LVEDP düşüktür, çünkü darlık LV\'yi korur. Diyastolik doluş kenarı yavaş ve kısa kalır. PCWP ile LVEDP arasındaki büyük fark (transmitral gradyan) bu vakanın imzasıdır; taşikardi diyastolü kısaltıp gradyanı artırır.', 'Small, leftward loop: EDV and LVEDP are low because the stenosis protects the LV. The diastolic filling limb is slow and short. The large gap between PCWP and LVEDP (the transmitral gradient) is the signature; tachycardia shortens diastole and widens it.'),
        expect: w('PCWP ≈ 24 mmHg, LVEDP ≈ 4 mmHg, ortalama transmitral gradyan ≥10 mmHg, EDV ≈ 103 mL, SV ≈ 53 mL, EF ≈ %51, RAP ≈ 10 mmHg.', 'PCWP ≈ 24 mmHg, LVEDP ≈ 4 mmHg, mean transmitral gradient ≥10 mmHg, EDV ≈ 103 mL, SV ≈ 53 mL, EF ≈ 51%, RAP ≈ 10 mmHg.'),
        metrics: ['pcwp', 'edp', 'mvMeanGrad', 'edv', 'sv', 'co']
      }
    ]
  },
  {
    id: 'shock', label: w('Şok ve Perikard', 'Shock & Pericardium'), tone: 'shock',
    items: [
      {
        id: 'sc-cardiogenic',
        label: w('Kardiyojenik şok', 'Cardiogenic shock'),
        disease: 'cardiogenic', params: {}, drugs: [], mcs: null, ghost: 'normal',
        chip: w('EF ≈ %15 · CI <2.2 · PCWP >18', 'EF ≈ 15% · CI <2.2 · PCWP >18'),
        summary: w('Geniş anterior MI sonrası kardiyojenik şok (SCAI C). Kontraktilite çok düşük, kompansatuvar taşikardi ve sıvı tutulumu var; hipotansiyon, yüksek dolum basınçları ve düşük debi birlikte.', 'Cardiogenic shock after a large anterior MI (SCAI C). Contractility is very low with compensatory tachycardia and volume retention; hypotension, high filling pressures and low output coexist.'),
        shape: w('Çok yatık ESPVR, büyük EDV ve dar bir döngü: SV küçük, döngü sağa ve EDPVR\'nin dik kısmına kaymıştır. Sistolik tepe ancak 85 mmHg civarındadır.', 'Very flat ESPVR, large EDV and a narrow loop: small SV, shifted right onto the steep EDPVR. Peak systolic pressure barely reaches about 85 mmHg.'),
        expect: w('EF ≈ %15, SV ≈ 32 mL, CO ≈ 3.4 L/dk (CI ≈ 1.8 L/dk/m²), Ao ≈ 85/69 mmHg, LVEDP ve PCWP ≈ 26 mmHg, RAP ≈ 10 mmHg, KH 110/dk.', 'EF ≈ 15%, SV ≈ 32 mL, CO ≈ 3.4 L/min (CI ≈ 1.8 L/min/m²), Ao ≈ 85/69 mmHg, LVEDP and PCWP ≈ 26 mmHg, RAP ≈ 10 mmHg, HR 110 bpm.'),
        metrics: ['ef', 'sv', 'co', 'ao', 'edp', 'pcwp', 'rap']
      },
      {
        id: 'sc-cardiogenic-norepi',
        label: w('Kardiyojenik şok + norepinefrin', 'Cardiogenic shock + norepinephrine'),
        disease: 'cardiogenic', params: {}, drugs: ['norepinephrine'], mcs: null, ghost: 'untreated',
        chip: w('↑MAP ama ↑Ard yük · ↓SV · ↑PCWP', '↑MAP but ↑Afterload · ↓SV · ↑PCWP'),
        summary: w('Aynı kardiyojenik şok hastasına tek başına vazopresör. Perfüzyon basıncı düzelir, ancak zayıf LV artan ard yüke karşı daha az boşalır: miyokard O₂ tüketimi ve dolum basınçları artar.', 'The same cardiogenic shock patient on a vasopressor alone. Perfusion pressure improves, but the weak LV empties less against the higher afterload: myocardial O₂ demand and filling pressures rise.'),
        shape: w('Ea doğrusu dikleşir, döngü yukarı ve sağa kayar; ejeksiyon daha yüksek basınçta ama daha kısa sürer. Hayalet döngü vazopresör öncesini gösterir.', 'The Ea line steepens and the loop moves up and right; ejection occurs at higher pressure but over a shorter volume span. The ghost loop shows the pre-vasopressor state.'),
        expect: w('MAP ≈ 77 → ≈ 99 mmHg, SV ≈ 32 → ≈ 29 mL, PCWP ≈ 26 → ≈ 30 mmHg, EDV artar. Ders: vazopresör basıncı düzeltir ama LV\'yi boşaltmaz.', 'MAP ≈ 77 → ≈ 99 mmHg, SV ≈ 32 → ≈ 29 mL, PCWP ≈ 26 → ≈ 30 mmHg, EDV rises. Lesson: a vasopressor fixes pressure but does not unload the LV.'),
        metrics: ['map', 'sv', 'pcwp', 'edv', 'co', 'pva']
      },
      {
        id: 'sc-septic',
        label: w('Septik (vazodilatör) şok', 'Septic (vasodilatory) shock'),
        disease: 'septic', params: {}, drugs: [], mcs: null, ghost: 'normal',
        chip: w('↓↓SVR · Yüksek CO · Düşük dolum', '↓↓SVR · High CO · Low filling'),
        summary: w('Sıcak (hiperdinamik) septik şok: belirgin vazodilatasyon ve göreceli hipovolemi. Debi yüksek ama perfüzyon basıncı düşük.', 'Warm (hyperdynamic) septic shock: profound vasodilation and relative hypovolemia. Output is high but perfusion pressure is low.'),
        shape: w('Ea doğrusu çok yatık: döngü alçak basınçta ejeksiyon yapar ve ESPVR\'ye küçük bir ESV ile değer. EDV ve EDP düşük; döngü aşağı ve sola yerleşir.', 'Very flat Ea line: the loop ejects at low pressure and meets the ESPVR at a small ESV. EDV and EDP are low; the loop sits low and to the left.'),
        expect: w('Ao ≈ 76/48 mmHg, MAP ≈ 62 mmHg, CO ≈ 7.1 L/dk, KH 118/dk, LVEDP ≈ 3 mmHg, PCWP ≈ 4 mmHg, EF ≈ %56.', 'Ao ≈ 76/48 mmHg, MAP ≈ 62 mmHg, CO ≈ 7.1 L/min, HR 118 bpm, LVEDP ≈ 3 mmHg, PCWP ≈ 4 mmHg, EF ≈ 56%.'),
        metrics: ['ao', 'map', 'co', 'edp', 'pcwp', 'ef']
      },
      {
        id: 'sc-hypovolemic',
        label: w('Hipovolemik (hemorajik) şok', 'Hypovolemic (hemorrhagic) shock'),
        disease: 'hypovolemic', params: { ees: 4.5, rs: 1.0, vs: 250, hr: 118, v0: 6 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('Küçük döngü · Boş LV · Dar nabız basıncı', 'Small loop · Empty LV · Narrow pulse pressure'),
        summary: w('Sınıf III hemorajik şok: stresli kan hacmi azalmış, sempatik yanıtla taşikardi ve kontraktilite artışı var. Kalp sağlam ama doldurulacak kan yok.', 'Class III hemorrhagic shock: stressed blood volume is depleted, with sympathetic tachycardia and increased contractility. The heart is healthy but has nothing to fill with.'),
        shape: w('Küçük döngü, sol alta yerleşmiş: EDV ve EDP çok düşük, döngü EDPVR\'nin en düz kısmında. Dik ESPVR sayesinde EF korunur, ancak SV küçüktür. Tedavi hacimdir: IV sıvı bolusu döngüyü sağa büyütür.', 'Small loop in the lower left: EDV and EDP are very low, on the flattest part of the EDPVR. A steep ESPVR keeps EF, but SV is small. The treatment is volume: an IV fluid bolus enlarges the loop to the right.'),
        expect: w('EDV ≈ 65 mL, SV ≈ 40 mL, EF ≈ %61, Ao ≈ 88/69 mmHg (dar nabız basıncı), LVEDP ve PCWP ≈ 2 mmHg, RAP ≈ 1 mmHg, KH 118/dk.', 'EDV ≈ 65 mL, SV ≈ 40 mL, EF ≈ 61%, Ao ≈ 88/69 mmHg (narrow pulse pressure), LVEDP and PCWP ≈ 2 mmHg, RAP ≈ 1 mmHg, HR 118 bpm.'),
        metrics: ['edv', 'sv', 'ef', 'ao', 'edp', 'rap']
      },
      {
        id: 'sc-tamponade',
        label: w('Kardiyak tamponad', 'Cardiac tamponade'),
        disease: 'tamponade', params: { ees: 3.6, rs: 1.05, vs: 1200, b: 0.045, hr: 128, v0: 2, periOffset: 15, rvGain: 0.7 }, drugs: [], mcs: null, ghost: 'normal',
        chip: w('RAP ≈ PCWP ≈ LVEDP · Küçük LV', 'RAP ≈ PCWP ≈ LVEDP · Small LV'),
        summary: w('Perikardiyal efüzyona bağlı tamponad. Dışarıdan sıkışan kalp yüksek basınçlara rağmen dolamıyor; taşikardi ve vazokonstriksiyon basıncı bir süre korur, sonra ani dekompanzasyon gelir.', 'Tamponade from a pericardial effusion. The externally compressed heart cannot fill despite high pressures; tachycardia and vasoconstriction hold the blood pressure for a while before abrupt decompensation.'),
        shape: w('Küçük döngü yukarıya taşınmış: tüm EDPVR perikard basıncı kadar yukarı kayar, bu yüzden küçük EDV yüksek EDP ile birliktedir. Diyastolik basınçlar eşitlenir (RAP ≈ PCWP ≈ LVEDP). Not: model solunumsal değişimi (pulsus paradoksus) göstermez.', 'A small loop lifted upward: the whole EDPVR shifts up by the pericardial pressure, so a small EDV comes with a high EDP. Diastolic pressures equalize (RAP ≈ PCWP ≈ LVEDP). Note: the model does not show respiratory variation (pulsus paradoxus).'),
        expect: w('RAP ≈ 23, PCWP ≈ 24, LVEDP ≈ 24 mmHg (eşitlenme), EDV ≈ 72 mL, SV ≈ 38 mL, Ao ≈ 115/97 mmHg (dar nabız basıncı), KH 128/dk.', 'RAP ≈ 23, PCWP ≈ 24, LVEDP ≈ 24 mmHg (equalization), EDV ≈ 72 mL, SV ≈ 38 mL, Ao ≈ 115/97 mmHg (narrow pulse pressure), HR 128 bpm.'),
        metrics: ['rap', 'pcwp', 'edp', 'edv', 'sv', 'ao']
      }
    ]
  },
  {
    id: 'mcs', label: w('Şokta MCS', 'MCS in Shock'), tone: 'mixed',
    items: [
      {
        id: 'sc-cs-iabp',
        label: w('Kardiyojenik şok + IABP', 'Cardiogenic shock + IABP'),
        disease: 'cardiogenic', params: {}, drugs: [], mcs: 'iabp', ghost: 'untreated',
        chip: w('Diyastolik augmentasyon · ↓LV tepe basıncı', 'Diastolic augmentation · ↓Peak LV pressure'),
        summary: w('Aynı kardiyojenik şok hastasında intraaortik balon pompası. Balon diyastolde şişerek koroner perfüzyon basıncını artırır, sistol öncesi sönerek ard yükü azaltır. Destek miktarı mütevazıdır.', 'Intra-aortic balloon pump in the same cardiogenic shock patient. The balloon inflates in diastole to raise coronary perfusion pressure and deflates before systole to reduce afterload. The support is modest.'),
        shape: w('Döngü hafifçe sola kayar ve sistolik tepe biraz düşer (ard yük azalması). Aort eğrisinde diyastolik augmentasyon sistolik basıncı aşar; izovolümik fazlar korunur.', 'The loop shifts slightly left and the systolic peak drops a little (afterload reduction). On the aortic trace, diastolic augmentation exceeds systolic pressure; isovolumic phases are preserved.'),
        expect: w('LV tepe ≈ 85 → ≈ 81 mmHg, aort tepe (augmentasyon) ≈ 100 mmHg, MAP ≈ 77 → ≈ 85 mmHg, CO ≈ 3.4 → ≈ 3.8 L/dk, PCWP ≈ 26 → ≈ 24 mmHg.', 'Peak LV ≈ 85 → ≈ 81 mmHg, aortic peak (augmentation) ≈ 100 mmHg, MAP ≈ 77 → ≈ 85 mmHg, CO ≈ 3.4 → ≈ 3.8 L/min, PCWP ≈ 26 → ≈ 24 mmHg.'),
        metrics: ['peakPlv', 'ao', 'map', 'co', 'pcwp']
      },
      {
        id: 'sc-cs-impella',
        label: w('Kardiyojenik şok + Impella CP + dobutamin', 'Cardiogenic shock + Impella CP + dobutamine'),
        disease: 'cardiogenic', params: {}, drugs: ['dobutamine'], mcs: 'impella-cp', ghost: 'untreated',
        chip: w('Üçgen döngü · ↓EDP/PCWP · ↑CO', 'Triangular loop · ↓EDP/PCWP · ↑CO'),
        summary: w('Impella CP, LV içinden aortaya sürekli kan çekerek ventrikülü boşaltır; dobutamin kontraktiliteyi destekler. Hem perfüzyon hem LV yükü düzelir.', 'Impella CP continuously drains LV blood into the aorta, unloading the ventricle, while dobutamine supports contractility. Both perfusion and LV load improve.'),
        shape: w('İzovolümik kenarlar silinir ve döngü üçgenleşir: pompa kapaklar kapalıyken bile LV\'den kan çeker. Döngü sola kayar ve EDP düşer. Tek başına Impella PVA\'yı (MVO₂) azaltır; dobutamin eklenince inotropik etki PVA\'yı yeniden artırır.', 'Isovolumic limbs disappear and the loop becomes triangular: the pump drains the LV even while the valves are closed. The loop shifts left and EDP falls. Impella alone lowers PVA (MVO₂); adding dobutamine raises PVA again through its inotropic effect.'),
        expect: w('Total CO ≈ 3.4 → ≈ 6.1 L/dk (cihaz ≈ 3.5 L/dk), MAP ≈ 77 → ≈ 113 mmHg, LVEDP ve PCWP ≈ 26 → ≈ 18 mmHg, EDV ≈ 208 → ≈ 193 mL; izovolümik kasılma kaybolur.', 'Total CO ≈ 3.4 → ≈ 6.1 L/min (device ≈ 3.5 L/min), MAP ≈ 77 → ≈ 113 mmHg, LVEDP and PCWP ≈ 26 → ≈ 18 mmHg, EDV ≈ 208 → ≈ 193 mL; isovolumic contraction is lost.'),
        metrics: ['co', 'deviceLmin', 'map', 'edp', 'pcwp', 'edv']
      },
      {
        id: 'sc-cs-ecmo',
        label: w('Kardiyojenik şok + VA-ECMO (ECMO paradoksu)', 'Cardiogenic shock + VA-ECMO (ECMO paradox)'),
        disease: 'cardiogenic', params: {}, drugs: [], mcs: 'va-ecmo', ghost: 'untreated',
        chip: w('↑MAP ama ↑↑Ard yük · ↑EDP/PCWP', '↑MAP but ↑↑Afterload · ↑EDP/PCWP'),
        summary: w('Periferik VA-ECMO (4 L/dk) sistemik perfüzyonu kurtarır, ancak aortaya retrograd akım zayıf LV\'nin ard yükünü artırır. LV distansiyonu, aort kapağının açılamaması ve pulmoner ödem riski doğar.', 'Peripheral VA-ECMO (4 L/min) restores systemic perfusion, but retrograde aortic inflow raises the afterload of the weak LV. LV distension, failure of aortic valve opening and pulmonary edema become a risk.'),
        shape: w('Döngü sağa ve yukarı kayar ve neredeyse dikey bir şeride daralır: yüksek aort basıncına karşı LV çok az boşalır, EDV ve EDP artar, nativ SV birkaç mililitreye iner. Arteriyel nabız basıncı neredeyse kaybolur.', 'The loop moves right and up and narrows to an almost vertical strip: against high aortic pressure the LV barely empties, EDV and EDP rise and native SV falls to a few millilitres. Arterial pulse pressure nearly vanishes.'),
        expect: w('MAP ≈ 77 → ≈ 103 mmHg, total CO ≈ 4.8 L/dk (cihaz 4.0), nativ SV ≈ 31 → ≈ 7 mL, nabız basıncı ≈ 4 mmHg, LVEDP ve PCWP ≈ 26 → ≈ 33 mmHg, EDV ≈ 208 → ≈ 218 mL. Çözüm: LV venting (Impella, ECPELLA) veya IABP.', 'MAP ≈ 77 → ≈ 103 mmHg, total CO ≈ 4.8 L/min (device 4.0), native SV ≈ 31 → ≈ 7 mL, pulse pressure ≈ 4 mmHg, LVEDP and PCWP ≈ 26 → ≈ 33 mmHg, EDV ≈ 208 → ≈ 218 mL. Remedy: LV venting (Impella, ECPELLA) or IABP.'),
        metrics: ['map', 'co', 'deviceLmin', 'fwdSv', 'ao', 'edp', 'pcwp', 'edv']
      },
      {
        id: 'sc-cs-ecpella',
        label: w('Kardiyojenik şok + ECPELLA + milrinon', 'Cardiogenic shock + ECPELLA + milrinone'),
        disease: 'cardiogenic', params: {}, drugs: ['milrinone'], mcs: 'ecpella', ghost: { mcs: 'va-ecmo' },
        ghostNote: w('Kesikli hayalet döngü: aynı hasta, yalnız VA-ECMO (venting öncesi).', 'Dashed ghost loop: same patient on VA-ECMO alone (before venting).'),
        chip: w('ECMO akımı + Impella venting · ↓↓PCWP', 'ECMO flow + Impella venting · ↓↓PCWP'),
        summary: w('VA-ECMO\'ya Impella eklenmesi (ECPELLA) yüksek sistemik akımı korurken LV\'yi vent eder. Aort basıncı LV tepe basıncını aşarsa aort kapağı açılmaz ve ileri akımın tamamı cihaz kaynaklı olur.', 'Adding Impella to VA-ECMO (ECPELLA) vents the LV while keeping high systemic flow. When aortic pressure exceeds peak LV pressure the aortic valve stays closed and all forward flow is device-driven.'),
        shape: w('Döngü küçülür, sola kayar ve üçgenleşir; aort kapağı açılmadığı için gerçek ejeksiyon fazı yoktur. EDP ve PCWP belirgin düşer.', 'The loop shrinks, moves left and triangularizes; with the aortic valve closed there is no true ejection phase. EDP and PCWP fall sharply.'),
        expect: w('Yalnız VA-ECMO\'ya göre LVEDP ve PCWP ≈ 33 → ≈ 22 mmHg, EDV küçülür, total CO ≈ 7.9 L/dk (tamamı cihaz), MAP ≈ 130 mmHg; aort kapağı kapalı (HUD uyarısı), nativ ileri SV ≈ 0.', 'Compared with VA-ECMO alone, LVEDP and PCWP ≈ 33 → ≈ 22 mmHg, EDV shrinks, total CO ≈ 7.9 L/min (all device), MAP ≈ 130 mmHg; aortic valve closed (HUD warning), native forward SV ≈ 0.'),
        metrics: ['co', 'deviceLmin', 'map', 'edp', 'pcwp', 'edv', 'fwdSv']
      }
    ]
  }
]);

export const SCENARIO_LIST = Object.freeze(SCENARIO_GROUPS.flatMap((g) => g.items.map((item) => Object.freeze({ ...item, group: g.id, tone: g.tone }))));
export const ALL_SCENARIOS = Object.freeze(Object.fromEntries(SCENARIO_LIST.map((s) => [s.id, s])));
