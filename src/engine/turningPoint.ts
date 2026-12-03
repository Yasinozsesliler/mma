// Kariyer dönüm noktası: kemer kaybı, üç maçlık yenilgi serisi ya da ağır sakatlık sonrası oyuncunun önüne
// bir karar gelir: yeniden inşa et, sıklet değiştir, organizasyon değiştir ya da emekliliği düşün.
import { L } from '../i18n';
import { openOffers } from './career';
import { clamp } from './rng';
import type { GameState } from './types';

export type TurnKind = 'kemer' | 'seri' | 'sakatlik';

export const TURN_TEXT: Record<TurnKind, () => string> = {
  kemer: () => L("Kemeri kaybettin. Salonda sessizlik var; herkes senin ne yapacağını bekliyor."),
  seri: () => L("Üst üste üç yenilgi. Basın “bitti mi?” diye yazıyor, menajerin seçenekleri masaya koydu."),
  sakatlik: () => L("Ağır bir sakatlıktan dönüyorsun. Vücudun eskisi gibi değil; yol ayrımındasın."),
};

/** Dövüşten sonra (afterPostFight) çağrılır. */
export function checkTurningPoint(s: GameState, won: boolean) {
  if (s.donum || won || s.stage === 'amator') return;
  const tur: TurnKind | null = s.kemerKaybi === s.hafta ? 'kemer' : s.seri <= -3 ? 'seri' : (s.tedavi?.hafta ?? 0) >= 8 ? 'sakatlik' : null;
  if (tur) s.donum = { tur, hafta: s.hafta };
}

export type TurnChoice = 'devam' | 'siklet' | 'org' | 'emeklilik';

export function chooseTurn(s: GameState, c: TurnChoice): string {
  const d = s.donum;
  if (!d) return '';
  s.donum = undefined;
  if (c === 'devam') {
    s.motivasyon = clamp(s.motivasyon + 1, -2, 2);
    s.haberler.unshift(L("🔁 {0}: “Bitmedi. Sıfırdan kuracağım.” (Motivasyon +1)", [s.fighter.soyad]));
    return '';
  }
  if (c === 'org') {
    s.contract = null;
    openOffers(s, 'serbest', L("Yeni bir sayfa: kontratını karşılıklı feshettin. Diğer organizasyonların tekliflerine bak."));
    return 'teklif';
  }
  if (c === 'emeklilik') return 'emeklilik';
  return 'siklet';
}
