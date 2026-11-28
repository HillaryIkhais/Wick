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

export interface PlaceMarketOrderRequest {
  coin: string;
  size: string;
  side: "buy" | "sell";
  isReduceOnly: boolean;
}

export interface PlaceMarketOrderResult {
  success: boolean;
  orderId?: number;
  status?: string;
  error?: string;
}

export interface CancelOrderRequest {
  coin: string;
  orderId: number;
}

export interface CancelOrderResult {
  success: boolean;
  error?: string;
}

export interface L2BookEntry {
  px: bigint;
  sz: bigint;
  n: number;
}

export interface L2BookLevel {
  bidLevels: L2BookEntry[];
  askLevels: L2BookEntry[];
}

export interface L2Book {
  coin: string;
  time: number;
  levels: L2BookLevel[];
}
