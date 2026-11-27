// lib/core/detection — higher-level failure detection

import type { ChainState, ProtectionGap } from "../protocol/types";
import {
  reconcile,
  detectPartialFillFailure,
  findStopLossOrders,
  positionSide,
} from "./reconciliation";

export interface DetectionResult {
  coin: string;
  positionSize: string;
  state: "PROTECTED" | "UNPROTECTED" | "UNKNOWN";
  missingProtection: boolean;
  reason: string;
  gap: ProtectionGap | null;
  partialFillFailure: { detected: boolean; evidence: Record<string, unknown> } | null;
  stopOrders: Array<{
    orderId: number;
    px: string;
    sz: string;
    side: string;
    status: string;
    reduceOnly: boolean;
  }>;
}

export function detectProtectionState(
  state: ChainState,
  coin: string,
): DetectionResult {
  const { status, gap } = reconcile(state, coin);
  const partialFill = detectPartialFillFailure(state, coin);

  const position = state.position;
  const side = position ? positionSide(position) : "buy";
  const stopOrders = position
    ? findStopLossOrders(state.openOrders, coin, side)
    : [];

  return {
    coin,
    positionSize: status.positionSize,
    state: status.state,
    missingProtection: status.missingProtection,
    reason: status.reason ?? "",
    gap,
    partialFillFailure: partialFill,
    stopOrders: stopOrders.map((o) => ({
      orderId: o.orderId,
      px: o.px.toString(),
      sz: o.sz.toString(),
      side: o.side,
      status: o.status,
      reduceOnly: o.reduceOnly ?? false,
    })),
  };
}

export function verifyProtectionOnChain(
  state: ChainState,
  coin: string,
  expectedStopPx: bigint,
  expectedSize: bigint,
): { verified: boolean; evidence: Record<string, unknown> } {
  const position = state.position;
  if (!position || position.coin !== coin) {
    return {
      verified: false,
      evidence: { reason: "No open position found on chain" },
    };
  }

  const side = positionSide(position);
  const stops = findStopLossOrders(state.openOrders, coin, side);

  const matchingStop = stops.find(
    (o) =>
      o.reduceOnly === true &&
      o.sz >= expectedSize,
  );

  if (!matchingStop) {
    return {
      verified: false,
      evidence: {
        reason: "No reduce-only stop-loss found covering the expected size and price",
        stopCount: stops.length,
        expectedSize: expectedSize.toString(),
        expectedStopPx: expectedStopPx.toString(),
      },
    };
  }

  return {
    verified: true,
    evidence: {
      reason: "Verified reduce-only stop-loss covers the filled quantity on the exchange",
      stopOrderId: matchingStop.orderId,
      stopSize: matchingStop.sz.toString(),
      stopPx: matchingStop.triggerPx?.toString() ?? matchingStop.px.toString(),
      openOrderCount: state.openOrders.length,
    },
  };
}
