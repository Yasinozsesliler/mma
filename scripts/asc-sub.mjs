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
const S = JSON.parse(readFileSync(process.argv[2], 'utf8'));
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
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 1200)}`);
  return txt ? JSON.parse(txt) : {};
}
async function all(path) {
  const out = [];
  let next = path;
  while (next) {
    const r = await api('GET', next);
    out.push(...r.data);
    next = r.links?.next ? r.links.next.replace(HOST, '') : null;
  }
  return out;
}
const rel = (type, id) => ({ data: { type, id } });
const LOCS = ['tr', 'en-US', 'en-GB'];
const locOf = (l) => (l === 'tr' ? 'tr' : 'en');

// 1) Grup
let group = (await all(`/v1/apps/${APP}/subscriptionGroups?limit=50`)).find((g) => g.attributes.referenceName === S.group);
if (group) console.log(`Grup var: ${S.group}`);
else {
  group = (await api('POST', '/v1/subscriptionGroups', { data: { type: 'subscriptionGroups', attributes: { referenceName: S.group }, relationships: { app: rel('apps', APP) } } })).data;
  console.log(`✓ Grup oluşturuldu: ${S.group}`);
}
const GL = await all(`/v1/subscriptionGroups/${group.id}/subscriptionGroupLocalizations?limit=50`);
for (const [locale, name] of Object.entries(S.groupName)) {
  if (GL.some((l) => l.attributes.locale === locale)) continue;
  try {
    await api('POST', '/v1/subscriptionGroupLocalizations', { data: { type: 'subscriptionGroupLocalizations', attributes: { locale, name }, relationships: { subscriptionGroup: rel('subscriptionGroups', group.id) } } });
    console.log(`  ✓ grup adı ${locale}: ${name}`);
  } catch (e) {
    console.log(`  ! grup adı ${locale}: ${String(e.message).slice(0, 200)}`);
  }
}

const territories = (await all('/v1/territories?limit=200')).map((t) => ({ type: 'territories', id: t.id }));

for (const P of S.plans) {
  console.log(`\n=== ${P.productId}`);
  try {
    let sub = (await all(`/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`)).find((x) => x.attributes.productId === P.productId);
    if (sub) console.log(`Ürün var (${sub.attributes.state})`);
    else {
      sub = (
        await api('POST', '/v1/subscriptions', {
          data: {
            type: 'subscriptions',
            attributes: { name: P.ref, productId: P.productId, subscriptionPeriod: P.period, groupLevel: P.level, reviewNote: S.reviewNote, familySharable: false },
            relationships: { group: rel('subscriptionGroups', group.id) },
          },
        })
      ).data;
      console.log('✓ Ürün oluşturuldu');
    }
    const ID = sub.id;
    const SUB = rel('subscriptions', ID);

    // Diller
    const locs = await all(`/v1/subscriptions/${ID}/subscriptionLocalizations?limit=50`);
    for (const locale of LOCS) {
      const [name, description] = P.yerel[locOf(locale)];
      const ex = locs.find((l) => l.attributes.locale === locale);
      try {
        if (ex) await api('PATCH', `/v1/subscriptionLocalizations/${ex.id}`, { data: { type: 'subscriptionLocalizations', id: ex.id, attributes: { name, description } } });
        else await api('POST', '/v1/subscriptionLocalizations', { data: { type: 'subscriptionLocalizations', attributes: { locale, name, description }, relationships: { subscription: SUB } } });
        console.log(`  ✓ ${locale}: ${name}`);
      } catch (e) {
        console.log(`  ! ${locale}: ${String(e.message).slice(0, 200)}`);
      }
    }

    // Satış ülkeleri
    let hasAvail = false;
    try {
      hasAvail = !!(await api('GET', `/v1/subscriptions/${ID}/subscriptionAvailability`)).data;
    } catch {}
    if (!hasAvail) {
      await api('POST', '/v1/subscriptionAvailabilities', { data: { type: 'subscriptionAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { subscription: SUB, availableTerritories: { data: territories } } } });
      console.log(`✓ ${territories.length} ülkede satışta`);
    } else console.log('Satış ülkeleri zaten ayarlı');

    // Fiyat noktası + ülke eşdeğerleri
    const usaPoints = await all(`/v1/subscriptions/${ID}/pricePoints?filter[territory]=USA&include=territory&limit=200`);
    const pointFor = (usd) => usaPoints.find((p) => Number(p.attributes.customerPrice) === Number(usd));
    const equal = async (pt) => [pt, ...(await all(`/v1/subscriptionPricePoints/${pt.id}/equalizations?include=territory&limit=200`))];
    const terrOf = (pt) => pt.relationships?.territory?.data?.id ?? JSON.parse(Buffer.from(pt.id, 'base64url').toString()).t;

    const existing = await all(`/v1/subscriptions/${ID}/prices?limit=200`);
    if (existing.length > 0) console.log(`Fiyat zaten ayarlı (${existing.length} ülke)`);
    else {
      const pt = pointFor(P.usd);
      if (!pt) throw new Error(`ABD'de ${P.usd} $ fiyat noktası yok`);
      const pts = await equal(pt);
      let ok = 0;
      for (const p of pts) {
        try {
          await api('POST', '/v1/subscriptionPrices', {
            data: { type: 'subscriptionPrices', attributes: { startDate: null, preserveCurrentPrice: false }, relationships: { subscription: SUB, subscriptionPricePoint: rel('subscriptionPricePoints', p.id), territory: rel('territories', terrOf(p)) } },
          });
          ok++;
        } catch (e) {
          console.log(`  ! fiyat ${terrOf(p)}: ${String(e.message).slice(0, 160)}`);
        }
      }
      console.log(`✓ Fiyat ${P.usd} $: ${ok}/${pts.length} ülke`);
    }

    // Tanıtım teklifi
    if (P.introUsd) {
      const ex = await all(`/v1/subscriptions/${ID}/introductoryOffers?limit=200`);
      if (ex.length > 0) console.log(`Tanıtım teklifi zaten var (${ex.length} ülke)`);
      else {
        const pt = pointFor(P.introUsd);
        if (!pt) throw new Error(`ABD'de ${P.introUsd} $ tanıtım fiyat noktası yok`);
        const pts = await equal(pt);
        let ok = 0;
        for (const p of pts) {
          try {
            await api('POST', '/v1/subscriptionIntroductoryOffers', {
              data: {
                type: 'subscriptionIntroductoryOffers',
                attributes: { duration: P.period, offerMode: 'PAY_AS_YOU_GO', numberOfPeriods: 1, startDate: null, endDate: null },
                relationships: { subscription: SUB, territory: rel('territories', terrOf(p)), subscriptionPricePoint: rel('subscriptionPricePoints', p.id) },
              },
            });
            ok++;
          } catch (e) {
            console.log(`  ! teklif ${terrOf(p)}: ${String(e.message).slice(0, 160)}`);
          }
        }
        console.log(`✓ Tanıtım teklifi (ilk dönem ${P.introUsd} $): ${ok}/${pts.length} ülke`);
      }
    }

    // İnceleme ekran görüntüsü
    let hasShot = false;
    try {
      const sh = await api('GET', `/v1/subscriptions/${ID}/appStoreReviewScreenshot`);
      const st = sh.data?.attributes?.assetDeliveryState?.state;
      if (sh.data && st === 'FAILED') await api('DELETE', `/v1/subscriptionAppStoreReviewScreenshots/${sh.data.id}`);
      else hasShot = !!sh.data;
    } catch {}
    if (!hasShot) {
      const buf = readFileSync(S.screenshot);
      const shot = (
        await api('POST', '/v1/subscriptionAppStoreReviewScreenshots', {
          data: { type: 'subscriptionAppStoreReviewScreenshots', attributes: { fileName: S.screenshot.split('/').pop(), fileSize: buf.length }, relationships: { subscription: SUB } },
        })
      ).data;
      for (const op of shot.attributes.uploadOperations) {
        const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
        if (!r.ok) throw new Error(`Ekran görüntüsü yüklenemedi: ${r.status}`);
      }
      await api('PATCH', `/v1/subscriptionAppStoreReviewScreenshots/${shot.id}`, {
        data: { type: 'subscriptionAppStoreReviewScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(buf).digest('hex') } },
      });
      console.log('✓ İnceleme ekran görüntüsü yüklendi');
    } else console.log('İnceleme ekran görüntüsü zaten var');

    console.log(`Durum: ${(await api('GET', `/v1/subscriptions/${ID}`)).data.attributes.state}`);
  } catch (e) {
    console.log('! ' + String(e.message).slice(0, 600));
    process.exitCode = 1;
  }
}
