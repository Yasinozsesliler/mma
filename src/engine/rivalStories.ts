// Rakip story'leri: kamp boyunca rakibin salondan, tartıya hazırlıktan ve canlı yayından paylaştığı kısa hikâyeler.
// Rakibin gizli durumu (kondisyon formu, kilo durumu, moral) maç başına sabittir ve maça her zaman yansır;
// story'leri izleyen oyuncu bunu önceden öğrenir. Üçünü de izleyen oyuncu maçta +1 dövüş zekâsı kazanır.
import { L } from '../i18n';
import type { GameState, StatKey, Stats } from './types';

export type StoryKind = 'salon' | 'tarti' | 'canli';
export const STORY_KINDS: StoryKind[] = ['salon', 'tarti', 'canli'];

function hash(t: string) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Rakibin gizli durumu: form (-2..2), kilo (-1..1), moral (-1..1). Maç boyunca sabit. */
export function rivalState(s: GameState) {
  const o = s.pending.rakip;
  if (!o) return null;
  const h = hash(`${o.id}:${s.gecmis.length}`);
  return { form: (h % 5) - 2, kilo: ((h >>> 4) % 3) - 1, moral: ((h >>> 8) % 3) - 1 };
}

export interface StoryView {
  tur: StoryKind;
  baslik: string;
  sahne: string;
  ipucu: string;
  renk: string;
  ikon: string;
}

export function rivalStories(s: GameState): StoryView[] {
  const st = rivalState(s);
  if (!st) return [];
  const good = '#4fc37a';
  const bad = '#ff6b6b';
  const mid = '#d6cdbb';
  const salon =
    st.form >= 2
      ? [L("Beş raunt arka arkaya sparring yapıyor, nefesi hiç kesilmiyor."), L("Kondisyonu zirvede"), bad]
      : st.form === 1
        ? [L("Pedlerde hızlı ve keskin. İyi bir kamp geçiriyor."), L("Formu iyi"), bad]
        : st.form === 0
          ? [L("Sıradan bir antrenman videosu. Dikkat çeken bir şey yok."), L("Normal kamp"), mid]
          : st.form === -1
            ? [L("Pedlerde yavaş, sık sık mola veriyor."), L("Kondisyonu düşük"), good]
            : [L("Antrenman yarıda kesiliyor; dizinde kalın bir bandaj var."), L("Sakatlık şüphesi, kondisyonu çok düşük"), good];
  const tarti =
    st.kilo < 0
      ? [L("Saunada, yüzü çökmüş. Kiloyu zor veriyor."), L("Kilo düşüşü zor: dayanıklılığı azalacak"), good]
      : st.kilo > 0
        ? [L("Tartıya iki gün kala rahatça yemek yiyor. Kilo sorunu yok."), L("Güçlü ve dolu gelecek"), bad]
        : [L("Diyet tabağını paylaşmış: plan dahilinde ilerliyor."), L("Kilo kontrolde"), mid];
  const canli =
    st.moral < 0
      ? [L("Canlı yayında gergin; sorulara ters cevap veriyor."), L("Morali bozuk, kafası dağınık"), good]
      : st.moral > 0
        ? [L("Kendinden çok emin, sohbet ederken bol bol şaka yapıyor."), L("Morali yüksek, odaklı"), bad]
        : [L("Kısa bir soru-cevap. Sakin ve ölçülü konuşuyor."), L("Morali dengeli"), mid];
  return [
    { tur: 'salon', baslik: L("SALON"), sahne: salon[0], ipucu: salon[1], renk: salon[2], ikon: 'dumbbell' },
    { tur: 'tarti', baslik: L("KİLO"), sahne: tarti[0], ipucu: tarti[1], renk: tarti[2], ikon: 'scale-bathroom' },
    { tur: 'canli', baslik: L("CANLI"), sahne: canli[0], ipucu: canli[1], renk: canli[2], ikon: 'access-point' },
  ];
}

export const storyWatched = (s: GameState, t: StoryKind) => (s.pending.kamp?.storyIzlenen ?? []).includes(t);

export function watchStory(s: GameState, t: StoryKind) {
  const k = s.pending.kamp;
  if (!k || storyWatched(s, t)) return;
  k.storyIzlenen = [...(k.storyIzlenen ?? []), t];
}

/** Maç gecesi: rakibin gerçek durumu her zaman yansır; üç story'yi izleyen oyuncu +1 zekâ alır. */
export function rivalStoryMods(s: GameState, mods: Partial<Stats>, oppMods: Partial<Stats>) {
  const st = rivalState(s);
  if (!st) return;
  const add = (m: Partial<Stats>, k: StatKey, v: number) => v && (m[k] = (m[k] ?? 0) + v);
  add(oppMods, 'kondisyon', st.form * 2);
  if (st.kilo < 0) {
    add(oppMods, 'kondisyon', -3);
    add(oppMods, 'cene', -1);
  } else if (st.kilo > 0) add(oppMods, 'vurus', 1);
  add(oppMods, 'iq', st.moral);
  if (STORY_KINDS.every((t) => storyWatched(s, t))) add(mods, 'iq', 1);
}
