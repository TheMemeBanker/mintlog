// MINTLOG ingester: listens to every pump.fun create + migration (PumpPortal, free, keyless),
// fetches token metadata, and sweeps DexScreener for live market data on young tokens.
import { db, migrate, now } from "./db.mjs";

const WS_URL = "wss://pumpportal.fun/api/data";
const DEX_BATCH = "https://api.dexscreener.com/tokens/v1/solana/";
const log = (...a) => console.log(new Date().toISOString(), ...a);

await migrate();

/* ------------------------------------------------------------------ writes */
async function onCreate(j) {
  const ts = now();
  await db.batch([
    { sql: `INSERT OR IGNORE INTO tokens (mint,name,symbol,uri,creator,created_at,create_sig,initial_buy_tokens,initial_sol,mcap_sol_create,bonding_curve,pool)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [j.mint, j.name ?? null, j.symbol ?? null, j.uri ?? null, j.traderPublicKey ?? null, ts, j.signature ?? null,
             j.initialBuy ?? null, j.solAmount ?? null, j.marketCapSol ?? null, j.bondingCurveKey ?? null, j.pool ?? "pump"] },
    { sql: `INSERT INTO creators (wallet,launches,first_seen,last_seen,sol_spent) VALUES (?,1,?,?,?)
            ON CONFLICT(wallet) DO UPDATE SET launches=launches+1, last_seen=excluded.last_seen, sol_spent=sol_spent+excluded.sol_spent`,
      args: [j.traderPublicKey ?? "?", ts, ts, j.solAmount ?? 0] },
    { sql: `INSERT INTO events (mint,type,ts,sig,data) VALUES (?,?,?,?,?)`, args: [j.mint, "create", ts, j.signature ?? null, JSON.stringify(j)] },
  ], "write");
  metaQueue.push(j.mint);
}

async function onMigrate(j) {
  const ts = now();
  await db.batch([
    { sql: `UPDATE tokens SET migrated_at=COALESCE(migrated_at,?), migrate_sig=?, pool=? WHERE mint=?`, args: [ts, j.signature ?? null, j.pool ?? "pump-amm", j.mint] },
    { sql: `INSERT OR IGNORE INTO tokens (mint, created_at, migrated_at, migrate_sig, pool) VALUES (?,?,?,?,?)`, args: [j.mint, null, ts, j.signature ?? null, j.pool ?? "pump-amm"] },
    { sql: `UPDATE creators SET migrations=migrations+1 WHERE wallet=(SELECT creator FROM tokens WHERE mint=?)`, args: [j.mint] },
    { sql: `INSERT INTO events (mint,type,ts,sig,data) VALUES (?,?,?,?,?)`, args: [j.mint, "migrate", ts, j.signature ?? null, JSON.stringify(j)] },
  ], "write");
  marketQueue.add(j.mint);
}

/* --------------------------------------------------------------- metadata */
const metaQueue = [];
let metaBusy = 0;
async function metaWorker() {
  while (true) {
    const mint = metaQueue.shift();
    if (!mint) { await sleep(500); continue; }
    metaBusy++;
    try {
      const r = await db.execute({ sql: `SELECT uri FROM tokens WHERE mint=? AND meta_fetched IS NULL`, args: [mint] });
      const uri = r.rows[0]?.uri;
      if (uri) {
        const url = String(uri).replace(/^ipfs:\/\//, "https://ipfs.io/ipfs/");
        const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { accept: "application/json" } });
        const m = res.ok ? await res.json().catch(() => ({})) : {};
        const img = (m.image ?? "").toString().replace(/^ipfs:\/\//, "https://ipfs.io/ipfs/");
        await db.execute({ sql: `UPDATE tokens SET image=?, description=?, website=?, twitter=?, telegram=?, meta_fetched=? WHERE mint=?`,
          args: [img || null, (m.description ?? "").toString().slice(0, 600) || null, m.website ?? null, m.twitter ?? null, m.telegram ?? null, now(), mint] });
      } else {
        await db.execute({ sql: `UPDATE tokens SET meta_fetched=? WHERE mint=? AND meta_fetched IS NULL`, args: [now(), mint] });
      }
    } catch (e) {
      await db.execute({ sql: `UPDATE tokens SET meta_fetched=? WHERE mint=?`, args: [-now(), mint] }).catch(() => {});
    } finally { metaBusy--; }
  }
}

/* ------------------------------------------------------------ market sweep */
const marketQueue = new Set();
async function sweep(sinceSec, limit) {
  const r = await db.execute({ sql: `SELECT mint FROM tokens WHERE created_at > ? OR migrated_at > ? ORDER BY created_at DESC LIMIT ?`, args: [now() - sinceSec, now() - sinceSec, limit] });
  const mints = [...new Set([...marketQueue, ...r.rows.map((x) => x.mint)])];
  marketQueue.clear();
  let updated = 0;
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30);
    try {
      const res = await fetch(DEX_BATCH + chunk.join(","), { signal: AbortSignal.timeout(15000) });
      if (res.status === 429) { log("dexscreener 429, backing off"); await sleep(20000); i -= 30; continue; }
      const pairs = res.ok ? await res.json() : [];
      const best = new Map();
      for (const p of pairs) {
        const m = p.baseToken?.address; if (!m) continue;
        const prev = best.get(m);
        if (!prev || (p.liquidity?.usd ?? 0) > (prev.liquidity?.usd ?? 0)) best.set(m, p);
      }
      const stmts = [];
      for (const [m, p] of best) {
        const mcap = p.marketCap ?? p.fdv ?? null;
        stmts.push({ sql: `UPDATE tokens SET name=COALESCE(name,?), symbol=COALESCE(symbol,?), image=COALESCE(image,?), price_usd=?, mcap_usd=?, liq_usd=?, vol24_usd=?, buys24=?, sells24=?, price_chg_1h=?, price_chg_24h=?, pair=?, dex=?, market_at=?,
                           peak_mcap_usd = CASE WHEN ? > COALESCE(peak_mcap_usd,0) THEN ? ELSE peak_mcap_usd END,
                           peak_at = CASE WHEN ? > COALESCE(peak_mcap_usd,0) THEN ? ELSE peak_at END WHERE mint=?`,
          args: [p.baseToken?.name ?? null, p.baseToken?.symbol ?? null, p.info?.imageUrl ?? null, num(p.priceUsd), mcap, p.liquidity?.usd ?? null, p.volume?.h24 ?? null, p.txns?.h24?.buys ?? null, p.txns?.h24?.sells ?? null,
                 p.priceChange?.h1 ?? null, p.priceChange?.h24 ?? null, p.pairAddress ?? null, p.dexId ?? null, now(), mcap, mcap, mcap, now(), m] });
      }
      if (stmts.length) { await db.batch(stmts, "write"); updated += stmts.length; }
    } catch (e) { log("sweep chunk failed", e.message); }
    await sleep(250); // ~240 req/min ceiling, under DexScreener's 300
  }
  return [mints.length, updated];
}
const num = (v) => (v == null ? null : Number(v));

/* --------------------------------------------------------------- websocket */
let ws, lastMsg = 0, created = 0, migrated = 0;
function connect() {
  ws = new WebSocket(WS_URL);
  ws.onopen = () => { log("ws open"); ws.send(JSON.stringify({ method: "subscribeNewToken" })); ws.send(JSON.stringify({ method: "subscribeMigration" })); };
  ws.onmessage = async (e) => {
    lastMsg = Date.now();
    let j; try { j = JSON.parse(e.data); } catch { return; }
    try {
      if (j.txType === "create" && j.mint) { created++; await onCreate(j); }
      else if (j.txType === "migrate" && j.mint) { migrated++; await onMigrate(j); }
    } catch (err) { log("write failed", err.message); }
  };
  ws.onclose = () => { log("ws closed, reconnecting in 3s"); setTimeout(connect, 3000); };
  ws.onerror = (e) => log("ws error", e.message ?? "");
}
connect();
setInterval(() => { if (Date.now() - lastMsg > 120000) { log("ws silent 2 min, forcing reconnect"); try { ws.close(); } catch {} } }, 30000);

/* ------------------------------------------------------------------ loops */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
metaWorker(); metaWorker(); metaWorker(); metaWorker();
(async () => { await sleep(90 * 1000); while (true) { try { const [n, u] = await sweep(30 * 60, 400); log(`sweep 30m: ${n} mints, ${u} with market data`); } catch (e) { log("sweep30 failed", e.message); } await sleep(2 * 60 * 1000); } })();
(async () => { while (true) { await sleep(10 * 60 * 1000); try { const [n, u] = await sweep(6 * 3600, 6000); log(`sweep 6h: ${n} mints, ${u} with market data`); } catch (e) { log("sweep failed", e.message); } } })();
(async () => { await sleep(60 * 1000); while (true) { try { const r = await db.execute({ sql: `SELECT mint FROM tokens WHERE migrated_at > ? OR mcap_usd > 50000`, args: [now() - 7 * 86400] }); r.rows.forEach((x) => marketQueue.add(x.mint)); const [n, u] = await sweep(0, 0); log(`sweep migrated/7d: ${n} mints, ${u} updated`); } catch (e) { log("sweep7 failed", e.message); } await sleep(60 * 60 * 1000); } })();
setInterval(() => log(`alive: creates=${created} migrations=${migrated} metaQueue=${metaQueue.length} busy=${metaBusy}`), 5 * 60 * 1000);
