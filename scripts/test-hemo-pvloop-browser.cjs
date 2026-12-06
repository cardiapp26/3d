// Browser E2E verification + WebP thumbnail capture for the PV Loop & MCS Hemodynamics Studio
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
);
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { startApp } = require('./lib/app-server.cjs');

const UPDATE_THUMBS = process.argv.includes('--update-thumbs');
const SHOT_DIR = process.env.PVLOOP_SHOT_DIR || '';

function saveWebpThumb(pngPath, outWebp) {
  execFileSync('cwebp', ['-q', '82', '-resize', '640', '400', pngPath, '-o', outWebp], { stdio: 'pipe' });
  const size = fs.statSync(outWebp).size;
  assert.ok(size > 1500 && size < 80_000, `${path.basename(outWebp)} size ${size} must be <80KB`);
}

async function main() {
  const app = await startApp();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cardia-pvloop-'));
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 920 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(`${app.url}/hemo/pvloop/?lang=tr`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-pvl-canvas]');
    await page.waitForSelector('[data-pvl-hud-rows] .pvl-hud-row');

    // Verify default HUD & sidebar controls
    assert.equal(await page.locator('[data-sl]').count(), 6, '6 sliders');
    assert.equal(await page.locator('[data-drug]').count(), 15, '15 drugs');
    assert.equal(await page.locator('[data-disease]').count(), 18, '18 diseases');
    assert.equal(await page.locator('[data-mcs]').count(), 5, '5 MCS devices');
    assert.equal(await page.locator('[data-pvl-badge]').isVisible(), false, 'no badge at baseline');
    assert.ok(await page.locator('[data-scenario]').count() >= 20, 'hemodynamic example cases listed');
    assert.equal(await page.locator('[data-pvl-case]').isVisible(), false, 'no case card at baseline');

    // One-click example case: severe AS -> case card with live values, ghost baseline, badge
    await page.click('[data-scenario="sc-as"]');
    await page.waitForTimeout(480);
    assert.equal(await page.locator('[data-pvl-case]').isVisible(), true, 'case card visible');
    assert.match(await page.locator('[data-pvl-case]').textContent(), /Ciddi aort darlığı/);
    assert.ok(Number(await page.locator('[data-case-metric="peakPlv"] strong').textContent()) > 200, 'AS live peak LV > 200 mmHg');
    await page.click('[data-case-nav="1"]');
    await page.waitForTimeout(480);
    assert.equal(await page.locator('[data-scenario="sc-lflg-as"]').getAttribute('aria-pressed'), 'true', 'next case selected');
    await page.click('[data-scenario="sc-mr-acute"]');
    await page.waitForTimeout(480);
    assert.match(await page.locator('[data-pvl-hud-rows]').textContent(), /RVol/, 'acute MR regurgitant volume in HUD');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'pvloop-case-acute-mr.png') });
    }
    await page.click('[data-clear="scenario"]');
    await page.waitForTimeout(460);
    assert.equal(await page.locator('[data-pvl-case]').isVisible(), false, 'case card cleared');

    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'pvloop-default-dark.png') });
    }

    // Cycle Worked Example 1/3 (Cardiogenic Shock + Impella CP + Dobutamine) -> ghost loop + badge + device row
    await page.click('[data-pvl-example]');
    await page.waitForTimeout(480);
    assert.equal(await page.locator('[data-pvl-badge]').isVisible(), true, 'scenario badge visible');
    assert.match(await page.locator('[data-pvl-hud-rows]').textContent(), /Device/, 'MCS device flow shown');

    // Capture crisp WebP thumbnail of Example 1/3 (ghost baseline + Impella triangular unloading!)
    if (UPDATE_THUMBS) {
      await page.evaluate(() => {
        const hdr = document.querySelector('.site-header');
        if (hdr) hdr.style.display = 'none';
      });
      const png = path.join(tmpDir, 'hemo-pvloop.png');
      await page.locator('[data-pvl-stage]').screenshot({ path: png });
      saveWebpThumb(png, path.resolve('src/home/thumbs/hemo-pvloop.webp'));
      await page.evaluate(() => {
        const hdr = document.querySelector('.site-header');
        if (hdr) hdr.style.display = '';
      });
    }

    // Toggle Wiggers strip + PVA shading so we verify both work & capture screenshot
    await page.locator('details:has([data-pvl-display]) summary').click();
    await page.locator('[data-tog="showPva"]').check();
    await page.locator('[data-tog="showWiggers"]').check();
    await page.waitForTimeout(200);
    assert.equal(await page.locator('[data-pvl-wiggers-wrap]').isVisible(), true, 'Wiggers strip opens');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'pvloop-impella-wiggers.png') });
    }

    // Example 2/3 (HFrEF + VA-ECMO) & Example 3/3 (ECPELLA -> AV-closed clinical warning!)
    await page.click('[data-pvl-example]');
    await page.waitForTimeout(460);
    await page.click('[data-pvl-example]');
    await page.waitForTimeout(480);
    assert.equal(await page.locator('[data-pvl-refusal]').isVisible(), true, 'AV-closed clinical warning appears on ECPELLA');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, 'pvloop-ecpella-avclosed.png') });
    }

    // Switch to Light Mode & English + answer quiz question
    await page.click('[data-pvl-theme]');
    await page.click('[data-pvl-lang="en"]');
    await page.waitForTimeout(150);
    assert.equal(await page.locator('[data-pvl-root]').getAttribute('data-theme'), 'light', 'Light mode active');
    assert.match(await page.locator('[data-pvl-title]').textContent(), /PV Loop & MCS Simulator/);
    await page.click('[data-quiz-opt="1"]');
    assert.match(await page.locator('.pvl-quiz-explain').textContent(), /Correct!/);

    assert.equal(errors.length, 0, `Unexpected page errors:\n${errors.join('\n')}`);
    console.log(`PASS hemo-pvloop browser E2E: closed-loop canvas, 18 diseases, 15 drugs, 5 MCS, Wiggers, PVA, ECPELLA warning, quiz${UPDATE_THUMBS ? ' + WebP thumb captured' : ''}`);
  } finally {
    await browser.close();
    await app.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
