# Storyboard — WICK demo film

Runtime target: 155 s (2:35). One statement per scene. Product on screen most of the runtime.
Scenes map 1:1 to `src/scenes.tsx` acts and `src/lib/narration.ts` lines.

| # | Time | Narrative purpose | Footage | Graphics | Camera | Audio | Proof | Judge criterion |
|---|------|-------------------|---------|----------|--------|-------|-------|-----------------|
| 1 | 0–9 | Hook: the failure, fast | None | "YOUR STOP-LOSS FIRED." / "YOUR POSITION IS STILL OPEN." / "A STOP ORDER IS NOT PROOF THAT YOU EXITED." | Static, wipe reveals | sfx-alarm at 0.9s | None | Read+write (problem) |
| 2 | 9–28 | Mechanism: why a triggered stop never fills | None | Price schematic: trigger level $2995, resting limit $2990, price path, exposed position | Slow push-in on schematic | sfx-sweep at 9.2s | Schematic logic | Technical execution |
| 3 | 28–42 | Product reveal | None | "WICK", subtitle, tagline | Centered scale | sfx-confirm at 29s | None | Usefulness on G2 |
| 4 | 42–78 | Read: real G2 screen | `footage/g2-state.png` (TRIGGERED_NOT_FILLED) | Four callouts, five-state chips | Slow camera push (1×→1.045×) | sfx-tick per callout | Real simulator framebuffer | Read+write, UX |
| 5 | 78–120 | Hero: tap → send → re-read → verified | `footage/g2-menu.png` then `footage/g2-flat.png` | Contextual menu labels, order tag, FLAT_VERIFIED | Static | sfx-click 90s, sfx-confirm 108s | Simulator menu click → real re-read → zero exposure | Read+write (25%), usefulness |
| 6 | 120–138 | Proof: API response ≠ proof | None | Evidence bullets, ACTION→RE-READ→STATE chain | Static | sfx-tick per bullet | 20 tests pass, SDK v0.0.16 | Technical execution |
| 7 | 138–155 | Payoff: tagline + demo scope | None | "A STOP-LOSS IS NOT PROOF THAT YOU EXITED." / "WICK PROVES IT. ON YOUR GLASSES." | Static | sfx-confirm at 139s | MOCK badge disclosure throughout | Business + safety |

## Caption placement

Captions are generated from `src/lib/narration.ts` (same start times as narration) and burned into
every scene via `CaptionTrack`. They sit bottom-center and never cover the product.

## Key frames for QA

- 150 s final frame — the payoff must land decisively; no trailing logo repetition.
- 90 s — menu selection, the write.
- 108 s — FLAT_VERIFIED framebuffer, the proof.
- 300 s (~10 s) — hook lines land before any product appears.
