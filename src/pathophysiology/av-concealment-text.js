// Bilingual copy of the flutter to AF rate lesson (av-concealment-lab.js).
export const AV_CONCEALMENT_TEXT = {
  tr: {
    kicker: 'AV DÜĞÜMDE GİZLİ İLETİ',
    title: 'Flutter AF’ye dönünce ventrikül hızı neden yavaşlar?',
    intro: 'Atriyum hızlanır, ama ventrikül çoğu zaman yavaşlar. AV düğüme daha sık ve düzensiz gelen uyarıların bir kısmı düğüme girip içinde söner. Sönen uyarı ventriküle ulaşmaz, fakat düğümü yeniden refrakter bırakır.',
    clock: '8 saniyelik şerit',
    choose: 'Aynı flutter, üç farklı devam',
    cases: {
      af: ['Flutter → AF', 'AF’de düğüm toparlanmak üzereyken yeni bir uyarı içeri girer, yarı yolda söner ve refrakterliği uzatır (turuncu). Sıradaki uyarı da kapıyı kapalı bulur. Ventrikül yanıtı hem seyrekleşir hem düzensizleşir.'],
      noConcealment: ['Gizli ileti olmasaydı', 'Düşünce deneyi: AF dizisi birebir aynı, ama sönen uyarılar iz bırakmıyor. Düğüm her refrakter dönemin hemen ardından gelen ilk uyarıyı geçirir ve ventrikül flutter’dakinden daha hızlı atar. Aradaki fark gizli iletidir.'],
      slowFlutter: ['Flutter yavaşlarsa (sınıf IC)', 'Ters örnek: flekainid veya propafenon flutter devresini yavaşlatabilir. Uyarılar arası süre düğümün refrakter dönemini aşınca her uyarı geçer (1:1). Atriyum yavaşlar, ventrikül hızlanır.']
    },
    nodeFigure: 'AV düğümün içi', stripFigure: 'Merdiven diyagramı ve ritim şeridi',
    atria: 'Atriyum', node: 'AV düğüm', ventricles: 'Ventrikül', ventricleShort: 'ventrikül',
    ready: 'Uyarılabilir', refractory: 'Refrakter', extended: 'Refrakterlik uzadı',
    ecg: 'EKG (şematik)', flutter: 'Flutter', slowed: 'Yavaşlamış flutter', af: 'AF',
    legend: { conducted: 'Ventriküle geçti', concealed: 'Düğümde söndü (gizli ileti)', blocked: 'Girişte durdu', refractory: 'Refrakter dönem', extension: 'Gizli iletinin eklediği süre' },
    metricHead: ['Ölçüm', 'Önce', 'Sonra'],
    metrics: { atrial: 'Atriyum hızı', ventricular: 'Ventrikül hızı', concealed: 'Düğümde sönen uyarı' },
    perMinute: '/dk',
    points: [
      ['Flutter’da neden 2:1?', 'Uyarılar düzenli gelir, tipik olarak yaklaşık 300/dk. Düğüm birini geçirir, ikincisini refrakterken karşılar, üçüncüye kadar toparlanır. Ventrikül hızı yaklaşık 150/dk olur.'],
      ['Döner kapı benzetmesi', 'Flutter’da insanlar sırayla gelir ve her iki kişiden biri geçer. AF’de kalabalık aynı anda yüklenir. Kapıya girip yarıda kalanlar arkadakileri de tıkar, içeri daha az kişi girer.'],
      ['Klinikte karşılığı', 'Sınıf IC ilaçlarla 1:1 flutter riski nedeniyle genellikle bir AV düğüm blokeri de verilir. WPW’de hızlı ileten aksesuar yol AV düğümü atlar; AF çok hızlı iletilip VF’ye dönüşebilir.'],
      ['Kural değil, eğilim', 'Sempatik tonus yüksekse AF’de de hız 150/dk’yı aşabilir. AF’de yanıtı düğümün refrakterliği, uyarıların toplanması ve elektrotonik etkileşim de belirler.']
    ],
    scope: 'Öğretim modeli: tek bir refrakter saat ve kısmi giriş penceresi kullanır. Süreler mekanizmayı göstermek için seçildi, hasta verisi değildir. Gerçekte flutter’da bloke olan uyarılar da düğüme bir miktar girebilir.',
    sources: 'Kaynaklar'
  },
  en: {
    kicker: 'CONCEALED CONDUCTION IN THE AV NODE',
    title: 'Why does the ventricular rate slow when flutter becomes AF?',
    intro: 'The atria speed up, yet the ventricles usually slow down. Impulses now reach the AV node more often and irregularly, and some of them enter it and die inside. They never reach the ventricles, but they leave the node refractory again.',
    clock: '8-second strip',
    choose: 'Same flutter, three different sequels',
    cases: {
      af: ['Flutter → AF', 'In AF a new impulse enters just as the node is about to recover, dies halfway and extends refractoriness (orange). The next impulse finds the door shut as well. The ventricular response becomes both slower and irregular.'],
      noConcealment: ['Without concealment', 'Thought experiment: exactly the same AF sequence, but the impulses that die leave no trace. The node passes the first impulse after every refractory period and the ventricles beat faster than in flutter. The difference is concealed conduction.'],
      slowFlutter: ['If flutter slows (class IC)', 'The reverse case: flecainide or propafenone can slow the flutter circuit. Once the interval between impulses exceeds the refractory period of the node, every impulse passes (1:1). The atria slow down and the ventricles speed up.']
    },
    nodeFigure: 'Inside the AV node', stripFigure: 'Ladder diagram and rhythm strip',
    atria: 'Atria', node: 'AV node', ventricles: 'Ventricles', ventricleShort: 'ventricles',
    ready: 'Excitable', refractory: 'Refractory', extended: 'Refractoriness extended',
    ecg: 'ECG (schematic)', flutter: 'Flutter', slowed: 'Slowed flutter', af: 'AF',
    legend: { conducted: 'Reached the ventricles', concealed: 'Died in the node (concealed)', blocked: 'Stopped at the entrance', refractory: 'Refractory period', extension: 'Time added by concealment' },
    metricHead: ['Measure', 'Before', 'After'],
    metrics: { atrial: 'Atrial rate', ventricular: 'Ventricular rate', concealed: 'Impulses that died in the node' },
    perMinute: '/min',
    points: [
      ['Why 2:1 in flutter?', 'Impulses arrive regularly, typically at about 300/min. The node passes one, meets the second while refractory and has recovered by the third. The ventricular rate is about 150/min.'],
      ['The revolving door', 'In flutter people arrive in single file and every second person gets through. In AF the crowd pushes at once. Those who get stuck halfway also hold up the people behind them, so fewer get in.'],
      ['At the bedside', 'Because class IC drugs carry a risk of 1:1 flutter, an AV nodal blocker is usually given as well. In WPW a fast accessory pathway bypasses the AV node, so AF can conduct very rapidly and degenerate into VF.'],
      ['A tendency, not a rule', 'With high sympathetic tone the rate in AF can also exceed 150/min. Nodal refractoriness, summation of impulses and electrotonic interaction shape the response in AF too.']
    ],
    scope: 'Teaching model: one refractory clock with a partial-entry window. Timings were chosen to show the mechanism and are not patient data. In reality, impulses blocked during flutter may also penetrate the node to some extent.',
    sources: 'Sources'
  }
};
