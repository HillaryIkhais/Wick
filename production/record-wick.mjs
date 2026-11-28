#!/usr/bin/env node
// WICK demo recorder — single continuous take, Playwright + system Chrome
// Records the full user journey: UNPROTECTED → TRIGGERED_NOT_FILLED → FLAT_VERIFIED

import fs from 'node:fs';
import path from 'node:path';
import pw from '/Users/ikhaisoshuare/.config/opencode/skills/record-verified-demo/node_modules/playwright-core/index.js';
const { chromium } = pw;

const BASE_URL = 'http://localhost:3000';
const VIEWPORT = { width: 1920, height: 1080 };
const OUT_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes';
const SOURCE_DIR = path.join(OUT_DIR, '.source');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(SOURCE_DIR, { recursive: true });

// Scene timings (ms) — matches voiceover script
const SCENES = [
  { name: 'hook', startMs: 0, endMs: 9000, description: 'UNPROTECTED state — hook' },
  { name: 'detection', startMs: 9000, endMs: 50000, description: 'TRIGGERED_NOT_FILLED detection' },
  { name: 'recovery', startMs: 50000, endMs: 75000, description: 'CLOSE AT MARKET → FLAT_VERIFIED' },
  { name: 'close', startMs: 75000, endMs: 100000, description: 'WICK tagline close' },
];

const TOTAL_DURATION_MS = 100000;

async function main() {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: SOURCE_DIR, size: VIEWPORT },
  });

  const page = context.pages()[0] || await context.newPage();

  console.log('🎬 Starting WICK demo recording...');
  console.log(`   Total duration: ${TOTAL_DURATION_MS / 1000}s`);

  // Navigate to WICK app
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500); // let page settle

  // Scene 1: UNPROTECTED state (0-9s)
  console.log('   Scene 1: UNPROTECTED (0-9s)');
  await page.waitForTimeout(9000);

  // Transition: Add a stop-loss via repair API to create TRIGGERED_NOT_FILLED state
  console.log('   Transition: Adding stop-loss via API...');
  await page.evaluate(async () => {
    const res = await fetch('/api/repair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: '0xdemo',
        coin: 'ETH',
        action: 'keep_limit', // just adds the stop order without closing
        stopPx: '2800',
        size: '60000000000',
        side: 'sell',
      }),
    });
    return res.ok;
  });
  await page.waitForTimeout(2000); // let state settle

  // Scene 2: TRIGGERED_NOT_FILLED (9-50s)
  console.log('   Scene 2: TRIGGERED_NOT_FILLED (9-50s)');
  await page.waitForTimeout(41000); // from ~11s to ~50s

  // Scene 3: Click CLOSE AT MARKET (50-75s)
  console.log('   Scene 3: Clicking CLOSE AT MARKET...');
  const closeBtn = page.locator('button:has-text("CLOSE AT MARKET")').first();
  await closeBtn.waitFor({ state: 'visible', timeout: 5000 });
  await closeBtn.click();
  await page.waitForTimeout(2000); // let closing animation/state settle

  // Wait for FLAT_VERIFIED (from ~52s to 75s)
  console.log('   Scene 3: FLAT_VERIFIED (52-75s)');
  await page.waitForTimeout(21000);

  // Scene 4: Hold on FLAT_VERIFIED (75-100s)
  console.log('   Scene 4: Hold FLAT_VERIFIED (75-100s)');
  await page.waitForTimeout(25000);

  console.log('   Recording complete');

  // Get video handle before closing context (follows record-verified-demo pattern)
  const video = page.video();
  await context.close();
  await browser.close();

  const videoPath = await video.path();
  const finalPath = path.join(SOURCE_DIR, 'wick-demo-take.webm');
  fs.copyFileSync(videoPath, finalPath);
  console.log(`   Saved raw take: ${finalPath}`);

  // Write timeline.json for voiceover/finish pipeline
  const timeline = SCENES.map((s, i) => ({
    index: i,
    atMs: s.startMs,
    endMs: i + 1 < SCENES.length ? SCENES[i + 1].startMs : TOTAL_DURATION_MS,
    say: s.description,
  }));

  const tlData = {
    base: 'wick-demo-take',
    viewport: VIEWPORT,
    timeline,
    durationMs: TOTAL_DURATION_MS,
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'timeline.json'),
    JSON.stringify(tlData, null, 2)
  );

  const linesData = {
    tag: 'en',
    lines: timeline.map((t) => ({
      atMs: t.atMs,
      endMs: t.endMs,
      text: t.say,
    })),
  };
  fs.writeFileSync(
    path.join(OUT_DIR, 'lines.json'),
    JSON.stringify(linesData, null, 2)
  );

  console.log('\n✅ Recording complete');
  console.log(`   Raw take: ${finalPath}`);
  console.log(`   Timeline: ${path.join(OUT_DIR, 'timeline.json')}`);
  console.log(`   Lines: ${path.join(OUT_DIR, 'lines.json')}`);
}

main().catch((e) => {
  console.error('Recorder failed:', e.message);
  process.exit(1);
});
