#!/usr/bin/env bash
# Installs the pinned Theme Check, trying again when the npm registry cannot be reached for a moment.
set -u
for wait in 5 15 30 60 0; do
  npm i --no-save --no-audit --no-fund --prefer-offline --fetch-retries=2 --fetch-timeout=30000 @shopify/theme-check-node@4.2.0 && exit 0
  [ "$wait" = 0 ] || { echo "npm registry not reachable, new attempt in ${wait}s"; sleep "$wait"; }
done
echo "::error::The npm registry could not be reached after 5 attempts: this is not an error in the theme. Run the job again."
exit 1
