#!/usr/bin/env bash
# Dry-run of the sync merge for a candidate source commit (default HEAD):
# lists theme-editor / code-editor changes on the target that hyper/ would conflict with.
# Exit 0 = the sync would apply cleanly, 3 = conflicts or code drift to backport first.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
SOURCE_BRANCH="${SOURCE_BRANCH:-template-shopify-trovaincasso}"
TARGET_BRANCH="${TARGET_BRANCH:-tema-trovaincasso-installabile}"
CANDIDATE="${1:-HEAD}"
git fetch -q origin "$SOURCE_BRANCH" "$TARGET_BRANCH"
last="$(git log -1 --format=%H --grep='^Sync the H\(orizon\|yper\) theme' "origin/${TARGET_BRANCH}" || true)"
prev="$(git log -1 --format=%B "$last" | sed -n 's/^Source-Sha: //p' | tail -1)"
[[ -z "$prev" ]] && prev="$(git rev-list -1 --before="$(git log -1 --format=%cI "$last")" "origin/${SOURCE_BRANCH}" -- hyper)"
echo "last sync ${last:0:7}, hyper delivered at ${prev:0:7}, candidate $(git rev-parse --short "$CANDIDATE")"
echo "editor commits since the last sync:"; git log --format='  %h %an %ad %s' --date=iso "${last}..origin/${TARGET_BRANCH}" || true
python3 "$here/theme_sync_merge.py" --prev "${prev}:hyper" --new "${CANDIDATE}:hyper" --target "origin/${TARGET_BRANCH}"
