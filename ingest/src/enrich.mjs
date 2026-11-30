// Enrichment for tokens that matter (migrated or >$20k mcap): holders, insiders, risks, LP lock from RugCheck's public
// report (free, no key), with authorities from RPC as a fallback. Public RPCs refuse getTokenLargestAccounts, RugCheck does not.
import { db, now, openForRead } from "./db.mjs";
await openForRead();
// a hung network call must never hold the publisher: hard stop
setTimeout(() => { console.log("enrich: hard exit after 5 min"); process.exit(0); }, 180000);
const RPCS = ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prim = (v) => (v == null ? null : typeof v === "number" || typeof v === "string" ? v : typeof v === "boolean" ? (v ? 1 : 0) : JSON.stringify(v));
async function rpc(method, params) {
  for (const url of RPCS) { try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(15000) }); const j = await r.json(); if (j.result !== undefined) return j.result; } catch {} }
  return null;
}
async function rugcheck(mint) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`https://api.rugcheck.xyz/v1/tokens/${mint}/report`, { signal: AbortSignal.timeout(20000), headers: { accept: "application/json" } });
      if (r.status === 429) { await sleep(5000); continue; }
      // 400 "unable to generate report" is usually a cold cache: the first call kicks off generation, a retry succeeds
      if (r.status === 400) { await sleep(4000); continue; }
      if (!r.ok) return null;
      const j = await r.json(); if (j && j.mint) return j;
      return null;
    } catch { await sleep(1500); }
  }
  return null;
}
const limit = Number(process.argv[2] ?? 15);
const BUDGET_MS = 2 * 60 * 1000; const started = Date.now();
const rows = (await db.execute({ sql: `SELECT mint FROM tokens WHERE (migrated_at IS NOT NULL OR mcap_usd>20000) AND (enriched_at IS NULL OR enriched_at < ?) ORDER BY COALESCE(migrated_at,0) DESC, mcap_usd DESC LIMIT ?`, args: [now() - 4 * 3600, limit] })).rows;
let done = 0, viaRc = 0;
for (const { mint } of rows) {
  if (Date.now() - started > BUDGET_MS) { console.log("enrich: time budget hit"); break; }
  const rc = await Promise.race([rugcheck(mint), new Promise((r) => setTimeout(() => r(null), 45000))]);
  let supply = null, holders = [], top10 = null, mintAuth = null, freezeAuth = null, total = null, score = null, risks = null, insiders = null, lpLocked = null, pad = null;
  if (rc) {
    viaRc++;
    const dec = rc.token?.decimals ?? 6; supply = rc.token?.supply != null ? Number(rc.token.supply) / 10 ** dec : null;
    holders = (rc.topHolders ?? []).slice(0, 20).map((h) => ({ address: h.address, owner: h.owner ?? null, amount: h.uiAmount ?? null, pct: h.pct ?? null, insider: !!h.insider }));
    const nonPool = holders.filter((h) => h.pct == null || h.pct < 30);
    top10 = nonPool.slice(0, 10).reduce((s, h) => s + (h.pct ?? 0), 0);
    mintAuth = rc.mintAuthority ? 1 : 0; freezeAuth = rc.freezeAuthority ? 1 : 0;
    total = rc.totalHolders ?? null; score = rc.score_normalised ?? rc.score ?? null;
    risks = JSON.stringify((rc.risks ?? []).map((r) => ({ name: r.name, level: r.level, score: r.score, description: r.description })));
    insiders = rc.graphInsidersDetected ?? null;
    const lp = rc.markets?.[0]?.lp; lpLocked = lp?.lpLockedPct ?? null; pad = rc.launchpad ?? rc.deployPlatform ?? null;
  } else {
    const info = await rpc("getAccountInfo", [mint, { encoding: "jsonParsed" }]); const parsed = info?.value?.data?.parsed?.info ?? null;
    if (parsed) { mintAuth = parsed.mintAuthority ? 1 : 0; freezeAuth = parsed.freezeAuthority ? 1 : 0; supply = parsed.supply != null ? Number(parsed.supply) / 10 ** (parsed.decimals ?? 6) : null; }
  }
  await db.execute({ sql: `UPDATE tokens SET supply=COALESCE(?,supply), top_holders=?, top10_pct=?, mint_auth=?, freeze_auth=?, holders=?, rug_score=?, risks=?, insiders=?, lp_locked_pct=?, launchpad_rc=?, enriched_at=? WHERE mint=?`,
    // without a RugCheck report, come back in ~30 min instead of waiting the full 4 h
    args: [prim(supply), holders.length ? JSON.stringify(holders) : null, prim(top10), prim(mintAuth), prim(freezeAuth), prim(total), prim(score), prim(risks), prim(insiders), prim(lpLocked), prim(pad), rc ? now() : now() - 3.5 * 3600, mint] });
  done++;
  await sleep(1500);
}
console.log(`enriched ${done}/${rows.length} (rugcheck ${viaRc})`);

process.exit(0);
