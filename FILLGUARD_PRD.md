# EXITPROOF — Product Requirements Document

**Project:** EXITPROOF — Hyperliquid testnet exit-integrity companion for Even Realities G2
**Hackathon:** Even Realities × TVM Ventures × Daos Hub — Heads Up Hackathon
**Deadline:** November 29, 2026, 19:59 UTC
**Track:** Crypto & DeFi
**Prize target:** $1,250 USDT (1st place, track)

---

## 1. Wedge

**The failure:** Hyperliquid stop-limit orders can trigger and become resting limit orders without filling. A trader sees a stop-loss order and believes they're protected — but the order may sit unfilled while the position remains exposed. A third-party analysis of 526 stop-limit orders on BTC/ETH/SOL found only 13% filled within one second, and three were still waiting when positions were liquidated.

**Second failure:** If an entry order partially fills and the trader cancels the remainder, Hyperliquid cancels attached TP/SL children too. The filled position remains unprotected.

**The insight:** Trading interfaces can show a protective order while the position remains materially exposed. The gap between "stop exists" and "exit actually protects" is invisible in standard interfaces.

**Competitive differentiation:** Existing G2 finance projects (GlanceFi, CryptoGlance, Market Intel G2, MarketGlimpse) show prices, alerts, and paper portfolios. None verify whether a stop-loss actually protects the position. Open Broker Guardian checks for the *presence* of a stop but doesn't compare remaining order quantity against actual position size. EXITPROOF performs **independent exit-state verification**: it proves how much exposure remains.

---

## 2. Product

EXITPROOF is a live position-integrity companion for Hyperliquid traders on Even Realities G2 (576 × 288 monochrome display). It reconciles four things:

1. The actual position from Hyperliquid testnet
2. The remaining size of reduce-only exit orders
3. The lifecycle state of those orders: armed, triggered, partially filled, cancelled, filled
4. Order-book liquidity vs the trader's slippage limit

It presents one definitive state:

| State | Meaning |
|-------|---------|
| UNPROTECTED | No valid exit covers the exposure |
| UNDER_COVERED | Exit orders cover only part of the position |
| TRIGGERED_NOT_FILLED | Stop activated but exposure remains |
| PARTIALLY_EXITED | Some quantity filled; residual exposure remains |
| FLAT_VERIFIED | Exchange confirms position closed |

No LLM decides safety. Deterministic reconciliation decides.

---

## 3. User flow (30-second demo)

1. Trader has ETH long position with stop-loss on Hyperliquid testnet
2. Market moves past stop limit; stop triggers but doesn't fill
3. EXITPROOF detects: **TRIGGERED_NOT_FILLED — 0.30 ETH exposure remains**
4. G2 displays: position, covered size, remaining exposure, execution preview
5. Trader taps **CLOSE AT MARKET** (or **KEEP LIMIT**)
6. EXITPROOF executes the approved action on Hyperliquid testnet
7. EXITPROOF re-fetches chain state to verify the position is closed
8. G2 displays: **FLAT_VERIFIED**

---

## 4. Non-negotiable requirements

| # | Requirement |
|---|-------------|
| 1 | Correctly calculate actual exposure vs valid exit quantity |
| 2 | Detect triggered-but-unfilled and partially filled exits |
| 3 | Use order-book data to calculate bounded execution preview |
| 4 | Require explicit user confirmation before any order-changing action |
| 5 | Reconcile exchange after action; preserve before/after evidence |
| 6 | Never display FLAT_VERIFIED based only on API response — verify on chain |
| 7 | G2 interface: 576 × 288 monochrome, one screen, immediate readability |
| 8 | Hyperliquid testnet integration — real API calls, mock mode always disclosed |
| 9 | Automated tests for all 5 exit states, execution preview, recovery verification |
| 10 | Public repository, README, three-minute demo video |

---

## 5. Definition of done

- [ ] Dev server starts with `FILLGUARD_MOCK=1 pnpm run dev`
- [ ] `/api/health` returns `{ ok: true, mode: "mock" }`
- [ ] `/api/reconcile` returns exit state for testnet address
- [ ] `/api/recover` executes approved action and verifies on chain
- [ ] G2 page shows all 5 states correctly
- [ ] CLOSE AT MARKET → FLAT_VERIFIED flow works end-to-end
- [ ] KEEP LIMIT preserves exposure without forcing close
- [ ] 20+ unit tests pass (`pnpm test`)
- [ ] Production build passes (`pnpm build`)
- [ ] README with setup and demo video link
- [ ] REAL_VS_MOCKED.md honesty table
- [ ] Public repository with commit history
- [ ] Three-minute demo video

---

## 6. Out of scope

- Mainnet trading (testnet only)
- User accounts / multi-tenancy
- Wallet connection flows (manual address for demo)
- Price alerts, watchlists, charting
- Always-running guardian (G2 can't display alerts after app switch)
- Autonomous risk-taking (every action requires explicit confirmation)

---

## 7. Judging criteria alignment

| Criterion | Weight | How EXITPROOF addresses it |
|-----------|--------|---------------------------|
| Usefulness on G2 | 30% | Real-time exit-integrity monitoring on glasses during live trading |
| Read and write | 25% | Reads position/orders/book; writes market-close/cancel orders |
| Technical execution | 20% | Deterministic reconciliation, verified recovery, testnet integration |
| Display and voice UX | 15% | 576×288 monochrome-optimized display; one-tap bounded recovery |
| Business potential and safety | 10% | Prevents silent stop-loss failures; immediate trader value |

Read + Write = **55%** of judging weight.

---

## 8. Honesty principles

- Mock mode always disclosed (MOCK vs LIVE badge)
- Never trust API response alone — re-fetch and re-reconcile after every action
- No real funds, no autonomous risk-taking
- No fabricated prices — execution preview uses real order-book data
- No LLM decides safety — deterministic code only
