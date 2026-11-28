#!/usr/bin/env python3
"""Verify the content of the product demo video."""

import subprocess
import os

def check_video_frames(video_path, timestamps, output_dir):
    """Extract frames at specific timestamps to verify content."""
    os.makedirs(output_dir, exist_ok=True)
    
    for ts in timestamps:
        output = os.path.join(output_dir, f'frame_at_{ts}s.png')
        subprocess.run([
            'ffmpeg', '-y', '-ss', str(ts), '-i', video_path,
            '-frames:v', '1', output
        ], capture_output=True)
        print(f"   Extracted frame at {ts}s: {output}")

def analyze_video(video_path):
    """Analyze video properties."""
    result = subprocess.run([
        'ffprobe', '-v', 'error',
        '-show_entries', 'format=duration',
        '-show_entries', 'stream=codec_name,width,height,r_frame_rate',
        '-of', 'json', video_path
    ], capture_output=True, text=True)
    
    import json
    data = json.loads(result.stdout)
    return {
        'duration': float(data['format']['duration']),
        'video_codec': data['streams'][0]['codec_name'],
        'width': int(data['streams'][0]['width']),
        'height': int(data['streams'][0]['height']),
        'fps': data['streams'][0]['r_frame_rate'],
    }

if __name__ == '__main__':
    video = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/product-demo.mp4'
    
    print("📊 Video Analysis")
    print("=" * 50)
    
    info = analyze_video(video)
    for key, val in info.items():
        print(f"   {key}: {val}")
    
    print("\n📸 Sample frames at key moments:")
    # Check key moments in a 104s video
    check_video_frames(video, [0, 5, 10, 20, 30, 50, 70, 90, 100], 
                       '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/frames')