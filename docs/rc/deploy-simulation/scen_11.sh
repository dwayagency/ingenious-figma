source /tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/deploy-agent/lib.sh
J=$SP/jedit.py; G=$SP/jget.py
set -e
val() { show_t "$1" | $G "$2"; }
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
