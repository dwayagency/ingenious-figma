#!/usr/bin/env python3
"""cssprune.py <css file> <dead-names file> <section header> [--write]

Removes CSS rules whose EVERY selector (comma list) contains at least one dead name (class, id or
custom element listed as DEAD in the dead-names report for that file). Rules inside @media / @supports /
@container are pruned the same way; at-rule blocks left empty are dropped. @keyframes, @font-face,
@property and :root rules are never touched. Comments directly before a removed rule are removed with it.
Prints a summary; with --write rewrites the file.
"""
import re
import sys

path, names_file, header = sys.argv[1:4]
write = '--write' in sys.argv

# Dead names for this file
dead = set()
active = False
for line in open(names_file, encoding='utf-8'):
    if line.startswith('====='):
        active = header in line
        continue
    if line.startswith('#'):
        active = False if line.startswith('##') else active
    if active and line.startswith('DEAD '):
        dead.add(line.split()[1])

src = open(path, encoding='utf-8').read()


def tokens(selector):
    sel = re.sub(r'\[[^\]]*\]', '', selector)          # attribute selectors
    sel = re.sub(r'::?[\w-]+(\([^)]*\))?', '', sel)    # pseudo classes / elements (incl. :has(...) contents)
    out = set(re.findall(r'[.#][\w-]+', sel))
    out |= {t for t in re.findall(r'(?<![.#\w-])([a-z][\w]*-[\w-]+)', sel)}  # custom elements
    return out


def selector_dead(sel):
    s = sel.strip()
    if not s:
        return False
    # names hidden inside :has()/:is()/:not() make the selector "uncertain": keep it
    if re.search(r':(has|is|not|where)\(', s):
        inner_dead = any(n in dead for n in re.findall(r'[.#][\w-]+', s))
        outer = tokens(s)
        return bool(outer & dead)  # dead only if a name OUTSIDE the functional pseudo is dead
    return bool(tokens(s) & dead)


def parse_block(text, i, end):
    """Return list of items (kind, start, stop, payload) for the content text[i:end]."""
    items = []
    while i < end:
        # skip whitespace
        m = re.compile(r'\s+').match(text, i)
        if m and m.end() > i:
            i = m.end()
            continue
        if text.startswith('/*', i):
            j = text.find('*/', i + 2)
            j = end if j < 0 else j + 2
            items.append(('comment', i, j, None))
            i = j
            continue
        # prelude up to { or ;
        j = i
        while j < end and text[j] not in '{;':
            if text[j] in '"\'':
                q = text[j]
                j = text.find(q, j + 1) + 1
            elif text.startswith('/*', j):
                j = text.find('*/', j + 2) + 2
            else:
                j += 1
        if j >= end:
            items.append(('junk', i, end, None))
            break
        if text[j] == ';':
            items.append(('stmt', i, j + 1, text[i:j]))
            i = j + 1
            continue
        # find matching brace
        depth, k = 0, j
        while k < end:
            c = text[k]
            if c in '"\'':
                k = text.find(c, k + 1) + 1
                continue
            if text.startswith('/*', k):
                k = text.find('*/', k + 2) + 2
                continue
            if c == '{':
                depth += 1
            elif c == '}':
                depth -= 1
                if depth == 0:
                    break
            k += 1
        prelude = text[i:j].strip()
        if prelude.startswith('@'):
            items.append(('at', i, k + 1, (prelude, j + 1, k)))
        else:
            items.append(('rule', i, k + 1, prelude))
        i = k + 1
    return items


removed_rules = 0
removed_lines = 0


def prune(text, i, end):
    """Return pruned text for text[i:end]."""
    global removed_rules, removed_lines
    items = parse_block(text, i, end)
    keep = [True] * len(items)
    for n, (kind, a, b, payload) in enumerate(items):
        if kind == 'rule':
            prelude = re.sub(r'/\*.*?\*/', '', payload, flags=re.S)
            sels = [s for s in prelude.split(',')]
            if ':root' in prelude or not sels:
                continue
            if all(selector_dead(s) for s in sels):
                keep[n] = False
                removed_rules += 1
                removed_lines += text.count('\n', a, b) + 1
                # drop comments right before it
                m = n - 1
                while m >= 0 and items[m][0] == 'comment' and keep[m]:
                    # keep big section banners (=====)
                    if '=====' in text[items[m][1]:items[m][2]]:
                        break
                    keep[m] = False
                    m -= 1
    out = []
    cursor = i
    for n, (kind, a, b, payload) in enumerate(items):
        if not keep[n]:
            out.append(text[cursor:a].rstrip(' \t') if False else text[cursor:a])
            cursor = b
            continue
        if kind == 'at':
            prelude, ia, ib = payload
            name = prelude.split()[0].lower()
            if name in ('@media', '@supports', '@container', '@layer'):
                inner = prune(text, ia, ib)
                out.append(text[cursor:a])
                if inner.strip() == '':
                    cursor = b
                    continue
                out.append(text[a:ia] + inner + text[ib:b])
                cursor = b
                continue
        out.append(text[cursor:b])
        cursor = b
    out.append(text[cursor:end])
    return ''.join(out)


result = prune(src, 0, len(src))
result = re.sub(r'\n{3,}', '\n\n', result)
print(f'{path}: dead names {len(dead)}, removed rules {removed_rules}, lines {src.count(chr(10))} -> {result.count(chr(10))}')
if write:
    open(path, 'w', encoding='utf-8').write(result)
