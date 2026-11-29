# Creative brief — WICK demo film

**Hackathon / track:** Even Realities × TVM Ventures × Daos Hub — Heads Up 2026,
Crypto & DeFi track. Deadline: Nov 29 2026, 19:59 UTC.
**Product:** WICK — exit-integrity companion for Hyperliquid on Even Realities G2 glasses.
**Target audience:** Hackathon judges scoring five weighted criteria.
**Film duration:** 155 s (2 min 35 s), landscape 1920×1080, H.264.

## Judging strategy

| Criterion | Weight | What judges need to see | Evidence in product | Demo scene |
|-----------|--------|-------------------------|---------------------|------------|
| Read and write | **25%** | A real read (position + exit orders + book) AND a real write (human-approved close), verified on re-read | `/api/reconcile` → `/api/recover` → second `/api/reconcile` | Hero act |
| Usefulness on G2 | **30%** | The actual G2 screen, running in the simulator, one tap away from closing | Even Hub SDK containers on 576×288 | Read act + hero act |
| Technical execution | 20% | Deterministic reconciliation, fixed-point math, SL slippage boundary | `lib/core/reconciliation.ts` (20 tests) | Proof act |
| UX display + voice | 15% | Monochrome canvas, one-tap menu, legible at a glance | `app/page.tsx`, `lib/even-hub/` | All acts |
| Business + safety | 10% | Honesty: MOCK badge visible, paper-trading disclosed, no autonomous trading | `REAL_VS_MOCKED.md`, screen badge | All acts |

## Proposition

A stop-loss is not proof that you exited. WICK reconciles the actual position against its reduce-only
exit orders and delivers one definitive state: UNPROTECTED / UNDER_COVERED / TRIGGERED_NOT_FILLED /
PARTIALLY_EXITED / FLAT_VERIFIED. No LLM decides safety — deterministic reconciliation does.

## Hero moment

The user taps CLOSE AT MARKET on the glasses, WICK sends the reduce-only market order, then
**re-reads the exchange itself** and shows FLAT_VERIFIED only when the exchange confirms zero exposure.
An API response is not proof — every claim is confirmed by a second read.

## Selected direction

Terminal cinematic: near-black ground, phosphor green, monospace (Menlo/Monaco/Courier New), one
statement per scene, slow pushes only where evidence deserves it. No gradients, no particles, no
glassmorphism — the film looks like the G2 product's visual world expanded to cinema.

## Audio

- Narration: local `say` voice Samantha, 155 s, `public/audio/narration.wav`
- Score: original synthesized D-minor electronic minimalism, `public/audio/score.wav`
- SFX: original synthesized tick / click / confirm / sweep / alarm, `public/audio/*.wav`
- Captions: generated from the same script as narration, burned into the film

## Footage policy

Every screen of the WICK interface in the film is an actual framebuffer capture from the Even Hub
simulator (`public/footage/*.png`), composited inside a panel that emulates the G2 display.
Nothing is mocked UI, no generated frames stand in for the product.

## Required deliverables

1. Main judge-facing demo: `out/wick-demo.mp4` (1920×1080, H.264, ≤ 3 min)
2. Editable production project: this directory (`production/film`)
3. Storyboard: this document + `docs/storyboard.md`
4. Style bible: `src/theme.ts`
5. Narration script: `src/lib/narration.ts` (+ `public/audio/AUDIO_MANIFEST.md`)
6. Captions: burned in via `CaptionTrack` component
7. Audio assets + licence statement: `public/audio/`
8. QA report: `docs/QA.md` (after render inspection)
9. Claims and evidence report: `docs/CLAIMS.md` (after render)
10. Short cut: not produced (optional, skipped for deadline)
11. Handoff instructions: this document + `npm run render`
