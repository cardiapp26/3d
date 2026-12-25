/**
 * Physical examination panel in the browser, on a phone (375 x 812) and on a
 * desktop: no horizontal overflow on any tab, touch targets of 44 px on the
 * phone, the text equivalent of the strip, keyboard use of the body map and of
 * the study modes, reduced motion, the guided tour and the test yourself mode
 * (nothing on screen names the hidden lesion).
 * Usage: APP_URL=... node scripts/test-exam-browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');

const APP = process.env.APP_URL || 'http://127.0.0.1:5173';
const TOUCH = 44;
const TABS = ['auscultation', 'maneuvers', 'jvp', 'bedside'];
const TARGETS = '.exam-subtabs button, .exam-area, .exam-choice, .exam-maneuver, .exam-select, .body-station, .body-map-list button, .body-map-select, .body-map-chest, .exam-guide-hint summary, .exam-audio, .exam-neck-open';

async function open(browser, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('cardia_lang', 'tr'); localStorage.setItem('cardia_lang_explicit', '1'); });
  await page.goto(`${APP}/#/mode/exam`);
  await page.waitForSelector('#viewport[data-model-ready=true]');
  // On a phone the lesson panel is a bottom sheet that the tab bar opens.
  if (options.isMobile) await page.locator('.mobile-tab[data-sheet=learn]').dispatchEvent('click');
  await page.waitForSelector('.exam-guide');
  return { page, errors };
}
const tab = (page, id) => page.locator(`[data-exam-view=${id}]`).dispatchEvent('click');
const fits = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

/** Visible targets smaller than the touch size, as "selector text WxH". */
const smallTargets = (page, min) => page.evaluate(([selector, size]) => [...document.querySelectorAll(selector)]
  .filter(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden')
  .map(node => ({ node, box: node.getBoundingClientRect() }))
  .filter(({ box }) => box.width < size - 0.5 || box.height < size - 0.5)
  .map(({ node, box }) => `${node.className} "${node.textContent.trim().slice(0, 18)}" ${Math.round(box.width)}x${Math.round(box.height)}`), [TARGETS, min]);

async function layout(browser, name, viewport, touch) {
  const { page, errors } = await open(browser, { viewport, hasTouch: touch, isMobile: touch });
  for (const id of TABS) {
    await tab(page, id);
    assert.equal(await fits(page), true, `${name}, ${id}: no horizontal overflow`);
    if (touch) assert.deepEqual(await smallTargets(page, TOUCH), [], `${name}, ${id}: touch targets of ${TOUCH} px`);
  }
  await tab(page, 'auscultation');
  await page.locator('[data-guide-mode=guide]').dispatchEvent('click');
  assert.equal(await fits(page), true, `${name}: no overflow with the tour card`);
  if (touch) assert.deepEqual(await smallTargets(page, TOUCH), [], `${name}: tour card touch targets`);
  await page.locator('[data-guide-mode=quiz]').dispatchEvent('click');
  assert.equal(await fits(page), true, `${name}: no overflow with the quiz card`);
  if (touch) assert.deepEqual(await smallTargets(page, TOUCH), [], `${name}: quiz card touch targets`);
  assert.deepEqual(errors, [], `${name}: no page errors`);
  await page.close();
}

async function behaviour(browser) {
  const { page, errors } = await open(browser, { viewport: { width: 1300, height: 900 } });
  const label = () => page.locator('.exam-canvas').getAttribute('aria-label');
  const setLesion = id => page.locator('.exam-panel:not(.exam-guide) .exam-select').selectOption(id);

  // The strip has a text equivalent that follows the state
  await page.waitForFunction(() => /Sesler sırayla/.test(document.querySelector('.exam-canvas')?.getAttribute('aria-label') || ''));
  await setLesion('normal');
  await page.waitForFunction(() => /üfürüm yok/.test(document.querySelector('.exam-canvas').getAttribute('aria-label')));
  await setLesion('aortic_stenosis');
  await page.waitForFunction(() => /sistolik üfürüm/.test(document.querySelector('.exam-canvas').getAttribute('aria-label')));
  assert.equal(await page.locator('.exam-canvas').getAttribute('role'), 'img');

  // Keyboard: the study modes and the body map stations are buttons in the tab order
  await page.locator('[data-guide-mode=guide]').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => window.cardiaExam.getGuide().getMode()), 'guide', 'Enter starts the tour');
  assert.equal(await page.locator('.exam-guide-card .exam-guide-count').textContent(), 'Adım 1 / 7');
  await page.locator('[data-guide-action=next]').focus();
  // Enter, not Space: the app keeps Space as the global heartbeat shortcut (src/main.js), also on a focused button.
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => window.cardiaExam.getGuide().getStep().kind), 'radiation', 'Enter goes to the next step');
  assert.equal(await page.locator('.exam-area.is-active').getAttribute('title').then(t => /Karotis/.test(t)), true, 'the step moves the stethoscope to the carotids');
  const hint = page.locator('.exam-guide-hint summary').first();
  await hint.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.exam-guide-hint').first().evaluate(node => node.open), true, 'a hint opens from the keyboard');
  await page.locator('[data-guide-mode=free]').dispatchEvent('click');
  await tab(page, 'bedside');
  const station = page.locator('.body-station').nth(2);
  await station.focus();
  await page.keyboard.press('Enter');
  assert.equal(await station.getAttribute('aria-pressed'), 'true', 'a station is chosen from the keyboard');
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'), true, 'the focused station shows an outline');

  // Test yourself: nothing on screen names the hidden lesion; the answer opens it and the score is announced
  await tab(page, 'auscultation');
  await page.locator('[data-guide-mode=quiz]').dispatchEvent('click');
  const shown = () => page.evaluate(async () => {
    const { FINDINGS } = await import('/src/exam-findings.js');
    const root = document.querySelector('.exam-guide-mount').parentElement.cloneNode(true);
    root.querySelectorAll('.exam-quiz-select, [hidden]').forEach(node => node.remove());
    const text = root.textContent + [...root.querySelectorAll('[aria-label],[title]')].map(node => `${node.getAttribute('aria-label')} ${node.title}`).join(' ');
    return Object.keys(FINDINGS).filter(id => ['tr', 'en'].some(lang => text.includes(FINDINGS[id].label[lang])));
  });
  for (const id of ['auscultation', 'maneuvers', 'bedside']) {
    await tab(page, id);
    assert.deepEqual(await shown(), [], `quiz, ${id}: no lesion name on screen`);
  }
  // On a wide desktop the menu rail replaces the sub-tab bar (body.modes-in-rail): read the hidden state, not the visibility.
  const jvpTabHidden = () => page.locator('[data-exam-view=jvp]').evaluate(node => node.hidden);
  assert.equal(await jvpTabHidden(), true, 'quiz: the JVP tab would show the pattern list');
  await tab(page, 'maneuvers');
  assert.equal(await page.locator('.exam-maneuvers').isVisible(), true, 'quiz: the maneuvers stay');
  assert.equal(await page.locator('.exam-table').isVisible(), false, 'quiz: no response table');
  assert.equal(await page.locator('.exam-table tr').count(), 0, 'quiz: the response table is empty in the document');
  assert.equal(await page.locator('.exam-quiz-score').getAttribute('aria-live'), 'polite');
  assert.equal(await page.locator('[data-quiz-action=submit]').isDisabled(), true, 'no answer without a choice');
  await page.locator('.exam-quiz-select').selectOption('normal');
  await page.locator('[data-quiz-action=submit]').dispatchEvent('click');
  const quiz = await page.evaluate(() => window.cardiaExam.getGuide().getQuiz());
  assert.equal(quiz.answered, true);
  assert.match(await page.locator('.exam-quiz-score').textContent(), /^Skor: [01] \/ 1 doğru$/);
  assert.equal(await page.locator('.exam-panel:not(.exam-guide) .exam-select').inputValue(), quiz.result.lesionId, 'the lesion opens after the answer');
  await page.locator('[data-guide-mode=free]').dispatchEvent('click');
  assert.equal(await jvpTabHidden(), false, 'free mode brings the JVP tab back');
  assert.deepEqual(errors, [], 'no page errors');
  await page.close();
}

async function reducedMotion(browser) {
  const { page, errors } = await open(browser, { viewport: { width: 1300, height: 900 }, reducedMotion: 'reduce' });
  const moving = await page.evaluate(() => [...document.querySelectorAll('.exam-panel *, .body-map *, .exam-subtabs *')]
    .filter(node => { const cs = getComputedStyle(node); return parseFloat(cs.transitionDuration) > 0.01 || (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0.01); })
    .map(node => node.className).slice(0, 5));
  assert.deepEqual(moving, [], 'reduced motion: no transitions or animations in the panel');
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    await layout(browser, 'phone', { width: 375, height: 812 }, true);
    await layout(browser, 'desktop', { width: 1300, height: 900 }, false);
    await behaviour(browser);
    await reducedMotion(browser);
    console.log('PASS exam-browser: phone and desktop layout, 44 px touch targets, strip text equivalent, keyboard, tour, test yourself, reduced motion');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
