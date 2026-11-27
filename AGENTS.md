# AGENTS.md — FILLGUARD

## Project
FILLGUARD — Hyperliquid testnet stop-loss guard for Even Realities G2 hackathon.
Deadline: November 29, 2026, 19:59 UTC.

## Stack
- Next.js 15 (App Router), React 19, TypeScript
- Tailwind CSS (monochrome: black/white/gray only)
- Zod for validation
- Vitest for unit tests
- Hyperliquid testnet API (api.hyperliquid-testnet.xyz)

## Project structure
```
app/              Next.js app (pages + API routes)
app/page.tsx      G2 main screen (576x288 monochrome)
app/api/reconcile/  POST — fetch position/fills/orders, detect protection state
app/api/repair/     POST — place stop-loss, verify on chain
app/api/health/     GET — health check (mock vs real mode)
lib/protocol/     Types, schemas, constants, errors
lib/core/         Pure reconciliation engine + detection
lib/gateway/      Hyperliquid testnet API client (real + mock modes)
```

## Key design principles
1. **Real integration, not simulated:** Mock mode exists for development but is always surfaced in UI (LIVE vs MOCK badge). Real testnet is default when credentials provided.
2. **Never trust API response alone:** After placing a stop-loss, re-fetch chain state to verify the order actually exists before showing PROTECTED.
3. **Pure core:** `lib/core/reconciliation.ts` has no I/O — pure functions over ChainState. All tests target this.
4. **No fabricated prices or commitments:** Stop prices come from user or market data.
5. **Monochrome G2 display:** 576 × 288, black/white/gray only. No colors.

## Commands
```
pnpm install          # Install dependencies
pnpm run dev          # Start dev server (FILLGUARD_MOCK=1 for demo mode)
pnpm run build        # Production build
pnpm run test         # Run unit tests
pnpm run typecheck    # TypeScript check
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
- One screen maximum — the product IS the screen

## Git conventions
- Commit messages: `[area] Imperative sentence describing the behavior change.`
- No AI/co-author trailers
- No force-push on public branches
