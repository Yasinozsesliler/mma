// Şampiyonluk kemeri krizleri: uzun süre maça çıkmayan şampiyon için organizasyon önce geçici kemer çıkarır,
// daha da uzarsa kemeri masada alır. Doping cezası ya da unvan maçında kilo kaçırma da kemeri kaybettirir.
import { L } from '../i18n';
import { currentOrg } from './character';
import { loseBelt } from './legacy';
import { randInt } from './rng';
import type { GameState } from './types';

export const INTERIM_WEEKS = 30;
export const STRIP_WEEKS = 46;

/** Kemeri masada kaybet (maç yapılmadan). */
export function stripBelt(s: GameState, neden: string) {
  if (!s.sampiyon) return;
  loseBelt(s, currentOrg(s), s.fighter.siklet);
  s.sampiyon = false;
  s.savunma = 0;
  s.rank = randInt(2, 4);
  s.gecici = undefined;
  s.kemerKaybi = s.hafta;
  s.haberler.unshift(L("💔 KEMER MASADA ALINDI: {0}. Yeni sıralaman #{1}.", [neden, s.rank]));
}

export const idleWeeks = (s: GameState) => (s.sonMacHafta == null ? 0 : s.hafta - s.sonMacHafta);

/** Hafta ilerleyince (advanceWeeks) çağrılır. */
export function beltCrisisTick(s: GameState) {
  if (!s.sampiyon || s.pending.kamp || s.stage !== 'ufc') return;
  const idle = idleWeeks(s);
  if (idle >= STRIP_WEEKS && s.gecici) stripBelt(s, L("{0} hafta kafese çıkmadın, organizasyon geçici şampiyonu asıl şampiyon ilan etti", [idle]));
  else if (idle >= INTERIM_WEEKS && !s.gecici) {
    s.gecici = { hafta: s.hafta };
    s.haberler.unshift(L("⚠️ GEÇİCİ KEMER: Şampiyon {0} hafta maça çıkmadı, organizasyon geçici unvan maçı düzenledi. Dönmezsen kemerini masada alabilirler.", [idle]));
  }
}

/** Dövüşten sonra: şampiyon kafese döndüyse geçici kemer krizi kapanır. */
export const clearInterim = (s: GameState) => (s.gecici = undefined);
