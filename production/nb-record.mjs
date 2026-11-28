#!/usr/bin/env node
// WICK Neo-Brutalist Demo Recorder
// Records motion design scenes + app footage in one continuous session

import pw from '/Users/ikhaisoshuare/.config/opencode/skills/record-verified-demo/node_modules/playwright-core/index.js';
const { chromium } = pw;
import fs from 'node:fs';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE_URL = 'http://localhost:3000';
const MOTION_BASE = 'http://localhost:8765/nb-scene.html';
const VIEWPORT = { width: 1920, height: 1080 };
const OUT_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/nb-scenes';

fs.mkdirSync(OUT_DIR, { recursive: true });

// Scene definitions: { name, url, durationMs, type }
const SCENES = [
  { name: 'hook', url: `${MOTION_BASE}?scene=hook&dur=10`, durationMs: 10000, type: 'motion' },
  { name: 'problem', url: `${MOTION_BASE}?scene=problem&dur=12`, durationMs: 12000, type: 'motion' },
  { name: 'intro', url: `${MOTION_BASE}?scene=intro&dur=10`, durationMs: 10000, type: 'motion' },
  { name: 'app-detect', url: `${BASE_URL}`, durationMs: 20000, type: 'app' }, // UNPROTECTED → TRIGGERED_NOT_FILLED
  { name: 'app-recover', url: `${BASE_URL}`, durationMs: 23000, type: 'app' }, // CLOSE → FLAT_VERIFIED
  { name: 'close', url: `${MOTION_BASE}?scene=close&dur=25`, durationMs: 25000, type: 'motion' },
];

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  for (const scene of SCENES) {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      recordVideo: { dir: OUT_DIR, size: VIEWPORT },
    });
    const page = context.pages()[0] || await context.newPage();

    console.log(`🎬 Recording: ${scene.name} (${scene.durationMs / 1000}s)`);
    await page.goto(scene.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000); // let page settle

    // For app scenes, add state transitions
    if (scene.type === 'app' && scene.name === 'app-detect') {
      // Add a stop-loss via API to create TRIGGERED_NOT_FILLED state
      await page.evaluate(async () => {
        await fetch('/api/repair', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user: '0xdemo', coin: 'ETH', action: 'keep_limit',
            stopPx: '2800', size: '60000000000', side: 'sell',
          }),
        });
      });
      await page.waitForTimeout(2000);
    }

    if (scene.type === 'app' && scene.name === 'app-recover') {
      // Click CLOSE AT MARKET
      const closeBtn = page.locator('button:has-text("CLOSE AT MARKET")').first();
      await closeBtn.waitFor({ state: 'visible', timeout: 5000 });
      await closeBtn.click();
      await page.waitForTimeout(2000); // let state settle to FLAT_VERIFIED
    }

    // Hold for remaining duration
    await page.waitForTimeout(scene.durationMs - 3000); // already waited 3s above

    const video = page.video();
    await context.close();

    const videoPath = await video.path();
    const finalPath = `${OUT_DIR}/${scene.name}.webm`;
    fs.copyFileSync(videoPath, finalPath);
    console.log(`   ✓ Saved: ${finalPath}`);
  }

  await browser.close();
  console.log('\n✅ All scenes recorded');
}

main().catch((e) => {
  console.error('Recorder failed:', e.message);
  process.exit(1);
});
