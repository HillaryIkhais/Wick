# WICK Product Demo - Final Script

## Target: 2 minutes 15 seconds (135 seconds max)

## Voiceover (macOS Samantha, 170 wpm, natural)

```
[0:00] "A stop-loss is not proof you exited. This is WICK."

[0:04] "Exit integrity for Hyperliquid on Even Realities G2."

[0:14] "Say you're long two ETH at thirty-six hundred dollars. You've set your stop-limit at twenty-nine ninety-eight point five to protect downside."

[0:30] "But Hyperliquid's stop-limit orders can trigger and never fill. When prices move fast past the limit, the order sits in the book waiting. And you can't see that."

[0:47] "Three hundred positions watched this year had stop-limits that never filled. Three were still waiting when their positions got liquidated."

[1:01] "WICK doesn't guess. It reconciles actual position against reducible exits."

[1:10] "It reads your position from Hyperliquid. Reads your open orders. Checks the order book for real liquidity."

[1:18] "Then it tells you one truth: does your exit cover what's actually open?"

[1:26] "Uncovered exposure. One glance on G2. No dashboard scrolling."

[1:33] "The trader confirms the proposed close. WICK sends a market order. Verifies the exchange state. Only then—only then—does it show FLAT VERIFIED."

[1:45] "No blind automation. No price predictions."

[1:50] "Just one question: does your exit still cover your position? WICK answers."

[1:55] "A stop-loss is not proof you exited. WICK proves it."
```

## Video Structure (135 seconds)

### Scene 1: The Hook (0-8s)
- **Visual**: Black screen → "A stop-loss is not proof you exited"
- **Text**: Large white text with red accent
- **Motion**: Text fades in with slight rotation

### Scene 2: The Problem (8-30s)
- **Visual**: Trading screen footage showing price drop through stop level
- **Text**: 
  - "Hyperliquid stop-limit orders can trigger and never fill"
  - "Three were still waiting when liquidated"
- **Motion**: Text appears word by word with slide-in effect

### Scene 3: WICK Introduction (30-45s)
- **Visual**: Even G2 footage or placeholder showing WICK logo
- **Text**: "WICK. Exit integrity for Hyperliquid on Even Realities G2."
- **Motion**: Logo appears with bold animation

### Scene 4: The Detection (45s-1:30)
- **Visual**: Actual WICK app running in Even Hub simulator
  - State: TRIGGERED_NOT_FILLED
  - COIN: ETH
  - POSITION: 2.00 ETH
  - ENTRY: 3600
  - COVERED: 0.00 ETH
  - EXPOSURE: 2.00 ETH
  - Reason: "Stop-loss triggered at 2998.50 but not filled"
  - Preview: CLOSE @ 2998.50
  - Buttons: [CLOSE AT MARKET] [KEEP LIMIT]
- **Overlay**: Neo-brutalist borders, hard shadows, warning red (#ff003c)
- **Note**: MOCK badge visible (honest disclosure)

### Scene 5: The Action (1:30-1:50)
- **Visual**: Finger tapping CLOSE AT MARKET button
- **G2 screen**: "CLOSING..." → "FLAT VERIFIED — position closed on exchange"
- **Motion**: Button press animation, status transition

### Scene 6: The Value (1:50-2:05)
- **Visual**: Split screen or comparison
- **Text**: 
  - "ONE GLANCE" (G2 display)
  - "SCROLLED DASHBOARD" (traditional exchange view)
- **Motion**: Clean wipe transitions

### Scene 7: The Close (2:05-2:15)
- **Visual**: Large "WICK" wordmark on black background
- **Text**: "A stop-loss is not proof you exited. WICK proves it."
- **Motion**: Clean fade-in, subtle rotation
- **Background**: Film grain overlay

## Technical Notes

- **Resolution**: 1920 × 1080
- **Codec**: H.264
- **Audio**: AAC, 128 kbps, stereo
- **Frame rate**: 30 fps
- **Total duration**: 135 seconds maximum
- **Voice**: macOS Samantha (natural, not robotic)
- **Captions**: SRT format, synchronized to voiceover

## Neo-Brutalist Style Guide

- **Colors**: Black (#000000), White (#ffffff), Warning Red (#ff003c), Cyan (#00e5ff)
- **Borders**: 6-12px solid white/black
- **Shadows**: 12-20px hard shadows (no blur)
- **Typography**: Courier New, monospace, all caps
- **Text shadow**: 3px 3px 0 #000000
- **Animation**: Slide-ins, fades, rotations, no easing

## Honesty Requirements

- MOCK badge must be visible on screen when using mock mode
- Voiceover must disclose it's a demo/trial
- No false claims about live trading capabilities