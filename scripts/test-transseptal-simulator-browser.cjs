const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const app = (process.env.APP_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');

const SIMULATOR = '/angio/3d/#/mode/transseptal?panel=simulator';

async function start(browser, lang, viewport, options = {}) {
  const context = await browser.newContext({ viewport, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(lang => {
    if (location.origin === 'null') return;
    if (localStorage.getItem('cardia_lang')) return;
    localStorage.setItem('cardia_lang', lang);
    localStorage.setItem('cardia_lang_explicit', '1');
  }, lang);
  const sim = page.locator('#ts-simulator');
  const ready = async () => {
    await page.waitForSelector('#ts-simulator[data-ready]');
    assert.equal(await sim.locator('canvas[data-view]').count(), 4);
    assert.equal(await sim.locator('#viewport').count(), 1, 'the live 3D heart is on the page');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  };
  const pick = {
    knob: key => sim.locator(`[data-knob="${key}"]`),
    phase: i => sim.locator(`[data-phase="${i}"]`),
    wire: id => sim.locator(`[data-wire="${id}"]`),
    view: i => sim.locator(`[data-view="${i}"]`),
    place: () => sim.getAttribute('data-wire-place'),
    alert: () => sim.getAttribute('data-wire-alert')
  };
  return { context, page, sim, errors, ready, ...pick };
}

// A page of the site: own address and menu entry, header in view, browser history and language work.
async function pageShell(browser) {
  const { context, page, sim, errors, ready } = await start(browser, 'tr', { width: 1366, height: 768 });
  const current = () => page.locator('.module-nav-link[aria-current="page"]').getAttribute('data-site-subpage');
  await page.goto(app + '/angio/3d/#/mode/transseptal');
  await page.waitForSelector('#viewport[data-model-ready=true]');
  assert.equal(await current(), 'angio-transseptal');
  const before = await page.evaluate(() => ({ opacity: heart.getOpacity(), layers: JSON.stringify(heart.getState().visibility), dark: heart.getStudioDark() }));
  await page.locator('.ts-open:visible').first().click();
  await ready();
  assert.match(page.url(), /panel=simulator/);
  assert.equal(await current(), 'angio-transseptal-simulator');
  assert.equal(await page.locator('[data-site-badge]').innerText(), 'TRANSSEPTAL SİMÜLATÖR');
  assert.ok(await page.locator('.site-modules').isVisible() && await page.locator('.side-rail').isVisible());
  assert.ok(await page.locator('.workspace').isHidden());
  assert.equal(await page.locator('dialog[open]').count(), 0);
  const top = await sim.evaluate(el => el.getBoundingClientRect().top - document.querySelector('.site-header').getBoundingClientRect().bottom);
  assert.ok(Math.abs(top) < 2, 'the page starts under the header');
  // Every view keeps a usable size on desktop, tablet and phone widths.
  for (const [width, height] of [[1920, 1080], [820, 1100], [390, 844], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    const sizes = await sim.locator('.ts-monitors figure').evaluateAll(list => list.map(el => { const r = el.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    assert.ok(sizes.length === 5 && sizes.every(size => size > 190), `views at ${width}px: ${sizes.map(Math.round)}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `no sideways scroll at ${width}px`);
  }
  // Lesson shortcuts are off, Space still stops the heart.
  await page.keyboard.press('2');
  assert.match(page.url(), /panel=simulator/);
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press(' ');
  assert.equal(await sim.getAttribute('data-beating'), 'false');
  await sim.locator('[data-phase="4"]').click();
  await page.locator('#lang-btn [data-lang-option="en"], #lang-btn').first().click();
  await page.waitForFunction(() => document.querySelector('#ts-sim-title')?.textContent === 'Transseptal simulator');
  await ready();
  assert.equal(await sim.getAttribute('data-stage'), '4', 'the state survives a language switch');
  await sim.locator('[data-close]').click();
  await sim.waitFor({ state: 'hidden' });
  assert.equal(await current(), 'angio-transseptal');
  assert.ok(await page.locator('main #viewport').isVisible(), 'the 3D view is back in the lesson');
  assert.deepEqual(await page.evaluate(() => ({ opacity: heart.getOpacity(), layers: JSON.stringify(heart.getState().visibility), dark: heart.getStudioDark() })), before);
  await page.goBack();
  await ready();
  await page.locator('[data-site-subpage="angio-3d"]').click();
  await page.waitForFunction(() => !document.querySelector('#ts-simulator') || document.querySelector('#ts-simulator').hidden);
  assert.deepEqual(errors, []);
  await context.close();
}

// The heartbeat reaches every projection, and each wire follows its own rules.
async function beatAndWires(browser) {
  const { context, page, sim, errors, ready, knob, phase, wire, view, place, alert } = await start(browser, 'tr', { width: 1440, height: 860 });
  await page.goto(app + SIMULATOR);
  await ready();
  assert.equal(await sim.getAttribute('data-beating'), 'true');
  const phaseNow = () => page.evaluate(() => heart.getCycleState().phase);
  const first = await phaseNow();
  await page.waitForFunction(p => heart.getCycleState().phase !== p, first);
  await sim.locator('[data-beat]').click();
  // Shadow plates of all phases are prepared in the background.
  await page.waitForTimeout(2500);
  const pose = async p => {
    await page.evaluate(x => heart.seekCycle(x), p);
    await page.waitForTimeout(400);
    return Promise.all([0, 1, 2, 3].map(i => view(i).screenshot()));
  };
  const full = await pose(.43), small = await pose(.86), again = await pose(.43);
  for (let i = 0; i < 4; i++) {
    assert.equal(full[i].equals(small[i]), i === 0, 'beat in view ' + i);
    assert.ok(full[i].equals(again[i]), 'same phase, same picture in view ' + i);
  }

  await wire('floppy').click();
  assert.equal(await place(), 'septum');
  assert.ok(await knob('push').isDisabled() && await knob('over').isDisabled());
  await phase(4).click();
  await wire('floppy').click();
  await knob('push').fill('100');
  assert.equal(await place(), 'lspv');
  assert.ok(await knob('advance').isDisabled(), 'the needle holds while a wire is through it');
  await wire('j032').click();
  assert.equal(await place(), 'needle');
  assert.equal(await alert(), 'true');
  assert.ok(await knob('push').isDisabled());
  await phase(5).click();
  assert.equal(await sim.getAttribute('data-stage'), '6');
  await knob('push').fill('30');
  assert.equal(await place(), 'la');
  await knob('push').fill('100');
  assert.equal(await place(), 'lspv');
  await sim.locator('[data-target="laa"]').click();
  await knob('push').fill('100');
  assert.equal(await place(), 'laa');
  assert.equal(await alert(), 'true');
  await sim.locator('[data-target="lspv"]').click();
  await wire('amplatz').click();
  await knob('over').fill('0');
  assert.equal(await knob('over').inputValue(), '100', 'the sheath stays without a wire across');
  await knob('push').fill('100');
  await knob('over').fill('0');
  assert.equal(await knob('over').inputValue(), '0');
  assert.equal(await place(), 'lspv');
  await wire('').click();
  assert.equal(await sim.getAttribute('data-wire'), 'amplatz', 'the only wire across is not removed');
  await sim.locator('[data-reset]').click();
  assert.equal(await sim.getAttribute('data-stage'), '2');
  assert.equal(await sim.getAttribute('data-wire'), '');
  await phase(0).click();
  await wire('j032').click();
  await knob('push').fill('60');
  assert.equal(await place(), 'svc');
  for (const key of ['heart', '2']) {
    await sim.locator(`[data-zoom="${key}"]`).click();
    assert.equal(await sim.locator('.ts-monitors figure:visible').count(), 1);
    assert.ok(await page.evaluate(() => document.querySelector('.ts-monitors').getBoundingClientRect().bottom <= innerHeight + 40), 'the enlarged view fits the page');
    await sim.locator(`[data-zoom="${key}"]`).click();
  }
  assert.deepEqual(errors, []);
  await context.close();
}

async function scenario(browser) {
  const { context, page, sim, errors, ready } = await start(browser, 'tr', { width: 1366, height: 768 });
  await page.goto(app + SIMULATOR);
  await ready();
  await sim.locator('[data-play]').click();
  await page.waitForSelector('#ts-simulator[data-stage="0"]');
  await page.waitForSelector('#ts-simulator[data-wire=floppy][data-wire-place=lspv][data-stage="4"]');
  await page.waitForSelector('#ts-simulator[data-wire=amplatz][data-wire-place=lspv][data-stage="6"]');
  await sim.locator('[data-septum="fibrotic"]').click();
  assert.equal(await sim.getAttribute('data-stage'), '5');
  assert.deepEqual(errors, []);
  await context.close();
}

async function phone(browser) {
  const { context, page, sim, errors, ready, knob, phase, wire, place } = await start(browser, 'en', { width: 390, height: 844 }, { reducedMotion: 'reduce' });
  await page.goto(app + SIMULATOR);
  await ready();
  assert.equal(await sim.locator('[data-motion="pull"]').innerText(), 'Pull');
  assert.ok(await sim.locator('[data-beat]').isDisabled(), 'reduced motion keeps the heart still');
  await sim.locator('[data-model="BRK-2"]').click();
  await phase(4).click();
  await wire('floppy').click();
  await knob('push').fill('100');
  assert.equal(await place(), 'lspv');
  assert.ok(await sim.locator('.ts-heart').isVisible());
  const box = await sim.locator('.ts-monitors').boundingBox();
  assert.ok(box.y >= 0 && box.y + box.height < 844, 'the views stay on screen while the controls scroll');
  await sim.locator('[data-close]').click();
  await sim.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  await context.close();
}

async function controls(browser) {
    const { context, page, sim, errors, ready } = await start(browser, 'tr', { width: 1366, height: 768 });
    await page.goto(app + SIMULATOR);
    await ready();
    await sim.locator('[data-beat]').click();
    await page.evaluate(() => heart.seekCycle(.2));
    await page.waitForTimeout(2500);
    const knob = key => sim.locator(`[data-knob="${key}"]`);
    const phase = i => sim.locator(`[data-phase="${i}"]`);
    const motion = name => sim.locator(`[data-motion="${name}"]`);
    const model = id => sim.locator(`[data-model="BRK-${id}"]`);
    const view = i => sim.locator(`[data-view="${i}"]`);
    const shots = async () => { await page.waitForTimeout(300); return Promise.all([0,1,2,3].map(i => view(i).screenshot())); };
    assert.equal(await sim.getAttribute('data-stage'), '2');
    const septum = name => sim.locator(`[data-septum="${name}"]`);
    const dye = sim.locator('[data-dye]');
    await knob('tenting').fill('85');
    const normalShape = await sim.locator('[data-membrane]').getAttribute('d');
    await septum('floppy').click();
    assert.equal(await knob('tenting').inputValue(), '85');
    assert.equal(await knob('advance').inputValue(), '0');
    assert.notEqual(await sim.locator('[data-membrane]').getAttribute('d'), normalShape);
    await dye.click();
    assert.equal(await sim.getAttribute('data-contrast'), 'septal');
    await septum('fibrotic').click();
    assert.equal(await sim.getAttribute('data-contrast'), '');
    await phase(4).click();
    assert.equal(await sim.getAttribute('data-stage'), '5');
    await dye.click();
    assert.equal(await sim.getAttribute('data-contrast'), 'stain');
    await septum('normal').click();
    assert.equal(await sim.getAttribute('data-stage'), '4');
    await dye.click();
    assert.equal(await sim.getAttribute('data-contrast'), 'la');
    await page.waitForSelector('#ts-simulator[data-contrast=""]');
    await phase(0).click();
    assert.ok(await dye.isDisabled() && await knob('tenting').isDisabled());
    await phase(2).click();
    const before = await shots();
    await sim.locator('[data-shadow]').fill('0');
    const bare = await shots();
    for (let i=0; i<4; i++) assert.equal(bare[i].equals(before[i]), i===0 || i===3, 'shadow isolation in view '+i);
    await sim.locator('[data-shadow]').fill('80');
    await model(2).click();
    const after = await shots();
    for (let i=0; i<4; i++) assert.ok(!before[i].equals(after[i]), 'profile changes view '+i);
    await knob('bend').fill('-15');
    assert.equal(await sim.locator('[data-value="bend"]').innerText(), '-15°');
    assert.equal(await sim.locator('[data-position]').innerText(), 'Üst');
    await phase(2).click();
    await motion('push').click({ delay: 350 });
    const pushed = Number(await knob('pull').inputValue());
    assert.ok(pushed < 85, 'holding push moves the shaft');
    await motion('pull').click({ delay: 150 });
    assert.ok(Number(await knob('pull').inputValue()) > pushed);
    await motion('cw').click({ delay: 180 });
    assert.ok(Number(await knob('angle').inputValue()) > 150);
    await knob('angle').fill('210');
    await page.waitForSelector('#ts-simulator[data-stage="-1"]');
    assert.ok(await phase(4).isDisabled() && await knob('advance').isDisabled());
    await view(3).evaluate(el => el.scrollIntoView({block:'center'}));
    const rect = await view(3).boundingBox();
    await page.mouse.click(rect.x + rect.width*.54, rect.y + rect.height*.53);
    const angle = await knob('angle').inputValue();
    assert.notEqual(angle, '150');
    await phase(3).click();
    assert.equal(await sim.getAttribute('data-stage'), '3');
    assert.ok(await model(1).isDisabled() && await motion('push').isDisabled());
    await phase(4).click();
    assert.equal(await knob('angle').inputValue(), angle);
    assert.equal(await sim.getAttribute('data-stage'), '4');
    for (const key of ['cs','pigtail','overlay']) {
      await sim.locator(`[data-layer-key="${key}"]`).uncheck();
      if (key !== 'overlay') assert.equal(await page.evaluate(k => window.heart.getCatheterVisibility()[k],key), false);
    }
    assert.equal(await model(2).getAttribute('aria-pressed'), 'true');
    assert.deepEqual(errors, []);
    await context.close();
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
  try {
    // ONLY=name runs a single part.
    const parts = { pageShell, beatAndWires, controls, scenario, phone };
    const chosen = Object.entries(parts).filter(([name]) => !process.env.ONLY || process.env.ONLY === name);
    await Promise.all(chosen.map(async ([name, run]) => { await run(browser); console.log('ok', name); }));
    console.log('Transseptal simulator passed on desktop and mobile, TR and EN.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
