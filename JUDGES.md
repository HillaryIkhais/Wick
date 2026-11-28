# JUDGES.md — EXITPROOF Review Path

**5-minute reviewer guide for hackathon judges.**

## What this project does

EXITPROOF is a Hyperliquid testnet companion that runs on the Even Realities G2 glasses (576 × 288 monochrome display). It proves whether a stop-loss actually protects a trader's position — not merely whether one exists.

Hyperliquid stop-limit orders can trigger and rest unfilled. The trader sees a stop order and believes they're protected. They're not. EXITPROOF detects this and other exit-integrity failures, then guides the trader through a bounded, human-approved recovery.

## The 60-second demo

1. Open http://localhost:3000 (or the deployed URL)
2. Screen shows: **TRIGGERED_NOT_FILLED — ETH — 0.30 ETH — EXPOSURE: 0.30 ETH**
3. Preview: "CLOSE @ 2999.90 (within 500 ppm slippage)"
4. Tap **CLOSE AT MARKET**
5. Screen shows: **FLAT_VERIFIED — Position closed on exchange**

## What to verify

| Check | Expected |
|-------|----------|
| Page loads at 576×288 monochrome | Black/white/gray only, Courier font |
| Health endpoint | `/api/health` returns `{ ok: true, mode: "mock" }` |
| Reconcile detects unprotected | `/api/reconcile` returns `state: "UNPROTECTED"` or `"TRIGGERED_NOT_FILLED"` |
| Execution preview | `executionPreview.withinSlippage` boolean, `recommendedAction` |
| Recovery closes position | `/api/recover` with `action: "close_at_market"` returns `verified: true, flatVerified: true` |
| Post-recovery shows FLAT_VERIFIED | Second reconcile returns `state: "FLAT_VERIFIED"` |
| Tests pass | `pnpm run test` — 20 tests, all green |
| Build succeeds | `pnpm run build` — no errors |

## Mode badge

The screen shows a **MOCK** badge (mock mode). Set `FILLGUARD_MOCK` unset and provide `HYPERLIQUID_PRIVATE_KEY` for real testnet integration.

## Code locations

- `app/page.tsx` — G2 screen UI (5 states, bounded preview, recovery buttons)
- `app/api/reconcile/route.ts` — Read position/fills/orders/book, detect exit state
- `app/api/recover/route.ts` — Execute human-approved recovery, verify on chain
- `app/api/health/route.ts` — Health check (mock vs real mode)
- `lib/core/reconciliation.ts` — Pure exit-integrity engine (20 tests target this)
- `lib/core/detection.ts` — Verification + execution preview from order book
- `lib/gateway/hyperliquid.ts` — Hyperliquid testnet API client (reads + writes)
- `lib/core/__tests__/reconciliation.test.ts` — 20 unit tests

## Honesty

See `REAL_VS_MOCKED.md` for what is mock vs. real, and `SECURITY.md` for the threat model.
