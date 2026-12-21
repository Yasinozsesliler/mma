// Kariyer sonrası: kariyer puanı, Online Onur Listesi'ne gönderim ve prestij yıldızları.
// Kariyer puanı = legacyScore (rekor, bitirişler, kemerler, başarımlar, popülerlik, zorluk çarpanı).
// Prestij: 150+ puanla biten her kariyer bir yıldız verir (en çok 5). Her yıldız yeni kariyere küçük bir başlangıç
// desteği ekler (para ve tanınırlık) ve Onur Listesi'nde yanında görünür.
import { useSyncExternalStore } from 'react';
import { submitHof } from './arena';
import { legacyScore } from './engine/legacy';
import type { GameState } from './engine/types';
import { getPref, setPref } from './prefs';

const KEY = 'yol_prestij';
export const PRESTIGE_MIN = 150;
export const PRESTIGE_MAX = 5;
export const PRESTIGE_MONEY = 300;
export const PRESTIGE_FAME = 2;

type Rec = { p: number; ad: string; gonderildi?: number };
function load(): Record<string, Rec> {
  try {
    return (JSON.parse(getPref(KEY) || '{}') as Record<string, Rec>) ?? {};
  } catch {
    return {};
  }
}
let recs = load();
const subs = new Set<() => void>();
const save = (next: Record<string, Rec>) => {
  recs = next;
  setPref(KEY, JSON.stringify(recs));
  subs.forEach((f) => f());
};

function h32(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
/** Kariyerin değişmez anahtarı (isim, köken, başlangıç yaşı, nesil). */
export function careerKey(s: GameState) {
  const f = s.fighter;
  const base = `${f.ad}|${f.soyad}|${f.uyruk}|${f.baslangicYasi}|${s.nesil ?? 1}`;
  return (h32(base).toString(36) + h32(base + '#').toString(36)).slice(0, 12).padEnd(6, '0');
}
export const careerScore = (s: GameState) => legacyScore(s);

export const prestigeStars = () => Math.min(PRESTIGE_MAX, Object.values(recs).filter((r) => r.p >= PRESTIGE_MIN).length);
export function usePrestige() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => prestigeStars(),
  );
}

/** Emeklilikte bir kez (ve geri dönüşten sonra yeniden) çağrılır: prestij kaydı + Onur Listesi gönderimi. */
export async function recordRetirement(s: GameState): Promise<string | null> {
  if (s.phase !== 'emeklilik' || s.antrenor) return null;
  const k = careerKey(s);
  const p = careerScore(s);
  const prev = recs[k];
  const pr = prestigeStars();
  if (!prev || prev.p !== p) save({ ...recs, [k]: { p, ad: `${s.fighter.ad} ${s.fighter.soyad}`, gonderildi: prev?.gonderildi } });
  if (prev?.gonderildi === p) return k;
  // Onur Listesi MMA kariyerlerinin: boks kariyeri prestije sayılır ama listeye gönderilmez
  if (s.spor === 'boks') return k;
  const r = s.rekor;
  const ulke = /^[a-z]{2}$/.test(s.fighter.uyruk) ? s.fighter.uyruk.toUpperCase() : '';
  const id = await submitHof(k, {
    ad: `${s.fighter.ad} ${s.fighter.soyad}`.slice(0, 24),
    lk: (s.fighter.lakap ?? '').slice(0, 24),
    ulke,
    p,
    g: r.g,
    m: r.m,
    b: r.b,
    kemer: (s.kemerler ?? []).length,
    yas: s.fighter.yas,
    pr,
  });
  if (id) save({ ...recs, [k]: { ...recs[k], gonderildi: p } });
  return id ? k : null;
}

/** Yeni kariyere prestij desteği. Kaç yıldız uygulandığını döndürür. */
export function applyPrestige(s: GameState): number {
  const n = prestigeStars();
  if (!n) return 0;
  s.para += n * PRESTIGE_MONEY;
  s.populerlik = Math.min(100, s.populerlik + n * PRESTIGE_FAME);
  return n;
}
