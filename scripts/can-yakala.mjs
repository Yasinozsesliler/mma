// HD oyun kaydı: sanal zamanla kare kare (her kare 1/30 sn ilerletilir), 4x piksel yoğunluğunda ekran görüntüsü.
// Gerçek zamanlı ekran akışından çok daha keskin; yakınlaştırılan sahneler için.
// Çalıştırma: CHROME=... node scripts/hd-yakala.mjs <ffmpeg> <menajer.json> <spor-mac.json>   (önce: npx serve dist -s -l 8088)
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const puppeteer = require('puppeteer-core');
const [FF, K0, KAMP, YY, MAC, SADECE = ''] = process.argv.slice(2);
const root = fileURLToPath(new URL('..', import.meta.url));
const OUT = '/home/claude/work/can-oyun';
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ZAMAN = () => {
  const oP = performance.now.bind(performance), oD = Date.now, oST = window.setTimeout.bind(window), oSI = window.setInterval.bind(window), oRAF = window.requestAnimationFrame.bind(window);
  let F = 1, rb = oP(), vb = rb;
  const v = () => vb + (oP() - rb) / F;
  const d0 = oD() - oP();
  window.__oyunSaati = v;
  window.__hizAyarla = (f) => { vb = v(); rb = oP(); F = f; };
  performance.now = v;
  Date.now = () => Math.round(d0 + v());
  window.setTimeout = (fn, ms = 0, ...a) => oST(fn, (ms || 0) * F, ...a);
  window.setInterval = (fn, ms = 0, ...a) => oSI(fn, (ms || 0) * F, ...a);
  window.requestAnimationFrame = (cb) => oRAF(() => cb(v()));
};

const browser = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox'] });
let page;
const open = async ({ kariyer, menajer }) => {
  const ctx = await browser.createBrowserContext();
  page = await ctx.newPage();
  await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 4, isMobile: true, hasTouch: true });
  await page.setBypassServiceWorker(true);
  await page.evaluateOnNewDocument(ZAMAN);
  if (process.env.TOHUM) await page.evaluateOnNewDocument((sd) => { let a = sd >>> 0; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, +process.env.TOHUM);
  await page.evaluateOnNewDocument((K, M) => {
    if (sessionStorage.getItem('hazir')) return;
    sessionStorage.setItem('hazir', '1');
    localStorage.clear();
    localStorage.setItem('yol_dil', 'tr');
    localStorage.setItem('yol_ipucu', '0');
    localStorage.setItem('yol_ses', '0');
    localStorage.setItem('yol_spiker', '0');
    localStorage.setItem('yol_gorunum_tanitim', '1');
    localStorage.setItem('yol_satinalim', JSON.stringify(['paket_altin', 'hakem_modu', 'antrenor_modu', 'menajer_modu', 'patron_modu', 'paket_efsane']));
    if (K) localStorage.setItem('yol_kariyer_v1', K);
    if (M) localStorage.setItem('yol_menajer', M);
  }, kariyer ?? null, menajer ?? null);
  await page.goto('http://localhost:8088/', { waitUntil: 'networkidle0' });
  await sleep(1500);
};
const body = async () => { try { return await page.$eval('body', (b) => b.innerText); } catch { return ''; } };
const tapRe = async (re, ms = 900) => {
  const b = await page.evaluate((src) => {
    const r = new RegExp(src, 'iu');
    const el = [...document.querySelectorAll('[tabindex="0"]')].filter((e) => r.test(e.innerText) && e.getBoundingClientRect().width > 0).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0];
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const q = el.getBoundingClientRect();
    return { x: q.x + q.width / 2, y: q.y + q.height / 2 };
  }, re);
  if (!b) return false;
  await sleep(150);
  await page.mouse.click(b.x, b.y);
  await sleep(ms);
  return true;
};
// Zaman genişletme: oyunun saati (performance.now, Date.now, setTimeout/Interval, requestAnimationFrame, CSS animasyonları)
// window.__F kat yavaşlatılır. Yavaş akan oyundan art arda 4x ekran görüntüsü alınır; her karenin oyun saati kaydedilir,
// sonra 30 fps'e oturtulur. Böylece gerçek zamanlı akış kaydından çok daha keskin ve akıcı kayıt çıkar.
const yavasla = async (f) => {
  await page.evaluate((f) => window.__hizAyarla(f), f);
  const c = await page.createCDPSession();
  await c.send('Animation.enable');
  await c.send('Animation.setPlaybackRate', { playbackRate: 1 / f });
};
/** sure sn (oyun saati) boyunca kayıt; clip (css px) verilirse sadece o bölge; sonra 30 fps karelere oturtur */
const hdKayit = async (ad, sure, { clip, F = 8, kontrol } = {}) => {
  const dir = `${OUT}/${ad}`;
  const ham = `${dir}-ham`;
  for (const d of [dir, ham]) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
  await yavasla(F);
  const t0 = await page.evaluate(() => window.__oyunSaati());
  const list = [];
  for (let i = 0; ; i++) {
    const t = (await page.evaluate(() => window.__oyunSaati())) - t0;
    const f = `${ham}/${String(i).padStart(5, '0')}.jpg`;
    await page.screenshot({ path: f, type: 'jpeg', quality: 93, ...(clip ? { clip } : {}) });
    list.push([t / 1000, f]);
    if (kontrol && i % 3 === 2 && (await kontrol())) break;
    if (t / 1000 > sure) break;
  }
  await yavasla(1);
  // 30 fps: her kare için en yakın (önceki) görüntü
  let j = 0;
  for (let k = 0; k < Math.round(sure * 30); k++) {
    const tk = k / 30;
    while (j + 1 < list.length && list[j + 1][0] <= tk) j++;
    copyFileSync(list[j][1], `${dir}/${String(k + 1).padStart(5, '0')}.jpg`);
  }
  console.log('✓', ad, `${list.length} görüntü → ${Math.round(sure * 30)} kare`);
};
const tam = (ad) => page.screenshot({ path: `${OUT}/${ad}.jpg`, type: 'jpeg', quality: 94 });


const hedef = SADECE ? SADECE.split(',') : ['hub', 'kamp', 'yuzyuze', 'mac', 'kemer'];
const kariyereGir = async () => { for (const re of ['^\\S*\\s*DEVAM ET', 'KARİYER MODU']) if (await tapRe(re, 1800)) return; };
const yaz = (f, s) => writeFileSync(`${OUT}/${f}`, s);
if (hedef.includes('hub')) {
  await open({});
  await tapRe('YENİ KARİYER', 1500);
  const ins = await page.$$('input'); await ins[0].type('Can'); await ins[1].type('Demir');
  await tapRe('HEMEN BAŞLA', 2200);
  await tam('hub-ipucu');
  await tapRe('^ANLADIM$', 900);
  await tam('hub');
}
if (hedef.includes('kamp')) { await open({ kariyer: readFileSync(KAMP, 'utf8') }); await kariyereGir(); await sleep(1500); await tam('kamp'); }
if (hedef.includes('yuzyuze')) {
  await open({ kariyer: readFileSync(YY, 'utf8') }); await kariyereGir(); await sleep(800);
  await tapRe('^ANLADIM$', 700);
  await tam('yuzyuze-sec');
  await tapRe('ALIN ALINA VER', 100);
  await hdKayit('yuzyuze', 5);
  await tam('yuzyuze-son');
}
if (hedef.includes('mac')) {
  await open({ kariyer: readFileSync(MAC, 'utf8') }); await kariyereGir(); await sleep(800);
  await tapRe('TAHMİN YAPMADAN GEÇ', 1000);
  await tapRe('^ANLADIM$', 700);
  await tapRe('KAFESE YÜRÜ', 100);
  if (hedef.includes('giris')) await hdKayit('giris', 9); else await sleep(9000);
  for (let i = 0; i < 8; i++) { if (!/Geçmek için dokun/.test(await body())) break; await page.mouse.click(270, 920); await sleep(1200); }
  await tapRe('^ANLADIM$', 700);
  await tapRe('TAKTİK İZLE', 700);
  await tam('mac-oncesi');
  await tapRe(process.env.TAKTIK1 || 'TAKEDOWN DENE', 100);
  const CL = { clip: { x: 0, y: 95, width: 540, height: 350 } };
  const karar = async (t) => {
    if (!/KRİTİK AN|KARAR ANI|RAUNT İÇİN PLAN/.test(t)) { karar.son = 0; return false; }
    if (karar.kayitta) { await yavasla(1); await sleep(900); t = await body(); }
    const r = await karar0(t);
    if (karar.kayitta) { await sleep(400); await yavasla(8); }
    return r;
  };
  const karar0 = async (t) => {
    if (/KRİTİK AN/.test(t)) { const iyi = /SARSILDI|boşluk|yakaladın|panikte|açık verdi/i.test(t); const ok = await tapRe(iyi ? 'BİTİRMEYE GİT|SIK, BİTİR|KARŞILIK VER' : 'CLİNCH’E YAPIŞ|GERİ ÇEKİL|POZİSYONU KORU|SAVUN', 100); if (!ok) await tapRe('BİTİR|YAPIŞ|KORU|ÇEKİL|VER!', 100); return true; }
    if (/KARAR ANI/.test(t)) { await tapRe(process.env.KARARSEC || '^2\\s', 100); return true; }
    if (/RAUNT İÇİN PLAN/.test(t) && !/KRİTİK AN|KARAR ANI/.test(t) && !karar.son) { karar.son = 1; karar.r = (karar.r || 0) + 1; await tapRe((process.env.TAKTIKLER || 'KONTRA BEKLE,TAKEDOWN DENE').split(',')[(karar.r - 1) % 2], 100); return true; }
    if (!/RAUNT İÇİN PLAN/.test(t)) karar.son = 0;
    return false;
  };
  const bitti = (t) => /MAÇ BİTTİ|KAZANAN:/.test(t);
  if (process.env.DENE) {
    for (let i = 0; i < 3000; i++) { const t = await body(); if (bitti(t)) break; if (await karar(t)) console.log('karar', (t.match(/KRİTİK AN[^\\n]*\\n[^\\n]*|KARAR ANI/) || [''])[0].replace(/\\n/g, ' ').slice(0, 90)); await sleep(120); }
    await sleep(1500); await tam('dene-son'); const t = await body(); yaz('dene.txt', t); console.log('SONUC', (t.match(/KAZANAN: \S+/) || ['?'])[0], (t.match(/(KO|TKO|SUB|KARAR)[^\n]{0,20}/) || [''])[0]);
  } else for (let k = 1; k <= 16; k++) {
    let son = false; karar.kayitta = true;
    await hdKayit(`mac${k}`, 4, { ...CL, kontrol: async () => { const t = await body(); if (bitti(t)) { son = true; return false; } return karar(t); } });
    await tam(`mac${k}-tam`);
    const t = await body();
    yaz(`mac${k}.txt`, t);
    if (bitti(t) || son) { if (!bitti(t)) { await hdKayit(`mac${k + 1}`, 4, CL); } break; }
    await karar(t);
  }
  await sleep(1500);
  await tam('mac-son');
  yaz('mac-son.txt', await body());
}
if (hedef.includes('kemer')) {
  await open({ kariyer: readFileSync(MAC, 'utf8') });
  await page.evaluate(() => {
    const key = 'yol_kariyer_v1';
    const s = JSON.parse(localStorage.getItem(key));
    s.stage = 'ufc';
    s.contract = { org: 'ufc', kalan: 4, ucret: 250000, bonus: 250000, munhasir: true };
    s.phase = 'kutlama';
    s.pending = {};
    s.kutlama = { tur: 'kemer', org: 'ufc', siklet: s.fighter.siklet };
    s.kemerler = [...(s.kemerler ?? []), { org: 'ufc', siklet: s.fighter.siklet, savunma: 0, hafta: s.hafta, yas: 24, aktif: true }];
    s.rekor = { ...s.rekor, g: 14, m: 0, b: 0, ko: 9, sub: 3, karar: 2 };
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(900);
  await kariyereGir();
  await sleep(1500);
  await tam('kemer');
}
await browser.close();
