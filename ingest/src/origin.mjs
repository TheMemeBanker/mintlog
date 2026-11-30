// Origin enrichment for tokens that matter (migrated or >$20k): where the creator's SOL came from (funding wallet,
// which links creator wallets into networks) and the on-chain first buys on the bonding curve (bundle check that does
// not depend on any trade stream). mainnet-beta only (publicnode returns nothing for getSignaturesForAddress).
import { db, now, openForRead } from "./db.mjs";
await openForRead();
setTimeout(() => { console.log("origin: hard exit"); process.exit(0); }, 3 * 60 * 1000);
const URL = "https://api.mainnet-beta.solana.com";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;
async function rpc(method, params) {
  for (let i = 0; i < 3; i++) {
    calls++;
    try {
      const r = await fetch(URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(15000) });
      const j = await r.json();
      if (j.error?.code === 429 || r.status === 429) { await sleep(2500); continue; }
      return j.result ?? null;
    } catch { await sleep(1000); }
  }
  return null;
}
const PUMP = new Set(["6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P", "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA", "CebN5WGQ4jvEPvsVU4EoHEpgzq1VV7AbicfhtW4xC9iM", "ComputeBudget111111111111111111111111111111", "11111111111111111111111111111111", "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"]);
async function allSigs(addr, maxPages) {
  let out = [], before = undefined;
  for (let p = 0; p < maxPages; p++) {
    const page = await rpc("getSignaturesForAddress", [addr, { limit: 1000, ...(before ? { before } : {}) }]);
    if (!page) return null;
    out = out.concat(page);
    if (page.length < 1000) return out;
    before = page[page.length - 1].signature;
    await sleep(300);
  }
  return out.concat([{ truncated: true }]);
}
function solDeltas(tx) {
  const keys = tx.transaction.message.accountKeys.map((k) => k.pubkey);
  return keys.map((k, i) => ({ k, d: (tx.meta.postBalances[i] - tx.meta.preBalances[i]) / 1e9 }));
}
const limit = Number(process.argv[2] ?? 8);
const rows = (await db.execute({ sql: `SELECT t.mint, t.creator, t.bonding_curve, t.create_sig, t.created_at, c.origin_at corigin FROM tokens t LEFT JOIN creators c ON c.wallet=t.creator WHERE (t.migrated_at IS NOT NULL OR t.mcap_usd>20000) AND t.origin_at IS NULL AND t.created_at IS NOT NULL ORDER BY COALESCE(t.migrated_at,0) DESC, t.mcap_usd DESC LIMIT ?`, args: [limit] })).rows;
let done = 0;
for (const r of rows) {
  /* ---- creator funding (once per creator) */
  if (r.creator && r.corigin == null) {
    const sigs = await allSigs(r.creator, 3);
    let funder = null, fundedAt = null, fundedSol = null, busy = 0, txCount = null;
    if (sigs) {
      const trunc = sigs[sigs.length - 1]?.truncated; const real = sigs.filter((s) => !s.truncated);
      txCount = real.length; busy = trunc ? 1 : 0;
      if (!trunc && real.length) {
        const oldest = real[real.length - 1];
        const tx = await rpc("getTransaction", [oldest.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 }]);
        if (tx) {
          const d = solDeltas(tx); const me = d.find((x) => x.k === r.creator);
          if (me && me.d > 0) { const src = d.filter((x) => x.k !== r.creator && x.d < 0).sort((a, b) => a.d - b.d)[0]; if (src) { funder = src.k; fundedSol = Math.round(me.d * 1e4) / 1e4; fundedAt = oldest.blockTime ?? null; } }
        }
      }
    }
    await db.execute({ sql: `UPDATE creators SET funder=?, funded_at=?, funded_sol=?, funder_busy=?, tx_count=?, origin_at=? WHERE wallet=?`, args: [funder, fundedAt, fundedSol, busy, txCount, now(), r.creator] });
    await sleep(400);
  }
  /* ---- first buys on the curve */
  let cbBuyers = null, cbSol = null, cbSame = null, first = null, createSlot = null;
  if (r.bonding_curve) {
    const sigs = await allSigs(r.bonding_curve, 6);
    if (sigs && !sigs[sigs.length - 1]?.truncated) {
      const asc = sigs.slice().reverse();
      const ci = r.create_sig ? asc.findIndex((s) => s.signature === r.create_sig) : 0;
      const window = asc.slice(Math.max(0, ci), Math.max(0, ci) + 26);
      const buys = [];
      for (const s of window) {
        if (s.err) continue;
        const tx = await rpc("getTransaction", [s.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 }]);
        await sleep(250);
        if (!tx) continue;
        const payer = tx.transaction.message.accountKeys[0]?.pubkey;
        const d = solDeltas(tx); const curve = d.find((x) => x.k === r.bonding_curve);
        const paid = d.find((x) => x.k === payer)?.d ?? 0;
        if (s.signature === r.create_sig) { createSlot = s.slot; continue; }
        if (curve && curve.d > 0.004 && paid < -0.004) buys.push({ wallet: payer, sol: Math.round(-paid * 1e4) / 1e4, slot: s.slot, sig: s.signature });
      }
      if (createSlot == null && window[0]) createSlot = window[0].slot;
      const early = buys.filter((b) => createSlot != null && b.slot <= createSlot + 2 && b.wallet !== r.creator);
      cbBuyers = new Set(early.map((b) => b.wallet)).size; cbSol = Math.round(early.reduce((a, b) => a + b.sol, 0) * 1e4) / 1e4;
      cbSame = new Set(buys.filter((b) => b.slot === createSlot && b.wallet !== r.creator).map((b) => b.wallet)).size;
      first = JSON.stringify(buys.slice(0, 15).map((b) => ({ ...b, ds: createSlot != null ? b.slot - createSlot : null, creator: b.wallet === r.creator })));
    }
  }
  await db.execute({ sql: `UPDATE tokens SET cb_buyers=?, cb_sol=?, cb_same_slot=?, first_buyers=?, create_slot=?, origin_at=? WHERE mint=?`, args: [cbBuyers, cbSol, cbSame, first, createSlot, now(), r.mint] });
  done++;
}
console.log(`origin ${done}/${rows.length} (${calls} rpc calls)`);
process.exit(0);
