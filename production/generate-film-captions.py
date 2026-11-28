#!/usr/bin/env python3
"""Generate caption PNGs for the WICK neo-brutalist film."""
import os
from PIL import Image, ImageDraw, ImageFont

CAPTION_DIR = '/Users/ikhaisoshuare/Downloads/EVEN REALITIES/fillguard/production/film/captions'
os.makedirs(CAPTION_DIR, exist_ok=True)

CAPTIONS = [
    (0.00, 4.08, "You set a stop loss. The market hit it. Your position never closed.", 0),
    (10.00, 17.29, "Stop limit orders trigger and rest unfilled.", 1),
    (17.29, 22.00, "Of 526 orders, only 13 percent filled within one second.", 2),
    (22.00, 29.69, "Meet WICK. Exit integrity for Hyperliquid.", 3),
    (29.69, 32.00, "It proves your position is actually protected.", 4),
    (32.00, 38.86, "Here's a live position. Zero point one ETH long.", 5),
    (38.86, 40.00, "No exit orders. WICK sees it immediately unprotected.", 6),
    (40.00, 46.32, "The stop triggered at 2999 but never filled.", 7),
    (46.32, 52.00, "Zero point one ETH still exposed.", 8),
    (52.00, 56.88, "WICK previews execution from the order book.", 9),
    (56.88, 58.00, "Preview within slippage. You confirm.", 10),
    (58.00, 64.06, "WICK closes at market and re fetches the exchange to verify.", 11),
    (64.06, 78.00, "Never trusting an API response alone.", 12),
    (78.00, 80.11, "A stop loss is not proof you exited.", 13),
    (82.00, 86.95, "WICK proves it. Independent exit state verification.", 14),
    (86.95, 102.00, "Before you think you're safe.", 15),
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
                font = ImageFont.truetype(fp, 36)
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
    
    line_height = 44
    total_height = len(lines) * line_height
    start_y = size[1] - 220 - total_height
    
    for i, line in enumerate(lines):
        y = start_y + i * line_height
        bbox = draw.textbbox((0, 0), line, font=font)
        text_w = bbox[2] - bbox[0]
        x = (size[0] - text_w) // 2
        
        # Black outline (thick for neo-brutalist look)
        for dx in [-4, 4]:
            for dy in [-4, 4]:
                draw.text((x + dx, y + dy), line, font=font, fill=(0, 0, 0, 255))
        # White fill
        draw.text((x, y), line, font=font, fill=(255, 255, 255, 255))
    
    path = os.path.join(CAPTION_DIR, f'caption-{index:03d}.png')
    img.save(path)
    return path

for i, (start, end, text, idx) in enumerate(CAPTIONS):
    path = generate_caption(text, i)
    print(f'Caption {i}: {start:.2f}-{end:.2f}s -> {path}')
