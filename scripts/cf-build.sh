#!/usr/bin/env bash
# Build command for Cloudflare Pages: `bash scripts/cf-build.sh`, output directory `public`.
set -euo pipefail
cd "$(dirname "$0")/.."

# Full history gives notes accurate created/modified dates.
git fetch --unshallow 2>/dev/null || true

npm ci
npm --prefix plugins/garden-i18n ci
npm --prefix plugins/garden-i18n run build

# quartz.lock.json stores the local plugin's absolute path from the machine that
# added it; point it at this checkout so the install finds it on Cloudflare.
node -e '
const fs = require("fs");
const lock = JSON.parse(fs.readFileSync("quartz.lock.json", "utf8"));
lock.plugins["garden-i18n"].resolved = process.cwd() + "/plugins/garden-i18n";
fs.writeFileSync("quartz.lock.json", JSON.stringify(lock, null, 2) + "\n");
'
npx quartz plugin install
npx quartz build
