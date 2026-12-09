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
  console.log('RAW overview ' + JSON.stringify(ov));
} catch (e) {
  console.log('! genel bakış: ' + e.message);
}

const CHARTS = ['revenue', 'customers_new', 'conversion_to_paying', 'initial_conversion', 'non-subscription_purchases', 'refund_rate', 'actives', 'ad_revenue'];
const WANT_SEG = ['store', 'platform', 'country', 'product', 'product_identifier', 'app_version', 'app'];

function table(name, c) {
  const vals = c.values ?? [];
  // Değerler [{cohort, value, measure?}] ya da segmentli: aynı cohort için birden çok measure
  const byDay = new Map();
  for (const v of vals) {
    const d = typeof v.cohort === 'number' ? day(new Date(v.cohort * 1000)) : String(v.cohort ?? v.date ?? '');
    const k = v.measure ?? 0;
    if (!byDay.has(d)) byDay.set(d, {});
    byDay.get(d)[k] = v.value;
  }
  const segs = (c.segments ?? []).map((s) => s.display_name ?? s.id ?? s.name);
  const meas = (c.measures ?? []).map((m) => m.display_name ?? m.name);
  console.log(`\n## ${c.display_name ?? name}${segs.length ? ' · ' + segs.join(' | ') : meas.length ? ' · ' + meas.join(' | ') : ''}`);
  for (const [d, row] of byDay) console.log(`  ${d}  ${Object.values(row).map((x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : x)).join('  ')}`);
  if (c.summary) console.log('  özet: ' + JSON.stringify(c.summary).slice(0, 600));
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
    console.log(`RAW ${ch} ` + JSON.stringify(c));
  } catch (e) {
    console.log(`\n! ${ch}: ${e.message}`);
    continue;
  }
  for (const sg of WANT_SEG) {
    if (!segNames.includes(`"${sg}"`)) continue;
    try {
      const c = await api(`/projects/${PROJ}/charts/${ch}?${q}&segment=${sg}&limit_num_segments=8`);
      table(`${ch}/${sg}`, c);
      console.log(`RAW ${ch}/${sg} ` + JSON.stringify(c));
    } catch (e) {
      console.log(`  ! ${ch}/${sg}: ${e.message.slice(0, 200)}`);
    }
  }
  if (ch === 'revenue') console.log('RAW options/revenue ' + segNames);
}
console.log('\n✅ Rapor bitti');
