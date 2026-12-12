# Oyun görüntülerinden seri sahneleri (1080x1920 JPG kareler) üretir: yakınlaştırma, alt yazı, "OYUNDAN GERÇEK GÖRÜNTÜ" etiketi.
import cv2, numpy as np, os, sys, glob
from PIL import Image, ImageDraw, ImageFont
G = '/home/claude/work/can-oyun'
OUT = sys.argv[1]
FONT = '/home/claude/work/seri/node_modules/@expo-google-fonts/oswald/700Bold/Oswald_700Bold.ttf'
F = lambda n: ImageFont.truetype(FONT, n)
W, H = 1080, 1920
def lin(t, a, b, x, y):
    if t <= a: return x
    if t >= b: return y
    u = (t - a) / (b - a); u = u * u * (3 - 2 * u); return x + (y - x) * u
_cache = {}
def oku(p):
    if p not in _cache:
        if len(_cache) > 40: _cache.clear()
        _cache[p] = cv2.imread(p)
    return _cache[p]
def kapla(img, z=1.0, cx=0.5, cy=0.5):
    h, w = img.shape[:2]
    s = max(W / w, H / h) * z
    cw, ch = W / s, H / s
    x0 = min(max(cx * w - cw / 2, 0), w - cw); y0 = min(max(cy * h - ch / 2, 0), h - ch)
    M = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
def ortala(img, genis=W, y=None, bg=None):
    h, w = img.shape[:2]; s = genis / w
    r = cv2.resize(img, (genis, int(h * s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    c = bg.copy() if bg is not None else np.zeros((H, W, 3), np.uint8)
    yy = (H - r.shape[0]) // 2 if y is None else y
    c[yy:yy + r.shape[0], (W - genis) // 2:(W - genis) // 2 + genis] = r
    return c
def yazilar(fr, t, alt, ust=True, buyuk=None):
    im = Image.fromarray(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)).convert('RGBA')
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    if ust:
        f = F(36); tx = 'YOL OYUNUNDAN GERÇEK GÖRÜNTÜ'; tw = d.textlength(tx, font=f)
        d.rounded_rectangle([(W - tw) / 2 - 30, 64, (W + tw) / 2 + 30, 124], 30, fill=(230, 57, 70, 235))
        d.text((W / 2, 94), tx, font=f, fill='white', anchor='mm')
    if buyuk:
        for (a, b, metin, y, boy, renk) in buyuk:
            if a <= t < b:
                op = min(1, (t - a) / 0.15, (b - t) / 0.15)
                f = F(boy)
                d.text((W / 2 + 4, y + 6), metin, font=f, fill=(0, 0, 0, int(200 * op)), anchor='mm')
                d.text((W / 2, y), metin, font=f, fill=renk + (int(255 * op),), anchor='mm')
    for (a, b, kim, metin) in alt:
        if a <= t < b:
            op = min(1, (t - a) / 0.12, (b - t) / 0.12)
            y = 1560; h = 130 if not kim else 175
            d.rounded_rectangle([70, y, 1010, y + h], 28, fill=(11, 12, 16, int(200 * op)))
            if kim: d.text((110, y + 40), kim, font=F(40), fill=(242, 193, 78, int(255 * op)), anchor='lm')
            d.text((540, y + (h - 65 if kim else h / 2)), metin, font=F(60), fill=(255, 231, 176, int(255 * op)) if not kim else (255, 255, 255, int(255 * op)), anchor='mm')
    im = Image.alpha_composite(im, ov)
    return cv2.cvtColor(np.array(im.convert('RGB')), cv2.COLOR_RGB2BGR)
def sahne(ad, sure, ciz):
    d = f'{OUT}/{ad}'; os.makedirs(d, exist_ok=True)
    for k in range(round(sure * 30)):
        cv2.imwrite(f'{d}/{k + 1:05d}.jpg', ciz(k / 30), [cv2.IMWRITE_JPEG_QUALITY, 93])
    print('✓', ad, round(sure * 30))
def kare(dirn, n): return oku(f'{G}/{dirn}/{max(1, n):05d}.jpg')
