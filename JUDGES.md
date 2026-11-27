# JUDGES.md — FILLGUARD Review Path

**5-minute reviewer guide for hackathon judges.**

## What this project does

FILLGUARD is a Hyperliquid testnet companion that runs on the Even Realities G2 glasses (576 × 288 monochrome display). It catches positions silently left without stop-loss protection — a documented Hyperliquid edge case where cancelling a partially-filled entry order's remainder also cancels attached TP/SL orders, leaving the filled position exposed.

## The 60-second demo

1. Open http://localhost:3000 (or the deployed URL)
2. Screen shows: **UNPROTECTED — ETH LONG — 0.12 ETH — STOP LOSS: CANCELLED**
3. Reason: "Position is open but no stop-loss orders exist — entry remainder was cancelled"
4. Tap **RE-ARM STOP LOSS**
5. Screen shows: **REPAIRED & VERIFIED — stop-loss order #999 active on exchange**
6. Screen shows: **PROTECTED**

## What to verify

| Check | Expected |
|-------|----------|
| Page loads at 576×288 monochrome | Black/white/gray only, Courier font |
| Health endpoint | `/api/health` returns `{ ok: true, mode: "mock" }` |
| Reconcile detects unprotected | `/api/reconcile` returns `state: "UNPROTECTED"`, `missingProtection: true` |
| Partial-fill failure detected | `partialFillFailure.detected: true` with evidence |
| Repair places stop-loss | `/api/repair` returns `success: true, verified: true` |
| Post-repair shows PROTECTED | Second reconcile returns `state: "PROTECTED"` |
| Tests pass | `pnpm run test` — 15 tests, all green |
| Build succeeds | `pnpm run build` — no errors |

## Mode badge

The screen shows a **DEMO** badge (mock mode). Set `FILLGUARD_MOCK` unset and provide `HYPERLIQUID_PRIVATE_KEY` for real testnet integration.

## Code locations

- `app/page.tsx` — G2 screen UI
- `app/api/reconcile/route.ts` — Read position/fills/orders, detect protection state
- `app/api/repair/route.ts` — Place stop-loss, verify on chain
- `lib/core/reconciliation.ts` — Pure reconciliation engine (tested)
- `lib/core/detection.ts` — Failure detection + post-repair verification
- `lib/gateway/hyperliquid.ts` — Hyperliquid testnet API client
- `lib/core/__tests__/reconciliation.test.ts` — 15 unit tests
