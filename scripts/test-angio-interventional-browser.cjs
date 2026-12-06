// Browser E2E verification for Bifurcation PCI, Sentinel Protection, and Valves & TAVI studios.
// Pass --update-thumbs to also capture crisp 640x400 WebP thumbnails for src/home/thumbs/.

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

function saveWebpThumb(pngPath, outWebp) {
  execFileSync('cwebp', ['-q', '82', '-resize', '640', '400', pngPath, '-o', outWebp], { stdio: 'pipe' });
  const size = fs.statSync(outWebp).size;
  assert.ok(size > 1500 && size < 80_000, `${path.basename(outWebp)} size ${size} must be <80KB`);
}

async function captureCleanStage(page, selector, outPng) {
  await page.evaluate(() => {
    const hdr = document.querySelector('.site-header');
    if (hdr) hdr.style.display = 'none';
  });
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);
  await page.locator(selector).screenshot({ path: outPng });
  await page.evaluate(() => {
    const hdr = document.querySelector('.site-header');
    if (hdr) hdr.style.display = '';
  });
}

async function main() {
  const app = await startApp();
  const BASE_URL = app.url;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cardia-angio3-'));
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 850 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    // 1. Bifurcation PCI Studio
    await page.goto(`${BASE_URL}/angio/bifurcation/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-bif-3d] canvas');
    await page.waitForSelector('[data-bif-fluoro]');
    // Advance to DK Crush deployed + POT so stent & cutaway are vivid
    await page.click('[data-tech="dk-crush"]');
    await page.click('[data-jump-step="10"]');
    await page.waitForTimeout(260);
    if (UPDATE_THUMBS) {
      const png = path.join(tmpDir, 'bif.png');
      await captureCleanStage(page, '[data-bif-stage]', png);
      saveWebpThumb(png, path.resolve('src/home/thumbs/angio-bifurcation.webp'));
    }
    // Verify Inside-Stent End View & Fly-through controls
    await page.click('[data-cam="end-view"]');
    await page.waitForTimeout(160);
    await page.click('[data-cam="fly-through"]');
    await page.waitForTimeout(160);
    assert.equal(await page.locator('[data-bif-fly-bar]').isVisible(), true, 'Fly-through bar visible');
    await page.click('[data-bif-stent-boost]');
    await page.waitForTimeout(120);
    // Language toggle EN -> TR
    await page.click('[data-bif-lang="en"]');
    await page.waitForTimeout(100);
    assert.match(await page.locator('.bif-title').textContent(), /Coronary Bifurcation/);
    await page.click('[data-bif-lang="tr"]');

    // 2. Sentinel Cerebral Protection Studio
    await page.goto(`${BASE_URL}/angio/sentinel/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-sen-arch-3d] canvas');
    await page.waitForSelector('[data-sen-handle-3d] canvas');
    // Jump to TAVI & Debris step (both filters open + delivery catheter + animated debris)
    await page.click('[data-jump="8"]');
    await page.waitForTimeout(300);
    if (UPDATE_THUMBS) {
      const png = path.join(tmpDir, 'sen.png');
      await captureCleanStage(page, '[data-sen-stage]', png);
      saveWebpThumb(png, path.resolve('src/home/thumbs/angio-sentinel.webp'));
    }
    // Verify Bovine arch + Back-table step
    await page.selectOption('[data-sen-arch]', 'bovine');
    await page.click('[data-jump="14"]');
    await page.waitForTimeout(200);
    await page.click('[data-sen-lang="en"]');
    await page.waitForTimeout(100);
    assert.match(await page.locator('.sen-title').textContent(), /Sentinel Cerebral Protection/);
    await page.click('[data-sen-lang="tr"]');

    // 3. Heart Valves & TAVI Studio
    await page.goto(`${BASE_URL}/angio/tavi/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-tavi-3d] canvas');
    await page.waitForSelector('[data-tavi-fluoro]');
    // Switch to SEV deployed step so tall hourglass nitinol frame, 4 valves & Cusp-Overlap fluoro show vividly
    await page.click('[data-platform="sev"]');
    await page.click('[data-jump="5"]');
    await page.waitForTimeout(300);
    if (UPDATE_THUMBS) {
      const png = path.join(tmpDir, 'tavi.png');
      await captureCleanStage(page, '[data-tavi-stage]', png);
      saveWebpThumb(png, path.resolve('src/home/thumbs/angio-tavi.webp'));
    }
    // Verify Inside-Prosthesis & All-4-Valves cameras
    await page.click('[data-cam="inside-valve"]');
    await page.waitForTimeout(160);
    await page.click('[data-cam="all-valves"]');
    await page.waitForTimeout(160);
    assert.equal(await page.locator('.tavi-valve-card').count(), 4, '4 cardiac valve anatomy cards rendered');
    await page.click('[data-tavi-lang="en"]');
    await page.waitForTimeout(100);
    assert.match(await page.locator('.tavi-title').textContent(), /Heart Valves & TAVI/);
    await page.click('[data-tavi-lang="tr"]');

    // 4. Vascular Closure Devices Studio (fresh page so WebGL contexts stay clean)
    const cloPage = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    cloPage.on('pageerror', (err) => errors.push(`closure pageerror: ${err.message}`));
    await cloPage.goto(`${BASE_URL}/angio/closure/?lang=tr`, { waitUntil: 'networkidle' });
    await cloPage.waitForSelector('[data-clo-inside-3d] canvas');
    await cloPage.waitForSelector('[data-clo-hands-3d] canvas');
    // Jump to ProGlide step 6 (Plunger in: foot open + needles piercing anterior wall!)
    await cloPage.click('[data-jump="5"]');
    await cloPage.waitForTimeout(260);
    if (UPDATE_THUMBS) {
      const png = path.join(tmpDir, 'clo.png');
      await captureCleanStage(cloPage, '[data-clo-stage]', png);
      saveWebpThumb(png, path.resolve('src/home/thumbs/angio-closure.webp'));
    }
    // Trigger interactive Mistake simulation (30° shallow firing) -> verify diagnostic banner -> undo
    const mBtn = cloPage.locator('[data-trigger-mistake="angle30"]');
    await mBtn.waitFor({ state: 'visible' });
    await mBtn.evaluate((el) => el.click());
    await cloPage.waitForTimeout(140);
    assert.equal(await cloPage.locator('[data-clo-mistake]').isVisible(), true, 'Mistake diagnostic card appears');
    await cloPage.locator('[data-act="clear-mistake"]').evaluate((el) => el.click());
    // Test Intraluminal End View + MANTA + Figure-of-8
    await cloPage.click('[data-cam="intraluminal"]');
    await cloPage.waitForTimeout(140);
    await cloPage.click('[data-device="manta"]');
    await cloPage.click('[data-jump="3"]');
    await cloPage.waitForTimeout(160);
    await cloPage.click('[data-device="fig8"]');
    await cloPage.click('[data-jump="4"]');
    await cloPage.waitForTimeout(160);
    await cloPage.click('[data-clo-lang="en"]');
    await cloPage.waitForTimeout(100);
    assert.match(await cloPage.locator('.clo-title').textContent(), /Vascular Closure Devices/);
    await cloPage.close();

    assert.equal(errors.length, 0, `Unexpected page errors:\n${errors.join('\n')}`);
    console.log(`PASS interventional browser E2E: Bifurcation, Sentinel, Valves & TAVI, Closure verified${UPDATE_THUMBS ? ' + WebP thumbs captured' : ''}`);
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
