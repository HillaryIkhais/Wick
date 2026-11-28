import { NextRequest, NextResponse } from "next/server";
import { HyperliquidGateway } from "../../../lib/gateway/hyperliquid";
import { detectExitState, computeExecutionPreview } from "../../../lib/core/detection";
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

    // Fetch chain state in parallel
    const [position, fills, openOrders, orderBook] = await Promise.all([
      gateway.fetchPosition(user, coin),
      gateway.fetchFills(user, coin),
      gateway.fetchOpenOrders(user, coin),
      gateway.fetchL2Book(coin),
    ]);

    const chainState: ChainState = {
      position,
      fills,
      openOrders,
      orderBook,
    };

    const detection = detectExitState(chainState, coin);

    // Compute execution preview if there's remaining exposure
    let executionPreview = null;
    if (
      detection.gap &&
      BigInt(detection.gap.remainingExposure) > 0n
    ) {
      const maxSlippagePpm = BigInt(
        process.env.MAX_SLIPPAGE_PPM ?? "500",
      ); // 0.05% default
      executionPreview = computeExecutionPreview(
        chainState,
        coin,
        BigInt(detection.gap.remainingExposure),
        maxSlippagePpm,
      );
    }

    // Serialize BigInts to strings for JSON
    const serialized = JSON.parse(
      JSON.stringify(
        {
          ...detection,
          executionPreview,
          mockMode: process.env.FILLGUARD_MOCK === "1",
        },
        (_, value) =>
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
