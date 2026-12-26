# Uygulama simgeleri: saydam zeminde Popeye + buharlı ıspanak çorbası kâsesi -> android-res/mipmap-*, assets/icon.png, assets/icon-512.png
# Kullanım: python3 tools/ikon.py
from PIL import Image, ImageDraw
import os
ROOT = os.path.join(os.path.dirname(__file__), '..')
src = Image.open(os.path.join(ROOT, 'assets/src/hero.png')).convert('RGBA')
cw, ch = src.width / 4, src.height / 3
cell = src.crop((round(3 * cw), round(2 * ch), round(4 * cw), round(3 * ch)))  # kare 11: kol kası (kazandı)
hero = cell.crop(cell.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox())

def bowl(w):
    s = w / 560
    im = Image.new('RGBA', (round(560 * s), round(470 * s)))
    d = ImageDraw.Draw(im)
    ink = (42, 22, 12, 255)
    lw = round(14 * s)
    # buhar
    for i in (-1, 0, 1):
        x = 280 * s + i * 110 * s
        pts = [(x + (20 * s if k % 2 else -20 * s), 200 * s - k * 40 * s) for k in range(5)]
        d.line(pts, fill=(150, 170, 190, 255), width=round(38 * s), joint='curve')
        d.line(pts, fill=(255, 255, 255, 255), width=round(24 * s), joint='curve')
    # gövde (yarım elips)
    d.chord([20 * s, 70 * s, 540 * s, 460 * s], 0, 180, fill=(246, 248, 252, 255), outline=ink, width=lw)
    d.arc([70 * s, 170 * s, 490 * s, 410 * s], 30, 150, fill=(47, 109, 181, 255), width=round(26 * s))
    # ağız + çorba
    d.ellipse([20 * s, 210 * s, 540 * s, 320 * s], fill=(76, 175, 46, 255), outline=ink, width=lw)
    d.ellipse([110 * s, 236 * s, 260 * s, 268 * s], fill=(127, 216, 90, 255))
    for x, y in ((330, 262), (420, 250), (180, 284)):
        d.ellipse([(x - 30) * s, (y - 12) * s, (x + 30) * s, (y + 12) * s], fill=(46, 125, 30, 255))
    return im

def art(size=1024):
    im = Image.new('RGBA', (size, size))
    s = size / 1024
    k = 900 * s / max(hero.size)
    hh = hero.resize((round(hero.width * k), round(hero.height * k)), Image.LANCZOS)
    im.alpha_composite(hh, (round(40 * s), round(1000 * s - hh.height)))
    b = bowl(round(560 * s))
    im.alpha_composite(b, (round(450 * s), round(1010 * s - b.height)))
    return im.crop(im.getbbox())

base = art()
def fit(size, fill):
    im = Image.new('RGBA', (size, size))
    k = fill * size / max(base.size)
    c = base.resize((round(base.width * k), round(base.height * k)), Image.LANCZOS)
    im.alpha_composite(c, ((size - c.width) // 2, (size - c.height) // 2))
    return im

dens = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for dn, sz in dens.items():
    out = os.path.join(ROOT, 'android-res', 'mipmap-' + dn)
    os.makedirs(out, exist_ok=True)
    fit(sz, 0.96).save(os.path.join(out, 'ic_launcher.png'))
    fit(sz, 0.96).save(os.path.join(out, 'ic_launcher_round.png'))
    fs = sz * 108 // 48  # uyarlanabilir simge ön katmanı (güvenli alan %66)
    fit(fs, 0.64).save(os.path.join(out, 'ic_launcher_foreground.png'))
os.makedirs(os.path.join(ROOT, 'android-res/values'), exist_ok=True)
open(os.path.join(ROOT, 'android-res/values/ic_launcher_background.xml'), 'w').write(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#00000000</color>\n</resources>\n')
fit(192, 0.96).save(os.path.join(ROOT, 'assets/icon.png'))
fit(512, 0.96).save(os.path.join(ROOT, 'assets/icon-512.png'))
print('ok')
