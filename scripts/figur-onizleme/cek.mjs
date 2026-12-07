// /tmp/figur/index.html sayfasının ekran görüntüsü: node scripts/figur-onizleme/cek.mjs cikti.png [pozlar]
import puppeteer from 'puppeteer-core';
const [out = '/tmp/figur/on.png', pozlar] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] });
const p = await b.newPage();
p.on('pageerror', (e) => console.log('HATA', e.message));
await p.setViewport({ width: 1320, height: 640, deviceScaleFactor: 1 });
if (pozlar) await p.evaluateOnNewDocument((z, t) => { window.POZLAR = z; if (t) window.TENLER = t.split(',').map(Number); }, pozlar, process.argv[4]);
await p.goto('file:///tmp/figur/index.html');
await new Promise((r) => setTimeout(r, 800));
await p.screenshot({ path: out, fullPage: true });
await b.close();
