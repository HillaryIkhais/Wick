// lib/protocol/types — core type definitions

import type { Position, OpenOrder, Fill, ProtectionStatus } from "./schemas";

export interface ChainState {
  position: Position | null;
  fills: Fill[];
  openOrders: OpenOrder[];
}

export interface ProtectionGap {
  coin: string;
  positionSize: bigint;
  hasStop: boolean;
  stopSize: bigint | null;
  stopPx: bigint | null;
  stopOrderId: number | null;
  isReduceOnly: boolean | null;
  gapSize: bigint;
  reason: string;
}

export interface RepairResult {
  success: boolean;
  orderId?: number;
  orderStatus?: string;
  verified: boolean;
  verificationEvidence?: Record<string, unknown>;
  error?: string;
}

export interface G2Screen {
  id: string;
  title: string;
  state: "PROTECTED" | "UNPROTECTED" | "VERIFYING" | "UNKNOWN";
  coin: string;
  positionSize: string;
  entryPx: string;
  stopPx?: string;
  stopStatus?: string;
  action?: string;
  reason?: string;
}

export interface AppConfig {
  hyperliquidApiUrl: string;
  displayWidth: number;
  displayHeight: number;
  mockMode: boolean;
}

export interface DetectionResult {
  coin: string;
  positionSize: string;
  state: "PROTECTED" | "UNPROTECTED" | "UNKNOWN";
  missingProtection: boolean;
  reason: string;
  gap: ProtectionGap | null;
  partialFillFailure: { detected: boolean; evidence: Record<string, unknown> } | null;
  stopOrders: Array<{
    orderId: number;
    px: string;
    sz: string;
    side: string;
    status: string;
    reduceOnly: boolean;
  }>;
}
