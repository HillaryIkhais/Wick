// src/lib/narration.ts — the spoken script and its timing
//
// This is the single source of truth for what the film says and when.
// The audio build (scripts/build_narration.py) uses the same start times,
// and the captions are generated from this list, so voice, caption and
// picture can never drift apart.

export interface Line {
  at: number;
  text: string;
  scene: string;
}

export const NARRATION: Line[] = [
  { at: 0.6, scene: "hook", text: "Your stop-loss fired." },
  { at: 3.0, scene: "hook", text: "Your position is still open." },
  {
    at: 6.0,
    scene: "hook",
    text: "A stop order is not proof that you exited.",
  },
  {
    at: 10.2,
    scene: "mechanism",
    text: "On Hyperliquid, a triggered stop becomes a limit order resting on the book.",
  },
  {
    at: 15.4,
    scene: "mechanism",
    text: "If price never comes back to it, it never fills.",
  },
  {
    at: 18.8,
    scene: "mechanism",
    text: "The interface says triggered. The exchange says open.",
  },
  { at: 23.0, scene: "mechanism", text: "You were never protected." },
  { at: 29.2, scene: "reveal", text: "WICK runs on the Even Realities G2." },
  {
    at: 33.4,
    scene: "reveal",
    text: "It reads your position and your reduce-only exit orders straight from the exchange.",
  },
  { at: 39.0, scene: "reveal", text: "And reconciles them into one state." },
  { at: 43.0, scene: "read", text: "No model. No guesswork." },
  {
    at: 47.0,
    scene: "read",
    text: "Pure integer reconciliation against the live order book.",
  },
  {
    at: 52.5,
    scene: "read",
    text: "Triggered but not filled. Zero point one ETH still exposed.",
  },
  {
    at: 60.0,
    scene: "read",
    text: "And before anything is sent, a bounded execution preview, walked from the book.",
  },
  {
    at: 70.0,
    scene: "read",
    text: "Three hundred and thirty-three parts per million, against a five hundred limit.",
  },
  { at: 79.5, scene: "hero", text: "So you decide." },
  {
    at: 83.0,
    scene: "hero",
    text: "Hold the temple. Close at market, or keep the limit.",
  },
  { at: 90.0, scene: "hero", text: "WICK never trades without you." },
  { at: 95.0, scene: "hero", text: "The order goes out." },
  {
    at: 100.0,
    scene: "hero",
    text: "And then WICK re-reads the exchange. Not the API response. The exchange.",
  },
  { at: 108.0, scene: "hero", text: "Zero exposure. Flat verified." },
  { at: 121.0, scene: "proof", text: "An API response is not proof." },
  { at: 126.0, scene: "proof", text: "Every claim is confirmed by a second read." },
  {
    at: 130.5,
    scene: "proof",
    text: "A deterministic engine, covered by twenty unit tests.",
  },
  { at: 139.0, scene: "payoff", text: "WICK. Exit integrity at a glance." },
  {
    at: 144.0,
    scene: "payoff",
    text: "Testnet and paper trading. Every mock disclosed.",
  },
];

/** Rough spoken duration per line, used to place the caption window. */
export const LINE_HOLD = 3.4;
