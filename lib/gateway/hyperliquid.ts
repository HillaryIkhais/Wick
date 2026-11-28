// lib/gateway/hyperliquid — Hyperliquid testnet API client
//
// Real implementation talks to api.hyperliquid-testnet.xyz.
// Mock mode (WICK_MOCK=1) returns deterministic fixtures — never silently.
// The mode is always surfaced in the UI so judges know what's real.

import type {
  GatewayConfig,
  GatewayHealth,
  PlaceStopOrderRequest,
  PlaceStopOrderResult,
  PlaceMarketOrderRequest,
  PlaceMarketOrderResult,
  CancelOrderRequest,
  CancelOrderResult,
  L2Book,
  L2BookEntry,
} from "./types";
import type { Position, OpenOrder, Fill } from "../protocol/schemas";

class GatewayError extends Error {
  constructor(
    public code: string,
    message: string,
    public retryable: boolean,
    public context?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

export class HyperliquidGateway {
  private config: GatewayConfig;
  private nonce = 1;

  // Module-level mock state so stops persist across gateway instances
  // within the same server process (demo mode only).
  private static mockPosition: Position | null = null;
  private static mockFills: Fill[] = [];
  private static mockOrders: OpenOrder[] = [];
  private static mockL2Book: L2Book | null = null;

  constructor(config: GatewayConfig) {
    this.config = config;
  }

  /*──────────────────────────────────────────────
   Health check
  ──────────────────────────────────────────────*/

  async health(): Promise<GatewayHealth> {
    const start = Date.now();
    try {
      if (this.config.mockMode) {
        return { ok: true, mode: "mock", latencyMs: Date.now() - start };
      }
      await this.fetchInfo({ type: "metaAndAssetCtxs" });
      return { ok: true, mode: "real", latencyMs: Date.now() - start };
    } catch (err) {
      return {
        ok: false,
        mode: this.config.mockMode ? "mock" : "real",
        latencyMs: Date.now() - start,
        lastError: err instanceof Error ? err.message : String(err),
      };
    }
  }

  /*──────────────────────────────────────────────
   Info API (read-only, no signing)
  ──────────────────────────────────────────────*/

  async fetchPosition(user: string, coin: string): Promise<Position | null> {
    if (this.config.mockMode) {
      await new Promise((r) => setTimeout(r, 100));
      if (HyperliquidGateway.mockPosition) {
        return HyperliquidGateway.mockPosition;
      }
      // Mock: ETH long position, partially filled, no stops
      // Simulates the triggered-but-unfilled failure scenario
      HyperliquidGateway.mockPosition = {
        coin,
        entryPx: BigInt("3000"),
        leverage: 5,
        positionValue: BigInt("60000000000"),
        unrealizedPnl: BigInt("0"),
        marginUsed: BigInt("12000000000"),
      };
      return HyperliquidGateway.mockPosition;
    }

    const data = await this.fetchInfo({
      type: "clearinghouseState",
      user,
    });

    const positions = (data as any).assetPositions ?? [];
    const found = positions.find(
      (p: any) => p.position.coin === coin && p.position.positionValue !== "0",
    );
    if (!found) return null;

    return {
      coin: found.position.coin,
      entryPx: found.position.entryPx,
      leverage: found.position.leverage,
      positionValue: found.position.positionValue,
      unrealizedPnl: found.position.unrealizedPnl,
      marginUsed: found.position.marginUsed,
      entryTime: found.position.entryTime,
    };
  }

  async fetchFills(user: string, coin: string): Promise<Fill[]> {
    if (this.config.mockMode) {
      await new Promise((r) => setTimeout(r, 100));
      if (HyperliquidGateway.mockFills.length > 0) {
        return HyperliquidGateway.mockFills.filter((f) => f.coin === coin);
      }
      HyperliquidGateway.mockFills = [
        {
          coin,
          px: BigInt("3000"),
          sz: BigInt("60000000000"),
          side: "buy",
          time: Date.now() - 60000,
          tid: 1,
          hash: "0xmockfill",
        },
      ];
      return HyperliquidGateway.mockFills.filter((f) => f.coin === coin);
    }

    const data = await this.fetchInfo({
      type: "userFills",
      user,
    });

    const fills = (data as any) ?? [];
    return fills
      .filter((f: any) => f.coin === coin)
      .map((f: any) => ({
        coin: f.coin,
        px: f.px,
        sz: f.sz,
        side: f.side,
        time: f.time,
        tid: f.tid,
        hash: f.hash,
      }));
  }

  async fetchOpenOrders(user: string, coin: string): Promise<OpenOrder[]> {
    if (this.config.mockMode) {
      await new Promise((r) => setTimeout(r, 100));
      const allOrders = HyperliquidGateway.mockOrders;
      if (allOrders.length > 0) {
        return allOrders.filter((o) => o.coin === coin);
      }
      return [];
    }

    const data = await this.fetchInfo({
      type: "openOrders",
      user,
    });

    const orders = (data as any) ?? [];
    return orders
      .filter((o: any) => o.coin === coin)
      .map((o: any) => ({
        coin: o.coin,
        orderId: o.orderId,
        side: o.side,
        px: o.px,
        sz: o.sz,
        status: o.status,
        reduceOnly: o.reduceOnly,
        isTrigger: o.isTrigger,
        triggerPx: o.triggerPx,
        origSz: o.origSz,
      }));
  }

  async fetchL2Book(coin: string): Promise<L2Book | null> {
    if (this.config.mockMode) {
      await new Promise((r) => setTimeout(r, 100));
      if (HyperliquidGateway.mockL2Book) {
        return HyperliquidGateway.mockL2Book;
      }
      // Mock order book around 3000 for ETH
      const mid = BigInt("3000");
      const bidLevels: L2BookEntry[] = [];
      const askLevels: L2BookEntry[] = [];
      for (let i = 1; i <= 10; i++) {
        bidLevels.push({
          px: mid - BigInt(i), // 2999, 2998, ... USD
          sz: BigInt("200000000000"), // 0.2 ETH per level — 0.1 ETH exposure fits in 1 level
          n: i,
        });
        askLevels.push({
          px: mid + BigInt(i), // 3001, 3002, ... USD
          sz: BigInt("200000000000"),
          n: i,
        });
      }
      HyperliquidGateway.mockL2Book = {
        coin,
        time: Date.now(),
        levels: [{ bidLevels, askLevels }],
      };
      return HyperliquidGateway.mockL2Book;
    }

    try {
      const data = await this.fetchInfo({
        type: "l2Book",
        coin,
      });

      const levels = (data as any).levels ?? [];
      return {
        coin,
        time: (data as any).time ?? Date.now(),
        levels: levels.map((l: any) => ({
          bidLevels: (l.bidLevels ?? []).map((b: any) => ({
            px: BigInt(b.px),
            sz: BigInt(b.sz),
            n: b.n,
          })),
          askLevels: (l.askLevels ?? []).map((a: any) => ({
            px: BigInt(a.px),
            sz: BigInt(a.sz),
            n: a.n,
          })),
        })),
      };
    } catch (err) {
      return null;
    }
  }

  /*──────────────────────────────────────────────
   Exchange API (signed, for order operations)
  ──────────────────────────────────────────────*/

  async placeStopLossOrder(
    request: PlaceStopOrderRequest,
  ): Promise<PlaceStopOrderResult> {
    if (this.config.mockMode) {
      await new Promise((r) => setTimeout(r, 300));
      HyperliquidGateway.mockOrders = [
        {
          coin: request.coin,
          orderId: 999,
          side: request.side,
          px: BigInt(request.stopPx),
          sz: BigInt(request.size),
          status: "open",
          reduceOnly: true,
          isTrigger: true,
          triggerPx: BigInt(request.stopPx),
          origSz: BigInt(request.size),
        },
      ];
      return { success: true, orderId: 999, status: "open" };
    }

    if (!this.config.privateKey) {
      throw new GatewayError(
        "hl_auth_failed",
        "No private key configured for exchange API",
        false,
        { operation: "placeStopLossOrder" },
      );
    }

    try {
      const action = this.buildOrderAction(request);
      const signature = await this.signAction(action);

      const response = await this.fetchExchange({
        action,
        signature,
        nonce: this.nonce++,
      });

      if ((response as any).status === "ok") {
        const data = (response as any).data ?? {};
        return {
          success: true,
          orderId:
            data.statuses?.[0]?.resting?.orderId ??
            data.statuses?.[0]?.filled?.orderId,
          status: data.statuses?.[0]?.resting ? "open" : "filled",
        };
      }

      return { success: false, error: (response as any).error ?? "Unknown exchange error" };
    } catch (err) {
      if (err instanceof GatewayError) throw err;
      throw new GatewayError(
        "hl_request_failed",
        err instanceof Error ? err.message : String(err),
        true,
        { operation: "placeStopLossOrder" },
      );
    }
  }

  async placeMarketOrder(
    request: PlaceMarketOrderRequest,
  ): Promise<PlaceMarketOrderResult> {
    if (this.config.mockMode) {
      await new Promise((r) => setTimeout(r, 400));
      // Mock: market close fills immediately, position goes to zero
      HyperliquidGateway.mockPosition = {
        coin: request.coin,
        entryPx: BigInt("3000"),
        leverage: 5,
        positionValue: BigInt("0"),
        unrealizedPnl: BigInt("0"),
        marginUsed: BigInt("0"),
      };
      HyperliquidGateway.mockOrders = [];
      return { success: true, orderId: Date.now(), status: "filled" };
    }

    if (!this.config.privateKey) {
      throw new GatewayError(
        "hl_auth_failed",
        "No private key configured for exchange API",
        false,
        { operation: "placeMarketOrder" },
      );
    }

    try {
      const action = this.buildMarketOrderAction(request);
      const signature = await this.signAction(action);

      const response = await this.fetchExchange({
        action,
        signature,
        nonce: this.nonce++,
      });

      if ((response as any).status === "ok") {
        const data = (response as any).data ?? {};
        return {
          success: true,
          orderId:
            data.statuses?.[0]?.resting?.orderId ??
            data.statuses?.[0]?.filled?.orderId,
          status: data.statuses?.[0]?.resting ? "open" : "filled",
        };
      }

      return { success: false, error: (response as any).error ?? "Unknown exchange error" };
    } catch (err) {
      if (err instanceof GatewayError) throw err;
      throw new GatewayError(
        "hl_request_failed",
        err instanceof Error ? err.message : String(err),
        true,
        { operation: "placeMarketOrder" },
      );
    }
  }

  async cancelOrder(
    request: CancelOrderRequest,
  ): Promise<CancelOrderResult> {
    if (this.config.mockMode) {
      await new Promise((r) => setTimeout(r, 300));
      HyperliquidGateway.mockOrders = HyperliquidGateway.mockOrders.filter(
        (o) => !(o.coin === request.coin && o.orderId === request.orderId),
      );
      return { success: true };
    }

    if (!this.config.privateKey) {
      throw new GatewayError(
        "hl_auth_failed",
        "No private key configured for exchange API",
        false,
        { operation: "cancelOrder" },
      );
    }

    try {
      const action = this.buildCancelAction(request);
      const signature = await this.signAction(action);

      const response = await this.fetchExchange({
        action,
        signature,
        nonce: this.nonce++,
      });

      if ((response as any).status === "ok") {
        return { success: true };
      }

      return { success: false, error: (response as any).error ?? "Unknown exchange error" };
    } catch (err) {
      if (err instanceof GatewayError) throw err;
      throw new GatewayError(
        "hl_request_failed",
        err instanceof Error ? err.message : String(err),
        true,
        { operation: "cancelOrder" },
      );
    }
  }

  /*──────────────────────────────────────────────
   Private: HTTP helpers
  ──────────────────────────────────────────────*/

  private async fetchInfo(body: unknown): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      this.config.requestTimeoutMs,
    );

    try {
      const res = await fetch(`${this.config.apiUrl}/info`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!res.ok) {
        throw new GatewayError(
          "hl_request_failed",
          `Hyperliquid info API returned ${res.status}`,
          true,
          { status: res.status },
        );
      }

      return await res.json();
    } catch (err) {
      clearTimeout(timeout);
      if (err instanceof GatewayError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new GatewayError(
          "hl_request_failed",
          "Hyperliquid info API request timed out",
          true,
        );
      }
      throw new GatewayError(
        "hl_request_failed",
        err instanceof Error ? err.message : String(err),
        true,
      );
    }
  }

  private async fetchExchange(body: unknown): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      this.config.requestTimeoutMs,
    );

    try {
      const res = await fetch(`${this.config.apiUrl}/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!res.ok) {
        throw new GatewayError(
          "hl_request_failed",
          `Hyperliquid exchange API returned ${res.status}`,
          true,
          { status: res.status },
        );
      }

      return await res.json();
    } catch (err) {
      clearTimeout(timeout);
      if (err instanceof GatewayError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new GatewayError(
          "hl_request_failed",
          "Hyperliquid exchange API request timed out",
          true,
        );
      }
      throw new GatewayError(
        "hl_request_failed",
        err instanceof Error ? err.message : String(err),
        true,
      );
    }
  }

  /*──────────────────────────────────────────────
   Private: action builders
  ──────────────────────────────────────────────*/

  private buildOrderAction(request: PlaceStopOrderRequest): unknown {
    return {
      type: "order",
      order: {
        coin: request.coin,
        is_buy: request.side === "buy",
        sz: request.size,
        limit_px: request.stopPx,
        order_type: {
          trigger: {
            trigger_px: request.stopPx,
            is_market: false,
            tpsl: "sl",
          },
        },
        reduce_only: request.isReduceOnly,
      },
      nonce: this.nonce,
      timestamp: Date.now(),
    };
  }

  private buildMarketOrderAction(request: PlaceMarketOrderRequest): unknown {
    return {
      type: "order",
      order: {
        coin: request.coin,
        is_buy: request.side === "buy",
        sz: request.size,
        limit_px: "0", // market order
        order_type: {
          gtc: {}, // good-till-cancelled market
        },
        reduce_only: request.isReduceOnly,
      },
      nonce: this.nonce,
      timestamp: Date.now(),
    };
  }

  private buildCancelAction(request: CancelOrderRequest): unknown {
    return {
      type: "cancel",
      coin: request.coin,
      orderId: request.orderId,
      nonce: this.nonce,
      timestamp: Date.now(),
    };
  }

  /*──────────────────────────────────────────────
   Private: signing
  ──────────────────────────────────────────────*/

  private async signAction(action: unknown): Promise<string> {
    // Hyperliquid signs using Ethereum secp256k1 over the canonical action JSON.
    // For the hackathon demo, we use SHA-256 + Web Crypto as a placeholder.
    // Production should use ethers.js/viem for proper keccak256 + secp256k1.
    const message = JSON.stringify(action);
    const encoded = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);

    const privateKey = this.config.privateKey!;
    const keyBuffer = hexToBytes(privateKey);

    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyBuffer,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"],
    );

    const signature = await crypto.subtle.sign(
      { name: "ECDSA", hash: { name: "SHA-256" } },
      cryptoKey,
      hashBuffer,
    );

    return bytesToHex(new Uint8Array(signature));
  }

  static create(config: GatewayConfig): HyperliquidGateway {
    return new HyperliquidGateway(config);
  }
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
