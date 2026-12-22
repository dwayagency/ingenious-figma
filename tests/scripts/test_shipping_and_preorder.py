"""Synthetic test examples (NOT tariffs to configure) — docs/mistercucina/04-carrello.md.
python3 -m unittest tests/scripts/test_shipping_and_preorder.py"""
import importlib.util, pathlib, unittest
from datetime import datetime, timedelta
base = pathlib.Path(__file__).parents[2] / "docs/mistercucina/scripts"
def load(n):
    s = importlib.util.spec_from_file_location(n, base / f"{n}.py"); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
SH, PO = load("shipping_rules"), load("preorder_followup")
LINES = [{"category": "lavelli", "qty": 2, "surcharge": 10}, {"category": "cappe", "qty": 1, "surcharge": 15}]

class Surcharge(unittest.TestCase):
    def test_per_unit_55(self): self.assertEqual(SH.surcharge(LINES, 20, "unit"), 55)
    def test_per_category_45(self): self.assertEqual(SH.surcharge(LINES, 20, "category"), 45)
    def test_largest_only_35(self): self.assertEqual(SH.surcharge(LINES, 20, "max"), 35)
    def test_no_surcharge_base(self): self.assertEqual(SH.surcharge([{"category": "x", "qty": 1}], 20, "unit"), 20)

class Weight(unittest.TestCase):
    def test_precedence_and_units(self):
        self.assertEqual(SH.effective_weight({"weight": 500, "unit": "GRAMS"}), (0.5, "reale"))
        self.assertEqual(SH.effective_weight({"weight": 0, "sku": "A"}, {"A": 40}), (40, "sostitutivo"))
        self.assertEqual(SH.effective_weight({"weight": 0, "category": "Forni"}, None, {"Forni": 35}), (35, "categoria"))
        self.assertEqual(SH.effective_weight({"weight": 0}, general=30), (30, "generale"))
    def test_missing_is_anomaly_not_zero(self): self.assertEqual(SH.effective_weight({"weight": 0}), (None, "mancante"))
    def test_real_weight_wins_when_it_arrives(self): self.assertEqual(SH.effective_weight({"weight": 72, "sku": "A"}, {"A": 40})[1], "reale")
    def test_service_excluded(self): self.assertEqual(SH.effective_weight({"is_service": True, "weight": 5})[0], 0.0)

class Followup(unittest.TestCase):
    def setUp(self):
        self.now = datetime(2027, 1, 20, 9)
        self.orders = [
            {"id": 1, "created_at": self.now - timedelta(days=10), "lines": [{"id": "a", "preorder": True}, {"id": "b", "preorder": False}]},
            {"id": 2, "created_at": self.now - timedelta(days=9), "lines": [{"id": "a", "preorder": True}]},
            {"id": 3, "created_at": self.now - timedelta(days=15), "lines": [{"id": "a", "preorder": True, "fulfilled": True}, {"id": "b", "preorder": True, "refunded": True}]},
            {"id": 4, "created_at": self.now - timedelta(days=15), "cancelled": True, "lines": [{"id": "a", "preorder": True}]},
        ]
    def test_day_10_once(self):
        sent = set()
        first = PO.due(self.orders, self.now, sent); self.assertEqual(first, ["1:a"]); sent.update(first)
        self.assertEqual(PO.due(self.orders, self.now + timedelta(days=1), sent), ["2:a"], "re-run: 1:a not repeated, no periodic reminders; 2:a reaches its own day 10")
    def test_day_9_nothing(self): self.assertNotIn("2:a", PO.due(self.orders, self.now, set()))

if __name__ == "__main__": unittest.main()
