// App Store Connect API ile iOS sürümünü incelemeye gönderir (GitHub Actions'ta, ios-submit iş akışında çalışır).
// 1) app.json'daki sürüm için App Store sürümünü bulur ya da oluşturur
// 2) Aynı sürümün TestFlight derlemesi işlenene kadar bekler ve sürüme bağlar
// 3) store/whatsnew-<sürüm>.json'daki "Yenilikler" ve "Tanıtım Metni"ni her dile yazar
// 4) store/appstore.json'da olup App Store'da sayfası olmayan dilleri açar: ad, alt başlık, açıklama, anahtar kelimeler,
//    tanıtım metni ve store/graphics-ios/<dil> altındaki 6,7" ekran görüntüleri (örn. İtalyanca)
// 5) İnceleme gönderimini oluşturup gönderir
// Anahtar bilgileri eas.json'daki submit.production.ios'tan okunur; .p8 dosyası credentials/ altında olmalı.
// DRY_RUN=1 ile hiçbir şey değiştirmeden ne yapacağını yazar.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createSign, createHash } from 'node:crypto';

const eas = JSON.parse(readFileSync('eas.json', 'utf8')).submit.production.ios;
const VERSION = JSON.parse(readFileSync('app.json', 'utf8')).expo.version;
const APP = eas.ascAppId;
const DRY = process.env.DRY_RUN === '1';
const notesPath = `store/whatsnew-${VERSION}.json`;
if (!existsSync(notesPath)) throw new Error(`${notesPath} yok`);
const NOTES = JSON.parse(readFileSync(notesPath, 'utf8'));
// İsteğe bağlı: bu sürüm için gönderilecek en düşük derleme numarası (eski TestFlight derlemesi seçilmesin)
const minPath = `store/min-build-${VERSION}.txt`;
const MIN_BUILD = existsSync(minPath) ? Number(readFileSync(minPath, 'utf8').trim()) : 0;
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
  if (DRY && method !== 'GET') { console.log('[DRY]', method, path, JSON.stringify(data ?? {}).slice(0, 200)); return { data: { id: 'dry' } }; }
  // Apple'ın sunucusuna bağlantı ara sıra zaman aşımına düşüyor: ağ hatasında birkaç kez yeniden dene
  let r;
  for (let n = 1; ; n++) {
    try {
      r = await fetch('https://api.appstoreconnect.apple.com' + path, {
        method,
        headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
        body: data ? JSON.stringify({ data }) : undefined,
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
  if (!r.ok) {
    const e = new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 1500)}`);
    e.status = r.status;
    throw e;
  }
  return txt ? JSON.parse(txt) : {};
}
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const DONE = ['WAITING_FOR_REVIEW', 'IN_REVIEW', 'PENDING_DEVELOPER_RELEASE', 'PENDING_APPLE_RELEASE', 'PROCESSING_FOR_APP_STORE', 'READY_FOR_SALE', 'READY_FOR_DISTRIBUTION'];

console.log(`Uygulama ${APP} · sürüm ${VERSION}${DRY ? ' · DENEME (değişiklik yok)' : ''}`);

// 1) Sürüm
const vers = (await api('GET', `/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).data;
for (const v of vers.slice(0, 5)) console.log(' ·', v.attributes.versionString, v.attributes.appStoreState);
let ver = vers.find((v) => v.attributes.versionString === VERSION);
// İncelemedeki sürümün derlemesi eskiyse (store/min-build-<sürüm>.txt) yeni derleme hazır olunca inceleme geri çekilip derleme değiştirilir
let replace = false;
// store/magaza-yenile.txt "<sürüm> <not>" ise (örn. "1.3.8 r2"): aynı derlemeyle yalnız mağaza sayfası değişti; incelemedeki sürüm geri çekilip yeniden gönderilir
const YFILE = existsSync('store/magaza-yenile.txt') ? readFileSync('store/magaza-yenile.txt', 'utf8').trim() : '';
if (ver && ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(ver.attributes.appStoreState) && YFILE.split(/\s+/)[0] === VERSION && /\s/.test(YFILE)) {
  console.log(`Mağaza sayfası değişti (${YFILE}): inceleme geri çekilip yeniden gönderilecek`);
  replace = true;
}
if (ver && ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(ver.attributes.appStoreState) && MIN_BUILD) {
  const cur = (await api('GET', `/v1/appStoreVersions/${ver.id}/build`)).data;
  if (cur && Number(cur.attributes.version) < MIN_BUILD) {
    console.log(`İncelemedeki derleme ${cur.attributes.version}; ${MIN_BUILD} hazır olunca değiştirilecek`);
    replace = true;
  }
}
if (ver && !replace && DONE.includes(ver.attributes.appStoreState)) {
  console.log(`Sürüm ${VERSION} zaten "${ver.attributes.appStoreState}" durumunda, yapılacak bir şey yok.`);
  process.exit(0);
}
if (!ver) {
  // Daha eski bir sürüm hâlâ incelemede bekliyorsa (yeni sürüm onun her şeyini içerir): incelemeyi geri çek, o sürümü yeni sürüme çevir
  const waiting = vers.find((v) => ['WAITING_FOR_REVIEW', 'IN_REVIEW'].includes(v.attributes.appStoreState));
  if (waiting && !DRY) {
    console.log(`${waiting.attributes.versionString} hâlâ "${waiting.attributes.appStoreState}": inceleme geri çekilip ${VERSION} yapılacak`);
    const act = (await api('GET', `/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW,IN_REVIEW&limit=5`)).data;
    for (const r of act) await api('PATCH', `/v1/reviewSubmissions/${r.id}`, { type: 'reviewSubmissions', id: r.id, attributes: { canceled: true } });
    for (let i = 0; ; i++) {
      const st = (await api('GET', `/v1/appStoreVersions/${waiting.id}`)).data.attributes.appStoreState;
      if (EDITABLE.includes(st)) { waiting.attributes.appStoreState = st; break; }
      if (i >= 20) throw new Error(`Sürüm düzenlenebilir olmadı (${st})`);
      console.log(` · durum ${st}, 30 sn bekleniyor`);
      await sleep(30_000);
    }
    await sleep(20_000);
  }
  const open = vers.find((v) => EDITABLE.includes(v.attributes.appStoreState));
  if (open) {
    console.log(`Düzenlenebilir ${open.attributes.versionString} sürümü ${VERSION} yapılıyor`);
    await api('PATCH', `/v1/appStoreVersions/${open.id}`, { type: 'appStoreVersions', id: open.id, attributes: { versionString: VERSION } });
    ver = open;
  } else {
    console.log(`Yeni App Store sürümü oluşturuluyor: ${VERSION}`);
    ver = (await api('POST', '/v1/appStoreVersions', {
      type: 'appStoreVersions',
      attributes: { platform: 'IOS', versionString: VERSION },
      relationships: { app: { data: { type: 'apps', id: APP } } },
    })).data;
  }
}
const VID = ver.id;

// 2) Derleme
let build = null;
for (let i = 0; i < 90; i++) {
  const b = (await api('GET', `/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=${VERSION}&sort=-uploadedDate&limit=1`)).data[0];
  if (b && Number(b.attributes.version) < MIN_BUILD) console.log(`En yeni derleme ${b.attributes.version}, ${MIN_BUILD} bekleniyor…`);
  else if (b) {
    console.log(`Derleme ${b.attributes.version}: ${b.attributes.processingState}`);
    if (b.attributes.processingState === 'VALID') { build = b; break; }
    if (['FAILED', 'INVALID'].includes(b.attributes.processingState)) throw new Error('Derleme Apple tarafında işlenemedi');
  } else console.log(`${VERSION} derlemesi henüz görünmüyor, bekleniyor…`);
  await sleep(60_000);
}
if (!build) throw new Error('Derleme 90 dakikada hazır olmadı');
if (replace && !DRY) {
  const act = (await api('GET', `/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW,IN_REVIEW&limit=5`)).data;
  for (const r of act) {
    await api('PATCH', `/v1/reviewSubmissions/${r.id}`, { type: 'reviewSubmissions', id: r.id, attributes: { canceled: true } });
    console.log('İnceleme geri çekildi, sürüm düzenlenebilir hale gelmesi bekleniyor');
  }
  for (let i = 0; ; i++) {
    const st = (await api('GET', `/v1/appStoreVersions/${VID}`)).data.attributes.appStoreState;
    if (EDITABLE.includes(st)) break;
    if (i >= 20) throw new Error(`Sürüm düzenlenebilir olmadı (${st})`);
    console.log(` · durum ${st}, 30 sn bekleniyor`);
    await sleep(30_000);
  }
  // Geri çekilen gönderimler kapanana kadar yeni gönderim açılamayabilir
  await sleep(20_000);
}
if (build.attributes.usesNonExemptEncryption == null) {
  await api('PATCH', `/v1/builds/${build.id}`, { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } });
}
await api('PATCH', `/v1/appStoreVersions/${VID}/relationships/build`, { type: 'builds', id: build.id });
console.log(`Derleme ${build.attributes.version} sürüme bağlandı`);

// 3) Yenilikler metni
const locs = DRY && VID === 'dry' ? [] : (await api('GET', `/v1/appStoreVersions/${VID}/appStoreVersionLocalizations?limit=50`)).data;
for (const l of locs) {
  const n = NOTES[l.attributes.locale];
  if (!n) { console.log(` ! ${l.attributes.locale} için not yok, atlandı`); continue; }
  await api('PATCH', `/v1/appStoreVersionLocalizations/${l.id}`, {
    type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew: n.whatsNew, promotionalText: n.promotionalText },
  });
  console.log(` ✓ ${l.attributes.locale}: yenilikler yazıldı`);
}

// 3b) Yeni diller: App Store'da sayfası olmayan, store/appstore.json'da metni hazır diller
const AS = JSON.parse(readFileSync('store/appstore.json', 'utf8'));
const PLAY = JSON.parse(readFileSync('store/listing.json', 'utf8'));
const SITE = 'https://mma-five-psi.vercel.app';
// Apple açıklamada emoji kabul etmez (scripts/appstore-texts.mjs ile aynı temizlik)
const noEmoji = (t) => t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').split('\n').map((l) => l.trim()).join('\n');
const SHOT_DIR = { tr: 'tr', 'en-US': 'en', 'es-ES': 'es', 'pt-BR': 'pt', ru: 'ru', pl: 'pl', it: 'it', id: 'id', ja: 'ja', 'ar-SA': 'ar', 'de-DE': 'de', 'fr-FR': 'fr', 'en-GB': 'en', 'es-MX': 'es' };
const have = new Set(locs.map((l) => l.attributes.locale));
const bos = new Set(locs.filter((l) => !l.attributes.description).map((l) => l.attributes.locale));
const yeni = Object.keys(AS).filter((loc) => !have.has(loc) || bos.has(loc));
if (yeni.length && VID !== 'dry') {
  const infos = (await api('GET', `/v1/apps/${APP}/appInfos`)).data;
  const info = infos.find((i) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'WAITING_FOR_REVIEW'].includes(i.attributes.appStoreState ?? i.attributes.state)) ?? infos[0];
  const infoLocs = new Set((await api('GET', `/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`)).data.map((l) => l.attributes.locale));
  for (const loc of yeni) {
    const a = AS[loc];
    const p = PLAY[a.listing];
    if (!p) { console.log(` ! ${loc}: listing.json'da ${a.listing} yok, atlandı`); continue; }
    if (!infoLocs.has(loc)) {
      await api('POST', '/v1/appInfoLocalizations', {
        type: 'appInfoLocalizations',
        attributes: { locale: loc, name: a.name, subtitle: a.subtitle, privacyPolicyUrl: `${SITE}/gizlilik.html` },
        relationships: { appInfo: { data: { type: 'appInfos', id: info.id } } },
      });
    }
    const attrs = { description: noEmoji(p.full), keywords: a.keywords, promotionalText: NOTES[loc]?.promotionalText ?? a.promo, whatsNew: NOTES[loc]?.whatsNew ?? p.releaseNotes, supportUrl: SITE, marketingUrl: 'https://ozsstudio.dev/mma-game' };
    let vl = locs.find((l) => l.attributes.locale === loc);
    if (!vl) {
      try {
        vl = (await api('POST', '/v1/appStoreVersionLocalizations', {
          type: 'appStoreVersionLocalizations',
          attributes: { locale: loc, ...attrs },
          relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: VID } } },
        })).data;
        console.log(` ✓ ${loc}: yeni dil sayfası açıldı`);
      } catch (e) {
        // Sayfa bu arada açılmış olabilir (Apple'ın kopyası ya da önceki deneme): bul ve doldur
        if (e.status !== 409) throw e;
        vl = (await api('GET', `/v1/appStoreVersions/${VID}/appStoreVersionLocalizations?limit=50`)).data.find((l) => l.attributes.locale === loc);
        if (!vl) throw e;
      }
    }
    await api('PATCH', `/v1/appStoreVersionLocalizations/${vl.id}`, { type: 'appStoreVersionLocalizations', id: vl.id, attributes: attrs });
    console.log(` ✓ ${loc}: açıklama, anahtar kelimeler ve yenilikler yazıldı`);
    const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${vl.id}/appScreenshotSets?include=appScreenshots`)).data;
    if (sets.some((x) => (x.relationships?.appScreenshots?.data ?? []).length > 0)) { console.log(`   · ${loc}: ekran görüntüleri zaten var`); continue; }
    const dir = `store/graphics-ios/${SHOT_DIR[loc] ?? loc}`;
    if (!existsSync(dir)) { console.log(`   ! ${dir} yok, ekran görüntüsü yüklenmedi`); continue; }
    const set = sets.find((x) => x.attributes.screenshotDisplayType === 'APP_IPHONE_67') ?? (await api('POST', '/v1/appScreenshotSets', {
      type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_67' },
      relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: vl.id } } },
    })).data;
    const files = readdirSync(dir).filter((f) => /^\d\d-.*\.png$/.test(f)).sort().slice(0, 10);
    for (const f of files) {
      const buf = readFileSync(`${dir}/${f}`);
      const shot = (await api('POST', '/v1/appScreenshots', {
        type: 'appScreenshots', attributes: { fileName: f, fileSize: buf.length },
        relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } },
      })).data;
      for (const op of shot.attributes.uploadOperations) {
        const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
        if (!r.ok) throw new Error(`Ekran görüntüsü yüklenemedi ${f}: ${r.status}`);
      }
      await api('PATCH', `/v1/appScreenshots/${shot.id}`, {
        type: 'appScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(buf).digest('hex') },
      });
    }
    console.log(`   ✓ ${files.length} ekran görüntüsü yüklendi`);
  }
}

// 3c) Mağaza sayfasını yenile (store/magaza-yenile.txt bu sürümü yazıyorsa): her dilde ad, alt başlık, açıklama,
// anahtar kelimeler, tanıtım metni ve iPhone ekran görüntüleri store/ klasöründekilerle değiştirilir.
const YENILE = YFILE.split(/\s+/)[0] === VERSION;
if (YENILE && VID !== 'dry') {
  console.log('Mağaza sayfası yenileniyor (ad, alt başlık, metinler, ekran görüntüleri)');
  const infos = (await api('GET', `/v1/apps/${APP}/appInfos`)).data;
  const info = infos.find((i) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'WAITING_FOR_REVIEW'].includes(i.attributes.appStoreState ?? i.attributes.state)) ?? infos[0];
  const infoLocs = (await api('GET', `/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`)).data;
  const vlocs = (await api('GET', `/v1/appStoreVersions/${VID}/appStoreVersionLocalizations?limit=50`)).data;
  for (const [loc, a] of Object.entries(AS)) {
    const p = PLAY[a.listing];
    if (!p) continue;
    // Ad ve alt başlık (uygulama bilgisi)
    const il = infoLocs.find((x) => x.attributes.locale === loc);
    if (il) await api('PATCH', `/v1/appInfoLocalizations/${il.id}`, { type: 'appInfoLocalizations', id: il.id, attributes: { name: a.name, subtitle: a.subtitle } });
    // Sürüm metinleri
    const vl = vlocs.find((x) => x.attributes.locale === loc);
    if (!vl) { console.log(` ! ${loc}: sürüm sayfası yok, atlandı`); continue; }
    await api('PATCH', `/v1/appStoreVersionLocalizations/${vl.id}`, {
      type: 'appStoreVersionLocalizations', id: vl.id,
      attributes: { description: noEmoji(p.full), keywords: a.keywords, promotionalText: a.promo, whatsNew: NOTES[loc]?.whatsNew ?? p.releaseNotes, supportUrl: SITE, marketingUrl: 'https://ozsstudio.dev/mma-game' },
    });
    // Ekran görüntüleri: 6,7" setindekiler silinir, yenileri yüklenir
    const dir = `store/graphics-ios/${SHOT_DIR[loc] ?? loc}`;
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d\d-.*\.png$/.test(f)).sort().slice(0, 10) : [];
    if (!files.length) { console.log(` ✓ ${loc}: metinler (görsel klasörü yok)`); continue; }
    const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${vl.id}/appScreenshotSets?include=appScreenshots`)).data;
    let set = sets.find((x) => x.attributes.screenshotDisplayType === 'APP_IPHONE_67');
    if (set) {
      for (const s of set.relationships?.appScreenshots?.data ?? []) await api('DELETE', `/v1/appScreenshots/${s.id}`);
    } else {
      set = (await api('POST', '/v1/appScreenshotSets', {
        type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_67' },
        relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: vl.id } } },
      })).data;
    }
    for (const f of files) {
      const buf = readFileSync(`${dir}/${f}`);
      const shot = (await api('POST', '/v1/appScreenshots', {
        type: 'appScreenshots', attributes: { fileName: f, fileSize: buf.length },
        relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } },
      })).data;
      for (const op of shot.attributes.uploadOperations) {
        const r = await fetch(op.url, { method: op.method, headers: Object.fromEntries(op.requestHeaders.map((h) => [h.name, h.value])), body: buf.subarray(op.offset, op.offset + op.length) });
        if (!r.ok) throw new Error(`Ekran görüntüsü yüklenemedi ${f}: ${r.status}`);
      }
      await api('PATCH', `/v1/appScreenshots/${shot.id}`, { type: 'appScreenshots', id: shot.id, attributes: { uploaded: true, sourceFileChecksum: createHash('md5').update(buf).digest('hex') } });
    }
    console.log(` ✓ ${loc}: ad, alt başlık, metinler ve ${files.length} ekran görüntüsü`);
  }
}

// Otomatik yenilenen abonelik (YOL Kulüp) için açıklamada Kullanım Koşulları bağlantısı (Apple standart EULA) bulunmalı
{
  const EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
  const vls = VID === 'dry' ? [] : ((await api('GET', `/v1/appStoreVersions/${VID}/appStoreVersionLocalizations?limit=50`)).data ?? []);
  for (const l of vls) {
    const d = l.attributes?.description ?? '';
    if (!d || d.includes('stdeula')) continue;
    const ek = `\n\nTerms of Use (EULA): ${EULA}\nPrivacy: ${SITE}/gizlilik.html`;
    if (d.length + ek.length > 4000) { console.log(` ! ${l.attributes.locale}: açıklama dolu, EULA eklenemedi`); continue; }
    try {
      await api('PATCH', `/v1/appStoreVersionLocalizations/${l.id}`, { type: 'appStoreVersionLocalizations', id: l.id, attributes: { description: d + ek } });
      console.log(` ✓ ${l.attributes.locale}: açıklamaya Kullanım Koşulları eklendi`);
    } catch (e) {
      console.log(` ! ${l.attributes.locale}: ${String(e.message).slice(0, 200)}`);
    }
  }
}

// store/gonderme-<sürüm>.txt varsa: derleme bağlanır, metinler yazılır ama incelemeye gönderilmez
// (ilk abonelik/uygulama içi ürünler App Store Connect'te sürüme elle eklenip oradan gönderilecek)
if (existsSync(`store/gonderme-${VERSION}.txt`)) { console.log(`✋ ${VERSION} hazır, incelemeye gönderilmedi (store/gonderme-${VERSION}.txt)`); process.exit(0); }
// 4) İncelemeye gönder
const subs =(await api('GET', `/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW,UNRESOLVED_ISSUES&limit=5`)).data;
let sub = subs[0];
if (!sub) {
  sub = (await api('POST', '/v1/reviewSubmissions', {
    type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } },
  })).data;
}
// Yeni yüklenen ekran görüntüleri Apple'da işlenirken sürüm "geçersiz durumda" görünür: birkaç dakika bekleyip yeniden dene
for (let i = 0; ; i++) {
  try {
    await api('POST', '/v1/reviewSubmissionItems', {
      type: 'reviewSubmissionItems',
      relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: VID } } },
    });
    break;
  } catch (e) {
    if (e.status !== 409) throw e;
    // Reddedilen gönderim (UNRESOLVED_ISSUES) yeni öğe kabul etmez: sürüm zaten içinde, olduğu gibi yeniden gönderilir
    if (/does not allow adding more items/.test(e.message)) { console.log('Gönderim zaten bu sürümü içeriyor (reddedilen gönderim), yeniden gönderiliyor'); break; }
    if (!/STATE_ERROR/.test(e.message)) { console.log('Sürüm zaten gönderimde: ' + e.message.slice(0, 300)); break; }
    if (i === 0) console.log(e.message);
    if (i >= 12) throw e;
    console.log(`Sürüm henüz gönderilmeye hazır değil, 1 dk sonra yeniden (${i + 1}/12)`);
    await sleep(60_000);
  }
}
// Abonelikler (ilk abonelik sürümle birlikte incelenir): gönderilmeye hazır olanlar sürüm gönderilmeden önce eklenir
try {
  const groups = (await api('GET', `/v1/apps/${APP}/subscriptionGroups?limit=50`)).data;
  for (const g of groups) {
    for (const x of (await api('GET', `/v1/subscriptionGroups/${g.id}/subscriptions?limit=50`)).data) {
      const st = x.attributes.state;
      if (!['READY_TO_SUBMIT', 'DEVELOPER_REJECTED'].includes(st)) { console.log(`  · abonelik ${x.attributes.productId}: ${st}`); continue; }
      if (DRY) { console.log(`[DRY] abonelik ${x.attributes.productId} eklenecekti`); continue; }
      try {
        await api('POST', '/v1/subscriptionSubmissions', { type: 'subscriptionSubmissions', relationships: { subscription: { data: { type: 'subscriptions', id: x.id } } } });
        console.log(`  ✓ abonelik ${x.attributes.productId} incelemeye eklendi`);
      } catch (e) {
        console.log(`  ! abonelik ${x.attributes.productId}: ${String(e.message).slice(0, 300)}`);
      }
    }
  }
} catch (e) {
  console.log('Abonelik gönderimi atlandı: ' + String(e.message).slice(0, 300));
}
for (let i = 0; ; i++) {
  try {
    await api('PATCH', `/v1/reviewSubmissions/${sub.id}`, { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } });
    break;
  } catch (e) {
    // Metin değişikliğinden hemen sonra Apple sürümü bir süre "henüz hazır değil" sayabilir
    if (e.status !== 409 || !/not ready to be submitted/.test(e.message) || i >= 15) throw e;
    console.log(`Gönderim henüz kabul edilmiyor, 1 dk sonra yeniden (${i + 1}/15)`);
    await sleep(60_000);
  }
}
console.log(`✅ ${VERSION} (derleme ${build.attributes.version}) App Store incelemesine gönderildi`);

// Uygulama içi ürünler: store/iap/*.json'daki ürünlerden "gönderilmeye hazır" olanlar bu sürümle birlikte incelemeye
// gönderilir (yeni ürünler ilk kez bir sürümle incelenir; ürünü kullanan kod bu derlemede). Hata gönderimi bozmaz.
try {
  const files = readdirSync('store/iap').filter((f) => f.endsWith('.json'));
  for (const f of files) {
    const pid = JSON.parse(readFileSync(`store/iap/${f}`, 'utf8')).productId;
    const iap = (await api('GET', `/v1/apps/${APP}/inAppPurchasesV2?filter[productId]=${pid}&limit=5`)).data[0];
    if (!iap || !['READY_TO_SUBMIT', 'DEVELOPER_REJECTED'].includes(iap.attributes.state)) {
      console.log(`  · ${pid}: ${iap?.attributes.state ?? 'yok'}`);
      continue;
    }
    if (DRY) {
      console.log(`[DRY] ${pid} incelemeye gönderilecekti`);
      continue;
    }
    try {
      await api('POST', '/v1/inAppPurchaseSubmissions', { type: 'inAppPurchaseSubmissions', relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } } } });
      console.log(`  ✓ ${pid} incelemeye gönderildi`);
    } catch (e) {
      console.log(`  ! ${pid}: ${String(e.message).slice(0, 300)}`);
    }
  }
} catch (e) {
  console.log('Ürün gönderimi atlandı: ' + String(e.message).slice(0, 300));
}
