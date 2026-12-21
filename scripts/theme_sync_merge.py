#!/usr/bin/env python3
"""3-way merge of the installable theme branch .

Usage (run inside a checkout whose index/worktree is the target branch):
  theme_sync_merge.py --prev <tree-ish of hyper/ last synced> --new <tree-ish of hyper/ now> \
                      --target <tree-ish of target branch tip> [--apply] [--allow-code-drift]

For every path it compares three versions:
  p = hyper/ as delivered by the previous sync, n = hyper/ now, t = target tip (may contain editor commits).
  t == p          -> repo change applies (n), including additions/deletions
  n == p          -> editor-only change: kept for editor-managed JSON; code drift is an error
  t == n          -> identical, nothing to do
  both changed    -> editor-managed JSON: key-level 3-way merge; a leaf changed differently on both sides
                     is a conflict (error). Code files: error.
Exit codes: 0 ok, 3 conflicts/drift (nothing applied), 2 usage/git error.
With --apply the merged result is written to the worktree and the index (git update-index).
"""
import argparse, fnmatch, json, subprocess, sys

EDITOR_JSON = ["config/settings_data.json", "templates/*.json", "templates/customers/*.json",
               "sections/*.json", "locales/*.json"]


def git(*a, inp=None, check=True):
    r = subprocess.run(["git", *a], input=inp, capture_output=True)
    if check and r.returncode != 0:
        sys.stderr.write(r.stderr.decode()); sys.exit(2)
    return r.stdout


def tree(ti):
    out = {}
    for line in git("ls-tree", "-r", "-z", ti).split(b"\0"):
        if not line: continue
        meta, path = line.split(b"\t", 1)
        mode, _typ, blob = meta.split()
        out[path.decode()] = (mode.decode(), blob.decode())
    return out


def is_editor_json(p):
    return any(fnmatch.fnmatchcase(p, g) for g in EDITOR_JSON) and p.count("/") == (2 if p.startswith("templates/customers/") else 1)


def load(blob):
    raw = git("cat-file", "blob", blob).decode("utf-8")
    head = ""
    s = raw.lstrip()
    if s.startswith("/*"):
        i = raw.index("*/") + 2
        head, raw = raw[:i] + "\n", raw[i:]
    return head, json.loads(raw)


MISSING = object()


def merge(b, o, t, path, conflicts):
    if o == b: return t
    if t == b: return o
    if o == t: return o
    if isinstance(b, dict) and isinstance(o, dict) and isinstance(t, dict):
        res = {}
        keys = list(t.keys()) + [k for k in o.keys() if k not in t]
        for k in keys + [k for k in b if k not in keys]:
            v = merge(b.get(k, MISSING), o.get(k, MISSING), t.get(k, MISSING), path + [k], conflicts)
            if v is not MISSING: res[k] = v
        return res
    conflicts.append("/".join(map(str, path)) or "<root>")
    return t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--prev", required=True); ap.add_argument("--new", required=True)
    ap.add_argument("--target", required=True); ap.add_argument("--apply", action="store_true")
    ap.add_argument("--allow-code-drift", action="store_true")
    a = ap.parse_args()
    P, N, T = tree(a.prev), tree(a.new), tree(a.target)
    result, errors, notes = {}, [], []
    for f in sorted(set(P) | set(N) | set(T)):
        p, n, t = P.get(f), N.get(f), T.get(f)
        if t == p: v = n
        elif t == n: v = n
        elif n == p:
            if is_editor_json(f):
                v = t; notes.append(f"keep editor version: {f}" if t else f"keep editor deletion: {f}")
            elif a.allow_code_drift:
                v = t; notes.append(f"keep code changed outside Git: {f}")
            else:
                v = t; errors.append(f"{f}: changed on the target outside Git (Shopify code editor / CLI push) and not in hyper/. Copy it into hyper/ first.")
        else:
            if is_editor_json(f) and p and n and t:
                try:
                    _, bj = load(p[1]); _, oj = load(n[1]); th, tj = load(t[1])
                except ValueError as e:
                    errors.append(f"{f}: invalid JSON during merge ({e})"); v = t; continue
                c = []
                m = merge(bj, oj, tj, [], c)
                if c:
                    errors.append(f"{f}: conflict between theme editor and hyper/ at " + ", ".join(c[:10]))
                    v = t
                else:
                    text = th + json.dumps(m, indent=2, ensure_ascii=False) + "\n"
                    blob = git("hash-object", "-w", "--stdin", inp=text.encode()).decode().strip()
                    v = (t[0], blob); notes.append(f"3-way merged: {f}")
            else:
                v = t; errors.append(f"{f}: changed both on the target and in hyper/ (not mergeable automatically)")
        if v: result[f] = v
    for n_ in notes: print(n_)
    if errors:
        for e in errors: print(f"::error::{e}")
        print(f"{len(errors)} problem(s): nothing applied.")
        sys.exit(3)
    if a.apply:
        idx = "".join(f"{m} {b}\t{f}\n" for f, (m, b) in result.items())
        git("read-tree", "--empty")
        git("update-index", "--index-info", inp=idx.encode())
        git("checkout-index", "-a", "-f")
        git("clean", "-fdq")
    sys.exit(0)


if __name__ == "__main__":
    main()
