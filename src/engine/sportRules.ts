// Dövüş sporları kuralları: hangi taktik ve hamle hangi sporda yasal. Bağımlılıksız (fight.ts ve liveFight.ts kullanır).
import type { Tactic } from './types';

export type Sport = 'boks' | 'muaythai' | 'grappling' | 'gures' | 'ciplak';

export const SPORT_TACTICS: Record<Sport, Tactic[]> = {
  boks: ['baski', 'kontra', 'mesafe'],
  muaythai: ['baski', 'kontra', 'mesafe', 'clinch'],
  grappling: ['takedown', 'clinch', 'kontra'],
  gures: ['takedown', 'clinch', 'kontra'],
  // Çıplak el: yalnızca yumruk; klinçte serbest kolla vuruş serbest, tekme ve indirme yok
  ciplak: ['baski', 'kontra', 'mesafe', 'clinch'],
};

/** Kurala aykırı taktiği yasal olana çevirir (MMA'da değişmez). */
export function legalTactic(kural: Sport | undefined, t: Tactic): Tactic {
  if (!kural) return t;
  const ok = SPORT_TACTICS[kural];
  return ok.includes(t) ? t : ok[0];
}

/** Ayakta yumruk dışı hamleler (tekme, indirme) serbest mi */
export const kicksAllowed = (k?: Sport) => !k || k === 'muaythai';
export const groundAllowed = (k?: Sport) => !k || k === 'grappling' || k === 'gures';
/** Vuruş serbest mi (grappling ve güreşte yok) */
export const strikesAllowed = (k?: Sport) => !k || k === 'boks' || k === 'muaythai' || k === 'ciplak';
/** Submission serbest mi (güreşte yok; tuşla biter) */
export const subsAllowed = (k?: Sport) => k !== 'gures' && k !== 'boks' && k !== 'muaythai' && k !== 'ciplak';
/** Ring kuralları (boks ringi, knockdown sayımı, 10-8): boks, Muay Thai ve çıplak el */
export const ringSport = (k?: Sport) => k === 'boks' || k === 'muaythai' || k === 'ciplak';
/** Yalnızca yumruk sporları (tarz hamlesi kombinasyon olur) */
export const punchOnly = (k?: Sport) => k === 'boks' || k === 'ciplak';
