// Seri bölümünü birleştirir: sahne kareleri → sahne videoları → tek video + seslendirme, müzik ve efektler.
// node scripts/seri-kurgu.mjs <ffmpeg> <kare klasörü> <ses klasörü> <çıktı.mp4> [bölüm=1]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';

const [FF, KARE, SES, OUT, BOLUM = '1'] = process.argv.slice(2);
const SND = new URL('../assets/sounds/', import.meta.url).pathname;
const FPS = 30;
// Sahne sırası, süresi; her sahnedeki sesler: [dosya, sahne içi sn, ses düzeyi]
const BOLUMLER = {
  1: [
  ['vitrin', 6.0, [['ses:anlatici-n1', 0.7, 1.6], ['crowd_loop', 0, 0.12], ['punch1', 1.5, 0.12], ['punch3', 2.9, 0.12], ['ooh', 3.4, 0.1]]],
  ['kapi', 3.9, [['ses:anlatici-n2', 0.25, 1.6]]],
  ['salon', 3.0, [['punch1', 0.3, 0.55], ['punch2', 0.7, 0.55], ['punch3', 1.1, 0.6], ['ses:mert-3-m1', 1.7, 1.6]]],
  ['hoca', 3.0, [['ses:hoca-3-h1', 0.25, 1.6]]],
  ['can', 2.6, [['ses:can-2-c1', 0.25, 1.7], ['swell', 1.2, 0.25]]],
  ['meydan', 3.1, [['whoosh', 0.95, 0.45], ['body', 1.45, 0.55], ['ses:mert-3-m2', 0.35, 1.6]]],
  ['karar', 15.2, [['ses:anlatici-n3', 0.3, 1.6], ['heavy', 4.25, 0.5], ['swell', 4.3, 0.35], ['ses:anlatici-n4', 4.5, 1.6], ['tap', 5.2, 0.4], ['tap', 5.8, 0.4], ['ses:anlatici-n5', 9.8, 1.6], ['chime', 9.75, 0.35]]],
],
  // Bölüm 2 (ringe çık): İlk Dayak
  2: [
    ['b2eldiven', 5.6, [['ses:anlatici-b2n1', 0.4, 1.6], ['tap', 1.25, 0.3], ['ses:mert-b2m1', 3.9, 1.6]]],
    ['b2hakem', 3.2, [['ses:hoca-b2h1', 0.3, 1.6]]],
    ['b2dovus', 8.8, [['bell', 0.05, 0.5], ['punch1', 0.42, 0.5], ['punch2', 0.92, 0.5], ['whoosh', 1.4, 0.35], ['punch3', 2.25, 0.7], ['heavy', 2.3, 0.6], ['slam', 2.95, 0.55], ['ooh', 3.0, 0.35], ['ses:anlatici-b2n2', 3.3, 1.6], ['swell', 5.4, 0.3], ['ses:mert-b2m2', 7.4, 1.6]]],
    ['b2kalk', 2.4, [['ses:can-b2c1', 0.25, 1.7], ['bell2', 1.95, 0.55]]],
    ['b2gong', 2.4, [['ses:hoca-b2h2', 0.3, 1.6]]],
    ['b2ev', 4.3, [['ses:anne-2-b2a1', 0.3, 1.6]]],
    ['b2karar', 16.0, [['ses:anlatici-b2n3', 0.3, 1.6], ['heavy', 3.65, 0.5], ['swell', 3.7, 0.35], ['ses:anlatici-b2n4', 3.9, 1.6], ['tap', 4.6, 0.4], ['tap', 5.2, 0.4], ['ses:anlatici-b2n5', 10.5, 1.6], ['chime', 10.35, 0.35]]],
  ],
  // Bölüm 2 (bekle, önce öğren): Korkak mı?
  '2b': [
    ['b2beldiven', 5.3, [['ses:anlatici-b2bn1', 0.3, 1.6], ['ses:mert-b2bm1', 3.0, 1.6]]],
    ['b2bhoca', 3.8, [['ses:hoca-b2bh1', 0.3, 1.6]]],
    ['b2bmontaj', 5.6, [['ses:anlatici-b2bn2', 0.2, 1.6], ['whoosh', 0.3, 0.25], ['whoosh', 0.86, 0.25], ['whoosh', 1.42, 0.25], ['punch1', 2.05, 0.45], ['punch2', 2.35, 0.45], ['punch3', 2.65, 0.45], ['punch1', 2.95, 0.45], ['tap', 3.7, 0.5], ['tap', 4.3, 0.5], ['tap', 4.9, 0.5], ['ses:hoca-b2bh2', 3.7, 1.6]]],
    ['b2bkura', 4.9, [['ses:anlatici-b2bn3', 0.2, 1.6], ['heavy', 1.6, 0.45], ['ses:can-b2bc1', 3.3, 1.7]]],
    ['b2bkarar', 13.0, [['swell', 0.25, 0.35], ['ses:anlatici-b2bn4', 0.6, 1.6], ['tap', 1.2, 0.4], ['tap', 1.8, 0.4], ['ses:anlatici-b2n5', 7.6, 1.6], ['chime', 7.45, 0.35]]],
  ],
  // Bölüm 3 (ringe çık → gizlice git): Gizli Antrenman
  3: [
    ['b3soguk', 3.4, [['kalp', 0.0, 0.9], ['ses:anne-b3a1-ilk', 0.15, 1.6], ['heavy', 1.6, 0.6], ['tik', 1.9, 0.5], ['tik', 2.4, 0.5], ['tik', 2.9, 0.5], ['ses:anlatici-b3n0', 1.8, 1.6]]],
    ['b3gece', 5.0, [['ses:anlatici-b3n1', 0.3, 1.6], ['kalp', 0.4, 0.6], ['kalp', 1.4, 0.6], ['kalp', 2.4, 0.6], ['kalp', 3.4, 0.6], ['tik', 0.9, 0.35], ['tik', 1.9, 0.35], ['tik', 2.9, 0.35], ['tik', 3.9, 0.35]]],
    ['b3salon', 3.6, [['ses:hoca-b3h1', 0.3, 1.6], ['ses:can-b3c1', 1.6, 1.7]]],
    ['b3montaj', 5.6, [['ses:anlatici-b3n2', 0.2, 1.6], ['whoosh', 0.3, 0.25], ['whoosh', 0.86, 0.25], ['whoosh', 1.42, 0.25], ['punch1', 2.05, 0.45], ['punch2', 2.45, 0.45], ['punch3', 2.85, 0.45], ['tap', 3.9, 0.5], ['tap', 4.3, 0.5], ['tap', 4.7, 0.5], ['tap', 5.1, 0.5]]],
    ['b3mert', 4.2, [['punch2', 0.05, 0.45], ['swell', 0.3, 0.3], ['ses:mert-b3m1', 0.4, 1.6], ['kalp', 2.0, 0.8], ['ses:mert-b3m2', 2.4, 1.6], ['kalp', 3.0, 0.8], ['kalp', 3.8, 0.9]]],
    ['b3ev', 8.6, [['ses:anlatici-b3n3', 0.2, 1.6], ['whoosh', 1.6, 0.35], ['heavy', 2.1, 0.4], ['ses:anne-b3a1', 3.0, 1.6], ['heavy', 5.7, 0.5], ['ses:anne-b3a2', 5.8, 1.6]]],
    ['b3kim', 3.0, [['swell', 0.0, 0.4], ['ses:anlatici-b3n6', 0.15, 1.6], ['kalp', 0.8, 0.8], ['heavy', 1.3, 0.6]]],
    ['b3karar', 13.3, [['heavy', 0.25, 0.5], ['swell', 0.3, 0.35], ['ses:anlatici-b3n4', 0.5, 1.6], ['tap', 1.2, 0.4], ['tap', 1.8, 0.4], ['ses:anlatici-b3n5', 8.6, 1.6], ['chime', 8.45, 0.35]]],
  ],
  // Bölüm 3 (gerçeği anlat): Son Şans
  '3g': [
    ['c3soguk', 4.6, [['crowd_loop', 0.0, 0.35], ['kalp', 0.0, 0.9], ['ses:anlatici-c3say1', 0.1, 1.7], ['kalp', 1.0, 0.9], ['ses:anne-c3a0', 1.7, 1.8], ['heavy', 2.9, 0.7], ['ses:anlatici-c3n0', 3.1, 1.6], ['tik', 3.6, 0.4], ['tik', 4.1, 0.4]]],
    ['c3mutfak', 6.0, [['tik', 0.1, 0.3], ['ses:can-c3c1', 0.3, 1.7], ['tik', 1.1, 0.3], ['tik', 2.1, 0.3], ['kalp', 3.5, 0.7], ['whoosh', 3.7, 0.25], ['kalp', 4.5, 0.8], ['kalp', 5.4, 0.9]]],
    ['c3anne', 3.0, [['ses:anne-c3a1', 0.5, 1.7], ['heavy', 2.5, 0.6]]],
    ['c3giris', 3.4, [['punch1', 0.35, 0.5], ['ses:anlatici-c3n1', 0.2, 1.6], ['swell', 1.0, 0.3], ['tap', 0.4, 0.3], ['tap', 0.75, 0.3], ['tap', 1.1, 0.3]]],
    ['c3yuzyuze', 7.6, [['ses:anne-c3a2', 0.2, 1.7], ['heavy', 2.8, 0.4], ['ses:hoca-c3h1', 3.0, 1.7]]],
    ['c3sart', 3.2, [['kalp', 0.0, 0.6], ['ses:anne-c3a3', 0.3, 1.8], ['heavy', 2.75, 0.7]]],
    ['c3rakip', 4.0, [['ses:hoca-c3h2', 0.2, 1.7], ['swell', 1.2, 0.4], ['punch2', 1.25, 0.5], ['ses:mert-c3m1', 2.3, 1.8], ['kalp', 3.4, 0.9]]],
    ['c3final', 13.0, [['bell', 0.05, 0.5], ['crowd_loop', 0.0, 0.4], ['ses:anlatici-c3n2', 0.2, 1.6], ['punch3', 1.5, 0.6], ['heavy', 1.55, 0.6], ['ses:anlatici-c3say2', 2.0, 1.8], ['kalp', 2.1, 0.9], ['heavy', 2.95, 0.6], ['swell', 3.0, 0.35], ['ses:anlatici-c3n3', 3.3, 1.6], ['tap', 4.9, 0.4], ['tap', 5.5, 0.4], ['chime', 7.45, 0.35], ['ses:anlatici-c3n4', 7.6, 1.6]]],
  ],
  // Bölüm 4 (kalkar): Dokuz
  '4k': [
    ['c4dokuz', 5.0, [['kalp', 0.0, 0.9], ['ses:anlatici-c4say', 0.2, 1.8], ['kalp', 0.9, 0.9], ['kalp', 1.8, 0.9], ['ses:anne-c4a1', 2.1, 1.7], ['kalp', 2.7, 0.9], ['kalp', 3.3, 0.9], ['kalp', 3.8, 0.9], ['kalp', 4.25, 0.9], ['swell', 4.2, 0.4], ['whoosh', 4.65, 0.35]]],
    ['c4kalk', 3.8, [['roar', 0.3, 0.55], ['crowd_loop', 0.0, 0.4], ['slam', 0.7, 0.5], ['ses:mert-c4m1', 1.8, 1.8]]],
    ['c4dovus', 6.0, [['crowd_loop', 0.0, 0.35], ['whoosh', 0.95, 0.4], ['ses:hoca-c4h1', 1.3, 1.8], ['punch1', 2.72, 0.6], ['punch2', 3.02, 0.6], ['punch3', 3.32, 0.6], ['heavy', 3.72, 0.7], ['body', 4.25, 0.6], ['roar', 4.3, 0.6], ['bell', 4.6, 0.45]]],
    ['c4zafer', 4.0, [['applause', 0.0, 0.5], ['fanfare', 0.1, 0.35], ['ses:anne-c4a2', 0.6, 1.8]]],
    ['c4yabanci', 5.4, [['ses:anlatici-c4n1', 0.2, 1.6], ['swell', 2.5, 0.35], ['kalp', 3.0, 0.8], ['kalp', 3.9, 0.8], ['kalp', 4.7, 0.8]]],
    ['c4yuzles', 4.4, [['ses:anne-c4a3', 0.2, 1.8], ['kalp', 1.9, 0.7], ['ses:can-c4c1', 2.4, 1.8], ['tik', 3.9, 0.4]]],
    ['c4baba', 3.6, [['ses:baba-c4b1', 0.2, 1.9], ['heavy', 1.6, 0.8], ['swell', 1.62, 0.4], ['kalp', 2.2, 0.9], ['kalp', 2.9, 0.9]]],
    ['c4karar', 13.4, [['ses:anlatici-c4n2', 0.3, 1.6], ['heavy', 3.8, 0.5], ['swell', 3.85, 0.35], ['tap', 4.3, 0.4], ['tap', 4.9, 0.4], ['ses:anlatici-c4n3', 4.1, 1.6], ['chime', 8.75, 0.35], ['ses:anlatici-c4n4', 8.9, 1.6]]],
  ],
  // Bölüm 4 v2 (kalkar): Dokuz — maç bitmez, yumruk donar
  '4': [
    ['d4acilis', 5.0, [['kalp', 0.0, 0.8], ['ses:anlatici-d4say', 0.3, 1.5], ['kalp', 0.9, 0.8], ['kalp', 1.8, 0.7], ['ses:anne-d4a1', 2.0, 1.5], ['kalp', 3.2, 0.8], ['kalp', 3.7, 0.8], ['kalp', 4.15, 0.8], ['swell', 4.1, 0.35], ['whoosh', 4.65, 0.3]]],
    ['d4kalk', 3.8, [['roar', 0.3, 0.5], ['crowd_loop', 0.0, 0.3], ['slam', 0.7, 0.45], ['ses:mert-d4m1', 2.0, 1.6]]],
    ['d4golge', 3.0, [['ses:anlatici-d4n1', 0.2, 1.5], ['kalp', 2.6, 0.7]]],
    ['d4dovus', 5.4, [['crowd_loop', 0.0, 0.3], ['whoosh', 0.95, 0.35], ['ses:hoca-d4h1', 1.3, 1.6], ['punch1', 2.72, 0.5], ['punch2', 3.02, 0.5], ['punch3', 3.32, 0.5], ['heavy', 3.72, 0.55], ['roar', 3.9, 0.45]]],
    ['d4anne', 3.4, [['applause', 0.0, 0.3], ['kalp', 1.2, 0.7], ['ses:anne-d4a2', 1.6, 1.6], ['kalp', 3.0, 0.7]]],
    ['d4golge2', 2.6, [['ses:yabanci-d4y1', 0.3, 1.8], ['heavy', 1.9, 0.6]]],
    ['d4dikkat', 4.4, [['ses:can-d4c1', 0.3, 1.5], ['ses:anne-d4a3', 1.0, 1.6], ['kalp', 2.1, 0.6], ['ses:mert-d4m2', 2.4, 1.6], ['whoosh', 2.55, 0.45], ['heavy', 3.05, 0.8], ['swell', 3.07, 0.4]]],
    ['d4karar', 12.8, [['tap', 0.4, 0.4], ['ses:anlatici-d4n3', 0.6, 1.6], ['chime', 6.0, 0.3], ['ses:anlatici-d4n4', 6.2, 1.6]]],
  ],
  // Bölüm 4 v3 (kalkar): Dokuz — tamamen dövüş, son 3 saniyede donan iki yumruk
  '4d': [
    ['d4acilis', 5.0, [['kalp', 0.0, 0.8], ['ses:anlatici-d4say', 0.3, 1.5], ['kalp', 0.9, 0.8], ['kalp', 1.8, 0.7], ['ses:anne-d4a1', 2.0, 1.5], ['kalp', 3.2, 0.8], ['kalp', 3.7, 0.8], ['kalp', 4.15, 0.8], ['swell', 4.1, 0.35], ['whoosh', 4.65, 0.3]]],
    ['d4kalk', 3.8, [['roar', 0.3, 0.5], ['crowd_loop', 0.0, 0.3], ['slam', 0.7, 0.45], ['ses:mert-d4m1', 2.0, 1.6]]],
    ['e4baski', 4.2, [['crowd_loop', 0.0, 0.3], ['ses:mert-e4m1', 0.2, 1.6], ['punch1', 0.47, 0.45], ['punch2', 0.77, 0.45], ['punch3', 1.07, 0.5], ['body', 1.52, 0.6], ['heavy', 2.02, 0.5], ['ses:hoca-e4h1', 2.0, 1.6], ['ses:anne-e4a1', 3.1, 1.6]]],
    ['d4dovus', 5.4, [['crowd_loop', 0.0, 0.3], ['whoosh', 0.95, 0.35], ['ses:hoca-d4h1', 1.3, 1.6], ['punch1', 2.72, 0.5], ['punch2', 3.02, 0.5], ['punch3', 3.32, 0.5], ['heavy', 3.72, 0.55], ['roar', 3.9, 0.45]]],
    ['e4kose', 5.8, [['bell', 0.05, 0.55], ['applause', 0.1, 0.25], ['ses:can-e4c1', 0.6, 1.6], ['ses:hoca-e4h2', 2.3, 1.6], ['kalp', 4.85, 0.7], ['swell', 4.85, 0.35]]],
    ['e4son', 5.2, [['bell', 0.0, 0.5], ['crowd_loop', 0.0, 0.35], ['tik', 1.0, 0.35], ['punch1', 0.42, 0.45], ['whoosh', 1.0, 0.45], ['tik', 2.0, 0.35], ['heavy', 1.87, 0.6], ['kalp', 1.95, 0.7], ['tik', 3.0, 0.35], ['punch3', 3.02, 0.55], ['roar', 3.1, 0.4], ['tik', 4.0, 0.35], ['body', 3.65, 0.4]]],
    ['e4final', 4.2, [['kalp', 0.0, 0.8], ['ses:anlatici-e4n2', 0.2, 1.6], ['kalp', 0.8, 0.8], ['kalp', 1.5, 0.8], ['whoosh', 1.75, 0.45], ['heavy', 2.6, 0.8], ['swell', 2.62, 0.4]]],
    ['e4karar', 11.0, [['tap', 0.4, 0.4], ['ses:anlatici-e4n3', 0.6, 1.6], ['chime', 5.8, 0.3], ['ses:anlatici-e4n4', 6.0, 1.6]]],
  ],
  // Bölüm 5: Yükseliş — nakavt, oyundan gerçek görüntülerle yükseliş, şampiyon, karar ve indirme çağrısı
  '5': [
    ['f5ko', 4.4, [['crowd_loop', 0.0, 0.3], ['punch3', 0.3, 0.6], ['heavy', 0.3, 0.8], ['roar', 0.45, 0.6], ['body', 1.35, 0.6], ['ses:anlatici-f5n0', 1.5, 1.6]]],
    ['f5zafer', 4.3, [['bell', 0.05, 0.5], ['applause', 0.1, 0.4], ['fanfare', 0.2, 0.3], ['ses:anne-f5a1', 0.9, 1.6], ['ses:anlatici-f5n1', 2.0, 1.6]]],
    ['m5hub', 3.0, [['whoosh', 0.0, 0.4], ['chime', 0.15, 0.25], ['ses:anlatici-f5n2', 0.2, 1.6]]],
    ['m5kamp', 3.0, [['ses:anlatici-f5n3', 0.2, 1.6], ['whoosh', 1.05, 0.35], ['slam', 1.3, 0.3]]],
    ['m5giris', 1.3, [['roar', 0.05, 0.35], ['ses:anlatici-f5n4', 0.2, 1.6]]],
    ['m5mac', 3.8, [['crowd_loop', 0.0, 0.3], ['punch1', 0.25, 0.4], ['punch2', 0.7, 0.4], ['punch3', 1.15, 0.45], ['punch1', 1.6, 0.4], ['tap', 2.2, 0.4], ['heavy', 2.95, 0.5], ['roar', 3.0, 0.5]]],
    ['m5kemer', 3.0, [['fanfare', 0.0, 0.35], ['applause', 0.1, 0.3], ['ses:anlatici-f5n5', 0.2, 1.6]]],
    ['f5sampiyon', 10.6, [['ses:anlatici-f5n6', 0.2, 1.6], ['kalp', 2.6, 0.7], ['heavy', 2.65, 0.6], ['ses:sampiyon-f5s1', 2.9, 1.8], ['kalp', 6.3, 0.6], ['ses:sampiyon-f5s2', 6.5, 1.8]]],
    ['f5karar', 7.6, [['tap', 0.3, 0.4], ['ses:anlatici-f5n7', 0.4, 1.6], ['chime', 6.1, 0.3]]],
    ['m5cta', 5.0, [['swell', 0.0, 0.35], ['ses:anlatici-f5n8', 0.3, 1.7], ['chime', 1.8, 0.3]]],
  ],
  // Bölüm 6: Kamp — kırık el soğuk açılışı, 6 haftalık montaj, karar
  '6': [
    ['g6acilis', 3.6, [['punch1', 0.17, 0.5], ['punch2', 0.42, 0.5], ['heavy', 0.66, 0.9], ['slam', 0.67, 0.5], ['ses:can-g6c1', 0.7, 1.8], ['ses:hoca-g6h1', 1.45, 1.7], ['kalp', 2.2, 0.8], ['ses:anlatici-g6n0', 2.3, 1.6], ['kalp', 3.0, 0.8]]],
    ['g6soz', 3.9, [['ses:hoca-g6h2', 0.2, 1.7]]],
    ['g6montaj', 12.0, [['ses:anlatici-g6n1', 0.1, 1.6], ['whoosh', 2.0, 0.35], ['punch1', 2.17, 0.35], ['punch2', 2.42, 0.35], ['punch3', 2.67, 0.35], ['punch1', 2.92, 0.35], ['punch2', 3.22, 0.35], ['punch3', 3.52, 0.35], ['whoosh', 4.0, 0.35], ['whoosh', 6.0, 0.35], ['punch3', 6.17, 0.5], ['ses:mert-g6m1', 6.3, 1.7], ['ses:can-g6c2', 7.55, 1.8], ['whoosh', 8.0, 0.35], ['whoosh', 10.0, 0.35], ['heavy', 10.32, 0.5], ['heavy', 10.82, 0.5], ['heavy', 11.32, 0.6]]],
    ['g6hazir', 2.6, [['ses:hoca-g6h3', 0.5, 1.8], ['chime', 0.9, 0.35], ['fanfare', 0.95, 0.25]]],
    ['g6kirik', 4.9, [['ses:anlatici-g6n2', 0.1, 1.6], ['punch1', 1.62, 0.5], ['punch2', 1.87, 0.5], ['heavy', 2.11, 0.9], ['slam', 2.12, 0.5], ['ses:can-g6c1', 2.15, 1.8], ['kalp', 2.7, 0.7], ['ses:hoca-g6h4', 2.95, 1.7], ['kalp', 3.5, 0.7], ['kalp', 4.2, 0.7]]],
    ['g6karar', 9.6, [['tap', 0.3, 0.4], ['ses:anlatici-g6n3', 0.4, 1.6], ['chime', 5.95, 0.3], ['ses:anlatici-g6n4', 6.1, 1.6]]],
  ],
  // Bölüm 7: Erteleme — şampiyonun açıklaması, iyileşme, yeni rakip Mert
  '7': [
    ['h7acilis', 3.0, [['flash', 0.1, 0.4], ['flash', 0.45, 0.35], ['flash', 0.9, 0.35], ['ses:sampiyon-h7s1', 0.5, 1.8], ['flash', 1.5, 0.3], ['heavy', 2.0, 0.4], ['flash', 2.1, 0.3], ['kalp', 2.3, 0.6]]],
    ['h7ev', 4.6, [['ses:can-h7c1', 0.4, 1.7], ['tap', 1.2, 0.3], ['ses:anne-h7a1', 2.3, 1.7], ['kalp', 3.6, 0.5]]],
    ['h7iyiles', 6.0, [['ses:anlatici-h7n1', 0.2, 1.6], ['whoosh', 2.0, 0.35], ['whoosh', 4.0, 0.35], ['ses:anlatici-h7n2', 3.6, 1.6], ['punch1', 4.32, 0.45], ['punch2', 4.77, 0.45], ['punch3', 5.22, 0.5], ['heavy', 5.62, 0.6], ['tik', 5.0, 0.4], ['tik', 5.5, 0.4]]],
    ['h7haber', 4.0, [['punch1', 0.22, 0.4], ['tap', 0.05, 0.3], ['ses:hoca-h7h1', 0.6, 1.7], ['ses:can-h7c2', 3.3, 1.8], ['kalp', 3.5, 0.7]]],
    ['h7mert', 4.2, [['ses:mert-h7m1', 1.0, 1.8], ['kalp', 2.0, 0.7], ['heavy', 2.62, 0.8], ['swell', 2.65, 0.4], ['kalp', 3.2, 0.8], ['kalp', 3.9, 0.8]]],
    ['h7karar', 9.8, [['tap', 0.3, 0.4], ['ses:anlatici-h7n3', 0.4, 1.6], ['chime', 5.75, 0.3], ['ses:anlatici-h7n4', 5.9, 1.6]]],
  ],
  '8': [
    ['i8kabul', 5.2, [['kalp', 0.0, 0.5], ['ses:mert-i8m1', 0.3, 1.8], ['ses:can-i8c1', 2.6, 1.8], ['kalp', 3.2, 0.6], ['ses:mert-i8m2', 3.5, 1.8], ['heavy', 4.75, 0.6], ['swell', 4.6, 0.35]]],
    ['i8kamp', 4.0, [['ses:anlatici-i8n1', 0.2, 1.6], ['body', 0.22, 0.45], ['body', 0.52, 0.45], ['body', 0.82, 0.45], ['body', 1.12, 0.5], ['body', 1.47, 0.55], ['chime', 0.3, 0.3], ['whoosh', 2.0, 0.35], ['punch1', 2.22, 0.4], ['punch2', 2.62, 0.4], ['punch1', 3.07, 0.4], ['punch3', 3.52, 0.45], ['chime', 2.3, 0.3]]],
    ['i8giris', 4.2, [['crowd_loop', 0, 0.45], ['heavy', 0.03, 0.8], ['whoosh', 0.05, 0.5], ['roar', 0.1, 0.6], ['whoosh', 0.45, 0.45], ['fanfare', 0.2, 0.35], ['ses:anlatici-i8n2', 0.6, 1.6], ['applause', 1.4, 0.35], ['swell', 1.5, 0.35], ['bell', 3.4, 0.65]]],
    ['i8dovus', 7.4, [['crowd_loop', 0, 0.4], ['punch1', 0.62, 0.55], ['punch2', 0.92, 0.55], ['punch3', 1.27, 0.6], ['heavy', 1.72, 0.6], ['roar', 1.8, 0.45], ['whoosh', 2.4, 0.4], ['bell', 2.75, 0.5], ['punch3', 3.32, 0.7], ['punch1', 3.62, 0.7], ['body', 3.97, 0.75], ['punch2', 4.42, 0.75], ['heavy', 4.87, 0.85], ['slam', 4.9, 0.4], ['kalp', 5.1, 0.7], ['ses:sampiyon-i8s1', 5.2, 1.8], ['ses:can-i8c2', 6.35, 1.8], ['kalp', 6.6, 0.7]]],
    ['i8havlu', 4.4, [['kalp', 0.0, 0.6], ['ses:hoca-i8h1', 0.2, 1.8], ['kalp', 1.0, 0.6], ['kalp', 2.0, 0.7], ['ses:mert-i8m3', 3.0, 1.9], ['heavy', 3.9, 0.8], ['flash', 3.9, 0.4]]],
    ['i8karar', 9.4, [['tap', 0.3, 0.4], ['ses:anlatici-i8n3', 0.4, 1.6], ['chime', 5.0, 0.3], ['ses:anlatici-i8n4', 5.1, 1.6]]],
  ],
  '9': [
    ['j9havlu', 4.6, [['crowd_loop', 0, 0.35], ['kalp', 0.0, 0.6], ['ses:can-j9c1', 0.2, 1.9], ['whoosh', 0.6, 0.35], ['ses:can-j9c2', 1.0, 1.9], ['kalp', 2.5, 0.5]]],
    ['j9kontra', 4.6, [['crowd_loop', 0, 0.4], ['swell', 0.9, 0.45], ['whoosh', 1.65, 0.5], ['ses:can-j9c3', 1.6, 2.0], ['punch3', 2.2, 1.0], ['heavy', 2.21, 0.9], ['roar', 2.35, 0.6], ['kalp', 3.2, 0.5]]],
    ['j9kombo', 4.0, [['crowd_loop', 0, 0.4], ['punch1', 0.3, 0.6], ['punch2', 0.55, 0.65], ['punch3', 0.85, 0.7], ['whoosh', 1.25, 0.5], ['heavy', 1.4, 1.0], ['slam', 1.75, 0.7], ['roar', 1.5, 0.8], ['applause', 1.7, 0.45], ['ses:anlatici-j9n1', 1.7, 1.7]]],
    ['j9sayim', 4.6, [['crowd_loop', 0, 0.35], ['ses:anlatici-j9n2', 0.0, 1.7], ['kalp', 0.2, 0.5], ['kalp', 1.2, 0.6], ['heavy', 2.3, 0.4], ['ses:sampiyon-j9s1', 3.3, 1.9], ['bell', 4.2, 0.7]]],
    ['j9kose', 7.2, [['crowd_loop', 0, 0.3], ['ses:hoca-j9h1', 0.2, 1.9], ['ses:can-j9c4', 2.1, 1.9], ['kalp', 4.8, 0.5], ['ses:mert-j9m1', 5.4, 1.9], ['swell', 5.4, 0.35]]],
    ['j9karar', 9.2, [['tap', 0.3, 0.4], ['ses:anlatici-j9n3', 0.4, 1.6], ['chime', 5.5, 0.3], ['ses:anlatici-j9n4', 5.6, 1.6]]],
  ],
  '10': [
    ['k10zil', 5.6, [['crowd_loop', 0, 0.35], ['bell', 0.1, 0.6], ['kalp', 1.2, 0.5], ['whoosh', 2.45, 0.3], ['ses:can-k10c1', 2.6, 1.9], ['kalp', 4.4, 0.5]]],
    ['k10baski', 5.4, [['crowd_loop', 0, 0.4], ['ses:sampiyon-k10s1', 0.3, 1.9], ['punch1', 0.4, 0.45], ['punch2', 0.9, 0.5], ['punch3', 1.5, 0.55], ['ooh', 1.6, 0.35], ['punch1', 2.4, 0.45], ['ses:hoca-k10h1', 3.2, 1.9], ['punch2', 4.2, 0.5]]],
    ['k10an', 4.8, [['crowd_loop', 0, 0.35], ['kalp', 0.5, 0.6], ['swell', 0.6, 0.45], ['ses:can-k10c2', 1.05, 2.0], ['whoosh', 1.75, 0.5], ['punch3', 2.0, 1.0], ['heavy', 2.01, 0.9], ['roar', 2.15, 0.6], ['ses:anlatici-k10n1', 2.7, 1.7]]],
    ['k10bitir', 4.4, [['crowd_loop', 0, 0.4], ['punch1', 0.3, 0.6], ['punch2', 0.6, 0.65], ['roar', 0.7, 0.4], ['whoosh', 1.3, 0.5], ['slam', 1.45, 0.8], ['heavy', 1.46, 0.9], ['ooh', 1.6, 0.5], ['ses:anlatici-k10n2', 1.7, 1.7], ['kalp', 3.2, 0.6]]],
    ['k10bogaz', 5.6, [['kalp', 0.0, 0.7], ['ses:sampiyon-k10s2', 0.3, 1.9], ['kalp', 0.85, 0.7], ['kalp', 1.7, 0.75], ['ses:can-k10c3', 1.8, 2.0], ['kalp', 2.55, 0.8], ['kalp', 3.4, 0.85], ['tik', 3.6, 0.4], ['kalp', 4.25, 0.9], ['tik', 4.4, 0.45], ['kalp', 5.0, 0.95], ['tik', 5.2, 0.5]]],
    ['k10karar', 10.4, [['heavy', 0.2, 0.5], ['tap', 0.3, 0.4], ['ses:anlatici-k10n3', 0.4, 1.6], ['chime', 6.2, 0.3], ['ses:anlatici-k10n4', 6.3, 1.6]]],
  ],
  // Sinematik fragman (reklam)
  fr: [
    ['fr1', 3.0, [['heavy', 0.0, 0.45], ['ses:anlatici-f1', 0.3, 1.6]]],
    ['fr2', 2.4, [['heavy', 0.0, 0.4], ['punch3', 0.72, 0.8], ['ooh', 0.8, 0.35], ['slam', 1.9, 0.6], ['ses:anlatici-f2', 0.95, 1.6]]],
    ['fr3', 2.9, [['swell', 0.2, 0.35], ['ses:can-b2c1', 1.35, 1.7]]],
    ['fr4', 3.2, [['heavy', 0.0, 0.4], ['ses:anlatici-f3', 0.15, 1.6], ['whoosh', 0.2, 0.3], ['whoosh', 0.5, 0.3], ['punch1', 1.0, 0.45], ['punch2', 1.3, 0.45], ['tap', 1.9, 0.5], ['tap', 2.2, 0.5], ['tap', 2.5, 0.5], ['tap', 2.8, 0.5]]],
    ['fr5', 2.9, [['bell', 0.05, 0.55], ['crowd_loop', 0, 0.3], ['ses:anlatici-f4', 0.2, 1.6], ['punch1', 1.6, 0.4], ['punch3', 2.2, 0.45]]],
    ['fr6', 2.6, [['roar', 0.0, 0.6], ['fanfare', 0.05, 0.4], ['ses:anlatici-f5', 0.15, 1.6]]],
    ['fr7', 2.6, [['tap', 0.0, 0.4], ['tap', 0.55, 0.4], ['tap', 1.1, 0.4], ['tap', 1.65, 0.4], ['ses:anlatici-f6', 0.2, 1.6]]],
    ['fr8', 4.0, [['heavy', 0.1, 0.6], ['ses:anlatici-f7', 0.3, 1.6], ['chime', 1.6, 0.35]]],
  ],
};
const SAHNE = BOLUMLER[BOLUM];
// Bölüm/fragman müziği: seri için kısık menü müziği + sona doğru epik giriş; fragman için baştan epik müzik
const FRAGMAN = BOLUM === 'fr';
const tmp = `${KARE}/_video`;
mkdirSync(tmp, { recursive: true });
const ff = (args) => execFileSync(FF, ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
let at = 0;
const audio = [];
const list = [];
for (const [ad, d, sesler] of SAHNE) {
  const n = readdirSync(`${KARE}/${ad}`).filter((f) => f.endsWith('.jpg')).length;
  const f = `${tmp}/${ad}.mp4`;
  // Kısa giriş/çıkış kararması (kesmeler sert ama göz yormasın)
  ff(['-framerate', String(FPS), '-i', `${KARE}/${ad}/%05d.jpg`, '-vf', `fade=t=in:st=0:d=0.12,fade=t=out:st=${(n / FPS - 0.12).toFixed(2)}:d=0.12,format=yuv420p`, '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-r', String(FPS), `${f}.tmp.mp4`]);
  renameSync(`${f}.tmp.mp4`, f);
  list.push(`file '${f}'`);
  for (const [s, o, v] of sesler) audio.push([s.startsWith('ses:') ? `${SES}/${s.slice(4)}.mp3` : `${SND}${s}.wav`, at + o, v]);
  at += n / FPS;
}
writeFileSync(`${tmp}/liste.txt`, list.join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', `${tmp}/liste.txt`, '-c', 'copy', `${tmp}/goruntu.mp4`]);
// Müzik: gergin alt zemin (menü müziği kısık), karar anında yükselen davul girişi
if (FRAGMAN) {
  // Karanlık alt zemin; kafese girince epik giriş, kapanışta rock vuruşu
  audio.push([`${SND}music_menu.wav`, 0, 0.2, true]);
  audio.push([`${SND}giris_epik.wav`, 11.5, 0.42]);
  audio.push([`${SND}giris_rock.wav`, at - 5.0, 0.32]);
} else if (BOLUM === '6') {
  // Kamp montajında epik müzik
  audio.push([`${SND}music_menu.wav`, 0, 0.14, true]);
  audio.push([`${SND}giris_epik.wav`, 7.5, 0.32]);
  audio.push([`${SND}giris_epik.wav`, 14.3, 0.3]);
  audio.push([`${SND}giris_epik.wav`, at - 9.6, 0.2]);
} else {
  audio.push([`${SND}music_menu.wav`, 0, 0.16, true]);
  audio.push([`${SND}giris_epik.wav`, at - 11.2, 0.22]);
}
const ins = audio.flatMap(([f, , , loop]) => (loop ? ['-stream_loop', '-1', '-i', f] : ['-i', f]));
const fc = audio.map(([, o, v], i) => `[${i + 1}:a]adelay=${Math.round(o * 1000)}|${Math.round(o * 1000)},volume=${v}[a${i}]`).join(';') +
  `;${audio.map((_, i) => `[a${i}]`).join('')}amix=inputs=${audio.length}:duration=longest:normalize=0,atrim=0:${at.toFixed(2)},afade=t=out:st=${(at - 0.8).toFixed(2)}:d=0.8,alimiter=limit=0.95[aout]`;
ff(['-i', `${tmp}/goruntu.mp4`, ...ins, '-filter_complex', fc, '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', `${OUT}.tmp.mp4`]);
renameSync(`${OUT}.tmp.mp4`, OUT);
console.log('✅', OUT, at.toFixed(1), 'sn');
