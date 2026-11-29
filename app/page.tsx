"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { wickG2 } from "../lib/even-hub";

type ExitState =
  | "UNPROTECTED"
  | "UNDER_COVERED"
  | "TRIGGERED_NOT_FILLED"
  | "PARTIALLY_EXITED"
  | "FLAT_VERIFIED";

interface WICKState {
  state: ExitState;
  coin: string;
  positionSize: string;
  entryPx: string;
  coveredSz: string;
  remainingExposure: string;
  exitOrderCount: number;
  reason: string;
  mockMode: boolean;
  loading: boolean;
  error: string | null;
}

const INITIAL_STATE: WICKState = {
  state: "FLAT_VERIFIED",
  coin: "ETH",
  positionSize: "0",
  entryPx: "0",
  coveredSz: "0",
  remainingExposure: "0",
  exitOrderCount: 0,
  reason: "Not connected",
  mockMode: false,
  loading: true,
  error: null,
};

export default function WICKPage() {
  const [state, setState] = useState<WICKState>(INITIAL_STATE);
  const [recovering, setRecovering] = useState(false);
  const closeButtonIdRef = useRef<number | null>(null);
  const keepLimitButtonIdRef = useRef<number | null>(null);

  // Initialize Even Hub bridge on mount
  useEffect(() => {
    const initG2 = async () => {
      await wickG2.init(process.env.NEXT_PUBLIC_WICK_MOCK === "1" ? "mock" : "live");
      
      // Set up event listener for G2 button taps
      // In live mode, buttons are rendered on G2 via menuObject
      // Button IDs are assigned dynamically during renderWICKDisplay
      if (!wickG2.isMockMode && wickG2.isInitialized) {
        // Register handlers for close_at_market (button ID 2) and keep_limit (button ID 3)
        // These IDs will match the buttonCounter in wickG2.renderWICKDisplay
        const unsubscribe1 = wickG2.onButtonTap(10, () => {
          console.log('[WICK-G2] Close button tapped');
          handleRecover("close_at_market");
        });
        
        const unsubscribe2 = wickG2.onButtonTap(11, () => {
          console.log('[WICK-G2] Keep limit button tapped');
          handleRecover("keep_limit");
        });

        // Store refs for potential cleanup
        closeButtonIdRef.current = 10;
        keepLimitButtonIdRef.current = 11;
        
        // Cleanup on unmount
        return () => {
          unsubscribe1();
          unsubscribe2();
        };
      }
      
      // Initial reconcile
      reconcile();

      // Poll every 5 seconds
      const timer = setInterval(reconcile, 5000);

      return () => clearInterval(timer);
    };

    initG2();
  }, []);

  const reconcile = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    
    try {
      const isMock = process.env.NEXT_PUBLIC_WICK_MOCK === "1";
      
      const endpoint = process.env.NEXT_PUBLIC_WICK_MOCK === "1" 
        ? "/api/reconcile" 
        : "/api/reconcile";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: "0xdemo", coin: "ETH" }),
      });

      if (!res.ok) {
        throw new Error(`Reconcile failed: ${res.status}`);
      }

      const data = await res.json();

      const newState: WICKState = {
        state: data.state as ExitState,
        coin: data.coin || "ETH",
        positionSize: data.gap?.positionSize || "0",
        entryPx: data.entryPx || "0",
        coveredSz: data.gap?.totalCoveredSz || "0",
        remainingExposure: data.gap?.remainingExposure || "0",
        exitOrderCount: data.gap?.exitOrderCount || 0,
        reason: data.gap?.reason || data.reason || "No data",
        mockMode: data.mockMode ?? isMock,
        loading: false,
        error: null,
      };

      setState(newState);

      // Update G2 display
      await wickG2.renderWICKDisplay({
        exitState: newState.state,
        coin: newState.coin,
        positionSize: newState.positionSize,
        positionEntry: newState.entryPx,
        coveredSize: newState.coveredSz,
        remainingExposure: newState.remainingExposure,
        reason: newState.reason,
        mockMode: newState.mockMode,
      });

    } catch (err) {
      setState(s => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : "Unknown error",
      }));
    }
  }, []);

  const handleRecover = async (action: "close_at_market" | "keep_limit") => {
    setRecovering(true);
    
    try {
      const body: Record<string, unknown> = {
        user: "0xdemo",
        coin: state.coin,
        action,
      };

      if (action === "close_at_market") {
        body["size"] = state.remainingExposure;
        body["side"] = "sell";
      }

      const res = await fetch("/api/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      
      if (data.flatVerified) {
        setState(s => ({
          ...s,
          state: "FLAT_VERIFIED",
          positionSize: "0",
          coveredSz: "0",
          remainingExposure: "0",
          reason: "Position closed on exchange",
        }));
      }
    } catch (err) {
      console.error("Recovery failed:", err);
    } finally {
      setRecovering(false);
    }
  };

  // Fallback buttons for browser preview (not on actual G2)
  const showBrowserButtons = !wickG2.isMockMode && wickG2.isInitialized && 
    (state.state === "UNPROTECTED" || 
     state.state === "UNDER_COVERED" || 
     state.state === "TRIGGERED_NOT_FILLED" ||
     state.state === "PARTIALLY_EXITED");

  if (state.loading) {
    return (
      <div className="g2-screen">
        <div className="g2-content">Loading WICK...</div>
      </div>
    );
  }

  const showCloseButton = 
    state.state === "UNPROTECTED" || 
    state.state === "UNDER_COVERED" || 
    state.state === "TRIGGERED_NOT_FILLED" ||
    state.state === "PARTIALLY_EXITED";

  return (
    <div className="g2-screen">
      <div className="g2-header">
        <span className="g2-title">WICK</span>
        <span className="g2-subtitle">· HYPERLIQUID TESTNET</span>
        <span className={`g2-mode ${state.mockMode ? "g2-mode-mocked" : "g2-mode-live"}`}>
          {state.mockMode ? "MOCK" : "LIVE"}
        </span>
      </div>

      <div className="g2-status">{state.state}</div>
      
      {state.error && (
        <div className="g2-error">ERROR: {state.error}</div>
      )}

      <div className="g2-details">
        <DetailRow label="COIN" value={state.coin} />
        <DetailRow label="POSITION" value={state.positionSize + " ETH"} />
        <DetailRow label="ENTRY" value={state.entryPx} />
        <DetailRow label="COVERED" value={state.coveredSz + " ETH"} />
        <DetailRow label="EXPOSURE" value={state.remainingExposure + " ETH"} />
      </div>

      <div className="g2-reason">{state.reason}</div>

      {/* Browser fallback buttons - shown only when not on actual G2 */}
      {showBrowserButtons && (
        <div className="g2-actions">
          <button 
            className="g2-button-primary"
            onClick={() => handleRecover("close_at_market")}
            disabled={recovering}
          >
            {recovering ? "CLOSING..." : "CLOSE AT MARKET"}
          </button>
          <button 
            className="g2-button-secondary"
            onClick={() => handleRecover("keep_limit")}
            disabled={recovering}
          >
            KEEP LIMIT
          </button>
        </div>
      )}

      {state.state === "FLAT_VERIFIED" && (
        <div className="g2-success">FLAT VERIFIED</div>
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="g2-detail">
      <span className="g2-label">{label}</span>
      <span className="g2-value">{value}</span>
    </div>
  );
}