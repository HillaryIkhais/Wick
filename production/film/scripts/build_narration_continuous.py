#!/usr/bin/env python3
"""
Build public/audio/narration.wav as ONE continuous edge-tts flow
(no per-line gaps, no dead air between cues).
Output: 48 kHz mono 16-bit PCM WAV, exactly 155.0 s.
"""
import asyncio
import os
import subprocess
import sys

import edge_tts

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../film
OUT_DIR = os.path.join(BASE, "public", "audio")
OUT_FILE = os.path.join(OUT_DIR, "narration.wav")

SR = 48000
TOTAL = 155.0
VOICE = "en-US-AriaNeural"
RATE = "-20%"

# One continuous text — commas for breath only, NO periods.
# Target ~140-150 seconds of speech at -20% rate (~320-340 words).
TEXT = (
    "You set a stop loss, you got the alert on your phone, you felt safe, "
    "but your position is still open, you look at your screen and see a stop "
    "order sitting there, you think you are protected, but you are not, "
    "a stop order is not proof that you exited, "
    "on Hyperliquid when a stop triggers it becomes a limit order resting on "
    "the book, it only fills if price comes back to your limit price, "
    "if the market keeps moving against you your stop never fills, "
    "your exposure stays open, your losses keep growing, "
    "the interface says triggered, the exchange says open, you were never "
    "protected, this is the silent failure that costs traders everything, "
    "WICK runs on the Even Realities G2 glasses, "
    "it reads your position and your reduce only exit orders straight from "
    "the exchange, it reconciles them into one definitive state, "
    "no model no guesswork pure integer reconciliation against the live "
    "order book, "
    "the screen shows triggered but not filled, zero point one ETH still "
    "exposed, before anything is sent WICK walks the order book for a "
    "bounded execution preview, "
    "three hundred and thirty three parts per million against a five hundred "
    "limit, so you decide, hold the temple or close at market, "
    "WICK never trades without you, "
    "you tap close at market, the order goes out, and then WICK re reads "
    "the exchange not the API response the exchange itself, "
    "zero exposure flat verified, an API response is not proof, every claim "
    "is confirmed by a second read, a deterministic engine covered by twenty "
    "unit tests, "
    "WICK exit integrity at a glance, testnet and paper trading every mock "
    "disclosed, this is exit integrity, this is WICK, "
    "this is how you prove you actually exited"
)


async def main_async():
    communicate = edge_tts.Communicate(TEXT, VOICE, rate=RATE)
    mp3 = os.path.join(OUT_DIR, "_narration_raw.mp3")
    await communicate.save(mp3)
    return mp3


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    mp3 = asyncio.run(main_async())

    wav_raw = os.path.join(OUT_DIR, "_narration_raw.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", mp3,
         "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", wav_raw],
        check=True,
    )

    dur = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", wav_raw],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    ).stdout.decode().strip()
    dur = float(dur)
    print("raw duration: %.4f s" % dur)

    if dur < TOTAL:
        graph = ("[0:a]apad=pad_dur=%.3f,atrim=duration=%.3f,asetpts=N/SR/TB[out]"
                 % (TOTAL - dur, TOTAL))
    else:
        graph = "[0:a]atrim=duration=%.3f,asetpts=N/SR/TB[out]" % TOTAL

    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav_raw,
         "-filter_complex", graph, "-map", "[out]",
         "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", OUT_FILE],
        check=True,
    )

    dur2 = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", OUT_FILE],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    ).stdout.decode().strip()
    print("final duration: %s s" % dur2)

    for f in (mp3, wav_raw):
        if os.path.exists(f):
            os.remove(f)


if __name__ == "__main__":
    main()
