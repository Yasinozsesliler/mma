import sys; sys.argv = [sys.argv[0], sys.argv[1]] + sys.argv[2:]
exec(open('/home/claude/work/montaj/montaj.py').read())
import cv2
SEC = sys.argv[2].split(',') if len(sys.argv) > 2 else ['hub', 'kamp', 'giris', 'kemer', 'cta']
if 'hub' in SEC:
    im = oku(f'{G}/hub-ipucu.jpg')
    sahne('m5hub', 3.0, lambda t: yazilar(kapla(im, lin(t, 0, 3, 1.18, 1.32), 0.5, 0.24), t, [(0.2, 1.35, '', "Ve Can'ın yolu..."), (1.47, 2.62, '', '...artık senin elinde.')]))
if 'kamp' in SEC:
    km = oku(f'{G}/kamp.jpg')
    def c(t):
        if t < 1.1: fr = kapla(km, lin(t, 0, 1.1, 1.05, 1.18), 0.5, 0.2)
        else: fr = kapla(kare('yuzyuze', 40 + int((t - 1.1) * 30)), lin(t, 1.1, 3, 1.55, 1.7), 0.5, 0.2)
        return yazilar(fr, t, [(0.2, 0.88, '', 'Kampa gir.'), (1.11, 2.75, '', 'Rakibini çalış. Yüz yüze gel.')])
    sahne('m5kamp', 3.0, c)
if 'giris' in SEC:
    sahne('m5giris', 1.3, lambda t: yazilar(kapla(kare('giris', 160 + int(t * 30)), lin(t, 0, 1.3, 1.12, 1.2), 0.5, 0.48), t, [(0.2, 1.3, '', 'Kafese yürü...')]))
if 'kemer' in SEC:
    im = oku(f'{G}/kemer.jpg')
    sahne('m5kemer', 3.0, lambda t: yazilar(kapla(im, lin(t, 0, 3, 1.0, 1.14), 0.5, 0.42), t, [(0.2, 1.42, '', 'Amatör ringlerden...'), (1.61, 2.7, '', '...şampiyonluk kemerine.')]))
if 'cta' in SEC:
    bg = kapla(kare('giris', 205), 1.25, 0.5, 0.45)
    bg = cv2.addWeighted(bg, 0.42, np.zeros_like(bg), 0.58, 0)
    def c(t):
        fr = kapla(kare('giris', 205), lin(t, 0, 5, 1.25, 1.35), 0.5, 0.45)
        fr = cv2.addWeighted(fr, 0.4, np.zeros_like(fr), 0.6, 0)
        im = Image.fromarray(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)).convert('RGBA'); ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        def tx(a, metin, y, boy, renk, sp=0):
            op = int(255 * min(1, max(0, (t - a) / 0.25)))
            if op <= 0: return
            f = F(boy)
            if sp:
                ws = [d.textlength(ch, font=f) for ch in metin]; tot = sum(ws) + sp * (len(metin) - 1); x = (W - tot) / 2
                for ch, w in zip(metin, ws): d.text((x, y), ch, font=f, fill=renk + (op,), anchor='lm'); x += w + sp
            else: d.text((W / 2, y), metin, font=f, fill=renk + (op,), anchor='mm')
        tx(0.0, 'YOL', 470, 210, (230, 57, 70), sp=40)
        tx(0.15, 'KAFESTEN KEMERE', 640, 92, (255, 255, 255))
        tx(0.5, "Can'ın hikâyesini", 840, 70, (255, 231, 176))
        tx(0.7, 'SEN YAZ.', 930, 90, (242, 193, 78))
        op = min(1, max(0, (t - 1.8) / 0.25)); pul = 1 + 0.04 * np.sin(t * 6) if t > 2.1 else 1
        if op > 0:
            w2, h2 = 400 * pul, 70 * pul
            d.rounded_rectangle([W / 2 - w2, 1200 - h2, W / 2 + w2, 1200 + h2], 70, fill=(242, 193, 78, int(255 * op)))
            d.text((W / 2, 1200), 'ŞİMDİ ÜCRETSİZ İNDİR', font=F(int(64 * pul)), fill=(15, 15, 18, int(255 * op)), anchor='mm')
        tx(2.1, 'App Store  ·  Google Play', 1360, 56, (255, 255, 255))
        im = Image.alpha_composite(im, ov)
        return cv2.cvtColor(np.array(im.convert('RGB')), cv2.COLOR_RGB2BGR)
    sahne('m5cta', 5.0, c)
if 'mac' in SEC:
    kr = oku(f'{G}/kayip/mac1-tam.jpg'); ks = oku(f'{G}/dene-son.jpg')
    bgc = np.zeros((H, W, 3), np.uint8); bgc[:] = (18, 14, 14)
    def c(t):
        if t < 2.2:
            src = kare('mac8', 1 + int(t * 30))
            h, w = src.shape[:2]; cw = 1300; x0 = (w - cw) // 2 + 170
            fr = ortala(src[:, x0:x0 + cw], W, 300, bgc)
        elif t < 2.95:
            fr = kapla(kr, lin(t, 2.2, 2.95, 1.25, 1.35), 0.5, 0.5)
        else:
            fr = kapla(ks, lin(t, 2.95, 3.8, 1.15, 1.25), 0.5, 0.42)
        return yazilar(fr, t, [(0.13, 1.28, '', '...ve her kritik anda,'), (1.42, 2.35, '', 'kararı sen ver.')])
    sahne('m5mac', 3.8, c)
