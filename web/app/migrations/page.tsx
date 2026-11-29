"use client";
import { useEffect, useState } from "react";
import { Header, Footer } from "@/components/Chrome";
import { LaunchTable } from "@/components/TokenRow";
import { Hist } from "@/components/Charts";
import { useData, type Stats, type Token } from "@/lib/data";

export default function Migrations() {
  const { data: mig } = useData<Token[]>("migrations.json");
  const { data: s } = useData<Stats>("stats.json");
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(id); }, []);
  return (
    <div className="wrap">
      <Header />
      <section className="sec">
        <div className="sec-h"><h2>Migrations</h2><span className="lab">tokens that left the bonding curve for a pool, newest first</span></div>
        <div className="grid2" style={{ marginBottom: 16 }}>
          <div className="card"><span className="lab">Time from launch to migration · 7d</span><div style={{ marginTop: 12 }}>{s ? <Hist rows={s.mtm_hist} order={["<5m", "5-15m", "15-60m", "1-6h", "6-24h", "1d+"]} /> : null}</div></div>
          <div className="card"><span className="lab">Migrated per day · 30d</span><div style={{ marginTop: 12 }}>{s ? <Hist rows={s.daily.slice(-10).map((d) => ({ b: new Date(d.d * 1000).toISOString().slice(5, 10), n: d.migrated }))} /> : null}</div></div>
        </div>
        <LaunchTable rows={mig ?? []} now={now} showMtm />
      </section>
      <Footer generated={s?.generated} />
    </div>
  );
}
