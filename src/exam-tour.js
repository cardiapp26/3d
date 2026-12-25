// Guided examination tours: for each lesion five to seven steps, built from
// the same tables and models the panel uses, so a tour can never disagree with
// what is heard. Each step is one examination input (site, chest piece,
// position, breathing, maneuver), a sentence on what to find, two hints, and
// the thing to hear (`target`), which the tests check is audible in that
// state. Pure, no DOM access; exam-guide-panel.js shows the steps.

import { CHEST_PIECES, POSITIONS } from './exam-bedside.js';
import { FINDINGS, LISTENING_SITES } from './exam-findings.js';
import { NECK_TEXT } from './exam-neck-card.js';
import { bestPiece, findingWords, s2Text } from './exam-panel-parts.js';
import { MANEUVERS } from './exam-physiology.js';
import { examState } from './exam-state.js';
import { STATIONS, STATION_IDS, stationFindings } from './exam-stations-data.js';

export const TOUR_VIEWS = Object.freeze(['auscultation', 'maneuvers', 'bedside']);
const MAX_STEPS = 7;
const DROP_ORDER = ['timing', 'softer'];           // left out first when a tour is too long
const AXIS_MANEUVERS = new Set(['inspiration', 'expiration', 'left_lateral']);   // also bedside axes; other maneuvers come first
const POSITION_GAIN = 0.05;                        // a position step needs at least this rise in the response score

const LANGS = ['tr', 'en'];
const both = fn => Object.freeze(Object.fromEntries(LANGS.map(lang => [lang, fn(lang)])));
const lower = text => text.charAt(0).toLowerCase() + text.slice(1);
const site = (id, lang) => LISTENING_SITES[id].label[lang];

const HINTS = Object.freeze({
  best: {
    tr: f => ['Önce S1 ve S2\'yi bulun: karotis nabzının yükselişi S1\'den hemen sonra gelir.', `Yayılım: ${f.radiation.tr}.`],
    en: f => ['Find S1 and S2 first: the carotid upstroke comes just after S1.', `Radiation: ${f.radiation.en}.`]
  },
  timing: {
    tr: (f, w) => ['Sistol S1 ile S2 arasıdır; diyastol daha uzundur ve hız arttıkça kısalır.', w.pitch ? `Frekans: ${w.pitch}.` : 'Üfürüm yoksa seslerin sayısına ve şiddetine bakın.'],
    en: (f, w) => ['Systole lies between S1 and S2; diastole is longer and shortens as the rate rises.', w.pitch ? `Pitch: ${w.pitch}.` : 'Without a murmur, count the sounds and judge their loudness.']
  },
  radiation: {
    tr: f => [`En iyi duyulduğu yer: ${site(f.area, 'tr')}.`, 'Odakları sırayla deneyin: üfürümün yayılmadığı yerde ses kaybolur.'],
    en: f => [`Best heard at: ${site(f.area, 'en')}.`, 'Try the sites in turn: where the murmur does not radiate, it disappears.']
  },
  position: {
    tr: () => ['Sol lateral dekübit apeksi göğüs duvarına yaklaştırır; düşük frekanslı sesler çan ile aranır.', 'Oturup öne eğilmek ve ekspiryumda nefes tutmak kalbin tabanını göğüs duvarına yaklaştırır.'],
    en: () => ['Left lateral decubitus brings the apex to the chest wall; low-pitched sounds are sought with the bell.', 'Sitting forward in held expiration brings the base of the heart to the chest wall.']
  },
  maneuver: {
    tr: () => ['Manevradan önce ve sonra aynı odakta, aynı steteskop başlığıyla dinleyin.', 'Yanıt tablosu modelin yanıtını ders kitabı tablosuyla yan yana gösterir.'],
    en: () => ['Listen at the same site with the same chest piece before and after the maneuver.', 'The response table puts the model next to the textbook table.']
  },
  s2: {
    tr: () => ['Normalde ayrılma inspiryumda genişler, ekspiryumda kapanır.', 'Solunumla değişmeyen geniş ayrılma atriyal septal defekti düşündürür.'],
    en: () => ['Normally the split widens in inspiration and closes in expiration.', 'A wide split that does not move with breathing suggests an atrial septal defect.']
  },
  pulse: {
    tr: () => ['Karotis nabzı tek vurudur ve basmakla kaybolmaz; venöz nabız çift dalgalıdır ve hafif basıyla kaybolur.', 'Venöz sütunun yüksekliği 45 derecede, sternal açıdan dikey olarak ölçülür.'],
    en: () => ['The carotid pulse is a single beat and is not abolished by pressure; the venous pulse has two waves and disappears with light pressure.', 'The height of the venous column is measured vertically from the sternal angle at 45 degrees.']
  },
  bedside: {
    tr: () => ['Her istasyonda beklenmeyen bulgular da listelenir: yokluğu da bilgidir.', 'Eponim bulguların duyarlılığı düşüktür; bulunmamaları lezyonu dışlamaz.'],
    en: () => ['Each station also lists the signs that are not expected: their absence is information too.', 'Eponymous signs have a low sensitivity; their absence does not exclude the lesion.']
  }
});

function builder(lesionId) {
  const f = FINDINGS[lesionId];
  const base = Object.freeze({ lesionId, areaId: f.area, piece: bestPiece(lesionId), position: 'supine', respiration: 'normal', maneuverId: 'rest' });
  const words = both(lang => findingWords(f, lang));
  const primary = f.grade > 0 ? 'murmur' : f.sounds.includes('knock') ? 'sound:K' : 'sound:S1';
  const step = (kind, input, target, text, { hintKey = kind, ...extra } = {}) => Object.freeze({
    id: `${lesionId}-${kind}`, kind, view: 'auscultation', ...extra, input: Object.freeze({ ...base, ...input }), target,
    text: both(text), hints: both(lang => Object.freeze(HINTS[hintKey][lang](f, words[lang])))
  });
  return { f, base, words, primary, step };
}

function listeningSteps({ f, base, words, primary, step }) {
  const pieceName = lang => lower(CHEST_PIECES[base.piece].label[lang]);
  const steps = [
    step('best', {}, primary, lang => (lang === 'tr'
      ? `${site(f.area, 'tr')}: ${pieceName('tr')} ile dinleyin. ${words.tr.timing}.`
      : `${site(f.area, 'en')}: listen with the ${pieceName('en')}. ${words.en.timing}.`)),
    step('timing', {}, primary, lang => (lang === 'tr'
      ? `Şeridi izleyin ve "Sesleri etiketle" seçeneğini açın: ${lower(words.tr.timing)}. İmleç kalp saatiyle ilerler; sesin S1 ve S2'ye göre yerini bulun.`
      : `Watch the strip with "Label sounds" on: ${lower(words.en.timing)}. The cursor follows the cardiac clock; place the sound against S1 and S2.`))
  ];
  if (primary !== 'murmur') return steps;
  const radiated = (f.radiatesTo || []).find(areaId => examState({ ...base, areaId }).murmur.audible);
  if (radiated) {
    steps.push(step('radiation', { areaId: radiated }, 'murmur', lang => (lang === 'tr'
      ? `${site(radiated, 'tr')}: üfürüm buraya yayılır; burada daha hafif duyulur.`
      : `${site(radiated, 'en')}: the murmur radiates here; it is softer at this site.`)));
  }
  const supine = examState(base).murmur.score;
  const position = Object.keys(POSITIONS).filter(id => id !== 'supine')
    .map(id => ({ id, st: examState({ ...base, position: id }) }))
    .filter(({ st }) => st.murmur.audible && st.murmur.score >= supine + POSITION_GAIN)
    .sort((a, b) => b.st.murmur.score - a.st.murmur.score)[0];
  if (position) {
    steps.push(step('position', { position: position.id }, 'murmur', lang => (lang === 'tr'
      ? `Pozisyon: ${lower(POSITIONS[position.id].label.tr)}. Üfürüm bu pozisyonda belirginleşir.`
      : `Position: ${lower(POSITIONS[position.id].label.en)}. The murmur is brought out in this position.`)));
  }
  return steps;
}

function maneuverSteps({ f, base, step }) {
  if (!f.grade) return [];
  const pick = sign => Object.keys(f.expected)
    .filter(id => f.expected[id] === sign && examState({ ...base, maneuverId: id }).murmur.audible)
    .sort((a, b) => AXIS_MANEUVERS.has(a) - AXIS_MANEUVERS.has(b))[0];
  const make = (kind, id, tr, en) => step(kind, { maneuverId: id }, 'murmur', lang => (lang === 'tr'
    ? `${MANEUVERS[id].label.tr}: üfürüm ${tr}. ${MANEUVERS[id].note?.tr || ''}`
    : `${MANEUVERS[id].label.en}: the murmur becomes ${en}. ${MANEUVERS[id].note?.en || ''}`).trim(), { view: 'maneuvers', hintKey: 'maneuver' });
  const up = pick('+'), down = pick('-');
  return [...(up ? [make('louder', up, 'artar', 'louder')] : []), ...(down ? [make('softer', down, 'azalır', 'softer')] : [])];
}

function closingSteps({ base, step }) {
  const s2Input = { areaId: 'pulmonic', piece: 'diaphragm', respiration: 'insp-hold' };
  const s2 = examState({ ...base, ...s2Input }), rest = examState(base);
  const busiest = STATION_IDS.map(id => ({ id, present: stationFindings(rest, id).present }))
    .sort((a, b) => b.present.length - a.present.length)[0];
  const signs = lang => busiest.present.map(item => lower(item.label[lang])).join(', ');
  const n = value => Math.round(value);
  return [
    step('s2', s2Input, 'sound:A2', lang => (lang === 'tr'
      ? `Pulmoner odak, diyafram, inspiryumda tutma. ${s2Text(s2, 'tr')}.`
      : `Pulmonic area, diaphragm, held inspiration. ${s2Text(s2, 'en')}.`)),
    step('pulse', {}, 'pulse', lang => (lang === 'tr'
      ? `Boyun ve nabız kartına bakın. Karotis nabzı: ${NECK_TEXT.tr.carotid[rest.carotid.character]}. Kan basıncı ${n(rest.vitals.sbp)}/${n(rest.vitals.dbp)} mmHg.`
      : `Look at the neck and pulse card. Carotid pulse: ${NECK_TEXT.en.carotid[rest.carotid.character]}. Blood pressure ${n(rest.vitals.sbp)}/${n(rest.vitals.dbp)} mmHg.`)),
    step('bedside', {}, 'signs', lang => {
      const name = STATIONS[busiest.id].label[lang];
      if (!busiest.present.length) return lang === 'tr' ? 'Yatak başı sekmesi: bu lezyonda periferik bulgu beklenmez. Yine de her istasyonu sırayla arayın.' : 'Bedside tab: no peripheral sign is expected with this lesion. Go through every station all the same.';
      return lang === 'tr' ? `Yatak başı sekmesi, ${lower(name)}. Beklenen bulgular: ${signs('tr')}.` : `Bedside tab, ${lower(name)}. Expected signs: ${signs('en')}.`;
    }, { view: 'bedside', station: busiest.present.length ? busiest.id : 'neck' })
  ];
}

const cache = new Map();

/**
 * The tour of a lesion.
 * @returns {ReadonlyArray<{ id: string, kind: string, view: string, station?: string, input: object, target: string,
 *   text: { tr: string, en: string }, hints: { tr: string[], en: string[] } }>} frozen; empty for an unknown lesion
 */
export function tourFor(lesionId) {
  if (!Object.hasOwn(FINDINGS, lesionId)) return Object.freeze([]);
  if (!cache.has(lesionId)) {
    const b = builder(lesionId);
    let steps = [...listeningSteps(b), ...maneuverSteps(b), ...closingSteps(b)];
    for (const kind of DROP_ORDER) if (steps.length > MAX_STEPS) steps = steps.filter(item => item.kind !== kind);
    cache.set(lesionId, Object.freeze(steps.slice(0, MAX_STEPS)));
  }
  return cache.get(lesionId);
}

/** Whether what a step asks the learner to hear is audible in its state; steps without a sound to hear are true. */
export function tourTargetHeard(step) {
  const st = examState(step.input);
  if (step.target === 'murmur') return st.murmur.audible;
  if (step.target.startsWith('sound:')) return Boolean(st.sounds.find(sound => sound.label === step.target.slice(6))?.audible);
  return true;
}
