#!/usr/bin/env python3
"""Generate caption PNGs for the neo-brutalist WICK demo."""
import os
from PIL import Image, ImageDraw, ImageFont

CAPTION_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/nb-scenes/captions'
os.makedirs(CAPTION_DIR, exist_ok=True)

# (start_time, end_time, text) in seconds, relative to final video
CAPTIONS = [
    (0.00, 4.08, "You set a stop loss. The market hit it. Your position never closed."),
    (8.24, 15.53, "Stop limit orders trigger and rest unfilled. Of 526 orders, only 13 percent filled within one second."),
    (18.76, 26.45, "Meet WICK. Exit integrity for Hyperliquid. It doesn't check if a stop exists. It proves your position is actually protected."),
    (27.44, 34.30, "Here's a live position. Zero point one ETH long. No exit orders. WICK sees it immediately unprotected."),
    (53.16, 64.56, "The stop triggered at 2999 but never filled. Zero point one ETH still exposed. WICK previews execution from the order book. Preview within slippage. You confirm."),
    (78.04, 91.56, "WICK closes at market and re fetches the exchange to verify. Never trusting an API response alone. A stop loss is not proof you exited."),
    (91.56, 102.48, "WICK proves it. Independent exit state verification. Before you think you're safe."),
]

def generate_caption(text, index, size=(1920, 1080)):
    img = Image.new('RGBA', size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    font_paths = [
        '/System/Library/Fonts/Supplemental/Courier New.ttf',
        '/System/Library/Fonts/Courier.ttc',
    ]
    font = None
    for fp in font_paths:
        if os.path.exists(fp):
            try:
                font = ImageFont.truetype(fp, 34)
                break
            except:
                continue
    if font is None:
        font = ImageFont.load_default()
    
    # Wrap text
    max_width = size[0] - 200
    words = text.split()
    lines = []
    current = []
    for word in words:
        test = ' '.join(current + [word])
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_width:
            current.append(word)
        else:
            if current:
                lines.append(' '.join(current))
            current = [word]
    if current:
        lines.append(' '.join(current))
    
    line_height = 42
    total_height = len(lines) * line_height
    start_y = size[1] - 180 - total_height
    
    for i, line in enumerate(lines):
        y = start_y + i * line_height
        bbox = draw.textbbox((0, 0), line, font=font)
        text_w = bbox[2] - bbox[0]
        x = (size[0] - text_w) // 2
        
        # Black outline
        for dx in [-3, 3]:
            for dy in [-3, 3]:
                draw.text((x + dx, y + dy), line, font=font, fill=(0, 0, 0, 255))
        # White fill
        draw.text((x, y), line, font=font, fill=(255, 255, 255, 255))
    
    path = os.path.join(CAPTION_DIR, f'caption-{index:03d}.png')
    img.save(path)
    return path

for i, (start, end, text) in enumerate(CAPTIONS):
    path = generate_caption(text, i)
    print(f'Caption {i}: {start:.2f}-{end:.2f}s -> {path}')
