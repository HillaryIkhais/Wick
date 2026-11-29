// lib/protocol/types — core type definitions

import type {
  Position,
  OpenOrder,
  Fill,
  L2Book,
  ExitState,
  ExitOrderInfo,
  ExitReconciliation,
} from "./schemas";

export interface ChainState {
  position: Position | null;
  fills: Fill[];
  openOrders: OpenOrder[];
  orderBook: L2Book | null;
}

export interface ExitGap {
  coin: string;
  positionSize: bigint;
  totalCoveredSz: bigint;
  remainingExposure: bigint;
  exitOrderCount: number;
  reason: string;
}

export interface RecoveryPreview {
  recommendedAction: "close_at_market" | "keep_limit";
  estFillPx: bigint;
  estSlippage: bigint;
  /** Slippage expressed in parts-per-million against the mid price. */
  estSlippagePpm: bigint;
  maxSlippage: bigint;
  withinSlippage: boolean;
}

export interface RecoveryResult {
  success: boolean;
  action?: "close_at_market" | "keep_limit";
  orderId?: number;
  verified: boolean;
  verificationEvidence?: Record<string, unknown>;
  error?: string;
}

export interface G2Screen {
  id: string;
  title: string;
  state: ExitState;
  coin: string;
  positionSize: string;
  entryPx: string;
  coveredSz: string;
  remainingExposure: string;
  action?: string;
  reason?: string;
}

export interface AppConfig {
  hyperliquidApiUrl: string;
  displayWidth: number;
  displayHeight: number;
  mockMode: boolean;
}

export type { ExitState, ExitOrderInfo, ExitReconciliation, L2Book };
