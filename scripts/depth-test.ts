// Derinlik testi: uzanma/duruş avantajı, eski sakatlık hedefi, duruş değiştirme kararı, maç analizi,
// kas hafızası, kontrat maddeleri, menajer komisyonu ve olaylar. Çalıştırma: npx tsx scripts/depth-test.ts
import { createGame, rollStartingStats } from '../src/engine/character';
import { analyze, clausedPay, DEPTH_EVENTS, depthAfterFight, depthCampMods, depthPurse, superFightOpponent, toggleClause } from '../src/engine/depth';
import { chooseTactic, nextRound, resolveCritical, resolveDecision, startFight } from '../src/engine/fight';
import { randInt, pick, setSeed } from '../src/engine/rng';
import type { Fizik } from '../src/engine/tape';
import { muscleMemory } from '../src/engine/techniques';
import { STAT_KEYS, type FightState, type GameState, type Opponent, type Stats, type Tactic } from '../src/engine/types';

setSeed(7);
const st = (v: number): Stats => Object.fromEntries(STAT_KEYS.map((k) => [k, v])) as Stats;
const opp: Opponent = { id: 'o1', ad: 'A', soyad: 'B', lakap: '', uyruk: 'ABD', stil: 'boks', kisilik: '', stats: st(60), rekor: { g: 10, m: 2, b: 0 }, rank: 5, champion: false, rivalry: 0, karsilasma: 0 } as Opponent;
const TACS: Tactic[] = ['baski', 'kontra', 'mesafe', 'clinch', 'takedown'];
let decisions = 0;
let durus = 0;

function run(fizik: Fizik | undefined, tacs: Tactic[], n = 600) {
  let w = 0;
  for (let i = 0; i < n; i++) {
    let fs: FightState = startFight({ pStats: st(60), pAd: 'P', koseAdi: 'K', opp: JSON.parse(JSON.stringify(opp)), mods: { stats: {}, plan: 'ayakta', planUyum: false, oppStats: {}, fizik: fizik ? { ...fizik } : undefined }, maxRaunt: 3, unvanMaci: false, anaMac: false });
    let g = 0;
    while (fs.durum !== 'bitti' && g++ < 300) {
      if (fs.durum === 'taktik') fs = chooseTactic(fs, pick(tacs));
      else if (fs.durum === 'kritik') fs = resolveCritical(fs, 0);
      else if (fs.durum === 'karar') {
        decisions++;
        if (fs.karar?.tip === 'durus') durus++;
        fs = resolveDecision(fs, randInt(0, fs.karar!.secenekler.length - 1));
      } else if (fs.durum === 'rauntSonu') fs = nextRound(fs);
      else break;
    }
    if (fs.sonuc?.kazanan === 'p') w++;
    if (i === 0) {
      const a = analyze({} as GameState, fs, fs.sonuc?.kazanan === 'p');
      if (!a.satirlar.length) throw new Error('analiz boş');
    }
  }
  return Math.round((w / n) * 100);
}
const base: Fizik = { erim: 0, pDurus: 'orthodox', oDurus: 'orthodox' };
console.log('Eşit fizik, mesafe/kontra:', run(base, ['mesafe', 'kontra']), '%');
console.log('+10 cm uzanma, mesafe/kontra:', run({ ...base, erim: 10 }, ['mesafe', 'kontra']), '%');
console.log('-10 cm uzanma, mesafe/kontra:', run({ ...base, erim: -10 }, ['mesafe', 'kontra']), '%');
console.log('-10 cm uzanma, baskı/clinch:', run({ ...base, erim: -10 }, ['baski', 'clinch']), '%');
console.log('Solak vs orthodox:', run({ ...base, pDurus: 'southpaw' }, TACS), '%  / orthodox vs solak:', run({ ...base, oDurus: 'southpaw' }, TACS), '%');
console.log('Eski sakatlık hedefte (diz):', run({ ...base, hedefIz: 'gures' }, TACS), '%  / fizik yok:', run(undefined, TACS), '%');
console.log(`Karar anı: ${decisions}, duruş kararı: ${durus}`);

// Kariyer tarafı
const input = { ad: 'Test', soyad: 'Kişi', lakap: '', uyruk: 'tr', memleket: '', yas: 25, siklet: 'welter' as const, gecmis: 'boks' as const, hikaye: '' };
const s = createGame(input, rollStartingStats(input));
s.stage = 'ufc';
s.para = 1_000_000;
s.pending.rakip = { ...opp };
s.derin = { neden: 'para', ajan: 'buyuk', hocalar: ['gures', 'boks'], spar: 'ikiz', butce: { koc: 3, beslenme: 1, toparlanma: 0 } };
const mods: Partial<Record<string, number>> = {};
const om: Partial<Record<string, number>> = {};
depthCampMods(s, mods, om);
console.log('Kamp modları', mods, 'rakip', om, 'para', s.para);
const before = s.para;
console.log(depthPurse(s, opp, 100_000, true, true, 70), 'para farkı', s.para - before);
s.pending.teklifler = [{ id: 't', org: 'ufc', dovus: 3, kalan: 3, ucret: 100_000, bonus: 100_000, munhasir: true, pazarlikYapildi: false, not: '' }];
toggleClause(s, 't', 'ppv');
toggleClause(s, 't', 'kazanBonus');
toggleClause(s, 't', 'rovans');
console.log('Maddeler', s.pending.teklifler[0].maddeler, clausedPay(s.pending.teklifler[0]));
console.log(depthAfterFight(s, undefined, { ...opp, superMac: true }, true, false, true));
console.log('Hayran', s.derin.hayran);
s.sampiyon = true;
s.derin.superMac = true;
console.log('Süper maç rakibi:', superFightOpponent(s, { ...opp, stats: st(70) })?.etiket);
for (const [id, ev] of Object.entries(DEPTH_EVENTS)) {
  const k = ev.kur(s);
  for (let i = 0; i < k.secenekler.length; i++) {
    const c = JSON.parse(JSON.stringify(s)) as GameState;
    ev.uygula(c, i, k.params);
  }
  console.log('olay ok', id, k.secenekler.length);
}
s.teknik = { jab: { sv: 3, xp: 0 } } as GameState['teknik'];
s.teknikSon = { jab: 0 };
s.rekor = { ...s.rekor, g: 20, m: 0, b: 0 };
console.log(muscleMemory(s), s.teknik);
