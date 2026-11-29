#!/usr/bin/env python3
"""
Build public/audio/narration.wav using edge-tts neural voice.
Per-line cues at exact times, but NO trailing periods so edge-tts doesn't
add sentence-final pauses. AriaNeural at +15% for persuasive energy.
Pure local tools, no API key. Output: 48 kHz mono 16-bit PCM WAV, exactly 155.0 s.
"""
import asyncio
import hashlib
import os
import subprocess
import sys

import edge_tts

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../film
WORK = os.path.join(BASE, ".audio_work", "narration")
OUT_DIR = os.path.join(BASE, "public", "audio")
OUT_FILE = os.path.join(OUT_DIR, "narration.wav")

SR = 48000
TOTAL = 155.0
VOICE = "en-US-AriaNeural"   # engaging, persuasive neural voice
RATE = "+15%"                # faster, more energetic
GAP = 0.06                   # breathing room between end of a line and next cue

# start_seconds, text (NO trailing period — prevents edge-tts sentence-pause),
# [shorter fallback texts]
LINES = [
    (0.6,  "Your stop-loss fired", []),
    (3.0,  "Your position is still open", []),
    (6.0,  "A stop order is not proof that you exited", []),
    (10.2, "On Hyperliquid a triggered stop becomes a limit order resting on the book", []),
    (15.4, "If price never comes back it never fills", []),
    (18.8, "The interface says triggered the exchange says open", []),
    (23.0, "You were never protected", []),
    (29.2, "WICK runs on the Even Realities G2", []),
    (33.4, "It reads your position and your reduce-only exit orders straight from the exchange", []),
    (39.0, "And reconciles them into one state", []),
    (43.0, "No model no guesswork", []),
    (47.0, "Pure integer reconciliation against the live order book", []),
    (52.5, "Triggered but not filled zero point one ETH still exposed", []),
    (60.0, "And before anything is sent a bounded execution preview walked from the book", []),
    (70.0, "Three hundred and thirty-three parts per million against a five hundred limit", []),
    (79.5, "So you decide", []),
    (83.0, "Hold the temple Close at market or keep the limit", []),
    (90.0, "WICK never trades without you", []),
    (95.0, "The order goes out", []),
    (100.0, "And then WICK re-reads the exchange not the API response the exchange", []),
    (108.0, "Zero exposure Flat verified", []),
    (121.0, "An API response is not proof", []),
    (126.0, "Every claim is confirmed by a second read", []),
    (130.5, "A deterministic engine covered by twenty unit tests", []),
    (139.0, "WICK Exit integrity at a glance", []),
    (144.0, "Testnet and paper trading Every mock disclosed", []),
]


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def probe_duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", path],
        check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return float(out.stdout.decode().strip())


async def edge_speak(index, text, out_mp3):
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
    await communicate.save(out_mp3)


def edge_to_wav(index, text):
    tag = hashlib.md5(text.encode("utf-8")).hexdigest()[:8]
    mp3 = os.path.join(WORK, "l%02d_%s.mp3" % (index, tag))
    wav = os.path.join(WORK, "l%02d_%s.wav" % (index, tag))
    if os.path.exists(wav) and os.path.getsize(wav) > 1024:
        return wav
    asyncio.run(edge_speak(index, text, mp3))
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3,
         "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", wav])
    return wav


def main():
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)

    results = []
    for i, (start, text, fallbacks) in enumerate(LINES):
        next_start = LINES[i + 1][0] if i + 1 < len(LINES) else TOTAL
        slot = next_start - start
        candidates = [text] + list(fallbacks)
        chosen = None
        dur = None
        used_text = None
        for cand in candidates:
            w = edge_to_wav(i, cand)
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

    # Mix voice lines at exact cue starts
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
    voice_mix = os.path.join(WORK, "voice_mix.wav")
    run(["ffmpeg", "-y", "-loglevel", "error"] + inputs +
        ["-filter_complex", graph, "-map", "[v]", "-ar", "48000", "-ac", "1",
         "-c:a", "pcm_s16le", voice_mix])

    # Makeup gain so voice peaks at about -3.5 dBFS
    vd = subprocess.run(["ffmpeg", "-hide_banner", "-i", voice_mix,
                         "-af", "volumedetect", "-f", "null", "-"],
                        stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    text_out = vd.stderr.decode("utf-8", "replace")
    max_vol = -99.0
    for line in text_out.splitlines():
        if "max_volume:" in line:
            max_vol = float(line.split("max_volume:")[1].split("dB")[0].strip())
    target_max = -3.5
    gain_db = 0.0
    if max_vol > -90.0:
        gain_db = max(-9.0, min(6.0, target_max - max_vol))
    print("voice max_volume=%.2f dB -> makeup gain %.2f dB" % (max_vol, gain_db))

    # Final mix, padded to exactly 155.0 s
    graph = ("[0:a]volume=%.2fdB,aresample=48000,"
             "apad=whole_dur=%.3f,atrim=duration=%.3f,asetpts=N/SR/TB[out]"
             % (gain_db, TOTAL, TOTAL))
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", voice_mix,
         "-filter_complex", graph, "-map", "[out]",
         "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", OUT_FILE])

    # Report
    over = [r for r in results if r["overrun"]]
    print("\nline timings")
    for r in results:
        flag = "  <-- OVERRUN" if r["overrun"] else ""
        print("  [%2d] start=%6.2f dur=%6.3f end=%7.3f slot=%5.2f%s"
              % (r["index"], r["start"], r["duration"], r["end"], r["slot"], flag))
    print("\nfinal: %s" % OUT_FILE)
    print("duration: %.4f s" % probe_duration(OUT_FILE))
    if over:
        print("\nOVERRUN LINES:")
        for r in over:
            print("  [%d] %r" % (r["index"], r["text"]))
    else:
        print("\nOVERRUN LINES: none")


if __name__ == "__main__":
    main()
