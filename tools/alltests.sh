#!/usr/bin/env bash
# Runs every test against a frozen copy of the game (so you can keep editing while it runs).
# Usage: tools/alltests.sh [report-file]     (needs: node + playwright, python3)
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPORT="${1:-/tmp/powerup-tests.txt}"
SNAP="$(mktemp -d)"
OUT="$SNAP/shots"; mkdir -p "$OUT"
cp -r "$ROOT/index.html" "$ROOT/manifest.webmanifest" "$ROOT/sw.js" "$ROOT/css" "$ROOT/js" "$ROOT/icons" "$SNAP/"
PORT=$((8200 + RANDOM % 600))
(cd "$SNAP" && exec python3 -m http.server "$PORT" >/dev/null 2>&1) &
SRV=$!
sleep 1
export BASE="http://localhost:$PORT" OUT
: > "$REPORT"
run() { local name="$1"; shift; local t0=$(date +%s); local res; res=$("$@" 2>&1); local code=$?; local s="PASS"; [ $code -ne 0 ] && s="FAIL";
  echo "== $s $name ($(( $(date +%s) - t0 ))s)" >> "$REPORT"; echo "$res" | grep -vE '^PASS|^SAMPLE|^types|^\{' | tail -8 >> "$REPORT"; }
run check node "$ROOT/tools/check.mjs"
run savetest node "$ROOT/tools/savetest.cjs"
run workshop node "$ROOT/tools/workshoptest.cjs"
run physics node "$ROOT/tools/simtest.mjs"
run bench node "$ROOT/tools/benchtest.cjs"
[ -f "$ROOT/tools/librarytest.cjs" ] && run library node "$ROOT/tools/librarytest.cjs"
[ -f "$ROOT/tools/fptest.cjs" ] && run firstprinciples node "$ROOT/tools/fptest.cjs"
run drag node "$ROOT/tools/dragtest.cjs"
run facts node "$ROOT/tools/factstest.cjs"
run placement node "$ROOT/tools/placementtest.cjs"
run daily node "$ROOT/tools/dailytest.cjs"
run tour node "$ROOT/tools/tour.cjs"
run stuck node "$ROOT/tools/stucktest.cjs"
run play env LV=1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22 node "$ROOT/tools/play.cjs"
kill $SRV 2>/dev/null
echo "== DONE $(grep -c '^== PASS' "$REPORT") passed, $(grep -c '^== FAIL' "$REPORT") failed (screenshots: $OUT)" >> "$REPORT"
