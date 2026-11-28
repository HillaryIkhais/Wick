#!/usr/bin/env python3
"""Generate caption PNG images and ffmpeg overlay filter chain."""
import re
import os
from PIL import Image, ImageDraw, ImageFont

SRT_FILE = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes/captions.en.srt'
CAPTION_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes/captions'
OUTPUT_FILE = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/scenes/overlay-filter.txt'

os.makedirs(CAPTION_DIR, exist_ok=True)

def parse_srt(path):
    with open(path, encoding='utf-8') as f:
        content = f.read()
    blocks = re.split(r'\n\s*\n', content.strip())
    captions = []
    for block in blocks:
        lines = block.strip().split('\n')
        if len(lines) < 3:
            continue
        ts_line = lines[1]
        times = re.match(r'(\d+):(\d+):(\d+),(\d+)\s*-->\s*(\d+):(\d+):(\d+),(\d+)', ts_line)
        if not times:
            continue
        start = int(times.group(1)) * 3600 + int(times.group(2)) * 60 + int(times.group(3)) + int(times.group(4)) / 1000
        end = int(times.group(5)) * 3600 + int(times.group(6)) * 60 + int(times.group(7)) + int(times.group(8)) / 1000
        text = ' '.join(lines[2:])
        captions.append((start, end, text))
    return captions

def generate_caption_image(text, index, size=(1920, 1080)):
    """Generate a PNG image with white text and black outline on transparent background."""
    img = Image.new('RGBA', size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Try to load a monospace font
    font_paths = [
        '/System/Library/Fonts/Supplemental/Courier New.ttf',
        '/System/Library/Fonts/Courier.ttc',
        '/Library/Fonts/Arial.ttf',
    ]
    font = None
    for fp in font_paths:
        if os.path.exists(fp):
            try:
                font = ImageFont.truetype(fp, 36)
                break
            except:
                continue
    if font is None:
        font = ImageFont.load_default()
    
    # Wrap text to fit width
    max_width = size[0] - 200  # 100px margin each side
    words = text.split()
    lines = []
    current_line = []
    for word in words:
        test_line = ' '.join(current_line + [word])
        bbox = draw.textbbox((0, 0), test_line, font=font)
        if bbox[2] - bbox[0] <= max_width:
            current_line.append(word)
        else:
            if current_line:
                lines.append(' '.join(current_line))
            current_line = [word]
    if current_line:
        lines.append(' '.join(current_line))
    
    # Calculate total text height
    line_height = 44
    total_height = len(lines) * line_height
    # Position text near bottom of image (so overlay at y=0 places it correctly)
    start_y = size[1] - 200 - total_height
    
    # Draw each line with black outline and white fill
    for i, line in enumerate(lines):
        y = start_y + i * line_height
        bbox = draw.textbbox((0, 0), line, font=font)
        text_width = bbox[2] - bbox[0]
        x = (size[0] - text_width) // 2
        
        # Draw black outline (offset in 4 directions)
        for dx in [-2, 2]:
            for dy in [-2, 2]:
                draw.text((x + dx, y + dy), line, font=font, fill=(0, 0, 0, 255))
        # Draw white fill
        draw.text((x, y), line, font=font, fill=(255, 255, 255, 255))
    
    output_path = os.path.join(CAPTION_DIR, f'caption-{index:03d}.png')
    img.save(output_path)
    return output_path

def main():
    captions = parse_srt(SRT_FILE)
    
    filters = []
    for i, (start, end, text) in enumerate(captions):
        img_path = generate_caption_image(text, i)
        # Use overlay filter with enable expression
        # The caption image has transparency, so overlay will composite it
        filter_str = (
            f"[0:v][{i+1}:v]overlay="
            f"x=(main_w-overlay_w)/2:"
            f"y=main_h-250:"
            f"enable='between(t,{start:.3f},{end:.3f})'"
        )
        filters.append(filter_str)
        print(f"Caption {i}: '{text[:50]}...' at {start:.1f}s-{end:.1f}s -> {img_path}")
    
    # Build the full ffmpeg filter chain
    # Input 0: video, Inputs 1-N: caption images
    filter_chain = filters[0]
    for i in range(1, len(filters)):
        # Each subsequent overlay needs to reference the output of the previous one
        # We need to use labels: [0:v][1:v]overlay[out1];[out1][2:v]overlay[out2];...
        pass
    
    # Rebuild with proper labels
    labeled_filters = []
    prev_label = '[0:v]'
    for i, (start, end, text) in enumerate(captions):
        img_input = f'[{i+1}:v]'
        out_label = f'[out{i}]' if i < len(captions) - 1 else '[v]'
        filter_str = (
            f"{prev_label}{img_input}overlay="
            f"x=(main_w-overlay_w)/2:"
            f"y=0:"
            f"enable='between(t,{start:.3f},{end:.3f})':{out_label}"
        )
        labeled_filters.append(filter_str)
        prev_label = out_label
    
    filter_chain = ';'.join(labeled_filters)
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        f.write(filter_chain)
    
    print(f"\nGenerated {len(captions)} caption images and overlay filter chain")
    print(f"Filter chain written to {OUTPUT_FILE}")
    
    # Generate the ffmpeg command
    input_args = '-i assembled-with-audio.mp4'
    for i in range(len(captions)):
        input_args += f' -i {CAPTION_DIR}/caption-{i:03d}.png'
    
    print(f"\nffmpeg command:")
    print(f"ffmpeg -y {input_args} -filter_complex \"{filter_chain}\" -map \"[v]\" -map 0:a -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart -c:a copy final-demo.mp4")

if __name__ == '__main__':
    main()
