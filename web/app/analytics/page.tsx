"use client";
import { Header, Footer } from "@/components/Chrome";
import { DailyBars, HourlyBars, Hist } from "@/components/Charts";
import { mins, nfmt, useData, type Stats } from "@/lib/data";

export default function Analytics() {
  const { data: s } = useData<Stats>("stats.json");
  const r7 = s?.migration_rate.d7;
  return (
    <div className="wrap">
      <Header />
      <section className="sec">
        <div className="sec-h"><h2>Analytics</h2><span className="lab">computed from every logged launch; windows end at the snapshot time</span></div>
        <div className="stats" style={{ marginBottom: 16 }}>
          <div><span className="lab">Logged launches</span><b>{nfmt(s?.launches.total)}</b><small>since {s?.since ? new Date(s.since * 1000).toISOString().slice(0, 10) : "—"}</small></div>
          <div><span className="lab">Logged migrations</span><b className="amber">{nfmt(s?.migrations.total)}</b><small>{r7 == null ? "—" : `${(r7 * 100).toFixed(2)}%`} rate over 7d</small></div>
          <div><span className="lab">Reached $50k · 24h</span><b>{nfmt(s?.market.over50k24h)}</b><small>of {nfmt(s?.market.withMarket24h)} with market data</small></div>
          <div><span className="lab">Peaked over $1M · 7d</span><b className="cyan">{nfmt(s?.market.over1m7d)}</b><small>by peak market cap seen</small></div>
          <div><span className="lab">Active creators · 24h</span><b>{nfmt(s?.creators.active24h)}</b><small>{nfmt(s?.creators.repeat24h)} launched more than once</small></div>
          <div><span className="lab">Median time to migrate</span><b>{mins(s?.median_min_to_migrate_7d)}</b><small>7-day window</small></div>
          <div><span className="lab">Bundled launches · 24h</span><b className="down">{nfmt(s?.early?.bundled24h)}</b><small>of {nfmt(s?.early?.watched24h)} watched (3+ buyers within 2 s)</small></div>
          <div><span className="lab">Creator sold in 2 min · 24h</span><b>{nfmt(s?.early?.dev_sold24h)}</b><small>median first-2-min buyers {s?.early?.median_buyers ?? "—"}</small></div>
        </div>
        <div className="card" style={{ padding: 10, marginBottom: 16 }}><span className="lab" style={{ padding: "6px 10px", display: "block" }}>Launches per hour · 7 days</span>{s ? <HourlyBars series={s.hourly} hours={168} /> : null}</div>
        <div className="card" style={{ padding: 10, marginBottom: 16 }}><span className="lab" style={{ padding: "6px 10px", display: "block" }}>Launches per day · 30 days, migrated share in amber</span>{s ? <DailyBars rows={s.daily} /> : null}</div>
        <div className="grid2">
          <div className="card"><span className="lab">Hour of day (UTC) · 7d launches</span><div style={{ marginTop: 12 }}>{s ? <Hist rows={s.hour_of_day.map((h) => ({ b: String(h.h).padStart(2, "0"), n: h.n }))} /> : null}</div></div>
          <div className="card"><span className="lab">Dev buy at launch (SOL) · 7d</span><div style={{ marginTop: 12 }}>{s ? <Hist rows={s.initial_sol_hist} order={["<0.5", "0.5-1", "1-2", "2-5", "5-10", "10+"]} /> : null}</div></div>
          <div className="card"><span className="lab">Launch to migration · 7d</span><div style={{ marginTop: 12 }}>{s ? <Hist rows={s.mtm_hist} order={["<5m", "5-15m", "15-60m", "1-6h", "6-24h", "1d+"]} /> : null}</div></div>
        </div>
      </section>
      <Footer generated={s?.generated} />
    </div>
  );
}
