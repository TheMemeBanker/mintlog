// One database module. DB_URL=file:... locally, libsql://... on Turso; same code either way.
import { createClient } from "@libsql/client";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const DB_URL = process.env.DB_URL ?? `file:${path.resolve(here, "../mintlog.db")}`;
export const db = createClient({ url: DB_URL, authToken: process.env.DB_TOKEN });

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS tokens (
    mint TEXT PRIMARY KEY,
    name TEXT, symbol TEXT, uri TEXT,
    creator TEXT, created_at INTEGER, create_sig TEXT,
    launchpad TEXT DEFAULT 'pump.fun',
    initial_buy_tokens REAL, initial_sol REAL, mcap_sol_create REAL, bonding_curve TEXT,
    pool TEXT, migrated_at INTEGER, migrate_sig TEXT,
    image TEXT, description TEXT, website TEXT, twitter TEXT, telegram TEXT, meta_fetched INTEGER,
    price_usd REAL, mcap_usd REAL, liq_usd REAL, vol24_usd REAL, buys24 INTEGER, sells24 INTEGER,
    price_chg_1h REAL, price_chg_24h REAL, pair TEXT, dex TEXT, market_at INTEGER,
    supply REAL, top10_pct REAL, top_holders TEXT, mint_auth INTEGER, freeze_auth INTEGER, enriched_at INTEGER,
    peak_mcap_usd REAL, peak_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS tokens_created ON tokens(created_at)`,
  `CREATE INDEX IF NOT EXISTS tokens_creator ON tokens(creator)`,
  `CREATE INDEX IF NOT EXISTS tokens_migrated ON tokens(migrated_at)`,
  `CREATE INDEX IF NOT EXISTS tokens_mcap ON tokens(mcap_usd)`,
  `CREATE TABLE IF NOT EXISTS creators (
    wallet TEXT PRIMARY KEY, launches INTEGER DEFAULT 0, migrations INTEGER DEFAULT 0,
    first_seen INTEGER, last_seen INTEGER, sol_spent REAL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, mint TEXT, type TEXT, ts INTEGER, sig TEXT, data TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS events_ts ON events(ts)`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS early_trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT, mint TEXT, sig TEXT, trader TEXT, side TEXT, sol REAL, tokens REAL, mcap_sol REAL, ms INTEGER, seq INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS early_mint ON early_trades(mint)`,
];

export async function migrate() {
  // WAL lets the snapshot and enrich jobs read while the ingester writes; the busy timeout covers the rest.
  if (DB_URL.startsWith("file:")) { await db.execute("PRAGMA journal_mode=WAL"); await db.execute("PRAGMA busy_timeout=8000"); }
  for (const s of SCHEMA) await db.execute(s);
  // additive columns (SQLite has no ADD COLUMN IF NOT EXISTS)
  for (const col of ["holders INTEGER", "rug_score INTEGER", "risks TEXT", "insiders INTEGER", "lp_locked_pct REAL", "launchpad_rc TEXT",
                     "early_buyers INTEGER", "early_sol REAL", "early_sells INTEGER", "early_sell_sol REAL", "bundle_buyers INTEGER", "bundle_sol REAL", "dev_sold_early INTEGER", "early_trades INTEGER", "early_done INTEGER", "mcap_sol_live REAL", "mcap_live_at INTEGER",
                     "cb_buyers INTEGER", "cb_sol REAL", "cb_same_slot INTEGER", "first_buyers TEXT", "create_slot INTEGER", "origin_at INTEGER"]) {
    try { await db.execute(`ALTER TABLE tokens ADD COLUMN ${col}`); } catch {}
  }
  for (const col of ["funder TEXT", "funded_at INTEGER", "funded_sol REAL", "funder_busy INTEGER", "tx_count INTEGER", "origin_at INTEGER"]) {
    try { await db.execute(`ALTER TABLE creators ADD COLUMN ${col}`); } catch {}
  }
  for (const col of ["__noop INTEGER"]) {
    try { await db.execute(`ALTER TABLE tokens ADD COLUMN ${col}`); } catch {}
  }
}
export async function openForRead() {
  if (DB_URL.startsWith("file:")) await db.execute("PRAGMA busy_timeout=8000");
}
export const now = () => Math.floor(Date.now() / 1000);
