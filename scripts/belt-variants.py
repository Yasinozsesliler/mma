"""Kullanıcının kemer görselinden (yazıları temizlenmiş) her renk paleti için kemer üretir."""
import cv2, numpy as np, hashlib, json, os, sys

SRC = '/home/claude/kemer/clean2.png'
MASK = '/home/claude/kemer/mask2.png'
OUT = '/home/claude/mma/assets/belts'
W_OUT = 1000
CROP = (102, 167, 2381, 1124)

PALETTES = {
    'ufc': ['#ffe9a8', '#b8862b', '#0b0b0c'], 'pfl': ['#f4f6f9', '#8a929e', '#0e1116'], 'one': ['#ffe39a', '#c18f2a', '#4a080d'],
    'mvp': ['#ffd98a', '#9c6d1c', '#14110b'], 'cfc': ['#e8ebf0', '#7d8591', '#2a080c'], 'oktagon': ['#ffe08a', '#b8862b', '#0a1a3a'],
    'tkl': ['#f4f6f9', '#9aa3ad', '#3a0508'], 'amator': ['#d9d9d9', '#8a8a8a', '#222222'],
    'kem_ozel': ['#fff3b0', '#c9a227', '#111111'], 'kem_beyaz': ['#ffffff', '#9aa3ad', '#0b0b0c'], 'kem_alev': ['#ffe08a', '#e85d04', '#1a0703'],
    'kem_lig_boks': ['#fff1b8', '#d4a017', '#1a1405'], 'kem_lig_muaythai': ['#ffe08a', '#c1121f', '#2a0508'], 'kem_lig_grappling': ['#e9d5ff', '#7b2cbf', '#12051f'],
    'kem_lig_gures': ['#d8f3ec', '#2a9d8f', '#06201c'], 'kem_altin': ['#fff3b0', '#c9a227', '#3b0a45'], 'kem_sokak': ['#d0d4da', '#50565f', '#1a1d22'],
    'kem_sultan': ['#ffe39a', '#c18f2a', '#5a0f16'], 'kem_gece': ['#e9d5ff', '#6d28d9', '#12051f'], 'kem_ejder': ['#ffd166', '#b5121b', '#1a0303'],
    'kem_buz': ['#f0faff', '#7fb8d8', '#0b2540'], 'kem_bayram': ['#e9f5db', '#2d6a4f', '#081c15'],
}

def rgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)

def key(p):
    return hashlib.md5(('|'.join(x.lower() for x in p)).encode()).hexdigest()[:8]

im = cv2.imread(SRC)
alpha = cv2.imread(MASK, 0)
x, y, w, h = CROP
im = im[y:y + h, x:x + w]
alpha = alpha[y:y + h, x:x + w]
rgbim = cv2.cvtColor(im, cv2.COLOR_BGR2RGB).astype(np.float32)
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
hue_ok = ((H >= 6) & (H <= 38)).astype(np.float32)
metal = np.clip((S - 35) / 45, 0, 1) * np.clip((V - 25) / 35, 0, 1) * hue_ok
metal = cv2.GaussianBlur(metal, (5, 5), 0)
# Plakaların tamamı (iç mine dahil): metali kapat ve delikleri doldur
m8 = (metal > 0.35).astype(np.uint8) * 255
m8 = cv2.morphologyEx(m8, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
ff = m8.copy(); fm = np.zeros((h + 2, w + 2), np.uint8); cv2.floodFill(ff, fm, (0, 0), 255)
plates = m8 | cv2.bitwise_not(ff)
plates = cv2.dilate(plates, np.ones((9, 9), np.uint8))
strap = ((alpha > 0) & (plates == 0)).astype(np.float32)
strap = cv2.GaussianBlur(strap, (9, 9), 0)
lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255

GOLD = rgb('#ffe9a8'), rgb('#b8862b')

def gradmap(t, hi, lo):
    stops = [(0.0, lo * 0.10), (0.30, lo * 0.5), (0.58, lo), (0.82, hi), (1.0, hi * 0.4 + 255 * 0.6)]
    out = np.zeros(t.shape + (3,), np.float32)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        sel = (t >= a) & (t <= b)
        k = ((t - a) / (b - a))[..., None]
        out = np.where(sel[..., None], ca * (1 - k) + cb * k, out)
    return out

os.makedirs(OUT, exist_ok=True)
index = {}
done = {}
only = sys.argv[1:] or None
for name, p in PALETTES.items():
    k = key(p)
    index[name] = k
    if k in done or (only and name not in only):
        continue
    hi, lo, st = rgb(p[0]), rgb(p[1]), rgb(p[2])
    out = rgbim.copy()
    near_gold = np.abs(hi - GOLD[0]).sum() + np.abs(lo - GOLD[1]).sum() < 70
    if not near_gold:
        t = np.clip(V / 255, 0, 1)
        mapped = gradmap(t, hi, lo)
        out = out * (1 - metal[..., None]) + mapped * metal[..., None]
    if st.max() > 34 or (st.max() - st.min()) > 14:
        f = np.clip(lum / 0.17, 0, 3.2)[..., None]
        col = np.clip(st * f * 1.05 + np.clip(lum - 0.35, 0, 1)[..., None] * 180, 0, 255)
        out = out * (1 - strap[..., None]) + col * strap[..., None]
    rgba = np.dstack([np.clip(out, 0, 255).astype(np.uint8), alpha])
    hh = round(h * W_OUT / w)
    rgba = cv2.resize(rgba, (W_OUT, hh), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/kemer_{k}.webp', cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_WEBP_QUALITY, 84])
    done[k] = name
json.dump({'index': index, 'size': [W_OUT, round(h * W_OUT / w)], 'palettes': PALETTES}, open('/home/claude/kemer/index.json', 'w'), indent=1)
print(len(done), 'files', round(h * W_OUT / w))
