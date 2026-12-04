// Texts of the idiopathic VT cases: RVOT VT (triggered activity, Handbook 7.4B) and fascicular VT
// (verapamil-sensitive reentry, Handbook 7.4C). ep-live-text.js merges the case entries into
// LIVE_CASE_TEXT. Teaching wording on designed model values.

export const IDIO_VT_TEXT = Object.freeze({
  tr: Object.freeze({
    verdict: Object.freeze({
      rvotTerminated: 'Adenozin RVOT VT\'yi sonlandirdi: odak durdu, son olay V. Tetiklenmis aktiviteye (cAMP-bagimli) ozgu bir yanittir; reentran VT\'ler adenozine yanit vermez (el kitabi 7.4B). Ayirici tani ARVC\'dir: klinik baglamda degerlendirilir.',
      fascicularVerapamil: 'Verapamil fascicular VT\'yi sonlandirdi. Kalsiyum kanali bagimli reentri (sol ventrikul septumunda, diyastolik potansiyeller) verapamile ozguldur; skar VT\'de verapamil etkisizdir (el kitabi 7.4C).'
    })
  }),
  en: Object.freeze({
    verdict: Object.freeze({
      rvotTerminated: 'Adenosine terminated the RVOT VT: the focus stopped, last event V. This response is specific to triggered activity (cAMP-dependent); reentrant VTs do not respond to adenosine (Handbook 7.4B). The differential is ARVC: assessed in the clinical context.',
      fascicularVerapamil: 'Verapamil terminated the fascicular VT. Calcium-channel-dependent reentry (along the LV septum, with diastolic potentials) is specific to verapamil; verapamil is ineffective in scar VT (Handbook 7.4C).'
    })
  })
});

export const IDIO_VT_CASE_TEXT = Object.freeze({
  'vt-rvot': Object.freeze({
    tr: { name: 'RVOT VT (tetiklenmis aktivite)', hints: [
      'Bazal PES ile induklenemez: RV S1 600 + S2 + S3 + S4 ve RV S1 400 + S2 + S3 + S4 surekli VT baslatmaz. Tetiklenmis aktivite klasik programli stimulasyonla ortaya cikmaz; katekolemin gerektirir (el kitabi 7.4B).',
      'Izoproterenol acinir, RV burst pacing (S1 300, 10 uyari) uygulanir: 6 ardilik ventrikul yakalamasi sonrasi genis QRS tasikardi baslar. LBBB morfolojisi (V1 negatif), inferior aks (DII pozitif), siklus ~340 ms. RVOT cikis yolu odagindan tetiklenmis aktivite.',
      'Entrainment uygulanamaz: tetiklenmis aktivite reentran devre degil, bir odaktir. Pace-terminasyon (ATP) etkisizdir. Bu ozellikler skar VT\'den ayirir.',
      'Adenozin bolusu VT\'yi sonlandirir: odak durur, son olay V. Adenozin cAMP\'yi azaltarak tetiklenmis aktiviteyi dogrudan baskiler; AV dugum bloku ile degil, odagin kendisi durur. Reentran VT adenozine yanit vermez (el kitabi 7.4B).',
      'Beta-bloker VT\'yi baskiler: katekolemin etkisini bloke eder, odak susar. Izoproterenol kapatildiginda da VT durur.',
      'Ayirici tani ARVC\'dir (aritmojenik sag ventrikul kardiyomiyopatisi): her ikisi de RVOT kaynakli genis QRS tasikardi verir, klinik ve goruntuleme ile ayrilir. Ablasyon basarisi yuksektir, ancak induklenememesi islemi zorlastirir (el kitabi 7.4B).'
    ] },
    en: { name: 'RVOT VT (triggered activity)', hints: [
      'Not inducible by baseline PES: RV S1 600 + S2 + S3 + S4 and RV S1 400 + S2 + S3 + S4 do not start a sustained VT. Triggered activity does not respond to standard programmed stimulation; it needs catecholamines (Handbook 7.4B).',
      'Isoproterenol is started, RV burst pacing (S1 300, 10 stimuli) is applied: after 6 consecutive ventricular captures a wide QRS tachycardia starts. LBBB morphology (V1 negative), inferior axis (lead II positive), cycle ~340 ms. Triggered activity from an RVOT focus.',
      'Entrainment is not applicable: triggered activity is a focus, not a reentrant circuit. Pace-termination (ATP) is ineffective. These features distinguish it from scar VT.',
      'An adenosine bolus terminates the VT: the focus stops, last event V. Adenosine suppresses triggered activity directly by reducing cAMP; the focus itself stops, not by AV nodal block. Reentrant VTs do not respond to adenosine (Handbook 7.4B).',
      'A beta-blocker suppresses the VT: it blocks the catecholamine effect and the focus falls silent. Turning off isoproterenol also stops the VT.',
      'The differential is ARVC (arrhythmogenic right ventricular cardiomyopathy): both produce wide QRS tachycardia from the RVOT, distinguished by clinical context and imaging. Ablation success is high, but non-inducibility can complicate the procedure (Handbook 7.4B).'
    ] }
  }),
  'vt-fascicular': Object.freeze({
    tr: { name: 'Fascikuler VT (verapamil duyarli)', hints: [
      'RV S1 600 + S2 280 + S3 260 ile baslar: 2 ardisik ventrikul yakalamasi sonrasi genis QRS tasikardi. RBBB morfolojisi (V1 pozitif), sol aks deviasyonu (DII negatif), siklus ~360 ms. Sol ventrikul septumunda fascikuler reentri.',
      'Fascikuler VT\'nin devresinde diyastolik segment vardir: His-Purkinje sisteminin sol posterior fasikulu boyunca, kalsiyum kanali bagimli yavas iletimli bir bolge icerir. Entrainment uygulanabilir (reentran devre).',
      'Verapamil VT\'yi sonlandirir: kalsiyum kanali bagimli yavas iletim bolgesini bloke eder. Bu yanit fascikuler VT\'ye ozgudur; skar VT\'de verapamil etkisizdir (el kitabi 7.4C). Beta-bloker etkisizdir.',
      'Adenozin bolusu VT\'yi sonlandirmaz: AV dugumde blok yapar, ancak ventrikul tasikardisi surar (devrenin AV dugumle iliskisi yok). Skar VT\'deki gibi, adenozine yanitsizlik reentran mekanizmayi destekler.',
      'Idiyopatik VT\'ler icinde en sik ikincidir (RVOT VT\'den sonra). Genc hastalarda gorulebilir, yapisal kalp hastaligi olmadan. Ablasyon basarisi yuksektir; hedef, diyastolik potansiyellerin kaydedildigi bolgedir (el kitabi 7.4C).'
    ] },
    en: { name: 'Fascicular VT (verapamil-sensitive)', hints: [
      'Induced by RV S1 600 + S2 280 + S3 260: after 2 consecutive ventricular captures a wide QRS tachycardia starts. RBBB morphology (V1 positive), left axis deviation (lead II negative), cycle ~360 ms. Fascicular reentry along the LV septum.',
      'The fascicular VT circuit contains a diastolic segment: a zone of slow, calcium-channel-dependent conduction along the left posterior fascicle. Entrainment is applicable (reentrant circuit).',
      'Verapamil terminates the VT: it blocks the calcium-channel-dependent slow conduction zone. This response is specific to fascicular VT; verapamil is ineffective in scar VT (Handbook 7.4C). Beta-blockers are ineffective.',
      'An adenosine bolus does not terminate the VT: it blocks the AV node, but the ventricular tachycardia goes on (the circuit is independent of the AV node). As with scar VT, adenosine unresponsiveness supports a reentrant mechanism.',
      'It is the second most common idiopathic VT (after RVOT VT). It can occur in young patients without structural heart disease. Ablation success is high; the target is the region where diastolic potentials are recorded (Handbook 7.4C).'
    ] }
  })
});
