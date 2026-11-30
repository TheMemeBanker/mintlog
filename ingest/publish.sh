#!/usr/bin/env bash
# Enrich what matters, write the snapshot JSON into the data repo (.data = orphan branch "data", one commit,
# force-pushed every run so the main repo never grows), which triggers the Pages build. Run every 10 min by launchd.
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
# one publisher at a time; a stale lock (>15 min) is ignored
LOCK="$ROOT/ingest/.publish.lock"
if [ -d "$LOCK" ] && [ $(( $(date +%s) - $(stat -f %m "$LOCK") )) -lt 900 ]; then echo "locked, skip $(date -u +%H:%MZ)" >> publish.log; exit 0; fi
mkdir -p "$LOCK"; trap 'rmdir "$LOCK" 2>/dev/null' EXIT
node src/enrich.mjs 15 >> publish.log 2>&1 || true
node src/origin.mjs 6 >> publish.log 2>&1 || true
OUT="$ROOT/.data" node src/snapshot.mjs >> publish.log 2>&1
# the data branch must carry the workflow file, or a push to it triggers nothing
mkdir -p "$ROOT/.data/.github/workflows" && cp "$ROOT/.github/workflows/pages.yml" "$ROOT/.data/.github/workflows/pages.yml"
cd "$ROOT/.data"
git add -A >/dev/null
if git rev-parse --verify HEAD >/dev/null 2>&1; then
  git commit -q --amend -m "data: $(date -u +%Y-%m-%dT%H:%MZ)" || { echo "no change" >> "$ROOT/ingest/publish.log"; exit 0; }
else
  git commit -q -m "data: $(date -u +%Y-%m-%dT%H:%MZ)"
fi
# abort a stalled push instead of hanging the tick (under 1 KB/s for 45 s)
git -c http.lowSpeedLimit=1000 -c http.lowSpeedTime=45 -c http.postBuffer=52428800 push -q -f origin data >> "$ROOT/ingest/publish.log" 2>&1 || echo "push failed" >> "$ROOT/ingest/publish.log"
echo "published $(date -u +%H:%MZ)" >> "$ROOT/ingest/publish.log"
