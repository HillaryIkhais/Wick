#!/usr/bin/env python3
"""Original designed SFX for the WICK / FillGuard demo film.

Five short, dry, designed sounds. Pure stdlib synthesis (wave, math, array,
random) -- no samples, no downloads, no third-party material.

  sfx-tick.wav     tiny UI tick (~40 ms)
  sfx-confirm.wav  positive two-tone confirmation chime (~600 ms)
  sfx-alarm.wav    low alarm hit (~700 ms)
  sfx-sweep.wav    transition whoosh / riser (~900 ms)
  sfx-click.wav    soft tactile menu click (~120 ms)
"""

import math
import os
import random
import struct
import wave
from array import array

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../film
OUT_DIR = os.path.join(BASE, "public", "audio")

SR = 48000
RNG = random.Random(7)  # deterministic


def write_wav(path, samples, peak=0.80):
    """Normalise to a target peak and write 16-bit mono PCM."""
    m = max((abs(s) for s in samples), default=0.0)
    g = (peak / m) if m > 0 else 1.0
    frames = bytearray()
    n = len(samples)
    chunk = 32768
    for i in range(0, n, chunk):
        part = samples[i:i + chunk]
        vals = array("h", [int(max(-1.0, min(1.0, v * g)) * 32767.0) for v in part])
        if struct.pack("=H", 1) != struct.pack("<H", 1):
            vals.byteswap()
        frames += vals.tobytes()
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(frames))


def one_pole_lp(data, cutoff):
    a = 1.0 - math.exp(-2.0 * math.pi * cutoff / SR)
    y = 0.0
    for i in range(len(data)):
        y += a * (data[i] - y)
        data[i] = y
    return data


def one_pole_hp(data, cutoff):
    a = 1.0 - math.exp(-2.0 * math.pi * cutoff / SR)
    y = 0.0
    for i in range(len(data)):
        y += a * (data[i] - y)
        data[i] = data[i] - y
    return data


def exp_env(i, n, atk=0.002, dec=0.05):
    """Fast attack, exponential decay envelope."""
    a_n = max(1, int(atk * SR))
    d_n = max(1, int(dec * SR))
    if i < a_n:
        return i / float(a_n)
    k = (i - a_n) / float(d_n)
    return math.exp(-k * 3.0)


def build_tick():
    """Tiny UI tick: 2 short high partials + filtered click, ~40 ms."""
    dur = 0.040
    n = int(dur * SR)
    out = [0.0] * n
    for f, g, dc in ((3150.0, 1.0, 0.006), (4700.0, 0.55, 0.004)):
        ph = 0.0
        w = 2.0 * math.pi * f / SR
        for i in range(n):
            ph += w
            env = exp_env(i, n, atk=0.0004, dec=dc)
            out[i] += math.sin(ph) * env * g
    for i in range(n):
        x = RNG.uniform(-1.0, 1.0)
        out[i] += x * exp_env(i, n, atk=0.0003, dec=0.0025) * 0.35
    one_pole_hp(out, 1800.0)
    one_pole_lp(out, 11000.0)
    return out


def build_confirm():
    """Positive confirmation: bright two-tone chime (D6 -> A6), ~600 ms."""
    dur = 0.600
    n = int(dur * SR)
    out = [0.0] * n
    # first tone at 0, second at +90 ms, both ringing
    for start_s, freq, amp, dec in ((0.0, 1174.66, 1.0, 0.16),
                                    (0.09, 1760.00, 0.85, 0.20)):
        s0 = int(start_s * SR)
        ph = 0.0
        w = 2.0 * math.pi * freq / SR
        ph2 = 0.0
        w2 = 2.0 * math.pi * freq * 2.0 / SR
        for i in range(n - s0):
            ph += w
            ph2 += w2
            env = exp_env(i, n, atk=0.0025, dec=dec)
            out[s0 + i] += (math.sin(ph) + 0.18 * math.sin(ph2)) * env * amp
    # tiny attack transient for definition
    for i in range(n):
        x = RNG.uniform(-1.0, 1.0)
        out[i] += x * exp_env(i, n, atk=0.0004, dec=0.004) * 0.10
    one_pole_hp(out, 400.0)
    one_pole_lp(out, 14000.0)
    return out


def build_alarm():
    """Low alarm hit: detuned low sines + noise transient, ~700 ms."""
    dur = 0.700
    n = int(dur * SR)
    out = [0.0] * n
    for freq, amp, dec in ((78.0, 1.0, 0.22), (81.5, 0.85, 0.22),
                           (156.0, 0.22, 0.10)):
        ph = 0.0
        w = 2.0 * math.pi * freq / SR
        for i in range(n):
            ph += w
            env = exp_env(i, n, atk=0.004, dec=dec)
            out[i] += math.sin(ph) * env * amp
    for i in range(n):
        x = RNG.uniform(-1.0, 1.0)
        out[i] += x * exp_env(i, n, atk=0.001, dec=0.035) * 0.30
    one_pole_lp(out, 2200.0)
    # subtle downward pitch sink on the body
    return out


def build_sweep():
    """Transition whoosh: filtered noise sweeping upward, ~900 ms."""
    dur = 0.900
    n = int(dur * SR)
    out = [0.0] * n
    y = 0.0
    for i in range(n):
        x = RNG.uniform(-1.0, 1.0)
        k = i / float(n)
        fc = 260.0 * (7000.0 / 260.0) ** (k * k)
        a = 1.0 - math.exp(-2.0 * math.pi * fc / SR)
        y += a * (x - y)
        env = math.sin(math.pi * k) ** 1.4
        out[i] = y * env
    # add a soft upward tonal component for the whoosh pitch
    ph = 0.0
    for i in range(n):
        k = i / float(n)
        f = 220.0 * (4.0 ** k)
        ph += 2.0 * math.pi * f / SR
        env = math.sin(math.pi * k) ** 2.0
        out[i] += math.sin(ph) * env * 0.12
    one_pole_lp(out, 12000.0)
    return out


def build_click():
    """Soft tactile menu click: woody filtered impulse, ~120 ms."""
    dur = 0.120
    n = int(dur * SR)
    out = [0.0] * n
    for freq, amp, dec in ((1180.0, 1.0, 0.012), (620.0, 0.45, 0.020)):
        ph = 0.0
        w = 2.0 * math.pi * freq / SR
        for i in range(n):
            ph += w
            env = exp_env(i, n, atk=0.0006, dec=dec)
            out[i] += math.sin(ph) * env * amp
    for i in range(n):
        x = RNG.uniform(-1.0, 1.0)
        out[i] += x * exp_env(i, n, atk=0.0003, dec=0.004) * 0.22
    one_pole_lp(out, 6500.0)
    one_pole_hp(out, 260.0)
    return out


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    jobs = [
        ("sfx-tick.wav", build_tick, 0.72),
        ("sfx-confirm.wav", build_confirm, 0.80),
        ("sfx-alarm.wav", build_alarm, 0.88),
        ("sfx-sweep.wav", build_sweep, 0.74),
        ("sfx-click.wav", build_click, 0.66),
    ]
    for name, fn, peak in jobs:
        path = os.path.join(OUT_DIR, name)
        samples = fn()
        write_wav(path, samples, peak=peak)
        print("wrote %s  (%.3f s)" % (path, len(samples) / float(SR)))


if __name__ == "__main__":
    main()
