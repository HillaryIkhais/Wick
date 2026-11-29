# REAL_VS_MOCKED.md — Honesty Table

**What is real, what is mock, and how to tell.**

## Mode disclosure

The G2 screen always shows a **MOCK** or **LIVE** badge in the header:
- `WICK_MOCK=1` → MOCK (deterministic fixtures, no network to Hyperliquid)
- `WICK_MOCK` unset → LIVE (real Hyperliquid testnet API calls)

## What is mock (demo mode only)

| Component | Mock behavior | Real behavior |
|-----------|--------------|---------------|
| Position | Hardcoded ETH long, 0.1 ETH at 3000 USD | Fetched from `clearinghouseState` info endpoint |
| Fills | Hardcoded single buy fill | Fetched from `userFills` info endpoint |
| Open orders | Hardcoded stop-loss order (after place) | Fetched from `openOrders` info endpoint |
| Order book | Hardcoded bids/asks around 3000 USD | Fetched from `l2Book` info endpoint |
| Place stop-loss | Returns orderId 999, stores in mock state | Signed POST to `/exchange` |
| Place market order | Sets position to zero, clears orders | Signed POST to `/exchange` |
| Cancel order | Removes order from mock state | Signed POST to `/exchange` |
| API signing | SHA-256 + Web Crypto placeholder | Proper Ethereum secp256k1 signing (needs ethers.js/viem) |

## What is real (both modes)

| Component | Behavior |
|-----------|----------|
| Reconciliation engine | Pure TypeScript, deterministic, tested — identical in both modes |
| Exit state calculation | UNPROTECTED / UNDER_COVERED / TRIGGERED_NOT_FILLED / PARTIALLY_EXITED / FLAT_VERIFIED |
| Coverage computation | Only armed (non-triggered) orders count as protection |
| Execution preview | Walks order book, calculates slippage vs mid price |
| Post-recovery verification | Re-fetches chain state, re-runs reconciliation — never trusts API response alone |
| FLAT_VERIFIED gate | Only shown when exchange confirms zero remaining exposure |
| Human confirmation | Every order-changing action requires explicit user tap |
| Unit tests | 20 tests, all pass in both modes |

## Evidence for judges

The demo video shows MOCK mode running through the full UNPROTECTED → FLAT_VERIFIED flow. The reconciliation engine, state calculation, and verification are identical in LIVE mode — only the data source changes.

**Note on mock values:** The mock fixture shows a position with `positionValue` and `marginUsed` values that demonstrate the triggered-but-unfilled failure case. For actual demo runs, the exact numbers may vary from the documented mock fixture description. The key is the **state transition flow**, not the specific numerical values.

For LIVE mode testing, provide `HYPERLIQUID_PRIVATE_KEY` and a Hyperliquid testnet API wallet address.
