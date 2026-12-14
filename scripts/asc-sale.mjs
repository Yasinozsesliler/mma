// App Store Connect'te süreli indirim: ürünlerin ABD taban fiyatına geçici bir fiyat ekler (bitişte eski fiyata kendisi döner).
// Kullanım: ORAN=0.7 BAS=2026-12-14 BIT=2027-01-01 DRY=1 node scripts/asc-sale.mjs urun1 urun2 ...
// Diğer ülkeler Apple'ın otomatik kur karşılığını izler (her ülkede aynı fiyat ilkesi).
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const eas = JSON.parse(readFileSync('eas.json', 'utf8')).submit.production.ios;
const APP = eas.ascAppId;
const KEY = readFileSync(eas.ascApiKeyPath, 'utf8');
const IDS = process.argv.slice(2);
const ORAN = Number(process.env.ORAN || '0.7');
const BAS = process.env.BAS;
const BIT = process.env.BIT;
const DRY = process.env.DRY === '1';
const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: eas.ascApiKeyId, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: eas.ascApiKeyIssuerId, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' }));
  const sig = createSign('SHA256').update(`${head}.${body}`).sign({ key: KEY, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}
async function api(method, path, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path.replace('https://api.appstoreconnect.apple.com', ''), {
    method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 1200)}`);
  return txt ? JSON.parse(txt) : {};
}
const rel = (type, id) => ({ data: { type, id } });

async function one(pid) {
  const iap = (await api('GET', `/v1/apps/${APP}/inAppPurchasesV2?filter[productId]=${pid}&limit=5`)).data[0];
  if (!iap) { console.log(`- ${pid}: App Store'da yok, atlandı`); return; }
  const ID = iap.id;
  const mp = await api('GET', `/v1/inAppPurchasePriceSchedules/${ID}/manualPrices?include=inAppPurchasePricePoint,territory&limit=50`);
  const pts = Object.fromEntries((mp.included || []).filter((x) => x.type === 'inAppPurchasePricePoints').map((x) => [x.id, x]));
  const usa = mp.data.filter((p) => p.relationships?.territory?.data?.id === 'USA');
  const desc = usa.map((p) => `${pts[p.relationships.inAppPurchasePricePoint.data.id]?.attributes.customerPrice}$ [${p.attributes.startDate ?? '…'} → ${p.attributes.endDate ?? '…'}]`).join(', ');
  if (usa.some((p) => p.attributes.endDate === BIT)) { console.log(`= ${pid} (${iap.attributes.state}): indirim zaten var: ${desc}`); return; }
  const base = usa.find((p) => !p.attributes.endDate) || usa[0];
  if (!base) { console.log(`! ${pid}: ABD fiyatı yok`); return; }
  const basePt = base.relationships.inAppPurchasePricePoint.data.id;
  const cur = Number(pts[basePt].attributes.customerPrice);
  const want = cur * ORAN;
  let best = null;
  let next = `/v2/inAppPurchases/${ID}/pricePoints?filter[territory]=USA&limit=200`;
  while (next) {
    const r = await api('GET', next);
    for (const p of r.data) { const v = Number(p.attributes.customerPrice); if (v > 0 && (!best || Math.abs(v - want) < Math.abs(Number(best.attributes.customerPrice) - want))) best = p; }
    next = r.links?.next || null;
  }
  const sale = Number(best.attributes.customerPrice);
  console.log(`${DRY ? '?' : '→'} ${pid} (${iap.attributes.state}): ${cur}$ → ${sale}$ (%${Math.round((1 - sale / cur) * 100)}) ${BAS}…${BIT}  [şimdiki: ${desc}]`);
  if (DRY) return;
  const P = (id, pt, s, e) => ({ type: 'inAppPurchasePrices', id, attributes: { startDate: s, endDate: e }, relationships: { inAppPurchasePricePoint: rel('inAppPurchasePricePoints', pt), territory: rel('territories', 'USA') } });
  const inc = [P('${p1}', basePt, null, BAS), P('${p2}', best.id, BAS, BIT), P('${p3}', basePt, BIT, null)];
  await api('POST', '/v1/inAppPurchasePriceSchedules', {
    data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: rel('inAppPurchases', ID), baseTerritory: rel('territories', 'USA'), manualPrices: { data: inc.map((x) => ({ type: x.type, id: x.id })) } } },
    included: inc,
  });
  console.log(`  ✓ kaydedildi`);
}
for (const id of IDS) {
  try { await one(id); } catch (e) { console.log(`! ${id}: ${String(e.message).slice(0, 900)}`); process.exitCode = 1; }
}
