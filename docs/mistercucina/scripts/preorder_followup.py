"""D36–D38 · executable specification of the internal day-10 notification for pre-orders. Belongs in Ingenious
(the theme cannot run scheduled jobs). One notification per (order, line), only to customer service, never to the
customer; re-runs do not duplicate it; fulfilled, cancelled or refunded lines are ignored."""
from datetime import timedelta

def due(orders, now, sent, days=10):
    """orders: [{id, created_at, cancelled, lines:[{id, preorder, fulfilled, refunded}]}]; sent: set of keys already
    notified (persisted by Ingenious). Returns the list of keys to notify now (and the caller adds them to sent)."""
    out = []
    for o in orders:
        if o.get("cancelled"):
            continue
        if now - o["created_at"] < timedelta(days=days):
            continue
        for l in o["lines"]:
            if not l.get("preorder") or l.get("fulfilled") or l.get("refunded"):
                continue
            key = f"{o['id']}:{l['id']}"
            if key not in sent:
                out.append(key)
    return out
