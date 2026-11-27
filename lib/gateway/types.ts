// lib/gateway/types — gateway-specific types

export interface GatewayConfig {
  apiUrl: string;
  walletAddress: string;
  privateKey?: string;
  mockMode: boolean;
  requestTimeoutMs: number;
}

export interface GatewayHealth {
  ok: boolean;
  mode: "real" | "mock";
  latencyMs: number;
  lastError?: string;
}

export interface PlaceStopOrderRequest {
  coin: string;
  size: string;
  stopPx: string;
  side: "buy" | "sell";
  isReduceOnly: boolean;
}

export interface PlaceStopOrderResult {
  success: boolean;
  orderId?: number;
  status?: string;
  error?: string;
}
