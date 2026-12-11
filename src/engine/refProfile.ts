// Maç hakemi profili: her maça bir hakem atanır (rakip ve maç sırasına göre sabit). Erken durduran hakem
// bitirişi kolaylaştırır ama seni de çabuk durdurur; bırakan hakem iki tarafa da tolerans gösterir; yeri sevmeyen
// hakem durgun yer oyununu ayağa kaldırır (güreşçiler için kötü haber).
import { L } from '../i18n';
import type { GameState } from './types';

export type RefStyle = 'erken' | 'birak' | 'kaldir';
const NAMES = ['Calvin Ashford', 'Rene Dubreuil', 'Owen Malcroft', 'Darius Whitlow', 'Kerem Aksoy', 'Tomasz Wierzba', 'Silvio Paranhos', 'Hideo Kurata', 'Grant Okafor', 'Lukas Brandt'];

export const REF_INFO: Record<RefStyle, { ad: () => string; not: () => string; ikon: string }> = {
  erken: { ad: () => L("Erken durduran"), not: () => L("Sarsılan dövüşçüye fazla şans tanımaz. Bitiriş denemek cazip ama sen de çabuk durdurulursun."), ikon: 'hand-back-right' },
  birak: { ad: () => L("Bırak devam etsin"), not: () => L("Dövüşçülere son ana kadar şans verir. Nakavt için daha fazla hasar gerekir; sersemlediğinde de seni kurtarmaz."), ikon: 'run-fast' },
  kaldir: { ad: () => L("Yeri sevmeyen"), not: () => L("Yerde durgunluk görünce dövüşçüleri hemen ayağa kaldırır. Yerde vakit geçirme planı riskli."), ikon: 'human-handsup' },
};

function hash(t: string) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Bu maçın hakemi (amatörde ve özel kurallı maçlarda yok). */
export function fightReferee(s: GameState): { ad: string; stil: RefStyle } | null {
  const o = s.pending.rakip;
  if (!o || s.stage === 'amator') return null;
  const h = hash(`${o.id}:${s.gecmis.length}:ref`);
  const stil = (['erken', 'birak', 'kaldir'] as const)[h % 3];
  return { ad: NAMES[(h >>> 3) % NAMES.length], stil };
}
