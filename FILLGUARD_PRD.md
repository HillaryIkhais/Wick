# FILLGUARD — Product Requirements Document

**Project:** FILLGUARD — Hyperliquid testnet stop-loss guard for Even Realities G2
**Hackathon:** Even Realities × TVM Ventures × Daos Hub — Heads Up Hackathon
**Deadline:** November 29, 2026, 19:59 UTC
**Track:** Crypto & DeFi
**Prize target:** $1,250 USDT (1st place, track)

---

## 1. Wedge

**The failure:** Hyperliquid allows traders to attach take-profit and stop-loss orders to an entry order. But when a limit order partially fills and the trader manually cancels the unfilled remainder, Hyperliquid cancels the attached TP/SL orders too. The already-filled position remains open without protection. This behaviour is explicitly documented by Hyperliquid.

**The insight:** The trader believes they're protected. They're not. The gap between "order has stop attached" and "position actually has stop protection" is invisible in standard interfaces.

**Competitive differentiation:** Existing G2 projects (GlanceFi, CryptoGlance, Market Intel G2) show market prices, watchlists, and paper trading. None address the dangerous gap between an executed position and the protection the trader believes exists.

---

## 2. Product

FILLGUARD is a Hyperliquid testnet companion that runs on the Even Realities G2 glasses (576 × 288 monochrome display). It:

1. **Tracks** the actual relationship between an open position and its protective orders
2. **Detects** missing or incorrectly sized reduce-only stop-losses
3. **Reproduces** the partial-fill / manual-cancellation failure
4. **Repairs** with one-tap human approval — creates a replacement position-level stop
5. **Verifies** the new stop actually exists on the exchange before showing PROTECTED

---

## 3. User flow (30-second demo)

1. Trader opens ETH long with attached stop-loss on Hyperliquid testnet
2. Order partially fills; trader cancels the unfilled remainder
3. Hyperliquid cancels the attached stop-loss too (documented behaviour)
4. FILLGUARD detects: position still open, no protective orders
5. G2 displays: **UNPROTECTED — ETH LONG — 0.12 ETH — STOP LOSS: CANCELLED**
6. Trader taps **RE-ARM STOP LOSS**
7. FILLGUARD creates a replacement reduce-only stop for the filled quantity
8. FILLGUARD re-fetches chain state to verify the stop actually exists
9. G2 displays: **PROTECTED — stop verified on exchange**

---

## 4. Non-negotiable requirements

| # | Requirement |
|---|-------------|
| 1 | Hyperliquid testnet integration — real API calls, not simulated-only trading |
| 2 | Actual position, fill, and open-order reconciliation from the exchange |
| 3 | Reproduction of the partial-fill / manual-cancellation failure |
| 4 | Detection of missing or incorrectly sized reduce-only stops |
| 5 | One-tap repair with explicit human approval |
| 6 | Verification after repair — never display PROTECTED based only on successful API response |
| 7 | G2 interface designed around a live trading session, 576 × 288 monochrome |
| 8 | Automated tests: full fills, partial fills, manual cancellation, insufficient margin, stop-order execution |
| 9 | Public repository, README, three-minute demo video |
| 10 | Build during the hackathon; document existing libraries and APIs used |

---

## 5. Definition of done

- [ ] Dev server starts with `pnpm dev`
- [ ] `/api/health` returns `{ ok: true, mode: "mock" }` or `{ ok: true, mode: "real" }`
- [ ] `/api/reconcile` returns detection result for a testnet address
- [ ] `/api/repair` places a stop-loss and verifies it on chain
- [ ] G2 page loads at 576 × 288 monochrome, shows PROTECTED/UNPROTECTED state
- [ ] One-tap repair button works
- [ ] 15+ unit tests pass (`pnpm test`)
- [ ] README with setup instructions and demo video link
- [ ] Public repository with commit history showing build during hackathon
- [ ] Three-minute demo video uploaded and linked

---

## 6. Out of scope (for this hackathon)

- Mainnet trading (testnet only)
- User accounts / multi-user system
- Wallet connection flows (manual address input for demo)
- Price alerts, watchlists, or charting
- Telegram, Gmail, Notion integrations (that was SCOPECHECK, which we withdrew)
- Native mobile app (web-based G2 interface only)

---

## 7. Judging criteria alignment

| Criterion | Weight | How FILLGUARD addresses it |
|-----------|--------|---------------------------|
| Usefulness on G2 | 30% | Real-time stop-loss monitoring on the glasses display during live trading |
| Read and write | 25% | Reads position/fills/orders from Hyperliquid; writes (places) replacement stop-loss orders |
| Technical execution | 20% | Reconciliation engine, verified repair, testnet integration, monochrome UI |
| Display and voice UX | 15% | 576×288 monochrome-optimized display; one-tap voice-capable repair flow |
| Business potential and safety | 10% | Prevents silent loss of stop protection; clear value prop for traders |

Read + Write = 55% of judging. FILLGUARD demonstrates both concretely.

---

## 8. Honesty principles

- **No simulated-only trading:** The gateway supports mock mode for development, but the mode is always surfaced in the UI (LIVE vs MOCK badge). Real testnet integration is the default when credentials are provided.
- **Never trust API response alone:** After placing a stop-loss, FILLGUARD re-fetches chain state to verify the order actually exists before showing PROTECTED.
- **No fabricated prices or commitments:** Stop prices come from the user or current market data, never invented.
- **Document existing libraries:** Next.js, React, Zod, Vitest, Hyperliquid testnet API.
