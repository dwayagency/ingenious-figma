#!/usr/bin/env bash
# Copy the horizon/ tree from template-shopify-mistercucina onto the root of
# tema-mc-installabile and push that branch when the theme actually changed.
set -euo pipefail

# The checkout below replaces this repository copy. Keep running from /tmp.
if [[ "${SYNC_REEXEC:-}" != "1" ]]; then
  copy="$(mktemp)"
  cp "$0" "$copy"
  chmod +x "$copy"
  export SYNC_REEXEC=1
  exec "$copy"
fi


SOURCE_BRANCH="${SOURCE_BRANCH:-template-shopify-mistercucina}"
TARGET_BRANCH="${TARGET_BRANCH:-tema-mc-installabile}"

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

# Keep the changes made in the Shopify theme editor. Shopify commits them to the target branch
# (settings_data.json, templates/*.json, section groups). Since the last sync, if such a file changed
# on the target but not in horizon/, the target's version stays. If both changed, horizon/ wins and
# the job prints a warning: copy the editor change into horizon/ by hand.
BASE="$(git log -1 --format=%H --grep='^Sync the Horizon theme' "origin/${TARGET_BRANCH}" || true)"
if [[ -n "$BASE" ]]; then
  while IFS= read -r f; do
    case "$f" in
      config/settings_data.json|templates/*.json|templates/customers/*.json|sections/*.json) ;;
      *) continue ;;
    esac
    target_blob="$(git rev-parse -q --verify "origin/${TARGET_BRANCH}:${f}" || true)"
    [[ -z "$target_blob" ]] && continue
    base_blob="$(git rev-parse -q --verify "${BASE}:${f}" || true)"
    source_blob="$(git rev-parse -q --verify "${SOURCE_SHA}:horizon/${f}" || true)"
    if [[ "$source_blob" == "$base_blob" ]]; then
      echo "Keeping the theme-editor version of ${f}."
      git checkout "origin/${TARGET_BRANCH}" -- "$f"
    elif [[ "$source_blob" != "$target_blob" ]]; then
      echo "::warning file=${f}::${f} changed both in the theme editor and in horizon/; horizon/ wins."
    fi
  done < <(git diff --name-only "$BASE" "origin/${TARGET_BRANCH}")
fi

if git diff --cached --quiet && git diff --quiet; then
  echo "tema-mc-installabile already matches horizon at ${SOURCE_SHA}."
  exit 0
fi

git -c user.name="${GIT_AUTHOR_NAME:-github-actions[bot]}" \
  -c user.email="${GIT_AUTHOR_EMAIL:-41898282+github-actions[bot]@users.noreply.github.com}" \
  commit -m "Sync the Horizon theme from ${SOURCE_BRANCH}."

if [[ "${SYNC_PUSH:-1}" == "1" ]]; then
  git push origin "HEAD:${TARGET_BRANCH}"
fi
