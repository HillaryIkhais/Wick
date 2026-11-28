import { NextRequest, NextResponse } from "next/server";
import { HyperliquidGateway } from "../../../lib/gateway/hyperliquid";
import {
  verifyRecoveryOnChain,
  confirmFlatVerified,
  detectExitState,
} from "../../../lib/core/detection";
import type { ChainState } from "../../../lib/protocol/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      user,
      coin = "ETH",
      action, // "close_at_market" | "keep_limit"
      size,
      stopPx,
      side = "sell",
      maxSlippagePpm = "500",
    } = body;

    if (!user || !action) {
      return NextResponse.json(
        { error: "user and action required" },
        { status: 400 },
      );
    }

    if (action !== "close_at_market" && action !== "keep_limit") {
      return NextResponse.json(
        { error: "action must be 'close_at_market' or 'keep_limit'" },
        { status: 400 },
      );
    }

    const gateway = HyperliquidGateway.create({
      apiUrl: process.env.HYPERLIQUID_API_URL ?? "https://api.hyperliquid-testnet.xyz",
      walletAddress: user,
      privateKey: process.env.HYPERLIQUID_PRIVATE_KEY,
      mockMode: process.env.FILLGUARD_MOCK === "1",
      requestTimeoutMs: 15000,
    });

    // Capture before-state for evidence
    const [beforePosition, beforeFills, beforeOrders, beforeBook] =
      await Promise.all([
        gateway.fetchPosition(user, coin),
        gateway.fetchFills(user, coin),
        gateway.fetchOpenOrders(user, coin),
        gateway.fetchL2Book(coin),
      ]);

    const beforeState: ChainState = {
      position: beforePosition,
      fills: beforeFills,
      openOrders: beforeOrders,
      orderBook: beforeBook,
    };

    let actionResult: { success: boolean; orderId?: number; error?: string } = {
      success: true,
    };

    // Execute the approved action
    if (action === "close_at_market") {
      if (!size) {
        return NextResponse.json(
          { error: "size required for close_at_market" },
          { status: 400 },
        );
      }

      const closeSide = side === "buy" ? "sell" : "buy";
      const placeResult = await gateway.placeMarketOrder({
        coin,
        size: String(size),
        side: closeSide,
        isReduceOnly: true,
      });

      if (!placeResult.success) {
        return NextResponse.json(
          { success: false, error: placeResult.error, verified: false },
          { status: 400 },
        );
      }

      actionResult = {
        success: true,
        orderId: placeResult.orderId,
      };
    } else if (action === "keep_limit") {
      // User accepts continued exposure — no order change needed
      // Optionally cancel a triggered-but-unfilled stop if they want to clean up
      actionResult = { success: true };
    }

    // Re-fetch chain state AFTER the action — independent verification
    const [afterPosition, afterFills, afterOrders, afterBook] =
      await Promise.all([
        gateway.fetchPosition(user, coin),
        gateway.fetchFills(user, coin),
        gateway.fetchOpenOrders(user, coin),
        gateway.fetchL2Book(coin),
      ]);

    const afterState: ChainState = {
      position: afterPosition,
      fills: afterFills,
      openOrders: afterOrders,
      orderBook: afterBook,
    };

    // Verify the recovery on chain — never trust API response alone
    const verification = verifyRecoveryOnChain(
      beforeState,
      afterState,
      coin,
      action,
    );

    // If close_at_market, confirm FLAT_VERIFIED only if position is zero
    let flatVerified = false;
    let flatEvidence: Record<string, unknown> = {};
    if (action === "close_at_market") {
      const flat = confirmFlatVerified(afterState, coin);
      flatVerified = flat.isFlat;
      flatEvidence = flat.evidence;
    }

    // Re-detect exit state after recovery
    const afterDetection = detectExitState(afterState, coin);

    // Serialize BigInts
    const serialized = JSON.parse(
      JSON.stringify(
        {
          success: true,
          action,
          verified: verification.verified,
          flatVerified,
          orderId: actionResult.orderId,
          evidence: {
            ...verification.evidence,
            ...flatEvidence,
            beforePosition: beforePosition?.positionValue ?? "none",
            afterPosition: afterPosition?.positionValue ?? "none",
          },
          afterState: afterDetection,
          mockMode: process.env.FILLGUARD_MOCK === "1",
        },
        (_, value) =>
          typeof value === "bigint" ? value.toString() : value,
      ),
    );

    return NextResponse.json(serialized);
  } catch (err) {
    console.error("recover error:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "recover failed", verified: false },
      { status: 500 },
    );
  }
}
