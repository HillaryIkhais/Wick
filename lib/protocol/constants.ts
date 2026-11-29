// lib/protocol/constants — Hyperliquid testnet endpoints, exit states, error codes

export const HYPERLIQUID_TESTNET = {
  API_URL: "https://api.hyperliquid-testnet.xyz",
  INFO_ENDPOINT: "/info",
  EXCHANGE_ENDPOINT: "/exchange",
  WS_URL: "wss://api.hyperliquid-testnet.xyz/ws",
} as const;

// Internal fixed-point scales.
//
// Hyperliquid returns decimal strings on the wire ("3000.0", "0.1199").
// The gateway normalizes them into BigInt fixed-point so the pure
// reconciliation engine can do exact integer math with no float drift.
export const SCALE = {
  /** Coin sizes: 1 coin unit = 1e12. */
  SZ: 10n ** 12n,
  /** Prices: 1 USD = 1e6. */
  PX: 10n ** 6n,
} as const;

// Even Realities G2 monochrome display: 576 × 288
export const G2_DISPLAY = {
  WIDTH: 576,
  HEIGHT: 288,
  MONOCHROME: true,
} as const;

// WICK definitive position-integrity states
export const EXIT_STATE = {
  UNPROTECTED: "UNPROTECTED",
  UNDER_COVERED: "UNDER_COVERED",
  TRIGGERED_NOT_FILLED: "TRIGGERED_NOT_FILLED",
  PARTIALLY_EXITED: "PARTIALLY_EXITED",
  FLAT_VERIFIED: "FLAT_VERIFIED",
} as const;

export const ORDER_LIFECYCLE = {
  ARMED: "armed",
  TRIGGERED: "triggered",
  PARTIALLY_FILLED: "partially_filled",
  CANCELLED: "cancelled",
  FILLED: "filled",
} as const;

export const RECOVERY_ACTION = {
  CLOSE_AT_MARKET: "close_at_market",
  KEEP_LIMIT: "keep_limit",
} as const;

export const SIDE = {
  BUY: "buy",
  SELL: "sell",
} as const;

export const API_ERROR_CODES = {
  HYPERLIQUID_REQUEST_FAILED: "hl_request_failed",
  HYPERLIQUID_AUTH_FAILED: "hl_auth_failed",
  POSITION_NOT_FOUND: "position_not_found",
  ORDERS_NOT_FOUND: "orders_not_found",
  ORDER_BOOK_FAILED: "order_book_failed",
  SIGNING_FAILED: "signing_failed",
  VALIDATION_ERROR: "validation_error",
  RECOVERY_REJECTED: "recovery_rejected",
} as const;
