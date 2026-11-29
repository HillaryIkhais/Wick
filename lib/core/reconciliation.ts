// lib/core/reconciliation — pure exit-integrity engine
//
// Compares the actual open position against its reduce-only exit orders.
// Determines the definitive WICK state: UNPROTECTED, UNDER_COVERED,
// TRIGGERED_NOT_FILLED, PARTIALLY_EXITED, FLAT_VERIFIED.
// No I/O, no network, no time — pure function over ChainState.

import type { ChainState, ExitGap, ExitState } from "../protocol/types";
import { EXIT_STATE, ORDER_LIFECYCLE, SIDE } from "../protocol/constants";

export function positionSide(position: { positionValue: bigint }): "buy" | "sell" {
  return position.positionValue > 0n ? "buy" : "sell";
}

/**
 * Filter reduce-only exit orders for a coin, opposite side to the position.
 */
export function findExitOrders(
  orders: Array<{
    coin: string;
    orderId: number;
    side: string;
    px: bigint;
    sz: bigint;
    status: string;
    reduceOnly?: boolean;
    isTrigger?: boolean;
    triggerPx?: bigint | undefined;
    origSz: bigint;
    remainingSz?: bigint;
  }>,
  coin: string,
  positionSide: "buy" | "sell",
) {
  const exitSide = positionSide === "buy" ? "sell" : "buy";

  return orders.filter(
    (o) =>
      o.coin === coin &&
      o.reduceOnly === true &&
      o.side === exitSide,
  );
}

/**
 * Categorize exit orders by lifecycle state.
 */
export function categorizeExitOrders(
  exitOrders: Array<{
    orderId: number;
    sz: bigint;
    status: string;
    isTrigger?: boolean;
    origSz: bigint;
    remainingSz?: bigint;
  }>,
): {
  armed: typeof exitOrders;
  triggeredResting: typeof exitOrders;
  partiallyFilled: typeof exitOrders;
  filled: typeof exitOrders;
  cancelled: typeof exitOrders;
} {
  const armed: typeof exitOrders = [];
  const triggeredResting: typeof exitOrders = [];
  const partiallyFilled: typeof exitOrders = [];
  const filled: typeof exitOrders = [];
  const cancelled: typeof exitOrders = [];

  for (const o of exitOrders) {
    const remaining = o.remainingSz ?? o.sz;

    if (o.status === ORDER_LIFECYCLE.FILLED) {
      filled.push(o);
    } else if (o.status === ORDER_LIFECYCLE.CANCELLED) {
      cancelled.push(o);
    } else if (o.status === ORDER_LIFECYCLE.TRIGGERED) {
      // Stop triggered, now a resting limit order — may not fill
      triggeredResting.push(o);
    } else if (o.status === "open") {
      if (o.isTrigger === true) {
        // Triggered but resting as open limit
        triggeredResting.push(o);
      } else if (remaining < o.origSz) {
        // Partially filled, still working
        partiallyFilled.push(o);
      } else {
        // Fully armed, waiting to fill
        armed.push(o);
      }
    }
  }

  return { armed, triggeredResting, partiallyFilled, filled, cancelled };
}

/**
 * Compute total coverage from exit orders that will actually execute.
 * Only armed (non-triggered, open) orders count as coverage — triggered
 * resting orders may not fill (the triggered-but-unfilled failure).
 */
export function computeCoverage(
  categorized: ReturnType<typeof categorizeExitOrders>,
): bigint {
  return [
    ...categorized.armed,
    ...categorized.partiallyFilled,
  ].reduce((acc, o) => acc + (o.remainingSz ?? o.sz), 0n);
}

/**
 * Reconcile a position against its exit orders and produce the WICK state.
 * Pure function — no network, no side effects.
 */
export function reconcile(
  state: ChainState,
  coin: string,
): {
  state: ExitState;
  gap: ExitGap | null;
  categorized: ReturnType<typeof categorizeExitOrders>;
  exitOrders: Array<{
    orderId: number;
    side: string;
    px: string;
    sz: string;
    remainingSz: string;
    status: string;
    reduceOnly: boolean;
    isTrigger?: boolean;
    triggerPx?: string;
  }>;
} {
  const position = state.position;

  if (!position || position.coin !== coin) {
    return {
      state: EXIT_STATE.FLAT_VERIFIED,
      gap: null,
      categorized: { armed: [], triggeredResting: [], partiallyFilled: [], filled: [], cancelled: [] },
      exitOrders: [],
    };
  }

  const side = positionSide(position);
  const positionSize =
    position.positionValue > 0n ? position.positionValue : -position.positionValue;

  // No open position → flat
  if (positionSize === 0n) {
    return {
      state: EXIT_STATE.FLAT_VERIFIED,
      gap: null,
      categorized: { armed: [], triggeredResting: [], partiallyFilled: [], filled: [], cancelled: [] },
      exitOrders: [],
    };
  }

  const exitOrdersRaw = findExitOrders(state.openOrders, coin, side);
  const categorized = categorizeExitOrders(exitOrdersRaw);

  // No exit orders at all → unprotected
  if (exitOrdersRaw.length === 0) {
    const gap: ExitGap = {
      coin,
      positionSize,
      totalCoveredSz: 0n,
      remainingExposure: positionSize,
      exitOrderCount: 0,
      reason: "No reduce-only exit orders found on open position",
    };
    return {
      state: EXIT_STATE.UNPROTECTED,
      gap,
      categorized,
      exitOrders: exitOrdersRaw.map(formatExitOrder),
    };
  }

  const totalCoveredSz = computeCoverage(categorized);
  const remainingExposure = positionSize > totalCoveredSz
    ? positionSize - totalCoveredSz
    : 0n;

  const hasTriggeredResting = categorized.triggeredResting.length > 0;
  const hasPartiallyFilled = categorized.partiallyFilled.length > 0;

  // Determine definitive state
  let exitState: ExitState;
  let reason: string;

  if (remainingExposure === 0n && !hasTriggeredResting) {
    // Fully covered by armed orders
    exitState = EXIT_STATE.UNDER_COVERED; // position still open but will be covered
    reason = `Exit orders cover ${totalCoveredSz} of ${positionSize} — position will be reduced on fill`;
  } else if (totalCoveredSz === 0n) {
    // No armed coverage at all
    if (hasTriggeredResting) {
      exitState = EXIT_STATE.TRIGGERED_NOT_FILLED;
      reason = `Stop-loss triggered but not filled — ${positionSize} exposure remains open`;
    } else {
      exitState = EXIT_STATE.UNPROTECTED;
      reason = "No armed exit orders covering the position";
    }
  } else if (remainingExposure > 0n) {
    // Partial coverage
    if (hasTriggeredResting) {
      exitState = EXIT_STATE.PARTIALLY_EXITED;
      reason = `${totalCoveredSz} covered, ${remainingExposure} exposed — plus a triggered stop that may not fill`;
    } else if (hasPartiallyFilled) {
      exitState = EXIT_STATE.PARTIALLY_EXITED;
      reason = `${totalCoveredSz} covered, ${remainingExposure} residual exposure remains`;
    } else {
      exitState = EXIT_STATE.UNDER_COVERED;
      reason = `Exit orders cover ${totalCoveredSz} of ${positionSize} — ${remainingExposure} uncovered`;
    }
  } else {
    // Fully covered numerically but triggered orders exist
    if (hasTriggeredResting) {
      exitState = EXIT_STATE.TRIGGERED_NOT_FILLED;
      reason = `Position numerically covered but ${categorized.triggeredResting.length} triggered stop(s) may not fill`;
    } else {
      exitState = EXIT_STATE.UNDER_COVERED;
      reason = `Exit orders cover ${totalCoveredSz} of ${positionSize}`;
    }
  }

  const gap: ExitGap = {
    coin,
    positionSize,
    totalCoveredSz,
    remainingExposure,
    exitOrderCount: exitOrdersRaw.length,
    reason,
  };

  return {
    state: exitState,
    gap,
    categorized,
    exitOrders: exitOrdersRaw.map(formatExitOrder),
  };
}

function formatExitOrder(
  o: { orderId: number; side: string; px: bigint; sz: bigint; status: string; reduceOnly?: boolean; isTrigger?: boolean; remainingSz?: bigint; triggerPx?: bigint; },
): {
  orderId: number;
  side: string;
  px: string;
  sz: string;
  remainingSz: string;
  status: string;
  reduceOnly: boolean;
  isTrigger?: boolean;
  triggerPx?: string;
} {
  return {
    orderId: o.orderId,
    side: o.side,
    px: o.px.toString(),
    sz: o.sz.toString(),
    remainingSz: (o.remainingSz ?? o.sz).toString(),
    status: o.status,
    reduceOnly: o.reduceOnly ?? false,
    isTrigger: o.isTrigger,
    triggerPx: o.triggerPx?.toString(),
  };
}

/**
 * Detect the triggered-but-unfilled failure on the open position.
 */
export function detectTriggeredNotFilled(
  state: ChainState,
  coin: string,
): { detected: boolean; evidence: Record<string, unknown> } | null {
  const position = state.position;
  if (!position || position.coin !== coin) return null;

  const side = positionSide(position);
  const positionSize =
    position.positionValue > 0n ? position.positionValue : -position.positionValue;

  if (positionSize === 0n) return null;

  const exitOrdersRaw = findExitOrders(state.openOrders, coin, side);
  const categorized = categorizeExitOrders(exitOrdersRaw);

  if (categorized.triggeredResting.length === 0) return null;

  const triggeredSz = categorized.triggeredResting.reduce(
    (acc, o) => acc + (o.remainingSz ?? o.sz),
    0n,
  );

  return {
    detected: true,
    evidence: {
      coin,
      positionSize: positionSize.toString(),
      triggeredOrderCount: categorized.triggeredResting.length,
      triggeredSize: triggeredSz.toString(),
      reason:
        "Stop-loss order(s) triggered and resting as limit orders but not filled. " +
        "The position remains exposed until the resting order fills or is cancelled.",
    },
  };
}
