/**
 * Browser E2E of the quick angio page (/angio/quick/): loads without console errors, both panes
 * draw different non-blank images, no answer text or red marker pixel before Check, the answer
 * flow through feedback to Next, a full 10-round session reaches the end screen (accuracy by
 * territory, stored totals), a seed link reproduces the round, the daily link, TR and EN,
 * keyboard access and visible focus, drag and view buttons, 390 px layout without overflow and
 * 40 px touch targets, and frame timing with both panes animating (the thorax layer cache must
 * not rebuild every frame). QUICK_SHOT_DIR saves screenshots.
 */
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { startApp } = require('./lib/app-server.cjs');

const SHOT_DIR = process.env.QUICK_SHOT_DIR || '';
const MIN_TARGET_PX = 40;
const shot = (page, name, opts = {}) => (SHOT_DIR ? page.screenshot({ path: path.join(SHOT_DIR, name), ...opts }) : null);

const debug = page => page.evaluate(() => window.__angioQuick.debug());
const hashOf = (page, i) => page.evaluate(n => {
  const c = document.querySelector(`[data-qa-cine="${n}"]`);
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 0;
  for (let k = 0; k < d.length; k += 97) h = (h * 31 + d[k]) >>> 0;
  return h;
}, i);
const stats = (page, i) => page.evaluate(n => {
  const c = document.querySelector(`[data-qa-cine="${n}"]`);
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let red = 0, dark = 0, min = 255, max = 0;
  for (let k = 0; k < d.length; k += 4) {
    if (d[k] > 190 && d[k + 1] < 70 && d[k + 2] < 70) red++;
    const g = d[k + 1];
    if (g < 60) dark++;
    min = Math.min(min, g); max = Math.max(max, g);
  }
  return { red, dark, range: max - min };
}, i);

async function newPage(browser, url, ctxOpts, query) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // The dev server has no favicon for any page of the site; that request is not part of this page.
  page.on('console', m => { if (m.type() === 'error' && !/favicon\.ico/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${url}/angio/quick/${query}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-qa-cine="1"]');
  await page.waitForTimeout(700);
  return { ctx, page, errors };
}

/** Answers a round exactly right through the UI (clicks only). */
async function answerRight(page, round) {
  const sig = round.lesions.filter(l => l.pct >= 70);
  if (!sig.length) { await page.click('[data-qa-act="none"]'); return; }
  for (let i = 0; i < sig.length; i++) {
    if (i > 0) await page.click('[data-qa-act="add"]');
    await page.click(`[data-qa-seg="${sig[i].vesselId}"]`);
    await page.click(`[data-qa-grade="${sig[i].pct}"]`);
  }
}

async function frameTiming(page, ms = 2000) {
  const d0 = await debug(page);
  const raf = await page.evaluate(wait => new Promise(resolve => {
    const t = [];
    const step = now => { t.push(now); if (now - t[0] < wait) requestAnimationFrame(step); else resolve((t[t.length - 1] - t[0]) / (t.length - 1)); };
    requestAnimationFrame(step);
  }), ms);
  const d1 = await debug(page);
  const builds = d1.layers.builds - d0.layers.builds;
  const hits = d1.layers.hits - d0.layers.hits;
  assert.ok(builds <= 2, `two panes do not rebuild the thorax layer every frame (${builds} builds, ${hits} hits in ${ms} ms)`);
  assert.ok(hits > 20, `thorax layer served from the cache (${hits} hits)`);
  return { rafIntervalMs: Number(raf.toFixed(2)), paneRenderMs: d1.cine.map(c => Number(c.meanMs.toFixed(2))), thoraxBuilds: builds, thoraxHits: hits };
}

async function desktop(browser, url, rounds) {
  const { generateRound } = rounds;
  const lesionSeed = 7;
  const r1 = generateRound(lesionSeed, 'advanced');
  assert.ok(r1.significantCount >= 1, 'seed 7 advanced is a lesion round');
  const { ctx, page, errors } = await newPage(browser, url, { viewport: { width: 1400, height: 1100 } }, `?seed=${lesionSeed}&level=advanced&lang=en`);

  // Panes draw different non-blank images; nothing about the answer before Check.
  const [h0, h1] = [await hashOf(page, 0), await hashOf(page, 1)];
  assert.notEqual(h0, h1, 'the two panes show different images');
  for (const i of [0, 1]) {
    const s = await stats(page, i);
    assert.ok(s.range > 100 && s.dark > 2000, `pane ${i} is not blank (range ${s.range}, dark ${s.dark})`);
    assert.equal(s.red, 0, `pane ${i}: no red marker pixel before Check`);
  }
  const before = await debug(page);
  assert.equal(before.phase, 'answer');
  assert.equal(before.reveal, null, 'debug hook hides the round before Check');
  const html0 = await page.locator('[data-qa-root]').innerHTML();
  assert.ok(!/qa-verdict|qa-feedback|True finding|Not correct|Partly correct/.test(html0), 'no feedback markup before Check');
  assert.equal(await page.locator('[data-qa-seg][aria-pressed="true"], [data-qa-grade][aria-pressed="true"], [data-qa-act="none"][aria-pressed="true"]').count(), 0, 'no answer chip pre-selected');
  assert.equal(await page.locator('[data-qa-act="check"]').isDisabled(), true, 'Check is disabled until the answer is complete');
  assert.equal(await page.locator('[data-qa-system]').getAttribute('data-qa-system'), r1.system, 'LCA / RCA shown from the round');
  await shot(page, 'desktop-before-check.png', { fullPage: true });

  // Answer flow: wrong first (round 1 of a session), feedback, Next.
  await page.click('[data-qa-act="none"]');
  await page.click('[data-qa-act="check"]');
  await page.waitForSelector('[data-qa-verdict]');
  assert.equal((await page.textContent('[data-qa-verdict]')).trim(), 'Not correct', 'a missed lesion is wrong');
  const fb = await debug(page);
  assert.equal(fb.phase, 'feedback');
  assert.deepEqual(fb.reveal.lesions.map(l => [l.vesselId, l.pct]), r1.lesions.map(l => [l.vesselId, l.pct]), 'revealed lesions match the seeded round');
  await page.waitForTimeout(300);
  for (const i of [0, 1]) assert.ok((await stats(page, i)).red > 20, `pane ${i}: lesion marked after Check`);
  const notes = await page.locator('.qa-notes').innerText();
  assert.match(notes, /foreshortened \d+ %|equally/, 'which view shows it better, with the foreshortening numbers');
  await shot(page, 'desktop-after-check.png', { fullPage: true });
  assert.equal(await page.evaluate(() => document.activeElement?.dataset?.qaKey), 'next', 'focus moves to Next');
  await page.keyboard.press('Enter');
  const second = await debug(page);
  assert.equal(second.index, 1); assert.equal(second.phase, 'answer'); assert.equal(second.reveal, null);
  await page.waitForTimeout(300);
  for (const i of [0, 1]) assert.equal((await stats(page, i)).red, 0, `pane ${i}: markers hidden again in round 2`);

  // View control: view buttons, drag, arrow keys, back to the suggested view.
  const sugg = second.angles.map(a => ({ ...a }));
  await page.click('[data-qa-select="1"]');
  const viewBtn = page.locator('[data-qa-view]').first();
  await viewBtn.click();
  const afterBtn = await debug(page);
  assert.equal(afterBtn.selected, 1);
  const box = await page.locator('[data-qa-cine="1"]').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 - 40, { steps: 6 });
  await page.mouse.up();
  const dragged = await debug(page);
  assert.notDeepEqual(dragged.angles[1], afterBtn.angles[1], 'drag changes the selected pane angle');
  assert.deepEqual(dragged.angles[0], afterBtn.angles[0], 'the other pane keeps its angle');
  await page.focus('[data-qa-cine="0"]');
  const a0 = (await debug(page)).angles[0];
  await page.keyboard.press('ArrowRight');
  assert.equal((await debug(page)).angles[0].alpha, Math.min(90, a0.alpha + 5), 'arrow key turns the C-arm');
  await page.click('[data-qa-act="suggested"]');
  assert.deepEqual((await debug(page)).angles[0], sugg[0], 'back to the suggested view');
  await page.click('[data-qa-select="1"]');
  await page.click('[data-qa-act="suggested"]');
  assert.deepEqual((await debug(page)).angles[1], sugg[1]);
  await page.click('[data-qa-act="inject"]');

  assert.deepEqual(errors, []);
  const timing = await frameTiming(page);
  await ctx.close();
  return timing;
}

async function twoLesionFlow(browser, url, rounds) {
  const { generateRound } = rounds;
  let seed = 1;
  while (!(generateRound(seed, 'advanced').lesions.filter(l => l.pct >= 70).length === 2)) seed++;
  const round = generateRound(seed, 'advanced');
  const { ctx, page, errors } = await newPage(browser, url, { viewport: { width: 1400, height: 1100 } }, `?seed=${seed}&level=advanced&lang=en`);
  await answerRight(page, round);
  assert.equal(await page.locator('[data-qa-act="check"]').isEnabled(), true);
  await page.click('[data-qa-act="check"]');
  await page.waitForSelector('[data-qa-verdict]');
  assert.equal((await page.textContent('[data-qa-verdict]')).trim(), 'Correct', 'two lesions answered right');
  assert.deepEqual(errors, []);
  await ctx.close();
}

async function session(browser, url, rounds) {
  const { generateRound, roundSeed } = rounds;
  const base = 4000;
  const { ctx, page, errors } = await newPage(browser, url, { viewport: { width: 1280, height: 1000 } }, `?seed=${base}&level=intermediate&lang=en`);
  await page.evaluate(() => localStorage.removeItem('cardia.angio.quick.v1'));
  for (let i = 0; i < 10; i++) {
    const round = generateRound(roundSeed(base, i), 'intermediate');
    assert.equal((await debug(page)).index, i);
    assert.ok((await page.textContent('.qa-round')).includes(`${i + 1} / 10`), 'round counter');
    await answerRight(page, round);
    await page.click('[data-qa-act="check"]');
    await page.waitForSelector('[data-qa-verdict]');
    assert.equal((await page.textContent('[data-qa-verdict]')).trim(), 'Correct', `round ${i + 1} answered right`);
    assert.equal((await debug(page)).streak, i + 1);
    await page.click('[data-qa-act="next"]');
  }
  await page.waitForSelector('.qa-end:not([hidden])');
  const end = await debug(page);
  assert.equal(end.phase, 'end'); assert.equal(end.score, 10);
  const text = await page.innerText('.qa-end');
  assert.match(text, /10 \/ 10 points/); assert.match(text, /Accuracy 100 %/);
  assert.match(text, /LAD \(including left main\)/); assert.match(text, /Circumflex/); assert.match(text, /RCA/);
  assert.match(text, /Best streak this session: 10/);
  const stored = JSON.parse(await page.evaluate(() => localStorage.getItem('cardia.angio.quick.v1')));
  assert.equal(stored.totals.rounds, 10); assert.equal(stored.totals.correct, 10); assert.equal(stored.bestStreak, 10); assert.equal(stored.sessions, 1);
  await shot(page, 'end-screen.png', { fullPage: true });
  assert.ok(await page.locator('.qa-end:not([hidden])').isVisible());
  assert.equal(await page.locator('[data-qa-play]').isHidden(), true, 'rounds hidden on the end screen');
  // A new session starts clean; storage keeps the best streak.
  await page.click('[data-qa-act="again"]');
  const again = await debug(page);
  assert.equal(again.index, 0); assert.equal(again.score, 0); assert.equal(again.phase, 'answer');
  assert.equal(again.stats.bestStreak, 10);
  // Corrupt storage: the page still loads and starts at zero.
  await page.evaluate(() => localStorage.setItem('cardia.angio.quick.v1', '{broken'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-qa-cine="1"]');
  assert.equal((await debug(page)).stats.bestStreak, 0, 'corrupt storage reads as empty');
  assert.deepEqual(errors, []);
  await ctx.close();
}

async function links(browser, url, rounds) {
  const { generateRound } = rounds;
  const query = '?seed=2468&level=advanced&lang=en';
  const grab = async () => {
    const { ctx, page } = await newPage(browser, url, { viewport: { width: 1280, height: 1000 } }, query);
    const first = await debug(page);
    const hashes = [await hashOf(page, 0), await hashOf(page, 1)];
    await page.click('[data-qa-act="none"]');
    await page.click('[data-qa-act="check"]');
    await page.waitForSelector('[data-qa-verdict]');
    const done = await debug(page);
    const search = await page.evaluate(() => location.search);
    await ctx.close();
    return { first, hashes, done, search };
  };
  const a = await grab();
  const b = await grab();
  assert.deepEqual(a.first.angles, b.first.angles, 'seed link: same views');
  assert.deepEqual(a.done.reveal, b.done.reveal, 'seed link: same lesions');
  assert.notEqual(a.hashes[0], a.hashes[1]);
  const expected = generateRound(2468, 'advanced');
  assert.deepEqual(a.done.reveal.lesions.map(l => l.vesselId), expected.lesions.map(l => l.vesselId), 'seed link matches the pure generator');
  assert.deepEqual(a.first.angles.map(x => [x.alpha, x.beta]), expected.views.map(v => [v.alpha, v.beta]));
  assert.equal(a.search, '?level=advanced&seed=2468', 'URL mirrors the round');

  // Level link and daily link.
  const { dailySeed } = await import(path.resolve('src/angio/quick/quick-descriptor.js'));
  const lvl = await newPage(browser, url, { viewport: { width: 1280, height: 1000 } }, '?level=beginner&lang=en');
  assert.equal((await debug(lvl.page)).level, 'beginner');
  await lvl.ctx.close();
  const before = dailySeed(new Date());
  const daily = await newPage(browser, url, { viewport: { width: 1280, height: 1000 } }, '?daily=1&level=intermediate&lang=en');
  const dd = await debug(daily.page);
  const after = dailySeed(new Date());
  assert.ok(dd.daily && (dd.baseSeed === before || dd.baseSeed === after), 'daily link seeds from the local date');
  assert.ok(await daily.page.locator('.qa-tag').isVisible(), 'daily tag shown');
  assert.equal(await daily.page.evaluate(() => location.search), '?level=intermediate&daily=1', 'daily URL keeps ?daily=1');
  await daily.ctx.close();
}

async function languages(browser, url) {
  const { ctx, page, errors } = await newPage(browser, url, { viewport: { width: 1280, height: 1000 } }, '?seed=11&level=beginner&lang=tr');
  assert.equal((await page.textContent('[data-qa-heading]')).trim(), 'Hızlı anjiyo');
  assert.equal((await page.textContent('[data-qa-act="check"]')).trim(), 'Kontrol et');
  assert.equal((await page.textContent('[data-qa-act="none"]')).trim(), 'Anlamlı lezyon yok');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'tr');
  await page.click('[data-qa-lang="en"]');
  assert.equal((await page.textContent('[data-qa-heading]')).trim(), 'Quick angio');
  assert.equal((await page.textContent('[data-qa-act="check"]')).trim(), 'Check');
  assert.equal(await page.evaluate(() => document.title), 'Cardia · Quick Angio');
  await page.click('[data-qa-lang="tr"]');
  await page.click('[data-qa-act="none"]');
  await page.click('[data-qa-act="check"]');
  await page.waitForSelector('[data-qa-verdict]');
  const v = (await page.textContent('[data-qa-verdict]')).trim();
  assert.ok(['Doğru', 'Kısmen doğru', 'Yanlış'].includes(v), `Turkish verdict (${v})`);
  assert.ok(!(await page.locator('body').innerText()).includes('\u2014'), 'no em dash in the page text');
  assert.deepEqual(errors, []);
  await ctx.close();
}

async function keyboard(browser, url) {
  const { ctx, page, errors } = await newPage(browser, url, { viewport: { width: 1280, height: 1000 } }, '?seed=7&level=advanced&lang=en');
  await page.focus('[data-qa-key="none"]');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.qaKey), 'slot:0', 'Tab order follows the answer bar (disabled Check is skipped)');
  await page.focus('[data-qa-key="none"]');
  await page.keyboard.press('Space');
  assert.equal(await page.locator('[data-qa-act="none"]').getAttribute('aria-pressed'), 'true', 'Space toggles a chip');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.qaKey), 'none', 'focus survives the redraw');
  await page.keyboard.press('Space');
  const seg = page.locator('[data-qa-seg]').first();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.focus('[data-qa-seg]');
  const outline = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; });
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const focusVisible = await page.evaluate(() => document.activeElement.matches(':focus-visible'));
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; });
  assert.ok(focusVisible && ring.style !== 'none' && ring.width >= 2, `visible focus ring (${JSON.stringify(ring)}, first ${JSON.stringify(outline)})`);
  await seg.press('Enter');
  assert.equal(await seg.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(errors, []);
  await ctx.close();
}

async function phone(browser, url, rounds) {
  const { generateRound } = rounds;
  const { ctx, page, errors } = await newPage(browser, url, { ...devices['iPhone 13'] }, '?seed=7&level=advanced&lang=en');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `no horizontal overflow at 390 px (${overflow})`);
  assert.equal(await page.evaluate(() => innerWidth), 390);
  const b0 = await page.locator('[data-qa-pane="0"]').boundingBox();
  const b1 = await page.locator('[data-qa-pane="1"]').boundingBox();
  assert.ok(b1.y >= b0.y + b0.height - 2, 'panes stacked on a phone');
  const small = await page.evaluate(min => [...document.querySelectorAll('.qa-workspace button')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(b => b.w < min || b.h < min), MIN_TARGET_PX);
  assert.deepEqual(small, [], 'touch targets at least 40 px');
  await shot(page, 'phone-before-check.png', { fullPage: true });
  const round = generateRound(7, 'advanced');
  await answerRight(page, round);
  await page.click('[data-qa-act="check"]');
  await page.waitForSelector('[data-qa-verdict]');
  const overflow2 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow2 <= 0, `no horizontal overflow after Check (${overflow2})`);
  const small2 = await page.evaluate(min => [...document.querySelectorAll('.qa-workspace button')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(b => b.w < min || b.h < min), MIN_TARGET_PX);
  assert.deepEqual(small2, [], 'feedback touch targets at least 40 px');
  await shot(page, 'phone-after-check.png', { fullPage: true });
  await page.click('[data-qa-act="next"]');
  const timing = await frameTiming(page);
  assert.deepEqual(errors, []);
  await ctx.close();
  return timing;
}

(async () => {
  const rounds = { ...(await import(path.resolve('src/angio/quick/quick-round.js'))), ...(await import(path.resolve('src/angio/quick/quick-session.js'))) };
  const app = await startApp();
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const d = await desktop(browser, app.url, rounds);
    await twoLesionFlow(browser, app.url, rounds);
    await session(browser, app.url, rounds);
    await links(browser, app.url, rounds);
    await languages(browser, app.url);
    await keyboard(browser, app.url);
    const p = await phone(browser, app.url, rounds);
    console.log(`PASS angio quick browser: load without errors, two different non-blank panes, no answer before Check, answer flow, 10-round session and end screen, seed/level/daily links, TR and EN, keyboard, drag and view buttons, 390 px layout. Frame timing desktop ${JSON.stringify(d)}, phone ${JSON.stringify(p)}`);
  } finally {
    await browser.close();
    await app.close();
  }
})().catch(err => { console.error(err); process.exit(1); });
