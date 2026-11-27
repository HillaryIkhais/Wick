// lib/protocol/constants — Hyperliquid testnet endpoints, display dims, error codes

export const HYPERLIQUID_TESTNET = {
  API_URL: "https://api.hyperliquid-testnet.xyz",
  INFO_ENDPOINT: "/info",
  EXCHANGE_ENDPOINT: "/exchange",
  WS_URL: "wss://api.hyperliquid-testnet.xyz/ws",
} as const;

// Even Realities G2 monochrome display: 576 × 288
export const G2_DISPLAY = {
  WIDTH: 576,
  HEIGHT: 288,
  MONOCHROME: true,
} as const;

export const PROTECTION_STATE = {
  PROTECTED: "PROTECTED",
  UNPROTECTED: "UNPROTECTED",
  VERIFYING: "VERIFYING",
  UNKNOWN: "UNKNOWN",
} as const;

export const ORDER_STATUS = {
  OPEN: "open",
  FILLED: "filled",
  CANCELLED: "cancelled",
  TRIGGERED: "triggered",
  PARTIALLY_FILLED: "partially_filled",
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
  SIGNING_FAILED: "signing_failed",
  VALIDATION_ERROR: "validation_error",
} as const;
