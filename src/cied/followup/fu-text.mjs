/**
 * Texts of the device follow-up console (cied/#/followup), Turkish and English. Labels only:
 * nothing here names the diagnosis of a case (the reveal texts are in fu-case-notes.mjs).
 */
export const FU_TEXT = Object.freeze({
  tr: {
    title: 'Cihaz kontrolü',
    intro: 'Poliklinikte kalp pili kontrolü: sorgula, ölç, sorunu bul, programla ve kontrolü bitir. Olgunun tanısı sonda açılır.',
    disclaimer: 'Şematik öğretim modeli; bir üretici algoritması değildir ve klinik kullanım için değildir.',
    taskTitle: 'Görev',
    task: 'Hasta kontrole geldi. Programlayıcıyla cihazı sorgula ve kontrolü baştan sona yap.',
    goals: ['Sorgula: ayarları, EGM ve marker kanalını gör.', 'Her lead için eşik ve algılama testini yap; kapture kaybında testi hemen durdur.', 'Pil, sayaçlar ve kayıtlı epizodları değerlendir.', 'Çıkış ve duyarlılığı güvenli marjla programla.', 'Kontrolü bitir: bulguyu ve yapılacak işi seç.'],
    random: 'Rastgele olgu', list: 'Olgu listesi', caseLabel: 'Olgu {n}', difficulty: 'Zorluk {d}/3', best: 'En iyi puan: {s}', start: 'Başla', back: 'Olgu seçimine dön',
    patient: 'Hasta', interrogate: 'Sorgula', interrogated: 'Sorgulandı', settings: 'Ayarlar', emergency: 'Acil VVI', endCheck: 'Kontrolü bitir',
    emergencyDone: 'Acil VVI: VVI 70/dk, V çıkışı 7,5 V / 1,0 ms.',
    freeze: 'Dondur', unfreeze: 'Çöz', pause: 'Duraklat', resume: 'Sürdür', speed: 'Hız',
    channels: { ecg: 'EKG II', aegm: 'A EGM', vegm: 'V EGM', markers: 'Marker' },
    sweepLabel: 'Canlı kayıt: yüzey EKG, intrakardiyak EGM ve marker kanalı',
    beforeInterrogate: 'Yalnız yüzey EKG çalışıyor. Cihaz verisi için “Sorgula”ya bas.',
    programmed: 'Programlı ayarlar',
    labels: { mode: 'Mod', lowerRate: 'Alt hız (/dk)', avDelay: 'AV gecikmesi (ms)', output: 'Çıkış (V)', pw: 'Pulse width (ms)', sens: 'Duyarlılık (mV)' },
    chamber: { a: 'Atriyum', v: 'Ventrikül' },
    leads: 'Lead ölçümleri', threshold: 'Eşik', amplitude: 'Algılanan dalga', impedance: 'Empedans',
    auto: 'Bugün (otomatik)', measuredToday: 'Bugün (ölçülen)', earlier: 'Önceki kontroller', noCapture: 'yakalama yok',
    battery: 'Pil', voltage: 'Voltaj', toEri: 'ERI’ye tahmini süre', magnetRate: 'Mıknatıs hızı', sinceImplant: 'İmplanttan beri', months: '{n} ay',
    stages: { bol: 'BOL', eri: 'ERI', eol: 'EOL' },
    counters: 'Son kontrolden beri olay sayaçları', episodes: 'Kayıtlı epizodlar', noEpisodes: 'Kayıtlı epizod yok.',
    episodeTypes: { ahr: 'Atriyal yüksek hız', vhr: 'Ventriküler yüksek hız', noise: 'Gürültü algılandı' },
    episodeCols: ['Tür', 'Gün önce', 'Süre', 'En yüksek hız', 'Mod değişimi'], yes: 'evet', no: 'hayır',
    tests: 'Testler', thresholdTest: 'Eşik testi', sensingTest: 'Algılama testi', stop: 'Testi durdur',
    running: { threshold: '{ch} eşik testi: {out} V / {pw} ms, {rate}/dk. Kapture kaybını görünce durdur.', sensing: '{ch} algılama testi: altta yatan ritim bekleniyor.' },
    pauseNow: 'Şu anki duraklama: {ms} ms', asystoleTotal: 'Testlerde asistoli: {ms} ms',
    results: 'Bugünkü ölçümler', resultCols: ['Odacık', 'Eşik', 'Algılama'],
    status: { measured: '{v}', noCapture: '> {v} V (yakalama yok)', notReached: 'eşiğe inilmedi (≤ {v} V yakaladı)', notMeasurable: 'ölçülemedi', none: 'yapılmadı' },
    late: 'test kapture kaybından sonra sürdü',
    settingsTitle: 'Programla', close: 'Kapat', apply: 'Değişiklikler hemen uygulanır.', noLead: 'lead yok',
    endTitle: 'Kontrolü bitir', findingsPrompt: 'Bulgu (birden çok seçebilirsin)', handlingPrompt: 'Yapılacak iş', submit: 'Puanla ve tanıyı aç', cancel: 'Kontrole dön',
    scoreTitle: 'Puan (öğretim amaçlı): {t} / 100', revealTitle: 'Tanı', suggested: 'Doğru bir son ayar örneği', yourPicks: 'Seçimlerin', again: 'Yeni olgu',
    scoreItems: { findings: 'Sorunu bulma', thresholds: 'Eşik ölçümleri', sensing: 'Algılama ölçümleri', asystole: 'Testlerde asistoli', outputMargin: 'Çıkış güvenlik marjı', sensingMargin: 'Algılama marjı', handling: 'Yapılacak iş ve ayar' },
    findings: {
      normal: 'Normal cihaz ve lead işlevi', thresholdRise: 'Eşik yükselmesi, güvenlik marjı yetersiz', conductorFracture: 'Lead iletken kırığı', insulationBreach: 'Lead izolasyon hasarı',
      atrialUndersensing: 'Atriyal az algılama', ventricularUndersensing: 'Ventriküler az algılama', ventricularOversensing: 'Ventriküler aşırı algılama', atrialDislodgement: 'Atriyal lead yer değiştirmesi',
      batteryEri: 'Pil ERI’de (elektif replasman)', ahre: 'Atriyal yüksek hız epizodları', unnecessaryRvPacing: 'Gereksiz yüksek RV pacing yüzdesi', pacemakerTachycardia: 'Pacemaker aracılı taşikardi'
    },
    handling: {
      noChange: 'Değişiklik yok, rutin kontrol', raiseOutput: 'Çıkışı güvenli marja yükselt', adjustSensitivity: 'Duyarlılığı yeniden programla', leadRevision: 'Lead revizyonu için yönlendir',
      generatorChange: 'Jeneratör değişimini planla', reportAhre: 'Epizodları hekime bildir: inme riski ve antikoagülan değerlendirmesi', promoteConduction: 'Kendi AV iletisini öne çıkar (uzun AV gecikmesi)',
      programVvi: 'Atriyal leadden bağımsız mod (VVI)', closerFollowup: 'Sonraki kontrolü öne al'
    },
    storageFailed: 'Kalıcı kayıt yapılamadı; puan bu oturumda tutuluyor.'
  },
  en: {
    title: 'Device follow-up',
    intro: 'Outpatient pacemaker check: interrogate, measure, find the problem, program and end the check. The diagnosis opens at the end.',
    disclaimer: 'Schematic teaching model; not a manufacturer algorithm and not for clinical use.',
    taskTitle: 'Task',
    task: 'The patient attends for a check. Interrogate the device with the programmer and do the whole check.',
    goals: ['Interrogate: see the settings, EGM and marker channel.', 'Run threshold and sensing tests per lead; stop a test at once when capture is lost.', 'Review battery, counters and stored episodes.', 'Program output and sensitivity with a safe margin.', 'End the check: choose the finding and the handling.'],
    random: 'Random case', list: 'Case list', caseLabel: 'Case {n}', difficulty: 'Difficulty {d}/3', best: 'Best score: {s}', start: 'Start', back: 'Back to case choice',
    patient: 'Patient', interrogate: 'Interrogate', interrogated: 'Interrogated', settings: 'Settings', emergency: 'Emergency VVI', endCheck: 'End check',
    emergencyDone: 'Emergency VVI: VVI 70/min, V output 7.5 V / 1.0 ms.',
    freeze: 'Freeze', unfreeze: 'Unfreeze', pause: 'Pause', resume: 'Resume', speed: 'Speed',
    channels: { ecg: 'ECG II', aegm: 'A EGM', vegm: 'V EGM', markers: 'Markers' },
    sweepLabel: 'Live recording: surface ECG, intracardiac EGM and marker channel',
    beforeInterrogate: 'Only the surface ECG runs. Press “Interrogate” for the device data.',
    programmed: 'Programmed settings',
    labels: { mode: 'Mode', lowerRate: 'Lower rate (/min)', avDelay: 'AV delay (ms)', output: 'Output (V)', pw: 'Pulse width (ms)', sens: 'Sensitivity (mV)' },
    chamber: { a: 'Atrium', v: 'Ventricle' },
    leads: 'Lead measurements', threshold: 'Threshold', amplitude: 'Sensed wave', impedance: 'Impedance',
    auto: 'Today (automatic)', measuredToday: 'Today (measured)', earlier: 'Earlier checks', noCapture: 'no capture',
    battery: 'Battery', voltage: 'Voltage', toEri: 'Estimated time to ERI', magnetRate: 'Magnet rate', sinceImplant: 'Since implant', months: '{n} months',
    stages: { bol: 'BOL', eri: 'ERI', eol: 'EOL' },
    counters: 'Event counters since the last check', episodes: 'Stored episodes', noEpisodes: 'No stored episodes.',
    episodeTypes: { ahr: 'Atrial high rate', vhr: 'Ventricular high rate', noise: 'Noise detected' },
    episodeCols: ['Type', 'Days ago', 'Duration', 'Highest rate', 'Mode switch'], yes: 'yes', no: 'no',
    tests: 'Tests', thresholdTest: 'Threshold test', sensingTest: 'Sensing test', stop: 'Stop test',
    running: { threshold: '{ch} threshold test: {out} V / {pw} ms at {rate}/min. Stop when you see loss of capture.', sensing: '{ch} sensing test: waiting for the underlying rhythm.' },
    pauseNow: 'Current pause: {ms} ms', asystoleTotal: 'Asystole during tests: {ms} ms',
    results: 'Today’s measurements', resultCols: ['Chamber', 'Threshold', 'Sensing'],
    status: { measured: '{v}', noCapture: '> {v} V (no capture)', notReached: 'threshold not reached (captured at ≤ {v} V)', notMeasurable: 'not measurable', none: 'not done' },
    late: 'test ran on after loss of capture',
    settingsTitle: 'Program', close: 'Close', apply: 'Changes apply at once.', noLead: 'no lead',
    endTitle: 'End check', findingsPrompt: 'Finding (you may pick more than one)', handlingPrompt: 'Handling', submit: 'Score and reveal', cancel: 'Back to the check',
    scoreTitle: 'Score (teaching only): {t} / 100', revealTitle: 'Diagnosis', suggested: 'One correct end state', yourPicks: 'Your picks', again: 'New case',
    scoreItems: { findings: 'Problem identified', thresholds: 'Thresholds measured', sensing: 'Sensing measured', asystole: 'Asystole during tests', outputMargin: 'Output safety margin', sensingMargin: 'Sensing margin', handling: 'Handling and settings' },
    findings: {
      normal: 'Normal device and lead function', thresholdRise: 'Rising threshold, safety margin too small', conductorFracture: 'Lead conductor fracture', insulationBreach: 'Lead insulation breach',
      atrialUndersensing: 'Atrial undersensing', ventricularUndersensing: 'Ventricular undersensing', ventricularOversensing: 'Ventricular oversensing', atrialDislodgement: 'Atrial lead dislodgement',
      batteryEri: 'Battery at ERI (elective replacement)', ahre: 'Atrial high-rate episodes', unnecessaryRvPacing: 'Unnecessary high RV pacing percentage', pacemakerTachycardia: 'Pacemaker-mediated tachycardia'
    },
    handling: {
      noChange: 'No change, routine follow-up', raiseOutput: 'Raise output to a safe margin', adjustSensitivity: 'Reprogram sensitivity', leadRevision: 'Refer for lead revision',
      generatorChange: 'Schedule generator replacement', reportAhre: 'Report episodes to the physician: stroke risk and anticoagulation review', promoteConduction: 'Promote intrinsic AV conduction (longer AV delay)',
      programVvi: 'Mode independent of the atrial lead (VVI)', closerFollowup: 'Bring the next check forward'
    },
    storageFailed: 'Persistent storage unavailable; the score is kept for this session.'
  }
});

/** Fill {key} placeholders. */
export const fill = (template, params) => String(template).replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ''));
