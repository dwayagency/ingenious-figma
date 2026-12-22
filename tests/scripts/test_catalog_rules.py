"""Synthetic cases (NOT store data) for docs/mistercucina/scripts/catalog_rules.py. Run:
python3 -m unittest tests/scripts/test_catalog_rules.py"""
import importlib.util, pathlib, sys, unittest

p = pathlib.Path(__file__).parents[2] / "docs/mistercucina/scripts/catalog_rules.py"
spec = importlib.util.spec_from_file_location("catalog_rules", p); R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)


def prod(**kw):
    base = {"status": "ACTIVE", "title": "Forno X", "productType": "Forni", "tags": [], "vendor": "Bosch", "descriptionHtml": "<p>Forno</p>", "mediaCount": 2,
            "variants": {"nodes": [{"sku": "P1", "barcode": "4242005112345", "price": "499.00", "inventoryQuantity": 0}]},
            "metafields": {"nodes": [{"namespace": "icecat", "key": "filter_width", "value": "60"}, {"namespace": "catalog", "key": "categoria", "value": "Forni"}]}}
    base.update(kw)
    return base


class Gtin(unittest.TestCase):
    def test_valid_lengths_and_leading_zeros(self):
        self.assertEqual(R.gtin_normalize("96385074")[0], "00000096385074")       # EAN-8
        self.assertEqual(R.gtin_normalize("036000291452")[0], "00036000291452")   # UPC-A 12
        self.assertEqual(R.gtin_normalize("4006381333931")[0], "04006381333931")  # EAN-13
        self.assertEqual(R.gtin_normalize("00012345600012")[0], "00012345600012") # GTIN-14

    def test_errors(self):
        self.assertEqual(R.gtin_normalize("4006381333932")[1], "cifra di controllo errata")
        self.assertEqual(R.gtin_normalize("40063813339")[1], "lunghezza 11 non valida")
        self.assertEqual(R.gtin_normalize("40O6381333931")[1], "caratteri non numerici")
        self.assertEqual(R.gtin_normalize(None)[1], "assente")

    def test_same_reference_different_spelling(self):
        # same product from two suppliers: 12- and 13-digit forms compare equal once normalised
        self.assertEqual(R.gtin_normalize("036000291452")[0], R.gtin_normalize("0036000291452")[0])


class Publication(unittest.TestCase):
    def setUp(self):
        self.ean = R.gtin_normalize("4006381333931")[0]

    def complete(self, **kw):
        p = prod(**kw); p["variants"]["nodes"][0]["barcode"] = "4006381333931"; return p

    def test_stock_zero_complete_stays_active(self):
        self.assertEqual(R.propose(self.complete())[0], "ACTIVE")

    def test_missing_image_goes_draft_with_reasons(self):
        st, why, note = R.propose(self.complete(mediaCount=0))
        self.assertEqual((st, why), ("DRAFT", ["immagine"])); self.assertIn("automatica", note)

    def test_html_without_text_is_missing_description(self):
        self.assertIn("descrizione", R.propose(self.complete(descriptionHtml="<p> &nbsp; </p>"))[1])

    def test_transient_image_error_no_transition(self):
        st, _, note = R.propose(self.complete(), image_check="transient")
        self.assertEqual(st, "ACTIVE"); self.assertIn("transitorio", note)

    def test_confirmed_broken_image_goes_draft(self):
        self.assertEqual(R.propose(self.complete(), image_check="broken")[0], "DRAFT")

    def test_price_restored_republishes_only_automatic_drafts(self):
        auto = self.complete(status="DRAFT", tags=[R.AUTO_DRAFT_TAG])
        self.assertEqual(R.propose(auto)[0], "ACTIVE")
        manual = self.complete(status="DRAFT", tags=[])
        self.assertEqual(R.propose(manual)[0], "DRAFT")
        blocked = self.complete(status="DRAFT", tags=[R.AUTO_DRAFT_TAG, R.MANUAL_BLOCK_TAG])
        self.assertEqual(R.propose(blocked)[0], "DRAFT")

    def test_price_zero_goes_draft(self):
        p = self.complete(); p["variants"]["nodes"][0]["price"] = "0.00"
        self.assertIn("prezzo", R.propose(p)[1])

    def test_conflicting_ean_blocks(self):
        p = self.complete(); p["variants"]["nodes"][0]["barcode"] = "4006381333932"
        self.assertIn("EAN (cifra di controllo errata)", R.propose(p)[1])

    def test_service_without_ean_is_fine_but_needs_sku(self):
        s = prod(productType="Servizio", tags=["mc-addon", "servizio"], mediaCount=0, descriptionHtml="<p>Installazione</p>")
        s["variants"]["nodes"][0].update(barcode=None, sku="")
        self.assertEqual(R.missing_requirements(s), ("service", ["SKU"]))

    def test_discontinued_complete_stays_published_incomplete_draft(self):
        fp = {"namespace": "mc", "key": "fuori_produzione", "value": "true"}
        c = self.complete(); c["metafields"]["nodes"].append(fp)
        self.assertEqual(R.propose(c)[0], "ACTIVE")
        i = self.complete(mediaCount=0); i["metafields"]["nodes"].append(fp)
        self.assertEqual(R.propose(i)[0], "DRAFT")


if __name__ == "__main__":
    unittest.main()
