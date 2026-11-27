// lib/core/reconciliation — pure reconciliation engine
//
// Compares the actual open position against its protective orders.
// No I/O, no network, no time — pure function over ChainState.

import type { ChainState, ProtectionGap } from "../protocol/types";
import { ORDER_STATUS, PROTECTION_STATE } from "../protocol/constants";

export function computeFilledSize(
  fills: Array<{ coin: string; side: string; sz: bigint }>,
  coin: string,
  side: "buy" | "sell",
): bigint {
  return fills
    .filter((f) => f.coin === coin && f.side === side)
    .reduce((acc, f) => acc + f.sz, 0n);
}

export function positionSide(position: { positionValue: bigint }): "buy" | "sell" {
  return position.positionValue > 0n ? "buy" : "sell";
}

export function findStopLossOrders(
  orders: Array<{
    coin: string;
    reduceOnly?: boolean;
    side: string;
    isTrigger?: boolean;
    triggerPx?: bigint | undefined;
    px: bigint;
    status: string;
    orderId: number;
    sz: bigint;
  }>,
  coin: string,
  positionSide: "buy" | "sell",
) {
  const stopSide = positionSide === "buy" ? "sell" : "buy";

  return orders.filter(
    (o) =>
      o.coin === coin &&
      o.reduceOnly === true &&
      o.side === stopSide &&
      (o.isTrigger === true || o.triggerPx !== undefined) &&
      o.status === ORDER_STATUS.OPEN,
  );
}

export function findOpenOrdersForCoin(
  orders: Array<{ coin: string; status: string }>,
  coin: string,
) {
  return orders.filter((o) => o.coin === coin && o.status === ORDER_STATUS.OPEN);
}

export function reconcile(
  state: ChainState,
  coin: string,
): { status: any; gap: ProtectionGap | null } {
  const position = state.position;

  if (!position || position.coin !== coin) {
    const status = {
      coin,
      state: PROTECTION_STATE.UNKNOWN,
      positionSize: "0",
      entryPx: "0",
      missingProtection: false,
      reason: "No open position",
    };
    return { status, gap: null };
  }

  const side = positionSide(position);
  const positionSize =
    position.positionValue > 0n ? position.positionValue : -position.positionValue;

  const stopOrders = findStopLossOrders(state.openOrders, coin, side);

  if (stopOrders.length === 0) {
    const gap: ProtectionGap = {
      coin,
      positionSize,
      hasStop: false,
      stopSize: null,
      stopPx: null,
      stopOrderId: null,
      isReduceOnly: null,
      gapSize: positionSize,
      reason: "No stop-loss order found on open position",
    };
    const status = {
      coin,
      state: PROTECTION_STATE.UNPROTECTED,
      positionSize: positionSize.toString(),
      entryPx: position.entryPx.toString(),
      stopPx: undefined,
      stopOrderId: undefined,
      stopSize: undefined,
      isReduceOnly: undefined,
      missingProtection: true,
      reason: gap.reason,
    };
    return { status, gap };
  }

  const totalStopSize = stopOrders.reduce((acc, o) => acc + o.sz, 0n);
  const bestStopPx = stopOrders.reduce<bigint | null>((acc, o) => {
    const px = o.triggerPx ?? o.px;
    return acc === null || px < acc ? px : acc;
  }, null);
  const anyReduceOnly = stopOrders.some((o) => o.reduceOnly === true);

  const gapSize = positionSize > totalStopSize ? positionSize - totalStopSize : 0n;

  if (gapSize > 0n) {
    const gap: ProtectionGap = {
      coin,
      positionSize,
      hasStop: true,
      stopSize: totalStopSize,
      stopPx: bestStopPx ?? null,
      stopOrderId: stopOrders[0].orderId,
      isReduceOnly: anyReduceOnly,
      gapSize,
      reason: `Stop-loss covers ${totalStopSize} of ${positionSize} — ${gapSize} unprotected`,
    };
    const status = {
      coin,
      state: PROTECTION_STATE.UNPROTECTED,
      positionSize: positionSize.toString(),
      entryPx: position.entryPx.toString(),
      stopPx: bestStopPx?.toString(),
      stopOrderId: stopOrders[0].orderId,
      stopSize: totalStopSize.toString(),
      isReduceOnly: anyReduceOnly,
      missingProtection: true,
      reason: gap.reason,
    };
    return { status, gap };
  }

  const status = {
    coin,
    state: PROTECTION_STATE.PROTECTED,
    positionSize: positionSize.toString(),
    entryPx: position.entryPx.toString(),
    stopPx: bestStopPx?.toString(),
    stopOrderId: stopOrders[0].orderId,
    stopSize: totalStopSize.toString(),
    isReduceOnly: anyReduceOnly,
    missingProtection: false,
    reason: "Position fully covered by stop-loss order(s)",
  };
  return { status, gap: null };
}

export function detectPartialFillFailure(
  state: ChainState,
  coin: string,
): { detected: boolean; evidence: Record<string, unknown> } | null {
  const position = state.position;
  if (!position || position.coin !== coin) return null;

  const side = positionSide(position);
  const positionSize =
    position.positionValue > 0n ? position.positionValue : -position.positionValue;

  const stopOrders = findStopLossOrders(state.openOrders, coin, side);
  const fills = state.fills.filter((f) => f.coin === coin);

  if (stopOrders.length > 0) return null;
  if (fills.length === 0) return null;

  const totalFilled = computeFilledSize(fills, coin, side);

  if (totalFilled > 0n && positionSize > 0n && stopOrders.length === 0) {
    return {
      detected: true,
      evidence: {
        coin,
        positionSize: positionSize.toString(),
        totalFilled: totalFilled.toString(),
        fillCount: fills.length,
        lastFillTime: fills[fills.length - 1].time,
        openOrderCount: state.openOrders.length,
        reason:
          "Position is open but no stop-loss orders exist — consistent with entry order remainder " +
          "being cancelled, which Hyperliquid documents cancels attached TP/SL too",
      },
    };
  }

  return null;
}
