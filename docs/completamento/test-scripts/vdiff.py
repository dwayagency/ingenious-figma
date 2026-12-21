#!/usr/bin/env python3
"""vdiff.py <before_dir> <after_dir> <out_dir> — pixel comparison of same-named PNG screenshots (vreg.js output).
Prints, per file: size before/after, % of differing pixels, and the vertical bands (px) where they differ.
Writes a red-highlight diff image per changed file into out_dir."""
import sys, os
from PIL import Image, ImageChops
import numpy as np

before, after, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
for name in sorted(os.listdir(after)):
    if not name.endswith('.png') or not os.path.exists(os.path.join(before, name)):
        continue
    a = Image.open(os.path.join(before, name)).convert('RGB')
    b = Image.open(os.path.join(after, name)).convert('RGB')
    w, h = max(a.width, b.width), max(a.height, b.height)
    ca = Image.new('RGB', (w, h), 'white'); ca.paste(a)
    cb = Image.new('RGB', (w, h), 'white'); cb.paste(b)
    diff = ImageChops.difference(ca, cb).convert('L').point(lambda v: 255 if v > 24 else 0)
    bbox = diff.getbbox()
    changed = sum(1 for v in diff.getdata() if v) if bbox else 0
    rows = []
    if bbox:
        changed_rows = np.asarray(diff).any(axis=1)
        start = None
        for y, v in enumerate(changed_rows):
            if v and start is None: start = y
            if not v and start is not None:
                rows.append((start, y)); start = None
        if start is not None: rows.append((start, h))
        merged = []  # join bands closer than 20 px
        for r in rows:
            if merged and r[0] - merged[-1][1] < 20: merged[-1] = (merged[-1][0], r[1])
            else: merged.append(r)
        rows = merged
        mask = Image.new('RGB', (w, h), (255, 0, 0))
        Image.composite(mask, cb, diff).save(os.path.join(out, name))
    print(f"{name}: {a.size} -> {b.size}, diff {100 * changed / (w * h):.3f}% bands {rows[:8]}")
