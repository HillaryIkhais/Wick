# Claims and evidence report — WICK demo film

**Claim** ↔ **Evidence** ↔ **Demo treatment** register.

| Claim | Implementation | Evidence | Demo treatment |
|-------|---------------|----------|----------------|
| WICK detects a stop-loss that triggered but never filled | `lib/core/reconciliation.ts` — `detectTriggeredNotFilled`; categorises `triggeredResting` orders as not-armed | Mock order 998: ETH sell, stop $2995 → resting limit $2990, status "triggered", never filled | Hook (0–9s): "Your stop-loss fired. Your position is still open." Read scene (42–78s): real G2 framebuffer shows TRIGGERED_NOT_FILLED |
| WICK shows the definitive exit state | Reconciliation engine: UNPROTECTED / UNDER_COVERED / TRIGGERED_NOT_FILLED / PARTIALLY_EXITED / FLAT_VERIFIED | 20 unit tests, all pass (`pnpm run test`) | Hook + read scenes; state chips at bottom of read scene |
| WICK computes a bounded execution preview from the live order book | `lib/core/detection.ts` — `computeExecutionPreview` walks L2 bid levels vs `remainingExposure` | Mock book mid $3000, 0.2 ETH per bid level; estFillPx $2999, 333 ppm ≤ 500 ppm limit | Read scene: "Bounded preview · 333 / 500 ppm from the book" |
| Every order-changing action requires explicit user confirmation | G2 contextual menu (SDK `menuObject`, itemID 1=CLOSE_AT_MARKET, 2=KEEP_LIMIT); recovery gated behind menu click | Simulator automation: `context_menu` → `click` selects item 1; dev-server log `[WICK-G2] menu item 1 selected` | Hero scene (78–120s): real menu footage, tap → order sent → re-read |
| FLAT_VERIFIED is only shown when the exchange confirms zero exposure | `app/api/recover/route.ts` — re-fetches chain state after action, `confirmFlatVerified` requires positionValue === 0 | Mock market close sets positionValue to 0; re-reconcile returns FLAT_VERIFIED | Hero scene: `footage/g2-flat.png` shows "FLAT_VERIFIED · exchange re-read confirms zero exposure" |
| WICK never trades autonomously | No code path places an order without a user tap; backend only writes on explicit `/api/recover` with `action` | SECURITY.md T7; screen shows "hold tap · you approve every order" | Hook + hero scenes |
| MOCK mode is always disclosed | Header badge `WICK · ETH-PERP · MOCK` on every G2 frame; REAL_VS_MOCKED.md | `process.env.WICK_MOCK === "1"` | Payoff: "Every mock is disclosed on the glass, not in the fine print" |
| Runs on the Even Hub simulator (qualifying footage) | `@evenrealities/even_hub_sdk` v0.0.16; `createStartUpPageContainer` with 7 containers; `menuObject` | Simulator console: `[WICK-G2] READY containers=7 menu=none`; automation: menu open → item 1 click → FLAT_VERIFIED | Read + hero scenes use actual simulator framebuffers |

## What is NOT claimed in the film

- No live mainnet trading — demo uses Hyperliquid testnet mocks; MOCK badge visible throughout
- No real funds at risk — paper-trading writes only
- No autonomous guardian — G2 apps cannot alert after app switch; WICK is an active trading-session companion
- No LLM in the safety loop — deterministic reconciliation only

## Consistency

`REAL_VS_MOCKED.md`, `README.md`, `JUDGES.md`, and the film payoff all state the same mock scope and values (0.1 ETH, stop triggered $2995 → resting $2990, TRIGGERED_NOT_FILLED → FLAT_VERIFIED).
