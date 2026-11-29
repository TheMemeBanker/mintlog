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
export function LaunchTable({ rows, now, showMtm }: { rows: Token[]; now: number; showMtm?: boolean }) {
  return (
    <div className="tbl">
      <table>
        <thead><tr><th>Token</th><th>Age</th><th className="num">Dev buy</th><th className="num">Mcap</th><th className="num">Liq</th><th className="num">Vol 24h</th><th className="num">1h</th><th>{showMtm ? "To migrate" : "Status"}</th><th className="hide-sm">Creator</th></tr></thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.mint}>
              <td><TokenCell t={t} /></td>
              <td className="num">{ago(t.created_at, now)}</td>
              <td className="num">{sol(t.initial_sol)}</td>
              <td className="num">{usd(t.mcap_usd)}</td>
              <td className="num">{usd(t.liq_usd)}</td>
              <td className="num">{usd(t.vol24_usd)}</td>
              <td className={`num ${t.price_chg_1h != null ? (t.price_chg_1h >= 0 ? "up" : "down") : ""}`}>{pct(t.price_chg_1h)}</td>
              <td>{showMtm ? <span className="mono">{t.mtm != null ? `${t.mtm} min` : "—"}</span> : t.migrated_at ? <span className="pill amber">migrated</span> : t.mcap_usd != null ? <span className="pill cyan">on curve</span> : <span className="pill">new</span>}</td>
              <td className="hide-sm"><Link href={`/c/?w=${t.creator}`} className="mono" style={{ fontSize: 12 }}>{short(t.creator)}</Link></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={9} style={{ color: "var(--muted)" }}>Nothing yet. The tape fills as launches land.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
