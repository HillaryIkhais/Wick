// lib/protocol/errors — structured error vocabulary

export interface ExitProofError {
  code: string;
  message: string;
  retryable: boolean;
  nextAction?: string;
  context?: Record<string, unknown>;
}

export const ERRORS = {
  positionNotFound: (context?: Record<string, unknown>): ExitProofError => ({
    code: "position_not_found",
    message: "No open position found for this account",
    retryable: false,
    nextAction: "Open a position on Hyperliquid testnet first",
    context,
  }),

  noExitOrders: (context?: Record<string, unknown>): ExitProofError => ({
    code: "no_exit_orders",
    message: "No reduce-only exit orders found on the open position",
    retryable: false,
    nextAction: "Place a stop-loss to protect the position",
    context,
  }),

  underCovered: (context?: Record<string, unknown>): ExitProofError => ({
    code: "under_covered",
    message: "Exit orders cover only part of the position — residual exposure remains",
    retryable: false,
    nextAction: "Review the bounded execution preview and confirm a recovery action",
    context,
  }),

  triggeredNotFilled: (context?: Record<string, unknown>): ExitProofError => ({
    code: "triggered_not_filled",
    message: "Stop-loss triggered but did not fill — exposure remains open",
    retryable: false,
    nextAction: "Cancel the resting order or close at market with bounded slippage",
    context,
  }),

  partiallyExited: (context?: Record<string, unknown>): ExitProofError => ({
    code: "partially_exited",
    message: "Part of the position has been exited; residual exposure remains",
    retryable: false,
    nextAction: "Close the remaining exposure at market with bounded slippage",
    context,
  }),

  verificationFailed: (context?: Record<string, unknown>): ExitProofError => ({
    code: "verification_failed",
    message: "Could not verify the recovery action on the exchange",
    retryable: true,
    nextAction: "Retry verification or re-submit the recovery action",
    context,
  }),

  insufficientMargin: (context?: Record<string, unknown>): ExitProofError => ({
    code: "insufficient_margin",
    message: "Insufficient margin for the recovery action",
    retryable: false,
    nextAction: "Add margin or reduce position size, then retry",
    context,
  }),

  hyperliquidRequestFailed: (context?: Record<string, unknown>): ExitProofError => ({
    code: "hl_request_failed",
    message: "Hyperliquid API request failed",
    retryable: true,
    nextAction: "Check network and retry",
    context,
  }),

  signingFailed: (context?: Record<string, unknown>): ExitProofError => ({
    code: "signing_failed",
    message: "Failed to sign Hyperliquid API request",
    retryable: false,
    nextAction: "Verify API credentials and retry",
    context,
  }),

  recoveryRejected: (context?: Record<string, unknown>): ExitProofError => ({
    code: "recovery_rejected",
    message: "User declined the recovery action — exposure remains",
    retryable: false,
    nextAction: "Re-open EXITPROOF and confirm when ready",
    context,
  }),

} as const;
