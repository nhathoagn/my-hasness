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

mkdir -p "$LAB_DIR/plugins"
for name in dev-kit evidence-guard plugin-architecture agy-rtk-handoff; do
  if [ -d "$PLUGINS_DIR/$name" ]; then
    printf 'Using existing plugin: %s/%s\n' "$PLUGINS_DIR" "$name"
  elif [ "$name" = "agy-rtk-handoff" ] && [ -d "$HOME/$name" ]; then
    printf 'Using existing plugin: %s/%s\n' "$HOME" "$name"
  elif [ -d "$LAB_DIR/plugins/$name/.git" ]; then
    if [ -z "$(git -C "$LAB_DIR/plugins/$name" status --porcelain)" ]; then
      printf 'Updating %s...\n' "$name"
      git -C "$LAB_DIR/plugins/$name" pull --ff-only
    else
      printf 'Skipping update for %s (local changes)\n' "$name"
    fi
  else
    printf 'Cloning https://github.com/nhathoagn/%s.git...\n' "$name"
    git clone --depth 1 "https://github.com/nhathoagn/$name.git" "$LAB_DIR/plugins/$name"
  fi
done

chmod +x "$LAB_DIR/pi-lab" "$LAB_DIR/bin/pilab" "$LAB_DIR/runtime/healthcheck.sh" "$LAB_DIR/install.sh"
mkdir -p "$BIN_DIR"
ln -sf "$LAB_DIR/bin/pilab" "$BIN_DIR/pilab"

"$LAB_DIR/runtime/healthcheck.sh"

case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *)
    printf '\nAdd %s to your PATH:\n  export PATH="%s:$PATH"\n' "$BIN_DIR" "$BIN_DIR"
    ;;
esac

printf '\nDone! Run inside any project directory:\n  pilab\n'
