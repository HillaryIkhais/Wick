import { describe, it, expect } from "vitest";
import {
  reconcile,
  detectPartialFillFailure,
  computeFilledSize,
  findStopLossOrders,
  positionSide,
} from "../reconciliation";
import { detectProtectionState, verifyProtectionOnChain } from "../detection";
import type { ChainState } from "../../protocol/types";

const makePosition = (overrides: Partial<{
  coin: string;
  entryPx: string;
  positionValue: string;
  leverage: number;
  unrealizedPnl: string;
  marginUsed: string;
}> = {}) => ({
  coin: overrides.coin ?? "ETH",
  entryPx: BigInt(overrides.entryPx ?? "3000"),
  leverage: overrides.leverage ?? 5,
  positionValue: BigInt(overrides.positionValue ?? "100000000000"), // 0.1 ETH at 3000 = 300M wei? Actually this is in USD terms
  unrealizedPnl: BigInt(overrides.unrealizedPnl ?? "0"),
  marginUsed: BigInt(overrides.marginUsed ?? "0"),
});

const makeFill = (overrides: Partial<{
  coin: string;
  px: string;
  sz: string;
  side: "buy" | "sell";
  time: number;
  tid: number;
  hash: string;
}> = {}) => ({
  coin: overrides.coin ?? "ETH",
  px: BigInt(overrides.px ?? "3000"),
  sz: BigInt(overrides.sz ?? "50000000000"),
  side: overrides.side ?? "buy",
  time: overrides.time ?? Date.now(),
  tid: overrides.tid ?? 1,
  hash: overrides.hash ?? "0xhash",
});

const makeOrder = (overrides: Partial<{
  coin: string;
  orderId: number;
  side: "buy" | "sell";
  px: string;
  sz: string;
  status: string;
  reduceOnly?: boolean;
  isTrigger?: boolean;
  triggerPx?: string;
  origSz: string;
}> = {}) => ({
  coin: overrides.coin ?? "ETH",
  orderId: overrides.orderId ?? 1,
  side: overrides.side ?? "sell",
  px: BigInt(overrides.px ?? "2800"),
  sz: BigInt(overrides.sz ?? "50000000000"),
  status: overrides.status ?? "open",
  reduceOnly: overrides.reduceOnly ?? true,
  isTrigger: overrides.isTrigger ?? true,
  triggerPx: overrides.triggerPx ? BigInt(overrides.triggerPx) : undefined,
  origSz: BigInt(overrides.origSz ?? "100000000000"),
});

describe("reconciliation engine", () => {
  describe("positionSide", () => {
    it("returns buy for positive position value", () => {
      expect(positionSide({ positionValue: 100n })).toBe("buy");
    });

    it("returns sell for negative position value", () => {
      expect(positionSide({ positionValue: -100n })).toBe("sell");
    });
  });

  describe("computeFilledSize", () => {
    it("sums fills for matching coin and side", () => {
      const fills = [
        makeFill({ sz: "50000000000", side: "buy" }),
        makeFill({ sz: "30000000000", side: "buy" }),
        makeFill({ sz: "100000000000", side: "sell" }),
      ];
      expect(computeFilledSize(fills, "ETH", "buy")).toBe(80000000000n);
    });

    it("ignores fills for different coin", () => {
      const fills = [
        makeFill({ coin: "BTC", sz: "50000000000", side: "buy" }),
        makeFill({ coin: "ETH", sz: "30000000000", side: "buy" }),
      ];
      expect(computeFilledSize(fills, "ETH", "buy")).toBe(30000000000n);
    });
  });

  describe("findStopLossOrders", () => {
    it("finds reduce-only stop orders opposite to position side", () => {
      const orders = [
        makeOrder({ side: "sell", reduceOnly: true, isTrigger: true }),
        makeOrder({ side: "buy", reduceOnly: true, isTrigger: true }),
        makeOrder({ side: "sell", reduceOnly: false, isTrigger: true }),
        makeOrder({ side: "sell", reduceOnly: true, isTrigger: false }),
      ];
      const stops = findStopLossOrders(orders, "ETH", "buy");
      expect(stops).toHaveLength(1);
      expect(stops[0].orderId).toBe(1);
    });

    it("excludes cancelled orders", () => {
      const orders = [
        makeOrder({ orderId: 1, status: "open", reduceOnly: true, isTrigger: true }),
        makeOrder({ orderId: 2, status: "cancelled", reduceOnly: true, isTrigger: true }),
      ];
      const stops = findStopLossOrders(orders, "ETH", "buy");
      expect(stops).toHaveLength(1);
      expect(stops[0].orderId).toBe(1);
    });
  });

  describe("reconcile", () => {
    it("returns UNKNOWN when no position exists", () => {
      const state: ChainState = { position: null, fills: [], openOrders: [] };
      const { status } = reconcile(state, "ETH");
      expect(status.state).toBe("UNKNOWN");
      expect(status.missingProtection).toBe(false);
    });

    it("returns PROTECTED when stop covers full position", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeOrder({ sz: "100000000000", reduceOnly: true, isTrigger: true }),
        ],
      };
      const { status, gap } = reconcile(state, "ETH");
      expect(status.state).toBe("PROTECTED");
      expect(status.missingProtection).toBe(false);
      expect(gap).toBeNull();
    });

    it("returns UNPROTECTED when no stop-loss exists", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [],
      };
      const { status, gap } = reconcile(state, "ETH");
      expect(status.state).toBe("UNPROTECTED");
      expect(status.missingProtection).toBe(true);
      expect(gap?.hasStop).toBe(false);
      expect(gap?.gapSize).toBe(100000000000n);
    });

    it("returns UNPROTECTED when stop is undersized", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeOrder({ sz: "40000000000", reduceOnly: true, isTrigger: true }),
        ],
      };
      const { status, gap } = reconcile(state, "ETH");
      expect(status.state).toBe("UNPROTECTED");
      expect(status.missingProtection).toBe(true);
      expect(gap?.gapSize).toBe(60000000000n);
    });

    it("detects partial-fill failure: position open, no stops, fills exist", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "60000000000" }),
        fills: [makeFill({ sz: "60000000000", side: "buy" })],
        openOrders: [],
      };
      const result = detectPartialFillFailure(state, "ETH");
      expect(result?.detected).toBe(true);
      expect(result?.evidence.reason).toContain("no stop-loss orders exist");
    });

    it("does NOT detect partial-fill failure when stops still exist", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "60000000000" }),
        fills: [makeFill({ sz: "60000000000", side: "buy" })],
        openOrders: [makeOrder({ sz: "60000000000", reduceOnly: true, isTrigger: true })],
      };
      const result = detectPartialFillFailure(state, "ETH");
      expect(result).toBeNull();
    });

    it("detectProtectionState combines reconcile and partial-fill detection", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "60000000000" }),
        fills: [makeFill({ sz: "60000000000", side: "buy" })],
        openOrders: [],
      };
      const result = detectProtectionState(state, "ETH");
      expect(result.state).toBe("UNPROTECTED");
      expect(result.missingProtection).toBe(true);
      expect(result.partialFillFailure?.detected).toBe(true);
    });
  });

  describe("verifyProtectionOnChain", () => {
    it("verifies when a matching stop exists", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeOrder({
            sz: "100000000000",
            reduceOnly: true,
            isTrigger: true,
            triggerPx: "2800",
          }),
        ],
      };
      const result = verifyProtectionOnChain(
        state,
        "ETH",
        BigInt("2800"),
        BigInt("100000000000"),
      );
      expect(result.verified).toBe(true);
    });

    it("fails verification when no matching stop exists", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [],
      };
      const result = verifyProtectionOnChain(
        state,
        "ETH",
        BigInt("2800"),
        BigInt("100000000000"),
      );
      expect(result.verified).toBe(false);
      expect(result.evidence.reason).toContain("No reduce-only stop-loss");
    });
  });
});
