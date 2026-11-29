import { describe, it, expect } from "vitest";
import {
  reconcile,
  detectTriggeredNotFilled,
  categorizeExitOrders,
  computeCoverage,
  positionSide,
} from "../reconciliation";
import { computeExecutionPreview } from "../detection";
import type { ChainState } from "../../protocol/types";
import { EXIT_STATE } from "../../protocol/constants";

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
  positionValue: BigInt(overrides.positionValue ?? "100000000000"),
  unrealizedPnl: BigInt(overrides.unrealizedPnl ?? "0"),
  marginUsed: BigInt(overrides.marginUsed ?? "0"),
});

const makeExitOrder = (overrides: Partial<{
  coin: string;
  orderId: number;
  side: "buy" | "sell";
  px: string;
  sz: string;
  status: "open" | "filled" | "cancelled" | "triggered";
  reduceOnly?: boolean;
  isTrigger?: boolean;
  triggerPx?: string;
  origSz: string;
  remainingSz?: string;
}> = {}) => ({
  coin: overrides.coin ?? "ETH",
  orderId: overrides.orderId ?? 1,
  side: overrides.side ?? "sell",
  px: BigInt(overrides.px ?? "2800"),
  sz: BigInt(overrides.sz ?? "100000000000"),
  status: overrides.status ?? "open",
  reduceOnly: overrides.reduceOnly ?? true,
  isTrigger: overrides.isTrigger ?? false,
  triggerPx: overrides.triggerPx ? BigInt(overrides.triggerPx) : undefined,
  origSz: BigInt(overrides.origSz ?? "100000000000"),
  remainingSz: overrides.remainingSz ? BigInt(overrides.remainingSz) : undefined,
});

const makeL2Book = (overrides: Partial<{
  coin: string;
  midPx: string;
}> = {}) => {
  const mid = BigInt(overrides.midPx ?? "3000");
  const bidLevels = Array.from({ length: 10 }, (_, i) => ({
    px: mid - BigInt(i + 1) * 1n, // 0.001 USD decrements at 3000 USD
    sz: BigInt("50000000000"),
    n: i + 1,
  }));
  const askLevels = Array.from({ length: 10 }, (_, i) => ({
    px: mid + BigInt(i + 1) * 1n,
    sz: BigInt("50000000000"),
    n: i + 1,
  }));
  return {
    coin: overrides.coin ?? "ETH",
    time: Date.now(),
    levels: [{ bidLevels, askLevels }],
  };
};

describe("WICK reconciliation engine", () => {
  describe("positionSide", () => {
    it("returns buy for positive position value", () => {
      expect(positionSide({ positionValue: 100n })).toBe("buy");
    });

    it("returns sell for negative position value", () => {
      expect(positionSide({ positionValue: -100n })).toBe("sell");
    });
  });

  describe("categorizeExitOrders", () => {
    it("categorizes armed orders correctly", () => {
      const orders = [
        makeExitOrder({ status: "open", isTrigger: false, remainingSz: "100000000000" }),
      ];
      const { armed, triggeredResting, partiallyFilled, filled, cancelled } =
        categorizeExitOrders(orders);
      expect(armed).toHaveLength(1);
      expect(triggeredResting).toHaveLength(0);
      expect(partiallyFilled).toHaveLength(0);
      expect(filled).toHaveLength(0);
      expect(cancelled).toHaveLength(0);
    });

    it("categorizes triggered resting orders", () => {
      const orders = [
        makeExitOrder({ status: "open", isTrigger: true, remainingSz: "100000000000" }),
      ];
      const { triggeredResting, armed } = categorizeExitOrders(orders);
      expect(triggeredResting).toHaveLength(1);
      expect(armed).toHaveLength(0);
    });

    it("categorizes filled orders", () => {
      const orders = [
        makeExitOrder({ status: "filled" }),
      ];
      const { filled } = categorizeExitOrders(orders);
      expect(filled).toHaveLength(1);
    });

    it("categorizes cancelled orders", () => {
      const orders = [
        makeExitOrder({ status: "cancelled" }),
      ];
      const { cancelled } = categorizeExitOrders(orders);
      expect(cancelled).toHaveLength(1);
    });

    it("categorizes partially filled orders", () => {
      const orders = [
        makeExitOrder({ status: "open", isTrigger: false, origSz: "100000000000", remainingSz: "40000000000" }),
      ];
      const { partiallyFilled } = categorizeExitOrders(orders);
      expect(partiallyFilled).toHaveLength(1);
    });
  });

  describe("computeCoverage", () => {
    it("sums coverage from armed and partially filled orders", () => {
      const categorized = categorizeExitOrders([
        makeExitOrder({ status: "open", isTrigger: false, remainingSz: "100000000000" }),
        makeExitOrder({ status: "open", isTrigger: false, origSz: "100000000000", remainingSz: "40000000000" }),
        makeExitOrder({ status: "open", isTrigger: true, remainingSz: "100000000000" }), // triggered — NOT covered
        makeExitOrder({ status: "filled" }), // already reflected in position
        makeExitOrder({ status: "cancelled" }), // not covered
      ]);
      expect(computeCoverage(categorized)).toBe(140000000000n);
    });
  });

  describe("reconcile — FLAT_VERIFIED", () => {
    it("returns FLAT_VERIFIED when no position exists", () => {
      const state: ChainState = { position: null, fills: [], openOrders: [], orderBook: null };
      const { state: exitState } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.FLAT_VERIFIED);
    });

    it("returns FLAT_VERIFIED when position size is zero", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "0" }),
        fills: [],
        openOrders: [],
        orderBook: null,
      };
      const { state: exitState } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.FLAT_VERIFIED);
    });
  });

  describe("reconcile — UNPROTECTED", () => {
    it("returns UNPROTECTED when no exit orders exist", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [],
        orderBook: null,
      };
      const { state: exitState, gap } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.UNPROTECTED);
      expect(gap?.remainingExposure).toBe(100000000000n);
      expect(gap?.exitOrderCount).toBe(0);
    });

    it("returns UNPROTECTED when all exits are cancelled", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeExitOrder({ status: "cancelled" }),
        ],
        orderBook: null,
      };
      const { state: exitState } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.UNPROTECTED);
    });
  });

  describe("reconcile — TRIGGERED_NOT_FILLED", () => {
    it("detects triggered-but-unfilled stop", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeExitOrder({ status: "open", isTrigger: true, remainingSz: "100000000000" }),
        ],
        orderBook: null,
      };
      const { state: exitState } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.TRIGGERED_NOT_FILLED);
    });

    it("detectTriggeredNotFilled returns evidence", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeExitOrder({ status: "open", isTrigger: true, remainingSz: "100000000000" }),
        ],
        orderBook: null,
      };
      const result = detectTriggeredNotFilled(state, "ETH");
      expect(result?.detected).toBe(true);
      expect(result?.evidence.reason).toContain("triggered");
    });
  });

  describe("reconcile — UNDER_COVERED", () => {
    it("detects under-covered position", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeExitOrder({ status: "open", isTrigger: false }),
        ],
        orderBook: null,
      };
      const { state: exitState, gap } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.UNDER_COVERED);
      expect(gap?.totalCoveredSz).toBe(100000000000n);
      expect(gap?.remainingExposure).toBe(0n);
    });
  });

  describe("reconcile — PARTIALLY_EXITED", () => {
    it("detects partially exited with triggered stop", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeExitOrder({ status: "open", isTrigger: false, remainingSz: "40000000000" }),
          makeExitOrder({ status: "open", isTrigger: true, remainingSz: "40000000000" }),
        ],
        orderBook: null,
      };
      const { state: exitState } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.PARTIALLY_EXITED);
    });

    it("detects partially exited with partially filled order", () => {
      const state: ChainState = {
        position: makePosition({ positionValue: "100000000000" }),
        fills: [],
        openOrders: [
          makeExitOrder({ status: "open", isTrigger: false, origSz: "100000000000", remainingSz: "40000000000" }),
        ],
        orderBook: null,
      };
      const { state: exitState } = reconcile(state, "ETH");
      expect(exitState).toBe(EXIT_STATE.PARTIALLY_EXITED);
    });
  });

  describe("computeExecutionPreview", () => {
    it("recommends close_at_market when within slippage", () => {
      const chainState: ChainState = {
        position: makePosition({ positionValue: "60000000000" }),
        fills: [],
        openOrders: [],
        orderBook: makeL2Book({ midPx: "3000" }),
      };
      const preview = computeExecutionPreview(
        chainState,
        "ETH",
        BigInt("50000000000"), // 1 level worth
        BigInt("500"), // 0.05% max slippage
      );
      expect(preview).not.toBeNull();
      expect(preview?.recommendedAction).toBe("close_at_market");
      expect(preview?.withinSlippage).toBe(true);
    });

    it("recommends keep_limit when slippage exceeded", () => {
      const chainState: ChainState = {
        position: makePosition({ positionValue: "60000000000" }),
        fills: [],
        openOrders: [],
        orderBook: makeL2Book({ midPx: "3000" }),
      };
      const preview = computeExecutionPreview(
        chainState,
        "ETH",
        BigInt("50000000000"),
        BigInt("1"), // 0.0001% — impossibly tight
      );
      expect(preview).not.toBeNull();
      expect(preview?.withinSlippage).toBe(false);
    });

    it("returns null when no position", () => {
      const chainState: ChainState = {
        position: null,
        fills: [],
        openOrders: [],
        orderBook: makeL2Book(),
      };
      const preview = computeExecutionPreview(
        chainState,
        "ETH",
        BigInt("60000000000"),
        BigInt("500"),
      );
      expect(preview).toBeNull();
    });
  });
});
