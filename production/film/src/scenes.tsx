// src/scenes.tsx — the seven acts
//
// Each act has one job. The product is on screen for most of the runtime,
// because the product is the proof.

import React from "react";
import { Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COLORS, GRID, TYPE } from "./theme";
import { CaptionTrack, Eyebrow, G2Display, Grid, SceneTag, Statement } from "./components";
import { DrawRule, EASE_CAMERA, EASE_LINE, FadeIn, Wipe, clamp } from "./lib/anim";

const FOOT = staticFile("footage");

/*───────────────────────────────────────────────────────────────────────────
  1 — HOOK
  The failure, in three lines. No product yet.
───────────────────────────────────────────────────────────────────────────*/
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <>
      <Eyebrow style={{ position: "absolute", left: GRID.margin, top: 92 }}>
        Hyperliquid · ETH-PERP · 0.100 ETH long
      </Eyebrow>

      <div style={{ position: "absolute", left: GRID.margin, top: 330 }}>
        <Wipe from={18}>
          <Statement size={104} color={COLORS.white}>
            YOUR STOP-LOSS FIRED.
          </Statement>
        </Wipe>

        <Wipe from={90}>
          <Statement size={104} color={COLORS.alert}>
            YOUR POSITION IS STILL OPEN.
          </Statement>
        </Wipe>

        <div style={{ marginTop: 44 }}>
          <DrawRule
            from={132}
            duration={22}
            width={1180}
            color={COLORS.alert}
            thickness={3}
          />
        </div>

        <div style={{ marginTop: 46 }}>
          <Wipe from={186}>
            <Statement size={52} color={COLORS.green}>
              A STOP ORDER IS NOT PROOF THAT YOU EXITED.
            </Statement>
          </Wipe>
        </div>
      </div>

      <Sequence from={90}>
        <Audio src={staticFile("audio/sfx-alarm.wav")} />
      </Sequence>
    </>
  );
};

/*───────────────────────────────────────────────────────────────────────────
  2 — MECHANISM
  A schematic of a triggered stop that never fills.
───────────────────────────────────────────────────────────────────────────*/
const PRICE_BOX = { x: 40, y: 40, w: 1040, h: 470 };

export const Mechanism: React.FC = () => {
  const frame = useCurrentFrame();

  const pathLength = 1;
  const draw = interpolate(frame - 276, [0, 150], [0, 1], {
    ...clamp,
    easing: EASE_LINE,
  });

  const notes = [
    { at: 306, text: "Triggered stop becomes\na resting limit order" },
    { at: 462, text: "Price never comes back\nto that limit" },
    { at: 564, text: "No fill.\nExposure unchanged." },
  ];

  return (
    <>
      <Eyebrow style={{ position: "absolute", left: GRID.margin, top: 92 }}>
        The failure mode
      </Eyebrow>

      <div style={{ position: "absolute", left: GRID.margin, top: 300, width: 560 }}>
        {notes.map((note, i) => (
          <FadeIn key={i} from={note.at} duration={22}>
            <div
              style={{
                fontFamily: TYPE.mono,
                fontSize: 38,
                lineHeight: "50px",
                color: i === 2 ? COLORS.alert : COLORS.white,
                whiteSpace: "pre-line",
                marginBottom: 54,
              }}
            >
              {note.text}
            </div>
          </FadeIn>
        ))}
      </div>

      {/* schematic */}
      <div
        style={{
          position: "absolute",
          left: 700,
          top: 190,
          width: PRICE_BOX.w + 80,
          height: PRICE_BOX.h + 150,
        }}
      >
        <Eyebrow color={COLORS.grayDim} style={{ marginBottom: 14 }}>
          Schematic · ETH-PERP price
        </Eyebrow>

        <svg width={PRICE_BOX.w + 80} height={PRICE_BOX.h + 90}>
          {/* grid */}
          {[0, 1, 2, 3, 4].map((i) => (
            <line
              key={i}
              x1={PRICE_BOX.x}
              x2={PRICE_BOX.x + PRICE_BOX.w}
              y1={PRICE_BOX.y + i * (PRICE_BOX.h / 4)}
              y2={PRICE_BOX.y + i * (PRICE_BOX.h / 4)}
              stroke={COLORS.line}
              strokeWidth={1}
            />
          ))}

          {/* trigger level */}
          <g opacity={interpolate(frame - 300, [0, 16], [0, 1], clamp)}>
            <line
              x1={PRICE_BOX.x}
              x2={PRICE_BOX.x + PRICE_BOX.w}
              y1={210}
              y2={210}
              stroke={COLORS.alert}
              strokeWidth={1.5}
              strokeDasharray="10 8"
            />
            <text x={PRICE_BOX.x} y={198} fill={COLORS.alert} fontFamily={TYPE.mono} fontSize={21}>
              TRIGGER $2995
            </text>
          </g>

          {/* resting limit level */}
          <g opacity={interpolate(frame - 430, [0, 16], [0, 1], clamp)}>
            <line
              x1={PRICE_BOX.x}
              x2={PRICE_BOX.x + PRICE_BOX.w}
              y1={280}
              y2={280}
              stroke={COLORS.amber}
              strokeWidth={1.5}
              strokeDasharray="10 8"
            />
            <text x={PRICE_BOX.x} y={268} fill={COLORS.amber} fontFamily={TYPE.mono} fontSize={21}>
              STOP → LIMIT $2990 (resting, unfilled)
            </text>
          </g>

          {/* price path */}
          <path
            d={`M ${PRICE_BOX.x} 60 L 260 120 L 420 210 L 510 285 L 660 340 L 860 400 L ${PRICE_BOX.x + PRICE_BOX.w} 460`}
            fill="none"
            stroke={COLORS.white}
            strokeWidth={3}
            pathLength={pathLength}
            strokeDasharray={pathLength}
            strokeDashoffset={pathLength * (1 - draw)}
          />

          {/* price marker */}
          <g opacity={interpolate(frame - 420, [0, 16], [0, 1], clamp)}>
            <circle cx={PRICE_BOX.x + PRICE_BOX.w} cy={460} r={7} fill={COLORS.white} />
            <text
              x={PRICE_BOX.x + PRICE_BOX.w - 120}
              y={440}
              fill={COLORS.white}
              fontFamily={TYPE.mono}
              fontSize={21}
            >
              $2980
            </text>
          </g>

          {/* the open position */}
          <g opacity={interpolate(frame - 560, [0, 20], [0, 1], clamp)}>
            <path
              d={`M ${PRICE_BOX.x + PRICE_BOX.w - 190} 210 L ${PRICE_BOX.x + PRICE_BOX.w - 190} 460 L ${PRICE_BOX.x + PRICE_BOX.w} 460`}
              fill="none"
              stroke={COLORS.alert}
              strokeWidth={2.5}
            />
            <text
              x={PRICE_BOX.x + PRICE_BOX.w - 430}
              y={430}
              fill={COLORS.alert}
              fontFamily={TYPE.mono}
              fontSize={22}
              fontWeight={700}
            >
              POSITION STILL OPEN
            </text>
            <text
              x={PRICE_BOX.x + PRICE_BOX.w - 430}
              y={458}
              fill={COLORS.alert}
              fontFamily={TYPE.mono}
              fontSize={22}
            >
              0.100 ETH exposed
            </text>
          </g>
        </svg>
      </div>

      <FadeIn from={690} duration={22}>
        <div
          style={{
            position: "absolute",
            left: GRID.margin,
            bottom: 150,
            fontFamily: TYPE.mono,
            fontSize: 44,
            color: COLORS.white,
            letterSpacing: "-0.01em",
          }}
        >
          You were never protected.
        </div>
      </FadeIn>

      <Sequence from={276}>
        <Audio src={staticFile("audio/sfx-sweep.wav")} />
      </Sequence>
    </>
  );
};

/*───────────────────────────────────────────────────────────────────────────
  3 — REVEAL
───────────────────────────────────────────────────────────────────────────*/
export const Reveal: React.FC = () => (
  <>
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 34,
      }}
    >
      <Wipe from={860}>
        <div
          style={{
            fontFamily: TYPE.display,
            fontSize: 210,
            fontWeight: 700,
            letterSpacing: "0.06em",
            color: COLORS.white,
            padding: "0 60px",
            border: `2px solid ${COLORS.greenMid}`,
            lineHeight: "1.12",
          }}
        >
          WICK
        </div>
      </Wipe>

      <FadeIn from={960}>
        <Eyebrow color={COLORS.green}>Exit integrity for Hyperliquid</Eyebrow>
      </FadeIn>

      <FadeIn from={1040}>
        <div
          style={{
            fontFamily: TYPE.mono,
            fontSize: 38,
            color: COLORS.gray,
            textAlign: "center",
            lineHeight: "56px",
          }}
        >
          Reads the position. Reads the exit orders. States the truth.
        </div>
      </FadeIn>

      <FadeIn from={1140}>
        <Eyebrow color={COLORS.grayDim}>Even Realities G2 · Heads Up 2026</Eyebrow>
      </FadeIn>
    </div>

    <Sequence from={860}>
      <Audio src={staticFile("audio/sfx-confirm.wav")} />
    </Sequence>
  </>
);

/*───────────────────────────────────────────────────────────────────────────
  4 — READ
  The real simulator framebuffer, with the reconciliation explained.
───────────────────────────────────────────────────────────────────────────*/
const STATES = [
  "UNPROTECTED",
  "UNDER_COVERED",
  "TRIGGERED_NOT_FILLED",
  "PARTIALLY_EXITED",
  "FLAT_VERIFIED",
];

export const Read: React.FC = () => {
  const frame = useCurrentFrame();

  const push = interpolate(frame - 1260, [0, 1080], [1, 1.045], {
    ...clamp,
    easing: EASE_CAMERA,
  });

  const callouts = [
    { at: 1320, label: "Reconciled state", sub: "position vs exit orders" },
    { at: 1500, label: "Uncovered exposure", sub: "0.100 ETH still open" },
    { at: 1650, label: "Exit-order lifecycle", sub: "triggered · armed · filled" },
    { at: 1830, label: "Bounded preview", sub: "333 / 500 ppm from the book" },
  ];

  return (
    <>
      <Eyebrow style={{ position: "absolute", left: GRID.margin, top: 92 }}>
        Read · running in the Even Hub simulator
      </Eyebrow>

      <div
        style={{
          position: "absolute",
          left: GRID.margin,
          top: 176,
          transform: `scale(${push})`,
          transformOrigin: "left top",
        }}
      >
        <G2Display
          src={`${FOOT}/g2-state.png`}
          width={1080}
          label="Even Hub simulator · G2 framebuffer · 576 × 288"
        />
      </div>

      {/* callouts */}
      <div style={{ position: "absolute", left: 1300, top: 230, width: 500 }}>
        {callouts.map((c, i) => (
          <FadeIn key={i} from={c.at} duration={20}>
            <div
              style={{
                display: "flex",
                gap: 18,
                alignItems: "flex-start",
                marginBottom: 44,
              }}
            >
              <div
                style={{
                  width: 12,
                  height: 12,
                  marginTop: 8,
                  backgroundColor: COLORS.green,
                  flex: "0 0 auto",
                }}
              />
              <div>
                <div
                  style={{
                    fontFamily: TYPE.mono,
                    fontSize: 30,
                    color: COLORS.white,
                    letterSpacing: "-0.01em",
                  }}
                >
                  {c.label}
                </div>
                <div
                  style={{
                    fontFamily: TYPE.mono,
                    fontSize: 22,
                    color: COLORS.grayDim,
                    marginTop: 8,
                  }}
                >
                  {c.sub}
                </div>
              </div>
            </div>
          </FadeIn>
        ))}
      </div>

      {/* the five states */}
      <FadeIn from={2100} duration={24}>
        <div
          style={{
            position: "absolute",
            left: GRID.margin,
            bottom: 150,
            display: "flex",
            gap: 26,
            alignItems: "center",
          }}
        >
          <Eyebrow color={COLORS.grayDim}>Five states</Eyebrow>
          {STATES.map((s) => (
            <div
              key={s}
              style={{
                fontFamily: TYPE.mono,
                fontSize: 21,
                letterSpacing: "0.06em",
                color:
                  s === "TRIGGERED_NOT_FILLED" ? COLORS.green : COLORS.grayDim,
                border: `1px solid ${
                  s === "TRIGGERED_NOT_FILLED" ? COLORS.greenMid : COLORS.line
                }`,
                padding: "8px 14px",
              }}
            >
              {s}
            </div>
          ))}
        </div>
      </FadeIn>

      <Sequence from={1320}>
        <Audio src={staticFile("audio/sfx-tick.wav")} />
      </Sequence>
    </>
  );
};

/*───────────────────────────────────────────────────────────────────────────
  5 — HERO
  Hold the temple. Close at market. The exchange is re-read.
───────────────────────────────────────────────────────────────────────────*/
export const Hero: React.FC = () => {
  const frame = useCurrentFrame();

  const showMenu = frame >= 2700 && frame < 3000;
  const showFlat = frame >= 3240;

  const flash = interpolate(
    frame,
    [2700, 2712, 2724, 2856, 2868, 2880, 3240, 3252, 3264],
    [0, 0.5, 0, 0, 0.6, 0, 0, 0.9, 0],
    clamp,
  );

  const orderTag = interpolate(frame - 2856, [0, 26, 54], [0, 1, 0], clamp);
  const orderX = interpolate(frame - 2856, [0, 54], [0, 260], clamp);

  return (
    <>
      <Eyebrow style={{ position: "absolute", left: GRID.margin, top: 92 }}>
        Write · one tap, human approved
      </Eyebrow>

      <div style={{ position: "absolute", left: GRID.margin, top: 176 }}>
        {showFlat ? (
          <G2Display
            src={`${FOOT}/g2-flat.png`}
            width={1080}
            label="Even Hub simulator · re-read confirms zero exposure"
            glow={1.3}
          />
        ) : showMenu ? (
          <G2Display
            src={`${FOOT}/g2-menu.png`}
            width={1080}
            label="Even Hub simulator · G2 contextual menu"
          />
        ) : (
          <G2Display
            src={`${FOOT}/g2-state.png`}
            width={1080}
            label="Even Hub simulator · G2 framebuffer · 576 × 288"
          />
        )}

        {/* click flash */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: COLORS.green,
            opacity: flash,
            mixBlendMode: "screen",
          }}
        />

        {/* order leaving */}
        <div
          style={{
            position: "absolute",
            left: 1080,
            top: 250,
            opacity: orderTag,
            transform: `translateX(${orderX}px)`,
            fontFamily: TYPE.mono,
            fontSize: 30,
            color: COLORS.green,
            whiteSpace: "nowrap",
          }}
        >
          → reduce-only order sent
        </div>
      </div>

      {/* right rail */}
      <div style={{ position: "absolute", left: 1300, top: 230, width: 500 }}>
        {frame < 2700 && (
          <FadeIn from={2490} duration={20}>
            <div style={{ fontFamily: TYPE.mono, fontSize: 30, color: COLORS.white }}>
              Hold the temple
            </div>
            <div
              style={{
                fontFamily: TYPE.mono,
                fontSize: 22,
                color: COLORS.grayDim,
                marginTop: 10,
                lineHeight: "34px",
              }}
            >
              The glasses raise the contextual menu.
              <br />
              You pick. WICK never picks for you.
            </div>
          </FadeIn>
        )}

        {showMenu && (
          <FadeIn from={2700} duration={18}>
            <div
              style={{
                fontFamily: TYPE.mono,
                fontSize: 28,
                color: COLORS.green,
                lineHeight: "44px",
              }}
            >
              CLOSE AT MARKET
              <br />
              <span style={{ color: COLORS.grayDim, fontSize: 20 }}>
                itemID 1 · fills ~$2999 · 333/500 ppm
              </span>
              <br />
              <br />
              <span style={{ color: COLORS.gray }}>KEEP LIMIT</span>
              <br />
              <span style={{ color: COLORS.grayDim, fontSize: 20 }}>
                itemID 2 · keep the exposure
              </span>
            </div>
          </FadeIn>
        )}

        {frame >= 3000 && frame < 3240 && (
          <FadeIn from={3000} duration={18}>
            <div style={{ fontFamily: TYPE.mono, fontSize: 30, color: COLORS.white }}>
              Re-read the exchange
            </div>
            <div
              style={{
                fontFamily: TYPE.mono,
                fontSize: 22,
                color: COLORS.grayDim,
                marginTop: 10,
                lineHeight: "34px",
              }}
            >
              Not the order response.
              <br />
              The exchange state, fetched again.
            </div>
          </FadeIn>
        )}

        {showFlat && (
          <FadeIn from={3240} duration={18}>
            <div style={{ fontFamily: TYPE.mono, fontSize: 34, color: COLORS.green }}>
              FLAT VERIFIED
            </div>
            <div
              style={{
                fontFamily: TYPE.mono,
                fontSize: 22,
                color: COLORS.grayDim,
                marginTop: 10,
                lineHeight: "34px",
              }}
            >
              Position 0.000 ETH.
              <br />
              Exposure 0.000 ETH.
              <br />
              Verified on re-read, not on trust.
            </div>
          </FadeIn>
        )}
      </div>

      {frame >= 2700 && frame < 3240 && (
        <FadeIn from={2700} duration={24}>
          <div
            style={{
              position: "absolute",
              left: GRID.margin,
              bottom: 150,
              fontFamily: TYPE.mono,
              fontSize: 40,
              color: COLORS.white,
            }}
          >
            WICK never trades without you.
          </div>
        </FadeIn>
      )}

      <Sequence from={2856}>
        <Audio src={staticFile("audio/sfx-click.wav")} />
      </Sequence>
      <Sequence from={3240}>
        <Audio src={staticFile("audio/sfx-confirm.wav")} />
      </Sequence>
    </>
  );
};

/*───────────────────────────────────────────────────────────────────────────
  6 — PROOF
───────────────────────────────────────────────────────────────────────────*/
export const Proof: React.FC = () => {
  const frame = useCurrentFrame();

  const evidence = [
    "20 / 20 unit tests · pure reconciliation engine",
    "Even Hub SDK 0.0.16 · 7 containers · contextual menu",
    "Fixed-point integers · no float math",
    "Hyperliquid testnet reads · decimal wire format normalised",
    "Paper-trading writes · MOCK badge always on screen",
  ];

  const steps = ["ACTION", "RE-READ", "STATE"];

  return (
    <>
      <Eyebrow style={{ position: "absolute", left: GRID.margin, top: 92 }}>
        Proof
      </Eyebrow>

      <div style={{ position: "absolute", left: GRID.margin, top: 230, width: 820 }}>
        <Wipe from={3610}>
          <Statement size={76} color={COLORS.white}>
            AN API RESPONSE
            <br />
            IS NOT PROOF.
          </Statement>
        </Wipe>

        <div style={{ marginTop: 70, display: "flex", gap: 26, alignItems: "center" }}>
          {steps.map((step, i) => (
            <React.Fragment key={step}>
              <FadeIn from={3720 + i * 60} duration={18}>
                <div
                  style={{
                    border: `1px solid ${COLORS.greenMid}`,
                    padding: "20px 26px",
                    fontFamily: TYPE.mono,
                    fontSize: 26,
                    letterSpacing: "0.12em",
                    color: COLORS.green,
                  }}
                >
                  {step}
                </div>
              </FadeIn>
              {i < steps.length - 1 && (
                <FadeIn from={3740 + i * 60} duration={14}>
                  <div style={{ fontFamily: TYPE.mono, fontSize: 30, color: COLORS.grayDim }}>
                    →
                  </div>
                </FadeIn>
              )}
            </React.Fragment>
          ))}
        </div>

        <FadeIn from={3900} duration={20}>
          <div
            style={{
              marginTop: 54,
              fontFamily: TYPE.mono,
              fontSize: 26,
              color: COLORS.gray,
              lineHeight: "40px",
              maxWidth: 760,
            }}
          >
            FLAT_VERIFIED is only shown when a second read of the exchange
            confirms zero exposure.
          </div>
        </FadeIn>
      </div>

      {/* evidence */}
      <div style={{ position: "absolute", left: 1060, top: 240, width: 740 }}>
        {evidence.map((item, i) => (
          <React.Fragment key={item}>
          <Sequence from={3810 + i * 42}>
            <Audio src={staticFile("audio/sfx-tick.wav")} />
          </Sequence>
          <FadeIn from={3810 + i * 42} duration={18}>
            <div
              style={{
                display: "flex",
                gap: 18,
                alignItems: "baseline",
                marginBottom: 30,
                borderBottom: `1px solid ${COLORS.line}`,
                paddingBottom: 22,
              }}
            >
              <span style={{ fontFamily: TYPE.mono, fontSize: 22, color: COLORS.green }}>
                ✓
              </span>
              <span
                style={{
                  fontFamily: TYPE.mono,
                  fontSize: 24,
                  color: COLORS.white,
                  lineHeight: "36px",
                }}
              >
                {item}
              </span>
            </div>
          </FadeIn>
          </React.Fragment>
        ))}
      </div>
    </>
  );
};

/*───────────────────────────────────────────────────────────────────────────
  7 — PAYOFF
───────────────────────────────────────────────────────────────────────────*/
export const Payoff: React.FC = () => (
  <>
    <div
      style={{
        position: "absolute",
        left: GRID.margin,
        top: 250,
        width: 1680,
      }}
    >
      <Wipe from={4145}>
        <Statement size={88} color={COLORS.white}>
          A STOP-LOSS IS NOT PROOF
          <br />
          THAT YOU EXITED.
        </Statement>
      </Wipe>

      <div style={{ marginTop: 52 }}>
        <Wipe from={4290}>
          <Statement size={88} color={COLORS.green}>
            WICK PROVES IT. ON YOUR GLASSES.
          </Statement>
        </Wipe>
      </div>

      <FadeIn from={4380} duration={20}>
        <div style={{ marginTop: 56, width: 900 }}>
          <DrawRule from={4380} duration={26} width={900} color={COLORS.line} />
          <div
            style={{
              fontFamily: TYPE.mono,
              fontSize: 22,
              color: COLORS.amber,
              lineHeight: "36px",
              marginTop: 22,
              letterSpacing: "0.04em",
            }}
          >
            DEMO SCOPE · HYPERLIQUID TESTNET READS + PAPER-TRADING WRITES
            <br />
            EVERY MOCK IS DISCLOSED ON THE GLASS, NOT IN THE FINE PRINT
          </div>
        </div>
      </FadeIn>
    </div>

    <FadeIn from={4500} duration={24}>
      <div
        style={{
          position: "absolute",
          left: GRID.margin,
          bottom: 150,
          display: "flex",
          alignItems: "baseline",
          gap: 28,
        }}
      >
        <div
          style={{
            fontFamily: TYPE.display,
            fontSize: 64,
            fontWeight: 700,
            letterSpacing: "0.06em",
            color: COLORS.white,
          }}
        >
          WICK
        </div>
        <div style={{ fontFamily: TYPE.mono, fontSize: 24, color: COLORS.grayDim }}>
          Even Realities G2 · Heads Up hackathon · Crypto & DeFi track
        </div>
      </div>
    </FadeIn>

    <Sequence from={4290}>
      <Audio src={staticFile("audio/sfx-confirm.wav")} />
    </Sequence>
  </>
);
