// src/components.tsx — the film's component vocabulary

import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COLORS, TYPE } from "./theme";
import { clamp } from "./lib/anim";
import { LINE_HOLD, NARRATION } from "./lib/narration";

/**
 * The glasses display.
 *
 * `src` points at a raw RGBA framebuffer captured from the Even Hub
 * simulator — the actual pixels the G2 panel shows. The PNG keeps its alpha
 * channel, where brightness lives, so it composites over the film ground
 * exactly like the real device: green phosphor on black.
 */
export const G2Display: React.FC<{
  src: string;
  width?: number;
  label?: string;
  style?: React.CSSProperties;
  glow?: number;
}> = ({ src, width = 1152, label, style, glow = 1 }) => {
  const height = Math.round(width / 2);

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        ...style,
      }}
    >
      {/* phosphor bloom */}
      <div
        style={{
          position: "absolute",
          inset: -18,
          background:
            "radial-gradient(ellipse at center, rgba(61,255,154,0.16) 0%, rgba(61,255,154,0.05) 45%, rgba(4,6,10,0) 72%)",
          filter: "blur(26px)",
          opacity: glow,
          pointerEvents: "none",
        }}
      />

      {/* panel */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: COLORS.void,
          border: `1px solid ${COLORS.greenDeep}`,
          boxShadow: `0 0 0 1px rgba(0,0,0,0.9), 0 30px 90px rgba(0,0,0,0.75)`,
          overflow: "hidden",
        }}
      >
        <Img
          src={src}
          style={{
            width: "100%",
            height: "100%",
            imageRendering: "pixelated",
            display: "block",
          }}
        />

        {/* scanlines — a faint texture so the panel reads as a display */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "repeating-linear-gradient(to bottom, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 3px)",
            opacity: 0.5,
            pointerEvents: "none",
          }}
        />

        {/* corner ticks */}
        {[
          { top: 8, left: 8, borderTop: true, borderLeft: true },
          { top: 8, right: 8, borderTop: true, borderRight: true },
          { bottom: 8, left: 8, borderBottom: true, borderLeft: true },
          { bottom: 8, right: 8, borderBottom: true, borderRight: true },
        ].map((tick, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 14,
              height: 14,
              borderTop: tick.borderTop ? `1px solid ${COLORS.greenMid}` : undefined,
              borderBottom: tick.borderBottom ? `1px solid ${COLORS.greenMid}` : undefined,
              borderLeft: tick.borderLeft ? `1px solid ${COLORS.greenMid}` : undefined,
              borderRight: tick.borderRight ? `1px solid ${COLORS.greenMid}` : undefined,
              opacity: 0.75,
            }}
          />
        ))}
      </div>

      {label && (
        <div
          style={{
            position: "absolute",
            top: height + 18,
            left: 0,
            fontFamily: TYPE.mono,
            fontSize: 19,
            letterSpacing: "0.22em",
            color: COLORS.grayDim,
            textTransform: "uppercase",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

/** Small uppercase label — the film's only secondary type style. */
export const Eyebrow: React.FC<{
  children: React.ReactNode;
  color?: string;
  style?: React.CSSProperties;
}> = ({ children, color = COLORS.grayDim, style }) => (
  <div
    style={{
      fontFamily: TYPE.mono,
      fontSize: 21,
      letterSpacing: "0.26em",
      textTransform: "uppercase",
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

/** A statement. Set large, in mono, in one colour. Never mixed. */
export const Statement: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  weight?: number;
  lineHeight?: number;
  style?: React.CSSProperties;
}> = ({
  children,
  size = 96,
  color = COLORS.white,
  weight = 700,
  lineHeight = 1.06,
  style,
}) => (
  <div
    style={{
      fontFamily: TYPE.display,
      fontSize: size,
      lineHeight: `${lineHeight * size}px`,
      fontWeight: weight,
      letterSpacing: "-0.025em",
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

/**
 * Burned-in captions.
 *
 * Judges watch muted, and the narration carries the argument — so the
 * captions are part of the film, not an afterthought. They sit low, in the
 * mono stack, and never overlap the type.
 */
export const CaptionTrack: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;
  const now = frame / fps;

  const active = NARRATION.find(
    (line) => now >= line.at && now < line.at + LINE_HOLD,
  );

  if (!active) return null;

  // fade the caption in and out at the edges of its window
  const opacity = interpolate(
    now,
    [active.at, active.at + 0.18, active.at + LINE_HOLD - 0.35, active.at + LINE_HOLD],
    [0, 1, 1, 0],
    clamp,
  );

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 46,
        display: "flex",
        justifyContent: "center",
        opacity,
      }}
    >
      <div
        style={{
          fontFamily: TYPE.mono,
          fontSize: 27,
          letterSpacing: "0.01em",
          color: COLORS.white,
          backgroundColor: "rgba(4,6,10,0.82)",
          border: `1px solid ${COLORS.line}`,
          padding: "10px 22px",
          maxWidth: 1400,
          textAlign: "center",
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

/** A hairline grid, used at very low opacity to structure the frame. */
export const Grid: React.FC<{ opacity?: number }> = ({ opacity = 0.5 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      backgroundImage: `linear-gradient(to right, ${COLORS.line} 1px, transparent 1px)`,
      backgroundSize: "160px 100%",
      opacity: opacity * 0.25,
      pointerEvents: "none",
    }}
  />
);

/** Bottom-left running label — shows which act of the story we are in. */
export const SceneTag: React.FC<{ label: string }> = ({ label }) => (
  <div
    style={{
      position: "absolute",
      left: 120,
      bottom: 46,
      fontFamily: TYPE.mono,
      fontSize: 19,
      letterSpacing: "0.24em",
      color: COLORS.grayDim,
      textTransform: "uppercase",
    }}
  >
    {label}
  </div>
);
