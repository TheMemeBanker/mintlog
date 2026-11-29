# MINTLOG

Every token launch on Solana, logged as it happens. A data site for memecoins: launch tape, migrations, creators, holders, liquidity, volume and analytics, built to run for the cost of a domain.

## Layout
- `ingest/` — the always-on part. `src/ingest.mjs` listens to PumpPortal (every pump.fun create and migration, free, keyless), fetches token metadata, and sweeps DexScreener for market data on young and migrated tokens. `src/enrich.mjs` reads holders, supply and authorities from public RPC for tokens that migrate or pass $50k. `src/snapshot.mjs` writes the static JSON the site reads into `web/public/data`. `publish.sh` runs enrich + snapshot and pushes, which redeploys the site.
- `web/` — Next.js static export. Pages read `/data/*.json` plus live DexScreener and RPC calls from the browser. Deploys to GitHub Pages on every push to `main`.

## Run
```
cd ingest && npm install && npm run ingest        # keep this running (launchd plist in ops/)
cd ingest && ./publish.sh                         # every 10 min: enrich, snapshot, commit, push
cd web && npm install && npm run dev              # local site
```
`DB_URL`/`DB_TOKEN` switch the database from the local SQLite file to Turso with no code change.

## Data sources
PumpPortal websocket (launch and migration events), DexScreener public API (price, liquidity, volume), Solana public RPC (supply, holders, authorities), token metadata URIs (image, socials). Nothing is hand-typed.
