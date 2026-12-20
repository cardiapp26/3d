// Text of the "case of the day" block on the welcome page. Plain bilingual data (no DOM).
// The task lines are the same for every case of a kind and name no finding, so they can never
// give a case away.

const w = (tr, en) => Object.freeze({ tr, en });

/** Display order of the daily exercises. */
export const DAILY_KINDS = Object.freeze(['angio', 'pacing', 'quick']);

/** Labels, task lines and button text of the block. */
export const DAILY_TEXT = Object.freeze({
  title: w('Günün vakası', 'Case of the day'),
  lead: w('Bugünün üç alıştırması; yarın yenileri gelir.', 'Today\'s three exercises; new ones come tomorrow.'),
  random: w('Rastgele vaka', 'Random case'),
  randomHint: w('Üç alıştırma türünden birini rastgele açar', 'Opens one of the three exercise types at random'),
  start: w('Başla', 'Start'),
  loading: w('Günün vakaları yükleniyor', 'Loading today\'s cases'),
  done: w('Tamamlandı', 'Done'),
  best: w('en iyi', 'best'),
  kinds: Object.freeze({
    angio: Object.freeze({
      kicker: w('Anjiyografi · gizli lezyon', 'Angiography · hidden lesion'),
      title: w('Anjiyografi vakası', 'Angiography case'),
      task: w(
        'Projeksiyonları seçerek damar ağacını tara; varsa lezyonun segmentini ve darlık derecesini işaretle.',
        'Choose projections to scan the coronary tree; mark the segment and stenosis grade of any lesion.'
      )
    }),
    pacing: Object.freeze({
      kicker: w('CIED · cihaz kontrolü', 'CIED · device follow-up'),
      title: w('Kalp pili kontrolü', 'Pacemaker follow-up'),
      task: w(
        'Kontrol konsolunda eşik, algılama ve pil testlerini yap; bulguyu ve yönetimi seç.',
        'Run the threshold, sensing and battery tests on the console; choose the finding and the handling.'
      )
    }),
    quick: Object.freeze({
      kicker: w('Hızlı anjiyo · günün oturumu', 'Quick angio · daily session'),
      title: w('Günün 10 turu', 'Today\'s ten rounds'),
      task: w(
        'İki projeksiyonda lezyonu bul; segmenti ve darlık derecesini seç, geri bildirimi hemen oku.',
        'Find the lesion in two views; pick the segment and stenosis grade and read the feedback at once.'
      )
    })
  }),
  difficulty: Object.freeze({
    beginner: w('Başlangıç', 'Beginner'),
    intermediate: w('Orta', 'Intermediate'),
    advanced: w('İleri', 'Advanced')
  }),
  difficultyLabel: w('Zorluk', 'Difficulty')
});
