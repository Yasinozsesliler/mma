// Gündem: dövüşçünün şu an ne kadar konuşulduğu (0-100). Sosyal medya, basın, trash talk ve gösterişli bitirişlerle
// yükselir; her maçla haber döngüsü ilerler ve biraz düşer. Organizasyonlar kemer maçını "satacak" bir isim ister:
// profesyonelde sıralamanın tepesine çıkan oyuncu, gündemi eşiğin altındaysa kemer maçı yerine bir maç daha alır.
// Sosyal medyayı hiç kullanmayan oyuncu kilitlenmez: üç kez geri çevrildikten sonra organizasyon kemer maçını verir.
import { L } from '../i18n';
import { clamp } from './rng';
import type { GameState } from './types';

export const BUZZ_START = 20;
/** Kaç kez gündem yüzünden kemer maçı verilmezse organizasyon yine de verir */
export const BUZZ_MAX_SKIPS = 3;
/** Maç başına haber döngüsü düşüşü */
const DECAY = 6;

/** Henüz gündem değeri olmayan (eski kayıt ya da yeni profesyonel) oyuncu bulunduğu basamağın eşiğinden başlar. */
export const buzz = (s: GameState) => s.ses ?? Math.max(BUZZ_START, buzzNeed(s));

/** Kemer maçı için gereken gündem (amatörde ve özel modlarda yok). */
export function buzzNeed(s: GameState): number {
  if (s.efsane || s.meydan || s.stage === 'amator') return 0;
  const base = s.stage === 'bolgesel' ? 30 : s.stage === 'buyuk' ? 45 : 55;
  return s.zorluk === 'kolay' ? Math.round(base * 0.6) : base;
}

export function addBuzz(s: GameState, n: number): number {
  if (!n) return 0;
  const before = buzz(s);
  s.ses = clamp(Math.round(before + n), 0, 100);
  return s.ses - before;
}

/** "Gündem +8" gibi kısa satır (değişim yoksa boş) */
export const buzzText = (d: number) => (d ? L("Gündem {0}{1}", [d > 0 ? '+' : '', d]) : '');

/** Maç sonucu: haber döngüsü ilerler; bitiriş ve kemer gündemi yükseltir, yenilgi düşürür. */
export function buzzAfterFight(s: GameState, o: { won: boolean; draw: boolean; finish: boolean; title: boolean; koLoss: boolean }): number {
  let d = -DECAY;
  if (o.won) d += (o.finish ? 9 : 4) + (o.title ? 10 : 0);
  else if (!o.draw) d -= o.koLoss ? 8 : 4;
  return addBuzz(s, d);
}

/** Kemer maçı gündem yüzünden verilmeyecek mi? Verilmezse sayaç artar (true döner). */
export function buzzBlocksTitle(s: GameState): boolean {
  const need = buzzNeed(s);
  if (!need || s.sampiyon || buzz(s) >= need) return false;
  if ((s.sesRet ?? 0) >= BUZZ_MAX_SKIPS) return false;
  return true;
}

/** Kemer maçı gündem yüzünden geri çevrildi: sayaç ve haber */
export function noteBuzzBlock(s: GameState) {
  s.sesRet = (s.sesRet ?? 0) + 1;
  const kalan = BUZZ_MAX_SKIPS - s.sesRet;
  s.haberler.unshift(
    kalan > 0
      ? L("📣 Organizasyon: “Kemer maçını satacak gündem yok. Sesini duyur.” Gündem {0}/{1}. Sosyal medya, basın ve gösterişli bitirişler gündemi yükseltir.", [buzz(s), buzzNeed(s)])
      : L("📣 Organizasyon artık seni görmezden gelemiyor: bir galibiyet daha ve kemer maçı senin."),
  );
}

/** Kemer maçı yapıldı ya da kemer kazanıldı: sayaç sıfırlanır */
export const resetBuzzSkips = (s: GameState) => void (s.sesRet = 0);
