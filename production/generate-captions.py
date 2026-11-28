#!/usr/bin/env python3
"""Generate ffmpeg drawtext filter chain from SRT captions."""
import re

SRT_FILE = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes/captions.en.srt'
OUTPUT_FILE = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes/drawtext-filter.txt'

def parse_srt(path):
    with open(path, encoding='utf-8') as f:
        content = f.read()
    
    blocks = re.split(r'\n\s*\n', content.strip())
    captions = []
    for block in blocks:
        lines = block.strip().split('\n')
        if len(lines) < 3:
            continue
        # Line 0: index, Line 1: timestamps, Line 2+: text
        ts_line = lines[1]
        times = re.match(r'(\d+):(\d+):(\d+),(\d+)\s*-->\s*(\d+):(\d+):(\d+),(\d+)', ts_line)
        if not times:
            continue
        start = int(times.group(1)) * 3600 + int(times.group(2)) * 60 + int(times.group(3)) + int(times.group(4)) / 1000
        end = int(times.group(5)) * 3600 + int(times.group(6)) * 60 + int(times.group(7)) + int(times.group(8)) / 1000
        text = ' '.join(lines[2:])
        captions.append((start, end, text))
    return captions

def escape_drawtext_text(text):
    """Escape text for ffmpeg drawtext filter."""
    # Replace special characters
    text = text.replace('\\', '\\\\')
    text = text.replace("'", "\\'")
    text = text.replace(':', '\\:')
    text = text.replace('%', '%%')
    return text

def main():
    captions = parse_srt(SRT_FILE)
    
    filters = []
    for i, (start, end, text) in enumerate(captions):
        escaped = escape_drawtext_text(text)
        # Use drawtext with shadow for readability on dark background
        # Position at bottom center, slightly above bottom edge
        filter_str = (
            f"drawtext="
            f"text='{escaped}':"
            f"x=(w-text_w)/2:"
            f"y=h-150:"
            f"enable='between(t,{start:.3f},{end:.3f})':"
            f"fontcolor=white:"
            f"fontsize=32:"
            f"shadowcolor=black:"
            f"shadowx=2:"
            f"shadowy=2:"
            f"fontfile='/System/Library/Fonts/Supplemental/Courier New.ttf'"
        )
        filters.append(filter_str)
    
    filter_chain = ','.join(filters)
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        f.write(filter_chain)
    
    print(f"Generated {len(captions)} drawtext filters")
    print(f"Filter chain written to {OUTPUT_FILE}")
    print(f"\nChain length: {len(filter_chain)} characters")
    
    # Print the ffmpeg command
    print(f"\nffmpeg command:")
    print(f"ffmpeg -y -i assembled-with-audio.mp4 -vf \"{filter_chain}\" -c:a copy -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart final-demo.mp4")

if __name__ == '__main__':
    main()
