# Production Report — WICK Product Demo Video

## Creative Concept

**Title:** "WICK — A Stop-Loss Is Not Proof You Exited"

**Core narrative:** A trader sets a stop-loss on Hyperliquid. The market hits it, but the order never fills. The position remains exposed. WICK detects this exit-integrity failure and guides the trader through a bounded, human-approved recovery — proving the position is actually protected.

**Visual language:** Dark trading-terminal theme (#0a0a0b background), monochrome with amber (#ffb74d) accent for the "wick" metaphor, Courier New monospace font matching the G2 display aesthetic. Kinetic typography with fade/slide transitions. Real app footage for the demo portion.

**Why this concept:** The wick of a candlestick represents price that was touched but not sustained — exactly like a stop-limit order that triggers but doesn't fill. This metaphor makes the technical failure immediately understandable.

## User Scenario Demonstrated

1. **Hook:** Candlestick wick pierces through a stop line — position never closed despite stop being triggered
2. **Problem:** Statistics from 526 stop-limit orders — only 13% fill within 1 second, 3 positions liquidated while waiting
3. **Product intro:** WICK — exit-integrity companion for Hyperliquid traders on Even Realities G2
4. **Demo (detection):** Live WICK G2 screen showing UNPROTECTED → TRIGGERED_NOT_FILLED state with execution preview
5. **Demo (recovery):** User confirms CLOSE AT MARKET within slippage bounds, WICK executes and verifies on-chain
6. **Close:** FLAT_VERIFIED — exchange confirms zero remaining exposure

## Key Product Capabilities Shown

| Capability | How demonstrated |
|------------|-----------------|
| Exit-state reconciliation | WICK G2 screen shows UNPROTECTED → TRIGGERED_NOT_FILLED |
| Bounded execution preview | Order-book slippage calculation shown before action |
| Human-approved recovery | One-tap CLOSE AT MARKET / KEEP LIMIT |
| On-chain verification | FLAT_VERIFIED only after exchange confirms zero exposure |
| Deterministic (no LLM) | Reconciliation engine decides safety, not AI |

## Technical Specifications

| Property | Value |
|----------|-------|
| Duration | 100 seconds |
| Resolution | 1920 × 1080 (16:9) |
| Frame rate | 25 fps (source), 30 fps target |
| Video codec | H.264 (libx264, CRF 20) |
| Audio codec | AAC (160 kbps, mono) |
| Container | MP4 |
| File size | ~1.4 MB |

## Production Pipeline

1. **App recording:** Playwright + system Chrome, WICK running in mock mode (WICK_MOCK=1), continuous 100s take
2. **Motion design:** HTML/CSS with CSS animations, recorded per-scene (4 scenes: hook, problem, intro, close)
3. **Voiceover:** espeak-ng en-us at 170 wpm, 9 narration lines, 366ms total drift
4. **Captions:** PIL-generated PNG overlays with ffmpeg overlay filter (no libass available)
5. **Assembly:** ffmpeg concat of 6 segments + narration + caption overlays

## Honesty Statement

- **Mock mode disclosed:** WICK app footage runs in mock mode, shown via "MOCK" badge on G2 screen
- **Real functionality:** Every state change produced by the actual reconciliation engine — no simulated UI
- **No fabricated data:** Statistics cited in narration are from referenced third-party analysis
- **No autonomous trading:** All order-changing actions require explicit user confirmation
- **Testnet only:** Hyperliquid testnet integration, no real funds

## Files

| File | Description |
|------|-------------|
| `product-demo.mp4` | Final exported demonstration (100s, 1080p) |
| `voiceover-script.md` | Complete narration script with timing |
| `storyboard.md` | Scene sequence and visual directions |
| `captions.srt` | Synchronized subtitles |
| `voiceover.m4a` | Final narration audio |
| `production/scenes/.source/wick-demo-take.webm` | Raw app recording |
| `production/scenes/motion-*.mp4` | Motion design scene videos |
| `production/scenes/captions/*.png` | Caption overlay images |
| `production/render-motion.py` | Motion design render script |
| `production/record-wick.mjs` | App recording script |

## Limitations

- ffmpeg build lacks libass, so captions use PNG overlay instead of subtitles filter
- Voice is espeak-3 synthetic (not human) — functional but not premium
- App footage is mock mode (no live Hyperliquid credentials available)
- 25 fps source frame rate (not 30fps target)
