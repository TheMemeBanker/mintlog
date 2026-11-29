"use client";
import { useEffect, useState } from "react";
import { Header, Footer } from "@/components/Chrome";
import { LaunchTable } from "@/components/TokenRow";
import { useData, type Trending } from "@/lib/data";

export default function TrendingPage() {
  const { data: tr } = useData<Trending>("trending.json");
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(id); }, []);
  return (
    <div className="wrap">
      <Header />
      <section className="sec"><div className="sec-h"><h2>Top volume · launched in the last 24h</h2></div><LaunchTable rows={tr?.by_vol ?? []} now={now} /></section>
      <section className="sec"><div className="sec-h"><h2>Biggest · launched in the last 7d</h2></div><LaunchTable rows={tr?.by_mcap ?? []} now={now} /></section>
      <section className="sec"><div className="sec-h"><h2>Movers · 1h, liquidity over $5k</h2></div><LaunchTable rows={tr?.movers ?? []} now={now} /></section>
      <Footer generated={tr?.generated} />
    </div>
  );
}
