#!/bin/sh
set -eu

REPO_URL="https://github.com/nhathoagn/my-hasness.git"
LAB_DIR="$HOME/omp-to-pi-lab"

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

exec node "$LAB_DIR/install.mjs" "$@"
