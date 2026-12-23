#!/usr/bin/env python3
"""Build the board approval PDF for Ingenious Holding.

Usage:
  python3 genera_pdf.py build <images_dir> <out.pdf> --letterhead <carta-intestata.pdf>
      Final version: lays out the board renders (PNG files named <site>-<code>.png, see BOARDS)
      on A4 pages (cover, scope notes, index, boards, signature page) with margins that fit the
      official DWAY letterhead (docs/approvazione/carta-intestata-dway.pdf), which is then put
      under every page.
  python3 genera_pdf.py build <images_dir> <out.pdf> [--no-header]
      Same layout with a placeholder "D W A Y" header (or none), without the letterhead.
  python3 genera_pdf.py letterhead <in.pdf> <letterhead.pdf> <out.pdf> [--no-header]
      Puts page 1 of the official DWAY letterhead PDF under every page of <in.pdf>.
      Use a PDF built with --no-header so the placeholder header/footer are not drawn twice.

With --letterhead the top 38 mm and bottom 48 mm of each page are kept free for the letterhead.
"""
import io
import os
import sys

from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

FONT_DIR = '/usr/share/fonts/truetype/liberation'
pdfmetrics.registerFont(TTFont('Sans', f'{FONT_DIR}/LiberationSans-Regular.ttf'))
pdfmetrics.registerFont(TTFont('Sans-Bold', f'{FONT_DIR}/LiberationSans-Bold.ttf'))
pdfmetrics.registerFont(TTFont('Sans-Italic', f'{FONT_DIR}/LiberationSans-Italic.ttf'))

W, H = A4
M = 15 * mm
TOP = 34 * mm          # reserved for the letterhead
BOTTOM = 24 * mm       # reserved for the letterhead / footer
FOOT_Y = 11 * mm       # baseline of page number / sigla line
SIGLA_BOX = False      # initials box on every page (removed on request, 23/12/2026)


def use_letterhead_layout():
    """Margins for the official DWAY letterhead (logo top left, contacts + QR + colour bar at the bottom)."""
    global M, TOP, BOTTOM, FOOT_Y
    M, TOP, BOTTOM, FOOT_Y = 20 * mm, 38 * mm, 48 * mm, 40 * mm

INK = (0.10, 0.11, 0.13)
GREY = (0.42, 0.44, 0.48)
LINE = (0.82, 0.83, 0.86)
DATE = '17/12/2026'
VERSION = 'v1.3'

SITES = [
    ('t', 'TamTam Price', 'www.tamtamprice.com', (0.80, 0.10, 0.13)),
    ('m', 'MisterCucina', 'www.mistercucina.com', (0.11, 0.15, 0.30)),
    ('v', 'Trovaincasso', 'www.trovaincasso.it', (0.02, 0.30, 0.24)),
]

# (code, title) per site, in presentation order. 'kit' = brand kit, 'd..' = desktop, 'm..' = mobile.
COMMON_D = [
    ('d01', '01 · Homepage'),
    ('d01p', '01 · Homepage · popup newsletter'),
    ('d02', '02 · Pagina categoria (PLP) · vista griglia'),
    ('d02b', '02b · Pagina categoria · vista lista'),
]
BOARDS = {
    't': [('kit', 'Brand kit')] + COMMON_D + [
        ('d02c', '02c · Pagina marca · Samsung'),
        ('d03', '03 · Scheda prodotto · Bosch Serie 6 WGG244ZEIT'),
        ('d04', '04 · Carrello · tendina'),
        ('d05', '05 · Confronta prodotti'),
        ('d06', '06 · Menu · tutte le categorie'),
        ('d06b', '06b · Menu · Marche'),
        ('d07', '07 · Categoria di primo livello · Lavaggio'),
        ('d08', '08 · Carrello · pagina completa'),
        ('d09', '09 · Ricerca · risultati "forno"'),
        ('d12', '12 · Spedizioni, disponibilità e garanzia'),
        ('m01', 'M01 · Homepage'), ('m02', 'M02 · Categoria · Lavatrici'),
        ('m02b', 'M02b · Categoria · vista lista'), ('m02c', 'M02c · Pagina marca · Samsung'),
        ('m03', 'M03 · Scheda prodotto'), ('m04', 'M04 · Carrello · tendina'),
        ('m05', 'M05 · Confronta prodotti'), ('m06', 'M06 · Menu'), ('m06b', 'M06b · Menu · Marche'),
        ('m07', 'M07 · Filtri'), ('m08', 'M08 · Menu · Lavaggio'), ('m09', 'M09 · Categoria · Lavaggio'),
        ('m10', 'M10 · Carrello · pagina completa'), ('m11', 'M11 · Ricerca "forno"'),
        ('m14', 'M14 · Spedizioni e garanzia'),
    ],
    'm': [('kit', 'Brand kit')] + COMMON_D + [
        ('d03', '03 · Scheda prodotto · Smeg Concerto CX91GMBL'),
        ('d04', '04 · Carrello · tendina'),
        ('d05', '05 · Chi siamo'),
        ('d06', '06 · Menu · tutte le categorie'),
        ('d06b', '06b · Menu · Marche'),
        ('d07', '07 · Categoria di primo livello · Cottura'),
        ('d08', '08 · Carrello · pagina completa'),
        ('d09', '09 · Ricerca · risultati "induzione"'),
        ('d12', '12 · Spedizioni, disponibilità e garanzia'),
        ('m01', 'M01 · Homepage'), ('m02', 'M02 · Categoria · Cottura'),
        ('m02b', 'M02b · Categoria · vista lista'), ('m03', 'M03 · Scheda prodotto'),
        ('m04', 'M04 · Carrello · tendina'), ('m05', 'M05 · Chi siamo'), ('m06', 'M06 · Menu'),
        ('m06b', 'M06b · Menu · Marche'), ('m07', 'M07 · Filtri'), ('m08', 'M08 · Menu · Cottura'),
        ('m09', 'M09 · Categoria · Cottura'), ('m10', 'M10 · Carrello · pagina completa'),
        ('m11', 'M11 · Ricerca "induzione"'),
        ('m14', 'M14 · Spedizioni e garanzia'),
    ],
    'v': [('kit', 'Brand kit')] + COMMON_D + [
        ('d03', '03 · Scheda prodotto · Samsung NZ84T9747UK'),
        ('d04', '04 · Carrello · tendina'),
        ('d06', '06 · Menu · tutte le categorie'),
        ('d06b', '06b · Menu · Marche'),
        ('d07', '07 · Categoria di primo livello · Cappe'),
        ('d08', '08 · Carrello · pagina completa'),
        ('d09', '09 · Ricerca · risultati "cappa"'),
        ('d12', '12 · Spedizioni, disponibilità e garanzia'),
        ('m01', 'M01 · Homepage'), ('m02', 'M02 · Categoria · Piani cottura'),
        ('m02b', 'M02b · Categoria · vista lista'), ('m03', 'M03 · Scheda prodotto'),
        ('m04', 'M04 · Carrello · tendina'), ('m06', 'M06 · Menu'), ('m06b', 'M06b · Menu · Marche'),
        ('m07', 'M07 · Filtri'), ('m08', 'M08 · Menu · Cappe'), ('m09', 'M09 · Categoria · Cappe'),
        ('m10', 'M10 · Carrello · pagina completa'), ('m11', 'M11 · Ricerca "cappa"'),
        ('m14', 'M14 · Spedizioni e garanzia'),
    ],
}

NOTES = [
    ('Oggetto dell’approvazione',
     'Progetto grafico (layout, struttura delle pagine, stile, componenti e comportamento mobile) dei tre '
     'e-commerce Shopify TamTam Price, MisterCucina e Trovaincasso, come da tavole Figma contenute nel presente '
     'documento (file Figma "Ingenious Holding Shopify", stato al ' + DATE + ').'),
    ('Contenuti di esempio',
     'Testi, prezzi, recensioni, quantità, date e dati tecnici presenti nelle tavole sono di esempio e servono a '
     'mostrare l’impaginazione. I contenuti definitivi arriveranno dal catalogo e dal gestionale.'),
    ('Fotografie',
     'Le foto ambientate delle homepage sono immagini generate con intelligenza artificiale a partire dalle foto '
     'dei prodotti reali. Prima della pubblicazione va verificata la corrispondenza di loghi e dettagli dei prodotti.'),
    ('Funzioni con sviluppo dedicato',
     'Alcuni elementi richiedono sviluppo personalizzato sul tema Shopify "Hyper", ad esempio la sezione '
     '"Confronta" di MisterCucina con schede per categoria, prezzi e carrello collegati ai prodotti, e il blocco '
     '"Richiedi fattura" nel carrello.'),
    ('Modifiche successive',
     'Le richieste di modifica successive alla firma verranno valutate e pianificate come nuove attività.'),
]


def letterhead(c, page_no, total, draw=True):
    if draw:
        # Placeholder header, used only when the official letterhead is not overlaid.
        c.setFillColorRGB(*INK)
        c.setFont('Sans-Bold', 22)
        c.drawString(M, H - 20 * mm, 'D W A Y')
        c.setStrokeColorRGB(*INK)
        c.setLineWidth(0.8)
        c.line(M, H - 25 * mm, W - M, H - 25 * mm)
    c.setFont('Sans', 8)
    c.setFillColorRGB(*GREY)
    c.drawRightString(W - M, H - 18 * mm, 'Progetto e-commerce B2C · Ingenious Holding')
    c.drawRightString(W - M, H - 22.5 * mm, f'Approvazione tavole grafiche · {VERSION} · {DATE}')
    # Footer line with the confidentiality note
    c.setStrokeColorRGB(*LINE)
    c.setLineWidth(0.5)
    c.line(M, FOOT_Y + 5 * mm, W - M, FOOT_Y + 5 * mm)
    c.setFont('Sans', 7.5)
    c.setFillColorRGB(*GREY)
    c.drawString(M, FOOT_Y, 'Documento riservato per Ingenious Holding')


def footer_fields(c, page_no, total, sigla=True):
    c.setFont('Sans', 7.5)
    c.setFillColorRGB(*GREY)
    c.drawCentredString(W / 2, FOOT_Y, f'Pag. {page_no} di {total}')
    if sigla and SIGLA_BOX:
        c.drawRightString(W - M - 32 * mm, FOOT_Y, 'Sigla per approvazione')
        c.setStrokeColorRGB(*GREY)
        c.setLineWidth(0.5)
        c.rect(W - M - 30 * mm, FOOT_Y - 2.5 * mm, 30 * mm, 6 * mm)


def wrap(text, font, size, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if pdfmetrics.stringWidth(t, font, size) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def para(c, text, x, y, width, font='Sans', size=10, lead=None, color=INK):
    lead = lead or size * 1.4
    c.setFont(font, size)
    c.setFillColorRGB(*color)
    for line in wrap(text, font, size, width):
        c.drawString(x, y, line)
        y -= lead
    return y


def jpeg(img, max_w=None, q=80):
    if max_w and img.width > max_w:
        img = img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)
    buf = io.BytesIO()
    img.convert('RGB').save(buf, 'JPEG', quality=q, optimize=True)
    buf.seek(0)
    return ImageReader(buf), img.size


def smart_cuts(path, max_px):
    """Split a tall render into parts of at most max_px rows, cutting on blank rows (gaps between
    cards and sections) so no card or section is cut in half. Falls back to a plain cut."""
    import numpy as np
    img = Image.open(path)
    if img.height <= max_px:
        return [(0, img.height)]
    a = np.asarray(img.convert('L'), dtype=np.int16)
    a = a[:, 8:-8] if a.shape[1] > 32 else a           # ignore the outer edge (scrollbars, borders)
    blank = (a.max(axis=1) - a.min(axis=1)) <= 6        # rows with a single flat colour
    cuts, y0, h = [], 0, img.height
    while h - y0 > max_px:
        best = None
        lo = y0 + int(max_px * 0.55)
        for y in range(y0 + max_px, lo, -1):
            if blank[y - 1] and blank[min(y, h - 1)]:
                best = y
                break
        if best is None:
            best = y0 + max_px
        cuts.append((y0, best))
        y0 = best
    cuts.append((y0, h))
    return cuts


class Doc:
    """Two passes: the first counts pages and records the index, the second draws."""

    def __init__(self, images, out, draw_head=True):
        self.images, self.out, self.draw_head = images, out, draw_head
        self.index = {}

    def run(self):
        self.total = 0
        self.build(dry=True)
        self.total = self.page
        self.build(dry=False)

    # -- page helpers
    def new_page(self, sigla=True):
        if self.page > 0 and not self.dry:
            self.c.showPage()
        self.page += 1
        if not self.dry:
            letterhead(self.c, self.page, self.total, self.draw_head)
            footer_fields(self.c, self.page, self.total, sigla)

    def build(self, dry):
        self.dry, self.page = dry, 0
        self.c = None if dry else canvas.Canvas(self.out, pagesize=A4)
        if not dry:
            self.c.setTitle('Ingenious Holding · Approvazione tavole grafiche e-commerce')
            self.c.setAuthor('DWAY')
        self.cover()
        self.notes_page()
        self.index_pages()
        for key, name, url, col in SITES:
            self.site(key, name, url, col)
        self.signature()
        if not dry:
            self.c.save()

    # -- sections
    def cover(self):
        self.new_page(sigla=False)
        if self.dry:
            return
        c = self.c
        y = H - TOP - 30 * mm
        c.setFillColorRGB(*GREY)
        c.setFont('Sans-Bold', 10)
        c.drawString(M, y, 'DOCUMENTO DI APPROVAZIONE')
        c.setFillColorRGB(*INK)
        c.setFont('Sans-Bold', 30)
        c.drawString(M, y - 16 * mm, 'Tavole grafiche')
        c.drawString(M, y - 28 * mm, 'e-commerce Shopify')
        c.setFont('Sans', 13)
        c.setFillColorRGB(*GREY)
        c.drawString(M, y - 40 * mm, 'TamTam Price · MisterCucina · Trovaincasso')
        rows = [('Committente', 'Ingenious Holding'), ('Fornitore', 'DWAY'),
                ('Oggetto', 'Progetto grafico desktop e mobile dei tre e-commerce B2C'),
                ('Fonte', 'File Figma "Ingenious Holding Shopify"'),
                ('Data', DATE), ('Versione', VERSION)]
        nd = sum(1 for s in BOARDS for code, _ in BOARDS[s] if code.startswith('d'))
        nm = sum(1 for s in BOARDS for code, _ in BOARDS[s] if code.startswith('m'))
        rows.append(('Contenuto', f'{nd} tavole desktop · {nm} schermate mobile · 3 brand kit'))
        yy = y - 62 * mm
        for k, v in rows:
            c.setStrokeColorRGB(*LINE)
            c.line(M, yy + 5 * mm, W - M, yy + 5 * mm)
            c.setFont('Sans', 9)
            c.setFillColorRGB(*GREY)
            c.drawString(M, yy, k.upper())
            c.setFont('Sans-Bold', 11)
            c.setFillColorRGB(*INK)
            c.drawString(M + 40 * mm, yy, v)
            yy -= 11 * mm
        x = M
        bw = (W - 2 * M - 10 * mm) / 3
        for key, name, url, col in SITES:
            c.setFillColorRGB(*col)
            c.roundRect(x, BOTTOM + 14 * mm, bw, 22 * mm, 3 * mm, fill=1, stroke=0)
            c.setFillColorRGB(1, 1, 1)
            c.setFont('Sans-Bold', 13)
            c.drawString(x + 5 * mm, BOTTOM + 27 * mm, name)
            c.setFont('Sans', 8.5)
            c.drawString(x + 5 * mm, BOTTOM + 20 * mm, url)
            x += bw + 5 * mm

    def notes_page(self):
        self.new_page()
        if self.dry:
            return
        c = self.c
        y = H - TOP - 8 * mm
        c.setFont('Sans-Bold', 18)
        c.setFillColorRGB(*INK)
        c.drawString(M, y, 'Note per l’approvazione')
        y -= 12 * mm
        for title, text in NOTES:
            c.setFont('Sans-Bold', 10.5)
            c.setFillColorRGB(*INK)
            c.drawString(M, y, title)
            y = para(c, text, M, y - 5.5 * mm, W - 2 * M, size=9.5, color=(0.25, 0.27, 0.3)) - 5 * mm
        y -= 2 * mm
        c.setFont('Sans-Bold', 10.5)
        c.setFillColorRGB(*INK)
        c.drawString(M, y, 'Come leggere le tavole')
        para(c, 'Le tavole desktop (larghezza 1920 px) sono riprodotte a tutta pagina e, quando sono lunghe, '
                'divise in più parti nell’ordine di lettura. Le schermate mobile (larghezza 390 px) sono '
                'affiancate in colonne. La firma va apposta nell’ultima pagina.', M, y - 5.5 * mm, W - 2 * M, size=9.5, color=(0.25, 0.27, 0.3))

    def index_pages(self):
        # Three columns, one per site, on one page.
        self.new_page()
        if self.dry:
            return
        c = self.c
        y0 = H - TOP - 8 * mm
        c.setFont('Sans-Bold', 18)
        c.setFillColorRGB(*INK)
        c.drawString(M, y0, 'Indice delle tavole')
        colw = (W - 2 * M) / 3
        for i, (key, name, url, col) in enumerate(SITES):
            x = M + i * colw
            y = y0 - 12 * mm
            c.setFillColorRGB(*col)
            c.setFont('Sans-Bold', 10.5)
            c.drawString(x, y, name)
            y -= 6 * mm
            for code, title in BOARDS[key]:
                p = self.index.get((key, code), '')
                c.setFont('Sans', 7.2)
                c.setFillColorRGB(*INK)
                t = title
                while pdfmetrics.stringWidth(t, 'Sans', 7.2) > colw - 14 * mm:
                    t = t[:-2]
                if t != title:
                    t = t.rstrip(' ·') + '…'
                c.drawString(x, y, t)
                c.setFillColorRGB(*GREY)
                c.drawRightString(x + colw - 5 * mm, y, str(p))
                y -= 4.15 * mm

    def site(self, key, name, url, col):
        # Divider
        self.new_page(sigla=False)
        if not self.dry:
            c = self.c
            c.setFillColorRGB(*col)
            c.rect(0, H / 2 - 40 * mm, W, 80 * mm, fill=1, stroke=0)
            c.setFillColorRGB(1, 1, 1)
            c.setFont('Sans-Bold', 34)
            c.drawString(M + 5 * mm, H / 2 + 5 * mm, name)
            c.setFont('Sans', 13)
            c.drawString(M + 5 * mm, H / 2 - 8 * mm, url)
            nd = sum(1 for k, _ in BOARDS[key] if k.startswith('d'))
            nm = sum(1 for k, _ in BOARDS[key] if k.startswith('m'))
            c.setFont('Sans', 10)
            c.drawString(M + 5 * mm, H / 2 - 22 * mm, f'{nd} tavole desktop · {nm} schermate mobile')
        mobiles = []
        for code, title in BOARDS[key]:
            path = os.path.join(self.images, f'{key}-{code}.png')
            if code.startswith('m'):
                mobiles.append((code, title, path))
                continue
            self.desktop(key, name, code, title, path)
        self.mobile(key, name, mobiles)

    def title_bar(self, site, title, sub, y):
        c = self.c
        c.setFont('Sans', 8)
        c.setFillColorRGB(*GREY)
        c.drawString(M, y + 5 * mm, site.upper())
        c.setFont('Sans-Bold', 12.5)
        c.setFillColorRGB(*INK)
        c.drawString(M, y, title)
        c.setFont('Sans', 8.5)
        c.setFillColorRGB(*GREY)
        c.drawRightString(W - M, y, sub)

    def desktop(self, key, site, code, title, path):
        img = Image.open(path)
        avail_w = W - 2 * M
        top = H - TOP - 12 * mm
        avail_h = top - BOTTOM - 2 * mm
        scale = avail_w / img.width
        cuts = smart_cuts(path, int(avail_h / scale))
        parts = len(cuts)
        kind = 'Brand kit' if code == 'kit' else f'Desktop · {img.width}×{img.height} px'
        for i in range(parts):
            self.new_page()
            if i == 0:
                self.index[(key, code)] = self.page
            if self.dry:
                continue
            sub = kind + (f' · parte {i + 1} di {parts}' if parts > 1 else '')
            self.title_bar(site, title, sub, top + 3 * mm)
            part = img.crop((0, cuts[i][0], img.width, cuts[i][1]))
            reader, (pw, ph) = jpeg(part, max_w=1600)
            dw = min(avail_w, img.width * scale if code != 'kit' else avail_w)
            dh = dw * ph / pw
            if dh > avail_h:
                dh = avail_h
                dw = dh * pw / ph
            self.c.drawImage(reader, M, top - 4 * mm - dh, dw, dh)
            self.c.setStrokeColorRGB(*LINE)
            self.c.setLineWidth(0.4)
            self.c.rect(M, top - 4 * mm - dh, dw, dh)

    def mobile(self, key, site, items):
        # Flow the screens into 3 columns per page; tall screens continue in the next column.
        cols, gap = 3, 8 * mm
        colw = (W - 2 * M - (cols - 1) * gap) / cols
        top = H - TOP - 16 * mm
        avail_h = top - BOTTOM - 6 * mm
        units = []
        for code, title, path in items:
            img = Image.open(path)
            scale = colw / img.width
            cuts = smart_cuts(path, int(avail_h / scale))
            parts = len(cuts)
            for i in range(parts):
                units.append((code, title, path, i, parts, cuts[i]))
        col = cols
        for code, title, path, i, parts, cut in units:
            if col >= cols:
                self.new_page()
                col = 0
                if not self.dry:
                    self.title_bar(site, 'Versione mobile', 'Schermate da 390 px', top + 7 * mm)
            if i == 0:
                self.index[(key, code)] = self.page
            if not self.dry:
                x = M + col * (colw + gap)
                self.c.setFont('Sans-Bold', 8.5)
                self.c.setFillColorRGB(*INK)
                label = title + (f' ({i + 1}/{parts})' if parts > 1 else '')
                while pdfmetrics.stringWidth(label, 'Sans-Bold', 8.5) > colw:
                    label = label[:-2]
                self.c.drawString(x, top - 1 * mm, label)
                img = Image.open(path)
                part = img.crop((0, cut[0], img.width, cut[1]))
                reader, (pw, ph) = jpeg(part, q=85)
                dh = colw * ph / pw
                self.c.drawImage(reader, x, top - 4 * mm - dh, colw, dh)
                self.c.setStrokeColorRGB(*LINE)
                self.c.setLineWidth(0.4)
                self.c.rect(x, top - 4 * mm - dh, colw, dh)
            col += 1

    def signature(self):
        self.new_page(sigla=False)
        if self.dry:
            return
        c = self.c
        y = H - TOP - 8 * mm
        c.setFont('Sans-Bold', 18)
        c.setFillColorRGB(*INK)
        c.drawString(M, y, 'Approvazione')
        nd = sum(1 for s in BOARDS for code, _ in BOARDS[s] if code.startswith('d'))
        nm = sum(1 for s in BOARDS for code, _ in BOARDS[s] if code.startswith('m'))
        y = para(c, f'Il sottoscritto, in qualità di rappresentante di Ingenious Holding, dichiara di aver preso '
                    f'visione delle tavole grafiche contenute nel presente documento ({nd} tavole desktop e {nm} '
                    f'schermate mobile, versione {VERSION} del {DATE}) e ne esprime l’esito indicato di seguito, '
                    f'fatte salve le note riportate a pagina 2.', M, y - 10 * mm, W - 2 * M, size=10) - 6 * mm
        # Outcome table per site
        cw = [60 * mm, 38 * mm, 42 * mm, 40 * mm]
        heads = ['Sito', 'Approvato', 'Approvato con modifiche', 'Non approvato']
        x = M
        c.setFont('Sans-Bold', 8.5)
        c.setFillColorRGB(*GREY)
        for h_, w_ in zip(heads, cw):
            c.drawString(x, y, h_)
            x += w_
        y -= 4 * mm
        for key, name, url, col in SITES:
            c.setStrokeColorRGB(*LINE)
            c.line(M, y, W - M, y)
            y -= 8 * mm
            c.setFont('Sans-Bold', 10.5)
            c.setFillColorRGB(*col)
            c.drawString(M, y + 1.5 * mm, name)
            x = M + cw[0]
            for w_ in cw[1:]:
                c.setStrokeColorRGB(*INK)
                c.rect(x, y + 0.5 * mm, 4.2 * mm, 4.2 * mm)
                x += w_
        c.setStrokeColorRGB(*LINE)
        c.line(M, y - 2 * mm, W - M, y - 2 * mm)
        y -= 12 * mm
        c.setFont('Sans-Bold', 10)
        c.setFillColorRGB(*INK)
        c.drawString(M, y, 'Note e modifiche richieste')
        c.setStrokeColorRGB(*LINE)
        for i in range(6):
            y -= 8 * mm
            c.line(M, y, W - M, y)
        y -= 16 * mm
        colw = (W - 2 * M - 10 * mm) / 2
        for j, who in enumerate(['Per Ingenious Holding', 'Per DWAY']):
            x = M + j * (colw + 10 * mm)
            yy = y
            c.setFont('Sans-Bold', 10)
            c.setFillColorRGB(*INK)
            c.drawString(x, yy, who)
            for lab in ['Nome e cognome', 'Luogo e data', 'Timbro e firma']:
                yy -= 13 * mm
                c.setStrokeColorRGB(*INK)
                c.setLineWidth(0.5)
                c.line(x, yy, x + colw, yy)
                c.setFont('Sans', 7.5)
                c.setFillColorRGB(*GREY)
                c.drawString(x, yy - 3.5 * mm, lab)


def apply_letterhead(src, head, out):
    from pypdf import PdfReader, PdfWriter
    lh = PdfReader(head).pages[0]
    w = PdfWriter(clone_from=src)
    for p in w.pages:
        p.merge_page(lh, over=False)  # letterhead under the page content
    w.compress_identical_objects()
    with open(out, 'wb') as f:
        w.write(f)


if __name__ == '__main__':
    if sys.argv[1] == 'build' and '--letterhead' in sys.argv:
        head = sys.argv[sys.argv.index('--letterhead') + 1]
        use_letterhead_layout()
        tmp = sys.argv[3] + '.tmp.pdf'
        Doc(sys.argv[2], tmp, draw_head=False).run()
        apply_letterhead(tmp, head, sys.argv[3])
        os.remove(tmp)
    elif sys.argv[1] == 'build':
        Doc(sys.argv[2], sys.argv[3], draw_head='--no-header' not in sys.argv).run()
    elif sys.argv[1] == 'letterhead':
        apply_letterhead(sys.argv[2], sys.argv[3], sys.argv[4])
