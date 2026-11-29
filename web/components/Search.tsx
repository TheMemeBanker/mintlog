"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Paste a mint or a wallet. Mints are routed to the token page; anything flagged as a wallet goes to the creator page. */
export function Search({ compact = false }: { compact?: boolean }) {
  const r = useRouter();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"token" | "wallet">("token");
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v)) return;
    r.push(kind === "wallet" ? `/c/?w=${v}` : `/t/?m=${v}`);
  };
  return (
    <form onSubmit={go} className="search" role="search" aria-label="Look up a mint or wallet">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={compact ? "mint or wallet" : "paste a mint or creator wallet"} spellCheck={false} autoComplete="off" />
      <select value={kind} onChange={(e) => setKind(e.target.value as "token" | "wallet")} aria-label="Lookup type"><option value="token">token</option><option value="wallet">wallet</option></select>
      <button type="submit" className="btn primary" style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}>Go</button>
    </form>
  );
}
