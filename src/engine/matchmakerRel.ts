// Matchmaker ilişkisi: organizasyonun eşleştirme yöneticisiyle bağ (0-100). Teklif reddetmek, sürekli pazarlık
// ve son dakika teklifini geri çevirmek ilişkiyi bozar; kısa haber kabul etmek ve yedek olmak düzeltir.
// Kötü ilişki kolay maçı listeden siler; çok iyi ilişki unvan yolunu kısaltır ve pazarlığı kolaylaştırır.
import { L } from '../i18n';
import { clamp } from './rng';
import type { GameState } from './types';

export const mmRel = (s: GameState) => s.matchmaker ?? 50;
export function mmAdd(s: GameState, d: number) {
  s.matchmaker = clamp(mmRel(s) + d, 0, 100);
}
export const mmLabel = (v: number) => (v >= 80 ? L("Gözdesi") : v >= 60 ? L("İyi") : v >= 40 ? L("Normal") : v >= 20 ? L("Soğuk") : L("Kara listede"));
export const mmColor = (v: number) => (v >= 60 ? '#4fc37a' : v >= 40 ? '#e8b85a' : '#ff6b6b');
/** Unvan kestirmesi: çok iyi ilişki + ilk 2 */
export const mmTitleShortcut = (s: GameState) => mmRel(s) >= 85 && s.rank != null && s.rank <= 2;
/** Kötü ilişki: kolay maç verilmez */
export const mmNoEasy = (s: GameState) => mmRel(s) < 30;
