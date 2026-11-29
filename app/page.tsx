"use client";

// app/page — WICK main screen
//
// Two consumers of one state:
//   1. the G2 renderer (SDK containers) — what the glasses actually show
//   2. this DOM — a faithful mirror, used in a plain browser and for the
//      simulator's webview window
//
// The glasses canvas is 576×288. The DOM mirrors that geometry exactly so the
// two never disagree.

import { useCallback, useEffect, useRef, useState } from "react";
import { wickG2, G2_MENU } from "../lib/even-hub";
import {
  buildViewModel,
  bootViewModel,
  type G2ViewModel,
  type WickReconcile,
} from "../lib/display/view-model";

const USER = "0xdemo";
const COIN = "ETH";

export default function WICKPage() {
  const [vm, setVm] = useState<G2ViewModel | null>(null);
  const [connected, setConnected] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Latest raw reconcile payload — the recovery call needs the exact
  // fixed-point exposure size, not the display string.
  const latest = useRef<WickReconcile | null>(null);
  const recoverRef = useRef<
    (action: "close_at_market" | "keep_limit") => Promise<void>
  >(async () => {});

  const reconcile = useCallback(async () => {
    try {
      const res = await fetch("/api/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: USER, coin: COIN }),
        cache: "no-store",
      });

      if (!res.ok) throw new Error(`reconcile failed: ${res.status}`);

      const data = (await res.json()) as WickReconcile;
      latest.current = data;

      const next = buildViewModel(data);
      setVm(next);
      await wickG2.render(next);
    } catch (err) {
      const message = err instanceof Error ? err.message : "reconcile failed";
      console.error("[WICK] reconcile failed:", message);
      setError(message);
    }
  }, []);

  const handleRecover = useCallback(
    async (action: "close_at_market" | "keep_limit") => {
      setRecovering(true);
      setError(null);

      try {
        const body: Record<string, unknown> = {
          user: USER,
          coin: COIN,
          action,
        };

        if (action === "close_at_market") {
          const exposure = latest.current?.gap?.remainingExposure;
          if (!exposure || exposure === "0") {
            setReceipt("nothing to close — exposure is already zero");
            return;
          }
          body["size"] = exposure;
          body["side"] = "sell";
        }

        const res = await fetch("/api/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const data = await res.json();

        setReceipt(
          data.flatVerified
            ? `FLAT VERIFIED · exchange re-read confirms zero exposure`
            : data.verified
              ? `${action} confirmed · position still open`
              : `${action} rejected · ${data.error ?? "not verified"}`,
        );

        // Re-read the exchange and re-render. FLAT_VERIFIED is only shown when
        // the position is actually gone — never because an API said "ok".
        await reconcile();
      } catch (err) {
        const message = err instanceof Error ? err.message : "recovery failed";
        console.error("[WICK] recovery failed:", message);
        setError(message);
      } finally {
        setRecovering(false);
      }
    },
    [reconcile],
  );

  recoverRef.current = handleRecover;

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const cleanups: Array<() => void> = [];

    const boot = async () => {
      const bridgeOk = await wickG2.init();
      if (cancelled) return;
      setConnected(bridgeOk);

      // The data mode badge has to be on the glass from the first frame.
      let mockMode = false;
      try {
        const health = await fetch("/api/health", { cache: "no-store" });
        const payload = await health.json();
        mockMode = payload.mode === "mock";
      } catch {
        /* the reconcile response carries the authoritative mode */
      }
      if (cancelled) return;

      // Menu handlers are registered before the page exists so a tap that
      // arrives immediately after the page is created is never dropped.
      cleanups.push(
        wickG2.onAction(G2_MENU.CLOSE_AT_MARKET, () => {
          void recoverRef.current("close_at_market");
        }),
      );
      cleanups.push(
        wickG2.onAction(G2_MENU.KEEP_LIMIT, () => {
          void recoverRef.current("keep_limit");
        }),
      );

      // Create the page immediately: the simulator ignores input until an
      // event-capturing container exists.
      await wickG2.render(bootViewModel(mockMode));

      await reconcile();
      if (cancelled) return;

      timer = setInterval(reconcile, 5000);
    };

    void boot();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      cleanups.forEach((fn) => fn());
    };
  }, [reconcile]);

  if (!vm) {
    return (
      <div className="g2-screen">
        <div className="g2-content">WICK · connecting…</div>
      </div>
    );
  }

  return (
    <div className="wick-page">
      {/* Faithful mirror of the 576×288 glasses canvas. */}
      <div className="wick-canvas">
        <div className="wick-row wick-header">{vm.header}</div>

        <div className="wick-box wick-hero">
          <div className="wick-hero-state">{vm.hero}</div>
          <div className="wick-hero-story">{vm.story}</div>
        </div>

        <div className="wick-row wick-position">{vm.position}</div>
        <div className="wick-row wick-coverage">{vm.coverage}</div>
        <div className="wick-row wick-orders">{vm.orders}</div>

        <div className="wick-box wick-footer">
          <div>{vm.footer}</div>
          <div>{vm.principle}</div>
        </div>
      </div>

      {/* Browser-only controls. Never present on the glasses. */}
      {!connected && (
        <div className="wick-browser-actions">
          <button
            className="g2-button-primary"
            onClick={() => void handleRecover("close_at_market")}
            disabled={recovering || !vm.actionable}
          >
            {recovering ? "CLOSING…" : "CLOSE AT MARKET"}
          </button>
          <button
            className="g2-button-secondary"
            onClick={() => void handleRecover("keep_limit")}
            disabled={recovering || !vm.actionable}
          >
            KEEP LIMIT
          </button>
          {receipt && <div className="wick-receipt">{receipt}</div>}
          {error && <div className="wick-error">{error}</div>}
        </div>
      )}
    </div>
  );
}
