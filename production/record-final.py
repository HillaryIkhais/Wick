#!/usr/bin/env python3
"""
WICK Final Demo Recorder
Records the neo-brutalist motion design film at 30fps
"""

import subprocess
import os
import time

CONFIG = {
    'viewport': {'width': 1920, 'height': 1080},
    'fps': 30,
    'duration': 135,  # 2:15
    'outputDir': '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/film',
    'filmUrl': 'http://localhost:8765/film-engine.html',
}

def main():
    print('🎬 WICK Final Demo Recorder\n')
    
    os.makedirs(CONFIG['outputDir'], exist_ok=True)
    
    # Use Playwright's Python package
    from playwright.sync_api import sync_playwright
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport=CONFIG['viewport'])
        page = context.new_page()
        
        print('📡 Loading film engine...')
        page.goto(CONFIG['filmUrl'], wait_until='networkidle')
        page.wait_for_function('window.ready === true', timeout=10000)
        print('✓ Film engine ready\n')
        
        # Record frames
        total_frames = CONFIG['duration'] * CONFIG['fps']
        interval_ms = 1000 / CONFIG['fps']
        
        print(f"⏱️ Recording {CONFIG['duration']}s at {CONFIG['fps']}fps ({total_frames} frames)...")
        
        for i in range(total_frames + 1):
            t = i / CONFIG['fps']
            page.evaluate(f'window.seek({t})')
            
            if i % 30 == 0:
                print(f"\r   Frame {i}/{total_frames} (t={t:.1f}s)", end='', flush=True)
            
            time.sleep(interval_ms / 1000.0)
        
        print('\n\n✓ Recording complete')
        
        video_path = context.video().path()
        output_path = os.path.join(CONFIG['outputDir'], 'wick-film-take.webm')
        
        context.close()
        browser.close()
        
        # Copy file
        import shutil
        shutil.copy2(video_path, output_path)
        
        print(f'✓ Saved: {output_path}')
        
        # Get video info
        result = subprocess.run([
            'ffprobe', '-v', 'error', 
            '-show_entries', 'format=duration',
            '-show_entries', 'stream=codec_name,width,height',
            '-of', 'csv=p=0',
            output_path
        ], capture_output=True, text=True)
        
        print(f'\n📊 Video info: {result.stdout.strip()}')

if __name__ == '__main__':
    main()