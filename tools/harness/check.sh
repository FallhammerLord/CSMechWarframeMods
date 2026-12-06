#!/usr/bin/env bash
# Run the harness against one or more Cypher System checkouts and compare the adapter's output.
# Usage: ./check.sh /path/to/cyphersystem [/path/to/another-cyphersystem ...]
# Each system's output goes to out/<folder-name>/; render logs are compared with the first one's.
# The snapshot check (snapshot.mjs) keeps its own baseline and isn't run here.
set -u
cd "$(dirname "$0")"
[ $# -ge 1 ] || { echo "Usage: $0 CYPHER_SYSTEM [CYPHER_SYSTEM ...]"; exit 2; }
failed=0
run() { if "$@" > /tmp/ccs-check.$$ 2>&1; then echo "  ✓ $*" | cut -c1-90; else echo "  ✗ $*"; tail -5 /tmp/ccs-check.$$; failed=1; fi; }

node unit-test.mjs > /dev/null 2>&1 && echo "✓ unit tests" || { echo "✗ unit tests"; failed=1; }
node detach-test.mjs > /dev/null 2>&1 && echo "✓ detached-window tests" || { echo "✗ detached-window tests"; failed=1; }
first=""
for cs in "$@"; do
  name=$(basename "$(dirname "$cs")")-$(basename "$cs")
  out="$PWD/out/$name"
  version=$(grep -m1 '"version"' "$cs/system.json" | grep -o '[0-9][0-9.]*')
  echo "== $cs (system.json $version) -> out/$name"
  export CYPHER_SYSTEM="$cs" HARNESS_OUT="$out"
  mkdir -p "$out"
  run node render.mjs
  node render.mjs > "$out/render.log" 2>&1
  grep -q "missing i18n keys: \[\]" "$out/render.log" || { echo "  ✗ missing i18n keys"; failed=1; }
  run node popover-test.mjs
  run node chat-test.mjs
  run node editor-test.mjs
  run node xp-test.mjs
  run node system-render.mjs
  if [ -z "$first" ]; then first="$out"; elif diff -q "$first/render.log" "$out/render.log" > /dev/null; then
    echo "  ✓ adapter output matches $(basename "$first")"
  else
    echo "  ✗ adapter output differs from $(basename "$first"):"; diff "$first/render.log" "$out/render.log" | head -10; failed=1
  fi
done
rm -f /tmp/ccs-check.$$
exit $failed
