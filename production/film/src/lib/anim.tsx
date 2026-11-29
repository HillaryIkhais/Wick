// src/lib/anim.ts — motion primitives
//
// Every transition in the film comes from this file, so pacing stays
// consistent: things arrive, they do not bounce.

import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
export const EASE_HARD = Easing.bezier(0.85, 0, 0.15, 1);
export const EASE_LINE = Easing.bezier(0.3, 0, 0.2, 1);
export const EASE_CAMERA = Easing.bezier(0.4, 0, 0.3, 1);

export const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

/** A hard editorial wipe: the text is revealed left-to-right with no fade. */
export const Wipe: React.FC<{
  from: number;
  duration?: number;
  delay?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ from, duration = 18, delay = 0, children, style }) => {
  const frame = useCurrentFrame();
  const local = frame - from - delay;
  const progress = interpolate(local, [0, duration], [0, 1], {
    ...clamp,
    easing: EASE_OUT,
  });

  return (
    <div
      style={{
        ...style,
        clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
        transform: `translateX(${(1 - progress) * -18}px)`,
        opacity: progress > 0 ? 1 : 0,
      }}
    >
      {children}
    </div>
  );
};

/** A quiet fade — used for secondary information, never for statements. */
export const FadeIn: React.FC<{
  from: number;
  duration?: number;
  delay?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ from, duration = 20, delay = 0, children, style }) => {
  const frame = useCurrentFrame();
  const local = frame - from - delay;
  const progress = interpolate(local, [0, duration], [0, 1], {
    ...clamp,
    easing: EASE_OUT,
  });

  return (
    <div
      style={{
        ...style,
        opacity: progress,
        transform: `translateY(${(1 - progress) * 14}px)`,
      }}
    >
      {children}
    </div>
  );
};

/** A rule that draws itself from the left. */
export const DrawRule: React.FC<{
  from: number;
  duration?: number;
  width: number;
  color: string;
  thickness?: number;
  style?: React.CSSProperties;
}> = ({ from, duration = 20, width, color, thickness = 2, style }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame - from, [0, duration], [0, width], {
    ...clamp,
    easing: EASE_OUT,
  });

  return (
    <div
      style={{
        height: thickness,
        width: progress,
        backgroundColor: color,
        ...style,
      }}
    />
  );
};

/**
 * A slow camera push. Used sparingly — only where the viewer should feel
 * themselves move closer to the evidence.
 */
export const usePush = (from: number, to: number, scale: number[]) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame, [from * fps, to * fps], scale, {
    ...clamp,
    easing: EASE_IN_OUT,
  });
};

/** Count a number up to its final value — used for the exposure figures. */
export const useCountUp = (
  from: number,
  to: number,
  startFrame: number,
  duration = 30,
  decimals = 3,
) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame - startFrame, [0, duration], [0, 1], {
    ...clamp,
    easing: EASE_OUT,
  });
  const value = from + (to - from) * progress;
  return value.toFixed(decimals);
};
