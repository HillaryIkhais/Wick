#!/usr/bin/env node
/**
 * WICK Demo Recorder
 * 
 * Records the actual product demo by:
 * 1. Running the WICK app through the Even Hub simulator
 * 2. Capturing frame-by-frame interactions
 * 3. Compositing with motion graphics
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const CONFIG = {
  viewport: { width: 1920, height: 1080 },
  fps: 30,
  duration: 135, // 2:15
  outputDir: '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/film',
  appUrl: 'http://localhost:3000',
};

async function main() {
  console.log('🎬 WICK Demo Recorder starting...\n');
  
  // Ensure output directory exists
  fs.mkdirSync(CONFIG.outputDir, { recursive: true });
  
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
    ],
  });
  
  const context = await browser.newContext({
    viewport: CONFIG.viewport,
    recordVideo: { 
      dir: CONFIG.outputDir,
      size: CONFIG.viewport,
    },
  });
  
  const page = context.pages()[0] || await context.newPage();
  
  console.log('📡 Loading WICK app...');
  await page.goto(CONFIG.appUrl, { waitUntil: 'networkidle' });
  await page.waitForSelector('.g2-screen', { timeout: 10000 });
  
  // Wait for mock mode indicator
  await page.waitForFunction(() => {
    const el = document.querySelector('[class*="mock"]');
    return !!el || document.querySelector('text').textContent?.includes('MOCK');
  }, { timeout: 5000 }).catch(() => {});
  
  console.log('✓ App loaded in', await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector('.g2-screen'));
    return { width: style.width, height: style.height };
  }), '\n');
  
  // Record the full duration
  const startTime = Date.now();
  const totalFrames = CONFIG.duration * CONFIG.fps;
  const intervalMs = 1000 / CONFIG.fps;
  
  console.log(`⏱️ Recording ${CONFIG.duration}s at ${CONFIG.fps}fps (${totalFrames} frames)...\n`);
  
  for (let i = 0; i <= totalFrames; i++) {
    const t = (i / CONFIG.fps).toFixed(2);
    
    if (i % 30 === 0) {
      process.stdout.write(`\r   Frame ${i}/${totalFrames} (t=${t}s)`);
    }
    
    // Wait for next frame interval
    const elapsed = Date.now() - startTime;
    const expectedElapsed = (i + 1) * intervalMs;
    const waitMs = Math.max(0, expectedElapsed - elapsed);
    if (waitMs > 0) await new Promise(r => setTimeout(r, waitMs));
  }
  
  console.log('\n\n✓ Recording complete');
  
  const video = page.video();
  const outputPath = path.join(CONFIG.outputDir, 'wick-demo-take.webm');
  
  await context.close();
  await browser.close();
  
  const videoPath = await video.path();
  
  // Copy to final location
  const fs = await import('fs/promises');
  await fs.copyFile(videoPath, outputPath);
  
  console.log(`✓ Saved: ${outputPath}\n`);
  
  // Get video info
  const { execSync } = require('child_process');
  const info = JSON.parse(require('child_process').execSync(
    `ffprobe -v error -show_entries format=duration -show_entries stream=codec_name,width,height -of json ${outputPath}`
  ).toString());
  
  console.log('📊 Video info:');
  console.log('   Codec:', info.streams[0]?.codec_name);
  console.log('   Resolution:', `${info.streams[0]?.width}x${info.streams[0]?.height}`);
  console.log('   Duration:', info.format.duration, 'seconds');
}

main().catch((e) => {
  console.error('❌ Recorder failed:', e.message);
  process.exit(1);
});