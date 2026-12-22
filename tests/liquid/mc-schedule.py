#!/usr/bin/env python3
"""Server-side test of snippets/mc-schedule.liquid (time windows, Europe/Rome with summer time).

Liquid runs only on Shopify, so the test renders a temporary section on the UNPUBLISHED preview theme:
  1. python3 tests/liquid/mc-schedule.py build > /tmp/mc-zz-schedule-test.liquid
  2. upload it as sections/mc-zz-schedule-test.liquid to the preview theme (never to the live theme)
  3. open /?section_id=mc-zz-schedule-test&preview_theme_id=<preview id> and save the HTML
  4. python3 tests/liquid/mc-schedule.py compare saved.html   → expected values from Python zoneinfo
  5. delete the temporary section from the preview theme
Result of 2026-12-22: 20/20 cases equal (docs/mistercucina/01-globali.md).
"""
import json, re, sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

CASES = json.loads((Path(__file__).parent / "mc-schedule.cases.json").read_text())
ROME = ZoneInfo("Europe/Rome")


def build():
    rows = "".join(
        "{%- capture r -%}{% render 'mc-schedule', starts: " + json.dumps(a) + ", ends: " + json.dumps(b)
        + " %}{%- endcapture -%}<p>" + str(i) + "={{ r }}</p>\n"
        for i, (a, b) in enumerate(CASES)
    )
    print("<div id='mcsched'>\n<p>now={{ 'now' | date: '%s' }}</p>\n" + rows + "</div>\n{% schema %}{\"name\":\"MC test\"}{% endschema %}")


def epoch(v):
    if not v:
        return ""
    v = v.replace("T", " ")
    try:
        if v.endswith("Z"):
            return str(int(datetime.fromisoformat(v[:-1] + "+00:00").timestamp()))
        dt = datetime.fromisoformat(v)
        return str(int((dt if dt.tzinfo else dt.replace(tzinfo=ROME)).timestamp()))
    except ValueError:
        return "INVALID"


def compare(path):
    html = Path(path).read_text()
    now = int(re.search(r"now=(\d+)", html).group(1))
    got = dict(re.findall(r"<p>(\d+)=([^<]*)</p>", html))
    fails = 0
    for i, (a, b) in enumerate(CASES):
        g = got[str(i)].split("|")
        es, ee = epoch(a), epoch(b)
        if "INVALID" in (es, ee) or (es and ee and int(ee) <= int(es)):
            exp = "invalid"
        else:
            exp = "upcoming" if es and int(es) > now else "expired" if ee and int(ee) <= now else "live"
        ok = g[0] == exp and (exp == "invalid" or (g[1] == es and g[2] == ee))
        fails += not ok
        print("OK  " if ok else "FAIL", i, repr(a), repr(b), "->", g[0], "expected", exp)
    print(f"{len(CASES) - fails}/{len(CASES)}")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    {"build": build, "compare": lambda: compare(sys.argv[2])}[sys.argv[1]]()
