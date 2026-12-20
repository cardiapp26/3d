/**
 * Makes a welcome page card thumbnail (src/home/thumbs/<name>.webp, 640x400, lossy WebP like
 * the other thumbnails) from a real screenshot of a running page.
 *
 *   APP_URL=http://127.0.0.1:5173 node scripts/make-home-thumb.cjs <name> <path> [waitSelector] [settleMs] [crop]
 *
 * Optional 5th argument: a crop "x,y,width,height" in page pixels (use it to leave the site header and
 * side menu out; keep the 16:10 ratio). Example:
 *   node scripts/make-home-thumb.cjs angio-quick '/angio/quick/?level=beginner&seed=7' '[data-qa-view]' 2500 224,100,1056,660
 * Needs the `cwebp` command (libwebp) on the PATH; nothing is downloaded or installed.
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const WIDTH = 1280;
const HEIGHT = 800; // 16:10, the card thumbnail aspect ratio
const OUT_WIDTH = 640;
const OUT_HEIGHT = 400;
const QUALITY = '80';
const APP = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');

async function main() {
  const [name, pagePath, waitSelector, settle, crop] = process.argv.slice(2);
  if (!name || !pagePath) throw new Error('usage: make-home-thumb.cjs <name> <path> [waitSelector] [settleMs] [crop]');
  const out = path.resolve(__dirname, '..', 'src', 'home', 'thumbs', `${name}.webp`);
  const png = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'home-thumb-')), `${name}.png`);
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    await page.goto(`${APP}${pagePath}`, { waitUntil: 'networkidle' });
    if (waitSelector) await page.waitForSelector(waitSelector, { timeout: 30000 });
    await page.waitForTimeout(Number(settle) || 1000);
    const clip = crop ? Object.fromEntries(crop.split(',').map(Number).map((v, i) => [['x', 'y', 'width', 'height'][i], v])) : undefined;
    await page.screenshot({ path: png, clip });
  } finally {
    await browser.close();
  }
  execFileSync('cwebp', ['-q', QUALITY, '-resize', String(OUT_WIDTH), String(OUT_HEIGHT), png, '-o', out], { stdio: 'pipe' });
  fs.rmSync(path.dirname(png), { recursive: true, force: true });
  process.stdout.write(`wrote ${path.relative(process.cwd(), out)} (${fs.statSync(out).size} bytes)\n`);
}

main().catch((e) => { process.stderr.write(`${e.stack || e}\n`); process.exit(1); });
