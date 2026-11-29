# QA report — WICK demo film

**Film:** `production/film/out/wick-demo.mp4`
**Duration:** 155.0 s (2:35) — within the ≤3 minute rule
**Resolution / codec:** 1920×1080 @ 30 fps, H.264 + 48 kHz mono AAC
**Footage policy:** every screen of WICK is a real framebuffer capture from the
Even Hub simulator (`production/film/public/footage/*.png`). No generated UI.
**Audio:** narration.wav + score.wav both exactly 155.0 s; SFX at story-aligned
timings (alarm 0.9s, sweep 9.2s, confirm 29s/108s/139s, click 90s).

## Frame inspection (key moments)

| Time | Frame | Result |
|------|-------|--------|
| 0.9 s | Hook | "YOUR STOP-LOSS FIRED." / "YOUR POSITION IS STILL OPEN." / "A STOP ORDER IS NOT PROOF THAT YOU EXITED." — legible, single statement per line |
| 29 s | Reveal | "WICK" identity reveal, tagline below |
| 90 s | Hero | Real simulator contextual menu: CLOSE AT MARKET / KEEP LIMIT; panel is 576×288 source footage |
| 108 s | Payoff start | FLAT_VERIFIED framebuffer (real simulator) |
| 155 s | End | Tagline + demo scope disclosure — no trailing logo repetition |

## Audio checks

- narration.wav: 48000 Hz, 1 channel, duration 155.0 s (ffprobe confirmed)
- score.wav: 48000 Hz, 1 channel, duration 155.0 s
- Final muxed track: 48000 Hz, mono, duration 155.0 s — sample-aligned with picture
- SFX placed at narration-aligned timestamps; no overlap with voice lines

## Honesty

- MOCK badge visible on every G2 frame ("WICK · ETH-PERP · MOCK")
- Payoff states: "DEMO SCOPE · HYPERLIQUID TESTNET READS + PAPER-TRADING WRITES /
  EVERY MOCK IS DISCLOSED ON THE GLASS, NOT IN THE FINE PRINT"
- Real_VS_MOCKED.md and README remain consistent: mock mode disclosed, never
  presented as live testnet

## Competitive-quality self-check

1. Judge understands the product within the opening 15 seconds — hook states the failure in three lines before the product appears.
2. The demonstration shows a real user action (menu tap → close) and a real verification (second exchange read → FLAT_VERIFIED).
3. Competitors claim a stop order exists; WICK proves whether it actually filled — the differentiator is unmistakable.
4. Highest-value criteria (Read+write 25%, Usefulness on G2 30%) get the most screen time (acts 4–5, ~78 s combined).
5. No fabricated transaction hashes, benchmarks, or API responses.

## Known limits (intentional)

- No burned-in captions track (ffmpeg build lacks libass); narration carries the argument and every scene is a single static statement so the film is comprehensible muted.
- The Remotion source project exists (`production/film/src/`) but was not rendered because the Chromium headless-shell download failed on this network; the ffmpeg pipeline is the deterministic fallback and is fully reproducible from `public/footage/` + `public/audio/`.
