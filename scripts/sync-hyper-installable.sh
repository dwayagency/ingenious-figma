#!/usr/bin/env bash
# Sync hyper/ (template-shopify-trovaincasso) onto tema-trovaincasso-installabile, the branch Shopify publishes.
# Differences from the current script:
#  - 3-way merge against the hyper/ tree of the PREVIOUS synced source commit (recorded as a
#    "Source-Sha:" trailer), so editor changes survive every later sync, not only the next one;
#  - locales/*.json are editor-managed too; editor-created/deleted templates are kept;
#  - conflicts and code changed outside Git stop the sync (exit 3) instead of "hyper/ wins";
#  - refuses a SOURCE_SHA that is not on the source branch;
#  - runs the preflight validation on the merged tree before committing;
#  - retries once when Shopify commits to the target between fetch and push.
set -euo pipefail

if [[ "${SYNC_REEXEC:-}" != "1" ]]; then
  dir="$(mktemp -d)"; here="$(cd "$(dirname "$0")" && pwd)"
  cp "$0" "$here/theme_sync_merge.py" "$here/theme_preflight.py" "$dir/"
  export SYNC_REEXEC=1 SYNC_HELPERS="$dir"
  exec bash "$dir/$(basename "$0")"
fi

SOURCE_BRANCH="${SOURCE_BRANCH:-template-shopify-trovaincasso}"
TARGET_BRANCH="${TARGET_BRANCH:-tema-trovaincasso-installabile}"
SOURCE_SHA="${SOURCE_SHA:-${GITHUB_SHA:-}}"

git fetch -q origin "$SOURCE_BRANCH"
[[ -z "$SOURCE_SHA" ]] && SOURCE_SHA="$(git rev-parse "origin/${SOURCE_BRANCH}")"
if ! git merge-base --is-ancestor "$SOURCE_SHA" "origin/${SOURCE_BRANCH}"; then
  echo "::error::${SOURCE_SHA} is not on ${SOURCE_BRANCH}; refusing to publish it to ${TARGET_BRANCH}."; exit 4
fi
git rev-parse -q --verify "${SOURCE_SHA}:hyper" >/dev/null || { echo "::error::no hyper/ in ${SOURCE_SHA}"; exit 4; }

attempt() {
  git fetch -q origin "$TARGET_BRANCH"
  git checkout -q -B "$TARGET_BRANCH" "origin/${TARGET_BRANCH}"
  local last prev
  last="$(git log -1 --format=%H --grep='^Sync the H\(orizon\|yper\) theme' "origin/${TARGET_BRANCH}" || true)"
  prev="$(git log -1 --format=%B "$last" 2>/dev/null | sed -n 's/^Source-Sha: //p' | tail -1)"
  if [[ -z "$prev" && -n "$last" ]]; then
    # Bootstrap for syncs made by the old script: the last source commit before that sync.
    prev="$(git rev-list -1 --before="$(git log -1 --format=%cI "$last")" "origin/${SOURCE_BRANCH}" -- hyper)"
  fi
  local prev_tree
  prev_tree="$(git rev-parse -q --verify "${prev}:hyper" 2>/dev/null || git rev-parse "origin/${TARGET_BRANCH}^{tree}")"
  python3 "$SYNC_HELPERS/theme_sync_merge.py" --prev "$prev_tree" --new "${SOURCE_SHA}:hyper" \
    --target "origin/${TARGET_BRANCH}" --apply ${ALLOW_CODE_DRIFT:+--allow-code-drift}
  python3 "$SYNC_HELPERS/theme_preflight.py" .
  git add -A
  if git diff --cached --quiet; then
    echo "${TARGET_BRANCH} already matches hyper at ${SOURCE_SHA}."; exit 0
  fi
  git -c user.name="${GIT_AUTHOR_NAME:-github-actions[bot]}" \
    -c user.email="${GIT_AUTHOR_EMAIL:-41898282+github-actions[bot]@users.noreply.github.com}" \
    commit -q -m "Sync the Hyper theme from ${SOURCE_BRANCH}." -m "Source-Sha: ${SOURCE_SHA}"
  [[ "${SYNC_PUSH:-1}" == "1" ]] || exit 0
  git push origin "HEAD:${TARGET_BRANCH}" || exit 10
}

# Each attempt runs in a subshell so that `set -e` stays active inside it.
set +e; ( set -e; attempt ); rc=$?; set -e
if [[ $rc -eq 10 ]]; then
  echo "Push rejected (the target moved); retrying once on the new target tip."
  set +e; ( set -e; attempt ); rc=$?; set -e
fi
exit $rc
