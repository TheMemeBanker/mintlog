"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Header, Footer } from "@/components/Chrome";
import { LaunchTable } from "@/components/TokenRow";
import Link from "next/link";
import { ago, dataUrl, nfmt, short, sol, useData, type Token } from "@/lib/data";

type CreatorFile = { wallet: string; launches: number; migrations: number; first_seen: number; last_seen: number; sol_spent: number; funder?: string | null; funded_at?: number | null; funded_sol?: number | null; funder_busy?: number | null; tx_count?: number | null; origin_at?: number | null; funded_siblings?: { wallet: string; launches: number; migrations: number; funded_sol: number | null; funded_at: number | null }[]; tokens: Token[]; generated: number };
function Inner() {
  const w = useSearchParams().get("w") ?? "";
  const [c, setC] = useState<CreatorFile | null | undefined>(undefined);
  const { data: latest } = useData<Token[]>("latest.json");
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { if (!w) return; fetch(dataUrl(`c/${w}.json`)).then((r) => (r.ok ? r.json() : null)).then(setC).catch(() => setC(null)); }, [w]);
  const rows = c?.tokens ?? (latest ?? []).filter((t) => t.creator === w);
  const launches = c?.launches ?? rows.length; const migs = c?.migrations ?? rows.filter((t) => t.migrated_at).length;
  return (
    <>
      <section className="sec" style={{ paddingBottom: 8 }}>
        <span className="lab">Creator wallet</span>
        <h1 className="mono" style={{ margin: "6px 0 0", fontSize: "clamp(16px, 2.2vw, 24px)", overflowWrap: "anywhere" }}>{w || "—"}</h1>
        <div style={{ marginTop: 8 }}><a href={`https://solscan.io/account/${w}`} target="_blank" rel="noopener noreferrer" className="pill">solscan</a></div>
      </section>
      <div className="stats" style={{ marginBottom: 16 }}>
        <div><span className="lab">Launches logged</span><b>{nfmt(launches)}</b><small>{c ? "all time in the log" : "from the recent tape only"}</small></div>
        <div><span className="lab">Migrated</span><b className="amber">{nfmt(migs)}</b><small>{launches ? `${((100 * migs) / launches).toFixed(0)}% hit rate` : "—"}</small></div>
        <div><span className="lab">SOL into dev buys</span><b>{c ? sol(c.sol_spent) : sol(rows.reduce((s, t) => s + (t.initial_sol ?? 0), 0))}</b><small>sum of first buys</small></div>
        <div><span className="lab">Last launch</span><b>{ago(c?.last_seen ?? rows[0]?.created_at, now)}</b><small>first seen {ago(c?.first_seen ?? rows[rows.length - 1]?.created_at, now)} ago</small></div>
      </div>
      {c?.origin_at != null && (
        <div className="card" style={{ marginBottom: 16 }}>
          <span className="lab">Where the SOL came from</span>
          <dl className="kv" style={{ marginTop: 10 }}>
            <dt>Funding wallet</dt><dd>{c.funder ? <a href={`https://solscan.io/account/${c.funder}`} target="_blank" rel="noopener noreferrer">{short(c.funder, 6)}</a> : c.funder_busy ? "busy wallet (3,000+ txs), not traced" : "—"}</dd>
            <dt>First funding</dt><dd>{c.funded_sol != null ? `${sol(c.funded_sol)} · ${ago(c.funded_at, now)} ago` : "—"}</dd>
            <dt>Wallet activity</dt><dd>{c.tx_count != null ? `${nfmt(c.tx_count)}${c.funder_busy ? "+" : ""} txs` : "—"}</dd>
            <dt>Other creators from the same funder</dt><dd>{c.funded_siblings?.length ? nfmt(c.funded_siblings.length) : "none in the log"}</dd>
          </dl>
          {c.funded_siblings && c.funded_siblings.length > 0 && (
            <div className="tbl" style={{ marginTop: 12 }}><table><thead><tr><th>Creator</th><th className="num">Launches</th><th className="num">Migrated</th><th className="num">Funded</th></tr></thead><tbody>
              {c.funded_siblings.map((s) => <tr key={s.wallet}><td><Link href={`/c/?w=${s.wallet}`} className="mono">{short(s.wallet, 6)}</Link></td><td className="num">{nfmt(s.launches)}</td><td className="num">{nfmt(s.migrations)}</td><td className="num">{sol(s.funded_sol)}</td></tr>)}
            </tbody></table></div>
          )}
        </div>
      )}
      <LaunchTable rows={rows} now={now} />
      {!c && rows.length === 0 && <div className="notice" style={{ marginTop: 16 }}>This wallet is not in the current snapshot. The log only knows launches since it began.</div>}
    </>
  );
}
export default function CreatorPage() {
  return (<div className="wrap"><Header /><Suspense fallback={<div className="notice">Loading…</div>}><Inner /></Suspense><Footer /></div>);
}
