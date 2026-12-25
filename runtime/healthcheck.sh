#!/bin/sh
set -eu
script_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
lab="${MYKIT_HOME:-$(CDPATH= cd -- "$script_dir/.." && pwd)}"
plugins="${PI_LAB_PLUGINS:-$HOME/Documents}"
audit=0

for arg in "$@"; do
  case "$arg" in
    --audit) audit=1 ;;
    *)
      printf 'Usage: %s [--audit]\n' "$0" >&2
      exit 2
      ;;
  esac
done

sh -n "$lab/pi-lab"
sh -n "$lab/bin/pilab"
sh -n "$lab/bin/mykit"
sh -n "$lab/install.sh"
sh -n "$lab/runtime/healthcheck.sh"

for script in \
  "$lab/install.mjs" \
  "$lab/manager/cli.mjs" \
  "$lab/manager/ui.mjs" \
  "$lab/manager/registry.mjs" \
  "$lab/manager/fs-ops.mjs" \
  "$lab/manager/git-ops.mjs" \
  "$lab/manager/doctor.mjs" \
  "$lab/manager/adapters/pi.mjs" \
  "$lab/manager/adapters/agy.mjs" \
  "$lab/manager/adapters/claude.mjs" \
  "$lab/runtime/evidence-bridge.mjs" \
  "$lab/runtime/lsp-batched.mjs" \
  "$lab/runtime/chunked-compaction.mjs" \
  "$lab/runtime/run-paired-bench.mjs" \
  "$lab/runtime/pw-verify/select-specs.mjs" \
  "$lab/runtime/pw-verify/cluster-failures.mjs" \
  "$lab/runtime/pw-verify/before-after-report.mjs"
do
  node --check "$script"
done

"$lab/runtime/node_modules/.bin/tsc" -p "$lab/runtime"

MYKIT_HOME="$lab" node "$lab/manager/cli.mjs" doctor

for rel in \
  "dev-kit/extensions/dev-kit-guards.mjs" \
  "evidence-guard/extensions/evidence-guard.mjs" \
  "plugin-architecture/extensions/fe-gate.ts"
do
  if [ ! -f "$plugins/$rel" ] && [ ! -f "$lab/plugins/$rel" ]; then
    printf 'MISSING plugin: %s (checked %s and %s)\n' "$rel" "$plugins" "$lab/plugins" >&2
    exit 1
  fi
done

if [ -d "$lab/.git" ]; then
  git -C "$lab" check-ignore -q agent/auth.json
  git -C "$lab" check-ignore -q state.json
fi

unzip -tq "$lab/workspace/paired-monorepos.zip" >/dev/null

if [ "$audit" -eq 1 ]; then
  (cd "$lab/runtime" && npm audit --omit=dev)
  if [ -f "$lab/memory-engine/package-lock.json" ]; then
    (cd "$lab/memory-engine" && npm audit --omit=dev)
  fi
fi

printf 'PASS: pi-lab healthcheck\n'
