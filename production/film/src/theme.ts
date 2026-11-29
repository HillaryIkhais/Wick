// src/theme.ts — the film's visual system
//
// "Terminal cinematic": the ground is near-black, the phosphor is the G2
// green, and every statement is set in monospace. Nothing is decorative that
// does not carry information.

export const COLORS = {
  void: "#04060A",
  surface: "#0A0E14",
  surfaceHi: "#121822",
  line: "#1E2733",
  green: "#3DFF9A",
  greenMid: "#1FA868",
  greenDeep: "#0B3A26",
  white: "#F2F5F8",
  gray: "#8A94A6",
  grayDim: "#4A5464",
  alert: "#FF4438",
  alertDeep: "#3A1512",
  amber: "#FFB020",
} as const;

export const TYPE = {
  // Monospace stack. Menlo and Monaco ship with macOS; Courier New is the
  // cross-platform fallback. The film never depends on a network font.
  mono: '"Menlo", "Monaco", "Courier New", monospace',
  display: '"Menlo", "Monaco", "Courier New", monospace',
} as const;

export const GRID = {
  margin: 120,
  column: 160,
} as const;

export const FPS = 30;

/** Total runtime in frames: 155 s. */
export const DURATION = 155 * FPS;

/** Scene boundaries, in seconds. Mirrors docs/STORYBOARD.md. */
export const SCENES = {
  hook: { from: 0, to: 9 },
  mechanism: { from: 9, to: 28 },
  reveal: { from: 28, to: 42 },
  read: { from: 42, to: 78 },
  hero: { from: 78, to: 120 },
  proof: { from: 120, to: 138 },
  payoff: { from: 138, to: 155 },
} as const;

export const sec = (s: number) => Math.round(s * FPS);
