"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header, Footer } from "@/components/Chrome";
import { Swap } from "@/components/Swap";
import { ago, dataUrl, mins, nfmt, pct, price, short, sol, usd, type Holder, type Risk, type TokenDetail } from "@/lib/data";

type Pair = { pairAddress: string; dexId: string; url: string; priceUsd?: string; marketCap?: number; fdv?: number; liquidity?: { usd?: number }; volume?: { h24?: number; h6?: number; h1?: number }; txns?: { h24?: { buys: number; sells: number }; h1?: { buys: number; sells: number } }; priceChange?: { m5?: number; h1?: number; h6?: number; h24?: number }; pairCreatedAt?: number; info?: { websites?: { url: string }[]; socials?: { type: string; url: string }[]; imageUrl?: string }; baseToken: { address: string; name: string; symbol: string } };
type Chain = { supply: number | null; holders: Holder[]; mintAuth: boolean | null; freezeAuth: boolean | null; largestIsPool: boolean };
type Rc = { holders: Holder[]; total: number | null; score: number | null; risks: Risk[]; insiders: number | null; lpLocked: number | null; mintAuth: boolean; freezeAuth: boolean; supply: number | null; creator: string | null; rugged: boolean };
const RPCS = ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"];
async function rpc(method: string, params: unknown[]) {
  for (const url of RPCS) { try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(12000) }); const j = await r.json(); if (j.result !== undefined) return j.result; } catch {} }
  return null;
}

function Copy({ v }: { v: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className="addr" onClick={() => { try { void navigator.clipboard?.writeText(v); setOk(true); setTimeout(() => setOk(false), 1200); } catch {} }} title="Click to copy">{ok ? "copied" : v}</button>;
}

function Inner() {
  const mint = useSearchParams().get("m") ?? "";
  const [d, setD] = useState<TokenDetail | null | undefined>(undefined);
  const [pair, setPair] = useState<Pair | null | undefined>(undefined);
  const [chain, setChain] = useState<Chain | null>(null);
  const [rc, setRc] = useState<Rc | null | undefined>(undefined);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => { const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000); return () => clearInterval(id); }, []);
  useEffect(() => {
    if (!mint) return;
    fetch(dataUrl(`t/${mint}.json`)).then((r) => (r.ok ? r.json() : null)).then(setD).catch(() => setD(null));
    fetch(`https://api.dexscreener.com/tokens/v1/solana/${mint}`).then((r) => r.json()).then((ps: Pair[]) => { const best = (ps ?? []).sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0]; setPair(best ?? null); }).catch(() => setPair(null));
    const rcFetch = async (): Promise<unknown> => {
      for (let i = 0; i < 3; i++) {
        const r = await fetch(`https://api.rugcheck.xyz/v1/tokens/${mint}/report`, { headers: { accept: "application/json" } }).catch(() => null);
        if (r?.ok) return r.json();
        if (r && r.status !== 400 && r.status !== 429) return null;
        await new Promise((res) => setTimeout(res, 4000)); // cold report: RugCheck generates on first hit
      }
      return null;
    };
    rcFetch().then((raw) => { const j = raw as { mint?: string; token?: { decimals?: number; supply?: number }; topHolders?: unknown[]; totalHolders?: number; score_normalised?: number; score?: number; risks?: Risk[]; graphInsidersDetected?: number; markets?: { lp?: { lpLockedPct?: number } }[]; mintAuthority?: unknown; freezeAuthority?: unknown; creator?: string; rugged?: boolean } | null;
      if (!j || !j.mint) { setRc(null); return; }
      const dec = j.token?.decimals ?? 6;
      setRc({ holders: ((j.topHolders ?? []) as { address: string; owner?: string; uiAmount?: number; pct?: number; insider?: boolean }[]).slice(0, 20).map((h) => ({ address: h.address, owner: h.owner ?? null, amount: h.uiAmount ?? null, pct: h.pct ?? null, insider: !!h.insider })), total: j.totalHolders ?? null, score: j.score_normalised ?? j.score ?? null, risks: (j.risks ?? []).map((r: Risk) => ({ name: r.name, level: r.level, score: r.score, description: r.description })), insiders: j.graphInsidersDetected ?? null, lpLocked: j.markets?.[0]?.lp?.lpLockedPct ?? null, mintAuth: !!j.mintAuthority, freezeAuth: !!j.freezeAuthority, supply: j.token?.supply != null ? Number(j.token.supply) / 10 ** dec : null, creator: j.creator ?? null, rugged: !!j.rugged });
    }).catch(() => setRc(null));
    (async () => {
      // Free public RPCs refuse the indexed holder calls from a browser origin, so holders and supply come from the
      // server-side snapshot; the browser only reads the mint account for authorities, which every RPC allows.
      const info = await rpc("getAccountInfo", [mint, { encoding: "jsonParsed" }]);
      const parsed = info?.value?.data?.parsed?.info;
      setChain({ supply: parsed?.supply && parsed?.decimals != null ? Number(parsed.supply) / 10 ** parsed.decimals : null, holders: [], mintAuth: parsed ? !!parsed.mintAuthority : null, freezeAuth: parsed ? !!parsed.freezeAuthority : null, largestIsPool: false });
    })();
  }, [mint]);
  if (!mint) return <div className="notice">Add a mint: /t/?m=&lt;address&gt;</div>;
  const name = d?.name ?? pair?.baseToken.name ?? short(mint); const sym = (d?.symbol ?? pair?.baseToken.symbol ?? "").replace(/^\$/, "");
  const img = d?.image ?? pair?.info?.imageUrl ?? null;
  const mcap = pair?.marketCap ?? pair?.fdv ?? d?.mcap_usd ?? null; const liq = pair?.liquidity?.usd ?? d?.liq_usd ?? null;
  const p = pair?.priceUsd ? Number(pair.priceUsd) : d?.price_usd ?? null;
  const holders: Holder[] = rc?.holders?.length ? rc.holders : d?.top_holders ?? [];
  const largestIsPool = (holders[0]?.pct ?? 0) >= 30;
  const top10 = holders.length ? holders.filter((h) => !(h.pct != null && h.pct >= 30)).slice(0, 10).reduce((s, h) => s + (h.pct ?? 0), 0) : d?.top10_pct ?? null;
  const supply = rc?.supply ?? chain?.supply ?? d?.supply ?? null;
  const mintAuth = rc ? rc.mintAuth : chain?.mintAuth ?? (d?.mint_auth == null ? null : !!d.mint_auth);
  const freezeAuth = rc ? rc.freezeAuth : chain?.freezeAuth ?? (d?.freeze_auth == null ? null : !!d.freeze_auth);
  const totalHolders = rc?.total ?? d?.holders ?? null;
  const score = rc?.score ?? d?.rug_score ?? null;
  const risks: Risk[] = rc?.risks ?? d?.risks ?? [];
  const insiders = rc?.insiders ?? d?.insiders ?? null;
  const lpLocked = rc?.lpLocked ?? d?.lp_locked_pct ?? null;
  const creator = d?.creator ?? rc?.creator ?? null;
  const socials = [...(pair?.info?.websites ?? []).map((w) => ({ t: "web", u: w.url })), ...(pair?.info?.socials ?? []).map((s) => ({ t: s.type, u: s.url }))];
  if (!socials.length) { if (d?.website) socials.push({ t: "web", u: d.website }); if (d?.twitter) socials.push({ t: "twitter", u: d.twitter }); if (d?.telegram) socials.push({ t: "telegram", u: d.telegram }); }
  const status = d?.migrated_at ? "migrated" : pair ? (pair.dexId === "pumpfun" ? "on curve" : "pooled") : d ? "logged" : "unknown";
  return (
    <>
      <section className="sec" style={{ paddingBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          {img ? <img src={img} alt="" width={64} height={64} style={{ borderRadius: 14, objectFit: "cover", border: "1px solid var(--line)" }} referrerPolicy="no-referrer" /> : <span className="ph" style={{ width: 64, height: 64, borderRadius: 14, display: "grid", placeItems: "center", background: "var(--panel-2)", border: "1px solid var(--line)" }}>{sym.slice(0, 3)}</span>}
          <div style={{ minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: "clamp(22px, 3vw, 34px)", letterSpacing: "-.02em" }}>{name} <span className="mono" style={{ color: "var(--muted)", fontSize: "60%" }}>${sym}</span></h1>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
              <span className={`pill ${status === "migrated" ? "amber" : status === "on curve" ? "cyan" : ""}`}>{status}</span>
              {d?.created_at ? <span className="lab">launched {ago(d.created_at, now)} ago</span> : pair?.pairCreatedAt ? <span className="lab">pair {ago(Math.floor(pair.pairCreatedAt / 1000), now)} old</span> : null}
              {d?.mtm != null && <span className="lab">migrated in {mins(d.mtm)}</span>}
              {socials.map((s) => <a key={s.u} href={s.u} target="_blank" rel="noopener noreferrer" className="pill">{s.t}</a>)}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 14, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}><Copy v={mint} /><Swap mint={mint} symbol={sym || "TOKEN"} /></div>
      </section>
      <div className="stats" style={{ marginBottom: 16 }}>
        <div><span className="lab">Price</span><b>{price(p)}</b><small className={pair?.priceChange?.h1 != null ? (pair.priceChange.h1 >= 0 ? "up" : "down") : undefined}>{pair?.priceChange ? `${pct(pair.priceChange.h1)} 1h · ${pct(pair.priceChange.h24)} 24h` : pair === null ? "no DexScreener pair" : "no recent trades"}</small></div>
        <div><span className="lab">Market cap</span><b>{usd(mcap)}</b><small>peak seen {usd(d?.peak_mcap_usd)}</small></div>
        <div><span className="lab">Liquidity</span><b>{usd(liq)}</b><small>{pair?.dexId ?? d?.dex ?? "—"}</small></div>
        <div><span className="lab">Volume 24h</span><b>{usd(pair?.volume?.h24 ?? d?.vol24_usd)}</b><small>{nfmt(pair?.txns?.h24?.buys ?? d?.buys24)} buys · {nfmt(pair?.txns?.h24?.sells ?? d?.sells24)} sells</small></div>
        <div><span className="lab">Dev buy at launch</span><b>{sol(d?.initial_sol)}</b><small>{d?.initial_buy_tokens ? `${(d.initial_buy_tokens / 1e6).toFixed(1)}M tokens` : "—"}</small></div>
        <div><span className="lab">Top 10 holders</span><b className={top10 != null && top10 > 40 ? "down" : undefined}>{top10 == null ? "—" : `${top10.toFixed(1)}%`}</b><small>{totalHolders != null ? `${nfmt(totalHolders)} holders · pool excluded` : "pool account excluded"}</small></div>
      </div>
      <div className="grid2">
        <div className="card" style={{ padding: 0, overflow: "hidden", minHeight: 420 }}>
          {pair ? <iframe title="chart" src={`https://dexscreener.com/solana/${pair.pairAddress}?embed=1&theme=dark&info=0&trades=0`} style={{ width: "100%", height: 460, border: 0, display: "block" }} loading="lazy" /> : <div className="notice" style={{ margin: 18 }}>{pair === undefined ? "Loading chart…" : "No DexScreener pair yet for this mint."}</div>}
        </div>
        <div style={{ display: "grid", gap: 16 }}>
          <div className="card">
            <span className="lab">Security</span>
            <dl className="kv" style={{ marginTop: 10 }}>
              <dt>Risk score</dt><dd className={score == null ? undefined : score >= 50 ? "down" : "up"}>{score == null ? (rc === undefined ? "…" : "—") : `${score} / 100${rc?.rugged ? " · RUGGED" : ""}`}</dd>
              <dt>Mint authority</dt><dd className={mintAuth === false ? "up" : mintAuth ? "down" : undefined}>{mintAuth == null ? "…" : mintAuth ? "ACTIVE" : "revoked"}</dd>
              <dt>Freeze authority</dt><dd className={freezeAuth === false ? "up" : freezeAuth ? "down" : undefined}>{freezeAuth == null ? "…" : freezeAuth ? "ACTIVE" : "revoked"}</dd>
              <dt>LP locked</dt><dd className={lpLocked == null ? undefined : lpLocked >= 90 ? "up" : "down"}>{lpLocked == null ? "—" : `${lpLocked.toFixed(0)}%`}</dd>
              <dt>Insider networks</dt><dd className={insiders ? "down" : undefined}>{insiders == null ? "—" : insiders === 0 ? "none detected" : nfmt(insiders)}</dd>
              <dt>Supply</dt><dd>{supply != null ? nfmt(Math.round(supply)) : "…"}</dd>
              <dt>Largest account</dt><dd>{holders[0] ? `${holders[0].pct?.toFixed(1)}% ${largestIsPool ? "(pool)" : ""}` : rc === undefined ? "…" : "—"}</dd>
              <dt>Creator</dt><dd>{creator ? <Link href={`/c/?w=${creator}`}>{short(creator, 6)}</Link> : "—"}</dd>
              <dt>Creator history</dt><dd>{d?.creator_stats ? `${nfmt(d.creator_stats.launches)} launches · ${nfmt(d.creator_stats.migrations)} migrated` : "not in log"}</dd>
              <dt>Launch tx</dt><dd>{d?.create_sig ? <a href={`https://solscan.io/tx/${d.create_sig}`} target="_blank" rel="noopener noreferrer">solscan</a> : "—"}</dd>
            </dl>
          </div>
          {risks.length > 0 && (
            <div className="card">
              <span className="lab">Flags (RugCheck)</span>
              <ul style={{ margin: "8px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
                {risks.map((r) => <li key={r.name} style={{ display: "flex", gap: 10, alignItems: "baseline", fontSize: 13 }}><span className={`pill ${r.level === "danger" ? "red" : r.level === "warn" ? "amber" : ""}`}>{r.level ?? "info"}</span><span><b style={{ fontWeight: 600 }}>{r.name}</b>{r.description ? <span style={{ color: "var(--muted)" }}> · {r.description}</span> : null}</span></li>)}
              </ul>
            </div>
          )}
          <div className="card">
            <span className="lab">Top holders</span>
            <div className="tbl" style={{ marginTop: 10, border: 0 }}><table><tbody>
              {holders.slice(0, 10).map((h, i) => <tr key={h.address}><td className="mono" style={{ color: "var(--muted)", width: 28 }}>{i + 1}</td><td className="mono"><a href={`https://solscan.io/account/${h.address}`} target="_blank" rel="noopener noreferrer">{short(h.address, 5)}</a>{i === 0 && largestIsPool ? <span className="pill" style={{ marginLeft: 8 }}>pool</span> : null}{h.insider ? <span className="pill red" style={{ marginLeft: 8 }}>insider</span> : null}</td><td className="num">{h.pct == null ? "—" : `${h.pct.toFixed(2)}%`}</td></tr>)}
              {holders.length === 0 && <tr><td style={{ color: "var(--muted)" }}>{rc === undefined ? "Reading holders…" : "No holder report available for this mint yet."}</td></tr>}
            </tbody></table></div>
          </div>
        </div>
      </div>
      {d?.origin_at != null && (
        <section className="sec" style={{ paddingBottom: 0 }}>
          <div className="sec-h"><h2>First buys on the curve</h2><span className="lab">read from the chain: the transactions right after the create</span></div>
          <div className="stats" style={{ marginBottom: 12 }}>
            <div><span className="lab">Same-block buyers</span><b className={(d.cb_same_slot ?? 0) >= 2 ? "down" : undefined}>{d.cb_same_slot == null ? "—" : nfmt(d.cb_same_slot)}</b><small>wallets that bought in the create block (not the creator)</small></div>
            <div><span className="lab">Bundle (first 3 blocks)</span><b className={(d.cb_buyers ?? 0) >= 3 ? "down" : undefined}>{d.cb_buyers == null ? "—" : `${nfmt(d.cb_buyers)} wallets`}</b><small>{d.cb_sol != null ? `${sol(d.cb_sol)} in` : "—"}</small></div>
            <div><span className="lab">Create block</span><b className="mono" style={{ fontSize: 16 }}>{d.create_slot ?? "—"}</b><small>{d.first_buyers && d.first_buyers.length ? `${d.first_buyers.length} buys shown` : "no buys found"}</small></div>
          </div>
          {d.first_buyers && d.first_buyers.length > 0 && (
            <div className="tbl"><table><thead><tr><th>#</th><th>Block +</th><th>Wallet</th><th className="num">SOL</th><th>Tx</th></tr></thead><tbody>
              {d.first_buyers.map((b, i) => <tr key={b.sig}><td className="mono" style={{ color: "var(--muted)" }}>{i + 1}</td><td className="num">{b.ds ?? "—"}</td><td className="mono"><a href={`https://solscan.io/account/${b.wallet}`} target="_blank" rel="noopener noreferrer">{short(b.wallet, 5)}</a>{b.creator ? <span className="pill amber" style={{ marginLeft: 6 }}>creator</span> : null}{b.ds != null && b.ds <= 2 && !b.creator ? <span className="pill red" style={{ marginLeft: 6 }}>early</span> : null}</td><td className="num">{b.sol.toFixed(4)}</td><td><a href={`https://solscan.io/tx/${b.sig}`} target="_blank" rel="noopener noreferrer" className="mono" style={{ fontSize: 12 }}>view</a></td></tr>)}
            </tbody></table></div>
          )}
        </section>
      )}
      {d?.early_done != null && (
        <section className="sec" style={{ paddingBottom: 0 }}>
          <div className="sec-h"><h2>First two minutes</h2><span className="lab">every trade on the curve from launch, captured live</span></div>
          <div className="stats" style={{ marginBottom: 12 }}>
            <div><span className="lab">Buyers</span><b>{nfmt(d.early_buyers)}</b><small>{nfmt(d.early_trades)} trades</small></div>
            <div><span className="lab">SOL in</span><b className="cyan">{sol(d.early_sol)}</b><small>{sol(d.early_sell_sol)} sold back</small></div>
            <div><span className="lab">Bundle</span><b className={(d.bundle_buyers ?? 0) >= 3 ? "down" : undefined}>{(d.bundle_buyers ?? 0) >= 3 ? `${d.bundle_buyers} wallets` : "none"}</b><small>{(d.bundle_buyers ?? 0) > 0 ? `${sol(d.bundle_sol)} within 2 s of launch` : "no buys within 2 s of launch"}</small></div>
            <div><span className="lab">Creator</span><b className={d.dev_sold_early ? "down" : "up"}>{d.dev_sold_early ? "SOLD" : "held"}</b><small>in the first two minutes</small></div>
          </div>
          {d.early.length > 0 && (
            <div className="tbl"><table><thead><tr><th>#</th><th>t+</th><th>Side</th><th>Wallet</th><th className="num">SOL</th><th className="num">Mcap (SOL)</th><th>Tx</th></tr></thead><tbody>
              {d.early.map((e) => <tr key={e.seq}><td className="mono" style={{ color: "var(--muted)" }}>{e.seq}</td><td className="num">{(e.ms / 1000).toFixed(1)}s</td><td><span className={`pill ${e.side === "buy" ? "green" : "red"}`}>{e.side}</span>{e.trader && e.trader === d.creator ? <span className="pill amber" style={{ marginLeft: 6 }}>creator</span> : null}</td><td className="mono"><a href={`https://solscan.io/account/${e.trader}`} target="_blank" rel="noopener noreferrer">{short(e.trader, 5)}</a></td><td className="num">{e.sol.toFixed(3)}</td><td className="num">{e.mcap_sol != null ? e.mcap_sol.toFixed(1) : "—"}</td><td>{e.sig ? <a href={`https://solscan.io/tx/${e.sig}`} target="_blank" rel="noopener noreferrer" className="mono" style={{ fontSize: 12 }}>view</a> : "—"}</td></tr>)}
            </tbody></table></div>
          )}
        </section>
      )}
      {d?.description && <div className="card" style={{ marginTop: 16 }}><span className="lab">Description (from the token's metadata)</span><p style={{ margin: "8px 0 0", color: "var(--body)", whiteSpace: "pre-wrap" }}>{d.description}</p></div>}
      {d?.siblings && d.siblings.length > 0 && (
        <section className="sec">
          <div className="sec-h"><h2>Same creator</h2><span className="lab">{d.siblings.length} other launches in the log</span></div>
          <div className="tbl"><table><thead><tr><th>Token</th><th className="num">Launched</th><th>Status</th><th className="num">Peak mcap</th></tr></thead><tbody>
            {d.siblings.map((t) => <tr key={t.mint}><td><Link href={`/t/?m=${t.mint}`}>{t.name ?? short(t.mint)} <span className="mono" style={{ color: "var(--muted)" }}>${t.symbol}</span></Link></td><td className="num">{ago(t.created_at, now)} ago</td><td>{t.migrated_at ? <span className="pill amber">migrated</span> : <span className="pill">curve</span>}</td><td className="num">{usd(t.peak_mcap_usd)}</td></tr>)}
          </tbody></table></div>
        </section>
      )}
      {d === null && pair === null && <div className="notice" style={{ marginTop: 16 }}>Not in the log and no DexScreener pair. Either the mint is wrong, it predates the log, or it was never traded.</div>}
    </>
  );
}
export default function TokenPage() {
  return (<div className="wrap"><Header /><Suspense fallback={<div className="notice">Loading…</div>}><Inner /></Suspense><Footer /></div>);
}
