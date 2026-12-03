// Karaborsa: ara sıra ortaya çıkan nadir ekipman ve hatıralar. Bazıları maçta küçük taktik avantaj verir,
// bazıları yalnızca koleksiyondur. Uzman incelemesinde sahte çıkma ihtimali var (para gider, etkisi olmaz).
import { L, LOC } from '../i18n';
import { chance, pick } from './rng';
import type { GameState, StatKey, Stats } from './types';

export interface RareItem {
  id: string;
  ad: () => string;
  ikon: string;
  stat?: StatKey;
  carpan: number;
}
export const RARE_ITEMS: RareItem[] = [
  { id: 'agizlik', ad: () => L("Prototip ağız koruyucu"), ikon: 'tooth', stat: 'cene', carpan: 1.2 },
  { id: 'bandaj', ad: () => L("Japon ipeğinden el bandajı"), ikon: 'hand-back-left', stat: 'vurus', carpan: 1.1 },
  { id: 'ayakkabi', ad: () => L("Olimpiyat seçmelerinden güreş ayakkabısı"), ikon: 'shoe-sneaker', stat: 'gures', carpan: 1 },
  { id: 'ip', ad: () => L("Efsanevi bir antrenörün atlama ipi"), ikon: 'jump-rope', stat: 'kondisyon', carpan: 0.9 },
  { id: 'eldiven', ad: () => L("1970'lerden imzalı dövüş eldiveni"), ikon: 'boxing-glove', carpan: 1.6 },
  { id: 'sort', ad: () => L("Vintage Muay Thai şortu"), ikon: 'tshirt-crew', carpan: 0.8 },
  { id: 'toka', ad: () => L("Kayıp bir 90'lar kemerinin tokası"), ikon: 'medal', carpan: 2 },
];

const BASE: Record<GameState['stage'], number> = { amator: 1500, bolgesel: 6000, buyuk: 15000, ufc: 35000 };
const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

export function maybeBlackMarket(s: GameState) {
  if (s.karaborsa || !chance(0.15)) return;
  const owned = new Set((s.nadir ?? []).map((x) => x.id));
  const left = RARE_ITEMS.filter((i) => !owned.has(i.id));
  if (!left.length) return;
  const it = pick(left);
  s.karaborsa = { id: it.id, hafta: s.hafta, fiyat: Math.round((BASE[s.stage] * it.carpan) / 100) * 100 };
}

export const blackMarketOpen = (s: GameState) => !!s.karaborsa && s.hafta - s.karaborsa.hafta <= 4;
export const rareById = (id: string) => RARE_ITEMS.find((i) => i.id === id);

export function buyRare(s: GameState): string {
  const k = s.karaborsa;
  const it = k && rareById(k.id);
  if (!k || !it || s.para < k.fiyat) return L("Paran yetmiyor.");
  s.para -= k.fiyat;
  s.karaborsa = undefined;
  const sahte = chance(0.15);
  s.nadir = [...(s.nadir ?? []), { id: it.id, sahte }];
  if (sahte) return L("🕵️ Uzman inceledi: {0} sahte çıktı. {1} gitti.", [it.ad(), $(k.fiyat)]);
  return it.stat ? L("✨ {0} artık senin. Maçlarda küçük bir avantaj sağlayacak.", [it.ad()]) : L("✨ {0} koleksiyonuna eklendi.", [it.ad()]);
}

export const skipRare = (s: GameState) => (s.karaborsa = undefined);

/** Gerçek (sahte olmayan) taktik eşyalar maçta +1 verir. */
export function rareMods(s: GameState, mods: Partial<Stats>) {
  for (const n of s.nadir ?? []) {
    const it = rareById(n.id);
    if (it?.stat && !n.sahte) mods[it.stat] = (mods[it.stat] ?? 0) + 1;
  }
}
