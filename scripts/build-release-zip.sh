#!/usr/bin/env bash
# Build the installable theme ZIP of the release candidate from the committed hyper/ tree.
# Usage: scripts/build-release-zip.sh [<commit>]   (default HEAD)
# Output: dist/mistercucina-hyper-1.5.0-rc-<short sha of the last commit touching hyper/>.zip + .sha256
# The ZIP holds only the 7 Shopify theme folders (no docs, tests or scripts) and can be uploaded from
# Online Store > Themes > Add theme > Upload zip file. It never publishes anything.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
REV="${1:-HEAD}"
SHA="$(git log -1 --format=%h "$REV" -- hyper)"
OUT="dist/mistercucina-hyper-1.5.0-rc-${SHA}.zip"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
git archive --format=tar "$REV" hyper | tar -x -C "$TMP"
python3 scripts/theme_preflight.py "$TMP/hyper"
mkdir -p dist; rm -f "$OUT" "$OUT.sha256"
( cd "$TMP/hyper" && find assets config layout locales sections snippets templates -type f | LC_ALL=C sort \
  | TZ=UTC zip -q -X -D "$OLDPWD/$OUT" -@ )
( cd dist && sha256sum "$(basename "$OUT")" > "$(basename "$OUT").sha256" )
echo "$OUT ($(unzip -Z1 "$OUT" | wc -l) files)"; cat "$OUT.sha256"
