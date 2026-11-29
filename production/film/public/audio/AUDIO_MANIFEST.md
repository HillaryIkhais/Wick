# AUDIO_MANIFEST.md — WICK demo film audio

All audio is original, locally synthesized, and licence-free. No third-party samples,
no paid generation, no cloud services.

## Files

| File | Duration | Purpose |
|------|----------|---------|
| `narration.wav` | 155.000 s | Full spoken narration — one voice, one take |
| `score.wav` | 155.000 s | Original synthesized score, D minor, ~92 BPM |
| `sfx-tick.wav` | 0.040 s | UI micro-tick for callout appearance |
| `sfx-click.wav` | 0.120 s | Tactile menu click (tap → selection) |
| `sfx-confirm.wav` | 0.600 s | Positive confirmation chime (reveal, verified) |
| `sfx-sweep.wav` | 0.900 s | Transition riser/whoosh |
| `sfx-alarm.wav` | 0.700 s | Low alarm hit for the hook |

## Format

48 kHz, mono, 16-bit PCM WAV for every file. Mastered so narration sits around
-22 dBFS RMS with peaks under -1 dBFS; score peaks under -3 dBFS; SFX peaks under -3 dBFS.

## Build scripts

- `scripts/build_narration.py` — runs local `say -v Samantha`, measures each line with ffprobe,
  places each line at its exact start time via ffmpeg adelay/amix, pads to 155.0 s.
- `scripts/build_score.py` — pure-stdlib additive synthesis: sine/triangle oscillators, ADSR
  envelopes, seeded one-pole lowpass, deterministic (random.seed(7)).
- `scripts/build_sfx.py` — pure-stdlib transient synthesis for the five SFX.

## Licence statement

Narration voice: Apple `Samantha` (system voice, local, no network).
Music and SFX: original works created for this film; no third-party samples, no stock audio,
no attribution required.

## Timing

Narration and score are both exactly 155.0 s so the mix is sample-aligned with the 155 s
film composition. Captions are generated from the same start times as the narration lines
in `src/lib/narration.ts`, so voice, caption, and picture cannot drift apart.
