#!/usr/bin/env python3
"""Original synthesized score for the WICK / FillGuard demo film.

Dark electronic minimalism, D minor, 92 BPM. 155.0 s exactly.
48 kHz mono 16-bit PCM. Pure stdlib (wave, math, array, random).

Everything here is generated from oscillators and envelopes:
no samples, no downloads, no third-party material.
"""

import math
import os
import random
import struct
import wave
from array import array

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # .../film
OUT_DIR = os.path.join(BASE, "public", "audio")
OUT_FILE = os.path.join(OUT_DIR, "score.wav")

SR = 48000
DUR = 155.0
N = int(round(DUR * SR))

BPM = 92.0
BEAT = 60.0 / BPM
EIGHTH = BEAT / 2.0
SIXTEENTH = BEAT / 4.0

# ---------------------------------------------------------------- frequencies
D1 = 36.708
A1 = 55.000
D2 = 73.416
A2 = 110.000
D3 = 146.832
E3 = 164.814
F3 = 174.614
FS3 = 184.997
A3 = 220.000
C4 = 261.626
BB3 = 233.082
D4 = 293.665
F4 = 349.228
A4 = 440.000
C5 = 523.251
BB4 = 466.164
D6 = 1174.659

RNG = random.Random(7)  # seeded: deterministic render

master = array("d", bytes(8 * N))


# ------------------------------------------------------------------ utilities
def smoothstep(x):
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    return x * x * (3.0 - 2.0 * x)


def ramp(t, t0, t1, a=0.0, b=1.0):
    """Smooth ramp from a to b between t0 and t1."""
    if t <= t0:
        return a
    if t >= t1:
        return b
    return a + (b - a) * smoothstep((t - t0) / (t1 - t0))


def note(freq, dur, amp, atk=0.004, dec=0.12, sus=0.6, rel=0.25,
         start=0.0, tri=False, detune=0.0):
    """ADSR sine/triangle voice -> list of float samples."""
    n = int(round(dur * SR))
    out = [0.0] * n
    total = max(n, 1)
    a_n = max(1, int(atk * SR))
    d_n = max(1, int(dec * SR))
    r_n = max(1, int(rel * SR))
    s_n = max(0, total - a_n - d_n - r_n)
    ph = 0.0
    ph2 = 0.0
    w = 2.0 * math.pi * freq / SR
    w2 = 2.0 * math.pi * (freq * (1.0 + detune)) / SR
    for i in range(total):
        if i < a_n:
            env = i / float(a_n)
        elif i < a_n + d_n:
            env = 1.0 + (sus - 1.0) * ((i - a_n) / float(d_n))
        elif i < a_n + d_n + s_n:
            env = sus
        else:
            k = (total - i) / float(r_n)
            env = sus * k
        ph += w
        if ph > 2.0 * math.pi:
            ph -= 2.0 * math.pi
        if tri:
            s = 2.0 * (2.0 * abs(((ph / (2.0 * math.pi)) % 1.0) - 0.5))
        else:
            s = math.sin(ph)
        if detune:
            ph2 += w2
            if ph2 > 2.0 * math.pi:
                ph2 -= 2.0 * math.pi
            s = 0.65 * s + 0.35 * math.sin(ph2)
        out[i] = s * env * amp
    return out


def bell(freq, dur, amp, decay=1.1, attack=0.004, partials=((1.0, 1.0),)):
    """Clean struck-bell voice: sine partials with long exponential release."""
    n = int(round(dur * SR))
    out = [0.0] * n
    a_n = max(1, int(attack * SR))
    phs = [0.0] * len(partials)
    ws = [2.0 * math.pi * (freq * p) / SR for p, _ in partials]
    for i in range(n):
        env = (i / float(a_n)) if i < a_n else 1.0
        env *= math.exp(-(i / float(SR)) / decay)
        acc = 0.0
        for k, (p, g) in enumerate(partials):
            phs[k] += ws[k]
            if phs[k] > 2.0 * math.pi:
                phs[k] -= 2.0 * math.pi
            acc += g * math.sin(phs[k])
        out[i] = acc * env * amp
    return out


def noise_burst(dur, amp, atk=0.001, dec=0.03, hp=0.0, lp=8000.0):
    """Filtered noise transient (hat / click)."""
    n = int(round(dur * SR))
    out = [0.0] * n
    a_n = max(1, int(atk * SR))
    d_n = max(1, int(dec * SR))
    a_hp = 1.0 - math.exp(-2.0 * math.pi * hp / SR) if hp > 0 else 0.0
    a_lp = 1.0 - math.exp(-2.0 * math.pi * lp / SR)
    y = 0.0
    z = 0.0
    for i in range(n):
        x = RNG.uniform(-1.0, 1.0)
        z += a_hp * (x - z) if hp > 0 else x
        y += a_lp * (z - y)
        if i < a_n:
            env = i / float(a_n)
        elif i < a_n + d_n:
            env = math.exp(-(i - a_n) / float(d_n))
        else:
            env = math.exp(-(i - a_n) / float(d_n)) * 0.25
        out[i] = y * env * amp
    return out


def thump(dur, amp, f0=92.0, f1=44.0, atk=0.002, dec=0.10):
    """Short low sine thump with pitch drop."""
    n = int(round(dur * SR))
    out = [0.0] * n
    a_n = max(1, int(atk * SR))
    ph = 0.0
    for i in range(n):
        k = i / float(n)
        f = f0 + (f1 - f0) * k
        ph += 2.0 * math.pi * f / SR
        env = (i / float(a_n)) if i < a_n else 1.0
        env *= math.exp(-(i / float(SR)) / dec)
        out[i] = math.sin(ph) * env * amp
    return out


def riser(dur, amp, f_lo=200.0, f_hi=9000.0, atk=0.35):
    """Rising filtered-noise riser."""
    n = int(round(dur * SR))
    out = [0.0] * n
    y = 0.0
    for i in range(n):
        x = RNG.uniform(-1.0, 1.0)
        k = i / float(n)
        fc = f_lo * (f_hi / f_lo) ** (k * k)
        a = 1.0 - math.exp(-2.0 * math.pi * fc / SR)
        y += a * (x - y)
        env = ramp(i / float(SR), 0.0, dur * atk, 0.0, 1.0)
        env *= (1.0 - ramp(i / float(SR), dur * 0.92, dur, 1.0, 0.0))
        out[i] = y * env * amp
    return out


def lowpass(data, cutoff, sr=SR):
    """One-pole lowpass, in place."""
    a = 1.0 - math.exp(-2.0 * math.pi * cutoff / sr)
    y = 0.0
    for i in range(len(data)):
        y += a * (data[i] - y)
        data[i] = y
    return data


def lowpass_sweep(data, cutoffs, sr=SR):
    """One-pole lowpass whose cutoff follows a per-sample callable/list."""
    y = 0.0
    for i in range(len(data)):
        fc = cutoffs[i] if not callable(cutoffs) else cutoffs(i)
        a = 1.0 - math.exp(-2.0 * math.pi * fc / sr)
        y += a * (data[i] - y)
        data[i] = y
    return data


def highpass(data, cutoff, sr=SR):
    a = 1.0 - math.exp(-2.0 * math.pi * cutoff / sr)
    y = 0.0
    for i in range(len(data)):
        y += a * (data[i] - y)
        data[i] = data[i] - y
    return data


def mix_into(dst, start, data, gain=1.0):
    s = int(round(start * SR))
    n = len(data)
    if s < 0:
        data = data[-s:]
        s = 0
        n = len(data)
    end = min(len(dst), s + n)
    for i in range(end - s):
        dst[s + i] += data[i] * gain


def env_note(freqs, dur, amp, atk, rel, detune=0.004, tri=False):
    """Polyphonic sustained voice used for chord beds."""
    out = [0.0] * int(round(dur * SR))
    for f in freqs:
        v = note(f, dur, 1.0, atk=atk, dec=0.4, sus=0.85, rel=rel, tri=tri,
                 detune=detune)
        for i in range(len(out)):
            out[i] += v[i]
    g = amp / max(1, len(freqs))
    for i in range(len(out)):
        out[i] *= g
    return out


# ------------------------------------------------------------------- sections
def build_drone():
    """D1 drone across the film with section-level automation."""
    t0, t1 = 0.0, 140.0
    n = int(round((t1 - t0) * SR))
    data = [0.0] * n
    ph = 0.0
    w = 2.0 * math.pi * D1 / SR
    for i in range(n):
        t = t0 + i / float(SR)
        # amplitude automation
        if t < 9.0:
            e = ramp(t, 0.0, 6.5, 0.0, 1.0)
        elif t < 27.9:
            e = 1.0
        elif t < 29.2:
            e = ramp(t, 27.9, 29.2, 1.0, 0.82)
        elif t < 108.0:
            e = 0.90
        elif t < 118.0:
            e = ramp(t, 108.0, 118.0, 0.90, 0.16)
        elif t < 120.0:
            e = 0.16
        elif t < 135.0:
            e = ramp(t, 120.0, 123.0, 0.16, 0.30)
        else:
            e = ramp(t, 135.0, 140.0, 0.30, 0.0)
        ph += w
        if ph > 2.0 * math.pi:
            ph -= 2.0 * math.pi
        data[i] = math.sin(ph) * e * 0.115
    lowpass(data, 190.0)
    mix_into(master, 0.0, data)

    # fifth opening for the reveal (28 s) and the hero bed
    fifth = [0.0] * int(round((112.0 - 26.0) * SR))
    ph = 0.0
    w = 2.0 * math.pi * A1 / SR
    for i in range(len(fifth)):
        t = 26.0 + i / float(SR)
        e = ramp(t, 26.0, 29.5, 0.0, 0.55)
        if t > 106.0:
            e *= ramp(t, 106.0, 112.0, 1.0, 0.0)
        ph += w
        if ph > 2.0 * math.pi:
            ph -= 2.0 * math.pi
        fifth[i] = math.sin(ph) * e * 0.075
    lowpass(fifth, 260.0)
    mix_into(master, 26.0, fifth)


def build_hook():
    """0-9 s: near silence, drone only + one distant metallic tick at 6 s."""
    tick = [0.0] * int(round(0.55 * SR))
    freqs = [1880.0, 2790.0, 3910.0, 5240.0]
    gains = [1.0, 0.55, 0.38, 0.22]
    decays = [0.16, 0.11, 0.07, 0.045]
    for f, g, dc in zip(freqs, gains, decays):
        v = bell(f, 0.55, g, decay=dc, attack=0.001)
        for i in range(len(tick)):
            tick[i] += v[i]
    click = noise_burst(0.02, 0.12, atk=0.0005, dec=0.004, hp=2500.0, lp=11000.0)
    for i in range(len(click)):
        tick[i] += click[i]
    lowpass(tick, 7000.0)
    # distant: roll off and sit low in the mix
    for i in range(len(tick)):
        tick[i] *= 0.16
    mix_into(master, 6.0, tick)


def build_mechanism():
    """9-28 s: sparse 8th pulse, descending D-C-Bb-A arp, downward filter sweep."""
    t = 9.0
    end = 28.0
    arp = [D4, C4, BB3, A3]
    idx = 0
    # arp layer rendered as one long buffer so the filter can sweep downward
    arp_len = int(round((end - 9.0) * SR))
    arp_buf = [0.0] * arp_len
    while t < end - 0.05:
        slot = int(round(EIGHTH * SR))
        v = note(arp[idx % 4], EIGHTH * 1.6, 0.085, atk=0.006, dec=0.10,
                 sus=0.35, rel=0.30, tri=True)
        s = int(round((t - 9.0) * SR))
        for i in range(len(v)):
            if s + i < arp_len:
                arp_buf[s + i] += v[i]
        idx += 1
        t += EIGHTH
    lowpass_sweep(arp_buf,
                  lambda i: 2400.0 * (0.16 + 0.84 * (1.0 - i / float(arp_len))) ** 1.6)
    mix_into(master, 9.0, arp_buf)

    # pulse: soft hat on every 8th, low thump on every other 8th
    t = 9.0
    beat_count = 0
    while t < end - 0.02:
        hat = noise_burst(0.055, 0.030, atk=0.001, dec=0.016, hp=3200.0, lp=9000.0)
        mix_into(master, t, hat, 1.0)
        if beat_count % 2 == 0:
            th = thump(0.16, 0.085, f0=88.0, f1=42.0)
            mix_into(master, t, th, 1.0)
        beat_count += 1
        t += EIGHTH


def build_reveal():
    """28-42 s: thinned pulse, high bells at 29 / 33 / 39 s."""
    # pulse thins to quarter notes, fading out
    t = 28.0
    while t < 39.0:
        amp = 0.030 * (1.0 - (t - 28.0) / 12.0)
        hat = noise_burst(0.05, amp, atk=0.001, dec=0.014, hp=3000.0, lp=8500.0)
        mix_into(master, t, hat, 1.0)
        if int((t - 28.0) / EIGHTH) % 4 == 0:
            th = thump(0.18, 0.055, f0=80.0, f1=40.0)
            mix_into(master, t, th, 1.0)
        t += BEAT
    for bt in (29.0, 33.0, 39.0):
        b = bell(D6, 3.6, 0.085, decay=1.25, attack=0.003,
                 partials=((1.0, 1.0), (2.0, 0.16), (3.0, 0.07)))
        mix_into(master, bt, b, 1.0)


def build_read():
    """42-78 s: steady low pulse, restrained mid arp, riser 70-78 s."""
    t = 42.0
    while t < 78.0:
        th = thump(0.17, 0.070, f0=86.0, f1=43.0)
        mix_into(master, t, th, 1.0)
        hat = noise_burst(0.04, 0.016, atk=0.001, dec=0.011, hp=4200.0, lp=10000.0)
        mix_into(master, t + EIGHTH, hat, 1.0)
        t += BEAT
    # mid-register arpeggio with forward movement
    pattern = [D4, F4, A4, C5, A4, F4, BB4, A4]
    t = 42.5
    idx = 0
    while t < 69.0:
        v = note(pattern[idx % len(pattern)], 0.85, 0.055, atk=0.008, dec=0.18,
                 sus=0.30, rel=0.45, tri=True)
        mix_into(master, t, v, 1.0)
        idx += 1
        t += EIGHTH
    # subtle rising riser 70-78
    r = riser(8.0, 0.055, f_lo=180.0, f_hi=8000.0, atk=0.40)
    mix_into(master, 70.0, r, 1.0)


def build_hero():
    """78-120 s: driving 16th pulse, Dm chord swell at 90, accent 95, bell 108."""
    # 16th low pulse
    t = 78.0
    while t < 106.0:
        th = thump(0.11, 0.055, f0=104.0, f1=46.0, dec=0.055)
        mix_into(master, t, th, 1.0)
        t += SIXTEENTH
    # Dm chord (D2/A2/D3/F3) slow swell from 90 s
    chord = env_note([D2, A2, D3, F3], 30.0, 0.20, atk=4.0, rel=7.0, detune=0.003)
    # clear it before 108 so the resolution bell owns the tail
    for i in range(len(chord)):
        t = i / float(SR)
        chord[i] *= ramp(t, 105.0, 110.0, 1.0, 0.0)
    mix_into(master, 90.0, chord, 1.0)
    # clear downbeat accent at 95 s
    acc = thump(0.55, 0.16, f0=150.0, f1=42.0, dec=0.16)
    mix_into(master, 95.0, acc, 1.0)
    acc2 = noise_burst(0.10, 0.05, atk=0.001, dec=0.035, hp=1200.0, lp=6500.0)
    mix_into(master, 95.0, acc2, 1.0)
    acc3 = bell(D6, 1.6, 0.030, decay=0.35, partials=((1.0, 1.0), (2.0, 0.2)))
    mix_into(master, 95.0, acc3, 1.0)
    # bright major-third resolution bell at 108 s (D3 + F#3)
    res = bell(D3, 11.0, 0.160, decay=2.6, attack=0.003,
               partials=((1.0, 1.0), (2.0, 0.12)))
    res2 = bell(FS3, 11.0, 0.120, decay=2.4, attack=0.003,
                partials=((1.0, 1.0), (2.0, 0.10)))
    for i in range(len(res)):
        res[i] += res2[i]
    mix_into(master, 108.0, res, 1.0)
    # soft bed for the 108-120 tail (high pad, quiet)
    pad = env_note([A3, D4], 12.0, 0.022, atk=2.5, rel=5.0, detune=0.005)
    mix_into(master, 108.0, pad, 1.0)


def build_proof():
    """120-138 s: calm low pulse + two-note D/A motif."""
    t = 120.0
    while t < 137.0:
        th = thump(0.19, 0.075, f0=78.0, f1=41.0, dec=0.075)
        mix_into(master, t, th, 1.0)
        t += BEAT
    t = 120.5
    idx = 0
    while t < 137.5:
        f = D3 if idx % 2 == 0 else A3
        v = note(f, 1.15, 0.085, atk=0.02, dec=0.25, sus=0.40, rel=0.55, tri=True)
        mix_into(master, t, v, 1.0)
        idx += 1
        t += 1.30


def build_payoff():
    """138-155 s: sustained Dm add9 chord fading in, slow fade to silence."""
    chord = env_note([D2, A2, E3, F3, A3], 17.0, 0.40, atk=5.0, rel=6.0,
                     detune=0.003)
    n = len(chord)
    for i in range(n):
        t = i / float(SR)
        # fade in over first 6 s, then slow fade to silence at 155
        a = ramp(t, 0.0, 6.0, 0.0, 1.0)
        b = ramp(t, 6.0, 17.0, 1.0, 0.0)
        chord[i] *= a * b
    mix_into(master, 138.0, chord, 1.0)


# --------------------------------------------------------------------- output
def write_wav(path, data):
    frames = bytearray()
    n = len(data)
    chunk = 32768
    for i in range(0, n, chunk):
        part = data[i:i + chunk]
        vals = array("h", [int(max(-1.0, min(1.0, v)) * 32767.0) for v in part])
        if not sys_is_little():
            vals.byteswap()
        frames += vals.tobytes()
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(frames))


def sys_is_little():
    return struct.pack("=H", 1) == struct.pack("<H", 1)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    build_drone()
    build_hook()
    build_mechanism()
    build_reveal()
    build_read()
    build_hero()
    build_proof()
    build_payoff()

    # global fade to exact silence at 155.0 s
    fade = int(round(1.6 * SR))
    for i in range(fade):
        idx = N - fade + i
        if idx >= 0:
            master[idx] *= 1.0 - (i / float(fade))

    # --- level control: RMS target -22 dBFS, peak ceiling -3.2 dBFS --------
    peak = 0.0
    sumsq = 0.0
    for v in master:
        av = abs(v)
        if av > peak:
            peak = av
        sumsq += v * v
    rms = math.sqrt(sumsq / len(master))
    rms_target = 10 ** (-22.0 / 20.0)
    peak_ceiling = 10 ** (-3.2 / 20.0)

    g = rms_target / rms if rms > 0 else 1.0
    for i in range(len(master)):
        master[i] *= g
    peak = max(abs(v) for v in master)
    if peak > peak_ceiling:
        # soft limiter: keeps the character but respects the ceiling
        for i in range(len(master)):
            v = master[i]
            if abs(v) > peak_ceiling * 0.85:
                v = math.tanh(v / (peak_ceiling * 0.85)) * (peak_ceiling * 0.85)
            master[i] = v
        # renormalise RMS after limiting
        peak = max(abs(v) for v in master)
        sumsq = 0.0
        for v in master:
            sumsq += v * v
        rms = math.sqrt(sumsq / len(master))
        g = rms_target / rms if rms > 0 else 1.0
        for i in range(len(master)):
            master[i] *= g
        peak = max(abs(v) for v in master)

    peak = max(abs(v) for v in master)
    sumsq = 0.0
    for v in master:
        sumsq += v * v
    rms = math.sqrt(sumsq / len(master))
    print("score peak %.2f dBFS   rms %.2f dBFS"
          % (20.0 * math.log10(peak + 1e-12), 20.0 * math.log10(rms + 1e-12)))

    write_wav(OUT_FILE, master)
    print("wrote", OUT_FILE)


if __name__ == "__main__":
    main()
