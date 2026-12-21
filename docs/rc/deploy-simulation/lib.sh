# Simulation helpers. Source this file. Everything lives under $SP; nothing touches /home/user/ingenious-figma.
SP=/tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/deploy-agent
export TMPDIR=$SP/tmp
export GIT_CONFIG_GLOBAL=$SP/gitconfig
git config --file $SP/gitconfig user.name "sim-dev"
git config --file $SP/gitconfig user.email "dev@example.invalid"
git config --file $SP/gitconfig advice.detachedHead false
S=template-shopify-mistercucina
T=tema-mc-installabile

# fresh fake remote for a scenario: $1 = scenario dir
setup() {
  W=$SP/runs/$1; rm -rf "$W"; mkdir -p "$W"; cd "$W"
  git clone -q --bare --shared $SP/seed.git remote.git; git -C remote.git symbolic-ref HEAD refs/heads/$S
  git clone -q --shared remote.git dev -b $S
  git clone -q --shared remote.git editor -b $T
  git -C editor config user.name "shopify[bot]"
  git -C editor config user.email "79544226+shopify[bot]@users.noreply.github.com"
}

# dev commit+push on the source branch: $1 = message
dev_push() { git -C "$W/dev" add -A && git -C "$W/dev" commit -q -m "$1" && git -C "$W/dev" push -q origin $S; }

# editor (Shopify) commit+push on the target branch
editor_push() { git -C "$W/editor" pull -q --ff-only origin $T; "$@"; git -C "$W/editor" add -A && git -C "$W/editor" commit -q -m "Update from Shopify for theme sim/$T" && git -C "$W/editor" push -q origin $T; }

# emulate the workflow: actions/checkout (fetch-depth 0, detached at GITHUB_SHA) + run the script from that checkout
run_sync() {
  local sha; sha=$(git -C "$W/remote.git" rev-parse $S)
  rm -rf "$W/runner"; git clone -q --no-local "$W/remote.git" "$W/runner"; git -C "$W/runner" checkout -q "$sha"
  set +e
  (cd "$W/runner" && GITHUB_SHA="${1:-$sha}" ${SYNC_SCRIPT:-./scripts/sync-hyper-installable.sh}) > "$W/sync.log" 2>&1
  RC=$?
  set -e
  echo "sync exit=$RC"; sed 's/^/  | /' "$W/sync.log" | tail -8
}

tgt() { git -C "$W/remote.git" "$@"; }
show_t() { git -C "$W/remote.git" show "$T:$1"; }
