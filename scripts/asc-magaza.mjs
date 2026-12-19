// App Store sayfasını bir sonraki sürüm için hazırlar (derleme bağlamaz, incelemeye göndermez):
// 1) MAGAZA_SURUM (örn. 1.3.25) sürümünü bulur ya da oluşturur (düzenlenebilir durumda olmalı)
// 2) Her dilde ad + alt başlık (uygulama bilgisi), açıklama, anahtar kelimeler, tanıtım metni (store/appstore.json + listing.json)
// 3) 6,9" iPhone ekran görüntüleri: store/graphics-ios/<dil>/NN-*.png ile değiştirilir
// 4) Uygulama önizleme videosu (IPHONE_67, 886×1920): store/video/onizleme/onizleme-<dil>.mp4 (yoksa onizleme-en.mp4)
// Kullanım (GitHub Actions): MAGAZA_SURUM=1.3.25 node scripts/asc-magaza.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createSign, createHash } from 'node:crypto';

const eas = JSON.parse(readFileSync('eas.json', 'utf8')).submit.production.ios;
const APP = eas.ascAppId;
const VERSION = process.env.MAGAZA_SURUM;
if (!VERSION) throw new Error('MAGAZA_SURUM gerekli');
const ISLER = (process.env.MAGAZA_ISLER || 'metin,gorsel,video').split(',');
const KEY = readFileSync(eas.ascApiKeyPath, 'utf8');
const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: eas.ascApiKeyId, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: eas.ascApiKeyIssuerId, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' }));
  const sig = createSign('SHA256').update(`${head}.${body}`).sign({ key: KEY, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64u(sig)}`;
}
async function api(method, path, data) {
  let r;
  for (let n = 1; ; n++) {
    try {
      r = await fetch('https://api.appstoreconnect.apple.com' + path, {
        method,
        headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
        body: data ? JSON.stringify({ data }) : undefined,
        signal: AbortSignal.timeout(60000),
      });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      break;
    } catch (err) {
      if (n >= 6) throw err;
      console.log(`  bağlantı hatası (${err.message}), ${n}. yeniden deneme…`);
      await new Promise((res) => setTimeout(res, 5000 * n));
    }
  }
  const txt = await r.text();
  if (!r.ok) throw Object.assign(new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 1500)}`), { status: r.status });
  return txt ? JSON.parse(txt) : {};
}
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const md5 = (b) => createHash('md5').update(b).digest('hex');
async function putFile(ops, buf, ad) {
  for (const op of ops) {
    const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error(`${ad} yüklenemedi: ${r.status}`);
  }
}

const AS = JSON.parse(readFileSync('store/appstore.json', 'utf8'));
const PLAY = JSON.parse(readFileSync('store/listing.json', 'utf8'));
const SITE = 'https://mma-five-psi.vercel.app';
const EULA = '\n\nTerms of Use (EULA): https://www.apple.com/legal/internet-services/itunes/dev/stdeula/\nPrivacy: ' + SITE + '/gizlilik.html';
const noEmoji = (t) => t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').split('\n').map((l) => l.trim()).join('\n');
const SHOT_DIR = { tr: 'tr', 'en-US': 'en', 'es-ES': 'es', 'pt-BR': 'pt', ru: 'ru', pl: 'pl', it: 'it', id: 'id', ja: 'ja', 'ar-SA': 'ar', 'de-DE': 'de', 'fr-FR': 'fr', 'en-GB': 'en', 'es-MX': 'es' };
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];

console.log(`Uygulama ${APP} · mağaza sayfası ${VERSION} için hazırlanıyor · ${ISLER.join(', ')}`);
const vers = (await api('GET', `/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=10`)).data;
for (const v of vers.slice(0, 3)) console.log(' ·', v.attributes.versionString, v.attributes.appStoreState);
let ver = vers.find((v) => v.attributes.versionString === VERSION);
if (ver && !EDITABLE.includes(ver.attributes.appStoreState)) throw new Error(`${VERSION} düzenlenemez durumda: ${ver.attributes.appStoreState}`);
if (!ver) {
  const open = vers.find((v) => EDITABLE.includes(v.attributes.appStoreState));
  if (open) {
    console.log(`Düzenlenebilir ${open.attributes.versionString} sürümü ${VERSION} yapılıyor`);
    await api('PATCH', `/v1/appStoreVersions/${open.id}`, { type: 'appStoreVersions', id: open.id, attributes: { versionString: VERSION } });
    ver = open;
  } else {
    console.log(`Yeni App Store sürümü oluşturuluyor: ${VERSION}`);
    ver = (await api('POST', '/v1/appStoreVersions', { type: 'appStoreVersions', attributes: { platform: 'IOS', versionString: VERSION }, relationships: { app: { data: { type: 'apps', id: APP } } } })).data;
    await sleep(5000);
  }
}
const VID = ver.id;

// Uygulama bilgisi (ad, alt başlık): düzenlenebilir appInfo
const infos = (await api('GET', `/v1/apps/${APP}/appInfos`)).data;
const info = infos.find((i) => EDITABLE.includes(i.attributes.appStoreState ?? i.attributes.state)) ?? infos[0];
const infoLocs = (await api('GET', `/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`)).data;
let vlocs = (await api('GET', `/v1/appStoreVersions/${VID}/appStoreVersionLocalizations?limit=50`)).data;

for (const [loc, a] of Object.entries(AS)) {
  const p = PLAY[a.listing];
  if (!p) continue;
  let vl = vlocs.find((x) => x.attributes.locale === loc);
  if (ISLER.includes('metin')) {
    const il = infoLocs.find((x) => x.attributes.locale === loc);
    try {
      if (il) await api('PATCH', `/v1/appInfoLocalizations/${il.id}`, { type: 'appInfoLocalizations', id: il.id, attributes: { name: a.name, subtitle: a.subtitle } });
    } catch (e) {
      console.log(` ! ${loc} ad/alt başlık: ${e.message.slice(0, 300)}`);
    }
    let desc = noEmoji(p.full);
    if (desc.length + EULA.length <= 4000) desc += EULA;
    const attrs = { description: desc, keywords: a.keywords, promotionalText: a.promo, supportUrl: SITE, marketingUrl: 'https://ozsstudio.dev/mma-game' };
    if (!vl) {
      vl = (await api('POST', '/v1/appStoreVersionLocalizations', { type: 'appStoreVersionLocalizations', attributes: { locale: loc, ...attrs }, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: VID } } } })).data;
      vlocs.push(vl);
    } else await api('PATCH', `/v1/appStoreVersionLocalizations/${vl.id}`, { type: 'appStoreVersionLocalizations', id: vl.id, attributes: attrs });
    console.log(` ✓ ${loc}: ad, alt başlık (${a.subtitle}), açıklama, anahtar kelimeler, tanıtım metni`);
  }
  if (!vl) continue;
  if (ISLER.includes('gorsel')) {
    const dir = `store/graphics-ios/${SHOT_DIR[loc] ?? loc}`;
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d\d-.*\.png$/.test(f)).sort().slice(0, 10) : [];
    if (files.length) {
      const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${vl.id}/appScreenshotSets?include=appScreenshots`)).data;
      let set = sets.find((x) => x.attributes.screenshotDisplayType === 'APP_IPHONE_67');
      if (set) for (const s of set.relationships?.appScreenshots?.data ?? []) await api('DELETE', `/v1/appScreenshots/${s.id}`);
      else set = (await api('POST', '/v1/appScreenshotSets', { type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_67' }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: vl.id } } } })).data;
      for (const f of files) {
        const buf = readFileSync(`${dir}/${f}`);
        const shot = (await api('POST', '/v1/appScreenshots', { type: 'appScreenshots', attributes: { fileName: f, fileSize: buf.length }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } })).data;
        await putFile(shot.attributes.uploadOperations, buf, f);
        await api('PATCH', `/v1/appScreenshots/${shot.id}`, { type: 'appScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: md5(buf) } });
      }
      console.log(`   ✓ ${loc}: ${files.length} ekran görüntüsü`);
    }
  }
  if (ISLER.includes('video')) {
    const kisa = SHOT_DIR[loc] ?? loc;
    const file = [`store/video/onizleme/onizleme-${kisa}.mp4`, 'store/video/onizleme/onizleme-en.mp4'].find(existsSync);
    if (!file) continue;
    const buf = readFileSync(file);
    const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${vl.id}/appPreviewSets?include=appPreviews`)).data;
    let set = sets.find((x) => x.attributes.previewType === 'IPHONE_67');
    if (set) for (const s of set.relationships?.appPreviews?.data ?? []) await api('DELETE', `/v1/appPreviews/${s.id}`);
    else set = (await api('POST', '/v1/appPreviewSets', { type: 'appPreviewSets', attributes: { previewType: 'IPHONE_67' }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: vl.id } } } })).data;
    const pv = (await api('POST', '/v1/appPreviews', { type: 'appPreviews', attributes: { fileName: file.split('/').pop(), fileSize: buf.length, mimeType: 'video/mp4', previewFrameTimeCode: process.env.KAPAK || '00:00:03:00' }, relationships: { appPreviewSet: { data: { type: 'appPreviewSets', id: set.id } } } })).data;
    await putFile(pv.attributes.uploadOperations, buf, file);
    await api('PATCH', `/v1/appPreviews/${pv.id}`, { type: 'appPreviews', id: pv.id, attributes: { uploaded: true, sourceFileChecksum: md5(buf) } });
    console.log(`   ✓ ${loc}: önizleme videosu (${file.split('/').pop()}, ${(buf.length / 1e6).toFixed(1)} MB)`);
  }
}

// Önizlemelerin Apple'da işlenmesini bekle ve durumunu yaz
if (ISLER.includes('video')) {
  for (let i = 0; i < 20; i++) {
    await sleep(30_000);
    const st = [];
    for (const vl of vlocs) {
      const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${vl.id}/appPreviewSets?include=appPreviews`)).data;
      for (const p of (await Promise.all(sets.flatMap((s) => (s.relationships?.appPreviews?.data ?? []).map((x) => api('GET', `/v1/appPreviews/${x.id}`))))).map((r) => r.data)) st.push(`${vl.attributes.locale}:${p.attributes.assetDeliveryState?.state}`);
    }
    console.log('önizleme durumu', st.join(' '));
    if (st.every((s) => /COMPLETE/.test(s)) || st.some((s) => /FAILED/.test(s))) {
      if (st.some((s) => /FAILED/.test(s))) {
        for (const vl of vlocs) {
          const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${vl.id}/appPreviewSets?include=appPreviews`)).data;
          for (const s of sets) for (const x of s.relationships?.appPreviews?.data ?? []) { const d = (await api('GET', `/v1/appPreviews/${x.id}`)).data; if (/FAILED/.test(d.attributes.assetDeliveryState?.state)) console.log(' !', vl.attributes.locale, JSON.stringify(d.attributes.assetDeliveryState?.errors)); }
          break;
        }
        process.exitCode = 1;
      }
      break;
    }
  }
}
console.log(`Bitti: ${VERSION} sayfası hazır. Derleme bağlanıp incelemeye gönderilince yayına girer.`);
