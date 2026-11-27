// lib/protocol/schemas — Zod schemas for wire formats and validation

import { z } from "zod";

export const HyperliquidAddressSchema = z
  .string()
  .startsWith("0x")
  .length(42)
  .describe("Ethereum/Hyperliquid wallet address");

export const PositionSchema = z.object({
  coin: z.string(),
  entryPx: z.string().transform((val) => BigInt(val)),
  leverage: z.number(),
  positionValue: z.string().transform((val) => BigInt(val)),
  unrealizedPnl: z.string().transform((val) => BigInt(val)),
  marginUsed: z.string().transform((val) => BigInt(val)),
  entryTime: z.number().optional(),
});

export type Position = z.infer<typeof PositionSchema>;

export const FillSchema = z.object({
  coin: z.string(),
  px: z.string().transform((val) => BigInt(val)),
  sz: z.string().transform((val) => BigInt(val)),
  side: z.enum(["buy", "sell"]),
  time: z.number(),
  tid: z.number(),
  hash: z.string(),
});

export type Fill = z.infer<typeof FillSchema>;

export const OpenOrderSchema = z.object({
  coin: z.string(),
  orderId: z.number(),
  side: z.enum(["buy", "sell"]),
  px: z.string().transform((val) => BigInt(val)),
  sz: z.string().transform((val) => BigInt(val)),
  status: z.enum(["open", "filled", "cancelled", "triggered"]),
  reduceOnly: z.boolean().optional(),
  isTrigger: z.boolean().optional(),
  triggerPx: z.string().optional().transform((val) => (val ? BigInt(val) : undefined)),
  origSz: z.string().transform((val) => BigInt(val)),
});

export type OpenOrder = z.infer<typeof OpenOrderSchema>;

export const ProtectionStatusSchema = z.object({
  coin: z.string(),
  state: z.enum(["PROTECTED", "UNPROTECTED", "VERIFYING", "UNKNOWN"]),
  positionSize: z.string(),
  entryPx: z.string(),
  stopPx: z.string().optional(),
  stopOrderId: z.number().optional(),
  stopSize: z.string().optional(),
  isReduceOnly: z.boolean().optional(),
  missingProtection: z.boolean(),
  reason: z.string().optional(),
  verifiedAt: z.number().optional(),
});

export type ProtectionStatus = z.infer<typeof ProtectionStatusSchema>;
