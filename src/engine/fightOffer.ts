// Maç teklifi masası: her rakip seçeneği bir teklif kartıdır (kısa haber, eliminatör, unvan, ana maç, standart).
// Teklif türü ücreti çarpar; oyuncu ücret ve (büyük maçlarda) PPV payı için birer kez pazarlık edebilir.
// Başarı popülerlik, sıralama ve seriye bağlı; başarısız pazarlık popülerlik -1 ve o konuda kapanış demektir.
import { boxPurseMult } from './boxing';
import { L } from '../i18n';
import { isBigFight } from './hype';
import { chance, clamp } from './rng';
import { mmAdd, mmRel } from './matchmakerRel';
import type { GameState, Opponent } from './types';

export type OfferKind = 'kisa' | 'eliminator' | 'unvan' | 'ana' | 'standart';
export type Haggle = 'ucret' | 'ppv';

export const OFFER_KIND: Record<OfferKind, { ad: () => string; renk: string; carpan: number; not: () => string }> = {
  unvan: { ad: () => L("UNVAN MAÇI"), renk: '#e8b85a', carpan: 1.5, not: () => L("Kemer masada. Ücret ve PPV payı en yüksek seviyede.") },
  eliminator: { ad: () => L("ŞAMPİYONLUK ELİMİNATÖRÜ"), renk: '#ff8a3c', carpan: 1.2, not: () => L("Kazanan kemer maçına gider.") },
  kisa: { ad: () => L("KISA SÜRELİ TEKLİF"), renk: '#ff5a5f', carpan: 1.25, not: () => L("Kamp kısa ama organizasyon ekstra ödüyor.") },
  ana: { ad: () => L("ANA MAÇ"), renk: '#c86bff', carpan: 1.15, not: () => L("Büyük maç: hype ve PPV satışı devrede.") },
  standart: { ad: () => L("STANDART MAÇ"), renk: '#8a96a8', carpan: 1, not: () => L("Normal kamp süresi, kontrattaki ücret.") },
};

export function offerKind(s: GameState, o: Opponent): OfferKind {
  if (o.champion || s.sampiyon) return 'unvan';
  if (o.eleme) return 'eliminator';
  if ((o.macHafta ?? 6) <= 3) return 'kisa';
  if (isBigFight(s, o)) return 'ana';
  return 'standart';
}

/** Ücret çarpanı: teklif türü × zorluk × pazarlık kazancı. */
export function offerMult(s: GameState, o: Opponent) {
  const zor = o.zorluk === 1 ? 1.1 : o.zorluk === -1 ? 0.9 : 1;
  return OFFER_KIND[offerKind(s, o)].carpan * zor * (1 + (o.pazarlik?.ucret ?? 0)) * boxPurseMult(s, o);
}

export const offerPurse = (s: GameState, o: Opponent) => Math.round(((s.contract?.ucret ?? 0) * offerMult(s, o)) / 100) * 100;

/** PPV payı çarpanı (pazarlıkla artar); büyük maç değilse PPV yok. */
export const ppvBoost = (o: Opponent) => 1 + (o.pazarlik?.ppv ?? 0);

export function canHaggle(s: GameState, o: Opponent, ne: Haggle) {
  if (!s.contract) return false;
  if ((o.pazarlik?.denendi ?? []).includes(ne)) return false;
  if (ne === 'ppv') return isBigFight(s, o);
  return true;
}

export function haggleChance(s: GameState, o: Opponent, ne: Haggle) {
  const rank = s.sampiyon ? 25 : s.rank ? Math.max(0, 16 - s.rank) * 1.5 : 0;
  const base = 25 + s.populerlik * 0.35 + rank + Math.max(0, s.seri) * 3 - (ne === 'ppv' ? 10 : 0) + (offerKind(s, o) === 'kisa' ? 15 : 0) + (mmRel(s) - 50) * 0.3;
  return Math.round(clamp(base, 10, 85));
}

/** Pazarlık: başarılıysa ücret +%10–20 ya da PPV payı +%50; değilse popülerlik -1. */
export function haggle(s: GameState, idx: number, ne: Haggle): string {
  const o = s.pending.secenekler?.[idx];
  if (!o || !canHaggle(s, o, ne)) return '';
  const p = (o.pazarlik ??= {});
  p.denendi = [...(p.denendi ?? []), ne];
  if (chance(haggleChance(s, o, ne) / 100)) {
    if (ne === 'ucret') {
      p.ucret = offerKind(s, o) === 'kisa' ? 0.2 : 0.1;
      mmAdd(s, -1);
      return L("Matchmaker kabul etti: ücret %{0} arttı.", [Math.round(p.ucret * 100)]);
    }
    p.ppv = 0.5;
    return L("PPV payın %50 arttı. Hype ne kadar yüksekse o kadar kazanırsın.");
  }
  s.populerlik = clamp(s.populerlik - 1, 0, 100);
  mmAdd(s, -3);
  return ne === 'ucret' ? L("Matchmaker geri adım atmadı. Teklif olduğu gibi duruyor. (Popülerlik -1)") : L("PPV payı için kapı kapandı. (Popülerlik -1)");
}
