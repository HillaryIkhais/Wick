// src/Film.tsx — the composition
//
// Scenes are not wrapped in <Sequence> on purpose: the scene components work
// in absolute frame numbers, which keeps the narration timings, the SFX
// markers and the storyboard talking to each other.

import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { COLORS, DURATION, FPS, sec } from "./theme";
import { CaptionTrack, Grid } from "./components";
import { Hook, Mechanism, Proof, Payoff, Read, Reveal } from "./scenes";
import { Hero } from "./scenes";

const CHAPTERS = [
  { from: 0, label: "The failure" },
  { from: sec(9), label: "Why stops don't fill" },
  { from: sec(28), label: "WICK" },
  { from: sec(42), label: "Read" },
  { from: sec(78), label: "Write" },
  { from: sec(120), label: "Proof" },
  { from: sec(138), label: "Exit integrity" },
];

const ChapterTag: React.FC = () => {
  const frame = useCurrentFrame();
  const current = [...CHAPTERS].reverse().find((c) => frame >= c.from);
  if (!current) return null;

  return (
    <div
      style={{
        position: "absolute",
        right: 120,
        top: 92,
        display: "flex",
        alignItems: "center",
        gap: 16,
        fontFamily: '"Menlo", "Monaco", "Courier New", monospace',
        fontSize: 21,
        letterSpacing: "0.26em",
        textTransform: "uppercase",
        color: COLORS.grayDim,
      }}
    >
      <span style={{ color: COLORS.greenMid }}>WICK</span>
      <span style={{ opacity: 0.5 }}>/</span>
      <span>{current.label}</span>
    </div>
  );
};

export const Film: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.void }}>
      <Grid />

      {frame < sec(9) && <Hook />}
      {frame >= sec(9) && frame < sec(28) && <Mechanism />}
      {frame >= sec(28) && frame < sec(42) && <Reveal />}
      {frame >= sec(42) && frame < sec(78) && <Read />}
      {frame >= sec(78) && frame < sec(120) && <Hero />}
      {frame >= sec(120) && frame < sec(138) && <Proof />}
      {frame >= sec(138) && <Payoff />}

      <ChapterTag />
      <CaptionTrack />

      <Audio src={staticFile("audio/narration.wav")} />
      <Audio src={staticFile("audio/score.wav")} volume={0.42} />
    </AbsoluteFill>
  );
};

export const FILM_FPS = FPS;
export const FILM_DURATION = DURATION;
