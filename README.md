# WICK

**A stop-loss is not proof that you exited.**

Built for the **Even Realities × TVM Ventures × Daos Hub — Heads Up Hackathon** (Nov 29, 2026 deadline).

## The problem

Hyperliquid stop-limit orders can trigger and become resting limit orders without filling. The trigger price determines when the order enters the book; the limit price determines the worst price it will accept. When the market has already moved beyond that limit, the order can sit unfilled while the position remains open.

A third-party analysis of 526 relevant stop-limit orders on BTC, ETH and SOL (triggered Oct 5–18, 2026) found:
- Only **13%** filled within one second
- **57%** filled within one minute
- **75%** filled within 24 hours
- Three were still waiting when their positions were liquidated

There's a second failure: if an entry order partially fills and the trader cancels the remainder, Hyperliquid cancels attached TP/SL children too. The filled position remains, unprotected.

## What WICK does

## Implementation Status

**Prototype State:** The core reconciliation engine and Hyperliquid gateway are fully implemented. The Even Hub SDK integration is designed and the UI is styled for G2 (576 × 288 monochrome), but the complete G2 bridge integration requires the official `@evenrealities/even_hub_sdk` package which is not included in this prototype build.

**Hyperliquid Testnet Integration:** The gateway supports real testnet API calls. Set `WICK_MOCK=1` for deterministic demo mode. Real mode requires `HYPERLIQUID_PRIVATE_KEY` and `HYPERLIQUID_WALLET_ADDRESS` environment variables.

**Demo Video:** Shows mock-mode workflow illustrating the product concept. The actual G2 integration would require:
1. `@evenrealities/even_hub_sdk` in dependencies
2. Temple gesture handling for user confirmation
3. G2 display rendering via Even Hub bridge

WICK reconciles four things:

1. The **actual position** from Hyperliquid testnet
2. The **remaining size** of reduce-only exit orders
3. The **lifecycle state** of those orders: armed, triggered, partially filled, cancelled, filled
4. **Order-book liquidity** vs the trader's slippage limit

It then presents one definitive state:

| State | Meaning |
|-------|---------|
| **UNPROTECTED** | No valid exit covers the exposure |
| **UNDER_COVERED** | Exit orders cover only part of the position |
| **TRIGGERED_NOT_FILLED** | Stop activated but exposure remains |
| **PARTIALLY_EXITED** | Some quantity filled; residual exposure remains |
| **FLAT_VERIFIED** | Exchange confirms position closed |

No LLM decides safety. Deterministic reconciliation decides.

## Demo flow (30 seconds)

```
SCREEN: WICK · HYPERLIQUID TESTNET
STATE: TRIGGERED_NOT_FILLED
COIN: ETH
POSITION: 0.30 ETH
ENTRY: 3000
COVERED: 0.00 ETH
EXPOSURE: 0.30 ETH

REASON: Stop-loss triggered but not filled — 0.30 ETH exposure remains open.
PREVIEW: CLOSE @ 2999.90 (within 500 ppm slippage)

[CLOSE AT MARKET] [KEEP LIMIT]

After CLOSE AT MARKET:
STATE: FLAT_VERIFIED
Position closed on exchange — zero remaining exposure confirmed
```

## The competitive advantage

Existing G2 finance projects (GlanceFi, CryptoGlance, Market Intel G2) show prices and paper portfolios. None verify whether a stop-loss actually protects the position. Open-source competitors like Open Broker Guardian check for the *presence* of a stop order but don't compare remaining order quantity against actual position size. WICK performs **independent exit-state verification**: it proves how much exposure remains, not merely whether a stop order exists.

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 15 (App Router) |
| UI | React 19 + Tailwind CSS (monochrome) |
| Validation | Zod |
| Tests | Vitest (20 unit tests) |
| Exchange API | Hyperliquid testnet (`api.hyperliquid-testnet.xyz`) |
| Display target | Even Realities G2: 576 × 288 monochrome |

## Getting started

```bash
# Install
pnpm install

# Dev mode (uses mock Hyperliquid — deterministic, no credentials needed)
WICK_MOCK=1 pnpm run dev

# Open http://localhost:3000
# Screen shows TRIGGERED_NOT_FILLED → tap CLOSE AT MARKET → shows FLAT_VERIFIED

# Run tests
pnpm run test

# Production build
pnpm run build
```

## Environment variables

| Variable | Purpose | Required |
|----------|---------|----------|
| `WICK_MOCK` | Set to `1` for deterministic mock mode | No (default: real) |
| `HYPERLIQUID_API_URL` | Hyperliquid API base URL | No (default: testnet) |
| `HYPERLIQUID_PRIVATE_KEY` | API private key for signed exchange requests | No (needed for real trading) |
| `HYPERLIQUID_WALLET_ADDRESS` | Wallet address for health checks | No |
| `MAX_SLIPPAGE_PPM` | Max slippage in parts per million (default: 500 = 0.05%) | No |

## G2 display constraints

- 576 × 288 pixels, monochrome (black/white/gray only)
- Single-screen interface — the product IS the screen
- Font: Courier New / monospace
- No colors, no images
- Presented as an active trading-session companion (G2 apps cannot display alerts once the user switches away)

## Testing

20 unit tests cover:
- All 5 exit states (FLAT_VERIFIED, UNPROTECTED, TRIGGERED_NOT_FILLED, UNDER_COVERED, PARTIALLY_EXITED)
- Order categorization (armed, triggered resting, partially filled, filled, cancelled)
- Coverage computation (only armed orders count)
- Execution preview from order book (within/exceeds slippage)
- Triggered-but-unfilled detection

```bash
pnpm run test
```

## Honesty

- **Mock mode is always disclosed** — the screen shows MOCK vs LIVE badge
- **Never trust API response alone** — after any recovery action, WICK re-fetches chain state and re-runs reconciliation before showing FLAT_VERIFIED
- **No real funds, no autonomous risk-taking** — all actions require explicit user confirmation; demo uses Hyperliquid testnet with a trade-only API wallet
- **No fabricated prices** — execution preview uses real order-book data

## Judging criteria alignment

| Criterion | Weight | How WICK addresses it |
|-----------|--------|---------------------------|
| Usefulness on G2 | 30% | Real-time exit-integrity monitoring on the glasses during live trading |
| Read and write | 25% | Reads position/orders/book; writes market-close and cancel orders |
| Technical execution | 20% | Deterministic reconciliation, verified recovery, testnet integration |
| Display and voice UX | 15% | 576×288 monochrome-optimized display; one-tap bounded recovery |
| Business potential and safety | 10% | Prevents silent stop-loss failures; clear trader value |

Read + Write = **55%** of judging weight.

## Repository

Public repository with commit history showing build during the hackathon.

**Demo video:** [Link to be added]

**Submission:** DoraHacks — Crypto & DeFi track
