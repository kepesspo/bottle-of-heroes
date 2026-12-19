#!/usr/bin/env python3
"""A „Benji kedvence" földrajz-kvíz ikonja és bannere (v10.498).

Ugyanaz a stílus, mint a make_new_icons.py ikonjai: 512x512, átlátszó háttér,
sötétkék #1A2A4A kontúr, fehér töltés, egy-két akcentus. A rajz: földgömb
hosszúsági/szélességi körökkel, és egy korall térképtű rajta.

⚠️ A BANNER ebből az ikonból készül (make_banners.build), tehát a kártya és a
fejléc rajza nem tud elcsúszni egymástól.
Futtatás:  python3 make_benji_icon.py
"""
from PIL import Image, ImageDraw
from make_new_icons import new, line, INK, WHITE, CORAL, MINT, SKY, AMBER, W, S
import make_banners


def icon_benji(path):
    im, d = new()
    cx, cy, r = 236, 276, 176
    # a gömb: égkék tenger
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SKY, outline=INK, width=W)
    # két „kontinens" folt — menta, külön rétegen, a gömbre vágva
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lay)
    ld.polygon([(110, 200), (170, 150), (236, 170), (250, 230), (200, 262), (210, 320), (160, 350), (120, 300)], fill=MINT)
    ld.polygon([(282, 300), (350, 280), (392, 320), (370, 392), (312, 410), (286, 360)], fill=MINT)
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).ellipse([cx - r + 12, cy - r + 12, cx + r - 12, cy + r - 12], fill=255)
    lay.putalpha(Image.composite(lay.split()[3], Image.new('L', (S, S), 0), mask))
    im.alpha_composite(lay)
    d = ImageDraw.Draw(im)
    # hosszúsági körök (ellipszisek) + egyenlítő
    d.ellipse([cx - 70, cy - r, cx + 70, cy + r], outline=INK, width=12)
    line(d, [(cx, cy - r), (cx, cy + r)], INK, 12)
    line(d, [(cx - r, cy), (cx + r, cy)], INK, 12)
    d.arc([cx - r + 10, cy - 110, cx + r - 10, cy + 10], 200, 340, fill=INK, width=12)
    d.arc([cx - r + 10, cy - 10, cx + r - 10, cy + 110], 20, 160, fill=INK, width=12)
    # külső kontúr újra, hogy a vonalak vége alá kerüljön
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=INK, width=W)
    # térképtű jobb fent
    px, py = 380, 150
    d.polygon([(px - 52, py + 18), (px + 52, py + 18), (px, py + 120)], fill=INK)
    d.polygon([(px - 34, py + 22), (px + 34, py + 22), (px, py + 96)], fill=CORAL)
    d.ellipse([px - 62, py - 62, px + 62, py + 62], fill=CORAL, outline=INK, width=W)
    d.ellipse([px - 22, py - 22, px + 22, py + 22], fill=WHITE, outline=INK, width=10)
    im.save(path)
    return path


if __name__ == '__main__':
    p = icon_benji('assets/benji_icon.png')
    print('OK', p)
    out, sz = make_banners.build('benji', 'BENJI KEDVENCE', p, 'assets/benji_banner.png', '/tmp/nunito900.ttf')
    print('OK', out, sz)
