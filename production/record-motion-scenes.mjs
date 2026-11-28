#!/usr/bin/env node
// Record each motion design scene separately
import pw from '/Users/ikhaisoshuare/.config/opencode/skills/record-verified-demo/node_modules/playwright-core/index.js';
const { chromium } = pw;

const BASE_URL = 'http://localhost:8765/motion-scene.html';
const VIEWPORT = { width: 1920, height: 1080 };
const OUT_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes';

const scenes = [
  { name: 'hook', durationMs: 9000 },
  { name: 'problem', durationMs: 11000 },
  { name: 'intro', durationMs: 10000 },
  { name: 'close', durationMs: 25000 },
];

async function main() {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });

  for (const scene of scenes) {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      recordVideo: { dir: OUT_DIR, size: VIEWPORT },
    });
    const page = context.pages()[0] || await context.newPage();
    
    console.log(`🎬 Recording scene: ${scene.name} (${scene.durationMs / 1000}s)`);
    await page.goto(`${BASE_URL}?scene=${scene.name}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(scene.durationMs);
    
    const video = page.video();
    await context.close();
    
    const videoPath = await video.path();
    const finalPath = `${OUT_DIR}/motion-${scene.name}.webm`;
    
    const fs = await import('node:fs');
    fs.copyFileSync(videoPath, finalPath);
    console.log(`   Saved: ${finalPath}`);
  }

  await browser.close();
  console.log('\n✅ All motion scenes recorded');
}

main().catch((e) => {
  console.error('Recorder failed:', e.message);
  process.exit(1);
});
