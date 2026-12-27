#!/usr/bin/env bash
# Materialize the approved site plus the local preview edits in a fresh directory.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
site=7a8ad03c34d070b1681ef3659d4a942efb259cbf
target="${1:?Pass a new destination directory outside the checkout}"
if ! git -C "$here" cat-file -e "$site^{commit}" 2>/dev/null; then
  echo "Missing approved website source. Fetch build/approved-homepage from origin first." >&2
  exit 1
fi
mkdir -- "$target"
git -C "$here/../.." archive "$site" | tar -x -C "$target"
cp -R "$here/overrides/." "$target/"
(cd "$target" && printf '%s  %s\n' eff7f7505194b7d3bab8ed5dac891272c077eb355ce978e6263192d2c84043ba public/brand/boss-plus-approved.png | sha256sum --check)
