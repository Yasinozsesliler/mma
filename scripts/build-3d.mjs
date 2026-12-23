// 3D MMA sahnesi (web3d/index.html) → tek parça HTML, oyunda WebView ile açılır.
// three.js ve modeller (fighter_glb.js, gclips_glb.js) içine gömülür: internet gerekmez, dosya yolu sorunu olmaz.
// Çıktı: src/fight3d/html.ts (yalnızca 3D açıldığında yüklenir). Kullanım: node scripts/build-3d.mjs
import { build } from 'esbuild';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const src = readFileSync('web3d/index.html', 'utf8');
const m = src.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!m) throw new Error('modül betiği bulunamadı');
mkdirSync('.tmp3d', { recursive: true });
writeFileSync('.tmp3d/entry.js', m[1].replace(/'\.\/(fighter_glb|gclips_glb|props_glb|art\/cards|i18n3d)\.js'/g, "'../web3d/$1.js'"));
const out = await build({
  entryPoints: ['.tmp3d/entry.js'],
  bundle: true,
  format: 'esm',
  target: ['es2020', 'safari15'],
  minify: true,
  write: false,
  splitting: false,
  supported: { 'dynamic-import': false },
  logLevel: 'warning',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = src
  .replace(m[0], () => `<script type="module">${js}</script>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(/<link[^>]*fonts\.(googleapis|gstatic)[^>]*>/g, '');
mkdirSync('src/fight3d', { recursive: true });
writeFileSync('src/fight3d/html.ts', `// Otomatik üretildi: node scripts/build-3d.mjs (kaynak web3d/). Elle düzenlemeyin.\n/* eslint-disable */\nexport default ${JSON.stringify(html)};\n`);
rmSync('.tmp3d', { recursive: true, force: true });
console.log('3D sahne:', (html.length / 1024 / 1024).toFixed(2), 'MB');
