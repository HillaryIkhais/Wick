# WICK — Voiceover Script

**Voice:** espeak-ng en-us, 170 wpm  
**Total target duration:** ~100 seconds  
**Style:** Conversational, confident, not corporate — like an intelligent person explaining something worth paying attention to

---

## SCENE 1 — Hook [0–9s]

**Line 1 (at 0s, end 9s):**
"You set a stop-loss. The market hit it. But your position never closed."

**Timing notes:** Pause after "stop-loss". Pause after "hit it". The last clause lands on the reveal.

---

## SCENE 2 — Problem [9–20s]

**Line 2 (at 9s, end 20s):**
"Stop-limit orders can trigger and rest unfilled. On 526 orders, only 13 percent filled within one second. Some positions waited until liquidation."

**Timing notes:** "13 percent" spoken clearly. "liquidation" lands with weight.

---

## SCENE 3 — Product Intro [20–30s]

**Line 3 (at 20s, end 30s):**
"Meet WICK. Exit-integrity for Hyperliquid traders. It doesn't just check if a stop exists. It proves your position is actually protected."

**Timing notes:** "WICK" gets a beat of silence after it. "Actually protected" lands with emphasis.

---

## SCENE 4 — Demo: Detection [30–50s]

**Line 4a (at 30s, end 40s):**
"Here's a live position. Zero point one ETH long on Hyperliquid testnet. No protective exit orders. WICK sees it immediately — unprotected."

**Line 4b (at 40s, end 50s):**
"The stop triggered at 2999 but never filled. WICK sees what the exchange doesn't show — zero point one ETH still exposed. And it calculates a bounded execution preview from the order book."

**Timing notes:** "zero point one ETH" spoken naturally. "never filled" lands with emphasis. Line 4b is longer — let the visual carry while narration covers the preview calculation.

---

## SCENE 5 — Demo: Recovery [50–75s]

**Line 5a (at 50s, end 58s):**
"The preview is within your slippage limit. You confirm."

**Line 5b (at 58s, end 75s):**
"WICK closes at market and re-fetches the exchange to verify — never trusting an API response alone."

**Timing notes:** Line 5a is short — the visual (button click, state change) carries. Line 5b covers the verification step.

---

## SCENE 6 — Close [75–100s]

**Line 6a (at 75s, end 82s):**
"A stop-loss is not proof that you exited."

**Line 6b (at 82s, end 100s):**
"WICK proves it. Independent exit-state verification. Before you think you're safe."

**Timing notes:** "WICK proves it" is the punchline. "Before you think you're safe" lands as the final thought.

---

## SCENE TIMING SUMMARY

| Scene | Start | End | Duration | Words |
|-------|-------|-----|----------|-------|
| 1 Hook | 0s | 9s | 9s | 13 |
| 2 Problem | 9s | 20s | 11s | 25 |
| 3 Intro | 20s | 30s | 10s | 23 |
| 4a Detection | 30s | 40s | 10s | 24 |
| 4b Detection | 40s | 50s | 10s | 33 |
| 5a Recovery | 50s | 58s | 8s | 11 |
| 5b Recovery | 58s | 75s | 17s | 20 |
| 6a Close | 75s | 82s | 7s | 9 |
| 6b Close | 82s | 100s | 18s | 14 |

**Total:** 100 seconds, 182 words

---

## APP FOOTAGE NOTES

- All WICK app footage recorded in mock mode (WICK_MOCK=1)
- Mock mode disclosed via "MOCK" badge on G2 screen
- Initial state: UNPROTECTED (no exit orders)
- State transitions to TRIGGERED_NOT_FILLED (stop triggered, not filled)
- User clicks CLOSE AT MARKET → FLAT_VERIFIED
- Every state change produced by the actual reconciliation engine
