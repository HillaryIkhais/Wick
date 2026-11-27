// lib/protocol/errors — structured error vocabulary

export interface FillGuardError {
  code: string;
  message: string;
  retryable: boolean;
  nextAction?: string;
  context?: Record<string, unknown>;
}

export const ERRORS = {
  positionNotFound: (context?: Record<string, unknown>): FillGuardError => ({
    code: "position_not_found",
    message: "No open position found for this account",
    retryable: false,
    nextAction: "Open a position on Hyperliquid testnet first",
    context,
  }),

  noProtectiveOrders: (context?: Record<string, unknown>): FillGuardError => ({
    code: "no_protective_orders",
    message: "No stop-loss or take-profit orders found on the open position",
    retryable: false,
    nextAction: "Re-arm a stop-loss to protect the filled quantity",
    context,
  }),

  undersizedStop: (context?: Record<string, unknown>): FillGuardError => ({
    code: "undersized_stop",
    message: "Existing stop-loss does not cover the full filled quantity",
    retryable: false,
    nextAction: "Replace with a position-level stop covering the filled quantity",
    context,
  }),

  stopCancelledAfterPartialFill: (context?: Record<string, unknown>): FillGuardError => ({
    code: "stop_cancelled_after_partial_fill",
    message: "Stop-loss was cancelled when the entry order's remainder was cancelled; the filled position remains unprotected",
    retryable: false,
    nextAction: "Re-arm a stop-loss for the actual filled quantity",
    context,
  }),

  verificationFailed: (context?: Record<string, unknown>): FillGuardError => ({
    code: "verification_failed",
    message: "Could not verify the replacement stop-loss on the exchange",
    retryable: true,
    nextAction: "Retry verification or re-submit the repair order",
    context,
  }),

  insufficientMargin: (context?: Record<string, unknown>): FillGuardError => ({
    code: "insufficient_margin",
    message: "Insufficient margin to place the replacement stop-loss",
    retryable: false,
    nextAction: "Reduce position size or add margin, then retry",
    context,
  }),

  hyperliquidRequestFailed: (context?: Record<string, unknown>): FillGuardError => ({
    code: "hl_request_failed",
    message: "Hyperliquid API request failed",
    retryable: true,
    nextAction: "Check network and retry",
    context,
  }),

  signingFailed: (context?: Record<string, unknown>): FillGuardError => ({
    code: "signing_failed",
    message: "Failed to sign Hyperliquid API request",
    retryable: false,
    nextAction: "Verify API credentials and retry",
    context,
  }),

} as const;
