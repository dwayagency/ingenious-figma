#!/usr/bin/env bash
source /tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/deploy-agent/lib.sh
export SYNC_SCRIPT=$SP/proposed/sync-hyper-installable.sh
J=$SP/jedit.py; G=$SP/jget.py
set -e
val() { show_t "$1" | $G "$2"; }
moved() { [ "$(tgt rev-parse $T)" = "$1" ] && echo no || echo yes; }

echo "### P1 CSS-only (sanity)"; setup p01-css
echo '/* SIM-CSS-1 */' >> dev/hyper/assets/mc-hyper.css; dev_push css; run_sync
echo "  css deployed: $(show_t assets/mc-hyper.css | grep -c SIM-CSS-1); trailer: $(tgt log -1 --format=%b $T | tr -d '\n')"
echo "  target tree == hyper tree: $([ "$(tgt rev-parse $T^{tree})" = "$(tgt rev-parse $S:hyper)" ] && echo yes || echo no)"

echo "### P7/P7b editor JSON kept across two syncs"; setup p07-editor
editor_push bash -c "$J $W/editor/templates/index.json sections.hero.settings.slide_height EDITOR-7 && $J $W/editor/config/settings_data.json platform_customizations.sim_editor_7 EDITOR-7 && $J $W/editor/locales/it.json general.password_page.login_form_heading EDITOR-LOCALE && cp $W/editor/templates/page.json $W/editor/templates/page.sim-editor.json"
echo '/* 7 */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 7"; run_sync
echo "  sync#1: slide=$(val templates/index.json sections.hero.settings.slide_height) sd=$(val config/settings_data.json platform_customizations.sim_editor_7) locale=$(val locales/it.json general.password_page.login_form_heading) newtpl=$(tgt cat-file -e $T:templates/page.sim-editor.json && echo present)"
echo '/* 7b */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 7b"; run_sync
echo "  sync#2: slide=$(val templates/index.json sections.hero.settings.slide_height) sd=$(val config/settings_data.json platform_customizations.sim_editor_7) locale=$(val locales/it.json general.password_page.login_form_heading) newtpl=$(tgt cat-file -e $T:templates/page.sim-editor.json && echo present || echo GONE)"
$J dev/hyper/templates/index.json sections.hero.settings.autoplay REPO-7c; dev_push "repo json 7c"; run_sync
echo "  sync#3 (repo edits another key of index.json): slide=$(val templates/index.json sections.hero.settings.slide_height) autoplay=$(val templates/index.json sections.hero.settings.autoplay)"

echo "### P7c code editor change to .liquid -> sync must stop"; setup p07c-code; b=$(tgt rev-parse $T)
editor_push bash -c "echo '{%- comment -%}EDITOR-LIQ{%- endcomment -%}' >> $W/editor/snippets/price.liquid"
b=$(tgt rev-parse $T); echo '/* 7c */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 7c"; run_sync; echo "  target moved: $(moved $b)"
echo "  after backporting the change into hyper/:"; echo '{%- comment -%}EDITOR-LIQ{%- endcomment -%}' >> dev/hyper/snippets/price.liquid; dev_push backport; run_sync
echo "  EDITOR-LIQ on target: $(show_t snippets/price.liquid | grep -c EDITOR-LIQ); css: $(show_t assets/mc-hyper.css | grep -c '7c')"

echo "### P8 deletion"; setup p08-delete
git -C dev rm -q hyper/snippets/mc-spec-table.liquid; dev_push delete; run_sync
echo "  deleted on target: $(tgt cat-file -e $T:snippets/mc-spec-table.liquid 2>/dev/null && echo no || echo yes)"
echo "### P8c deleting a snippet still rendered -> preflight blocks"; setup p08c-delete-used; b=$(tgt rev-parse $T)
git -C dev rm -q hyper/snippets/price.liquid; dev_push "delete used"; run_sync; echo "  target moved: $(moved $b)"

echo "### P9a same-key conflict -> stop"; setup p09a; 
editor_push $J $W/editor/templates/index.json sections.hero.settings.slide_height EDITOR-9; b=$(tgt rev-parse $T)
$J dev/hyper/templates/index.json sections.hero.settings.slide_height REPO-9; dev_push "repo 9"; run_sync; echo "  target moved: $(moved $b)"
echo "### P9b different keys -> merged"; setup p09b
editor_push $J $W/editor/templates/index.json sections.hero.settings.autoplay EDITOR-9b
$J dev/hyper/templates/index.json sections.hero.settings.slide_height REPO-9b; dev_push "repo 9b"; run_sync
echo "  autoplay=$(val templates/index.json sections.hero.settings.autoplay) slide=$(val templates/index.json sections.hero.settings.slide_height)"

echo "### P10c race -> retry"; setup p10c-race
mkdir -p shim; cat > shim/git <<SH
#!/usr/bin/env bash
if [[ "\$1" == "push" && ! -e $W/raced ]]; then
  touch $W/raced
  ( cd $W/editor && PATH=/usr/bin:/bin $SP/jedit.py templates/index.json sections.hero.settings.slide_height EDITOR-RACE && /usr/bin/git add -A && /usr/bin/git commit -qm "Update from Shopify (race)" && /usr/bin/git push -q origin $T )
fi
exec /usr/bin/git "\$@"
SH
chmod +x shim/git; echo '/* SIM-10c */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 10c"
sha=$(tgt rev-parse $S); rm -rf runner; git clone -q --no-local remote.git runner; git -C runner checkout -q $sha
set +e; (cd runner && PATH=$W/shim:$PATH GITHUB_SHA=$sha $SYNC_SCRIPT) > sync.log 2>&1; RC=$?; set -e
echo "sync exit=$RC"; grep -E 'retry|keep|To ' sync.log | sed 's/^/  | /'
echo "  css: $(show_t assets/mc-hyper.css | grep -c SIM-10c) slide=$(val templates/index.json sections.hero.settings.slide_height)"

echo "### P10d invalid JSON -> preflight blocks"; setup p10d; b=$(tgt rev-parse $T)
printf '{ "sections": { broken' > dev/hyper/templates/page.json; dev_push broken; run_sync; echo "  target moved: $(moved $b)"

echo "### P10e SHA not on source branch -> refused"; setup p10e; b=$(tgt rev-parse $T)
git -C dev checkout -q -b feature-x; echo '/* FX */' >> dev/hyper/assets/mc-hyper.css; git -C dev add -A; git -C dev commit -qm fx; git -C dev push -q origin feature-x
run_sync $(git -C dev rev-parse HEAD); echo "  target moved: $(moved $b)"

echo "### P11c revert on source after an editor change to another key"; setup p11c
$J dev/hyper/templates/index.json sections.hero.settings.slide_height BAD-11c; dev_push "bad json"; run_sync
editor_push $J $W/editor/templates/index.json sections.hero.settings.autoplay EDITOR-11c
git -C dev revert --no-edit HEAD >/dev/null; git -C dev push -q origin $S; run_sync
echo "  slide=$(val templates/index.json sections.hero.settings.slide_height) autoplay=$(val templates/index.json sections.hero.settings.autoplay)"
