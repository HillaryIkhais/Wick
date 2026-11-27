"use client";

import { useState, useEffect, useCallback } from "react";
import { detectProtectionState } from "../lib/core/detection";
import type { ChainState } from "../lib/protocol/types";

type ProtectionState = "PROTECTED" | "UNPROTECTED" | "VERIFYING" | "UNKNOWN";

interface FILLGUARDState {
  status: ProtectionState;
  coin: string;
  positionSize: string;
  entryPx: string;
  stopPx?: string;
  stopSize?: string;
  stopOrderId?: number;
  missingProtection: boolean;
  reason: string;
  gap: {
    positionSize: string;
    stopSize: string;
    gapSize: string;
    reason: string;
  } | null;
  partialFillFailure: {
    detected: boolean;
    evidence: Record<string, unknown>;
  } | null;
  stopOrders: Array<{
    orderId: number;
    px: string;
    sz: string;
    side: string;
    status: string;
    reduceOnly: boolean;
  }>;
  loading: boolean;
  error: string | null;
  mockMode: boolean;
}

const INITIAL_STATE: FILLGUARDState = {
  status: "UNKNOWN",
  coin: "ETH",
  positionSize: "0",
  entryPx: "0",
  missingProtection: false,
  reason: "Not connected",
  gap: null,
  partialFillFailure: null,
  stopOrders: [],
  loading: false,
  error: null,
  mockMode: false,
};

export default function FILLGUARDPage() {
  const [state, setState] = useState<FILLGUARDState>(INITIAL_STATE);
  const [repairing, setRepairing] = useState(false);
  const [repairResult, setRepairResult] = useState<{
    success: boolean;
    verified: boolean;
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
        status: data.state as ProtectionState,
        coin: data.coin,
        positionSize: data.positionSize,
        entryPx: "0",
        stopPx: undefined,
        stopSize: undefined,
        stopOrderId: undefined,
        missingProtection: data.missingProtection,
        reason: data.reason,
        gap: data.gap
          ? {
              positionSize: data.gap.positionSize.toString(),
              stopSize: data.gap.stopSize.toString(),
              gapSize: data.gap.gapSize.toString(),
              reason: data.gap.reason,
            }
          : null,
        partialFillFailure: data.partialFillFailure,
        stopOrders: data.stopOrders,
        loading: false,
        error: null,
        mockMode: false,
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

  const handleRepair = async () => {
    if (!state.partialFillFailure && !state.missingProtection) return;

    setRepairing(true);
    setRepairResult(null);

    try {
      const res = await fetch("/api/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user: "0xdemo",
          coin: state.coin,
          stopPx: "2500",
          size: state.positionSize,
          side: "sell",
          isReduceOnly: true,
        }),
      });

      const data = await res.json();

      setRepairResult({
        success: data.success ?? false,
        verified: data.verified ?? false,
        orderId: data.orderId,
        error: data.error,
        evidence: data.evidence,
      });

      await reconcile();
    } catch (err) {
      setRepairResult({
        success: false,
        verified: false,
        error: err instanceof Error ? err.message : "Repair failed",
      });
    } finally {
      setRepairing(false);
    }
  };

  const isProtected = state.status === "PROTECTED";
  const isUnprotected = state.status === "UNPROTECTED";
  const isVerifying = state.status === "VERIFYING";
  const isUnknown = state.status === "UNKNOWN";
  const canRepair = isUnprotected && !repairing && !state.error;

  return (
    <div className="flex items-center justify-center bg-mono-bg text-mono-fg w-full h-full overflow-hidden">
      <div className="g2-screen">
        <div className="g2-header">
          <div className="flex items-center gap-2">
            <span className="g2-title">FILLGUARD</span>
            <span className="g2-subtitle">· HYPERLIQUID TESTNET</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-mono-dim"></span>
            <span className="text-[10px] text-mono-dim uppercase tracking-wider">
              DEMO
            </span>
          </div>
        </div>

        {state.error && (
          <div className="g2-reason">ERROR: {state.error}</div>
        )}

        <div className={`g2-status ${isProtected ? "g2-status-protected" : isUnprotected ? "g2-status-unprotected" : isVerifying ? "g2-status-verifying" : "g2-status-unknown"}`}>
          {isProtected ? "PROTECTED" : isUnprotected ? "UNPROTECTED" : isVerifying ? "VERIFYING" : "UNKNOWN"}
        </div>

        <div className="g2-detail">
          <span className="g2-detail-label">COIN</span>
          <div className="g2-detail-value">{state.coin}</div>
        </div>

        <div className="g2-detail">
          <span className="g2-detail-label">POSITION</span>
          <div className="g2-detail-value">{state.positionSize}</div>
        </div>

        <div className="g2-detail">
          <span className="g2-detail-label">ENTRY</span>
          <div className="g2-detail-value">{state.entryPx}</div>
        </div>

        <div className="g2-detail">
          <span className="g2-detail-label">STOP LOSS</span>
          <div className="g2-detail-value">
            {state.stopPx ? state.stopPx : "—"}
          </div>
        </div>

        {state.gap && (
          <div className="g2-reason">{state.gap.reason}</div>
        )}

        {state.partialFillFailure?.detected && (
          <div className="g2-reason">
            PARTIAL FILL FAILURE DETECTED — entry remainder cancelled, stop-loss removed.
            Position remains open unprotected.
          </div>
        )}

        {!state.gap && !state.partialFillFailure && state.reason && (
          <div className="g2-reason">{state.reason}</div>
        )}

        <div className="g2-button-row">
          {canRepair ? (
            <button className="g2-button" onClick={handleRepair} disabled={repairing}>
              {repairing ? "RE-ARMING…" : "RE-ARM STOP LOSS"}
            </button>
          ) : isProtected ? (
            <button className="g2-button" disabled>PROTECTION ACTIVE</button>
          ) : (
            <button className="g2-button" disabled>NO ACTION AVAILABLE</button>
          )}
        </div>

        {repairResult && (
          <div className="g2-reason mt-2">
            {repairResult.success
              ? repairResult.verified
                ? `REPAIRED & VERIFIED — stop-loss order #${repairResult.orderId} active on exchange`
                : `REPAIR SUBMITTED — awaiting exchange verification (order #${repairResult.orderId})`
              : `REPAIR FAILED — ${repairResult.error}`}
          </div>
        )}

        <div className="g2-hint">
          {isProtected
            ? "TAP TO REFRESH"
            : isUnprotected
              ? "TAP TO RE-ARM STOP LOSS"
              : "TAP TO RETRY"}
        </div>
      </div>
    </div>
  );
}
