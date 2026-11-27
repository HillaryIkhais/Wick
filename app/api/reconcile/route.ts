import { NextRequest, NextResponse } from "next/server";
import { HyperliquidGateway } from "../../../lib/gateway/hyperliquid";
import { detectProtectionState } from "../../../lib/core/detection";
import type { ChainState } from "../../../lib/protocol/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { user, coin = "ETH" } = body;

    if (!user) {
      return NextResponse.json(
        { error: "user address required" },
        { status: 400 },
      );
    }

    const gateway = HyperliquidGateway.create({
      apiUrl: process.env.HYPERLIQUID_API_URL ?? "https://api.hyperliquid-testnet.xyz",
      walletAddress: user,
      privateKey: process.env.HYPERLIQUID_PRIVATE_KEY,
      mockMode: process.env.FILLGUARD_MOCK === "1",
      requestTimeoutMs: 10000,
    });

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

    const detection = detectProtectionState(chainState, coin);

    // Serialize BigInts to strings for JSON
    const serialized = JSON.parse(
      JSON.stringify(detection, (_, value) =>
        typeof value === "bigint" ? value.toString() : value,
      ),
    );

    return NextResponse.json(serialized);
  } catch (err) {
    console.error("reconcile error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "reconcile failed" },
      { status: 500 },
    );
  }
}
