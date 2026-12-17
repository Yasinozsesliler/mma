// RevenueCat raporu (GitHub Actions'ta, rc-report iş akışında çalışır). Sadece okur, hiçbir şeyi değiştirmez.
// Gizli anahtar: REVENUECAT_API_KEY (v2, sadece okuma). REVENUECAT_PROJECT_ID yoksa anahtarın gördüğü ilk proje.
// Çıktı: genel bakış + son GUN günün günlük grafikleri (toplam ve mağaza/ülke/ürün kırılımları); her biri hem tablo
// hem "RAW <ad> <json>" satırı olarak yazılır (analiz için).
const KEY = process.env.REVENUECAT_API_KEY;
if (!KEY) throw new Error('REVENUECAT_API_KEY gizli anahtarı yok');
const GUN = Number(process.env.GUN || 60);
const BASE = 'https://api.revenuecat.com/v2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path) {
  for (let n = 1; ; n++) {
    let r;
    try {
      r = await fetch(BASE + path, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(60000) });
    } catch (e) {
      if (n >= 5) throw e;
      await sleep(4000 * n);
      continue;
    }
    if (r.status === 429 && n < 6) {
      await sleep(Number(r.headers.get('retry-after') || 10) * 1000 + 1000);
      continue;
    }
    const txt = await r.text();
    await sleep(2600); // Charts & Metrics: dakikada 25 istek
    if (!r.ok) {
      const e = new Error(`${path} → ${r.status}: ${txt.slice(0, 400)}`);
      e.status = r.status;
      throw e;
    }
    return JSON.parse(txt);
  }
}

const day = (d) => d.toISOString().slice(0, 10);
const end = new Date();
const start = new Date(Date.now() - GUN * 864e5);

let PROJ = process.env.REVENUECAT_PROJECT_ID;
if (!PROJ) {
  const ps = await api('/projects?limit=20');
  console.log('Projeler:', ps.items.map((p) => `${p.id} (${p.name})`).join(', '));
  PROJ = ps.items[0]?.id;
}
console.log(`Proje: ${PROJ} · ${day(start)} → ${day(end)}`);

try {
  const ov = await api(`/projects/${PROJ}/metrics/overview?currency=USD`);
  console.log('\n## Genel bakış');
  for (const m of ov.metrics ?? []) console.log(`  ${m.name}: ${m.value} ${m.unit ?? ''} (${m.period ?? ''})`);
} catch (e) {
  console.log('! genel bakış: ' + e.message);
}

// Ürün tanımları, yetkiler ve teklifler (hangi SKU'lar RevenueCat'te tanımlı)
try {
  const apps = await api(`/projects/${PROJ}/apps?limit=20`);
  console.log('\n## Uygulamalar');
  for (const a of apps.items ?? []) console.log(`  ${a.id} ${a.type} ${a.name}`);
  const pr = await api(`/projects/${PROJ}/products?limit=200`);
  console.log(`\n## Ürünler (${(pr.items ?? []).length})`);
  for (const x of pr.items ?? []) console.log(`  ${x.app_id} · ${x.store_identifier} · ${x.type} · ${x.display_name ?? ''}`);
  const en = await api(`/projects/${PROJ}/entitlements?limit=50&expand=items.product`);
  console.log('\n## Yetkiler');
  for (const e of en.items ?? []) console.log(`  ${e.lookup_key}: ${(e.products?.items ?? []).map((x) => x.store_identifier).join(', ')}`);
  const of = await api(`/projects/${PROJ}/offerings?limit=20`);
  console.log('\n## Teklifler');
  for (const o of of.items ?? []) console.log(`  ${o.lookup_key}${o.is_current ? ' (geçerli)' : ''}`);
} catch (e) {
  console.log('! ürünler: ' + e.message.slice(0, 300));
}

const CHARTS = (process.env.CHARTS || 'revenue,customers_new,actives,initial_conversion,conversion_to_paying,non-subscription_purchases,refund_rate,ad_revenue').split(',');
const WANT_SEG = (process.env.SEG || 'platform,country,product,product_identifier,app_version').split(',');

function table(name, c) {
  // values: [{cohort (saniye), measure, segment?, value}]. Günlük toplam (segment 0 / segmentsiz) + segment başına haftalık toplam.
  const vals = c.values ?? [];
  const segs = (c.segments ?? []).map((x) => x.display_name ?? x.id ?? x.name);
  const meas = (c.measures ?? []).map((m) => m.display_name ?? m.name);
  const isRate = (c.yaxis ?? '').includes('%') || /rate|conversion/i.test(name);
  console.log(`\n## ${name} · ${c.display_name ?? ''} · ölçüler: ${meas.join(', ') || '-'}${segs.length ? ' · kırılım: ' + segs.join(' | ') : ''}`);
  if (!segs.length) {
    const rows = new Map();
    for (const v of vals) {
      const d = day(new Date(v.cohort * 1000));
      if (!rows.has(d)) rows.set(d, []);
      rows.get(d)[v.measure ?? 0] = Math.round((v.value ?? 0) * 100) / 100;
    }
    for (const [d, r] of [...rows].slice(-45)) console.log(`  ${d}  ${r.join('  ')}`);
  } else {
    // Haftalık (pazartesi başlangıçlı), ölçü 0; oran grafiklerinde ortalama, diğerlerinde toplam
    const wk = (t) => {
      const d = new Date(t * 1000);
      if (process.env.DAILY === '1') return day(d);
      const m = new Date(d);
      m.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
      return day(m);
    };
    const agg = new Map();
    for (const v of vals) {
      if ((v.measure ?? 0) !== 0) continue;
      const k = wk(v.cohort);
      if (!agg.has(k)) agg.set(k, segs.map(() => ({ s: 0, n: 0 })));
      const cell = agg.get(k)[v.segment ?? 0];
      if (cell) {
        cell.s += v.value ?? 0;
        cell.n += 1;
      }
    }
    console.log(`  hafta       ${segs.map((x) => String(x).slice(0, 12).padStart(12)).join('')}`);
    for (const [k, cells] of agg) console.log(`  ${k}  ${cells.map((x) => String(Math.round((isRate ? x.s / (x.n || 1) : x.s) * 10) / 10).padStart(12)).join('')}`);
  }
  if (c.summary) console.log('  özet: ' + JSON.stringify(c.summary).slice(0, 900));
}

for (const ch of CHARTS) {
  const q = `start_date=${day(start)}&end_date=${day(end)}&resolution=day&currency=USD`;
  let opts = null;
  try {
    opts = await api(`/projects/${PROJ}/charts/${ch}/options`);
  } catch (e) {
    console.log(`\n! ${ch}: ${e.message}`);
    continue;
  }
  const segNames = JSON.stringify(opts);
  try {
    const c = await api(`/projects/${PROJ}/charts/${ch}?${q}`);
    table(ch, c);
  } catch (e) {
    console.log(`\n! ${ch}: ${e.message}`);
    continue;
  }
  for (const sg of WANT_SEG) {
    if (!segNames.includes(`"${sg}"`)) continue;
    try {
      const c = await api(`/projects/${PROJ}/charts/${ch}?${q}&segment=${sg}&limit_num_segments=8`);
      table(`${ch}/${sg}`, c);
    } catch (e) {
      console.log(`  ! ${ch}/${sg}: ${e.message.slice(0, 200)}`);
    }
  }
  if (ch === 'revenue') console.log('kırılım seçenekleri: ' + segNames.slice(0, 1500));
}
console.log('\n✅ Rapor bitti');
