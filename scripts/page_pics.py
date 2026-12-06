"""The page's pictures from the app's own stills (frames.mjs): the map key (each party's ramp, marginal to safe, as the
app's legend draws it) and the seats named, written to charts/<name>_{16x9,1x1}.png for make_page.py. The hero is the
federal seats at 2025 beside the state seats at 2023.
  PL=<plotlay checkout> python3 page_pics.py"""
import os, json, sys
from PIL import Image, ImageDraw, ImageFont
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = f'{B}/v2'; C = f'{B}/charts'; os.makedirs(C, exist_ok=True)
FD = os.path.join(os.environ.get('PL', '.'), 'assets/fonts')   # a Plotlay checkout's bundled fonts
def font(n, s):
    for f in os.listdir(FD):
        if f.lower() == n.lower() + '.ttf': return ImageFont.truetype(f'{FD}/{f}', s)
    return ImageFont.load_default()
PINS = json.load(open(f'{V}/pins.json')); LG = json.load(open(f'{V}/legends.json'))
ORDER = ['Labor', 'Liberal', 'Nationals', 'Greens', 'Independent']
def hexc(c): return tuple(int(c[k:k + 2], 16) for k in (1, 3, 5))
def key(im, legend):
    W, H = im.size; u = H / 1080; rows = sorted([r for r in legend if r.get('ramp') and r['value'] in ORDER], key=lambda r: ORDER.index(r['value']))
    f = font('IBMPlexSans-SemiBold', int(30 * u)); fs = font('IBMPlexSans-Regular', int(24 * u)); sw = int(46 * u); x0 = y0 = int(30 * u)
    bw = int(3 * (sw + 4 * u) + 60 * u + max(f.getlength(r['value']) for r in rows)); bh = int(len(rows) * (sw * 0.62 + 8 * u) + 70 * u)
    d = ImageDraw.Draw(im, 'RGBA'); d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=int(12 * u), fill=(255, 255, 255, 232))
    y = y0 + int(18 * u)
    for r in rows:
        for i, c in enumerate(r['ramp']):
            cx = x0 + int(18 * u) + i * int(sw + 4 * u); d.rectangle([cx, y, cx + sw, y + int(sw * 0.62)], fill=hexc(c))
        d.text((x0 + int(18 * u) + 3 * int(sw + 4 * u) + int(10 * u), y - int(3 * u)), r['value'], font=f, fill=(17, 24, 39))
        y += int(sw * 0.62 + 8 * u)
    d.text((x0 + int(18 * u), y + int(4 * u)), 'Marginal  to  safe (AEC bands)', font=fs, fill=(75, 85, 99))
def pins(im, at):
    W, H = im.size; u = H / 1080; d = ImageDraw.Draw(im, 'RGBA'); f = font('IBMPlexSansCondensed-SemiBold', int(38 * u))
    for n, p in (at or {}).items():
        if not p: continue
        x, y = p[0] * W, p[1] * H; tw = f.getlength(n); bx = max(int(10 * u), min(W - tw - int(40 * u), x - tw / 2 - 14 * u)); by1 = y - int(60 * u); by0 = by1 - f.size - int(16 * u)
        d.line([(x, y), (x, by1)], fill=(255, 255, 255, 240), width=max(2, int(3 * u))); r = int(8 * u); d.ellipse([x - r, y - r, x + r, y + r], fill=(245, 166, 35), outline=(255, 255, 255), width=max(2, int(3 * u)))
        d.rounded_rectangle([bx, by0, bx + tw + 28 * u, by1], radius=int(8 * u), fill=(31, 41, 55, 235)); d.text((bx + 14 * u, by0 + 5 * u), n, font=f, fill=(255, 255, 255))
for name in ('fed2010', 'fedsyd2022', 'nsw2023'):
    for fm in ('16x9', '1x1'):
        im = Image.open(f'{V}/{name}/{fm}.png').convert('RGB').resize((1920, 1080) if fm == '16x9' else (1200, 1200), Image.LANCZOS)
        pins(im, PINS.get(name, {}).get(fm)); key(im, LG[name]['legend']); im.save(f'{C}/{name}_{fm}.png')
for fm in ('16x9', '1x1'):
    W, H = (1920, 1080) if fm == '16x9' else (1200, 1200)
    A = Image.open(f'{V}/halffed2025/{fm}.png').convert('RGB'); Bm = Image.open(f'{V}/halfnsw2023/{fm}.png').convert('RGB')
    c = Image.new('RGB', (W, H), (240, 238, 232))
    if fm == '16x9': c.paste(A.resize((W // 2 - 4, H)), (0, 0)); c.paste(Bm.resize((W // 2 - 4, H)), (W // 2 + 4, 0)); spots = [(W // 2 - 380, 30), (W - 380, 30)]
    else: c.paste(A.resize((W, H // 2 - 4)), (0, 0)); c.paste(Bm.resize((W, H // 2 - 4)), (0, H // 2 + 4)); spots = [(W - 400, 24), (W - 400, H // 2 + 28)]
    d = ImageDraw.Draw(c); f = font('IBMPlexSansCondensed-SemiBold', 44 if fm == '16x9' else 40)
    for (x, y), t in zip(spots, ['Federal seats, 2025', 'State seats, 2023']):
        tw = f.getlength(t); d.rounded_rectangle([x, y, x + tw + 32, y + f.size + 20], radius=10, fill=(31, 41, 55)); d.text((x + 16, y + 6), t, font=f, fill=(255, 255, 255))
    key(c, LG['halfnsw2023']['legend']); c.save(f'{C}/hero_{fm}.png')
print(sorted(os.listdir(C)))
