#!/usr/bin/env python3
"""Render motion-design.html frame by frame using Playwright + seek(t).
Outputs PNG frames to frames/ directory for ffmpeg encoding."""
import asyncio
import os
import subprocess
import sys
from pathlib import Path

from playwright.async_api import async_playwright

HTML_FILE = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/motion-design.html'
OUT_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes/frames'
FPS = 30
DURATION_S = 100
WIDTH = 1920
HEIGHT = 1080

async def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    
    # Serve HTML over HTTP
    proc = subprocess.Popen(
        [sys.executable, '-m', 'http.server', '8765', '--directory',
         '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production'],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )
    await asyncio.sleep(1)
    
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(
                executablePath='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
                headless=True
            )
            page = await browser.new_page(viewport={'width': WIDTH, 'height': HEIGHT})
            
            await page.goto('http://localhost:8765/motion-design.html', waitUntil='networkidle')
            await page.wait_for_function('window.ready === true')
            
            total_frames = DURATION_S * FPS
            interval_ms = 1000 / FPS
            
            print(f'Rendering {total_frames} frames at {FPS} fps for {DURATION_S}s...')
            
            for i in range(total_frames):
                t = i / FPS
                # Drive seek(t)
                await page.evaluate(f'window.seek({t})')
                await page.wait_for_timeout(2)  # let it render
                
                frame_path = os.path.join(OUT_DIR, f'frame-{i:06d}.png')
                await page.screenshot(path=frame_path, fullPage=False)
                
                if i % 30 == 0:
                    print(f'  Frame {i}/{total_frames} (t={t:.1f}s)')
            
            await browser.close()
    finally:
        proc.terminate()
        proc.wait()
    
    print(f'Done. Frames in {OUT_DIR}')

asyncio.run(main())
