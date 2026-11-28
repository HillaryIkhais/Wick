# SECURITY.md — Threat Model

## Trust boundaries

| Boundary | Trusted? | Rationale |
|----------|----------|-----------|
| Hyperliquid testnet API | Partially | Source of truth for position/orders, but API responses are independently re-verified after every action |
| API private key | Trusted (backend only) | Never in the browser app; stored server-side only |
| User confirmation | Required | Every order-changing action requires explicit tap; no autonomous execution |
| Reconciliation engine | Fully trusted | Pure TypeScript, no I/O, 20 unit tests |
| Order book data | Partially | Used for execution preview estimates only; never trusted as ground truth for fills |

## Threats and mitigations

### T1: API response says success but order didn't actually place
**Mitigation:** After every recovery action, EXITPROOF re-fetches chain state and re-runs reconciliation. FLAT_VERIFIED is only shown when the exchange confirms zero remaining exposure.

### T2: Stop-loss triggered but rests unfilled
**Mitigation:** Triggered orders are categorized as `triggeredResting`, not as armed coverage. They do not count toward position protection. The state becomes TRIGGERED_NOT_FILLED.

### T3: Stop order exists but is undersized
**Mitigation:** Coverage is computed from `remainingSz` of armed orders, compared against actual position size. Undersized stops produce UNDER_COVERED or PARTIALLY_EXITED.

### T4: Partial fill leaves residual exposure
**Mitigation:** Partially filled orders count at `remainingSz`, not `origSz`. Residual exposure is tracked explicitly.

### T5: Slippage exceeds trader's limit
**Mitigation:** Execution preview walks the order book and compares estimated slippage against `MAX_SLIPPAGE_PPM`. If exceeded, recommends KEEP LIMIT instead of CLOSE AT MARKET.

### T6: Private key exposed in browser
**Mitigation:** API credentials live only on the backend. The G2 frontend never sees the private key.

### T7: Order-changing action without consent
**Mitigation:** Every write operation (market close, cancel, stop-loss) is gated behind an explicit user confirmation on the G2 screen. No autonomous execution.

### T8: Network timeout mistaken for success
**Mitigation:** All API calls have timeouts. Timeouts are classified as retryable errors, never presented as success.

## What we do NOT do

- No real funds (testnet only)
- No autonomous trading (every action requires explicit user confirmation)
- No wallet connection in the frontend (credentials backend-only)
- No LLM in the safety decision loop (deterministic reconciliation only)
- No claims of always-running protection (G2 can't alert after app switch)
