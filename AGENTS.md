# AGENTS.md — EXITPROOF

## Project
EXITPROOF — Hyperliquid testnet exit-integrity companion for Even Realities G2 hackathon.
Deadline: November 29, 2026, 19:59 UTC.
Track: Crypto & DeFi · Prize target: $1,250 USDT (1st place).

## Core idea
A stop-loss is not proof that you exited. EXITPROOF reconciles the actual position against its reduce-only exit orders and determines one definitive state:
- UNPROTECTED, UNDER_COVERED, TRIGGERED_NOT_FILLED, PARTIALLY_EXITED, FLAT_VERIFIED

No LLM decides safety. Deterministic reconciliation decides.

## Stack
- Next.js 15 (App Router), React 19, TypeScript
- Tailwind CSS (monochrome: black/white/gray only)
- Zod for validation
- Vitest for unit tests (20 tests)
- Hyperliquid testnet API (api.hyperliquid-testnet.xyz)

## Project structure
```
app/              Next.js app (pages + API routes)
app/page.tsx      G2 main screen (576x288 monochrome, 5 states)
app/api/reconcile/  POST — fetch position/fills/orders/book, detect exit state + execution preview
app/api/recover/    POST — execute human-approved recovery, verify on chain
app/api/health/     GET — health check (mock vs real mode)
lib/protocol/     Types, schemas, constants, errors
lib/core/         Pure reconciliation engine + detection (tested)
lib/gateway/      Hyperliquid testnet API client (reads + writes + mock)
```

## Key design principles
1. **Real integration, not simulated:** Mock mode exists for development but is always surfaced in UI (LIVE vs MOCK badge). Real testnet is default when credentials provided.
2. **Never trust API response alone:** After any recovery action, re-fetch chain state and re-run reconciliation before showing FLAT_VERIFIED.
3. **Pure core:** `lib/core/reconciliation.ts` has no I/O — pure functions over ChainState. All tests target this.
4. **No fabricated prices:** Execution preview uses real order-book data.
5. **No autonomous risk-taking:** Every order-changing action requires explicit user confirmation.
6. **Monochrome G2 display:** 576 × 288, black/white/gray only. One screen maximum.
7. **G2 apps cannot display alerts after app switch** — present as active trading-session companion, not always-running guardian.

## Commands
```
pnpm install          # Install dependencies
FILLGUARD_MOCK=1 pnpm run dev   # Start dev server (deterministic demo mode)
pnpm run build        # Production build
pnpm run test         # Run 20 unit tests
```

## Testnet integration
- API: https://api.hyperliquid-testnet.xyz
- Info endpoint: POST /info (no signing needed for reads)
- Exchange endpoint: POST /exchange (requires signed API requests)
- Set `HYPERLIQUID_PRIVATE_KEY` env var for real trading
- Set `FILLGUARD_MOCK=1` for deterministic demo mode

## G2 display constraints
- 576 × 288 pixels, monochrome
- Font: Courier New / monospace
- Colors: black (#000000), white (#ffffff), gray (#666666) only
- One screen — the product IS the screen

## Git conventions
- Commit messages: `[area] Imperative sentence describing the behavior change.`
- No AI/co-author trailers
- No force-push on public branches
