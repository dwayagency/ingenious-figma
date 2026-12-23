#!/usr/bin/env python3
"""Static preflight for an installable Shopify theme tree .

Usage: theme_preflight.py <theme-root>     (e.g. hyper/ on the source branch, or the target checkout)
Checks (exit 1 on any error):
  1. only Shopify theme folders at the root; no dotfiles, docs, tests, node_modules, .env;
  2. allowed file types per folder;
  3. every *.json parses (the Shopify "/* auto-generated */" header is allowed);
  4. every {% schema %} block in sections/*.liquid parses as JSON;
  5. templates / section groups: each id in "order" exists in "sections", each "block_order" id in "blocks",
     and every section "type" exists as sections/<type>.liquid (or is an app block / _blocks);
  6. every {% render 'x' %} / {% include 'x' %} with a literal name points to snippets/x.liquid;
  7. config/settings_schema.json and settings_data.json exist; layout/theme.liquid exists.
"""
import json, os, re, sys

ROOT_DIRS = {"assets", "blocks", "config", "layout", "locales", "sections", "snippets", "templates"}
EXT = {
    "assets": None,  # any static asset
    "blocks": {".liquid"}, "config": {".json"}, "layout": {".liquid"}, "locales": {".json"},
    "sections": {".liquid", ".json"}, "snippets": {".liquid"}, "templates": {".liquid", ".json"},
}
BANNED_ASSET = re.compile(r"(\.map|\.md|\.ts|\.scss|\.env|\.test\.js|\.spec\.js)$", re.I)

errors, warnings = [], []


def load_json(path):
    raw = open(path, encoding="utf-8").read()
    if raw.lstrip().startswith("/*"):
        raw = raw[raw.index("*/") + 2:]
    return json.loads(raw)


def main(root):
    root = os.path.abspath(root)
    for name in sorted(os.listdir(root)):
        full = os.path.join(root, name)
        if name == ".git":
            continue
        if name not in ROOT_DIRS or not os.path.isdir(full):
            errors.append(f"unexpected entry at theme root: {name}")
    for d in ROOT_DIRS:
        base = os.path.join(root, d)
        if not os.path.isdir(base):
            continue
        for dp, dns, fns in os.walk(base):
            rel_dir = os.path.relpath(dp, root)
            if rel_dir.count(os.sep) > 1 or (rel_dir.count(os.sep) == 1 and rel_dir != os.path.join("templates", "customers")):
                errors.append(f"unexpected sub-folder: {rel_dir}")
            for fn in fns:
                rel = os.path.join(rel_dir, fn)
                if fn.startswith(".") or "node_modules" in rel:
                    errors.append(f"dev file in theme: {rel}")
                ext = os.path.splitext(fn)[1].lower()
                allowed = EXT[d]
                if allowed is not None and ext not in allowed:
                    errors.append(f"file type not allowed in {d}/: {rel}")
                if d == "assets" and BANNED_ASSET.search(fn):
                    errors.append(f"dev file in assets: {rel}")
                if ext == ".json":
                    try:
                        data = load_json(os.path.join(dp, fn))
                    except Exception as e:  # noqa
                        errors.append(f"invalid JSON: {rel}: {e}")
                        continue
                    if d in ("templates", "sections") and isinstance(data, dict) and "sections" in data:
                        check_template(rel, data, root)
                if ext == ".liquid":
                    check_liquid(rel, os.path.join(dp, fn), root)
    for req in ("config/settings_schema.json", "config/settings_data.json", "layout/theme.liquid"):
        if not os.path.exists(os.path.join(root, req)):
            errors.append(f"missing required file: {req}")


def section_exists(root, t):
    return (t.startswith("shopify://apps/") or t.startswith("_")
            or os.path.exists(os.path.join(root, "sections", t + ".liquid")))


def check_template(rel, data, root):
    secs = data.get("sections", {})
    for sid in data.get("order", []):
        if sid not in secs:
            errors.append(f"{rel}: order references missing section '{sid}'")
    for sid, s in secs.items():
        t = s.get("type", "")
        if t and not section_exists(root, t):
            errors.append(f"{rel}: section '{sid}' has type '{t}' but sections/{t}.liquid does not exist")
        blocks = s.get("blocks", {}) or {}
        for bid in s.get("block_order", []) or []:
            if bid not in blocks:
                errors.append(f"{rel}: section '{sid}' block_order references missing block '{bid}'")
        check_inline(rel, sid, s, root)


def check_inline(rel, sid, s, root):
    """Shopify refuses the whole file when an inline_richtext setting holds a block tag or a <br>."""
    try:
        src = open(os.path.join(root, "sections", f"{s.get('type')}.liquid"), encoding="utf-8").read()
        schema = json.loads(SCHEMA.search(src).group(1))
    except Exception:  # noqa: a missing or broken section is reported elsewhere
        return
    kinds = {b.get("type"): b.get("settings", []) for b in schema.get("blocks", [])}
    items = [(sid, schema.get("settings", []), s.get("settings", {}))]
    items += [(f"{sid}/{b}", kinds.get(v.get("type"), []), v.get("settings", {})) for b, v in (s.get("blocks") or {}).items()]
    for where, defs, values in items:
        for d in defs:
            value = (values or {}).get(d.get("id"))
            if d.get("type") == "inline_richtext" and isinstance(value, str) and re.search(r"<(?:br|p|div|h\d|ul|ol|li)\b", value):
                errors.append(f"{rel}: '{where}' setting '{d['id']}' holds a tag Shopify refuses in inline text: {value[:60]}")


SCHEMA = re.compile(r"{%-?\s*schema\s*-?%}(.*?){%-?\s*endschema\s*-?%}", re.S)
COMMENT = re.compile(r"{%-?\s*(comment|doc|raw)\s*-?%}.*?{%-?\s*end\1\s*-?%}", re.S)
RENDER = re.compile(r"{%-?\s*(?:render|include)\s+['\"]([^'\"]+)['\"]")
RENDER_TAG = re.compile(r"^\s*(?:render|include)\s+['\"]([^'\"]+)['\"]", re.M)  # inside {% liquid %}


def check_names(rel, schema):
    """Shopify refuses the whole file when a section, block or preset name is over 25 characters."""
    items = [schema] + schema.get("blocks", []) + schema.get("presets", [])
    for item in items:
        name = item.get("name")
        if isinstance(name, str) and not name.startswith("t:") and len(name) > 25:
            errors.append(f"{rel}: name over 25 characters, Shopify refuses the file: '{name}'")


def check_liquid(rel, path, root):
    src = open(path, encoding="utf-8", errors="replace").read()
    if rel.startswith("sections" + os.sep) or rel.startswith("blocks" + os.sep):
        m = SCHEMA.search(src)
        if m:
            try:
                check_names(rel, json.loads(m.group(1)))
            except Exception as e:  # noqa
                errors.append(f"invalid {{% schema %}} JSON: {rel}: {e}")
    code = COMMENT.sub("", src)
    names = set(RENDER.findall(code)) | set(RENDER_TAG.findall(code))
    for n in names:
        if not os.path.exists(os.path.join(root, "snippets", n + ".liquid")):
            errors.append(f"{rel}: renders missing snippet '{n}'")
    if re.search(r"{%-?\s*if\s*-?%}", code):
        errors.append(f"{rel}: empty {{% if %}} condition")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
    for w in warnings:
        print(f"::warning::{w}")
    for e in errors:
        print(f"::error::{e}")
    print(f"preflight: {len(errors)} error(s), {len(warnings)} warning(s)")
    sys.exit(1 if errors else 0)
