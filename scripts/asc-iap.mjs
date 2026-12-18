// App Store Connect'te uygulama içi ürün oluşturur ya da tamamlar (GitHub Actions'ta, asc-iap iş akışında çalışır).
// Kullanım: node scripts/asc-iap.mjs store/iap/<ürün>.json
// Yaptıkları (her adım varsa atlanır, tekrar çalıştırmak güvenli):
//  1) Ürünü oluşturur (tür, referans adı, inceleme notu)
//  2) Her dilde görünen ad ve açıklama
//  3) Fiyat: ABD taban fiyatı (ör. 0,99 $); diğer ülkeler Apple'ın otomatik kur karşılığı (her ülkede aynı fiyat ilkesi)
//  4) Bütün ülkelerde satış
//  5) İnceleme ekran görüntüsü
// Ürün "Gönderilmeye hazır" durumunda kalır; bir sonraki sürümle birlikte incelemeye girer (SUBMIT=1 ile hemen gönderilir).
import { createHash, createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const eas = JSON.parse(readFileSync('eas.json', 'utf8')).submit.production.ios;
const APP = eas.ascAppId;
const KEY = readFileSync(eas.ascApiKeyPath, 'utf8');
const FILES = process.argv.slice(2);
const SUBMIT = process.env.SUBMIT === '1';
/** FIYAT=1: ürünün fiyatı zaten ayarlıysa da dosyadaki fiyatla değiştirilir */
const FIYAT = process.env.FIYAT === '1';

const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: eas.ascApiKeyId, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: eas.ascApiKeyIssuerId, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' }));
  const sig = createSign('SHA256').update(`${head}.${body}`).sign({ key: KEY, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}

/** body: tam gövde ({ data, included }) */
async function api(method, path, body) {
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
      console.log(`  bağlantı hatası (${err.cause?.code ?? err.name}), ${n}. yeniden deneme…`);
      await new Promise((res) => setTimeout(res, 5000 * n));
    }
  }
  const txt = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 1500)}`);
  return txt ? JSON.parse(txt) : {};
}
const rel = (type, id) => ({ data: { type, id } });

async function one(P) {
// 1) Ürün
  let iap = (await api('GET', `/v1/apps/${APP}/inAppPurchasesV2?filter[productId]=${P.productId}&limit=5`)).data[0];
  if (iap) console.log(`Ürün zaten var: ${P.productId} (${iap.attributes.state})`);
  else {
    iap = (
      await api('POST', '/v2/inAppPurchases', {
        data: {
          type: 'inAppPurchases',
          attributes: { name: P.referenceName, productId: P.productId, inAppPurchaseType: P.type, reviewNote: P.reviewNote, familySharable: false },
          relationships: { app: rel('apps', APP) },
        },
      })
    ).data;
    console.log(`✓ Ürün oluşturuldu: ${P.productId}`);
  }
  const ID = iap.id;
  const IAP = rel('inAppPurchases', ID);
  
  // 2) Diller
  const locs = (await api('GET', `/v2/inAppPurchases/${ID}/inAppPurchaseLocalizations?limit=50`)).data;
  for (const [locale, [name, description]] of Object.entries(P.yerel)) {
    const ex = locs.find((l) => l.attributes.locale === locale);
    try {
      if (ex) await api('PATCH', `/v1/inAppPurchaseLocalizations/${ex.id}`, { data: { type: 'inAppPurchaseLocalizations', id: ex.id, attributes: { name, description } } });
      else await api('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: IAP } } });
      console.log(`  ✓ ${locale}: ${name}`);
    } catch (e) {
      console.log(`  ! ${locale}: ${String(e.message).slice(0, 200)}`);
    }
  }
  
  // 3) Fiyat (ABD tabanı; diğer ülkeler otomatik). P.tr verilirse Türkiye'ye elle TL fiyatı (ör. "39.99").
  let hasPrice = false;
  try {
    const ps = await api('GET', `/v2/inAppPurchases/${ID}/iapPriceSchedule?include=manualPrices&limit[manualPrices]=5`);
    hasPrice = (ps.data?.relationships?.manualPrices?.data ?? []).length > 0;
  } catch {}
  if (hasPrice && !FIYAT) console.log('Fiyat zaten ayarlı');
  else {
    const findPoint = async (terr, price) => {
      let next = `/v2/inAppPurchases/${ID}/pricePoints?filter[territory]=${terr}&limit=200`;
      while (next) {
        const r = await api('GET', next);
        const pt = r.data.find((p) => Number(p.attributes.customerPrice) === Number(price));
        if (pt) return pt;
        next = r.links?.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : null;
      }
      return null;
    };
    const point = await findPoint('USA', P.usd);
    if (!point) throw new Error(`ABD'de ${P.usd} $ fiyat noktası bulunamadı`);
    const prices = [{ type: 'inAppPurchasePrices', id: '${price1}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: rel('inAppPurchasePricePoints', point.id) } }];
    if (P.tr) {
      const trp = await findPoint('TUR', P.tr);
      if (trp) prices.push({ type: 'inAppPurchasePrices', id: '${price2}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: rel('inAppPurchasePricePoints', trp.id) } });
      else console.log(`  ! Türkiye'de ${P.tr} TL fiyat noktası yok, Apple'ın kur karşılığı kalır`);
    }
    await api('POST', '/v1/inAppPurchasePriceSchedules', {
      data: {
        type: 'inAppPurchasePriceSchedules',
        relationships: { inAppPurchase: IAP, baseTerritory: rel('territories', 'USA'), manualPrices: { data: prices.map((x) => ({ type: x.type, id: x.id })) } },
      },
      included: prices,
    });
    console.log(`✓ Fiyat: ${P.usd} $ (ABD tabanı)${prices.length > 1 ? ` + Türkiye ${P.tr} TL` : ''}, diğer ülkeler otomatik`);
  }
  
  // 4) Bütün ülkelerde satış
  let hasAvail = false;
  try {
    const av = await api('GET', `/v2/inAppPurchases/${ID}/inAppPurchaseAvailability`);
    hasAvail = !!av.data;
  } catch {}
  if (hasAvail) console.log('Satış ülkeleri zaten ayarlı');
  else {
    const terr = [];
    let next = '/v1/territories?limit=200';
    while (next) {
      const r = await api('GET', next);
      terr.push(...r.data.map((t) => ({ type: 'territories', id: t.id })));
      next = r.links?.next ? r.links.next.replace('https://api.appstoreconnect.apple.com', '') : null;
    }
    await api('POST', '/v1/inAppPurchaseAvailabilities', {
      data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: IAP, availableTerritories: { data: terr } } },
    });
    console.log(`✓ ${terr.length} ülkede satışta`);
  }
  
  // 5) İnceleme ekran görüntüsü
  let hasShot = false;
  try {
    const sh = await api('GET', `/v2/inAppPurchases/${ID}/appStoreReviewScreenshot`);
    const st = sh.data?.attributes?.assetDeliveryState?.state;
    console.log(`  inceleme görseli: ${st ?? 'yok'} ${JSON.stringify(sh.data?.attributes?.assetDeliveryState?.errors ?? [])}`);
    if (sh.data && (st === 'FAILED' || process.env.YENI_GORSEL === '1')) {
      await api('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${sh.data.id}`);
      console.log('  eski görsel silindi');
    } else hasShot = !!sh.data;
  } catch {}
  if (hasShot) console.log('İnceleme ekran görüntüsü zaten var');
  else {
    const buf = readFileSync(P.screenshot);
    const name = P.screenshot.split('/').pop();
    const shot = (
      await api('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', {
        data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName: name, fileSize: buf.length }, relationships: { inAppPurchaseV2: IAP } },
      })
    ).data;
    for (const op of shot.attributes.uploadOperations) {
      const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
      if (!r.ok) throw new Error(`Ekran görüntüsü yüklenemedi: ${r.status}`);
    }
    await api('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${shot.id}`, {
      data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(buf).digest('hex') } },
    });
    console.log('✓ İnceleme ekran görüntüsü yüklendi');
  }
  
  const st = (await api('GET', `/v2/inAppPurchases/${ID}`)).data.attributes.state;
  console.log(`Durum: ${st}`);
  if (SUBMIT && (st === 'READY_TO_SUBMIT' || st === 'DEVELOPER_REJECTED')) {
    await api('POST', '/v1/inAppPurchaseSubmissions', { data: { type: 'inAppPurchaseSubmissions', relationships: { inAppPurchaseV2: IAP } } });
    console.log('✅ İncelemeye gönderildi');
  } else console.log(`✅ ${P.productId} hazır (bir sonraki sürümle incelemeye girer)`);
  
}
for (const f of FILES) {
  console.log(`\n=== ${f}`);
  try {
    await one(JSON.parse(readFileSync(f, 'utf8')));
  } catch (e) {
    console.log('! ' + String(e.message).slice(0, 600));
    process.exitCode = 1;
  }
}
