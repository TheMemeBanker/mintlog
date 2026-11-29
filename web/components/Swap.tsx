"use client";
import { useState } from "react";

/**
 * Trade button: opens Jupiter's plugin with this mint pre-selected. Set JUP_REFERRAL (a referral account from
 * referral.jup.ag owned by the fee wallet) and the fee lands on every swap routed through the page; empty = no fee.
 */
export const JUP_REFERRAL = ""; // referral account public key (referral.jup.ag) — empty until the operator creates one
export const JUP_FEE_BPS = 75; // 0.75%, applied only when JUP_REFERRAL is set

declare global { interface Window { Jupiter?: { init: (o: Record<string, unknown>) => void } } }

export function Swap({ mint, symbol }: { mint: string; symbol: string }) {
  const [loading, setLoading] = useState(false);
  const open = async () => {
    setLoading(true);
    try {
      if (!window.Jupiter) {
        await new Promise<void>((res, rej) => { const s = document.createElement("script"); s.src = "https://plugin.jup.ag/plugin-v1.js"; s.async = true; s.onload = () => res(); s.onerror = () => rej(new Error("plugin failed to load")); document.head.appendChild(s); });
      }
      window.Jupiter?.init({
        displayMode: "modal",
        formProps: { initialInputMint: "So11111111111111111111111111111111111111112", initialOutputMint: mint, fixedMint: mint },
        ...(JUP_REFERRAL ? { referralAccount: JUP_REFERRAL, referralFee: JUP_FEE_BPS } : {}),
      });
    } catch {
      window.open(`https://jup.ag/swap/SOL-${mint}`, "_blank", "noopener,noreferrer");
    } finally { setLoading(false); }
  };
  return (
    <button type="button" className="btn primary" onClick={open} disabled={loading} title={`Swap SOL for ${symbol} on Jupiter`}>
      {loading ? "Opening…" : `Trade $${symbol}`}
    </button>
  );
}
