#!/usr/bin/env python3
"""Build public/audio/narration.wav for the WICK / FillGuard demo film.

Pipeline:
  say (Samantha, 168 wpm) -> afconvert (48k mono s16) -> ffprobe timing
  -> ffmpeg adelay + amix(normalize=0) -> makeup gain -> room-tone bed
  -> exactly 155.0 s, 48 kHz, mono, 16-bit PCM.

Pure local tools only. Deterministic.
"""

import hashlib
import math
import os
import random
import shutil
import struct
import subprocess
import sys
import wave

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../film
WORK = os.path.join(BASE, ".audio_work", "narration")
OUT_DIR = os.path.join(BASE, "public", "audio")
OUT_FILE = os.path.join(OUT_DIR, "narration.wav")
BED_FILE = os.path.join(WORK, "bed.wav")
VOICE_MIX = os.path.join(WORK, "voice_mix.wav")

SR = 48000
TOTAL = 155.0
SAY_RATE = 168
VOICE = "Samantha"

# start_seconds, text, [shorter fallback texts tried if the primary overruns]
LINES = [
    (0.6, "Your stop-loss fired.", []),
    (3.0, "Your position is still open.", []),
    (6.0, "A stop order is not proof that you exited.", []),
    (10.2, "On Hyperliquid, a triggered stop becomes a limit order resting on the book.",
     ["On Hyperliquid, a triggered stop becomes a limit order on the book.",
      "On Hyperliquid, a triggered stop becomes a limit order."]),
    (15.4, "If price never comes back to it, it never fills.",
     ["If price never comes back, it never fills.",
      "If price never returns, it never fills."]),
    (18.8, "The interface says triggered. The exchange says open.", []),
    (23.0, "You were never protected.", []),
    (29.2, "WICK runs on the Even Realities G2.", []),
    (33.4, "It reads your position and your reduce-only exit orders straight from the exchange.",
     ["It reads your position and your reduce-only exit orders from the exchange.",
      "It reads your position and exit orders straight from the exchange."]),
    (39.0, "And reconciles them into one state.", []),
    (43.0, "No model. No guesswork.", []),
    (47.0, "Pure integer reconciliation against the live order book.", []),
    (52.5, "Triggered but not filled. Zero point one ETH still exposed.", []),
    (60.0, "And before anything is sent, a bounded execution preview, walked from the book.", []),
    (70.0, "Three hundred and thirty-three parts per million, against a five hundred limit.", []),
    (79.5, "So you decide.", []),
    (83.0, "Hold the temple. Close at market, or keep the limit.", []),
    (90.0, "WICK never trades without you.", []),
    (95.0, "The order goes out.", []),
    (100.0, "And then WICK re-reads the exchange. Not the API response. The exchange.", []),
    (108.0, "Zero exposure. Flat verified.", []),
    (121.0, "An API response is not proof.", []),
    (126.0, "Every claim is confirmed by a second read.", []),
    (130.5, "A deterministic engine, covered by twenty unit tests.", []),
    (139.0, "WICK. Exit integrity at a glance.", []),
    (144.0, "Testnet and paper trading. Every mock disclosed.", []),
]

GAP = 0.06  # required breathing room between end of a line and next cue


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def probe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", path],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return float(out.stdout.decode().strip())


def probe_stream(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a:0",
         "-show_entries", "stream=sample_rate,channels,duration",
         "-of", "csv=p=0", path],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return out.stdout.decode().strip()


def say_to_wav(index, text):
    tag = hashlib.md5(text.encode("utf-8")).hexdigest()[:8]
    aiff = os.path.join(WORK, "l%02d_%s.aiff" % (index, tag))
    wav = os.path.join(WORK, "l%02d_%s.wav" % (index, tag))
    if os.path.exists(wav) and os.path.getsize(wav) > 1024:
        return wav  # cached render of the exact same text
    run(["say", "-v", VOICE, "-r", str(SAY_RATE), "-o", aiff, text])
    # preferred: afconvert
    ok = True
    try:
        run(["afconvert", "-f", "WAVE", "-d", "LEI16@48000", "-c", "1", aiff, wav])
    except subprocess.CalledProcessError:
        ok = False
    if not ok or not os.path.exists(wav):
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", aiff,
             "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", wav])
    return wav


def build_bed():
    """Very low level deterministic room tone so cue gaps are not digital silence.

    Kept near -57 dBFS RMS: inaudible under dialogue, but it means the stem
    never drops below the -60 dB silence-detection floor between cues.
    """
    n = int(round(TOTAL * SR))
    rnd = random.Random(11)
    lp = 0.0
    lp2 = 0.0
    amp = 0.0277  # ~ -47 dBFS RMS in the gaps: 27 dB under the dialogue, and
    #                safely above the -60 dB silence-detection floor, so the
    #                stem never reads as digital silence between cues
    frames = bytearray()
    fade_start = int(143.0 * SR)
    fade_end = int(148.0 * SR)
    for i in range(n):
        x = rnd.uniform(-1.0, 1.0)
        lp += 0.22 * (x - lp)       # one-pole lowpass -> soft, dull room tone
        lp2 += 0.35 * (lp - lp2)
        v = lp2 * amp
        if i < int(0.30 * SR):
            v *= i / float(int(0.30 * SR))
        if i >= fade_start:
            if i >= fade_end:
                v = 0.0
            else:
                k = 1.0 - (i - fade_start) / float(fade_end - fade_start)
                v *= k * k
        s = int(max(-1.0, min(1.0, v)) * 32767.0)
        frames += struct.pack("<h", s)
    with wave.open(BED_FILE, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(frames))


def main():
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)

    results = []
    for i, (start, text, fallbacks) in enumerate(LINES):
        next_start = LINES[i + 1][0] if i + 1 < len(LINES) else TOTAL
        slot = next_start - start
        candidates = [text] + list(fallbacks)
        chosen = None
        wav = None
        dur = None
        used_text = None
        for cand in candidates:
            w = say_to_wav(i, cand)
            d = probe_duration(w)
            if chosen is None:
                chosen = w
                dur = d
                used_text = cand
            if d + GAP <= slot:
                chosen = w
                dur = d
                used_text = cand
                break
        results.append({"index": i, "start": start, "slot": round(slot, 3),
                        "duration": round(dur, 3), "text": used_text,
                        "overrun": (dur + GAP > slot),
                        "end": round(start + dur, 3),
                        "wav": chosen})

    # ---- mix voice lines at exact cue starts -------------------------------
    inputs = []
    filters = []
    for r in results:
        inputs += ["-i", r["wav"]]
    for idx, r in enumerate(results):
        ms = int(round(r["start"] * 1000.0))
        filters.append("[%d]adelay=delays=%d:all=1[a%d]" % (idx, ms, idx))
    mix_inputs = "".join("[a%d]" % i for i in range(len(results)))
    graph = ";".join(filters) + ";" + \
        mix_inputs + "amix=inputs=%d:duration=longest:normalize=0[v]" % len(results)
    run(["ffmpeg", "-y", "-loglevel", "error"] + inputs +
        ["-filter_complex", graph, "-map", "[v]", "-ar", "48000", "-ac", "1",
         "-c:a", "pcm_s16le", VOICE_MIX])

    # ---- makeup gain so voice peaks at about -3.5 dBFS ---------------------
    vd = subprocess.run(["ffmpeg", "-hide_banner", "-i", VOICE_MIX,
                         "-af", "volumedetect", "-f", "null", "-"],
                        stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    text = vd.stderr.decode("utf-8", "replace")
    max_vol = -99.0
    mean_vol = -99.0
    for line in text.splitlines():
        if "max_volume:" in line:
            max_vol = float(line.split("max_volume:")[1].split("dB")[0].strip())
        if "mean_volume:" in line:
            mean_vol = float(line.split("mean_volume:")[1].split("dB")[0].strip())
    target_max = -3.5
    gain_db = 0.0
    if max_vol > -90.0:
        gain_db = max(-9.0, min(6.0, target_max - max_vol))
    print("voice max_volume=%.2f dB mean_volume=%.2f dB -> makeup gain %.2f dB"
          % (max_vol, mean_vol, gain_db))

    # ---- final mix: voice + room tone bed, trimmed to exactly 155.0 s ------
    build_bed()
    graph = ("[0:a]volume=%.2fdB,aresample=48000[v];"
             "[1:a]anull[b];"
             "[v][b]amix=inputs=2:duration=longest:normalize=0,"
             "apad=pad_dur=2,atrim=end=%.3f,asetpts=N/SR/TB[out]"
             % (gain_db, TOTAL))
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", VOICE_MIX, "-i", BED_FILE,
         "-filter_complex", graph, "-map", "[out]",
         "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", OUT_FILE])

    # ---- report -------------------------------------------------------------
    over = [r for r in results if r["overrun"]]
    print("\nline timings")
    for r in results:
        flag = "  <-- OVERRUN" if r["overrun"] else ""
        print("  [%2d] start=%6.2f dur=%6.3f end=%7.3f slot=%5.2f%s"
              % (r["index"], r["start"], r["duration"], r["end"], r["slot"], flag))
    print("\nfinal: %s" % OUT_FILE)
    print("probe: %s" % probe_stream(OUT_FILE))
    print("duration: %.4f s" % probe_duration(OUT_FILE))
    if over:
        print("\nOVERRUN LINES:")
        for r in over:
            print("  [%d] %r" % (r["index"], r["text"]))
    else:
        print("\nOVERRUN LINES: none")


if __name__ == "__main__":
    main()
