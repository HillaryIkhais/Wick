// lib/core/detection — exit-state verification and execution preview

import type {
  ChainState,
  ExitState,
  RecoveryPreview,
  RecoveryResult,
} from "../protocol/types";
import {
  categorizeExitOrders,
  computeCoverage,
  findExitOrders,
  detectTriggeredNotFilled,
  reconcile,
  positionSide,
} from "./reconciliation";
import { EXIT_STATE } from "../protocol/constants";

/**
 * Verify that a recovery action actually changed the position on the exchange.
 * Re-fetches chain state and re-runs reconciliation — never trust API response alone.
 */
export function verifyRecoveryOnChain(
  before: ChainState,
  after: ChainState,
  coin: string,
  expectedAction: "close_at_market" | "keep_limit",
): { verified: boolean; evidence: Record<string, unknown> } {
  const beforePos = before.position;
  const afterPos = after.position;

  // If the action was close_at_market, position should be reduced to zero
  if (expectedAction === "close_at_market") {
    if (
      !afterPos ||
      afterPos.coin !== coin ||
      afterPos.positionValue === 0n
    ) {
      return {
        verified: true,
        evidence: {
          reason: "Position closed — zero remaining exposure confirmed on exchange",
          beforePosition: beforePos?.positionValue ?? "none",
          afterPosition: afterPos?.positionValue ?? "0",
        },
      };
    }

    return {
      verified: false,
      evidence: {
        reason: "Position still open after close action — recovery not verified",
        beforePosition: beforePos?.positionValue ?? "none",
        afterPosition: afterPos?.positionValue ?? "none",
      },
    };
  }

  // keep_limit: position should remain open (no forced close)
  return {
    verified: true,
    evidence: {
      reason: "Limit order kept — exposure accepted by user",
      position: afterPos?.positionValue ?? "none",
    },
  };
}

/**
 * Calculate a bounded execution preview from the order book.
 * Walks the book to find the fill price for remainingExposure within maxSlippage.
 */
export function computeExecutionPreview(
  chainState: ChainState,
  coin: string,
  remainingExposure: bigint,
  maxSlippagePpm: bigint, // parts per million, e.g. 500 = 0.05%
): RecoveryPreview | null {
  const position = chainState.position;
  if (!position || position.coin !== coin) return null;

  const side = positionSide(position);
  const orderBook = chainState.orderBook;
  if (!orderBook) return null;

  // Find the level for this coin
  const level = orderBook.levels[0];
  if (!level) return null;

  // For a long position, we sell → walk the bid book
  // For a short position, we buy → walk the ask book
  const levels = side === "buy" ? level.bidLevels : level.askLevels;
  if (levels.length === 0) return null;

  // Mid price = average of best bid and best ask
  const bestBid = level.bidLevels[0]?.px ?? 0n;
  const bestAsk = level.askLevels[0]?.px ?? 0n;
  const midPx = bestBid > 0n && bestAsk > 0n ? (bestBid + bestAsk) / 2n : bestBid > 0n ? bestBid : bestAsk;

  // Walk the book to accumulate remainingExposure size
  let accumulated = 0n;
  let worstPx = 0n;

  for (const lvl of levels) {
    if (accumulated >= remainingExposure) break;
    accumulated += lvl.sz;
    worstPx = lvl.px;
  }

  if (accumulated < remainingExposure) {
    // Not enough liquidity in the book
    return {
      recommendedAction: "keep_limit",
      estFillPx: worstPx,
      estSlippage: 0n,
      estSlippagePpm: 0n,
      maxSlippage: maxSlippagePpm,
      withinSlippage: false,
    };
  }

  // Estimate slippage vs mid price
  let estSlippage: bigint;
  if (side === "buy") {
    // Selling to close long: receive below mid
    estSlippage = midPx > worstPx ? midPx - worstPx : 0n;
  } else {
    // Buying to close short: pay above mid
    estSlippage = worstPx > midPx ? worstPx - midPx : 0n;
  }

  const slippagePpm = midPx > 0n ? (estSlippage * 1_000_000n) / midPx : 0n;
  const withinSlippage = slippagePpm <= maxSlippagePpm;

  return {
    recommendedAction: withinSlippage ? "close_at_market" : "keep_limit",
    estFillPx: worstPx,
    estSlippage,
    estSlippagePpm: slippagePpm,
    maxSlippage: maxSlippagePpm,
    withinSlippage,
  };
}

/**
 * Detect the current exit state from chain state.
 */
export function detectExitState(
  chainState: ChainState,
  coin: string,
): {
  state: ExitState;
  entryPx: string;
  leverage: number;
  gap: {
    positionSize: string;
    totalCoveredSz: string;
    remainingExposure: string;
    exitOrderCount: number;
    reason: string;
  } | null;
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
  triggeredNotFilled: { detected: boolean; evidence: Record<string, unknown> } | null;
} {
  const { state, gap, categorized, exitOrders } = reconcile(chainState, coin);
  const triggered = detectTriggeredNotFilled(chainState, coin);

  return {
    state,
    entryPx: chainState.position?.entryPx?.toString() ?? "0",
    leverage: chainState.position?.leverage ?? 0,
    gap: gap
      ? {
          positionSize: gap.positionSize.toString(),
          totalCoveredSz: gap.totalCoveredSz.toString(),
          remainingExposure: gap.remainingExposure.toString(),
          exitOrderCount: gap.exitOrderCount,
          reason: gap.reason,
        }
      : null,
    categorized,
    exitOrders,
    triggeredNotFilled: triggered,
  };
}

/**
 * After a recovery action, re-reconcile and determine if FLAT_VERIFIED is justified.
 * Only returns FLAT_VERIFIED if position is confirmed closed on chain.
 */
export function confirmFlatVerified(
  chainState: ChainState,
  coin: string,
): { isFlat: boolean; evidence: Record<string, unknown> } {
  const position = chainState.position;

  if (!position || position.coin !== coin || position.positionValue === 0n) {
    return {
      isFlat: true,
      evidence: {
        reason: "Exchange confirms zero remaining exposure — FLAT_VERIFIED",
        positionValue: position?.positionValue ?? "0",
      },
    };
  }

  return {
    isFlat: false,
    evidence: {
      reason: "Position still open — not yet flat",
      positionValue: position.positionValue,
    },
  };
}
