#!/usr/bin/env bash
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ -f "$here/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$here/.env"
  set +a
fi

repo_root="$(git -C "$here" rev-parse --show-toplevel)"
common_dir="$(git -C "$here" rev-parse --path-format=absolute --git-common-dir 2>/dev/null || true)"
common_root=""
if [ -n "$common_dir" ]; then
  common_root="$(dirname "$common_dir")"
fi

playwright_bin=""
for candidate in \
  "${repo_root}/node_modules/.bin/playwright" \
  "${common_root:+${common_root}/node_modules/.bin/playwright}" \
  "$(command -v playwright 2>/dev/null || true)"; do
  if [ -n "$candidate" ] && [ -x "$candidate" ]; then
    playwright_bin="$candidate"
    break
  fi
done

if [ -z "$playwright_bin" ]; then
  echo "Playwright binary tidak ditemukan. Jalankan git worktree ini dengan node_modules repo utama atau install dependency." >&2
  exit 1
fi

exec "$playwright_bin" test -c "$here/playwright.config.mjs" "$@"
