#!/usr/bin/env bash
source /tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/deploy-agent/lib.sh
set -e
check() { # $1 file in target  $2 grep pattern
  if show_t "$1" 2>/dev/null | grep -q -- "$2"; then echo "  OK: $1 contains '$2'"; else echo "  FAIL: $1 lacks '$2'"; fi; }

echo "### S1 CSS-only"; setup s01-css
echo '/* SIM-CSS-1 */ .sim{color:red}' >> dev/hyper/assets/mc-hyper.css; dev_push "css"; run_sync
check assets/mc-hyper.css SIM-CSS-1; tgt diff --stat $T~1 $T | tail -2

echo "### S2 JS-only"; setup s02-js
echo '// SIM-JS-2' >> dev/hyper/assets/mistercucina.js; dev_push "js"; run_sync
check assets/mistercucina.js SIM-JS-2; tgt diff --stat $T~1 $T | tail -2

echo "### S3 Liquid"; setup s03-liquid
echo '{%- comment -%}SIM-LIQ-3{%- endcomment -%}' >> dev/hyper/snippets/price.liquid; dev_push "liquid"; run_sync
check snippets/price.liquid SIM-LIQ-3; tgt diff --stat $T~1 $T | tail -2

echo "### S4 new section"; setup s04-newsection
cat > dev/hyper/sections/mc-sim-new.liquid <<'L'
<div class="mc-sim">{{ section.settings.title }}</div>
{% schema %}
{"name":"MC sim","settings":[{"type":"text","id":"title","label":"Title","default":"SIM-SEC-4"}],"presets":[{"name":"MC sim"}]}
{% endschema %}
L
dev_push "new section"; run_sync
check sections/mc-sim-new.liquid SIM-SEC-4; tgt diff --stat $T~1 $T | tail -2

echo "### S5 new schema setting (settings_schema.json + section schema)"; setup s05-schema
python3 - dev/hyper/config/settings_schema.json <<'P'
import json,sys; p=sys.argv[1]; d=json.load(open(p))
d.append({"name":"SIM","settings":[{"type":"checkbox","id":"sim_flag_5","label":"Sim flag","default":True}]})
json.dump(d,open(p,'w'),indent=2,ensure_ascii=False)
P
dev_push "new setting"; run_sync
check config/settings_schema.json sim_flag_5
echo "  settings_data.json unchanged by sync? $(tgt diff --quiet $T~1 $T -- config/settings_data.json && echo yes || echo no)"
tgt diff --stat $T~1 $T | tail -3

echo "### S6 template JSON change (no prior editor change)"; setup s06-template
python3 - dev/hyper/templates/product.json <<'P'
import json,sys,re; p=sys.argv[1]; raw=open(p).read()
body=raw[raw.index('{'):] if raw.lstrip().startswith('/*') else raw
d=json.loads(body); d.setdefault('sim_marker','SIM-TPL-6')
open(p,'w').write(json.dumps(d,indent=2,ensure_ascii=False))
P
dev_push "template"; run_sync
check templates/product.json SIM-TPL-6; tgt diff --stat $T~1 $T | tail -2
