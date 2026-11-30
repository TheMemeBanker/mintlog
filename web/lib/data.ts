"use client";
import { useEffect, useState } from "react";

export type Token = {
  mint: string; name: string | null; symbol: string | null; image: string | null; creator: string | null; created_at: number | null;
  initial_sol: number | null; initial_buy_tokens: number | null; mcap_sol_create: number | null; pool: string | null; migrated_at: number | null; mtm: number | null;
  price_usd: number | null; mcap_usd: number | null; liq_usd: number | null; vol24_usd: number | null; buys24: number | null; sells24: number | null;
  price_chg_1h: number | null; price_chg_24h: number | null; pair: string | null; dex: string | null; market_at: number | null; peak_mcap_usd: number | null;
  website: string | null; twitter: string | null; telegram: string | null; top10_pct: number | null; mint_auth: number | null; freeze_auth: number | null; supply: number | null;
  holders?: number | null; rug_score?: number | null; insiders?: number | null; lp_locked_pct?: number | null; enriched_at?: number | null;
  cb_buyers?: number | null; cb_sol?: number | null; cb_same_slot?: number | null; create_slot?: number | null; origin_at?: number | null;
  early_buyers?: number | null; early_sol?: number | null; early_sells?: number | null; early_sell_sol?: number | null; bundle_buyers?: number | null; bundle_sol?: number | null; dev_sold_early?: number | null; early_trades?: number | null; early_done?: number | null; mcap_sol_live?: number | null; mcap_live_at?: number | null;
};
export type Holder = { address: string; owner?: string | null; amount: number | null; pct: number | null; insider?: boolean };
export type Risk = { name: string; level?: string; score?: number; description?: string };
export type EarlyTrade = { sig: string | null; trader: string | null; side: string; sol: number; tokens: number; mcap_sol: number | null; ms: number; seq: number };
export type FirstBuy = { wallet: string; sol: number; slot: number; sig: string; ds: number | null; creator: boolean };
export type TokenDetail = Token & { early: EarlyTrade[]; first_buyers?: FirstBuy[] | null; sol_usd?: number | null; description?: string | null; uri?: string | null; create_sig?: string | null; migrate_sig?: string | null; bonding_curve?: string | null; enriched_at?: number | null; top_holders: Holder[] | null; risks?: Risk[] | null; creator_stats: { wallet: string; launches: number; migrations: number; first_seen: number; last_seen: number; sol_spent: number } | null; siblings: Token[]; events: { type: string; ts: number; sig: string | null }[]; generated: number };
export type Stats = {
  generated: number; since: number | null; sol_usd?: number | null;
  early?: { watched24h: number; bundled24h: number; dev_sold24h: number; median_buyers: number | null; median_sol: number | null };
  launches: { h1: number; h24: number; d7: number; total: number }; migrations: { h24: number; d7: number; total: number };
  migration_rate: { h24: number | null; d7: number | null }; median_min_to_migrate_7d: number | null;
  hourly: { t: number; launches: number; migrations: number }[]; daily: { d: number; launches: number; migrated: number }[];
  hour_of_day: { h: number; n: number }[]; initial_sol_hist: { b: string; n: number }[]; mtm_hist: { b: string; n: number }[];
  creators: { active24h: number; repeat24h: number; serial7d: number }; market: { withMarket24h: number; over50k24h: number; over1m7d: number; dead24h: number };
};
export type Trending = { generated: number; by_vol: Token[]; by_mcap: Token[]; movers: Token[] };
export type Network = { funder: string; creators: number; launches: number; migrations: number; sol: number | null; first_funded: number | null };
export type Creators = { generated: number; networks?: Network[]; serial: { wallet: string; launches7d: number; migrated7d: number; sol7d: number; last: number }[]; winners: { wallet: string; launches: number; migrations: number; first_seen: number; last_seen: number; sol_spent: number }[] };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const bucket = () => Math.floor(Date.now() / 300000);
export function dataUrl(name: string) { return `${BASE}/data/${name}?t=${bucket()}`; }

export function useData<T>(name: string | null): { data: T | null; error: string | null } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!name) return;
    let gone = false;
    fetch(dataUrl(name)).then(async (r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }).then((j) => { if (!gone) setData(j); }).catch((e) => { if (!gone) setError(String(e.message ?? e)); });
    return () => { gone = true; };
  }, [name]);
  return { data, error };
}

/* ---- formatting */
export const usd = (v: number | null | undefined, d = 0) => (v == null ? "—" : v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(1)}K` : `$${v.toFixed(d)}`);
export const sol = (v: number | null | undefined) => (v == null ? "—" : `${v.toFixed(v >= 10 ? 1 : 2)} SOL`);
export const pct = (v: number | null | undefined) => (v == null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(v > 100 ? 0 : 1)}%`);
export const nfmt = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-US"));
export const short = (a: string | null | undefined, n = 4) => (a ? `${a.slice(0, n)}…${a.slice(-n)}` : "—");
export function ago(ts: number | null | undefined, nowS = Math.floor(Date.now() / 1000)) {
  if (!ts) return "—";
  const s = Math.max(0, nowS - ts);
  if (s < 60) return `${s}s`; if (s < 3600) return `${Math.floor(s / 60)}m`; if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`; return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
}
export const mins = (m: number | null | undefined) => (m == null ? "—" : m < 60 ? `${Math.round(m)}m` : m < 1440 ? `${(m / 60).toFixed(1)}h` : `${(m / 1440).toFixed(1)}d`);
export const price = (v: number | null | undefined) => { if (v == null) return "—"; if (v >= 1) return `$${v.toFixed(2)}`; if (v >= 0.0001) return `$${v.toFixed(6)}`; const e = Math.floor(Math.log10(v)); const z = -e - 1; return `$0.0${z > 0 ? `(${z})` : ""}${Math.round(v * 10 ** (-e + 3)).toString().slice(0, 4)}`; };
