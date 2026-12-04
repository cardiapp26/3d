// Practical and clinical cards of WP56 (phase F61): live laboratory preparation, sedation and PVS cards with the
// cardioversion tooltip (Handbook 1.2B, 2.1C, Tracing 2.3a-ii, ch. 7, 7.3D), the skin preparation and leakage
// current items of the recording noise hunt (Handbook 1.4B) and the pre-excited AF compare card (Handbook 6.8A).
// Every card exists in both languages with the same structure, carries its book reference and has no em dash.
import assert from 'node:assert/strict';
import { PREP_TEXT } from '../../src/eps/ep-live-text-prep.js';
import { LIVE_TEXT } from '../../src/eps/ep-live-text.js';
import { RECORDING_TEXT } from '../../src/eps/recording-text.js';
import { EP_COMPARE } from '../../src/eps/ep-case-text.js';

const EM = String.fromCharCode(0x2014);
const noEm = (value, label) => assert.ok(!JSON.stringify(value).includes(EM), `${label}: no em dash`);

// 1. Live laboratory cards: same ids and item counts in both languages, merged into LIVE_TEXT.
const ids = (lang) => PREP_TEXT[lang].cards.map((c) => c.id);
assert.deepEqual(ids('tr'), ['prep', 'sedation', 'pvs']);
assert.deepEqual(ids('en'), ids('tr'));
PREP_TEXT.tr.cards.forEach((card, i) => {
  assert.equal(PREP_TEXT.en.cards[i].items.length, card.items.length, `${card.id}: same number of items`);
  for (const lang of ['tr', 'en']) assert.ok(PREP_TEXT[lang].cards[i].items.every((item) => item.length > 20), `${lang} ${card.id}: items written`);
});
for (const lang of ['tr', 'en']) {
  assert.equal(LIVE_TEXT[lang].prep, PREP_TEXT[lang], `${lang}: merged into LIVE_TEXT`);
  noEm(PREP_TEXT[lang], `${lang} prep`);
}
const card = (lang, id) => PREP_TEXT[lang].cards.find((c) => c.id === id);
const all = (lang, id) => card(lang, id).items.join(' ');
// Preparation (Handbook 1.2B, p. 5; indifferent plate 8.1B).
assert.match(card('tr', 'prep').title, /el kitabı 1\.2B/); assert.match(card('en', 'prep').title, /Handbook 1\.2B/);
assert.match(all('tr', 'prep'), /en az dört yarı ömür.*2-3 gün.*AV düğüm ablasyonu/s);
assert.match(all('en', 'prep'), /at least four half-lives.*2-3 days.*AV node ablation/s);
assert.match(all('tr', 'prep'), /Amiodaron uzun yarı ömrü.*olgu bazında/s); assert.match(all('en', 'prep'), /Amiodarone.*long half-life.*case by case/s);
assert.match(all('tr', 'prep'), /nötr \(indifferent\) elektrot plağı.*el kitabı 8\.1B/s); assert.match(all('en', 'prep'), /indifferent skin electrode plate.*Handbook 8\.1B/s);
// Sedation and baseline findings (Handbook 1.2B, 2.1C p. 17, Tracing 2.3a-ii p. 28).
assert.match(card('en', 'sedation').title, /Handbook 1\.2B, 2\.1C, Tracing 2\.3a-ii/); assert.match(card('tr', 'sedation').title, /el kitabı 1\.2B, 2\.1C, Trase 2\.3a-ii/);
assert.match(all('en', 'sedation'), /any medication may affect the inducibility.*normal heart VT/s);
assert.match(all('tr', 'sedation'), /indüklenebilirliğini etkileyebileceğini.*normal kalpte VT/s);
assert.match(all('en', 'sedation'), /prolonged AH interval from enhanced vagal tone \(normal 55–125 ms\).*atropine/s);
assert.match(all('tr', 'sedation'), /artmış vagal tonus.*AH.*55–125 ms.*atropin/s);
assert.match(all('en', 'sedation'), /low atrial septum.*inverted P in aVF.*proximal CS/s);
assert.match(all('tr', 'sedation'), /alçak atriyal septum.*aVF'de ters P.*proksimal CS/s);
// Programmed ventricular stimulation (Handbook ch. 7, pp. 154-155): monomorphic VT, low-value arrhythmias, four
// purposes, no fixed guideline class; the cardioversion line (Handbook 7.3D) closes the card and is the tooltip.
assert.match(card('en', 'pvs').title, /Handbook ch\. 7, pp\. 154-155/); assert.match(card('tr', 'pvs').title, /el kitabı bölüm 7, s\. 154-155/);
assert.match(all('en', 'pvs'), /Monomorphic VT.*non-sustained VT.*torsade de pointes.*primary VF/s);
assert.match(all('tr', 'pvs'), /monomorfik VT.*Sürekli olmayan VT.*torsade de pointes.*primer VF/s);
for (const lang of ['tr', 'en']) {
  const items = card(lang, 'pvs').items;
  assert.deepEqual(['(i)', '(ii)', '(iii)', '(iv)'].map((n) => items.filter((t) => t.startsWith(`${n} `)).length), [1, 1, 1, 1], `${lang}: four purposes`);
  assert.ok(!/class (I|II|III)\b|sınıf (I|II|III)\b/i.test(all(lang, 'pvs')), `${lang}: no fixed guideline class`);
  assert.equal(items.at(-1), PREP_TEXT[lang].shockTip, `${lang}: cardioversion line on the card and the button`);
}
assert.match(all('en', 'pvs'), /no dogmatic list.*current guidelines.*no class of recommendation/s);
assert.match(all('tr', 'pvs'), /kesin bir liste vermez.*güncel kılavuzlara.*öneri sınıfı vermez/s);
assert.match(PREP_TEXT.en.shockTip, /hemodynamic collapse.*synchronized cardioversion.*few seconds.*unconscious.*amnestic.*midazolam.*Handbook 7\.3D/s);
assert.match(PREP_TEXT.tr.shockTip, /hemodinamik çöküş.*senkronize kardiyoversiyon.*bilincini kaybedene kadar birkaç saniye.*midazolam gibi amnezik.*el kitabı 7\.3D/s);

// 2. Recording noise hunt (Handbook 1.4B, p. 11): skin preparation item and the leakage current check, same list
// length and ids in both languages.
const checklistIds = (lang) => RECORDING_TEXT[lang].checklist.map((c) => c.id);
assert.deepEqual(checklistIds('en'), checklistIds('tr'));
assert.ok(checklistIds('tr').includes('skin'));
const item = (lang, id) => RECORDING_TEXT[lang].checklist.find((c) => c.id === id);
assert.match(item('tr', 'skin').title, /cildi dikkatle hazırla/); assert.match(item('en', 'skin').title, /Prepare the skin carefully/);
assert.match(item('tr', 'skin').why, /WCT.*el kitabı 1\.4B/s); assert.match(item('en', 'skin').why, /WCT.*Handbook 1\.4B/s);
assert.match(item('tr', 'ground').why, /kaçak akım.*topraklanmalı.*blendajlı.*el kitabı 1\.4B/s);
assert.match(item('en', 'ground').why, /current leakage.*earthed and shielded.*Handbook 1\.4B/s);
for (const lang of ['tr', 'en']) noEm(RECORDING_TEXT[lang].checklist, `${lang} checklist`);

// 3. Pre-excited AF compare card (Handbook 6.8A, Tracing 6.8a): <200 ms in the book, 250 ms or less in ESC 2019,
// scan the whole recording, alternating runs; same table shape in both languages.
const af = EP_COMPARE['af-preexcited'];
for (const lang of ['tr', 'en']) {
  const c = af[lang];
  assert.equal(c.rows.length, 4, `${lang}: four rows`);
  assert.ok(c.rows.every((r) => r.length === c.head.length), `${lang}: rows match the header`);
  noEm(c, `${lang} pre-excited AF card`);
}
assert.equal(af.en.head.length, af.tr.head.length);
assert.match(af.en.title, /Handbook 6\.8A, Tracing 6\.8a/); assert.match(af.tr.title, /el kitabı 6\.8A, Trase 6\.8a/);
assert.match(af.en.rows[0][1], /below 200 ms.*below 250 ms/); assert.match(af.tr.rows[0][1], /200 ms'nin altında.*250 ms'nin altında/);
assert.match(af.en.rows[0][2], /SPERRI 220 ms/); assert.match(af.tr.rows[0][2], /SPERRI 220 ms/);
assert.match(af.en.rows[1][1], /ESC 2019.*250 ms or less.*no class of recommendation/); assert.match(af.tr.rows[1][1], /ESC 2019.*250 ms veya altını.*öneri sınıfı vermez/);
assert.match(af.en.rows[2][1], /around 250 ms.*below 200 ms.*whole recording/); assert.match(af.tr.rows[2][1], /yaklaşık 250 ms.*200 ms'nin altında.*bütün kayıtta/);
assert.match(af.en.rows[3][1], /little or no pre-excitation.*alternate.*fully pre-excited/); assert.match(af.tr.rows[3][1], /Az ya da hiç preeksite.*daha tam preeksite/);

console.log('PASS ep-practice-cards: preparation, sedation and PVS cards with the cardioversion tooltip, skin preparation and leakage items, pre-excited AF threshold card, in both languages');
