"""Synthetic cases (not store data) for the D12 selection rule in docs/mistercucina/scripts/collection-min-price.py.
Run: python3 -m unittest tests/scripts/test_collection_min_price.py"""
import importlib.util, pathlib, unittest

spec = importlib.util.spec_from_file_location("cmp", pathlib.Path(__file__).parents[2] / "docs/mistercucina/scripts/collection-min-price.py")
cmp = importlib.util.module_from_spec(spec); spec.loader.exec_module(cmp)


def product(variants, **kw):
    p = {"handle": kw.get("handle", "p"), "status": kw.get("status", "ACTIVE"), "published": kw.get("published", True),
         "productType": kw.get("type", "Forni"), "tags": kw.get("tags", []), "fp": {"value": kw.get("fp")} if kw.get("fp") else None,
         "variants": {"nodes": [{"position": i + 1, "price": str(pr), "inventoryQuantity": q,
                                 "inventoryItem": {"tracked": tr, "requiresShipping": rs}} for i, (pr, q, tr, rs) in enumerate(variants)]}}
    return p


class Rule(unittest.TestCase):
    def test_cheaper_second_variant_in_stock(self):
        self.assertEqual(min(cmp.eligible(product([(500, 0, True, True), (450, 2, True, True)]))), (450.0, 2, "p"))

    def test_zero_stock_is_backorder_not_eligible(self):
        self.assertEqual(cmp.eligible(product([(100, 0, True, True), (90, -3, True, True)])), [])

    def test_untracked_stock_is_unknown_not_eligible(self):
        self.assertEqual(cmp.eligible(product([(100, 5, False, True)])), [])

    def test_service_and_addon_excluded(self):
        self.assertEqual(cmp.eligible(product([(10, 5, True, False)], type="Servizio")), [])
        self.assertEqual(cmp.eligible(product([(25, 5, True, True)], tags=["mc-addon"])), [])

    def test_non_physical_price_zero_draft_unpublished_discontinued(self):
        self.assertEqual(cmp.eligible(product([(30, 5, True, False)])), [])
        self.assertEqual(cmp.eligible(product([(0, 5, True, True)])), [])
        self.assertEqual(cmp.eligible(product([(30, 5, True, True)], status="DRAFT")), [])
        self.assertEqual(cmp.eligible(product([(30, 5, True, True)], published=False)), [])
        self.assertEqual(cmp.eligible(product([(30, 5, True, True)], fp="true")), [])


if __name__ == "__main__":
    unittest.main()
