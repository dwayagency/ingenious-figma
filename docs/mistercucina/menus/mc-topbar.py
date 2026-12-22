#!/usr/bin/env python3
"""Decision D02 · menu "mc-topbar" (MisterCucina · Topbar), shared by every theme of the store.

Target order: Assistenza · Spedizioni · Contattaci ("I nostri brand" leaves the topbar; it stays in the footer
menu mc-footer-azienda, shown in orange by the theme).

The theme hides a link to a page that does not exist (snippets/mc-link-empty.liquid), so "Spedizioni" can be
added now and appears by itself when the page "spedizioni" is published (phase 2).

Default: dry run, prints current items, target items and the diff. Nothing is written.
  python3 mc-topbar.py                      # read-only (needs SHOP and TOKEN to read the live menu)
  python3 mc-topbar.py --apply              # writes the menu (asks for confirmation)
  python3 mc-topbar.py --restore saved.json # puts back the items saved by a previous --apply

Env: SHOP=mistercucina-azh6x0ib.myshopify.com  TOKEN=<Admin API token with write_online_store_navigation>
Never commit the token.
"""
import json, os, sys, urllib.request

MENU_ID = "gid://shopify/Menu/372003864958"
TARGET = [
    {"title": "Assistenza", "type": "HTTP", "url": "/pages/contact"},
    {"title": "Spedizioni", "type": "HTTP", "url": "/pages/spedizioni"},
    {"title": "Contattaci", "type": "HTTP", "url": "/pages/contact"},
]
# Read on 2026-12-22 (Admin API, read-only) — used when SHOP/TOKEN are not set
CURRENT_2026_12_22 = [
    {"title": "Assistenza", "type": "HTTP", "url": "/pages/contact"},
    {"title": "I nostri brand", "type": "HTTP", "url": "/pages/marche"},
    {"title": "Contattaci", "type": "HTTP", "url": "/pages/contact"},
]


def gql(query, variables=None):
    shop, token = os.environ.get("SHOP"), os.environ.get("TOKEN")
    req = urllib.request.Request(
        f"https://{shop}/admin/api/2025-10/graphql.json",
        data=json.dumps({"query": query, "variables": variables or {}}).encode(),
        headers={"Content-Type": "application/json", "X-Shopify-Access-Token": token},
    )
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read())


def current():
    if not (os.environ.get("SHOP") and os.environ.get("TOKEN")):
        print("(SHOP/TOKEN not set: using the snapshot of 2026-12-22)")
        return "MisterCucina · Topbar", "mc-topbar", CURRENT_2026_12_22
    d = gql("query($id:ID!){ menu(id:$id){ title handle items{ title type url } } }", {"id": MENU_ID})["data"]["menu"]
    return d["title"], d["handle"], [{"title": i["title"], "type": i["type"], "url": i["url"]} for i in d["items"]]


def show(title, items):
    print(title)
    for i, it in enumerate(items, 1):
        print(f"  {i}. {it['title']:<16} {it['url']}")


def update(title, handle, items):
    q = """mutation($id:ID!,$title:String!,$handle:String!,$items:[MenuItemUpdateInput!]!){
      menuUpdate(id:$id,title:$title,handle:$handle,items:$items){ menu{ id } userErrors{ field message } } }"""
    r = gql(q, {"id": MENU_ID, "title": title, "handle": handle, "items": items})
    errors = r.get("data", {}).get("menuUpdate", {}).get("userErrors") or r.get("errors")
    if errors:
        sys.exit(f"Errors: {errors}")


def main():
    title, handle, items = current()
    show("Current:", items)
    if "--restore" in sys.argv:
        saved = json.load(open(sys.argv[sys.argv.index("--restore") + 1]))
        show("Restore to:", saved)
        if input("Type RESTORE to write: ") == "RESTORE":
            update(title, handle, saved)
            print("Restored.")
        return
    show("Target:", TARGET)
    removed = [i["title"] for i in items if i["title"] not in {t["title"] for t in TARGET}]
    added = [t["title"] for t in TARGET if t["title"] not in {i["title"] for i in items}]
    print(f"Diff: removed {removed or '-'}, added {added or '-'}, order {' · '.join(t['title'] for t in TARGET)}")
    if "--apply" not in sys.argv:
        print("Dry run: nothing written. Use --apply to write.")
        return
    if not (os.environ.get("SHOP") and os.environ.get("TOKEN")):
        sys.exit("--apply needs SHOP and TOKEN.")
    backup = f"mc-topbar-backup.json"
    json.dump(items, open(backup, "w"), ensure_ascii=False, indent=2)
    print(f"Backup of the current items: {backup} (restore with --restore {backup})")
    if input("Type APPLY to write the shared menu: ") == "APPLY":
        update(title, handle, TARGET)
        print("Done.")


if __name__ == "__main__":
    main()
