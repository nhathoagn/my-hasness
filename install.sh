#!/bin/sh
set -eu

REPO_URL="https://github.com/nhathoagn/my-hasness.git"
LAB_DIR="$HOME/omp-to-pi-lab"
BIN_DIR="$HOME/.local/bin"
PLUGINS_DIR="${PI_LAB_PLUGINS:-$HOME/Documents}"

for cmd in git node npm; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    printf 'Missing required command: %s\n' "$cmd" >&2
    exit 1
  fi
done

if [ ! -d "$LAB_DIR" ]; then
  git clone "$REPO_URL" "$LAB_DIR"
elif [ -d "$LAB_DIR/.git" ]; then
  if [ -z "$(git -C "$LAB_DIR" status --porcelain)" ]; then
    git -C "$LAB_DIR" pull --ff-only
  else
    printf 'Skipping git pull (local uncommitted changes in %s)\n' "$LAB_DIR"
  fi
else
  printf '%s exists and is not a git repo; leaving it untouched.\n' "$LAB_DIR" >&2
  exit 1
fi

printf 'Installing runtime dependencies...\n'
(cd "$LAB_DIR/runtime" && npm ci --ignore-scripts)

os="$(uname -s)"
arch="$(uname -m)"
if [ "$os" = "Darwin" ] && [ "$arch" = "arm64" ]; then
  printf 'Installing memory-engine dependencies...\n'
  (cd "$LAB_DIR/memory-engine" && npm ci --ignore-scripts)
elif command -v bun >/dev/null 2>&1; then
  printf 'Installing memory-engine (@oh-my-pi/pi-mnemopi) using system bun...\n'
  (cd "$LAB_DIR/memory-engine" && npm install --ignore-scripts --no-save @oh-my-pi/pi-mnemopi@19.8.7)
else
  printf 'Note: bun not found; skipping memory-engine (install bun to enable Mnemopi memory).\n'
fi

chmod +x "$LAB_DIR/pi-lab" "$LAB_DIR/bin/pilab" "$LAB_DIR/runtime/healthcheck.sh" "$LAB_DIR/install.sh"
mkdir -p "$BIN_DIR"
ln -sf "$LAB_DIR/bin/pilab" "$BIN_DIR/pilab"

missing_plugins=0
for plugin in \
  "$PLUGINS_DIR/dev-kit/extensions/dev-kit-guards.mjs" \
  "$PLUGINS_DIR/evidence-guard/extensions/evidence-guard.mjs" \
  "$PLUGINS_DIR/plugin-architecture/extensions/fe-gate.ts"
do
  if [ ! -f "$plugin" ]; then
    printf 'Optional plugin not found: %s\n' "$plugin"
    missing_plugins=1
  fi
done

if [ "$missing_plugins" -eq 0 ]; then
  "$LAB_DIR/runtime/healthcheck.sh"
else
  sh -n "$LAB_DIR/pi-lab"
  "$LAB_DIR/runtime/node_modules/.bin/tsc" -p "$LAB_DIR/runtime"
  printf 'Core check passed (some optional plugins in %s are not installed yet).\n' "$PLUGINS_DIR"
fi

case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *)
    printf '\nAdd %s to your PATH:\n  export PATH="%s:$PATH"\n' "$BIN_DIR" "$BIN_DIR"
    ;;
esac

printf '\nDone! Run inside any project directory:\n  pilab\n'
