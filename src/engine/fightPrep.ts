// Maç girişi ekranının hesapları: kampın notu, son durum ve bahis oranları.
import { L } from '../i18n';
import { WEIGHT_CLASSES } from './data';
import { fatigue } from './fatigue';
import { gameplanSync } from './gameplan';
import { clamp } from './rng';
import type { GameState } from './types';
import { planEffect, weekPlan } from './weekPlan';

/** Tartı sonucu: kiloda mı. */
export function onWeight(s: GameState) {
  const k = s.pending.kamp!;
  const limit = WEIGHT_CLASSES[s.fighter.siklet].kg;
  return { kilo: k.pKilo ?? limit, limit, tamam: !k.ucretCeza };
}

/** Genel kondisyon: sağlık eksi yorgunluğun yarısı. */
export const overallCondition = (s: GameState) => Math.round(clamp(s.saglik - fatigue(s) * 0.5, 0, 100));

/** Maç günü sakatlık riski: aktif sakatlıklar ve yorgunluk. */
export function fightInjuryRisk(s: GameState) {
  return Math.round(clamp(3 + s.sakatliklar.reduce((a, i) => a + i.ceza * 4, 0) + fatigue(s) * 0.25 + Math.max(0, 70 - s.saglik) * 0.4, 2, 95));
}

/** Kamp notu: S, A, B, C, D. */
export function campGrade(s: GameState) {
  const k = s.pending.kamp!;
  let p = 0;
  p += overallCondition(s) * 0.35;
  p += (k.strateji ? gameplanSync(s) : k.planUyum ? 85 : 55) * 0.3;
  p += onWeight(s).tamam ? 15 : 0;
  p += Math.min(10, Object.values(planEffect(weekPlan(k)).gain).reduce((a, b) => a + (b ?? 0), 0) * 3);
  p -= fightInjuryRisk(s) * 0.15;
  p += k.kesif ? 4 : 0;
  const harf = p >= 85 ? 'S' : p >= 72 ? 'A' : p >= 58 ? 'B' : p >= 44 ? 'C' : 'D';
  return { harf, puan: Math.round(p) };
}

export const gradeColor = (h: string) => (h === 'S' ? '#ff9d3a' : h === 'A' ? '#5ccf8a' : h === 'B' ? '#e8d27a' : h === 'C' ? '#f0a030' : '#ff5a5a');

/** Amerikan oranı (−250 / +200): galibiyet olasılığından, bahisçi payıyla. */
export function moneyline(p: number) {
  const q = clamp(p, 0.08, 0.92);
  const r = (n: number) => Math.round(n / 5) * 5;
  return q >= 0.5 ? `-${r((100 * q) / (1 - q))}` : `+${r((100 * (1 - q)) / q)}`;
}

export function finalCoachWords(s: GameState) {
  const g = campGrade(s).harf;
  const ad = s.fighter.ad;
  if (g === 'S') return L("“Harika bir kamp geçirdik, {0}. Plan mükemmel. Çık ve işini bitir. Şampiyon sensin.”", [ad]);
  if (g === 'A') return L("“İyi hazırlandın, {0}. Plana sadık kal, gerisi kendiliğinden gelir.”", [ad]);
  if (g === 'B') return L("“Kusursuz değildi ama hazırsın, {0}. Akıllı dövüş, açık verme.”", [ad]);
  if (g === 'C') return L("“Zor bir kamptı, {0}. Bu gece kafanla dövüşmen gerek.”", [ad]);
  return L("“Hiçbir şey yolunda gitmedi, {0}. Ama kafeste her şey sıfırlanır. Kalbinle dövüş.”", [ad]);
}

/** Kafes içi röportajda spikerin sorusu: sonuca, yönteme, oyun planına ve sakatlığa göre. */
export function spikerQuestion(s: GameState): string {
  const ps = s.pending.sonrasi;
  const ad = s.fighter.ad;
  if (!ps) return '';
  const kod = ps.ozet?.kod ?? '';
  const k = s.pending.kamp;
  const plan = k?.strateji && gameplanSync(s) >= 80 ? L(" Oyun planın kusursuz işledi.") : '';
  const sakat = s.sakatliklar.length ? L(" Hem de sakatlığına rağmen.") : '';
  if (ps.berabere) return L("{0}, ne savaştı ama! Hakemler kazanan çıkaramadı. Rövanş ister misin?", [ad]);
  if (!ps.kazandi) return L("Zor bir gece, {0}. Kafeste ne oldu, neyi farklı yapardın?", [ad]);
  if (kod === 'KO' || kod === 'TKO') return L("{0}, inanılmaz bir nakavt!{1}{2} Ne hissediyorsun?", [ad, plan, sakat]);
  if (kod === 'SUB') return L("{0}, ne submission ama!{1}{2} O anı anlat bize.", [ad, plan, sakat]);
  return L("{0}, raunt raunt savaştın ve hakemler seni seçti!{1}{2} Ne söylemek istersin?", [ad, plan, sakat]);
}
