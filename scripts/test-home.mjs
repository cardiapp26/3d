// Welcome page (src/home): every card opens an existing page, has a thumbnail and bilingual
// text; the root entry loads the welcome router; the anatomy menu link carries a 3D route.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DOMAINS, HOME_MODULES, BADGES, HOME_TEXT, DRTR_APPS } from '../src/home/home-data.js';
import { SITE_MODULES } from '../src/site-modules.js';
import { ANGIO_CASES, ANGIO_CASE_SUMMARIES } from '../src/angio/cases/angio-case-data.js';
import { loadCaseProgress, CASE_PROGRESS_KEY } from '../src/angio/cases/angio-case-store.js';
import { CASE_SUMMARY } from '../src/cied/followup/fu-cases.mjs';
import { loadBest, STORAGE_KEY as FOLLOWUP_KEY } from '../src/cied/followup/fu-storage.mjs';
import { QUICK_ANGIO, quickAngioHref } from '../src/angio/quick/quick-descriptor.js';
import { DAILY_KINDS, DAILY_TEXT } from '../src/home/home-daily-text.js';
import { dayNumber, coprimeStride, rotationIndex, normalizeDifficulty, dailyItems, randomExercise, readProgress } from '../src/home/home-daily.js';

const root = new URL('../', import.meta.url);
const bilingual = (o, ctx) => assert.ok(o?.tr?.trim() && o?.en?.trim(), `${ctx} must be bilingual`);

assert.ok(HOME_MODULES.length >= 14, 'every module has a card');
const ids = new Set();
for (const m of HOME_MODULES) {
  assert.ok(!ids.has(m.id), `duplicate card ${m.id}`);
  ids.add(m.id);
  assert.ok(DOMAINS.some((d) => d.id === m.domain), `${m.id}: known domain`);
  bilingual(m.name, `${m.id}.name`);
  bilingual(m.kicker, `${m.id}.kicker`);
  assert.ok(m.points.length >= 2, `${m.id}: at least two points`);
  m.points.forEach((p, i) => bilingual(p, `${m.id}.points[${i}]`));
  if (m.badge) assert.ok(BADGES[m.badge], `${m.id}: known badge`);
  const thumb = new URL(`src/home/thumbs/${m.thumb}.webp`, root);
  assert.ok(fs.existsSync(thumb), `${m.id}: thumbnail exists`);
  assert.ok(fs.statSync(thumb).size < 80_000, `${m.id}: thumbnail is small`);
  // Page cards point at an existing page; the 3D anatomy card carries a route.
  const page = m.path.split('#')[0].replace(/^\.\//, '');
  assert.ok(fs.existsSync(new URL(`${page}index.html`, root)), `${m.id}: ${m.path} exists`);
  if (m.path.includes('#')) assert.match(m.path, /^\.\/#\/mode\/[a-z]+$/, `${m.id}: 3D route`);
}
// Every menu page of the site header has a card (a drawer entry with a mode is a 3D lesson on a listed page).
for (const mod of SITE_MODULES) {
  for (const page of (mod.pages || [mod]).filter((p) => !p.mode)) {
    assert.ok(HOME_MODULES.some((m) => m.id === page.id), `site page ${page.id} has a welcome card`);
  }
}
assert.match(SITE_MODULES.find((m) => m.id === 'anatomy').path, /#\/mode\/anatomy$/, 'anatomy menu link opens the 3D route, not the welcome page');
DOMAINS.forEach((d) => bilingual(d.label, `domain ${d.id}`));
for (const key of ['title', 'navAbout', 'navAboutTitle', 'heroTitle', 'heroLead', 'heroCta', 'howTitle', 'disclaimer']) bilingual(HOME_TEXT[key], key);
for (const key of ['title', 'close', 'disclaimerTitle', 'disclaimer', 'madeBy', 'contactLead', 'thanks', 'limitsTitle', 'limits']) bilingual(HOME_TEXT.about[key], `about.${key}`);
HOME_TEXT.faq.forEach((f, i) => { bilingual(f.q, `faq ${i}.q`); bilingual(f.a, `faq ${i}.a`); });

// DRTR platform links: the home page first, then every app; https on drtr.uk, bilingual text,
// a small local thumbnail.
assert.equal(DRTR_APPS.length, 14, 'DRTR platform lists 14 entries');
assert.equal(new URL(DRTR_APPS[0].url).host, 'drtr.uk', 'the drtr.uk home page comes first');
for (const key of ['navDrtr', 'drtrTitle', 'drtrLead', 'drtrNewTab']) bilingual(HOME_TEXT[key], key);
const appIds = new Set();
const appHosts = new Set();
for (const app of DRTR_APPS) {
  assert.ok(!appIds.has(app.id), `duplicate DRTR app ${app.id}`);
  appIds.add(app.id);
  const url = new URL(app.url);
  assert.equal(url.protocol, 'https:', `${app.id}: https`);
  assert.match(url.host, /^([a-z0-9-]+\.)?drtr\.uk$/, `${app.id}: on drtr.uk`);
  assert.ok(!appHosts.has(url.host), `${app.id}: unique host`);
  appHosts.add(url.host);
  if (typeof app.name === 'string') assert.ok(app.name.trim(), `${app.id}: name`);
  else bilingual(app.name, `${app.id}.name`);
  bilingual(app.description, `${app.id}.description`);
  for (const l of ['tr', 'en']) assert.ok(app.description[l].length <= 90, `${app.id}.description.${l} is short`);
  const thumb = new URL(`src/home/apps/${app.thumb}.webp`, root);
  assert.ok(fs.existsSync(thumb), `${app.id}: thumbnail exists`);
  assert.ok(fs.statSync(thumb).size < 60_000, `${app.id}: thumbnail is small`);
}

// Cards for the new angiography pages and the truthfully updated existing cards.
const card = (id) => HOME_MODULES.find((m) => m.id === id);
const ORDER = HOME_MODULES.map((m) => m.id);
for (const id of ['angio-virtual', 'angio-quick']) {
  assert.ok(card(id), `${id}: card`);
  assert.equal(card(id).domain, 'cath', `${id}: cath domain`);
  assert.equal(card(id).badge, 'new', `${id}: new badge`);
  assert.equal(card(id).points.length, 3, `${id}: three points`);
  assert.ok(Math.abs(ORDER.indexOf(id) - ORDER.indexOf('angio')) <= 4, `${id}: placed with the coronary cards`);
}
assert.equal(card('angio-virtual').name.en, 'Virtual Coronary');
assert.equal(card('angio-quick').name.tr, 'Hızlı Anjiyo');
assert.ok(card('angio').points.some((p) => /Hidden-lesion cases/.test(p.en)), 'angio card names the hidden-lesion cases');
assert.ok(card('cied').points.some((p) => /10 hidden cases/.test(p.en)), 'cied card names the follow-up console and its 10 cases');
assert.equal(CASE_SUMMARY.length, 10, 'the follow-up console has the 10 cases the card claims');
for (const m of HOME_MODULES) {
  assert.ok(m.points.length <= 3, `${m.id}: at most three points`);
  for (const p of m.points) for (const l of ['tr', 'en']) assert.ok(p[l].length <= 80, `${m.id}: point stays short (${p[l]})`);
  // Thumbnails are 640x400 lossy WebP (VP8 header: width and height are 14-bit fields at bytes 26 and 28).
  const bytes = fs.readFileSync(new URL(`src/home/thumbs/${m.thumb}.webp`, root));
  assert.equal(bytes.toString('latin1', 8, 12), 'WEBP', `${m.id}: WebP file`);
  assert.deepEqual([bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff], [640, 400], `${m.id}: thumbnail is 640x400`);
}

// Case of the day: pure logic (no DOM), fed with the real case summaries.
const SOURCES = { angio: ANGIO_CASE_SUMMARIES, pacing: CASE_SUMMARY };
const idsOf = (list) => list.map((c) => c.id);
const itemOf = (items, kind) => items.find((i) => i.kind === kind);
const day0 = new Date(2026, 11, 19, 8, 30);
assert.deepEqual(DAILY_KINDS, ['angio', 'pacing', 'quick']);
for (const key of ['title', 'lead', 'random', 'randomHint', 'start', 'loading', 'done', 'best', 'difficultyLabel']) bilingual(DAILY_TEXT[key], `daily.${key}`);
for (const k of DAILY_KINDS) for (const key of ['kicker', 'title', 'task']) bilingual(DAILY_TEXT.kinds[k][key], `daily.${k}.${key}`);
for (const level of ['beginner', 'intermediate', 'advanced']) bilingual(DAILY_TEXT.difficulty[level], `daily.difficulty.${level}`);

// Determinism: the same local day (any hour) gives the same items; the day number steps by one even over DST changes.
const sameDay = [new Date(2026, 11, 19, 0, 1), new Date(2026, 11, 19, 23, 59)].map((d) => JSON.stringify(dailyItems(d, SOURCES)));
assert.equal(sameDay[0], sameDay[1], 'same day, same items');
assert.equal(JSON.stringify(dailyItems(new Date(2026, 11, 19), SOURCES)), JSON.stringify(dailyItems(new Date(2026, 11, 19), SOURCES)));
for (let i = 0; i < 800; i += 1) {
  assert.equal(dayNumber(new Date(2026, 0, 1 + i)) - dayNumber(new Date(2026, 0, i)), 1, `day number steps by one (${i})`);
}
assert.equal(dailyItems(new Date(NaN), SOURCES).length, 3, 'an invalid date falls back to today');

// Rotation: consecutive days differ, every case appears once per cycle, then the cycle repeats.
for (const [kind, list] of [['angio', ANGIO_CASE_SUMMARIES], ['pacing', CASE_SUMMARY]]) {
  const n = list.length;
  const idsByDay = Array.from({ length: 3 * n }, (_, i) => itemOf(dailyItems(new Date(2026, 5, 1 + i), SOURCES), kind).id);
  for (let i = 1; i < idsByDay.length; i += 1) assert.notEqual(idsByDay[i], idsByDay[i - 1], `${kind}: consecutive days differ`);
  for (let cycle = 0; cycle < 3; cycle += 1) {
    assert.deepEqual([...idsByDay.slice(cycle * n, (cycle + 1) * n)].sort(), idsOf(list).sort(), `${kind}: cycle ${cycle} covers every case once`);
  }
  assert.deepEqual(idsByDay.slice(0, n), idsByDay.slice(n, 2 * n), `${kind}: the cycle repeats`);
}
for (let n = 2; n <= 40; n += 1) {
  const step = coprimeStride(n, 7);
  assert.ok(step % n !== 0, `stride ${step} moves (n=${n})`);
  assert.equal(new Set(Array.from({ length: n }, (_, d) => rotationIndex(n, d, 7))).size, n, `rotation covers n=${n}`);
}
assert.equal(rotationIndex(0, 5, 7), -1, 'empty list has no index');
assert.equal(rotationIndex(5, -3, 7) >= 0, true, 'negative day numbers stay in range');
assert.equal(dailyItems(day0, { angio: [], pacing: [] }).length, 1, 'an empty list drops its item, the quick session stays');
assert.equal(dailyItems(day0, undefined).length, 1, 'missing sources still give the quick session');

// Items: bilingual, neutral, difficulty badge, links that resolve to registered pages and existing case ids.
const NEUTRAL_BANNED = /\b(normal|oklüzyon|occlusion|cto|total|kırık|fracture|dislodg|yer değiştir|undersens|oversens|eri|ahre|bifurk|bifurc|lad|lcx|rca|ostial|ostium|taşikardi|tachycardia)|%\s?\d|\d\s?%/i;
const siteIds = new Set(SITE_MODULES.flatMap((m) => (m.pages || [m]).map((p) => p.id)));
const levels = new Set(['beginner', 'intermediate', 'advanced']);
const taskByKind = { angio: new Set(), pacing: new Set(), quick: new Set() };
for (let i = 0; i < 60; i += 1) {
  const items = dailyItems(new Date(2026, 0, 1 + i), SOURCES);
  assert.deepEqual(items.map((x) => x.kind), DAILY_KINDS, 'one item per exercise type, in order');
  for (const item of items) {
    for (const key of ['title', 'kicker', 'task']) bilingual(item[key], `${item.kind}.${key}`);
    assert.ok(levels.has(item.difficulty), `${item.kind}: difficulty ${item.difficulty}`);
    for (const l of ['tr', 'en']) {
      assert.ok(item.task[l].length <= 130, `${item.kind}: task is one short line`);
      assert.ok(!NEUTRAL_BANNED.test(`${item.title[l]} ${item.task[l]} ${item.kicker[l]}`), `${item.kind}: no finding named (${item.task[l]})`);
    }
    taskByKind[item.kind].add(item.task.tr + item.task.en);
    assert.ok(Object.isFrozen(item), `${item.kind}: frozen item`);
    assert.match(item.href, /^\.\//, `${item.kind}: root-relative link`);
    const url = new URL(item.href, 'http://x/');
    assert.ok(fs.existsSync(new URL(`${url.pathname.slice(1)}index.html`, root)), `${item.kind}: ${item.href} opens an existing page`);
  }
  const [a, p, q] = items;
  assert.equal(new URL(a.href, 'http://x/').searchParams.get('case'), a.id);
  assert.ok(ANGIO_CASES.some((c) => c.id === a.id), 'angio link names an existing case');
  assert.equal(a.difficulty, ANGIO_CASE_SUMMARIES.find((c) => c.id === a.id).difficulty);
  assert.match(p.href, /^\.\/cied\/#\/followup\?case=pm-\d{3}$/);
  assert.ok(CASE_SUMMARY.some((c) => c.id === p.id), 'pacing link names an existing case');
  assert.equal(q.href, quickAngioHref({ daily: true }), 'quick link is the daily session');
  assert.equal(q.difficulty, QUICK_ANGIO.defaultLevel);
  assert.ok(siteIds.has('angio-quick') && siteIds.has('angio') && siteIds.has('cied'), 'linked pages are registered');
  assert.ok(HOME_MODULES.some((m) => m.path === `./${new URL(a.href, 'http://x/').pathname.slice(1)}`), 'angio link belongs to a home card');
  assert.ok(HOME_MODULES.some((m) => m.path === `./${new URL(q.href, 'http://x/').pathname.slice(1)}`), 'quick link belongs to a home card');
}
for (const [kind, set] of Object.entries(taskByKind)) assert.equal(set.size, 1, `${kind}: the task line is the same for every case (it cannot depend on the case)`);
assert.deepEqual([1, 2, 3, 'beginner', 'advanced', 4, 'x', null].map(normalizeDifficulty), ['beginner', 'intermediate', 'advanced', 'beginner', 'advanced', null, null, null]);

// Random button: any of the three types, each with its own `random` (or a fresh seed) link; kinds without cases are left out.
const picks = [0, 0.2, 0.4, 0.5, 0.7, 0.99].map((r) => randomExercise(SOURCES, () => r));
assert.deepEqual(new Set(picks.map((x) => x.kind)), new Set(DAILY_KINDS), 'every exercise type can be drawn');
for (const x of picks) {
  if (x.kind === 'angio') assert.equal(x.href, './angio/?case=random');
  if (x.kind === 'pacing') assert.equal(x.href, './cied/#/followup?case=random');
  if (x.kind === 'quick') assert.match(x.href, /^\.\/angio\/quick\/\?seed=\d+$/);
}
assert.equal(randomExercise({ angio: [], pacing: [] }, () => 0).kind, 'quick', 'only the quick session remains without case lists');
assert.equal(randomExercise(undefined, () => 0.99).kind, 'quick');

// Stored results: the real loaders behind a tolerant reader; missing, corrupt or blocked storage shows no mark.
const fake = (map) => ({ getItem: (k) => (k in map ? map[k] : null) });
const items = dailyItems(day0, SOURCES);
const [angioItem, pacingItem] = items;
const loaders = { angio: loadCaseProgress, pacing: loadBest };
const store = fake({
  [CASE_PROGRESS_KEY]: JSON.stringify({ version: 1, cases: { [angioItem.id]: { best: 80, completed: true, attempts: 2 } } }),
  [FOLLOWUP_KEY]: JSON.stringify({ [pacingItem.id]: 65.4 })
});
assert.deepEqual({ ...readProgress(items, loaders, store) }, { [angioItem.id]: 80, [pacingItem.id]: 65 }, 'stored results become done marks');
assert.deepEqual({ ...readProgress(items, loaders, fake({})) }, {}, 'empty storage');
assert.deepEqual({ ...readProgress(items, loaders, null) }, {}, 'no storage');
assert.deepEqual({ ...readProgress(items, loaders, { getItem() { throw new Error('blocked'); } }) }, {}, 'blocked storage');
assert.deepEqual({ ...readProgress(items, loaders, fake({ [CASE_PROGRESS_KEY]: '{oops', [FOLLOWUP_KEY]: 'null' })) }, {}, 'corrupt JSON');
assert.deepEqual({ ...readProgress(items, loaders, fake({ [CASE_PROGRESS_KEY]: JSON.stringify({ version: 9, cases: 5 }), [FOLLOWUP_KEY]: '[1,2]' })) }, {}, 'wrong shapes');
assert.deepEqual({ ...readProgress(items, loaders, fake({ [CASE_PROGRESS_KEY]: JSON.stringify({ version: 1, cases: { [angioItem.id]: { best: 999, completed: true } } }), [FOLLOWUP_KEY]: JSON.stringify({ [pacingItem.id]: 500, 'pm-999': 50 }) })) }, {}, 'out-of-range scores are dropped');
assert.deepEqual({ ...readProgress(items, { angio() { throw new Error('x'); }, pacing: loadBest }, store) }, { [pacingItem.id]: 65 }, 'one failing reader does not hide the other');
assert.deepEqual({ ...readProgress(items, undefined, store) }, {}, 'no loaders');

// The welcome bundle stays light: the daily block loads the case data only through import().
for (const file of ['src/home/home-daily.js', 'src/home/home-daily-view.js', 'src/home/home-daily-sources.js']) {
  const text = fs.readFileSync(new URL(file, root), 'utf8');
  const staticImports = text.split('\n').filter((l) => /^import\b/.test(l)).join('\n');
  assert.ok(!/angio-case|fu-cases|fu-storage|angio-data|three/.test(staticImports), `${file}: no static import of case data or heavy code`);
}
assert.match(fs.readFileSync(new URL('src/home/home-daily-sources.js', root), 'utf8'), /import\('\.\.\/angio\/cases\/angio-case-data\.js'\)/, 'case data is imported dynamically');

const html = fs.readFileSync(new URL('index.html', root), 'utf8');
assert.match(html, /src="\/src\/home\/home\.js"/, 'root loads the welcome router');
assert.match(html, /<div id="app"><\/div>/, 'root keeps the 3D mount point');
const router = fs.readFileSync(new URL('src/home/home.js', root), 'utf8');
assert.match(router, /import\('\.\.\/main\.js'\)/, '3D shell is loaded lazily');
for (const file of ['src/home/home.js', 'src/home/home-data.js', 'src/home/home.css', 'src/home/home-daily.js', 'src/home/home-daily-text.js', 'src/home/home-daily-view.js', 'src/home/home-daily-sources.js', 'src/home/home-daily.css', 'scripts/make-home-thumb.cjs', 'index.html']) {
  assert.ok(!fs.readFileSync(new URL(file, root), 'utf8').includes('\u2014'), `${file} has no em dash`);
}
console.log(`PASS welcome page: ${HOME_MODULES.length} module cards with thumbnails and pages, ${DRTR_APPS.length} DRTR platform links, 3D routes kept, bilingual text`);
