# WICK Final Demo - Deadline Driven

**Current time**: November 28, 2026, ~12:30 AM UTC
**DoraHacks deadline**: November 29, 20:59 UTC
**Time remaining**: ~32 hours

## Critical Issues with Current Video

1. ❌ Opening has 22s of motion graphics before showing the problem
2. ❌ 10s title screen is waste of time
3. ❌ Narration overstates mock mode capabilities
4. ❌ 26s ending repeat - verification should be the climax
5. ❌ Doesn't make G2/read-write capabilities unmistakable

## Winning Pattern: CLASP Demo Structure

0:00–0:08: The failure (real Hyperliquid screen, triggered stop, zero fills)
0:08–0:22: WICK in the real world (G2 display visible)
0:22–0:42: Show what WICK detects (position vs exit coverage)
0:42–1:00: Show the recovery decision (order book, slippage)
1:00–1:25: Execute (confirmation + market close)
1:25–1:50: Prove it (fresh exchange state = FLAT_VERIFIED)
1:50–2:00: Close (evidence-focused, not logo-focused)

## Action Plan (32 hours available)

### Phase 1: Record actual app footage (3 hours)
- Start WICK dev server with mock mode
- Record the actual flow: TRIGGERED_NOT_FILLED -> CLOSE AT MARKET -> FLAT_VERIFIED
- Capture G2 display with MOCK badge visible

### Phase 2: Generate voiceover (2 hours)
- Script written for actual flow, honest about mock mode
- Generate with macOS Samantha TTS
- Time to match actual footage

### Phase 3: Build final video (8 hours)
- Compose footage with proper framing
- Add neo-brutalist styling that supports, doesn't distract
- Embed captions
- Verify quality

### Phase 4: Polish + Submit (3 hours)
- Final quality check
- Git push
- DoraHacks submission

### Buffer time: 16 hours (in case of unexpected issues)

## Script (Honest about mock mode)

```
[0:00] "ETH position. Stop triggered at 2999. Filled: 0.00 ETH."

[0:05] "You're exposed. WICK shows you're triggered-not-filled."

[0:10] "Position: 0.10 ETH. Covered: 0.00 ETH. Exposure: 0.10 ETH."

[0:18] "WICK reads the order book. 0.10 ETH can exit at 2999.20, within 500 ppm slippage."

[0:26] "You tap CLOSE AT MARKET. WICK sends a market order."

[0:32] "WICK refetches exchange state. Position: 0.00 ETH. Remaining exposure: 0."

[0:38] "FLAT VERIFIED. Your exit actually covered the position."

[0:43] "Demo mode. Real testnet behavior shown."

[0:47] "A stop-loss is not proof you exited. WICK verifies it."
```

## Priority Order

1. GET ACTUAL RECORDING DONE NOW
2. Record before anything else
3. Build video around actual footage
4. Add voiceover and captions
5. Submit

This is the difference between a hackathon submission and a winning entry.