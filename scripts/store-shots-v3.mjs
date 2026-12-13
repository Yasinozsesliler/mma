// Mağaza görselleri v3 (1.3.8): canlı dövüş aksiyon kareleri (ayakta isabet, yerde üstte), kemer, telefon, kartlı menü,
// ringde canlı Muay Thai, Gençlik Yolu, Patron Modu, Efsane Yolları, Hakem Modu. iPhone oranında (390×844 @3x), seçilen dilde.
// Önce: CI=1 npm run build:web ; npx serve dist -s -l 8088
// Çalıştırma: CHROME_PATH=... node scripts/store-shots-v3.mjs <dil> [yalnız=ad1,ad2]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const lang = process.argv[2] ?? 'tr';
const ONLY = process.argv[3] ? new Set(process.argv[3].split(',')) : null;
const want = (n) => !ONLY || ONLY.has(n);
const URL_ = 'http://localhost:8088/';
const root = fileURLToPath(new URL('..', import.meta.url));
const raw = `${root}/store/graphics-ios/${lang}/ham`;
mkdirSync(raw, { recursive: true });
const tmp = `${root}/store/.v3-${lang}`;
mkdirSync(tmp, { recursive: true });

const dictFile = `${root}/src/i18n/${lang}.ts`;
const D = lang !== 'tr' && existsSync(dictFile) ? JSON.parse('{' + readFileSync(dictFile, 'utf8').split('\n').filter((l) => l.startsWith('  "')).map((l) => l.trim().replace(/,$/, '')).join(',') + '}') : {};
const t = (k) => D[k] ?? k;
const LOC = { tr: 'tr', en: 'en', es: 'es', pt: 'pt', ru: 'ru', pl: 'pl', it: 'it', id: 'id', ja: 'ja', ar: 'ar' }[lang];
const up = (s) => s.toLocaleUpperCase(LOC);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
let page;
const PURCH = ['paket_altin', 'paket_efsane', 'sampiyon_paketi', 'hakem_modu', 'antrenor_modu', 'menajer_modu', 'patron_modu'];
const open = async (kariyer = null) => {
  if (page) await page.browserContext().close().catch(() => undefined);
  const ctx = await browser.createBrowserContext();
  page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.setBypassServiceWorker(true);
  await page.evaluateOnNewDocument((l, K, P) => {
    if (sessionStorage.getItem('hazir')) return;
    sessionStorage.setItem('hazir', '1');
    localStorage.clear();
    localStorage.setItem('yol_dil', l);
    localStorage.setItem('yol_ipucu', '0');
    localStorage.setItem('yol_ses', '0');
    localStorage.setItem('yol_spiker', '0');
    localStorage.setItem('yol_gorunum_tanitim', '1');
    localStorage.setItem('yol_canli_rehber', '1');
    localStorage.setItem('yol_satinalim', JSON.stringify(P));
    localStorage.setItem('yol_kozmetik', JSON.stringify({ equip: { sort: 'sort_altin', eldiven: 'eld_altin', cerceve: 'cer_altin', kemer: 'kem_altin', giris: 'gir_epik' }, acik: ['sort_gece', 'eld_siyah', 'gir_rock'], yeni: [] }));
    if (K) localStorage.setItem('yol_kariyer_v1', K);
  }, lang, kariyer, PURCH);
  await page.goto(URL_, { waitUntil: 'networkidle0' });
  await sleep(1500);
};
const retry = async (f, empty) => { for (let i = 0; i < 20; i++) { try { return await f(); } catch { await sleep(300); } } return empty; };
const buttons = () => retry(() => page.$$eval('[tabindex="0"]', (els) => els.map((e) => e.innerText.trim())), []);
const body = () => retry(() => page.$eval('body', (b) => b.innerText), '');
// Metni içeren en kısa düğmeye dokun
const click = async (k, raw_ = false) => {
  const w = up(raw_ ? k : t(k));
  const b = await buttons();
  const idx = b.map((x, i) => [up(x), i]).filter(([x]) => x.includes(w)).sort((a, c) => a[0].length - c[0].length)[0]?.[1];
  if (idx == null) return false;
  const h = (await page.$$('[tabindex="0"]'))[idx];
  if (!h) return false;
  await h.click().catch(() => undefined);
  await sleep(500);
  return true;
};
const pre = (k) => t(k).split('{0}')[0].replace(/[(·\s]+$/, '');
const shot = async (name) => { await sleep(250); await page.screenshot({ path: `${raw}/${name}.png` }); console.log('📸', lang, name); };
// Canlı düğmeler: etikete göre konum (dokunuş, mouse down/up)
const livePos = () => page.evaluate(() => {
  const o = [];
  for (const e of document.querySelectorAll('[tabindex="0"]')) {
    const r = e.getBoundingClientRect();
    if (r.width > 0 && r.y > 400) o.push({ t: e.innerText.trim(), x: r.x + r.width / 2, y: r.y + r.height / 2 });
  }
  return o;
});
const press = async (label) => {
  const L = up(t(label));
  const e = (await livePos()).find((b) => up(b.t).split('\n').some((l) => l.trim() === L));
  if (!e) return false;
  await page.mouse.move(e.x, e.y);
  await page.mouse.down();
  await sleep(40);
  await page.mouse.up();
  return true;
};
const hasText = async (k) => up(await body()).includes(up(t(k)));

// ---------- 1-2) Canlı dövüş: Günün Dövüşü (UCC unvan maçı, 5 raunt) ----------
if (want('canli-vurus') || want('canli-yer')) {
  await open();
  await click('Günün Dövüşü');
  await click('Ayakta kal, vuruşla boz');
  for (let i = 0; i < 30 && !(await press('JAB')); i++) { await click('Baskı kur'); await sleep(400); }
  await sleep(1800);
  // İsabet yazısı çıkınca çek (önce tekme); olmazsa ilk tekme karesi yedek olarak kalır
  let got = false;
  let spare = null;
  for (let k = 0; k < 30 && !got && want('canli-vurus'); k++) {
    const key = k % 3 === 2 ? 'TEKME' : k % 3 === 1 ? 'DİREKT' : 'JAB';
    if (!(await press(key))) break;
    for (let j = 0; j < 6; j++) {
      await sleep(70);
      const txt = up(await body());
      if ((key === 'TEKME' || k > 14) && txt.includes(up(t('İSABET!')))) { await page.screenshot({ path: `${raw}/canli-vurus.png` }); got = true; console.log('📸', lang, 'canli-vurus'); break; }
      if (key === 'TEKME' && !spare && j === 1) spare = await page.screenshot();
    }
    await sleep(250);
  }
  if (!got && spare && want('canli-vurus')) { writeFileSync(`${raw}/canli-vurus.png`, spare); got = true; console.log('📸', lang, 'canli-vurus (yedek)'); }
  if (!got && want('canli-vurus')) await shot('canli-vurus');
  if (want('canli-yer')) {
    // Raundun sonunu bekle, ikinci raunt: güreş planı, yere indir, üstte pozisyon
    let yer = false;
    for (let i = 0; i < 260 && !yer; i++) {
      const b = await buttons();
      const live = b.some((x) => up(x).split('\n').some((l) => l.trim() === up(t('JAB'))));
      const top = b.some((x) => up(x).split('\n').some((l) => l.trim() === up(t('KONTROL')))) && b.some((x) => up(x).split('\n').some((l) => l.trim() === up(t('SUB'))));
      if (top) {
        await press('YUMRUK');
        await sleep(160);
        await page.screenshot({ path: `${raw}/canli-yer.png` });
        console.log('📸', lang, 'canli-yer');
        yer = true;
        break;
      }
      if (live) { await press('İNDİR'); await sleep(350); continue; }
      if (await click('Takedown dene')) continue;
      if (await click('ATLA')) continue;
      await sleep(250);
    }
    if (!yer) console.log('  ! canli-yer bulunamadı');
  }
}

// ---------- 3) Zengin kariyer: menü, telefon, kemer ----------
const rich = (s) => {
  const R = ['Diego Alvarez', 'Timur Bekov', 'Jake Morrison', 'Luka Novak', 'Rafael Costa', 'Sean Doyle', 'Arman Petrosyan', 'Marcus Pruitt', 'Dmitri Volkov', 'Caio Moraes', 'Tyler Boone', 'Wei Li', 'Kenji Mori', 'Ivan Sorokin', 'Brody Stroud', 'Luan Farias'];
  const Y = ['KO', 'TKO', 'SUB', 'UD', 'KO', 'SD', 'TKO', 'UD'];
  const orgs = ['amator', 'amator', 'amator', 'cfc', 'cfc', 'cfc', 'cfc', 'pfl', 'pfl', 'pfl', 'pfl', 'pfl', 'ufc', 'ufc', 'ufc', 'ufc'];
  s.gecmis = orgs.map((org, i) => ({ rakip: R[i], rakipId: 'r' + i, org, sonuc: i === 4 || i === 9 ? 'M' : 'G', yontem: Y[i % Y.length], raunt: 1 + (i % 3), yas: 21 + Math.floor(i / 3) })).reverse();
  s.stage = 'ufc';
  s.phase = 'hub';
  s.pending = {};
  s.contract = { org: 'ufc', kalan: 3, ucret: 250000, bonus: 250000, munhasir: true };
  s.rank = 0;
  s.populerlik = 74;
  s.seri = 6;
  s.para = 2850000;
  s.amator = { g: 3, m: 0, b: 0 };
  s.rekor = { ...s.rekor, g: 25, m: 2, b: 0, ko: 12, sub: 6, karar: 7 };
  s.fighter.yas = 27;
  s.kemerler = [{ org: 'ufc', siklet: s.fighter.siklet, hafta: s.hafta, yas: 27, savunma: 2, aktif: true }];
  s.ipuclari = ['hub', 'gelisim', 'rakip', 'kamp', 'plan', 'yuzyuze', 'dovus', 'macSonrasi'];
  s.basarimlar = (s.basarimlar ?? []).concat(['ilk', 'pro', 'ilkko', 'seri3', 'seri5', 'kemer1']);
  return s;
};
let RICH = null;
if (want('menu') || want('telefon') || want('kemer') || want('genclik') || want('lig-ring')) {
  await open();
  await click('YENİ KARİYER');
  await click('Hemen başla');
  await sleep(1200);
  const base = await page.evaluate(() => localStorage.getItem('yol_kariyer_v1'));
  RICH = JSON.stringify(rich(JSON.parse(base)));
  writeFileSync(`${tmp}/kariyer.json`, RICH);
}
if (want('menu')) {
  await open(RICH);
  await shot('menu');
}
if (want('telefon')) {
  await open(RICH);
  await click('DEVAM ET');
  await sleep(1200);
  await click('Hayat');
  await sleep(500);
  await click('Telefon');
  await sleep(1600);
  await shot('telefon');
}
if (want('kemer')) {
  const s = JSON.parse(RICH);
  s.phase = 'kutlama';
  s.kutlama = { tur: 'kemer', org: 'ufc', siklet: s.fighter.siklet };
  await open(JSON.stringify(s));
  await click('DEVAM ET');
  await sleep(1800);
  await shot('kemer');
}

// ---------- 4) Gençlik Yolu ve ringde canlı Muay Thai (motor kayıtları) ----------
if (want('genclik') || want('lig-ring')) {
  execFileSync('npx', ['tsx', 'scripts/store-saves.ts', `${tmp}/kariyer.json`, tmp], { cwd: root, stdio: 'inherit' });
}
if (want('genclik')) {
  await open(readFileSync(`${tmp}/genclik.json`, 'utf8'));
  await click('DEVAM ET');
  await sleep(1500);
  await shot('genclik');
}
if (want('lig-ring')) {
  await open(readFileSync(`${tmp}/spor-mac.json`, 'utf8'));
  await click('DEVAM ET');
  await sleep(1500);
  // Ringe çık: maç öncesi büyük düğme
  for (let i = 0; i < 6 && !(await press('JAB')); i++) {
    const b = await buttons();
    const big = b.map((x, j) => [x, j]).filter(([x]) => x.length > 0 && x.length < 40).pop();
    if (!(await click('Ringe çık')) && !(await click('RİNGE ÇIK'))) await page.mouse.click(195, 738);
    await sleep(1500);
    if (big == null) break;
  }
  // Wai Kru / taktik ekranı geçilirse canlı raunt
  for (let i = 0; i < 20 && !(await press('JAB')); i++) {
    if (await click('Baskı kur')) { await sleep(900); continue; }
    const b = await buttons();
    const j = b.findIndex((x) => x.split('\n').length >= 2 && x.length > 20);
    if (j >= 0) await (await page.$$('[tabindex="0"]'))[j].click().catch(() => undefined);
    await sleep(600);
  }
  await sleep(1500);
  let got = false;
  for (let k = 0; k < 20 && !got; k++) {
    await press(k % 2 ? 'TEKME' : 'DİZ');
    await press('DİREKT');
    for (let j = 0; j < 6; j++) {
      await sleep(70);
      if (up(await body()).includes(up(t('İSABET!')))) { await page.screenshot({ path: `${raw}/lig-ring.png` }); got = true; console.log('📸', lang, 'lig-ring'); break; }
    }
    await sleep(250);
  }
  if (!got) await shot('lig-ring');
}

// ---------- 5) Patron Modu girişi ----------
if (want('patron')) {
  await open();
  await click('Kendi organizasyonunu kur');
  await sleep(1200);
  await shot('patron');
}

// ---------- 5b) Menajer Modu girişi ----------
if (want('menajer')) {
  await open();
  await click('Dövüşçü yönet, pazarlık yap');
  await sleep(1200);
  await shot('menajer');
}

// ---------- 6) Efsane Yolları ----------
if (want('efsane')) {
  await open();
  const w = up(t('Efsane Yolları'));
  const b = await buttons();
  const idx = b.map((x, i) => [x, i]).filter(([x]) => up(x).includes(w)).sort((a, c) => a[0].length - c[0].length)[0]?.[1];
  if (idx != null) await (await page.$$('[tabindex="0"]'))[idx].click();
  await sleep(1200);
  await shot('efsane');
}

// ---------- 7) Hakem Modu: karar anı ----------
if (want('hakem')) {
  await open();
  await click('Hakem Modu');
  await sleep(800);
  const inputs = await page.$$('input');
  if (inputs[0]) await inputs[0].type('Deniz');
  if (inputs[1]) await inputs[1].type('Kaya');
  if (!(await click(pre('Ücretsiz dene ({0} maç)'), true))) await click('Hakemliğe başla');
  await sleep(900);
  const takeOffer = async () => {
    const b = await buttons();
    const i = b.findIndex((x) => /\$\s?\d/.test(x));
    if (i >= 0) await (await page.$$('[tabindex="0"]'))[i].click();
    await sleep(1200);
  };
  await takeOffer();
  let ok = false;
  for (let i = 0; i < 600 && !ok; i++) {
    if (await hasText('KARAR ANI')) { await sleep(900); await shot('hakem'); ok = true; break; }
    const b = await buttons();
    const card = b.findIndex((x) => /^10-9/.test(x.trim()));
    if (card >= 0) { await (await page.$$('[tabindex="0"]'))[card].click(); await sleep(300); continue; }
    if (await click('Maçı bitir')) { await sleep(900); continue; }
    if (b.some((x) => /\$\s?\d/.test(x)) && !b.some((x) => up(x).includes(up(t('Hızlı geç'))))) { await takeOffer(); continue; }
    if (!(await click('Hızlı geç'))) await sleep(300);
  }
}
await browser.close();
