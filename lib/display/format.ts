// lib/display/format — human-readable rendering of internal fixed-point values
//
// Everything downstream of the gateway is BigInt fixed-point (see SCALE).
// Nothing else in the codebase should divide by hand: the G2 screen, the DOM
// preview and the demo film all read these helpers so they can never disagree.

import { SCALE } from "../protocol/constants";

function abs(v: bigint): bigint {
  return v < 0n ? -v : v;
}

/** Coin size as a decimal string, e.g. "0.100". */
export function formatSz(raw: string | bigint | null | undefined): string {
  if (raw === null || raw === undefined || raw === "") return "0.000";
  const v = typeof raw === "bigint" ? raw : BigInt(raw);
  const neg = v < 0n;
  const a = abs(v);
  const whole = a / SCALE.SZ;
  const milli = ((a % SCALE.SZ) * 1000n) / SCALE.SZ;
  return `${neg ? "-" : ""}${whole}.${milli.toString().padStart(3, "0")}`;
}

/** Price in USD with one decimal, e.g. "3000.0". */
export function formatPx(raw: string | bigint | null | undefined): string {
  if (raw === null || raw === undefined || raw === "") return "0.0";
  const v = typeof raw === "bigint" ? raw : BigInt(raw);
  const neg = v < 0n;
  const a = abs(v);
  const whole = a / SCALE.PX;
  const tenths = ((a % SCALE.PX) * 10n) / SCALE.PX;
  return `${neg ? "-" : ""}${whole}.${tenths}`;
}

/** Price with a thousands separator, for the demo film and judge docs. */
export function formatPxPretty(raw: string | bigint | null | undefined): string {
  const plain = formatPx(raw);
  const [whole, frac] = plain.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${grouped}.${frac ?? "0"}`;
}

/** Slippage in parts-per-million, e.g. "333". Values are already in ppm. */
export function formatPpm(raw: string | bigint | null | undefined): string {
  if (raw === null || raw === undefined || raw === "") return "0";
  const v = typeof raw === "bigint" ? raw : BigInt(raw);
  return v.toString();
}

/** Short, legible label for the G2 576px-wide canvas. */
export function formatSzShort(raw: string | bigint | null | undefined): string {
  const s = formatSz(raw);
  return s.replace(/0+$/, "").replace(/\.$/, "") || "0";
}
