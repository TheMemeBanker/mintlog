// Writes the static JSON the site reads: stats, latest, migrations, trending, creators, per-token files.
import { db, now, openForRead } from "./db.mjs";
await openForRead();
// a hung network call must never hold the publisher: hard stop
setTimeout(() => { console.log("snapshot: hard exit after 3 min"); process.exit(0); }, 120000);
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.OUT ?? path.resolve(here, "../../.data");
fs.mkdirSync(path.join(OUT, "t"), { recursive: true });
fs.mkdirSync(path.join(OUT, "c"), { recursive: true });
const t = now();
const q = async (sql, args = []) => (await db.execute({ sql, args })).rows.map((r) => Object.fromEntries(Object.entries(r)));
const one = async (sql, args = []) => (await q(sql, args))[0];
const n = (v) => (v == null ? null : Number(v));

const TOKEN_COLS = `mint,name,symbol,image,creator,created_at,initial_sol,initial_buy_tokens,mcap_sol_create,pool,migrated_at,price_usd,mcap_usd,liq_usd,vol24_usd,buys24,sells24,price_chg_1h,price_chg_24h,pair,dex,market_at,peak_mcap_usd,website,twitter,telegram,top10_pct,mint_auth,freeze_auth,supply,holders,rug_score,insiders,lp_locked_pct,enriched_at,early_buyers,early_sol,early_sells,early_sell_sol,bundle_buyers,bundle_sol,dev_sold_early,early_trades,early_done,mcap_sol_live,mcap_live_at,cb_buyers,cb_sol,cb_same_slot,create_slot,origin_at`;
const slim = (r) => ({ ...r, created_at: n(r.created_at), migrated_at: n(r.migrated_at), mtm: r.migrated_at && r.created_at ? Math.round((r.migrated_at - r.created_at) / 60) : null });

/* ---- stats */
const c = async (sql, args) => Number((await one(sql, args)).n);
const launches = { h1: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>?`, [t - 3600]), h24: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>?`, [t - 86400]), d7: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>?`, [t - 7 * 86400]), total: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at IS NOT NULL`) };
const migrations = { h24: await c(`SELECT COUNT(*) n FROM tokens WHERE migrated_at>?`, [t - 86400]), d7: await c(`SELECT COUNT(*) n FROM tokens WHERE migrated_at>?`, [t - 7 * 86400]), total: await c(`SELECT COUNT(*) n FROM tokens WHERE migrated_at IS NOT NULL`) };
const migRate = async (win) => { const a = await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>?`, [t - win]); const b = await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>? AND migrated_at IS NOT NULL`, [t - win]); return a ? b / a : null; };
const mtm = await q(`SELECT (migrated_at-created_at)/60.0 m FROM tokens WHERE migrated_at>? AND created_at IS NOT NULL ORDER BY m`, [t - 7 * 86400]);
const median = (arr) => (arr.length ? arr[Math.floor(arr.length / 2)] : null);
const hourly = await q(`SELECT (created_at/3600)*3600 h, COUNT(*) launches FROM tokens WHERE created_at>? GROUP BY h ORDER BY h`, [t - 168 * 3600]);
const hourlyM = await q(`SELECT (migrated_at/3600)*3600 h, COUNT(*) m FROM tokens WHERE migrated_at>? GROUP BY h ORDER BY h`, [t - 168 * 3600]);
const hm = new Map(hourlyM.map((r) => [Number(r.h), Number(r.m)]));
const daily = await q(`SELECT (created_at/86400)*86400 d, COUNT(*) launches, SUM(CASE WHEN migrated_at IS NOT NULL THEN 1 ELSE 0 END) migrated FROM tokens WHERE created_at>? GROUP BY d ORDER BY d`, [t - 30 * 86400]);
const hod = await q(`SELECT ((created_at % 86400)/3600) h, COUNT(*) n FROM tokens WHERE created_at>? GROUP BY h ORDER BY h`, [t - 7 * 86400]);
const initHist = await q(`SELECT CASE WHEN initial_sol<0.5 THEN '<0.5' WHEN initial_sol<1 THEN '0.5-1' WHEN initial_sol<2 THEN '1-2' WHEN initial_sol<5 THEN '2-5' WHEN initial_sol<10 THEN '5-10' ELSE '10+' END b, COUNT(*) n FROM tokens WHERE created_at>? AND initial_sol IS NOT NULL GROUP BY b`, [t - 7 * 86400]);
const mtmHist = await q(`SELECT CASE WHEN m<5 THEN '<5m' WHEN m<15 THEN '5-15m' WHEN m<60 THEN '15-60m' WHEN m<360 THEN '1-6h' WHEN m<1440 THEN '6-24h' ELSE '1d+' END b, COUNT(*) n FROM (SELECT (migrated_at-created_at)/60.0 m FROM tokens WHERE migrated_at>? AND created_at IS NOT NULL) GROUP BY b`, [t - 7 * 86400]);
const creatorsStats = { active24h: await c(`SELECT COUNT(DISTINCT creator) n FROM tokens WHERE created_at>?`, [t - 86400]), repeat24h: await c(`SELECT COUNT(*) n FROM (SELECT creator FROM tokens WHERE created_at>? GROUP BY creator HAVING COUNT(*)>1)`, [t - 86400]), serial7d: await c(`SELECT COUNT(*) n FROM (SELECT creator FROM tokens WHERE created_at>? GROUP BY creator HAVING COUNT(*)>=5)`, [t - 7 * 86400]) };
const market = { withMarket24h: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>? AND mcap_usd IS NOT NULL`, [t - 86400]), over50k24h: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>? AND mcap_usd>50000`, [t - 86400]), over1m7d: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>? AND peak_mcap_usd>1000000`, [t - 7 * 86400]), dead24h: await c(`SELECT COUNT(*) n FROM tokens WHERE created_at>? AND created_at<? AND (liq_usd IS NULL OR liq_usd<1000) AND migrated_at IS NULL`, [t - 86400, t - 3600]) };
const firstSeen = n((await one(`SELECT MIN(created_at) m FROM tokens`)).m);
const solUsd = n((await one(`SELECT v FROM meta WHERE k='sol_usd'`))?.v);
const earlyRows = await q(`SELECT early_buyers b, early_sol s FROM tokens WHERE early_done>? ORDER BY early_buyers`, [t - 86400]);
const early = { watched24h: earlyRows.length, bundled24h: await c(`SELECT COUNT(*) n FROM tokens WHERE early_done>? AND bundle_buyers>=3`, [t - 86400]), dev_sold24h: await c(`SELECT COUNT(*) n FROM tokens WHERE early_done>? AND dev_sold_early=1`, [t - 86400]), median_buyers: median(earlyRows.map((r) => Number(r.b))), median_sol: median([...earlyRows].sort((a, b) => Number(a.s) - Number(b.s)).map((r) => Number(r.s))) };
const stats = { generated: t, since: firstSeen, sol_usd: solUsd, early, launches, migrations, migration_rate: { h24: await migRate(86400), d7: await migRate(7 * 86400) }, median_min_to_migrate_7d: (() => { const v = median(mtm.map((r) => Number(r.m))); return v == null ? null : Math.round(v); })(), hourly: hourly.map((r) => ({ t: Number(r.h), launches: Number(r.launches), migrations: hm.get(Number(r.h)) ?? 0 })), daily: daily.map((r) => ({ d: Number(r.d), launches: Number(r.launches), migrated: Number(r.migrated) })), hour_of_day: hod.map((r) => ({ h: Number(r.h), n: Number(r.n) })), initial_sol_hist: initHist.map((r) => ({ b: r.b, n: Number(r.n) })), mtm_hist: mtmHist.map((r) => ({ b: r.b, n: Number(r.n) })), creators: creatorsStats, market };

/* ---- lists */
const latest = (await q(`SELECT ${TOKEN_COLS} FROM tokens WHERE created_at IS NOT NULL ORDER BY created_at DESC LIMIT 300`)).map(slim);
const migrationsL = (await q(`SELECT ${TOKEN_COLS} FROM tokens WHERE migrated_at IS NOT NULL ORDER BY migrated_at DESC LIMIT 100`)).map(slim);
const byVol = (await q(`SELECT ${TOKEN_COLS} FROM tokens WHERE created_at>? AND vol24_usd IS NOT NULL ORDER BY vol24_usd DESC LIMIT 50`, [t - 86400])).map(slim);
const byMcap = (await q(`SELECT ${TOKEN_COLS} FROM tokens WHERE created_at>? AND mcap_usd IS NOT NULL ORDER BY mcap_usd DESC LIMIT 50`, [t - 7 * 86400])).map(slim);
const movers = (await q(`SELECT ${TOKEN_COLS} FROM tokens WHERE market_at>? AND liq_usd>5000 AND price_chg_1h IS NOT NULL ORDER BY price_chg_1h DESC LIMIT 30`, [t - 3600 * 2])).map(slim);
const serial = await q(`SELECT creator wallet, COUNT(*) launches7d, SUM(CASE WHEN migrated_at IS NOT NULL THEN 1 ELSE 0 END) migrated7d, SUM(initial_sol) sol7d, MAX(created_at) last FROM tokens WHERE created_at>? AND creator IS NOT NULL GROUP BY creator ORDER BY launches7d DESC LIMIT 50`, [t - 7 * 86400]);
const winners = await q(`SELECT c.wallet, c.launches, c.migrations, c.first_seen, c.last_seen, c.sol_spent FROM creators c WHERE c.migrations>0 ORDER BY c.migrations DESC, c.launches ASC LIMIT 50`);
const networks = await q(`SELECT funder, COUNT(*) creators, SUM(launches) launches, SUM(migrations) migrations, SUM(funded_sol) sol, MIN(funded_at) first_funded FROM creators WHERE funder IS NOT NULL GROUP BY funder HAVING COUNT(*)>=2 ORDER BY creators DESC, launches DESC LIMIT 50`);

/* ---- per-token + per-creator detail files */
const detailMints = new Set([...latest, ...migrationsL, ...byVol, ...byMcap, ...movers].map((r) => r.mint));
const keep = new Set();
for (const mint of detailMints) {
  const tok = await one(`SELECT * FROM tokens WHERE mint=?`, [mint]);
  if (!tok) continue;
  const cr = tok.creator ? await one(`SELECT * FROM creators WHERE wallet=?`, [tok.creator]) : null;
  const siblings = tok.creator ? (await q(`SELECT mint,name,symbol,created_at,migrated_at,mcap_usd,peak_mcap_usd FROM tokens WHERE creator=? AND mint<>? ORDER BY created_at DESC LIMIT 20`, [tok.creator, mint])).map(slim) : [];
  const ev = await q(`SELECT type,ts,sig FROM events WHERE mint=? ORDER BY ts`, [mint]);
  const early = await q(`SELECT sig,trader,side,sol,tokens,mcap_sol,ms,seq FROM early_trades WHERE mint=? ORDER BY seq LIMIT 40`, [mint]);
  const d = { ...slim(tok), early, sol_usd: solUsd, first_buyers: tok.first_buyers ? JSON.parse(tok.first_buyers) : null, top_holders: tok.top_holders ? JSON.parse(tok.top_holders) : null, risks: tok.risks ? JSON.parse(tok.risks) : null, creator_stats: cr, siblings, events: ev, generated: t };
  fs.writeFileSync(path.join(OUT, "t", `${mint}.json`), JSON.stringify(d));
  keep.add(`${mint}.json`);
}
for (const f of fs.readdirSync(path.join(OUT, "t"))) if (!keep.has(f)) fs.unlinkSync(path.join(OUT, "t", f));
const keepC = new Set();
const detailCreators = (await q(`SELECT DISTINCT creator w FROM tokens WHERE mint IN (${[...detailMints].map(() => '?').join(',')}) AND creator IS NOT NULL`, [...detailMints])).map((r) => r.w);
for (const w of new Set([...serial.map((r) => r.wallet), ...winners.map((r) => r.wallet), ...detailCreators])) {
  const cr = await one(`SELECT * FROM creators WHERE wallet=?`, [w]);
  const toks = (await q(`SELECT ${TOKEN_COLS} FROM tokens WHERE creator=? ORDER BY created_at DESC LIMIT 100`, [w])).map(slim);
  const funded_siblings = cr?.funder ? await q(`SELECT wallet, launches, migrations, funded_sol, funded_at FROM creators WHERE funder=? AND wallet<>? ORDER BY launches DESC LIMIT 30`, [cr.funder, w]) : [];
  fs.writeFileSync(path.join(OUT, "c", `${w}.json`), JSON.stringify({ ...cr, tokens: toks, funded_siblings, generated: t }));
  keepC.add(`${w}.json`);
}
for (const f of fs.readdirSync(path.join(OUT, "c"))) if (!keepC.has(f)) fs.unlinkSync(path.join(OUT, "c", f));

const w = (f, o) => fs.writeFileSync(path.join(OUT, f), JSON.stringify(o));
w("stats.json", stats); w("latest.json", latest); w("migrations.json", migrationsL); w("trending.json", { generated: t, by_vol: byVol, by_mcap: byMcap, movers }); w("creators.json", { generated: t, serial, winners, networks });
console.log(`snapshot ${new Date(t * 1000).toISOString()}: launches24h=${launches.h24} mig24h=${migrations.h24} latest=${latest.length} details=${keep.size} creators=${keepC.size}`);

process.exit(0);
