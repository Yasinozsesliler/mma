// Japonca çeviri: scripts/i18n/ja-keys.json (dondurulmuş anahtar listesi) 250'lik parçalara bölünür.
//  node scripts/i18n-ja.cjs show <n>   → n. parçanın İngilizce karşılıkları (JSON dizi)
//  node scripts/i18n-ja.cjs merge      → scripts/i18n/ja-<n>.json parçalarını denetleyip src/i18n/ja.ts'e yazar
// Çevrilmemiş metinler İngilizce görünür (load.ts İngilizce sözlüğü altta tutar).
const fs = require('fs');
const path = require('path');
const S = 250;
const keys = require('./i18n/ja-keys.json');
const src = fs.readFileSync(path.join(__dirname, '../src/i18n/en.ts'), 'utf8');
const EN = JSON.parse('{' + src.split('\n').filter((l) => l.startsWith('  "')).map((l) => l.trim().replace(/,$/, '')).join(',') + '}');
const [cmd, arg] = process.argv.slice(2);
if (cmd === 'show') {
  const n = Number(arg);
  console.log(JSON.stringify(keys.slice(n * S, (n + 1) * S).map((k) => EN[k] ?? k), null, 0).replace(/","/g, '",\n"'));
} else if (cmd === 'merge') {
  const dir = path.join(__dirname, 'i18n');
  const out = {};
  let warn = 0, done = 0;
  for (const f of fs.readdirSync(dir).filter((x) => /^ja-\d+\.json$/.test(x))) {
    const n = parseInt(f.slice(3));
    const tr = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const ks = keys.slice(n * S, (n + 1) * S);
    if (tr.length !== ks.length) { console.error(`${f}: ${tr.length} çeviri, ${ks.length} bekleniyordu`); process.exitCode = 1; continue; }
    ks.forEach((k, i) => {
      const en = EN[k] ?? k;
      const a = (en.match(/\{\w+\}/g) ?? []).sort().join();
      const b = (tr[i].match(/\{\w+\}/g) ?? []).sort().join();
      if (a !== b) { warn++; console.warn(`⚠ [${n * S + i}] yer tutucu: EN ${a} / JA ${b}\n   ${en}\n   ${tr[i]}`); }
      out[k] = tr[i];
      done++;
    });
  }
  const body = Object.entries(out).map(([a, b]) => `  ${JSON.stringify(a)}: ${JSON.stringify(b)},`).join('\n');
  fs.writeFileSync(path.join(__dirname, '../src/i18n/ja.ts'), `// JA sözlük (anahtar: Türkçe kaynak metin). scripts/i18n-ja.cjs ile üretilir. Çevrilmemiş metinler İngilizce görünür.\nexport const JA: Record<string, string> = {\n${body}\n};\n`);
  console.log(`ja.ts: ${done}/${keys.length} metin, ${warn} uyarı`);
}
