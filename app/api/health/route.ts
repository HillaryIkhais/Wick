import { NextResponse } from "next/server";
import { HyperliquidGateway } from "../../../lib/gateway/hyperliquid";

export const dynamic = "force-dynamic";

export async function GET() {
  const gateway = HyperliquidGateway.create({
    apiUrl: process.env.HYPERLIQUID_API_URL ?? "https://api.hyperliquid-testnet.xyz",
    walletAddress: process.env.HYPERLIQUID_WALLET_ADDRESS ?? "0x0",
    privateKey: process.env.HYPERLIQUID_PRIVATE_KEY,
    mockMode: process.env.FILLGUARD_MOCK === "1",
    requestTimeoutMs: 5000,
  });

  const health = await gateway.health();

  return NextResponse.json({
    ok: health.ok,
    mode: health.mode,
    latencyMs: health.latencyMs,
    service: "fillguard",
    version: "0.1.0",
  });
}
