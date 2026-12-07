// Kemer reklam videosu (dikey 1080×1920, ~26 sn): ilk kemerden UCC'ye, her ligin kendi kemeri, savunma ve double champ.
// 1) Oyunu oynayarak sahne sahne ekran kaydı alır (540×960 CSS pikseli, 30 fps)
// 2) Her sahneyi tasarım zeminine (başlık + telefon çerçevesi) yerleştirip ayrı ayrı kodlar, birleştirir, müzik ve efekt ekler
// Önce: CI=1 npm run build:web ; npx serve dist -s -l 8088
// Çalıştırma: node scripts/promo-video-kemer.mjs [tr] [--kayit-yok]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const lang = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'tr';
const SKIP_REC = process.argv.includes('--kayit-yok');
const ONLY = (process.argv.find((a) => a.startsWith('--kayit='))?.slice(8) ?? '').split(',').filter(Boolean);
const want = (n) => !ONLY.length || ONLY.includes(n);
const FF = process.env.FFMPEG ?? 'ffmpeg';
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}/store/video/kemer-${lang}`;
const clips = `${out}/klip`;
const parts = `${out}/parca`;
mkdirSync(clips, { recursive: true });
mkdirSync(parts, { recursive: true });

const dictFile = `${root}/src/i18n/${lang}.ts`;
const D = lang !== 'tr' && existsSync(dictFile) ? JSON.parse('{' + readFileSync(dictFile, 'utf8').split('\n').filter((l) => l.startsWith('  "')).map((l) => l.trim().replace(/,$/, '')).join(',') + '}') : {};
const t = (k) => D[k] ?? k;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const up = (s) => s.toLocaleUpperCase(lang);

// ---------------- 1) Kayıt ----------------
if (!SKIP_REC) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((l) => {
    if (sessionStorage.getItem('hazir')) return;
    sessionStorage.setItem('hazir', '1');
    localStorage.clear();
    localStorage.setItem('yol_dil', l);
    localStorage.setItem('yol_ipucu', '0');
    localStorage.setItem('yol_ses', '0');
    localStorage.setItem('yol_spiker', '0');
    localStorage.setItem('yol_gorunum_tanitim', '1');
    localStorage.setItem('yol_canli_rehber', '1');
    localStorage.setItem('yol_kamp_rehber', '1');
    localStorage.setItem('yol_satinalim', JSON.stringify(['paket_altin']));
    localStorage.setItem('yol_kozmetik', JSON.stringify({ equip: { sort: 'sort_altin', eldiven: 'eld_altin', cerceve: 'cer_altin', giris: 'gir_epik' }, acik: [], yeni: [] }));
  }, lang);
  const buttons = async () => { try { return await page.$$eval('[tabindex="0"]', (els) => els.map((e) => e.innerText.trim())); } catch { return []; } };
  const click = async (k) => {
    const w = up(t(k));
    const b = await buttons();
    const i = b.map((x, j) => [up(x), j]).filter(([x]) => x.includes(w)).sort((a, c) => a[0].length - c[0].length)[0]?.[1];
    if (i == null) return false;
    await (await page.$$('[tabindex="0"]'))[i].click().catch(() => undefined);
    await sleep(300);
    return true;
  };
  const tap = async (x, y) => { await page.touchscreen.tap(x, y); await sleep(150); };
  const KEY = 'yol_kariyer_v1';
  const edit = async (fn, arg) => {
    await page.evaluate((K, code, a) => {
      const s = JSON.parse(localStorage.getItem(K));
      new Function('s', 'a', code)(s, a);
      localStorage.setItem(K, JSON.stringify(s));
    }, KEY, fn, arg ?? null);
    await page.reload({ waitUntil: 'networkidle0' });
    await sleep(900);
    await click('DEVAM ET');
    await sleep(900);
  };
  const smooth = (px, ms) => page.evaluate((px, ms) => new Promise((res) => {
    const el = [...document.querySelectorAll('div')].filter((d) => d.scrollHeight > d.clientHeight + 40 && getComputedStyle(d).overflowY !== 'visible' && d.clientHeight > 300).pop() ?? document.scrollingElement;
    const y0 = el.scrollTop; const t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / ms); el.scrollTop = y0 + px * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); if (k < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  }), px, ms);
  const rec = async (name, fn) => {
    const tmp = `${clips}/${name}.tmp.webm`;
    const r = await page.screencast({ path: tmp, ffmpegPath: FF, fps: 30 });
    const t0 = Date.now();
    await fn();
    await r.stop();
    renameSync(tmp, `${clips}/${name}.webm`);
    console.log('🎬', name, ((Date.now() - t0) / 1000).toFixed(1), 'sn');
  };

  await page.goto('http://localhost:8088/', { waitUntil: 'networkidle0' });
  await sleep(1200);
  await click('YENİ KARİYER');
  await click('Hemen başla');
  await sleep(1200);
  const BASE = await page.evaluate((K) => localStorage.getItem(K), KEY);
  // Kutlama ekranı: aynı dövüşçü, farklı organizasyon kemerleri
  const CASES = [
    ['cfc', 'cfc', 'kemer'], ['tkl', 'tkl', 'kemer'],
    ['m-oktagon', 'oktagon', 'kemer'], ['m-pfl', 'pfl', 'kemer'], ['m-one', 'one', 'kemer'], ['m-mvp', 'mvp', 'kemer'],
    ['ucc', 'ufc', 'kemer'], ['savunma', 'ufc', 'savunma'], ['cift', 'ufc', 'cift'],
  ];
  for (const [name, org, tur] of CASES) {
    if (!want(name)) continue;
    await page.evaluate((K, B, org, tur) => {
      const s = JSON.parse(B);
      const sik = s.fighter.siklet;
      const ust = sik === 'welter' ? 'orta' : 'welter';
      s.phase = 'kutlama';
      s.stage = ['cfc', 'oktagon', 'tkl'].includes(org) ? 'bolgesel' : 'ufc';
      s.kemerler = [{ org, siklet: sik, hafta: 1, yas: 26, savunma: tur === 'savunma' ? 3 : 0, aktif: true }];
      if (tur === 'cift') s.kemerler.push({ org, siklet: ust, hafta: 2, yas: 27, savunma: 0, aktif: true });
      s.kutlama = { tur, org, siklet: tur === 'cift' ? ust : sik, sayi: tur === 'cift' ? 2 : 1 };
      s.rekor = { ...s.rekor, g: 22, m: 2, b: 0 };
      s.fighter.yas = 27;
      localStorage.setItem(K, JSON.stringify(s));
    }, KEY, BASE, org, tur);
    await page.reload({ waitUntil: 'networkidle0' });
    await sleep(800);
    await rec(name, async () => {
      await click('DEVAM ET');
      await sleep(name.startsWith('m-') ? 2600 : 4600);
    });
  }
  await browser.close();
}

// ---------------- 2) Kurgu ----------------
const TX = {
  tr: {
    cfc: ['İLK KEMERİN', 'Bölge liginde adını duyur'],
    tkl: ['TÜRKİYE KAFES LİGİ', 'Türkiye’nin şampiyonu ol'],
    montaj: ['HER LİGİN KENDİ KEMERİ', 'Hepsini topla'],
    ucc: ['DÜNYANIN ZİRVESİ', 'UCC şampiyonluk kemeri'],
    savunma: ['KEMERİNİ KORU', 'Savunma üstüne savunma'],
    cift: ['DOUBLE CHAMP', 'İki sıklet, iki kemer'],
    end: ['ŞİMDİ ÜCRETSİZ', 'App Store ve Google Play'],
  },
}[lang];
const SCENES = [
  { name: 'cfc', sn: 3.8, from: 0.5 },
  { name: 'tkl', sn: 3.4, from: 0.9 },
  { name: 'montaj', sn: 4.4, from: 0, src: 'montaj.mp4' },
  { name: 'ucc', sn: 3.8, from: 0.9 },
  { name: 'savunma', sn: 3.2, from: 0.9 },
  { name: 'cift', sn: 4.2, from: 0.9 },
];
// Montaj: dört organizasyonun kemeri art arda (her biri 1.1 sn)
{
  const M = ['m-oktagon', 'm-pfl', 'm-one', 'm-mvp'];
  const inp = M.flatMap((m) => ['-ss', '1.3', '-t', '1.1', '-i', `${clips}/${m}.webm`]);
  const f = M.map((_, j) => `[${j}:v]fps=30,scale=540:960,setsar=1,setpts=PTS-STARTPTS[v${j}]`).join(';') + ';' + M.map((_, j) => `[v${j}]`).join('') + `concat=n=${M.length}:v=1:a=0[o]`;
  execFileSync(FF, ['-y', '-v', 'error', ...inp, '-filter_complex', f, '-map', '[o]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', `${clips}/montaj.tmp.mp4`]);
  renameSync(`${clips}/montaj.tmp.mp4`, `${clips}/montaj.mp4`);
}
const W = 1080, H = 1920, FPS = 30;
const b64 = (p) => readFileSync(p).toString('base64');
const gf = (f) => b64(`${root}/node_modules/@expo-google-fonts/${f}`);
const FONTS = `@font-face{font-family:Os;src:url(data:font/ttf;base64,${gf('oswald/700Bold/Oswald_700Bold.ttf')})}
@font-face{font-family:InB;src:url(data:font/ttf;base64,${gf('inter/800ExtraBold/Inter_800ExtraBold.ttf')})}`;
const ICON = b64(`${root}/assets/splash-icon.png`);
const PH = { x: 150, y: 470, w: 780, h: 1387 }; // telefon ekranı (540×960 oranı)
const bg = (inner, live = false) => `<html lang="${lang}"><head><style>${FONTS}*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;position:relative;background:radial-gradient(70% 38% at 50% 10%,rgba(244,192,78,.32) 0%,rgba(0,0,0,0) 70%),radial-gradient(120% 60% at 50% 110%,#3a0d12 0%,rgba(0,0,0,0) 60%),linear-gradient(180deg,#141012 0%,#0a0809 100%)}
.cage{position:absolute;inset:0;opacity:.07;background-image:linear-gradient(45deg,#fff 2px,transparent 2px),linear-gradient(-45deg,#fff 2px,transparent 2px);background-size:60px 60px}
.beam{position:absolute;top:-10%;width:320px;height:70%;background:linear-gradient(180deg,rgba(255,240,210,.16),rgba(255,240,210,0));filter:blur(18px)}
.tag{font-family:InB;font-size:44px;letter-spacing:6px;color:#f4c04e;text-align:center}
.cap{font-family:Os;font-size:96px;line-height:1.04;color:#fff;text-transform:uppercase;transform:skewX(-7deg);text-align:center;text-shadow:0 6px 30px rgba(0,0,0,.6)}
.frame{position:absolute;left:${PH.x - 14}px;top:${PH.y - 14}px;width:${PH.w + 28}px;height:${PH.h + 28}px;border-radius:66px;background:linear-gradient(145deg,#3a3437,#0d0b0c);box-shadow:0 0 0 3px rgba(244,192,78,.45),0 40px 140px rgba(0,0,0,.7)}
.hole{position:absolute;left:${PH.x}px;top:${PH.y}px;width:${PH.w}px;height:${PH.h}px;border-radius:54px;background:#000}
</style></head><body><div class="cage"></div><div class="beam" style="left:60px;transform:rotate(14deg)"></div><div class="beam" style="right:60px;transform:rotate(-14deg)"></div>${inner}</body></html>`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const g = await browser.newPage();
await g.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
const png = async (html, path, transparent = false) => {
  await g.setContent(html);
  await sleep(200);
  await g.screenshot({ path, omitBackground: transparent });
};
// Yuvarlak köşe maskesi (telefon ekranı)
await png(`<html><body style="margin:0;background:transparent"><div style="width:${PH.w}px;height:${PH.h}px;border-radius:54px;background:#fff"></div></body></html>`, `${parts}/mask-full.png`, true);
execFileSync(FF, ['-y', '-v', 'error', '-i', `${parts}/mask-full.png`, '-vf', `crop=${PH.w}:${PH.h}:0:0,format=gray`, `${parts}/mask.png`]);

const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS)];
const done = (tmp, fin) => renameSync(tmp, fin);

const HOOK = 0; // açılış kartı yok: video doğrudan ilk kemerle başlar

// Sahneler: zemin (başlık + çerçeve) + kayıt (yuvarlak köşeli) ; başlık girişte aşağıdan kayar
let i = 0;
for (const sc of SCENES) {
  i++;
  const [tag, cap] = TX[sc.name];
  await png(bg(`<div class="frame"></div><div class="hole"></div>`), `${parts}/${sc.name}-bg.png`);
  await png(`<html lang="${lang}"><head><style>${FONTS}*{margin:0}body{width:${W}px;height:${H}px;background:transparent}
.tag{font-family:InB;font-size:44px;letter-spacing:6px;color:#f4c04e;text-align:center}
.cap{font-family:Os;font-size:${[...cap].length > 30 ? 84 : 96}px;line-height:1.04;color:#fff;text-transform:uppercase;transform:skewX(-7deg);text-align:center;text-shadow:0 6px 30px rgba(0,0,0,.6)}</style></head>
<body><div style="position:absolute;left:50px;right:50px;top:90px;height:330px;display:flex;flex-direction:column;justify-content:center;gap:18px"><div class="tag">${tag}</div><div class="cap">${cap}</div></div></body></html>`, `${parts}/${sc.name}-cap.png`, true);
  const tmp = `${parts}/${String(i).padStart(2, '0')}-${sc.name}.tmp.mp4`;
  execFileSync(FF, ['-y', '-v', 'error',
    '-loop', '1', '-framerate', String(FPS), '-i', `${parts}/${sc.name}-bg.png`,
    '-ss', String(sc.from), '-i', `${clips}/${sc.src ?? sc.name + '.webm'}`,
    '-loop', '1', '-framerate', String(FPS), '-i', `${parts}/mask.png`,
    '-loop', '1', '-framerate', String(FPS), '-i', `${parts}/${sc.name}-cap.png`,
    '-filter_complex',
    `[1:v]fps=${FPS},scale=${PH.w}:${PH.h}:flags=lanczos,format=rgba[v];[2:v]format=gray[m];[v][m]alphamerge[vm];` +
    `[0:v][vm]overlay=${PH.x}:${PH.y}:shortest=1[a];` +
    `[3:v]format=rgba,fade=t=in:st=0:d=0.35:alpha=1[c];[a][c]overlay=x=0:y='if(lt(t,0.35),60*(1-t/0.35),0)'[b];` +
    `[b]fade=t=in:st=0:d=0.18,fade=t=out:st=${(sc.sn - 0.18).toFixed(2)}:d=0.18,format=yuv420p[o]`,
    '-map', '[o]', '-t', String(sc.sn), ...enc, tmp]);
  done(tmp, tmp.replace('.tmp.mp4', '.mp4'));
  console.log('🎞️', sc.name);
}

// Kapanış (3 sn)
await png(bg(`<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:36px">
<img src="data:image/png;base64,${ICON}" style="width:260px;filter:drop-shadow(0 16px 50px rgba(230,57,70,.6))"/>
<div style="font-family:Os;font-size:200px;color:#ff3b4a;letter-spacing:24px;transform:skewX(-8deg);line-height:1">YOL</div>
<div class="cap" style="font-size:70px">${TX.end[0]}</div>
<div class="tag" style="font-size:46px;letter-spacing:3px;color:#fff;opacity:.85">${TX.end[1]}</div></div>`), `${parts}/end.png`);
const END = 3.2;
execFileSync(FF, ['-y', '-v', 'error', '-loop', '1', '-framerate', String(FPS), '-t', String(END), '-i', `${parts}/end.png`,
  '-vf', `format=yuv420p,fade=t=in:st=0:d=0.25`, ...enc, `${parts}/99-end.tmp.mp4`]);
done(`${parts}/99-end.tmp.mp4`, `${parts}/99-end.mp4`);
await browser.close();

// Birleştir (yeniden kodlamadan) + müzik ve geçiş efektleri
const list = [...(HOOK ? ['00-hook'] : []), ...SCENES.map((s, j) => `${String(j + 1).padStart(2, '0')}-${s.name}`), '99-end'].map((n) => `file '${parts}/${n}.mp4'`).join('\n');
writeFileSync(`${parts}/list.txt`, list);
execFileSync(FF, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `${parts}/list.txt`, '-c', 'copy', `${parts}/video.mp4`]);
const total = HOOK + SCENES.reduce((a, s) => a + s.sn, 0) + END;
const cuts = HOOK ? [0, HOOK] : [0];
SCENES.reduce((a, s) => { cuts.push(a + s.sn); return a + s.sn; }, HOOK);
const snd = (n) => `${root}/assets/sounds/${n}.wav`;
const fx = cuts.map((c, j) => `[${j + 2}:a]adelay=${Math.round(c * 1000)}|${Math.round(c * 1000)},volume=0.8[f${j}]`).join(';');
const fxIn = cuts.flatMap((_, j) => ['-i', snd(j === 0 ? 'slam' : j === cuts.length - 1 ? 'bell' : 'whoosh')]);
const fin = `${out}/YOL-kemer-${lang}.mp4`;
execFileSync(FF, ['-y', '-v', 'error', '-i', `${parts}/video.mp4`, '-stream_loop', '-1', '-i', snd('giris_epik'), ...fxIn,
  '-filter_complex', `[1:a]volume=0.75,afade=t=in:st=0:d=0.3,afade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2[m];${fx};[m]${cuts.map((_, j) => `[f${j}]`).join('')}amix=inputs=${cuts.length + 1}:normalize=0,alimiter=limit=0.95[a]`,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', total.toFixed(2), '-movflags', '+faststart', `${fin}.tmp.mp4`]);
renameSync(`${fin}.tmp.mp4`, fin);
console.log('✅', fin, total.toFixed(1), 'sn');
rmSync(`${parts}/video.mp4`, { force: true });
