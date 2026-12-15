#!/usr/bin/env bash
# Build command for Cloudflare Pages: `bash scripts/cf-build.sh`, output directory `public`.
set -euo pipefail
cd "$(dirname "$0")/.."

# Full history gives notes accurate created/modified dates.
git fetch --unshallow 2>/dev/null || true

npm ci
npm --prefix plugins/garden-i18n ci
npm --prefix plugins/garden-i18n run build
npx quartz plugin install
npx quartz build
