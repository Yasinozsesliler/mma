// Yeraltı dövüşleri: resmi takvim dışında, nakit ödüllü, kayıtsız ve kuralları esnek kapalı kapı maçları.
// Kazanırsan para ve sertlik (çene +1), kaybedersen az para; her iki durumda da sakatlık riski yüksek.
// Organizasyon öğrenirse matchmaker ilişkisi ve popülerlik düşer. Karneye ve sıralamaya yazılmaz.
import { L, LOC } from '../i18n';
import { addStat, advanceWeeks, statAverage } from './character';
import { mmAdd } from './matchmakerRel';
import { chance, clamp, pick, randInt } from './rng';
import type { GameState, StatKey } from './types';

const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
const PLACES = [L("terk edilmiş bir fabrikanın bodrumu"), L("liman deposu"), L("şehir dışında bir çiftlik ahırı"), L("bir gece kulübünün arka salonu"), L("kapalı bir otoparkın en alt katı")];
const RIVALS = [L("“Kasap” lakaplı eski bir ağır sıklet"), L("adı bilinmeyen bir sokak dövüşçüsü"), L("cezalı bir eski profesyonel"), L("kulüp kapısındaki fedailerin en irisi"), L("bölgenin yenilmez yeraltı şampiyonu")];

export function maybeUnderground(s: GameState) {
  if (s.yeralti || s.stage === 'amator' || s.sampiyon || !chance(0.1)) return;
  const odul = Math.round(({ bolgesel: 6000, buyuk: 18000, ufc: 45000, amator: 0 }[s.stage] * (0.8 + Math.random() * 0.6)) / 500) * 500;
  s.yeralti = { hafta: s.hafta, odul, yer: pick(PLACES), rakip: pick(RIVALS), guc: Math.round(statAverage(s.fighter.stats) + randInt(-8, 6)) };
}

export const undergroundOpen = (s: GameState) => !!s.yeralti && s.hafta - s.yeralti.hafta <= 6;
export const undergroundWinP = (s: GameState) => clamp(0.5 + (statAverage(s.fighter.stats) - (s.yeralti?.guc ?? 0)) / 40, 0.2, 0.85);

export function acceptUnderground(s: GameState): string {
  const y = s.yeralti;
  if (!y) return '';
  s.yeralti = undefined;
  const out: string[] = [];
  advanceWeeks(s, 1);
  const won = chance(undergroundWinP(s));
  if (won) {
    s.para += y.odul;
    addStat(s.fighter.stats, 'cene', 1);
    out.push(L("🩸 {0} karşısında ayakta kalan sendin. Zarfta {1} nakit var. Sokak seni sertleştirdi (çene +1).", [y.rakip, $(y.odul)]));
  } else {
    s.para += Math.round(y.odul * 0.2);
    out.push(L("🩸 Bu gece kaybettin. Elin boş değil ama ({0}), yüzün gibi gururun da yara aldı.", [$(y.odul * 0.2)]));
  }
  if (chance(won ? 0.3 : 0.5)) {
    const stat = pick<StatKey>(['vurus', 'gures', 'kondisyon', 'hiz']);
    s.sakatliklar.push({ ad: L("Yeraltı yarası"), hafta: randInt(2, 5), stat, ceza: 2 });
    out.push(L("🚑 Kuralsız maçın bedeli: sakatlandın."));
  }
  if (chance(0.25)) {
    mmAdd(s, -10);
    s.populerlik = clamp(s.populerlik - 3, 0, 100);
    s.haberler.unshift(L("📸 {0} yeraltı maçında görüntülendi! Organizasyon çok kızgın.", [s.fighter.soyad]));
    out.push(L("📸 Biri telefonla çekmiş: organizasyon öğrendi (matchmaker -10, popülerlik -3)."));
  }
  return out.join('\n');
}

export function declineUnderground(s: GameState) {
  s.yeralti = undefined;
}
