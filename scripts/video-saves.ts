// Tanıtım/oynanış videosu için sahne kayıtları üretir (gerçek motorla): /tmp/vsave/*.json
// Çalıştırma: npx tsx scripts/video-saves.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { createGame, rollStartingStats } from '../src/engine/character';
import { campChoose } from '../src/engine/camp';
import { finishFight, findNextFight, pickOpponent } from '../src/engine/career';
import { DEPTH_EVENTS } from '../src/engine/depth';
import { chooseTactic, nextRound, resolveCritical, resolveDecision } from '../src/engine/fight';
import { setSeed } from '../src/engine/rng';
import type { GameState, Tactic } from '../src/engine/types';

setSeed(42);
const out = '/tmp/vsave';
mkdirSync(out, { recursive: true });
const clone = (s: GameState) => JSON.parse(JSON.stringify(s)) as GameState;
const save = (n: string, s: GameState) => writeFileSync(`${out}/${n}.json`, JSON.stringify(s));

const input = { ad: 'Yasin', soyad: 'Demir', lakap: 'Kartal', uyruk: 'tr', memleket: 'İstanbul', yas: 26, siklet: 'welter' as const, gecmis: 'gures' as const, hikaye: '' };
const st = rollStartingStats(input);
(Object.keys(st) as (keyof typeof st)[]).forEach((k) => (st[k] = Math.max(st[k], 62)));
const base = createGame(input, st);
const s = base;
s.stage = 'buyuk';
s.contract = { org: 'pfl', kalan: 2, ucret: 16000, bonus: 8000, munhasir: true };
s.rank = 6;
s.para = 85_000;
s.populerlik = 48;
s.rekor = { ...s.rekor, g: 12, m: 2, b: 0, ko: 5, sub: 3 };
s.gecmis = Array.from({ length: 14 }, (_, i) => ({ rakip: `Rakip ${i}`, org: 'pfl' as const, sonuc: (i % 7 === 3 ? 'M' : 'G') as 'G' | 'M', yontem: 'KO', raunt: 2, yas: 24 + Math.floor(i / 5) }));
s.izler = [{ bolge: 'gures', ad: 'Menisküs yırtığı', yas: 25 }];
s.fighter.durus = 'southpaw';
s.phase = 'hub';
s.derin = {
  neden: 'intikam',
  ajan: 'kurnaz',
  ajanKesinti: 21000,
  ajanFark: true,
  hocalar: ['boks', 'jitsu'],
  spar: 'ikiz',
  butce: { koc: 2, beslenme: 1, toparlanma: 1 },
  sadakat: 25,
  hayran: { yerel: 52, dunya: 18, sert: 30 },
  basin: { arda: 2, nora: -2, diego: 0 },
  analiz: {
    iyi: 'takedown',
    kotu: 'mesafe',
    odak: 'vurus',
    satirlar: ['✅ İşe yarayan: Takedown (6 başarılı an)', '❌ İşe yaramayan: Mesafe (-3)', '🦵 Bacağına çok tekme yedin.', '📋 Köşenin önerisi: sıradaki kampta Vuruş odaklı çalış (odaklanırsan +1).'],
  },
};
s.haberler.unshift('🕵️ Muhasebecin hesapları inceledi: menajerin bugüne kadar $21.000 çalmış! Kariyer masasından onu kovabilirsin.');
save('1-hub', s);

// 2) "Neden dövüşüyorsun?" olayı
const e = clone(s);
e.derin = { ...e.derin, neden: undefined };
const ev = DEPTH_EVENTS['dr:neden'];
e.pending.olay = { id: 'dr:neden', ...ev.kur(e) };
e.phase = 'event';
save('2-neden', e);

// 3) Kontrat teklifleri (maddeler)
const o = clone(s);
o.contract!.kalan = 0;
o.pending.teklifler = [
  { id: 't1', org: 'pfl', dovus: 4, kalan: 4, ucret: 18500, bonus: 9200, munhasir: true, pazarlikYapildi: false, not: 'PFC seni elinde tutmak istiyor. Sadakatin ücrete yansıdı.' },
  { id: 't2', org: 'one', dovus: 3, kalan: 3, ucret: 21000, bonus: 10500, munhasir: true, pazarlikYapildi: false, not: 'Rakip organizasyon kapıda: paralı askere iyi para.' },
  { id: 't3', org: 'mvp', dovus: 2, kalan: 2, ucret: 26000, bonus: 6500, munhasir: false, pazarlikYapildi: false, not: 'Kısa ve gösterişli bir kontrat.' },
];
o.pending.teklifMetni = 'Kontratın bitti. Menajerin üç teklifle geldi.';
o.phase = 'teklifler';
save('3-teklif', o);

// 4) Tartı (duruş, uzanma, eski sakatlık hedefi)
const t = clone(s);
findNextFight(t);
const opts = t.pending.secenekler!;
opts[0].stats.iq = 72;
pickOpponent(t, 0);
const k = t.pending.kamp!;
k.yer = 'salon';
k.focus = 'vurus';
k.plan = 'ayakta';
k.intensity = 'orta';
k.kilo = 'normal';
k.pKilo = 77.0;
k.oKilo = 76.9;
k.tartiMetni = '⚖️ Tartı\nİkiniz de limitin altında. Yarın gece kafes kapısı kapanacak.';
k.step = 'tarti';
save('4-tarti', t);

// 5) Maç sonu (gerçek maç simülasyonu): kararla kazanılan uzun bir maç aranır
let f = clone(t);
for (let seed = 1; seed < 200; seed++) {
  setSeed(seed);
  const c = clone(t);
  const r = playFight(c);
  if (r) {
    f = c;
    break;
  }
}
console.log('maç', f.pending.dovus?.sonuc);
finishFight(f);
save('5-macsonu', f);

function playFight(f: GameState): boolean {
campChoose(f, 0); // tartı → yüz yüze
campChoose(f, 'saygili');
campChoose(f, 'hazir');
let g = 0;
while (f.phase !== 'dovus' && g++ < 10) campChoose(f, 'basla');
let fs = f.pending.dovus!;
const deck: Tactic[] = ['takedown', 'mesafe', 'baski', 'kontra', 'mesafe'];
g = 0;
while (fs.durum !== 'bitti' && g++ < 400) {
  if (fs.durum === 'taktik') fs = chooseTactic(fs, deck[g % deck.length]);
  else if (fs.durum === 'kritik') fs = resolveCritical(fs, 0);
  else if (fs.durum === 'karar') fs = resolveDecision(fs, 0);
  else if (fs.durum === 'rauntSonu') fs = nextRound(fs);
  else break;
}
f.pending.dovus = fs;
return fs.sonuc?.kazanan === 'p' && fs.raunt >= 3 && !!fs.taktikBasari && Object.values(fs.taktikBasari).some((v) => (v ?? 0) < 0);
}
console.log('analiz', f.derin?.analiz?.satirlar);

// Karşılaştırma için ikinci yuvada emekli bir kariyer
const inp2 = { ad: 'Emre', soyad: 'Çelikkol', lakap: 'Demir Yumruk', uyruk: 'tr', memleket: 'Bursa', yas: 34, siklet: 'orta' as const, gecmis: 'boks' as const, hikaye: '' };
const e2 = createGame(inp2, rollStartingStats(inp2));
e2.stage = 'ufc';
e2.contract = { org: 'ufc', kalan: 0, ucret: 120000, bonus: 120000, munhasir: true };
e2.rekor = { ...e2.rekor, g: 27, m: 4, b: 1, ko: 15, sub: 2 };
e2.kemerler = [{ org: 'ufc', siklet: 'orta', hafta: 300, yas: 30, savunma: 4, aktif: false }, { org: 'pfl', siklet: 'orta', hafta: 180, yas: 28, savunma: 2, aktif: false }];
e2.populerlik = 92;
e2.phase = 'emeklilik';
writeFileSync(`${out}/slot2.json`, JSON.stringify(e2));
