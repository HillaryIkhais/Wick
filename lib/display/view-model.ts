// lib/display/view-model — turns reconciliation output into display copy
//
// One source of truth for what the G2 screen says. The DOM preview, the
// glasses renderer and the demo film all read this, so the wording can never
// drift between what the product claims and what it shows.

import type { ExitState } from "../protocol/types";
import { formatPpm, formatPx, formatSz } from "./format";

export interface WickExitOrder {
  orderId: number;
  side: string;
  px: string;
  sz: string;
  remainingSz: string;
  status: string;
  reduceOnly: boolean;
  isTrigger?: boolean;
  triggerPx?: string;
}

export interface WickReconcile {
  state: ExitState;
  coin: string;
  entryPx?: string;
  leverage?: number;
  gap: {
    positionSize: string;
    totalCoveredSz: string;
    remainingExposure: string;
    exitOrderCount: number;
    reason: string;
  } | null;
  exitOrders?: WickExitOrder[];
  executionPreview?: {
    recommendedAction: "close_at_market" | "keep_limit";
    estFillPx: string;
    estSlippage: string;
    estSlippagePpm?: string;
    maxSlippage: string;
    withinSlippage: boolean;
  } | null;
  mockMode?: boolean;
}

export interface G2ViewModel {
  exitState: ExitState;
  header: string;
  hero: string;
  story: string;
  position: string;
  coverage: string;
  orders: string;
  footer: string;
  /** The constant safety principle shown under the footer line. */
  principle: string;
  /** False once there is nothing left to protect — the menu is withdrawn. */
  actionable: boolean;
}

function countOrders(orders: WickExitOrder[]) {
  const triggered = orders.filter(
    (o) => o.status === "triggered" || (o.status === "open" && o.isTrigger),
  ).length;
  const filled = orders.filter((o) => o.status === "filled").length;
  const cancelled = orders.filter((o) => o.status === "cancelled").length;
  const armed = orders.filter(
    (o) => o.status === "open" && !o.isTrigger,
  ).length;
  return { triggered, filled, cancelled, armed, total: orders.length };
}

export function buildViewModel(r: WickReconcile): G2ViewModel {
  const coin = r.coin || "ETH";
  const mode = r.mockMode ? "MOCK" : "TESTNET";
  const header = `WICK · ${coin}-PERP · ${mode}`;

  const orders = r.exitOrders ?? [];
  const c = countOrders(orders);

  const positionSize = r.gap?.positionSize ?? "0";
  const covered = r.gap?.totalCoveredSz ?? "0";
  const exposed = r.gap?.remainingExposure ?? "0";
  const entryPx = r.entryPx ?? "0";

  const position = `POS ${formatSz(positionSize)} ETH · ENTRY $${formatPx(entryPx)}`;
  const coverage = `COVERED ${formatSz(covered)} · EXPOSED ${formatSz(exposed)} ETH`;

  // One line carries the exit-order lifecycle and the bounded execution
  // preview — both are evidence, and the canvas only has room for one row.
  const preview = r.executionPreview;
  const ordersLine = preview
    ? `EXIT ${c.total} · ${c.triggered} trig · ${c.armed} armed · fill $${formatPx(preview.estFillPx)} · ${formatPpm(preview.estSlippagePpm ?? "0")}/${formatPpm(preview.maxSlippage)} ppm`
    : `EXIT ${c.total} · ${c.triggered} trig · ${c.armed} armed · no executable liquidity`;

  const trig = orders.find((o) => o.status === "triggered" || (o.status === "open" && o.isTrigger));

  let hero: string;
  let story: string;
  let footer: string;
  let actionable = true;

  switch (r.state) {
    case "UNPROTECTED":
      hero = "UNPROTECTED";
      story = "no reduce-only exit order on this position";
      footer = "hold tap · you approve every order";
      break;
    case "UNDER_COVERED":
      hero = "UNDER_COVERED";
      story = `armed exits cover ${formatSz(covered)} of ${formatSz(positionSize)} ETH`;
      footer = "hold tap · you approve every order";
      break;
    case "TRIGGERED_NOT_FILLED": {
      hero = "TRIGGERED_NOT_FILLED";
      const fired = trig?.triggerPx ? `fired $${formatPx(trig.triggerPx)}` : "stop fired";
      const resting = trig ? `resting $${formatPx(trig.px)}` : "resting";
      story = `${fired} → ${resting} · never filled`;
      footer = "hold tap · you approve every order";
      break;
    }
    case "PARTIALLY_EXITED":
      hero = "PARTIALLY_EXITED";
      story = `${formatSz(covered)} covered · ${formatSz(exposed)} still exposed`;
      footer = "hold tap · you approve every order";
      break;
    case "FLAT_VERIFIED":
    default:
      hero = "FLAT_VERIFIED";
      story = "exchange re-read confirms zero exposure";
      footer = "verified on re-read · not on trust";
      actionable = false;
      break;
  }

  return {
    exitState: r.state,
    header,
    hero,
    story,
    position,
    coverage,
    orders: ordersLine,
    footer,
    principle: "WICK never trades without you",
    actionable,
  };
}

/** View model for the brief window before the first exchange read lands. */
export function bootViewModel(mockMode: boolean): G2ViewModel {
  return {
    exitState: "UNPROTECTED",
    header: `WICK · ETH-PERP · ${mockMode ? "MOCK" : "TESTNET"}`,
    hero: "RECONCILING",
    story: "reading exchange state…",
    position: "POS — · ENTRY —",
    coverage: "COVERED — · EXPOSED — ETH",
    orders: "EXIT — · reading orders",
    footer: "read-only until you approve",
    principle: "WICK never trades without you",
    actionable: false,
  };
}
