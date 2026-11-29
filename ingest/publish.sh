#!/usr/bin/env bash
# Enrich what matters, write the snapshot JSON, commit and push (GitHub Pages redeploys). Run every 10 min by launchd.
set -euo pipefail
cd "$(dirname "$0")"
node src/enrich.mjs 40 >> publish.log 2>&1 || true
node src/snapshot.mjs >> publish.log 2>&1
cd ..
git add web/public/data >/dev/null
if git diff --cached --quiet; then echo "no change" >> ingest/publish.log; exit 0; fi
git -c user.name=TheMemeBanker -c user.email=TheMemeBanker@users.noreply.github.com commit -q -m "data: snapshot $(date -u +%Y-%m-%dT%H:%MZ)"
git push -q origin main >> ingest/publish.log 2>&1 || echo "push failed" >> ingest/publish.log
