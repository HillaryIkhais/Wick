# FILLGUARD

**A Hyperliquid trading companion that catches positions silently left without stop-loss protection.**

Built for the **Even Realities × TVM Ventures × Daos Hub — Heads Up Hackathon** (Nov 29, 2026 deadline).

## The problem

Hyperliquid lets traders attach take-profit and stop-loss orders to an entry order. But there's a documented edge case:

1. Trader places a limit order with attached TP/SL
2. Order partially fills
3. Trader cancels the unfilled remainder
4. Hyperliquid cancels the attached TP/SL too
5. The already-filled position remains open **without protection**

The trader believes they're protected. They're not.

## What FILLGUARD does

FILLGUARD runs on the Even Realities G2 glasses (576 × 288 monochrome display) and:

1. **Tracks** the actual relationship between an open position and its protective orders on Hyperliquid testnet
2. **Detects** missing or incorrectly sized reduce-only stop-losses
3. **Repairs** with one-tap human approval — creates a replacement position-level stop
4. **Verifies** the new stop actually exists on the exchange before showing PROTECTED

## Demo flow (30 seconds)

```
SCREEN: FILLGUARD · HYPERLIQUID TESTNET
STATUS: UNPROTECTED
COIN: ETH
POSITION: 0.12 ETH LONG
ENTRY: 3000
STOP LOSS: CANCELLED

REASON: Position open but no stop-loss orders exist — entry remainder was cancelled,
which Hyperliquid documents cancels attached TP/SL too.

[RE-ARM STOP LOSS]  ← one tap

SCREEN: REPAIRED & VERIFIED
Stop-loss order #999 active on exchange, covers 0.12 ETH at 2800
STATUS: PROTECTED
```

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 15 (App Router) |
| UI | React 19 + Tailwind CSS (monochrome) |
| Validation | Zod |
| Tests | Vitest |
| Exchange API | Hyperliquid testnet (`api.hyperliquid-testnet.xyz`) |
| Display target | Even Realities G2: 576 × 288 monochrome |

## Getting started

```bash
# Install
pnpm install

# Dev mode (uses mock Hyperliquid — deterministic, no credentials needed)
FILLGUARD_MOCK=1 pnpm run dev

# Open http://localhost:3000
# The G2 screen shows UNPROTECTED → tap RE-ARM STOP LOSS → shows PROTECTED

# Run tests
pnpm run test

# Production build
pnpm run build
```

## Environment variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `FILLGUARD_MOCK` | Set to `1` for deterministic mock mode | No (default: real) |
| `HYPERLIQUID_API_URL` | Hyperliquid API base URL | No (default: testnet) |
| `HYPERLIQUID_PRIVATE_KEY` | API private key for signed exchange requests | No (needed for real trading) |
| `HYPERLIQUID_WALLET_ADDRESS` | Wallet address for health checks | No |

## G2 display constraints

- 576 × 288 pixels, monochrome (black/white/gray only)
- Single-screen interface — the product IS the screen
- Font: Courier New / monospace
- No colors, no images, no animations beyond a spinner

## Testing

Unit tests cover the reconciliation engine:
- Full fills → PROTECTED
- Partial fills with stops → PROTECTED (if covered)
- Partial fills without stops → UNPROTECTED + partial-fill failure detected
- Undersized stops → UNPROTECTED
- No position → UNKNOWN
- Verification: matching stop found → verified; no stop → failed

```bash
pnpm run test
```

## Judging criteria alignment

| Criterion | Weight | How FILLGUARD addresses it |
|-----------|--------|---------------------------|
| Usefulness on G2 | 30% | Real-time stop-loss monitoring on the glasses during live trading |
| Read and write | 25% | Reads position/fills/orders; writes replacement stop-loss orders |
| Technical execution | 20% | Reconciliation engine, verified repair, testnet integration |
| Display and voice UX | 15% | 576×288 monochrome-optimized display; one-tap repair flow |
| Business potential and safety | 10% | Prevents silent loss of stop protection; immediate trader value |

Read + Write = **55%** of judging weight.

## Repository

Public repository with commit history showing build during the hackathon.

**Demo video:** [Link to be added]

**Submission:** DoraHacks — AI Assistants & Work / Crypto & DeFi track
