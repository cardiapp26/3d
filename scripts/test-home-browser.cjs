/**
 * Welcome page in the browser: the bare root shows the module cards with thumbnails, a card
 * opens its module, the module brand returns to the welcome page, a 3D route boots the 3D
 * shell on the same page and Back returns to the welcome page; the DRTR platform section links
 * the other apps in new tabs; no overflow on a phone. The "case of the day" block: three items in
 * TR and EN, each link opens its exercise without console errors, the random button navigates to
 * each exercise type, stored results show a done mark, corrupt or blocked storage shows none.
 */
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const APP = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
const ANGIO_KEY = 'cardia.angio.cases.v1';
const FOLLOWUP_KEY = 'cardia.cied.followup.best.v1';
const ITEMS = '[data-home-daily-item]';
/** Selector that proves each exercise page is showing its exercise. */
const EXERCISE = { angio: '[data-case-count]', pacing: '[data-fu-freeze]', quick: '[data-qa-view]' };
const KIND_BY_PATH = [[/\/cied\//, 'pacing'], [/\/angio\/quick\//, 'quick'], [/\/angio\//, 'angio']];
const kindOfUrl = (url) => KIND_BY_PATH.find(([re]) => re.test(new URL(url).pathname))[1];

async function dailyItems(page) {
  await page.waitForSelector(ITEMS, { timeout: 15000 });
  return page.$$eval(ITEMS, (as) => as.map((a) => ({
    kind: a.dataset.homeDailyItem, id: a.dataset.caseId, href: a.getAttribute('href'), text: a.textContent.replace(/\s+/g, ' ').trim(),
    done: !!a.querySelector('[data-home-done]:not([hidden])'), doneText: a.querySelector('[data-home-done]:not([hidden])')?.textContent.trim() || ''
  })));
}

/** Opens each daily link in a fresh page: it must show its exercise and log no error. */
async function checkDailyLinks(browser, items) {
  for (const item of items) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(new URL(item.href, `${APP}/`).href, { waitUntil: 'networkidle' });
    assert.equal(kindOfUrl(p.url()), item.kind, `${item.kind}: link opens the right page (${p.url()})`);
    await p.waitForSelector(EXERCISE[item.kind], { timeout: 30000 });
    assert.deepEqual(errs, [], `${item.kind}: exercise page logs no errors`);
    await p.close();
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
    const cards = await page.locator('[data-home-card]').count();
    assert.ok(cards >= 14, `module cards (${cards})`);
    assert.equal(await page.locator('#viewport').count(), 0, 'the 3D shell is not loaded on the welcome page');
    // Thumbnails load once scrolled into view.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } });
    await page.waitForTimeout(400);
    const broken = await page.evaluate(() => [...document.querySelectorAll('.home-thumb img')].filter((i) => !(i.complete && i.naturalWidth > 0)).length);
    assert.equal(broken, 0, 'every thumbnail loads');

    // DRTR platform section: 14 external links in new tabs, thumbnails load, nav anchor leaves no hash.
    const apps = await page.$$eval('#home-drtr a.home-app', (as) => as.map((a) => ({
      href: a.href, target: a.target, rel: a.rel, name: a.textContent.replace(/\s+/g, ' ').trim(),
      img: (() => { const i = a.querySelector('img'); return i && i.loading === 'lazy' && i.complete && i.naturalWidth > 0; })()
    })));
    assert.equal(apps.length, 14, `DRTR links (${apps.length})`);
    for (const a of apps) {
      assert.match(a.href, /^https:\/\/([a-z0-9-]+\.)?drtr\.uk\//, `DRTR link ${a.href}`);
      assert.equal(a.target, '_blank', `${a.href}: new tab`);
      assert.match(a.rel, /\bnoopener\b/, `${a.href}: rel noopener`);
      assert.ok(a.name.length > 10, `${a.href}: accessible name`);
      assert.ok(a.img, `${a.href}: lazy thumbnail loads after scrolling`);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.click('.home-links a[href="#home-drtr"]');
    await page.waitForFunction(() => document.getElementById('home-drtr').getBoundingClientRect().top < innerHeight / 2);
    assert.equal(new URL(page.url()).hash, '', 'DRTR anchor leaves no hash');


    // Case of the day: a labelled region with three real links, a date, difficulty badges, TR and EN.
    await page.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
    const items = await dailyItems(page);
    assert.deepEqual(items.map((i) => i.kind), ['angio', 'pacing', 'quick'], 'daily items');
    assert.equal(await page.locator('#home-daily').getAttribute('aria-labelledby'), 'home-daily-title');
    assert.match(await page.locator('#home-daily-title').textContent(), /Günün vakası/);
    assert.ok(await page.locator('#home-daily').evaluate((el) => el.compareDocumentPosition(document.getElementById('home-modules')) & Node.DOCUMENT_POSITION_FOLLOWING), 'the block sits above the module grid');
    const dateAttr = await page.locator('#home-daily time').getAttribute('datetime');
    const now = new Date();
    assert.equal(dateAttr, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, 'date is the local day');
    assert.equal(await page.locator('.home-daily-level').count(), 3, 'a difficulty badge on every item');
    for (const i of items) assert.match(i.text, /Başlangıç|Orta|İleri/, `${i.kind}: difficulty text`);
    assert.equal(items.filter((i) => i.done).length, 0, 'no done mark on a clean profile');
    assert.equal(await page.locator('#home-daily').getAttribute('aria-busy'), null, 'loaded block is not busy');
    await page.focus(`${ITEMS}`);
    assert.ok(await page.$eval(ITEMS, (a) => getComputedStyle(a).outlineStyle !== 'none' || a === document.activeElement), 'daily links take keyboard focus');
    await page.click('[data-home-lang="en"]');
    assert.match(await page.locator('#home-daily-title').textContent(), /Case of the day/);
    assert.equal(await page.locator(ITEMS).count(), 3, 'EN keeps the three items after a language toggle');
    assert.match(await page.locator('[data-home-random]').textContent(), /Random case/);
    assert.match((await dailyItems(page))[0].text, /Hidden lesion|hidden lesion|Beginner|Intermediate|Advanced/);
    await page.click('[data-home-lang="tr"]');
    await checkDailyLinks(browser, items);

    // Random button: each exercise type can come up (Math.random is fixed per round).
    for (const [r, kind, re] of [[0, 'angio', /\/angio\/\?case=(random|ca-\d{3})/], [0.5, 'pacing', /\/cied\/#\/followup\?case=(random|pm-\d{3})/], [0.99, 'quick', /\/angio\/quick\/\?.*seed=\d+/]]) {
      const rp = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await rp.addInitScript((value) => { Math.random = () => value; }, r);
      await rp.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
      await rp.waitForSelector('[data-home-random]');
      await rp.click('[data-home-random]');
      await rp.waitForURL((u) => !/^\/(\?.*)?$/.test(u.pathname + u.search), { timeout: 15000 });
      assert.match(rp.url(), re, `random button (${r}) goes to ${kind}`);
      assert.equal(kindOfUrl(rp.url()), kind);
      await rp.waitForSelector(EXERCISE[kind], { timeout: 30000 });
      await rp.close();
    }

    // Stored results show a done mark; corrupt and blocked storage show none and break nothing.
    const stored = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const sp = await stored.newPage();
    const storedErrors = [];
    sp.on('pageerror', (e) => storedErrors.push(e.message));
    await sp.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
    const [angioItem, pacingItem] = await dailyItems(sp);
    await sp.evaluate(([ak, fk, aid, pid]) => {
      localStorage.setItem(ak, JSON.stringify({ version: 1, cases: { [aid]: { best: 80, completed: true, attempts: 1 } } }));
      localStorage.setItem(fk, JSON.stringify({ [pid]: 65 }));
    }, [ANGIO_KEY, FOLLOWUP_KEY, angioItem.id, pacingItem.id]);
    await sp.reload({ waitUntil: 'networkidle' });
    const marked = await dailyItems(sp);
    assert.match(marked[0].doneText, /Tamamlandı · en iyi %80/, 'angio done mark');
    assert.match(marked[1].doneText, /Tamamlandı · en iyi %65/, 'pacing done mark');
    assert.equal(marked[2].done, false, 'quick session has no per-day record, so no mark');
    await sp.click('[data-home-lang="en"]');
    assert.match((await dailyItems(sp))[0].doneText, /Done · best 80%/, 'done mark in EN');
    await sp.evaluate(([ak, fk]) => { localStorage.setItem(ak, '{not json'); localStorage.setItem(fk, '[[['); }, [ANGIO_KEY, FOLLOWUP_KEY]);
    await sp.reload({ waitUntil: 'networkidle' });
    assert.equal((await dailyItems(sp)).filter((i) => i.done).length, 0, 'corrupt storage shows no mark');
    assert.equal(await sp.locator('[data-home-card]').count() >= 14, true, 'corrupt storage leaves the page intact');
    assert.deepEqual(storedErrors, []);
    await stored.close();
    const blocked = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await blocked.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
    const bp = await blocked.newPage();
    const blockedErrors = [];
    bp.on('pageerror', (e) => blockedErrors.push(e.message));
    await bp.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
    assert.equal((await dailyItems(bp)).length, 3, 'blocked storage still shows the block');
    assert.deepEqual(blockedErrors, [], 'blocked storage raises no page error');
    await blocked.close();

    // Card -> module -> brand -> welcome page.
    await page.click('[data-home-card="angio-ivus"]');
    await page.waitForURL(/\/angio\/ivus\/$/);
    await page.click('.site-brand');
    await page.waitForSelector('[data-home-card]');
    assert.equal(new URL(page.url()).pathname, '/', 'module brand returns to the welcome page');

    // 3D route on the same page, then Back.
    await page.click('.home-hero .home-cta');
    await page.waitForSelector('#viewport', { timeout: 60000 });
    assert.match(page.url(), /#\/mode\/anatomy$/);
    assert.equal(await page.locator('#home').count(), 0, 'welcome page removed when the 3D shell boots');
    assert.match(await page.getAttribute('.site-modules [data-simulator-link]', 'href'), /#\/mode\/anatomy$/, '3D Anatomy menu link keeps a route');
    await page.goBack();
    await page.waitForSelector('[data-home-card]', { timeout: 20000 });

    // A 3D deep link boots the shell directly.
    await page.goto(`${APP}/#/mode/atria?structure=laa`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#viewport', { timeout: 60000 });
    assert.equal(await page.locator('#home').count(), 0);

    // Language toggle and header About & Disclaimer dialog (TR and EN).
    await page.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
    await page.click('[data-home-about]');
    await page.waitForSelector('[data-home-about-dialog][open]');
    assert.match(await page.locator('[data-home-about-dialog]').textContent(), /Sorumluluk reddi/);
    assert.match(await page.locator('[data-home-about-dialog]').textContent(), /Dr\. Yusuf Hoşoğlu/);
    await page.click('[data-home-about-close]');
    assert.equal(await page.locator('[data-home-about-dialog][open]').count(), 0, 'about dialog closes');

    await page.click('[data-home-lang="en"]');
    assert.match(await page.title(), /Interactive cardiology studio/);
    await page.click('[data-home-about]');
    await page.waitForSelector('[data-home-about-dialog][open]');
    assert.match(await page.locator('[data-home-about-dialog]').textContent(), /About and disclaimer/);
    await page.click('[data-home-about-close]');
    await page.click('[data-home-lang="tr"]');

    // From a depth-2 module the brand still reaches the welcome page.
    await page.goto(`${APP}/angio/carotid/`, { waitUntil: 'networkidle' });
    await page.click('.site-brand');
    await page.waitForSelector('[data-home-card]');

    const phone = await browser.newPage({ ...devices['iPhone 13'] });
    await phone.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal overflow on a phone');
    // Daily block on a phone, TR and EN: stacked cards inside the screen, no horizontal overflow.
    for (const lng of ['tr', 'en']) {
      await phone.goto(`${APP}/?lang=${lng}`, { waitUntil: 'networkidle' });
      await phone.waitForSelector(ITEMS);
      const box = await phone.evaluate(() => {
        const grid = document.querySelector('.home-daily-grid');
        const g = grid.getBoundingClientRect();
        const inside = [...grid.querySelectorAll('.home-daily-card, .home-daily-random')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; });
        const btn = document.querySelector('[data-home-random]').getBoundingClientRect();
        return { cols: getComputedStyle(grid).gridTemplateColumns.split(' ').length, inside, scroll: document.documentElement.scrollWidth, width: innerWidth, btnInside: btn.left >= 0 && btn.right <= innerWidth, gridRight: g.right };
      });
      assert.equal(box.cols, 1, `${lng}: one column on a phone`);
      assert.ok(box.inside && box.btnInside && box.scroll <= box.width + 1, `${lng}: daily block fits a phone (${JSON.stringify(box)})`);
    }
    await phone.goto(`${APP}/?lang=tr`, { waitUntil: 'networkidle' });
    await phone.click('[data-home-about]');
    await phone.waitForSelector('[data-home-about-dialog][open]');
    await phone.click('[data-home-about-close]');
    const phoneApps = await phone.evaluate(() => {
      const grid = document.querySelector('#home-drtr .home-apps');
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const box = grid.getBoundingClientRect();
      const inside = [...grid.querySelectorAll('.home-app')].every((a) => { const r = a.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1; });
      return { cols, inside, right: box.right, width: innerWidth };
    });
    assert.equal(phoneApps.cols, 2, 'DRTR cards in two columns on a phone');
    assert.ok(phoneApps.inside && phoneApps.right <= phoneApps.width, 'DRTR cards stay inside the phone width');
    assert.deepEqual(errors, []);
    console.log(`PASS welcome page browser: ${cards} cards with thumbnails, ${apps.length} DRTR links in new tabs, daily block (links, random, done marks, bad storage), card -> module -> brand -> home, 3D route and Back, deep link, TR/EN, phone`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
