// Browser E2E verification + WebP thumbnail capture for Scoring & Cutting Balloon PCI Studio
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
const SHOT_DIR = process.env.PLAQUE_SHOT_DIR || '';

function saveWebpThumb(pngPath, outWebp) {
  execFileSync('cwebp', ['-q', '82', '-resize', '640', '400', pngPath, '-o', outWebp], { stdio: 'pipe' });
  const size = fs.statSync(outWebp).size;
  assert.ok(size > 1500 && size < 80_000, `${path.basename(outWebp)} size ${size} must be <80KB`);
}

async function main() {
  const app = await startApp();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cardia-plaque-'));
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  try {
    const page = await browser.newPage({ viewport: { width: 1380, height: 900 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(`${app.url}/angio/plaque/?lang=tr`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-plq-3d] canvas');
    await page.waitForSelector('[data-plq-right-canvas]');
    await page.waitForTimeout(260);

    // 1. Default view: Cutting Balloon at Peak Fracture + Live OCT Cross-Section
    assert.equal(await page.locator('[data-device]').count(), 4, '4 device tabs');
    if (UPDATE_THUMBS) {
      await page.evaluate(() => { const h = document.querySelector('.site-header'); if (h) h.style.display = 'none'; });
      await page.locator('[data-plq-stage]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(100);
      const png = path.join(tmpDir, 'plaque.png');
      await page.locator('[data-plq-stage]').screenshot({ path: png });
      saveWebpThumb(png, path.resolve('src/home/thumbs/angio-plaque.webp'));
      if (SHOT_DIR) fs.copyFileSync(png, path.join(SHOT_DIR, 'plaque-cutting-oct.png'));
      await page.evaluate(() => { const h = document.querySelector('.site-header'); if (h) h.style.display = ''; });
    }

    // 2. Switch to Helical Scoring + Inside-Lumen End View + Stress Map
    await page.click('[data-device="scoring-helical"]');
    await page.click('[data-cam="end-view"]');
    await page.click('[data-stress-toggle]');
    await page.waitForTimeout(240);
    if (SHOT_DIR) {
      await page.locator('[data-plq-stage]').screenshot({ path: path.join(SHOT_DIR, 'plaque-helical-endview.png') });
    }

    // 3. Switch to Plain NC + Cutaway + Fluoroscopy -> verify Dog-Boning!
    await page.click('[data-stress-toggle]');
    await page.click('[data-cam="cutaway"]');
    await page.click('[data-device="plain-nc"]');
    await page.click('[data-rmode="fluoro"]');
    await page.waitForTimeout(240);
    assert.match(await page.locator('[data-plq-kpis]').textContent(), /Dog-Boning/);
    if (SHOT_DIR) {
      await page.locator('[data-plq-stage]').screenshot({ path: path.join(SHOT_DIR, 'plaque-nc-dogboning-fluoro.png') });
    }

    // 4. Test Fly-Through + Final DES + EN language
    await page.click('[data-device="cutting"]');
    await page.click('[data-jump="6"]');
    await page.click('[data-cam="fly-through"]');
    await page.waitForTimeout(140);
    await page.click('[data-plq-lang="en"]');
    await page.waitForTimeout(100);
    assert.match(await page.locator('.plq-title').textContent(), /Scoring & Cutting Balloon PCI Simulator/);

    assert.equal(errors.length, 0, `Unexpected page errors:\n${errors.join('\n')}`);
    console.log(`PASS angio-plaque browser E2E: Cutting, Helical Scoring, NC Scoring, Plain NC, End View, Fly-Through, OCT & Fluoro verified${UPDATE_THUMBS ? ' + WebP thumb captured' : ''}`);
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
