/** Interface text of the temporary pacing simulator (TR / EN). */
export const TP_TEXT = Object.freeze({
  tr: {
    title: 'Geçici pacemaker simülatörü', lead: 'Hasta başı monitörü ile harici çift odacıklı pil kutusu. Ayarı değiştir, monitörde sonucu izle.',
    disclaimer: 'Özgün, şematik eğitim modeli. Değerler öğretim amaçlıdır; hasta bakımında kullanılmaz ve belirli bir cihazı temsil etmez.',
    cases: 'Vakalar', monitor: 'Hasta başı monitörü', box: 'Geçici pil kutusu', restart: 'Vakayı baştan başlat',
    play: 'Oynat', stop: 'Durdur', back: '0,25 sn geri', forward: '0,25 sn ileri', playback: 'Oynatma', review: 'Kayıt inceleniyor: {s} sn önce', stopped: 'Durduruldu', live: 'Canlı',
    canvas: 'Monitör: DII EKG, arter basıncı ve pletismografi', ecg: 'DII', art: 'ART mmHg', pleth: 'Pleth',
    hr: 'Kalp hızı', bp: 'Arter basıncı', map: 'OAB', spo2: 'SpO₂', asystole: 'Asistoli',
    A: 'Atriyum', V: 'Ventrikül', pace: 'PACE', sense: 'SENSE',
    pause: 'PAUSE', resume: 'Uyarıyı sürdür', pausing: 'Uyarı durduruldu, {s} sn sonra kendiliğinden döner.', emergency: 'ACİL DOO', emergencyOff: 'DOO’dan çık', emergencyOn: 'Acil asenkron uyarı: DOO 80/dk, tam çıkış, algılama kapalı.',
    dial: { mode: 'Mod', rate: 'Alt hız', aOut: 'A çıkış', vOut: 'V çıkış', aSens: 'A duyarlılık', vSens: 'V duyarlılık', av: 'AV aralığı', pvarp: 'PVARP' },
    unit: { mode: '', rate: '/dk', aOut: 'mA', vOut: 'mA', aSens: 'mV', vSens: 'mV', av: 'ms', pvarp: 'ms' },
    less: '{d}: azalt', more: '{d}: artır', prev: 'Mod: önceki', next: 'Mod: sonraki', locked: 'Bu derste kilitli', unused: 'Bu modda kullanılmaz',
    sensHint: 'Küçük mV sayısı daha duyarlı algılama demektir.',
    tasks: 'Görevler', taskDone: 'Tamamlandı', taskNow: 'Sıradaki', allDone: 'Tüm görevler tamam. Soruyu yanıtla.', free: 'Serbest çalışma: tüm ayarları aç', freeOn: 'Serbest çalışma açık: tüm ayarlar kullanılabilir.',
    question: 'Soru', right: 'Doğru.', wrong: 'Doğru yanıt: {a}.', nextCase: 'Sonraki vaka',
    about: 'Model ve sınırlar',
    limits: ['Zamanlama ventrikül tabanlıdır: alt hız, AV aralığı, PVARP, 120/dk üst izleme hızı, ventriküler körleme ve refrakter süre.', 'Basınç basit bir windkessel modelidir: doluş süresi, AV senkronisi ve uyarı yolu nabız basıncını değiştirir.', 'Otomatik mod değişimi, hız histerezisi ve güvenlik uyarısı (safety pacing) yoktur. VT ve VF oluşmaz.', 'Eşik, R dalgası ve hemodinami değerleri kurgu vakalar için seçilmiştir.']
  },
  en: {
    title: 'Temporary pacemaker simulator', lead: 'A bedside monitor and an external dual chamber pacing box. Change a setting and watch the result on the monitor.',
    disclaimer: 'Original schematic teaching model. The values are for teaching only; not for patient care and not a copy of any device.',
    cases: 'Cases', monitor: 'Bedside monitor', box: 'Temporary pacing box', restart: 'Restart the case',
    play: 'Play', stop: 'Stop', back: 'Back 0.25 s', forward: 'Forward 0.25 s', playback: 'Playback', review: 'Reviewing: {s} s ago', stopped: 'Stopped', live: 'Live',
    canvas: 'Monitor: lead II ECG, arterial pressure and plethysmogram', ecg: 'II', art: 'ART mmHg', pleth: 'Pleth',
    hr: 'Heart rate', bp: 'Arterial pressure', map: 'MAP', spo2: 'SpO₂', asystole: 'Asystole',
    A: 'Atrium', V: 'Ventricle', pace: 'PACE', sense: 'SENSE',
    pause: 'PAUSE', resume: 'Resume pacing', pausing: 'Pacing is held; it returns by itself in {s} s.', emergency: 'EMERGENCY DOO', emergencyOff: 'Leave DOO', emergencyOn: 'Emergency asynchronous pacing: DOO 80/min, full output, no sensing.',
    dial: { mode: 'Mode', rate: 'Lower rate', aOut: 'A output', vOut: 'V output', aSens: 'A sensitivity', vSens: 'V sensitivity', av: 'AV interval', pvarp: 'PVARP' },
    unit: { mode: '', rate: '/min', aOut: 'mA', vOut: 'mA', aSens: 'mV', vSens: 'mV', av: 'ms', pvarp: 'ms' },
    less: '{d}: lower', more: '{d}: raise', prev: 'Mode: previous', next: 'Mode: next', locked: 'Locked in this lesson', unused: 'Not used in this mode',
    sensHint: 'A smaller mV number means more sensitive sensing.',
    tasks: 'Tasks', taskDone: 'Done', taskNow: 'Now', allDone: 'All tasks done. Answer the question.', free: 'Free practice: open every setting', freeOn: 'Free practice is on: every setting is open.',
    question: 'Question', right: 'Correct.', wrong: 'Correct answer: {a}.', nextCase: 'Next case',
    about: 'Model and limits',
    limits: ['Timing is ventricular-based: lower rate, AV interval, PVARP, an upper tracking rate of 120/min, ventricular blanking and refractory periods.', 'Pressure is a simple windkessel: filling time, AV synchrony and the activation route change the pulse pressure.', 'There is no automatic mode switch, rate hysteresis or safety pacing. VT and VF do not occur.', 'Thresholds, R waves and hemodynamics were chosen for invented cases.']
  }
});
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
