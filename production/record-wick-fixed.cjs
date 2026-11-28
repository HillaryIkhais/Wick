#!/usr/bin/env node
// WICK demo recorder — single continuous take, Playwright + system Chrome
// Records the full user journey: UNPROTECTED → TRIGGERED_NOT_FILLED → FLAT_VERIFIED

const fs = require('fs');
const path = require('path');
const pw = require('/Users/ikhaisoshuare/.config/opencode/skills/record-verified-demo/node_modules/playwright-core');
const { chromium } = pw;

const BASE_URL = 'http://localhost:3000';
const VIEWPORT = { width: 1920, height: 1080 };
const OUT_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes';
const SOURCE_DIR = path.join(OUT_DIR, '.source');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(SOURCE_DIR, { recursive: true });

// Scene timings (ms) — matches voiceover script
const SCENES = [
  { name: 'hook', startMs: 0, endMs: 8000, description: 'UNPROTECTED state — hook' },
  { name: 'detection', startMs: 8000, endMs: 45000, description: 'TRIGGERED_NOT_FILLED detection' },
  { name: 'recovery', startMs: 45000, endMs: 70000, description: 'CLOSE AT MARKET → FLAT_VERIFIED' },
  { name: 'close', startMs: 70000, endMs: 100000, description: 'WICK tagline close' },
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
  console.log('   Navigating to WICK app...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // Scene 1: UNPROTECTED state (0-8s)
  console.log('   Scene 1: UNPROTECTED (0-8s)');
  await page.waitForTimeout(8000);

  // Scene 2: TRIGGERED_NOT_FILLED - wait for state
  console.log('   Scene 2: TRIGGERED_NOT_FILLED (8-45s)');
  await page.waitForTimeout(37000);

  // Scene 3: Click CLOSE AT MARKET (45-55s)
  console.log('   Scene 3: Clicking CLOSE AT MARKET...');
  const closeBtn = page.locator('button:has-text("CLOSE AT MARKET")').first();
  await closeBtn.waitFor({ state: 'visible', timeout: 10000 });
  await closeBtn.click();
  await page.waitForTimeout(2000);

  // Wait for FLAT_VERIFIED (55-70s)
  console.log('   Scene 3: FLAT_VERIFIED (55-70s)');
  await page.waitForTimeout(15000);

  // Scene 4: Hold on FLAT_VERIFIED (70-100s)
  console.log('   Scene 4: Hold FLAT_VERIFIED (70-100s)');
  await page.waitForTimeout(30000);

  console.log('   Recording complete');

  // Get video handle before closing context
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

  console.log('\n✅ Recording complete');
  console.log(`   Raw take: ${finalPath}`);
  console.log(`   Timeline: ${path.join(OUT_DIR, 'timeline.json')}`);
}

main().catch((e) => {
  console.error('Recorder failed:', e.message);
  process.exit(1);
});