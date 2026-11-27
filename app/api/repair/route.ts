import { NextRequest, NextResponse } from "next/server";
import { HyperliquidGateway } from "../../../lib/gateway/hyperliquid";
import { verifyProtectionOnChain } from "../../../lib/core/detection";
import type { ChainState } from "../../../lib/protocol/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { user, coin = "ETH", stopPx, size, side = "sell", isReduceOnly = true } = body;

    if (!user || !stopPx || !size) {
      return NextResponse.json(
        { error: "user, stopPx, and size required" },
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

    const placeResult = await gateway.placeStopLossOrder({
      coin,
      size: String(size),
      stopPx: String(stopPx),
      side,
      isReduceOnly,
    });

    if (!placeResult.success) {
      return NextResponse.json(
        { success: false, error: placeResult.error, verified: false },
        { status: 400 },
      );
    }

    // Verify the order actually exists on the exchange — never trust API response alone
    const [position, fills, openOrders] = await Promise.all([
      gateway.fetchPosition(user, coin),
      gateway.fetchFills(user, coin),
      gateway.fetchOpenOrders(user, coin),
    ]);

    const chainState: ChainState = {
      position,
      fills,
      openOrders,
    };

    const expectedStopPx = BigInt(String(stopPx));
    const expectedSize = BigInt(String(size));

    const verification = verifyProtectionOnChain(
      chainState,
      coin,
      expectedStopPx,
      expectedSize,
    );

    return NextResponse.json(
      JSON.parse(
        JSON.stringify(
          {
            success: true,
            verified: verification.verified,
            orderId: placeResult.orderId,
            evidence: verification.evidence,
          },
          (_, value) =>
            typeof value === "bigint" ? value.toString() : value,
        ),
      ),
    );
  } catch (err) {
    console.error("repair error:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "repair failed", verified: false },
      { status: 500 },
    );
  }
}
