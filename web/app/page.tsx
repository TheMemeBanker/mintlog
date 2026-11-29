"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Header, Footer } from "@/components/Chrome";
import { LaunchTable, TokenCell } from "@/components/TokenRow";
import { HourlyBars } from "@/components/Charts";
import { ago, mins, nfmt, pct, useData, usd, type Stats, type Token, type Trending } from "@/lib/data";

export default function Home() {
  const { data: s } = useData<Stats>("stats.json");
  const { data: latest } = useData<Token[]>("latest.json");
  const { data: mig } = useData<Token[]>("migrations.json");
  const { data: tr } = useData<Trending>("trending.json");
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(id); }, []);
  const rate = s?.migration_rate.h24;
  return (
    <div className="wrap">
      <Header live={s ? `LOGGED SINCE ${new Date((s.since ?? s.generated) * 1000).toISOString().slice(0, 10)}` : undefined} />
      <section className="hero">
        <span className="lab" style={{ color: "var(--cyan)" }}>Solana · pump.fun and migrations · refreshed every 10 min</span>
        <h1 style={{ marginTop: 10 }}>Every launch, <em>logged.</em></h1>
        <p>Each new mint is written down the second it lands: creator, dev buy, metadata, then price, liquidity, volume and whether it ever makes it off the curve. The tape never sleeps and nothing here is hand-typed.</p>
      </section>
      <section className="sec" style={{ paddingTop: 8 }}>
        <div className="stats">
          <div><span className="lab">Launches · last hour</span><b className="cyan">{nfmt(s?.launches.h1)}</b><small>{nfmt(s?.launches.h24)} in 24h</small></div>
          <div><span className="lab">Migrations · 24h</span><b className="amber">{nfmt(s?.migrations.h24)}</b><small>{nfmt(s?.migrations.d7)} in 7d</small></div>
          <div><span className="lab">Migration rate · 24h</span><b>{rate == null ? "—" : `${(rate * 100).toFixed(2)}%`}</b><small>{s && s.since && s.generated - s.since < 86400 ? `log is ${Math.max(1, Math.round((s.generated - s.since) / 3600))}h old, rate settles after a day` : "of launches that reached a pool"}</small></div>
          <div><span className="lab">Median time to migrate</span><b>{mins(s?.median_min_to_migrate_7d)}</b><small>7-day window</small></div>
          <div><span className="lab">Dead within an hour</span><b>{nfmt(s?.market.dead24h)}</b><small>24h launches with under $1k liquidity</small></div>
          <div><span className="lab">Serial creators · 7d</span><b>{nfmt(s?.creators.serial7d)}</b><small>wallets with 5+ launches</small></div>
        </div>
      </section>
      <section className="sec">
        <div className="sec-h"><h2>Launches per hour</h2><Link href="/analytics/" className="more">Full analytics →</Link></div>
        <div className="card" style={{ padding: 10 }}>{s ? <HourlyBars series={s.hourly} /> : <div className="notice">Loading…</div>}</div>
      </section>
      <section className="sec">
        <div className="sec-h"><h2>The tape</h2><span className="lab">latest {Math.min(40, latest?.length ?? 0)} launches</span><Link href="/launches/" className="more">All launches →</Link></div>
        <LaunchTable rows={(latest ?? []).slice(0, 40)} now={now} solUsd={s?.sol_usd} />
      </section>
      <div className="grid2">
        <section className="sec">
          <div className="sec-h"><h2>Just migrated</h2><Link href="/migrations/" className="more">More →</Link></div>
          <div className="tbl"><table><thead><tr><th>Token</th><th className="num">Mcap</th><th className="num">To migrate</th><th className="num">When</th></tr></thead><tbody>
            {(mig ?? []).slice(0, 12).map((t) => <tr key={t.mint}><td><TokenCell t={t} /></td><td className="num">{usd(t.mcap_usd)}</td><td className="num">{t.mtm != null ? `${t.mtm}m` : "—"}</td><td className="num">{ago(t.migrated_at, now)}</td></tr>)}
            {(mig ?? []).length === 0 && <tr><td colSpan={4} style={{ color: "var(--muted)" }}>No migrations logged yet.</td></tr>}
          </tbody></table></div>
        </section>
        <section className="sec">
          <div className="sec-h"><h2>Moving now</h2><Link href="/trending/" className="more">Trending →</Link></div>
          <div className="tbl"><table><thead><tr><th>Token</th><th className="num">Mcap</th><th className="num">Vol 24h</th><th className="num">1h</th></tr></thead><tbody>
            {(tr?.by_vol ?? []).slice(0, 12).map((t) => <tr key={t.mint}><td><TokenCell t={t} /></td><td className="num">{usd(t.mcap_usd)}</td><td className="num">{usd(t.vol24_usd)}</td><td className={`num ${t.price_chg_1h != null ? (t.price_chg_1h >= 0 ? "up" : "down") : ""}`}>{pct(t.price_chg_1h)}</td></tr>)}
            {(tr?.by_vol ?? []).length === 0 && <tr><td colSpan={4} style={{ color: "var(--muted)" }}>Market data arrives on the first sweep.</td></tr>}
          </tbody></table></div>
        </section>
      </div>
      <Footer generated={s?.generated} />
    </div>
  );
}
