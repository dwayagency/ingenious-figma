#!/usr/bin/env bash
source /tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/deploy-agent/lib.sh
J=$SP/jedit.py; G=$SP/jget.py
set -e
val() { show_t "$1" | $G "$2"; }

echo "### S7 editor commit on target (index.json + settings_data.json), then CSS sync"
setup s07-editor
editor_push bash -c "$J $W/editor/templates/index.json sections.hero.settings.slide_height EDITOR-7 && $J $W/editor/config/settings_data.json platform_customizations.sim_editor_7 EDITOR-7"
echo '/* SIM-CSS-7 */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 7"; run_sync
echo "  after sync#1: index hero.slide_height=$(val templates/index.json sections.hero.settings.slide_height) settings_data.sim_editor_7=$(val config/settings_data.json platform_customizations.sim_editor_7)"
echo "### S7b second unrelated sync (no new editor change)"
echo '/* SIM-CSS-7b */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 7b"; run_sync
echo "  after sync#2: index hero.slide_height=$(val templates/index.json sections.hero.settings.slide_height) settings_data.sim_editor_7=$(val config/settings_data.json platform_customizations.sim_editor_7)"

echo "### S7c editor changes locales/it.json (Edit default theme content) + code-editor change to a .liquid, then CSS sync"
setup s07c-locale-liquid
editor_push bash -c "$J $W/editor/locales/it.json general.password_page.login_form_heading EDITOR-LOCALE && echo '{%- comment -%}EDITOR-LIQ{%- endcomment -%}' >> $W/editor/snippets/price.liquid"
echo '/* SIM-CSS-7c */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 7c"; run_sync
echo "  locale heading after sync: $(val locales/it.json general.password_page.login_form_heading)"
echo "  price.liquid has EDITOR-LIQ: $(show_t snippets/price.liquid | grep -c EDITOR-LIQ)"

echo "### S8 intentional deletion in hyper/"
setup s08-delete
git -C dev rm -q hyper/snippets/mc-spec-table.liquid; dev_push "delete"; run_sync
echo "  target still has snippets/mc-spec-table.liquid: $(tgt cat-file -e $T:snippets/mc-spec-table.liquid 2>/dev/null && echo yes || echo no)"
echo "  references left in theme: $(git -C dev grep -l "mc-spec-table" -- hyper | tr '\n' ' ')"
echo "### S8b editor-created template (templates/page.sim-editor.json) survives sync?"
setup s08b-editor-new-file
editor_push bash -c "cp $W/editor/templates/page.json $W/editor/templates/page.sim-editor.json"
echo '/* SIM-8b */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 8b"; run_sync
echo "  after sync#1: $(tgt cat-file -e $T:templates/page.sim-editor.json 2>/dev/null && echo present || echo GONE)"
echo '/* SIM-8b2 */' >> dev/hyper/assets/mc-hyper.css; dev_push "css 8b2"; run_sync
echo "  after sync#2: $(tgt cat-file -e $T:templates/page.sim-editor.json 2>/dev/null && echo present || echo GONE)"

echo "### S9a conflict: same key changed by editor and repo"
setup s09-conflict-same
editor_push $J $W/editor/templates/index.json sections.hero.settings.slide_height EDITOR-9
$J dev/hyper/templates/index.json sections.hero.settings.slide_height REPO-9; dev_push "repo 9"; run_sync
echo "  result slide_height=$(val templates/index.json sections.hero.settings.slide_height)"
echo "### S9b conflict: different keys in the same file"
setup s09-conflict-diff
editor_push $J $W/editor/templates/index.json sections.hero.settings.autoplay EDITOR-9b
$J dev/hyper/templates/index.json sections.hero.settings.slide_height REPO-9b; dev_push "repo 9b"; run_sync
echo "  result autoplay=$(val templates/index.json sections.hero.settings.autoplay) slide_height=$(val templates/index.json sections.hero.settings.slide_height)"
