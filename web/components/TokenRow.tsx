import Link from "next/link";
import { ago, pct, short, sol, usd, type Token } from "@/lib/data";

export function TokenCell({ t }: { t: Token }) {
  const sym = (t.symbol ?? "?").replace(/^\$/, "");
  return (
    <Link href={`/t/?m=${t.mint}`} className="tok" style={{ color: "inherit" }}>
      {t.image ? <img src={t.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = "hidden"; }} /> : <span className="ph">{sym.slice(0, 3)}</span>}
      <span style={{ minWidth: 0 }}><b>{t.name ?? short(t.mint)}</b><span>${sym} · {short(t.mint)}</span></span>
    </Link>
  );
}
function Early({ t }: { t: Token }) {
  if (t.early_done == null) return <span style={{ color: "var(--muted)" }}>—</span>;
  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
      <span className="mono" title="distinct buyers in the first 2 minutes">{t.early_buyers ?? 0}</span>
      {(t.bundle_buyers ?? 0) >= 3 && <span className="pill red" title={`${t.bundle_buyers} wallets bought within 2 s of launch (${(t.bundle_sol ?? 0).toFixed(1)} SOL)`}>bundle</span>}
      {t.dev_sold_early ? <span className="pill amber" title="creator sold within 2 minutes">dev sold</span> : null}
    </span>
  );
}
export function LaunchTable({ rows, now, showMtm, solUsd }: { rows: Token[]; now: number; showMtm?: boolean; solUsd?: number | null }) {
  const mcapOf = (t: Token) => t.mcap_usd ?? (t.mcap_sol_live != null && solUsd ? t.mcap_sol_live * solUsd : null);
  const hasEarly = rows.some((r) => r.early_done != null);
  return (
    <div className="tbl">
      <table>
        <thead><tr><th>Token</th><th>Age</th><th className="num">Dev buy</th><th className="num">Mcap</th><th className="num">Liq</th><th className="num">Vol 24h</th><th className="num">1h</th>{hasEarly && <th>Early</th>}<th>{showMtm ? "To migrate" : "Status"}</th><th className="hide-sm">Creator</th></tr></thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.mint}>
              <td><TokenCell t={t} /></td>
              <td className="num">{ago(t.created_at, now)}</td>
              <td className="num">{sol(t.initial_sol)}</td>
              <td className="num">{usd(mcapOf(t))}</td>
              <td className="num">{usd(t.liq_usd)}</td>
              <td className="num">{usd(t.vol24_usd)}</td>
              <td className={`num ${t.price_chg_1h != null ? (t.price_chg_1h >= 0 ? "up" : "down") : ""}`}>{pct(t.price_chg_1h)}</td>
              {hasEarly && <td><Early t={t} /></td>}
              <td>{showMtm ? <span className="mono">{t.mtm != null ? `${t.mtm} min` : "—"}</span> : t.migrated_at ? <span className="pill amber">migrated</span> : t.mcap_usd != null ? <span className="pill cyan">on curve</span> : t.mcap_sol_live != null ? <span className="pill cyan">trading</span> : <span className="pill">new</span>}</td>
              <td className="hide-sm"><Link href={`/c/?w=${t.creator}`} className="mono" style={{ fontSize: 12 }}>{short(t.creator)}</Link></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={10} style={{ color: "var(--muted)" }}>Nothing yet. The tape fills as launches land.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
