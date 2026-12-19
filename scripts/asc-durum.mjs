// App Store Connect'te otomatik yenilenen abonelik grubunu ve planlarını oluşturur ya da tamamlar (asc-sub iş akışı).
// Kullanım: node scripts/asc-sub.mjs store/sub/yol_kulup.json
// Her adım varsa atlanır; tekrar çalıştırmak güvenlidir:
//  1) Abonelik grubu + grup adı (dillerde)
//  2) Her plan: ürün (süre, seviye, inceleme notu), dillerde ad/açıklama, bütün ülkelerde satış
//  3) Fiyat: ABD fiyat noktası + Apple'ın bütün ülkeler için eşdeğerleri
//  4) Tanıtım teklifi (introUsd): ilk dönem indirimli (PAY_AS_YOU_GO, 1 dönem), bütün ülkelerde
//  5) İnceleme ekran görüntüsü
// İlk abonelik Apple incelemesine bir uygulama sürümüyle birlikte girer (asc-submit).
import { createHash, createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const eas = JSON.parse(readFileSync('eas.json', 'utf8')).submit.production.ios;
const APP = eas.ascAppId;
const KEY = readFileSync(eas.ascApiKeyPath, 'utf8');

const HOST = 'https://api.appstoreconnect.apple.com';

const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: eas.ascApiKeyId, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: eas.ascApiKeyIssuerId, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' }));
  const sig = createSign('SHA256').update(`${head}.${body}`).sign({ key: KEY, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}
async function api(method, path, body) {
  let r;
  for (let n = 1; ; n++) {
    try {
      r = await fetch(HOST + path, {
        method,
        headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(60000),
      });
      if (r.status === 429 || r.status >= 500) throw Object.assign(new Error('retry'), { cause: { code: r.status } });
      break;
    } catch (err) {
      if (n >= 6) throw err;
      await new Promise((res) => setTimeout(res, 5000 * n));
    }
  }
  const txt = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 3000)}`);
  return txt ? JSON.parse(txt) : {};
}
async function all(path) {
  return txt ? JSON.parse(txt) : null;
}
// Salt okuma: sürüm, inceleme gönderimleri, abonelik ve ürün durumları
const v = await api('GET', `/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=3`);
for (const x of v.data) console.log('sürüm', x.attributes.versionString, x.attributes.appStoreState);
const rs = await api('GET', `/v1/reviewSubmissions?filter[app]=${APP}&limit=5`);
for (const x of rs.data) console.log('reviewSubmission', x.id, x.attributes.state, x.attributes.submittedDate);
const g = await api('GET', `/v1/apps/${APP}/subscriptionGroups?include=subscriptions&limit=10`);
for (const s of g.included ?? []) console.log('abonelik', s.attributes.productId, s.attributes.state);
const iaps = await api('GET', `/v1/apps/${APP}/inAppPurchasesV2?limit=50`);
for (const p of iaps.data) console.log('iap', p.attributes.productId, p.attributes.state);
// Sürüm ayrıntısı: yerelleştirmeler, ekran görüntüsü ve önizleme setleri
for (const x of v.data.slice(0, 2)) {
  const ls = await api('GET', `/v1/appStoreVersions/${x.id}/appStoreVersionLocalizations?limit=50`);
  console.log('sürüm', x.attributes.versionString, 'dil', ls.data.length, ls.data.map((l) => l.attributes.locale).join(','));
  const tr = ls.data.find((l) => l.attributes.locale === 'tr') ?? ls.data[0];
  if (!tr) continue;
  const ss = await api('GET', `/v1/appStoreVersionLocalizations/${tr.id}/appScreenshotSets`);
  console.log('  ekran setleri', ss.data.map((s) => s.attributes.screenshotDisplayType).join(','));
  const ps = await api('GET', `/v1/appStoreVersionLocalizations/${tr.id}/appPreviewSets`);
  console.log('  önizleme setleri', ps.data.map((s) => s.attributes.previewType).join(',') || '(yok)');
  console.log('  anahtar kelime', tr.attributes.keywords);
}
