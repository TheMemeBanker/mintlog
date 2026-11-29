"use client";
import { useEffect, useMemo, useState } from "react";
import { Header, Footer } from "@/components/Chrome";
import { LaunchTable } from "@/components/TokenRow";
import { useData, type Stats, type Token } from "@/lib/data";

export default function Launches() {
  const { data: latest } = useData<Token[]>("latest.json");
  const { data: s } = useData<Stats>("stats.json");
  const [q, setQ] = useState(""); const [minSol, setMinSol] = useState(0); const [only, setOnly] = useState("all");
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(id); }, []);
  const rows = useMemo(() => (latest ?? []).filter((t) => (!q || `${t.name} ${t.symbol} ${t.mint} ${t.creator}`.toLowerCase().includes(q.toLowerCase())) && (t.initial_sol ?? 0) >= minSol && (only === "all" || (only === "migrated" ? !!t.migrated_at : only === "market" ? t.mcap_usd != null : true))), [latest, q, minSol, only]);
  return (
    <div className="wrap">
      <Header />
      <section className="sec">
        <div className="sec-h"><h2>Launches</h2><span className="lab">the last {latest?.length ?? 0} mints, newest first</span></div>
        <div className="filters">
          <input placeholder="name, symbol, mint or creator" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 260 }} />
          <select value={minSol} onChange={(e) => setMinSol(Number(e.target.value))}><option value={0}>any dev buy</option><option value={1}>dev buy ≥ 1 SOL</option><option value={2}>≥ 2 SOL</option><option value={5}>≥ 5 SOL</option><option value={10}>≥ 10 SOL</option></select>
          <select value={only} onChange={(e) => setOnly(e.target.value)}><option value="all">all</option><option value="market">with market data</option><option value="migrated">migrated only</option></select>
          <span className="lab">{rows.length} shown</span>
        </div>
        <LaunchTable rows={rows} now={now} solUsd={s?.sol_usd} />
      </section>
      <Footer generated={s?.generated} />
    </div>
  );
}
