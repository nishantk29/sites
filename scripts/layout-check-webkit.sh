#!/usr/bin/env bash
# Puts Safari's engine (WebKit) in a cloud thread, where Playwright's download host is blocked. It takes the browser out
# of Microsoft's own Playwright image for the installed Playwright version. Takes about two minutes, once per thread.
#   source scripts/layout-check-webkit.sh   (sets PLAYWRIGHT_BROWSERS_PATH)
dir=${1:-/tmp/pwb}
export PLAYWRIGHT_BROWSERS_PATH="$dir/ms-playwright"
(
  set -euo pipefail
  if ls "$PLAYWRIGHT_BROWSERS_PATH"/webkit-* >/dev/null 2>&1; then exit 0; fi
  pwdir=$(dirname "$(node -e "try{console.log(require.resolve('playwright/package.json'))}catch{console.log('/opt/node-tools/node_modules/playwright/package.json')}")")
  version=$(node -p "require('$pwdir/package.json').version")
  repo=https://mcr.microsoft.com/v2/playwright
  accept='Accept: application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json'
  manifest=$(curl -fsS -H "$accept" "$repo/manifests/v$version-noble" | node -p "JSON.parse(require('fs').readFileSync(0)).manifests.find(m=>m.platform.architecture==='amd64').digest")
  mkdir -p "$PLAYWRIGHT_BROWSERS_PATH"
  # The browsers are in separate layers; WebKit's is one of the last, so look from the end.
  for layer in $(curl -fsS -H "$accept" "$repo/manifests/$manifest" | node -p "JSON.parse(require('fs').readFileSync(0)).layers.map(l=>l.digest).reverse().join(' ')"); do
    curl -fsSL "$repo/blobs/$layer" -o "$dir/layer.tgz"
    tar -xzf "$dir/layer.tgz" -C "$dir" --wildcards 'ms-playwright/webkit-*' 2>/dev/null && break
  done
  rm -f "$dir/layer.tgz"
  for b in /opt/pw-browsers/chromium* /opt/pw-browsers/ffmpeg*; do ln -sfn "$b" "$PLAYWRIGHT_BROWSERS_PATH/$(basename "$b")"; done
  node "$pwdir/cli.js" install-deps webkit >/dev/null
)
