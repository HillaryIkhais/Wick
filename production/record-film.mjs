#!/usr/bin/env node
// WICK Film Recorder — drives seek(t) frame-by-frame and records video
import pw from '/Users/ikhaisoshuare/.config/opencode/skills/record-verified-demo/node_modules/playwright-core/index.js';
const { chromium } = pw;
import fs from 'node:fs';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FILM_URL = 'http://localhost:8765/film.html';
const VIEWPORT = { width: 1920, height: 1080 };
const FPS = 30;
const DURATION_S = 102;
const OUT_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/film';

fs.mkdirSync(OUT_DIR, { recursive: true });

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: OUT_DIR, size: VIEWPORT },
  });

  const page = context.pages()[0] || await context.newPage();

  console.log('🎬 Loading film...');
  await page.goto(FILM_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction('window.ready === true', { timeout: 10000 });
  console.log('   Film ready, starting recording...');

  const startTime = Date.now();
  const totalFrames = DURATION_S * FPS;
  const intervalMs = 1000 / FPS;

  for (let i = 0; i <= totalFrames; i++) {
    const t = i / FPS;
    await page.evaluate((time) => window.seek(time), t);

    if (i % 30 === 0) {
      process.stdout.write(`\r   Frame ${i}/${totalFrames} (t=${t.toFixed(1)}s)`);
    }

    // Wait for next frame interval
    const elapsed = Date.now() - startTime;
    const expectedElapsed = (i + 1) * intervalMs;
    const waitMs = Math.max(0, expectedElapsed - elapsed);
    if (waitMs > 0) await new Promise(r => setTimeout(r, waitMs));
  }

  console.log('\n   Recording complete, closing context...');

  const video = page.video();
  await context.close();
  await browser.close();

  const videoPath = await video.path();
  const finalPath = `${OUT_DIR}/wick-film-take.webm`;
  fs.copyFileSync(videoPath, finalPath);
  console.log(`   ✓ Saved raw take: ${finalPath}`);
}

main().catch((e) => {
  console.error('Recorder failed:', e.message);
  process.exit(1);
});
