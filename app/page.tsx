"use client";

import { useState, useEffect, useCallback } from "react";
import type { ChainState } from "../lib/protocol/types";

type ExitState =
  | "UNPROTECTED"
  | "UNDER_COVERED"
  | "TRIGGERED_NOT_FILLED"
  | "PARTIALLY_EXITED"
  | "FLAT_VERIFIED";

interface EXITPROOFState {
  state: ExitState;
  coin: string;
  positionSize: string;
  entryPx: string;
  coveredSz: string;
  remainingExposure: string;
  exitOrderCount: number;
  reason: string;
  exitOrders: Array<{
    orderId: number;
    side: string;
    px: string;
    sz: string;
    remainingSz: string;
    status: string;
    reduceOnly: boolean;
    isTrigger?: boolean;
  }>;
  triggeredNotFilled: { detected: boolean; evidence: Record<string, unknown> } | null;
  executionPreview: {
    recommendedAction: "close_at_market" | "keep_limit";
    estFillPx: string;
    estSlippage: string;
    maxSlippage: string;
    withinSlippage: boolean;
  } | null;
  loading: boolean;
  error: string | null;
  mockMode: boolean;
}

const INITIAL_STATE: EXITPROOFState = {
  state: "FLAT_VERIFIED",
  coin: "ETH",
  positionSize: "0",
  entryPx: "0",
  coveredSz: "0",
  remainingExposure: "0",
  exitOrderCount: 0,
  reason: "Not connected",
  exitOrders: [],
  triggeredNotFilled: null,
  executionPreview: null,
  loading: false,
  error: null,
  mockMode: false,
};

export default function EXITPROOFPage() {
  const [state, setState] = useState<EXITPROOFState>(INITIAL_STATE);
  const [recovering, setRecovering] = useState(false);
  const [recoveryResult, setRecoveryResult] = useState<{
    success: boolean;
    action?: "close_at_market" | "keep_limit";
    verified: boolean;
    flatVerified: boolean;
    orderId?: number;
    error?: string;
    evidence?: Record<string, unknown>;
  } | null>(null);

  const reconcile = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await fetch("/api/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: "0xdemo", coin: "ETH" }),
      });

      if (!res.ok) {
        throw new Error(`Reconcile failed: ${res.status}`);
      }

      const data = await res.json();

      setState({
        state: data.state as ExitState,
        coin: data.coin,
        positionSize: data.gap?.positionSize ?? "0",
        entryPx: data.entryPx ?? "0",
        coveredSz: data.gap?.totalCoveredSz ?? "0",
        remainingExposure: data.gap?.remainingExposure ?? "0",
        exitOrderCount: data.gap?.exitOrderCount ?? 0,
        reason: data.gap?.reason ?? data.reason ?? "",
        exitOrders: data.exitOrders,
        triggeredNotFilled: data.triggeredNotFilled,
        executionPreview: data.executionPreview,
        loading: false,
        error: null,
        mockMode: data.mockMode ?? false,
      });
    } catch (err) {
      setState((s) => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : "Unknown error",
      }));
    }
  }, []);

  useEffect(() => {
    reconcile();
    const timer = setInterval(reconcile, 5000);
    return () => clearInterval(timer);
  }, [reconcile]);

  const handleRecover = async (action: "close_at_market" | "keep_limit") => {
    setRecovering(true);
    setRecoveryResult(null);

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

      setRecoveryResult({
        success: data.success ?? false,
        action: data.action,
        verified: data.verified ?? false,
        flatVerified: data.flatVerified ?? false,
        orderId: data.orderId,
        error: data.error,
        evidence: data.evidence,
      });

      await reconcile();
    } catch (err) {
      setRecoveryResult({
        success: false,
        verified: false,
        flatVerified: false,
        error: err instanceof Error ? err.message : "Recovery failed",
      });
    } finally {
      setRecovering(false);
    }
  };

  const isUnprotected = state.state === "UNPROTECTED";
  const isUnderCovered = state.state === "UNDER_COVERED";
  const isTriggeredNotFilled = state.state === "TRIGGERED_NOT_FILLED";
  const isPartiallyExited = state.state === "PARTIALLY_EXITED";
  const isFlat = state.state === "FLAT_VERIFIED";

  const showCloseButton =
    isUnprotected || isUnderCovered || isTriggeredNotFilled || isPartiallyExited;

  const canCloseAtMarket =
    showCloseButton &&
    state.executionPreview?.withinSlippage !== false;

  return (
    <div className="flex items-center justify-center bg-mono-bg text-mono-fg w-full h-full overflow-hidden">
      <div className="g2-screen">
        {/* Header */}
        <div className="g2-header">
          <div className="flex items-center gap-2">
            <span className="g2-title">EXITPROOF</span>
            <span className="g2-subtitle">· HYPERLIQUID TESTNET</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-mono-dim"></span>
            <span className="text-[10px] text-mono-dim uppercase tracking-wider">
              {state.mockMode ? "MOCK" : "LIVE"}
            </span>
          </div>
        </div>

        {/* Error */}
        {state.error && (
          <div className="g2-reason">ERROR: {state.error}</div>
        )}

        {/* State */}
        <div className={`g2-status ${state.mockMode ? "g2-status-verifying" : ""}`}>
          {state.state}
        </div>

        {/* Coin */}
        <div className="g2-detail">
          <span className="g2-detail-label">COIN</span>
          <div className="g2-detail-value">{state.coin}</div>
        </div>

        {/* Position */}
        <div className="g2-detail">
          <span className="g2-detail-label">POSITION</span>
          <div className="g2-detail-value">{state.positionSize}</div>
        </div>

        {/* Entry */}
        <div className="g2-detail">
          <span className="g2-detail-label">ENTRY</span>
          <div className="g2-detail-value">{state.entryPx}</div>
        </div>

        {/* Covered */}
        <div className="g2-detail">
          <span className="g2-detail-label">COVERED</span>
          <div className="g2-detail-value">{state.coveredSz}</div>
        </div>

        {/* Remaining exposure */}
        <div className="g2-detail">
          <span className="g2-detail-label">EXPOSURE</span>
          <div className="g2-detail-value">{state.remainingExposure}</div>
        </div>

        {/* Triggered-not-filled flag */}
        {state.triggeredNotFilled?.detected && (
          <div className="g2-reason">
            TRIGGERED, NOT FILLED — stop activated but exposure remains.
          </div>
        )}

        {/* Reason */}
        <div className="g2-reason">{state.reason}</div>

        {/* Execution preview */}
        {state.executionPreview && (
          <div className="g2-detail">
            <span className="g2-detail-label">PREVIEW</span>
            <div className="g2-detail-value">
              {state.executionPreview.recommendedAction === "close_at_market"
                ? `CLOSE @ ${state.executionPreview.estFillPx}`
                : "KEEP LIMIT"}
            </div>
            <div className="g2-detail-label" style={{ fontSize: "9px" }}>
              Slippage: {state.executionPreview.estSlippage} ppm (max {state.executionPreview.maxSlippage} ppm)
            </div>
            <div className="g2-detail-label" style={{ fontSize: "9px" }}>
              {state.executionPreview.withinSlippage ? "WITHIN SLIPPAGE" : "EXCEEDS SLIPPAGE"}
            </div>
          </div>
        )}

        {/* Action row */}
        <div className="g2-button-row">
          {isFlat ? (
            <button className="g2-button" disabled>FLAT VERIFIED</button>
          ) : showCloseButton ? (
            <>
              {canCloseAtMarket ? (
                <button
                  className="g2-button"
                  onClick={() => handleRecover("close_at_market")}
                  disabled={recovering}
                >
                  {recovering ? "CLOSING…" : "CLOSE AT MARKET"}
                </button>
              ) : (
                <button className="g2-button" disabled>
                  SLIPPAGE TOO HIGH
                </button>
              )}
              <button
                className="g2-button-secondary"
                onClick={() => handleRecover("keep_limit")}
                disabled={recovering}
              >
                KEEP LIMIT
              </button>
            </>
          ) : (
            <button className="g2-button" disabled>NO ACTION</button>
          )}
        </div>

        {/* Recovery result */}
        {recoveryResult && (
          <div className="g2-reason mt-2">
            {recoveryResult.success
              ? recoveryResult.flatVerified
                ? `FLAT VERIFIED — position closed on exchange (order #${recoveryResult.orderId})`
                : recoveryResult.verified
                  ? `RECOVERY VERIFIED — ${recoveryResult.action === "close_at_market" ? "market close" : "limit kept"} (order #${recoveryResult.orderId})`
                  : `RECOVERY SUBMITTED — awaiting exchange verification (order #${recoveryResult.orderId})`
              : `RECOVERY FAILED — ${recoveryResult.error}`}
          </div>
        )}

        {/* Hint */}
        <div className="g2-hint">
          {isFlat
            ? "SESSION SAFE"
            : showCloseButton
              ? "TAP TO RECOVER"
              : "TAP TO REFRESH"}
        </div>
      </div>
    </div>
  );
}
