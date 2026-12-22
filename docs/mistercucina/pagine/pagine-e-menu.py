#!/usr/bin/env python3
"""Decision D10 · information pages (draft) and footer menus. Shared store data: dry run by default.

  python3 pagine-e-menu.py                 # dry run: existing pages, pages to create, menu diffs
  python3 pagine-e-menu.py --create-drafts # creates the missing pages UNPUBLISHED (isPublished: false)
  python3 pagine-e-menu.py --menus         # writes the footer menus (only after this theme is live, see 02-contenuti.md)
  python3 pagine-e-menu.py --restore-menus backup.json

Env: SHOP, TOKEN (Admin API, write_online_store_pages / write_online_store_navigation). Never commit the token.
Page bodies are EMPTY on purpose: the texts come from the client / their lawyer (docs/mistercucina/pagine/*.md).
"""
import json, os, sys, urllib.request

PAGES = [  # title, handle, template suffix, SEO title, SEO description (proposals, to approve)
    ("Chi siamo", "chi-siamo", "chi-siamo", "Chi siamo | MisterCucina", "Chi è MisterCucina, lo specialista degli elettrodomestici."),
    ("Domande frequenti", "faq", "faq", "Domande frequenti | MisterCucina", "Risposte su ordini, consegne, servizi e garanzie."),
    ("Spedizioni e consegne", "spedizioni", "spedizioni", "Spedizioni e consegne | MisterCucina", "Disponibilità dei prodotti, tempi di consegna e costi di spedizione."),
    ("Diritto di recesso", "diritto-di-recesso", "info", "Diritto di recesso | MisterCucina", "Come esercitare il diritto di recesso."),
    ("Accessibilità", "accessibilita", "info", "Dichiarazione di accessibilità | MisterCucina", "Dichiarazione di accessibilità del sito MisterCucina."),
]
# Legal texts with a native Shopify policy (canonical URL /policies/…, no duplicate page):
POLICIES = [("Termini e condizioni di vendita", "/policies/terms-of-service"), ("Resi e rimborsi", "/policies/refund-policy")]

MENUS = {
    "gid://shopify/Menu/372004389246": ("mc-footer-assistenza", [
        ("Centro assistenza", "/pages/contact"), ("Spedizioni e consegne", "/pages/spedizioni"),
        ("Domande frequenti", "/pages/faq"), ("Resi e rimborsi", "/policies/refund-policy"),
        ("Diritto di recesso", "/pages/diritto-di-recesso"), ("Il mio account", "/account"),
        ("Cerca", "/search"), ("Garanzia+ 3 anni", "/products/garanzia-plus-3-anni")]),
    "gid://shopify/Menu/372004422014": ("mc-footer-legal", [
        ("Privacy policy", "/policies/privacy-policy"), ("Termini e condizioni", "/policies/terms-of-service"),
        ("Accessibilità", "/pages/accessibilita")]),
    "gid://shopify/Menu/372004323710": ("mc-footer-azienda", [
        ("Chi siamo", "/pages/chi-siamo"), ("Contattaci", "/pages/contact"), ("Blog", "/blogs/news"),
        ("I nostri brand", "/pages/marche")]),
}


def gql(q, v=None):
    req = urllib.request.Request(f"https://{os.environ['SHOP']}/admin/api/2025-10/graphql.json",
                                 data=json.dumps({"query": q, "variables": v or {}}).encode(),
                                 headers={"Content-Type": "application/json", "X-Shopify-Access-Token": os.environ["TOKEN"]})
    with urllib.request.urlopen(req) as r:
        out = json.loads(r.read())
    if out.get("errors"):
        sys.exit(out["errors"])
    return out["data"]


def main():
    live = bool(os.environ.get("SHOP") and os.environ.get("TOKEN"))
    existing = set()
    if live:
        existing = {p["handle"] for p in gql("{ pages(first:250){ nodes{ handle } } }")["pages"]["nodes"]}
    else:
        print("(SHOP/TOKEN not set: snapshot of 2026-12-22, existing pages: contact, marche)")
        existing = {"contact", "marche"}
    print("Pages:")
    for t, h, tpl, st, sd in PAGES:
        print(f"  {'EXISTS ' if h in existing else 'CREATE '} /pages/{h:<20} template page.{tpl}  draft  SEO «{st}»")
    for t, url in POLICIES:
        print(f"  POLICY  {url:<26} «{t}»: text in Settings › Policies (no draft state: prepare it in pagine/{url.split('/')[-1]}.md)")
    print("Menus (target):")
    for mid, (handle, items) in MENUS.items():
        print(f"  {handle}: " + " · ".join(t for t, _ in items))
    if "--create-drafts" in sys.argv:
        assert live, "needs SHOP and TOKEN"
        if input("Type CREATE to create the missing pages as drafts: ") != "CREATE":
            return
        q = """mutation($page: PageCreateInput!){ pageCreate(page:$page){ page{ id handle isPublished } userErrors{ field message } } }"""
        for t, h, tpl, st, sd in PAGES:
            if h in existing:
                continue
            r = gql(q, {"page": {"title": t, "handle": h, "body": "", "isPublished": False, "templateSuffix": tpl,
                                 "metafields": [{"namespace": "global", "key": "title_tag", "type": "single_line_text_field", "value": st},
                                                {"namespace": "global", "key": "description_tag", "type": "single_line_text_field", "value": sd}]}})
            print(h, r["pageCreate"])
    if "--menus" in sys.argv:
        assert live, "needs SHOP and TOKEN"
        backup = {}
        for mid in MENUS:
            m = gql("query($id:ID!){ menu(id:$id){ title handle items{ title type url } } }", {"id": mid})["menu"]
            backup[mid] = m
        json.dump(backup, open("menus-backup.json", "w"), ensure_ascii=False, indent=2)
        print("Backup: menus-backup.json")
        if input("Type APPLY to write the footer menus: ") != "APPLY":
            return
        q = """mutation($id:ID!,$title:String!,$handle:String!,$items:[MenuItemUpdateInput!]!){ menuUpdate(id:$id,title:$title,handle:$handle,items:$items){ userErrors{ message } } }"""
        for mid, (handle, items) in MENUS.items():
            r = gql(q, {"id": mid, "title": backup[mid]["title"], "handle": handle, "items": [{"title": t, "type": "HTTP", "url": u} for t, u in items]})
            print(handle, r)
    if "--restore-menus" in sys.argv:
        backup = json.load(open(sys.argv[sys.argv.index("--restore-menus") + 1]))
        q = """mutation($id:ID!,$title:String!,$handle:String!,$items:[MenuItemUpdateInput!]!){ menuUpdate(id:$id,title:$title,handle:$handle,items:$items){ userErrors{ message } } }"""
        for mid, m in backup.items():
            print(m["handle"], gql(q, {"id": mid, "title": m["title"], "handle": m["handle"], "items": [{"title": i["title"], "type": i["type"], "url": i["url"]} for i in m["items"]]}))


if __name__ == "__main__":
    main()
