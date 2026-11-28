# WICK — Product Demo Video Storyboard

**Format:** 1920×1080, 30 FPS, MP4, 16:9  
**Target duration:** ~100 seconds  
**Voice:** espeak-ng en-us, ~170 wpm, conversational  
**Visual style:** Dark trading-terminal theme, monochrome + amber accent, G2 monochrome authenticity for app footage

---

## SCENE 1 — Hook (0–9s)

**Visual:** Animated candlestick on dark background. A long lower wick pierces down through a horizontal amber line labeled "STOP". The wick extends past the line but the candle body stays above it.

**Text on screen:**
- "STOP TRIGGERED" (top left)
- "NOT FILLED" (top right, amber)

**Voiceover:**
"You set a stop-loss. The market hit it. But your position never closed."

**Audio:** Soft impact on "hit it", sustained low hum underneath

---

## SCENE 2 — Problem (9–20s)

**Visual:** Statistics build on screen one by one over a fading chart background.

**Text builds:**
- "526 STOP-LIMIT ORDERS ANALYZED"
- "13% FILLED WITHIN 1 SECOND"
- "57% FILLED WITHIN 1 MINUTE"
- "3 POSITIONS LIQUIDATED WHILE WAITING"

**Voiceover:**
"Stop-limit orders can trigger and rest unfilled. Third-party data on 526 orders on BTC, ETH and SOL: only 13% filled within one second. Some positions waited until they were liquidated."

**Audio:** Ticking clock sound, subtle tension rising

---

## SCENE 3 — Product Intro (20–30s)

**Visual:** WICK title card on a G2-style monochrome screen (576×288 aspect inset). Clean typography.

**Text on screen:**
- "WICK" (large, centered)
- "EXIT INTEGRITY FOR HYPERLIQUID" (subtitle)
- "Even Realities G2 · 576 × 288 Monochrome" (bottom)

**Voiceover:**
"Meet WICK. Exit-integrity for Hyperliquid traders. It doesn't just check if a stop exists. It proves your position is actually protected."

**Audio:** Clean, confident tone. Single chime on "WICK"

---

## SCENE 4 — Demo: Detection (30–50s)

**Visual:** Full-screen WICK G2 interface. Initial state: UNPROTECTED.

**G2 screen shows:**
- STATE: UNPROTECTED
- COIN: ETH
- POSITION: 0.1 ETH
- ENTRY: 3000
- COVERED: 0.00 ETH
- EXPOSURE: 0.1 ETH
- REASON: "No reduce-only exit orders found on open position"

**Voiceover:**
"Here's a live position. Zero point one ETH long on Hyperliquid testnet. No protective exit orders. WICK sees it immediately — unprotected."

**Transition:** State changes to TRIGGERED_NOT_FILLED

**G2 screen shows:**
- STATE: TRIGGERED_NOT_FILLED
- STOP STATUS: TRIGGERED
- FILLED QUANTITY: 0.00 ETH
- EXPOSURE: 0.1 ETH
- PREVIEW: CLOSE @ 2999 (within 500 ppm slippage)

**Voiceover:**
"The stop triggered at 2999 but never filled. WICK sees what the exchange doesn't show — zero point one ETH still exposed. And it calculates a bounded execution preview from the order book."

**Audio:** Alert tone on state change, clock ticking

---

## SCENE 5 — Demo: Recovery (50–75s)

**Visual:** Cursor moves to "CLOSE AT MARKET" button. Click. Button shows "CLOSING…". Then confirmation appears.

**Text on screen:**
- "EXECUTION PREVIEW: CLOSE @ 2999"
- "SLIPPAGE: 333 PPM (MAX 500 PPM)"
- "WITHIN SLIPPAGE"
- User clicks: "CLOSE AT MARKET"

**G2 screen after click:**
- STATE: CLOSING…
- Then: FLAT_VERIFIED
- "Position closed on exchange — zero remaining exposure confirmed"

**Voiceover:**
"The preview is within your slippage limit. You confirm. WICK closes at market and re-fetches the exchange to verify — never trusting an API response alone."

**Audio:** Click sound, soft confirmation chime on FLAT_VERIFIED

---

## SCENE 6 — Close (75–100s)

**Visual:** WICK title card returns, then fades to black with tagline.

**Text on screen:**
- "WICK" (large)
- "A STOP-LOSS IS NOT PROOF YOU EXITED."
- "FLAT VERIFIED" (amber)

**Voiceover:**
"A stop-loss is not proof that you exited. WICK proves it. Independent exit-state verification. Before you think you're safe."

**Audio:** Final chime, fade out

---

## PRODUCTION NOTES

- All app footage is real WICK running in mock mode (WICK_MOCK=1)
- Mock mode is disclosed via "MOCK" badge on the G2 screen
- No simulated functionality — every state change is produced by the actual reconciliation engine
- G2 screen uses 576×288 monochrome; the video wraps it in a 1920×1080 frame
- Kinetic typography: text appears word-by-word or phrase-by-phrase, synchronized with narration
