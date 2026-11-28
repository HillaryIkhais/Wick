#!/usr/bin/env node
/**
 * Record actual WICK demo footage
 * 2 minute demo showing: problem -> WICK -> decision -> action -> verification
 */

import pkg from '/Users/ikhaisoshuare/.config/opencode/skills/record-verified-demo/node_modules/playwright-core/index.js';
const { chromium } = pkg;
import fs from 'fs';

async function main() {
  console.log('📸 Recording actual WICK app footage...\n');
  
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });

  const page = context.pages()[0] || await context.newPage();
  
  console.log('📍 Navigating to WICK app...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  
  // Wait for mock mode indicator
  try {
    await page.waitForFunction('() => document.querySelector(\'[class*="mock"]\') || document.body.textContent.includes("MOCK")', { timeout: 5000 });
    console.log('✓ App loaded in MOCK mode\n');
  } catch(e) {
    console.log('App loaded (timeout waiting for MOCK badge, continuing...)\n');
  }
  
  // Scene timing based on winning pattern:
  // 0:00-0:05: Problem state shown
  // 0:05-0:25: WICK display showing TRIGGERED_NOT_FILLED
  // 0:25-0:50: User decision (preview, click CLOSE)
  // 0:50-1:15: Market close and verification
  // 1:15-1:50: FLAT_VERIFIED state
  // 1:50-2:00: Close message
  
  const totalDuration = 120; // 2 minutes
  
  console.log(`⏱️ Recording ${totalDuration}s of actual WICK footage...`);
  
  const startTime = Date.now();
  const video = page.video();
  
  // Record the full duration
  while (Date.now() - startTime < totalDuration * 1000) {
    await new Promise(r => setTimeout(r, 100));
  }
  
  const outputPath = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/film/wick-demo.webm';
  const videoPath = await video.path();
  
  fs.copyFileSync(videoPath, outputPath);
  
  console.log(`\n✅ Saved: ${outputPath}\n`);
  
  await context.close();
  await browser.close();
  
  console.log('✅ Recording complete - ready for video compositing');
}

main().catch(e => {
  console.error('❌ Failed:', e.message);
  process.exit(1);
});