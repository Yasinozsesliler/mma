// App Store Connect'te bir uygulama içi ürün için ÜCRETSİZ teklif kodu (offer code) oluşturur ve tek kullanımlık kodları üretir.
// Kullanım (GitHub Actions'ta, asc-kod iş akışında): URUN=sampiyon_koleksiyon_v2 ADET=5 node scripts/asc-offer-codes.mjs
// Kodlar günlüğe YAZILMAZ (depo herkese açık): store/kod/genel-anahtar.txt ile şifrelenip kodlar.enc olarak kaydedilir;
// yalnızca özel anahtarın sahibi açabilir.
import { createSign, publicEncrypt, constants, randomBytes, createCipheriv } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const eas = JSON.parse(readFileSync('eas.json', 'utf8')).submit.production.ios;
const APP = eas.ascAppId;
const KEY = readFileSync(eas.ascApiKeyPath, 'utf8');
const URUN = process.env.URUN || 'sampiyon_koleksiyon_v2';
// Apple tek kullanımlık kodları yalnızca belirli adetlerde üretir (en az 500)
const ADET = Math.max(500, Number(process.env.ADET || 500));
const TEKLIF = process.env.TEKLIF || `Hediye ${URUN} ${new Date().toISOString().slice(0, 10)}`;

const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: eas.ascApiKeyId, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: eas.ascApiKeyIssuerId, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' }));
  const sig = createSign('SHA256').update(`${head}.${body}`).sign({ key: KEY, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}
async function api(method, path, body, raw = false) {
  let r;
  for (let n = 1; ; n++) {
    try {
      r = await fetch('https://api.appstoreconnect.apple.com' + path, {
        method,
        headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(60000),
      });
      break;
    } catch (err) {
      if (n >= 6) throw err;
      await new Promise((res) => setTimeout(res, 5000 * n));
    }
  }
  const txt = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 1500)}`);
  return raw ? txt : txt ? JSON.parse(txt) : {};
}

const iap = (await api('GET', `/v1/apps/${APP}/inAppPurchasesV2?filter[productId]=${URUN}&limit=5`)).data[0];
if (!iap) throw new Error('Ürün bulunamadı: ' + URUN);
console.log(`Ürün: ${URUN} (${iap.attributes.state})`);

// Var olan teklif (aynı adla) varsa onu kullan
const liste = await api('GET', `/v2/inAppPurchases/${iap.id}/offerCodes?limit=50`).catch((e) => (console.log('  teklif listesi okunamadı: ' + e.message.slice(0, 200)), { data: [] }));
let offer = liste.data.find((o) => o.attributes?.name === TEKLIF);
if (!offer) {
  // Ürünün satıldığı bütün ülkelerde ücretsiz fiyat noktası
  const terrs = [];
  let next = `/v1/territories?limit=200`;
  while (next) {
    const r = await api('GET', next);
    terrs.push(...r.data.map((t) => t.id));
    next = r.links?.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : null;
  }
  const included = [];
  let bos = 0;
  for (const t of terrs) {
    const pp = await api('GET', `/v2/inAppPurchases/${iap.id}/pricePoints?filter[territory]=${t}&limit=1`).catch(() => null);
    const p = pp?.data?.[0];
    if (!p || Number(p.attributes.customerPrice) !== 0) {
      bos++;
      if (t === 'USA' || t === 'TUR') console.log(`  ${t}: ücretsiz fiyat noktası yok (en düşük ${p?.attributes?.customerPrice})`);
      continue;
    }
    included.push({ type: 'inAppPurchaseOfferPrices', id: `\${p${included.length}}`, relationships: { territory: { data: { type: 'territories', id: t } }, pricePoint: { data: { type: 'inAppPurchasePricePoints', id: p.id } } } });
  }
  console.log(`Ücretsiz fiyat: ${included.length} ülke (${bos} ülkede yok)`);
  if (!included.length) throw new Error('Hiçbir ülkede ücretsiz fiyat noktası bulunamadı');
  offer = (
    await api('POST', '/v1/inAppPurchaseOfferCodes', {
      data: {
        type: 'inAppPurchaseOfferCodes',
        attributes: { name: TEKLIF, customerEligibilities: ['NON_SPENDER', 'ACTIVE_SPENDER', 'CHURNED_SPENDER'] },
        relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: iap.id } }, prices: { data: included.map((x) => ({ type: x.type, id: x.id })) } },
      },
      included,
    })
  ).data;
  console.log(`✓ Teklif oluşturuldu: ${TEKLIF}`);
} else console.log(`Teklif zaten var: ${TEKLIF}`);

// SADECE_OKU=1: yeni kod üretmeden son partinin kodlarını okur
let batch;
if (process.env.SADECE_OKU === '1') {
  const b = (await api('GET', `/v1/inAppPurchaseOfferCodes/${offer.id}/oneTimeUseCodes?limit=50`)).data;
  batch = b.sort((x, y) => String(y.attributes?.createdDate).localeCompare(String(x.attributes?.createdDate)))[0];
  if (!batch) throw new Error('Bu teklifte kod partisi yok');
  console.log(`Var olan parti okunuyor (${batch.attributes?.numberOfCodes} kod, son geçerlilik ${batch.attributes?.expirationDate})`);
} else {
// Tek kullanımlık kodlar: en uzun geçerlilik 6 ay
const exp = new Date();
exp.setMonth(exp.getMonth() + 6);
exp.setDate(exp.getDate() - 1);
batch = (
  await api('POST', '/v1/inAppPurchaseOfferCodeOneTimeUseCodes', {
    data: {
      type: 'inAppPurchaseOfferCodeOneTimeUseCodes',
      attributes: { numberOfCodes: ADET, expirationDate: exp.toISOString().slice(0, 10), environment: 'PRODUCTION' },
      relationships: { offerCode: { data: { type: 'inAppPurchaseOfferCodes', id: offer.id } } },
    },
  })
).data;
console.log(`✓ ${ADET} kod istendi, son geçerlilik ${exp.toISOString().slice(0, 10)}`);
}

// Kodlar birkaç saniye içinde hazırlanır
let csv = '';
for (let n = 0; n < 20 && !csv.trim(); n++) {
  await new Promise((r) => setTimeout(r, 6000));
  csv = await api('GET', `/v1/inAppPurchaseOfferCodeOneTimeUseCodes/${batch.id}/values`, null, true).catch(() => '');
}
if (!csv.trim()) throw new Error('Kodlar henüz hazır değil; App Store Connect › ürün › Teklif kodları bölümünden indirilebilir');
// Karma şifreleme: kodlar rastgele bir AES anahtarıyla, o anahtar da genel anahtarla şifrelenir
const aes = randomBytes(32), iv = randomBytes(12);
const c = createCipheriv('aes-256-gcm', aes, iv);
const govde = Buffer.concat([c.update(Buffer.from(csv.trim())), c.final()]);
const kapali = publicEncrypt({ key: readFileSync('store/kod/genel-anahtar.txt'), oaepHash: 'sha256', padding: constants.RSA_PKCS1_OAEP_PADDING }, aes);
writeFileSync('kodlar.enc', JSON.stringify({ anahtar: kapali.toString('base64'), iv: iv.toString('base64'), etiket: c.getAuthTag().toString('base64'), veri: govde.toString('base64') }));
console.log(`✓ ${csv.trim().split('\n').length} satır şifrelendi (kodlar.enc)`);
// Şifreli çıktı günlüğe de yazılır (yalnızca özel anahtarla açılır)
{
  const s = Buffer.from(readFileSync('kodlar.enc', 'utf8')).toString('base64');
  for (let i = 0; i < s.length; i += 1500) console.log(`SIFRELI_${String(i / 1500).padStart(3, '0')} ${s.slice(i, i + 1500)}`);
}
