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

export const L2BookEntrySchema = z.object({
  px: z.string().transform((val) => BigInt(val)),
  sz: z.string().transform((val) => BigInt(val)),
  n: z.number(),
});

export type L2BookEntry = z.infer<typeof L2BookEntrySchema>;

export const L2BookSchema = z.object({
  coin: z.string(),
  time: z.number(),
  levels: z.array(
    z.object({
      bidLevels: z.array(L2BookEntrySchema),
      askLevels: z.array(L2BookEntrySchema),
    }),
  ),
});

export type L2Book = z.infer<typeof L2BookSchema>;

export const ExitStateSchema = z.enum([
  "UNPROTECTED",
  "UNDER_COVERED",
  "TRIGGERED_NOT_FILLED",
  "PARTIALLY_EXITED",
  "FLAT_VERIFIED",
]);

export type ExitState = z.infer<typeof ExitStateSchema>;

export const ExitOrderInfoSchema = z.object({
  orderId: z.number(),
  side: z.enum(["buy", "sell"]),
  px: z.string().transform((val) => BigInt(val)),
  sz: z.string().transform((val) => BigInt(val)),
  remainingSz: z.string().transform((val) => BigInt(val)),
  status: z.enum([
    "armed",
    "triggered",
    "partially_filled",
    "cancelled",
    "filled",
  ]),
  reduceOnly: z.boolean(),
  isTrigger: z.boolean().optional(),
  triggerPx: z.string().optional().transform((val) => (val ? BigInt(val) : undefined)),
  origSz: z.string().transform((val) => BigInt(val)),
});

export type ExitOrderInfo = z.infer<typeof ExitOrderInfoSchema>;

export const ExitReconciliationSchema = z.object({
  coin: z.string(),
  state: ExitStateSchema,
  positionSize: z.string().transform((val) => BigInt(val)),
  entryPx: z.string().transform((val) => BigInt(val)),
  exitOrderCount: z.number(),
  totalCoveredSz: z.string().transform((val) => BigInt(val)),
  remainingExposure: z.string().transform((val) => BigInt(val)),
  isReduceOnly: z.boolean().optional(),
  reason: z.string(),
  exitOrders: z.array(ExitOrderInfoSchema),
  orderBook: L2BookSchema.optional(),
  executionPreview: z
    .object({
      recommendedAction: z.enum(["close_at_market", "keep_limit"]),
      estFillPx: z.string().transform((val) => BigInt(val)),
      estSlippage: z.string().transform((val) => BigInt(val)),
      maxSlippage: z.string().transform((val) => BigInt(val)),
      withinSlippage: z.boolean(),
    })
    .optional(),
  verifiedAt: z.number().optional(),
});

export type ExitReconciliation = z.infer<typeof ExitReconciliationSchema>;
