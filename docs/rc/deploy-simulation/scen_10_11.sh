#!/usr/bin/env bash
source /tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/deploy-agent/lib.sh
J=$SP/jedit.py; G=$SP/jget.py
set -e
val() { show_t "$1" | $G "$2"; }

echo "### S10a hyper/ missing in the source commit"
setup s10a-nohyper; before=$(tgt rev-parse $T)
git -C dev rm -q -r hyper; dev_push "remove hyper"; run_sync
echo "  target moved: $([ "$(tgt rev-parse $T)" = "$before" ] && echo no || echo YES)"

echo "### S10b push refused by the remote (pre-receive hook = protected branch / missing permission)"
setup s10b-pushfail; before=$(tgt rev-parse $T)
printf '#!/bin/sh\necho "denied by sim hook" >&2\nexit 1\n' > remote.git/hooks/pre-receive; chmod +x remote.git/hooks/pre-receive
echo '/* SIM-10b */' >> dev/hyper/assets/mc-hyper.css; git -C dev add -A; git -C dev commit -qm css10b
rm remote.git/hooks/pre-receive; git -C dev push -q origin $S
printf '#!/bin/sh\nwhile read o n r; do case "$r" in refs/heads/tema-mc-installabile) echo "denied by sim hook" >&2; exit 1;; esac; done\n' > remote.git/hooks/pre-receive; chmod +x remote.git/hooks/pre-receive
run_sync
echo "  target moved: $([ "$(tgt rev-parse $T)" = "$before" ] && echo no || echo YES)"
rm remote.git/hooks/pre-receive

echo "### S10c race: Shopify commits to the target between the script's fetch and its push"
setup s10c-race; before=$(tgt rev-parse $T)
mkdir -p shim; cat > shim/git <<SH
#!/usr/bin/env bash
if [[ "\$1" == "push" && ! -e $W/raced ]]; then
  touch $W/raced
  ( cd $W/editor && PATH=/usr/bin:/bin $SP/jedit.py templates/index.json sections.hero.settings.slide_height EDITOR-RACE && /usr/bin/git add -A && /usr/bin/git commit -qm "Update from Shopify (race)" && /usr/bin/git push -q origin $T )
fi
exec /usr/bin/git "\$@"
SH
chmod +x shim/git
echo '/* SIM-10c */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 10c"
sha=$(tgt rev-parse $S); rm -rf runner; git clone -q --no-local remote.git runner; git -C runner checkout -q $sha
set +e; (cd runner && PATH=$W/shim:$PATH GITHUB_SHA=$sha ./scripts/sync-hyper-installable.sh) > sync.log 2>&1; RC=$?; set -e
echo "sync exit=$RC"; tail -4 sync.log | sed 's/^/  | /'
echo "  target head author: $(tgt log -1 --format=%an $T); slide_height=$(val templates/index.json sections.hero.settings.slide_height); CSS-10c deployed: $(show_t assets/mc-hyper.css | grep -c SIM-10c)"
echo "  re-run (what the next push would do):"; run_sync; echo "  CSS-10c deployed: $(show_t assets/mc-hyper.css | grep -c SIM-10c); slide_height=$(val templates/index.json sections.hero.settings.slide_height)"

echo "### S10d invalid JSON / invalid Liquid in hyper/"
setup s10d-invalid
printf '{ "sections": { broken' > dev/hyper/templates/page.json
echo '{% if %}' >> dev/hyper/snippets/price.liquid
dev_push "broken"; run_sync
echo "  broken page.json deployed: $(show_t templates/page.json | head -c 30)"

echo "### S10e workflow_dispatch / GITHUB_SHA from another branch"
setup s10e-otherbranch
git -C dev checkout -q -b feature-x; echo '/* FEATURE-X-NOT-REVIEWED */' >> dev/hyper/assets/mc-hyper.css; git -C dev add -A; git -C dev commit -qm fx; git -C dev push -q origin feature-x
fx=$(git -C dev rev-parse HEAD); run_sync $fx
echo "  feature-x content on target: $(show_t assets/mc-hyper.css | grep -c FEATURE-X); target commit msg: $(tgt log -1 --format=%s $T)"

echo "### S11a rollback by git revert on the source branch"
setup s11a-revert
echo '/* BAD-RELEASE */' >> dev/hyper/assets/mc-hyper.css; dev_push "bad release"; run_sync
git -C dev revert --no-edit HEAD; git -C dev push -q origin $S; run_sync
echo "  BAD-RELEASE on target: $(show_t assets/mc-hyper.css | grep -c BAD-RELEASE); target tree == hyper tree: $([ "$(tgt rev-parse $T^{tree})" = "$(tgt rev-parse $S:hyper)" ] && echo yes || echo no)"

echo "### S11b rollback by resetting/force-pushing the target branch"
setup s11b-reset; good=$(tgt rev-parse $T)
echo '/* BAD-RELEASE */' >> dev/hyper/assets/mc-hyper.css; dev_push "bad release"; run_sync
git -C editor fetch -q origin; git -C editor push -q -f origin $good:refs/heads/$T
echo "  after force-push: BAD-RELEASE on target: $(show_t assets/mc-hyper.css | grep -c BAD-RELEASE)"
echo '/* NEXT-FIX */' >> dev/hyper/assets/mc-hyper.css; dev_push "next unrelated change"; run_sync
echo "  after next sync: BAD-RELEASE on target: $(show_t assets/mc-hyper.css | grep -c BAD-RELEASE)  (reset was undone)"

echo "### S11c revert on source while the editor changed the same JSON after the bad release"
setup s11c-revert-json
$J dev/hyper/templates/index.json sections.hero.settings.slide_height BAD-11c; dev_push "bad json"; run_sync
editor_push $J $W/editor/templates/index.json sections.hero.settings.autoplay EDITOR-11c
git -C dev revert --no-edit HEAD; git -C dev push -q origin $S; run_sync
echo "  slide_height=$(val templates/index.json sections.hero.settings.slide_height) autoplay=$(val templates/index.json sections.hero.settings.autoplay)"
