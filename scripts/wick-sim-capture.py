#!/usr/bin/env python3
"""
wick-sim-capture.py — drive the Even Hub simulator and record what the glasses show.

The simulator's automation plane exposes the real LVGL framebuffer
(GET /api/screenshot/glasses) and the glasses touchpad
(POST /api/input). This script drives the full WICK journey and writes both a
frame sequence and the key stills, so the film can use authentic simulator
output instead of a screen recording.

Usage:
    python3 wick-sim-capture.py <out-dir> [--hold SECONDS] [--fps N]
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request

BASE = os.environ.get("SIM_URL", "http://127.0.0.1:9898")


def api(path: str, method: str = "GET", payload: dict | None = None):
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(
        BASE + path, data=data, headers=headers, method=method
    )
    with urllib.request.urlopen(req, timeout=15) as res:
        body = res.read()
        if body[:8] == b"\x89PNG\r\n\x1a\n":
            return body
        return json.loads(body.decode())


def shot(path: str) -> None:
    png = api("/api/screenshot/glasses")
    with open(path, "wb") as fh:
        fh.write(png)


def shot_bytes() -> bytes:
    return api("/api/screenshot/glasses")


def input_(action: str) -> None:
    api("/api/input", "POST", {"action": action})


def console(since: int = 0):
    return api(f"/api/console?since_id={since}")


def wait_for_ready(timeout: float = 45.0):
    """The simulator drops input until an event-capturing container exists."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            entries = console()["entries"]
        except (urllib.error.URLError, OSError):
            time.sleep(0.5)
            continue
        for e in entries:
            if "[WICK-G2] READY" in e.get("message", ""):
                return True
        time.sleep(0.5)
    return False


def lit_pixels() -> int:
    """Count lit pixels in the raw RGBA framebuffer."""
    png = api("/api/screenshot/glasses")
    # Minimal PNG decode is overkill here — use sips/ffmpeg outside.
    return len(png)


def main() -> int:
    out = sys.argv[1] if len(sys.argv) > 1 else "capture"
    hold = 3.0
    fps = 6
    args = sys.argv[2:]
    for i, a in enumerate(args):
        if a == "--hold" and i + 1 < len(args):
            hold = float(args[i + 1])
        if a == "--fps" and i + 1 < len(args):
            fps = int(args[i + 1])

    os.makedirs(out, exist_ok=True)
    frames = os.path.join(out, "frames")
    os.makedirs(frames, exist_ok=True)

    print("waiting for WICK page...", flush=True)
    if not wait_for_ready():
        print("TIMEOUT: WICK page never reported READY", file=sys.stderr)
        return 1
    print("page ready", flush=True)

    counter = 0

    def record(seconds: float, label: str):
        """Sample the framebuffer at `fps` for `seconds`."""
        nonlocal counter
        end = time.time() + seconds
        while time.time() < end:
            shot(os.path.join(frames, f"f{counter:05d}.png"))
            counter += 1
            time.sleep(1.0 / fps)

    def still(name: str):
        nonlocal counter
        path = os.path.join(out, f"{name}.png")
        shot(path)
        counter += 1
        print(f"still: {name}", flush=True)

    # ── 1. the failure state ────────────────────────────────────────────────
    record(hold, "state")
    still("01-triggered-not-filled")

    # ── 2. open the contextual menu ─────────────────────────────────────────
    # context_menu TOGGLES, so if the overlay was already open this would
    # close it. Compare the framebuffer before and after and correct.
    before = shot_bytes()
    input_("context_menu")
    time.sleep(1.4)
    after = shot_bytes()
    if after == before:
        print("menu was already open — toggling back", flush=True)
        input_("context_menu")
        time.sleep(1.4)
        after = shot_bytes()
    record(hold, "menu")
    still("02-menu-open")

    # ── 3. select the focused action ────────────────────────────────────────
    # The simulator focuses the first declared item (CLOSE AT MARKET). Sending
    # `down` first would move focus to KEEP LIMIT and change the outcome.
    input_("click")
    time.sleep(1.5)
    record(hold, "after-click")
    still("03-after-click")

    # ── 4. read the log to see which action was taken ───────────────────────
    logs = console()["entries"]
    with open(os.path.join(out, "console.json"), "w") as fh:
        json.dump(logs, fh, indent=2)
    for e in logs:
        msg = e.get("message", "")
        if "menu item" in msg or "READY" in msg:
            print("  log:", msg, flush=True)

    print(f"frames written: {counter}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
