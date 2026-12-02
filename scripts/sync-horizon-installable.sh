#!/usr/bin/env bash
# Copy the horizon/ tree from template-shopify-trovaincasso onto the root of
# tema-trovaincasso-installabile and push that branch when the theme actually changed.
set -euo pipefail

# The checkout below replaces this repository copy. Keep running from /tmp.
if [[ "${SYNC_REEXEC:-}" != "1" ]]; then
  copy="$(mktemp)"
  cp "$0" "$copy"
  chmod +x "$copy"
  export SYNC_REEXEC=1
  exec "$copy"
fi

SOURCE_BRANCH="${SOURCE_BRANCH:-template-shopify-trovaincasso}"
TARGET_BRANCH="${TARGET_BRANCH:-tema-trovaincasso-installabile}"

if [[ -z "${SOURCE_SHA:-}" ]]; then
  if [[ -n "${GITHUB_SHA:-}" ]]; then
    SOURCE_SHA="$GITHUB_SHA"
  else
    git fetch origin "$SOURCE_BRANCH"
    SOURCE_SHA="$(git rev-parse "origin/${SOURCE_BRANCH}")"
  fi
fi

git fetch origin "$TARGET_BRANCH"
git checkout -B "$TARGET_BRANCH" "origin/${TARGET_BRANCH}"

TREE="$(git rev-parse "${SOURCE_SHA}:horizon")"
git read-tree --reset -u "$TREE"

if git diff --cached --quiet && git diff --quiet; then
  echo "${TARGET_BRANCH} already matches horizon at ${SOURCE_SHA}."
  exit 0
fi

git -c user.name="${GIT_AUTHOR_NAME:-github-actions[bot]}" \
  -c user.email="${GIT_AUTHOR_EMAIL:-41898282+github-actions[bot]@users.noreply.github.com}" \
  commit -m "Sync the Horizon theme from ${SOURCE_BRANCH}."

if [[ "${SYNC_PUSH:-1}" == "1" ]]; then
  git push origin "HEAD:${TARGET_BRANCH}"
fi
