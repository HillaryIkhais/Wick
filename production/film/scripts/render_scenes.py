#!/usr/bin/env python3
"""
Render WICK film scene cards with PIL.
Real simulator frames composited inside a G2 panel; narration text blocks.
Outputs out/scenes/sXX_<act>.png for ffmpeg concat + audio.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
OUT = os.path.join(ROOT, "out", "scenes")
FOOTAGE = os.path.join(PUBLIC, "footage")
OUT = os.path.join(ROOT, "out", "scenes")

W, H = 1920, 1080
GROUND = (4, 6, 10)
GREEN = (61, 255, 154)
GREEN_MID = (31, 168, 104)
WHITE = (242, 245, 248)
GRAY_DIM = (74, 84, 102)
LINE = (30, 39, 51)
ALERT = (255, 68, 56)
AMBER = (255, 176, 32)

FONT = "/System/Library/Fonts/Courier.ttc"
FONTB = "/System/Library/Fonts/Courier.ttc"


def load(sz):
    try:
        return ImageFont.truetype(FONT, sz)
    except Exception:
        return ImageFont.load_default()


def new_canvas():
    return Image.new("RGB", (W, H), GROUND)


def text(d, x, y, s, size, color, anchor="la"):
    d.text((x, y), s, font=load(size), fill=color, anchor=anchor)


def panel(d, img_path, x, y, pw, ph, label=None, glow=False):
    """Composite a real simulator frame inside a G2 panel."""
    if img_path and os.path.exists(img_path):
        im = Image.open(img_path).convert("RGBA")
        im = im.resize((pw, ph), Image.NEAREST)
    else:
        im = Image.new("RGBA", (pw, ph), (0, 0, 0, 255))
    canvas = Image.new("RGB", (W, H), GROUND)
    canvas.paste(im, (x, y))
    # G2 frame
    d = ImageDraw.Draw(canvas)
    d.rectangle([x - 4, y - 4, x + pw + 4, y + ph + 4], outline=GREEN_MID, width=2)
    if glow:
        # phosphor bloom
        for r in range(20, 0, -3):
            alpha = int(40 * (1 - r / 20))
            d.ellipse([x + pw // 2 - r, y + ph // 2 - r,
                       x + pw // 2 + r, y + ph // 2 + r],
                      outline=(61, 255, 154, alpha))
    if label:
        text(d, x, y - 26, label, 24, GRAY_DIM)
    return canvas, d


def save(im, name):
    path = os.path.join(OUT, name)
    im.save(path)
    print("wrote", path)
    return path


def main():
    os.makedirs(OUT, exist_ok=True)

    # ── 1 HOOK (0–9s) ──
    c = new_canvas(); d = ImageDraw.Draw(c)
    text(d, 960, 430, "YOUR STOP-LOSS FIRED.", 96, WHITE, "mm")
    text(d, 960, 530, "YOUR POSITION IS STILL OPEN.", 96, ALERT, "mm")
    text(d, 960, 690, "A STOP ORDER IS NOT PROOF", 52, GREEN, "mm")
    text(d, 960, 745, "THAT YOU EXITED.", 52, GREEN, "mm")
    text(d, 120, 900, "Hyperliquid · ETH-PERP · 0.100 ETH long", 22, GRAY_DIM)
    text(d, 1700, 950, "WICK / hook", 20, GREEN_MID)
    save(c, "s01_hook.png")

    # ── 2 MECHANISM (9–28s) ── schematic + notes
    c = new_canvas(); d = ImageDraw.Draw(c)
    text(d, 200, 100, "The failure mode · schematic", 24, GRAY_DIM)
    # price axis lines
    for i, ly in enumerate([220, 360, 500]):
        d.line([300, ly, 1620, ly], fill=LINE, width=1)
    text(d, 250, 200, "TRIGGER $2995", 22, ALERT)
    text(d, 250, 340, "STOP → LIMIT $2990 (resting, unfilled)", 22, AMBER)
    # price path
    pts = [(300, 140), (500, 200), (700, 300), (800, 380), (1000, 460), (1200, 520),
           (1620, 540)]
    for i in range(len(pts) - 1):
        d.line([pts[i], pts[i + 1]], fill=WHITE, width=3)
    d.ellipse([1595, 525, 1645, 555], fill=WHITE)
    text(d, 1480, 505, "$2980", 22, WHITE)
    # exposed position
    d.line([1410, 300, 1410, 540], fill=ALERT, width=2)
    d.line([1410, 540, 1620, 540], fill=ALERT, width=2)
    text(d, 1160, 500, "POSITION STILL OPEN", 22, ALERT)
    text(d, 1160, 528, "0.100 ETH exposed", 22, ALERT)
    # notes
    text(d, 200, 640, "Triggered stop becomes", 38, WHITE)
    text(d, 200, 685, "a resting limit order", 38, WHITE)
    text(d, 200, 790, "Price never comes back", 38, WHITE)
    text(d, 200, 835, "to that limit", 38, WHITE)
    text(d, 200, 890, "No fill. Exposure unchanged.", 38, ALERT)
    save(c, "s02_mechanism.png")

    # ── 3 REVEAL (28–42s) ──
    c = new_canvas(); d = ImageDraw.Draw(c)
    text(d, 960, 430, "WICK", 210, WHITE, "mm")
    d.rectangle([830, 310, 1090, 550], outline=GREEN_MID, width=2)
    text(d, 960, 620, "Exit integrity for Hyperliquid", 32, GREEN, "mm")
    text(d, 960, 740, "Reads the position. Reads the exit orders.", 38, GRAY_DIM, "mm")
    text(d, 960, 795, "States the truth.", 38, GRAY_DIM, "mm")
    text(d, 120, 900, "Even Realities G2 · Heads Up 2026", 20, GRAY_DIM)
    save(c, "s03_reveal.png")

    # ── 4 READ (42–78s) ── real simulator frame + callouts
    c, d = panel(None, f"{FOOTAGE}/01-triggered-not-filled.png", 120, 180,
                 1080, 540, label="Read · running in the Even Hub simulator", glow=True)
    text(d, 1340, 300, "Reconciled state", 30, WHITE)
    text(d, 1340, 340, "position vs exit orders", 22, GRAY_DIM)
    text(d, 1340, 460, "Uncovered exposure", 30, WHITE)
    text(d, 1340, 500, "0.100 ETH still open", 22, GRAY_DIM)
    text(d, 1340, 600, "Exit-order lifecycle", 30, WHITE)
    text(d, 1340, 640, "triggered · armed · filled", 22, GRAY_DIM)
    text(d, 1340, 740, "Bounded preview", 30, WHITE)
    text(d, 1340, 780, "333 / 500 ppm from the book", 22, GRAY_DIM)
    # five states chips
    states = ["UNPROTECTED", "UNDER_COVERED", "TRIGGERED_NOT_FILLED",
              "PARTIALLY_EXITED", "FLAT_VERIFIED"]
    sx = 120
    for s in states:
        hl = s == "TRIGGERED_NOT_FILLED"
        d.rectangle([sx, 900, sx + 250, 960], outline=GREEN if hl else LINE,
                    width=2, fill=(61, 255, 154, 40) if hl else None)
        text(d, sx + 125, 930, s, 20, GREEN if hl else GRAY_DIM, "mm")
        sx += 270
    text(d, 120, 820, "TRIGGERED_NOT_FILLED", 30, WHITE)
    save(c, "s04_read.png")

    # ── 5 HERO (78–120s) ── menu then flat verified
    c, d = panel(None, f"{FOOTAGE}/02-menu-open.png", 120, 180,
                 1080, 540, label="Write · one tap, human approved")
    text(d, 1340, 260, "Hold the temple", 30, WHITE)
    text(d, 1340, 310, "The glasses raise the contextual", 22, GRAY_DIM)
    text(d, 1340, 340, "menu. You pick. WICK never", 22, GRAY_DIM)
    text(d, 1340, 370, "picks for you.", 22, GRAY_DIM)
    text(d, 960, 790, "WICK never trades without you.", 40, WHITE, "mm")
    save(c, "s05_hero.png")

    # ── 6 PROOF (120–138s) ── evidence chain
    c = new_canvas(); d = ImageDraw.Draw(c)
    text(d, 200, 100, "Proof", 24, GRAY_DIM)
    text(d, 200, 230, "AN API RESPONSE", 76, WHITE)
    text(d, 200, 340, "IS NOT PROOF.", 76, WHITE)
    steps = ["ACTION", "RE-READ", "STATE"]
    sx = 200
    for st in steps:
        d.rectangle([sx, 480, sx + 260, 580], outline=GREEN_MID, width=1)
        text(d, sx + 130, 530, st, 26, GREEN, "mm")
        if sx < 700:
            text(d, sx + 300, 530, "→", 30, GRAY_DIM)
        sx += 320
    text(d, 200, 660, "FLAT_VERIFIED is only shown when a second read of the exchange", 26, GRAY_DIM)
    text(d, 200, 700, "confirms zero exposure.", 26, GRAY_DIM)
    ev = ["20 / 20 unit tests · pure reconciliation engine",
          "Even Hub SDK 0.0.16 · 7 containers · contextual menu",
          "Fixed-point integers · no float math",
          "Hyperliquid testnet reads · decimal wire format normalised",
          "Paper-trading writes · MOCK badge always on screen"]
    ey = 800
    for e in ev:
        text(d, 1100, ey, "✓", 24, GREEN)
        text(d, 1150, ey, e, 24, WHITE)
        ey += 48
    save(c, "s06_proof.png")

    # ── 7 PAYOFF (138–155s) ──
    c = new_canvas(); d = ImageDraw.Draw(c)
    text(d, 200, 280, "A STOP-LOSS IS NOT PROOF", 88, WHITE)
    text(d, 200, 390, "THAT YOU EXITED.", 88, WHITE)
    text(d, 200, 490, "WICK PROVES IT. ON YOUR GLASSES.", 88, GREEN)
    d.line([200, 640, 1100, 640], fill=LINE, width=1)
    text(d, 200, 680, "DEMO SCOPE · HYPERLIQUID TESTNET READS + PAPER-TRADING WRITES", 22, AMBER)
    text(d, 200, 720, "EVERY MOCK IS DISCLOSED ON THE GLASS, NOT IN THE FINE PRINT", 22, AMBER)
    text(d, 200, 880, "WICK", 64, WHITE)
    text(d, 330, 900, "Even Realities G2 · Heads Up hackathon · Crypto & DeFi track", 24, GRAY_DIM)
    save(c, "s07_payoff.png")


if __name__ == "__main__":
    main()
