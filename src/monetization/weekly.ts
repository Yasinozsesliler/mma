// Haftalık "Şampiyon olsaydın" özeti: son 7 günde izlenen geçiş ve ödüllü reklamlar gün gün sayılır.
// Şampiyon Paketi olmayan oyuncuya haftada bir kez, menüde ne kaçırdığını gösteren bir kart çıkar.
import { useSyncExternalStore } from 'react';
import { getPref, setPref } from '../prefs';
import { isPremium } from './premium';

const KEY = 'yol_haftalik_kayit';
const SEEN = 'yol_haftalik_ozet';
type Day = { g: number; o: number };
type Log = Record<string, Day>;

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function load(): Log {
  try {
    const x = JSON.parse(getPref(KEY) || '{}') as Log;
    return x && typeof x === 'object' ? x : {};
  } catch {
    return {};
  }
}
function save(l: Log) {
  // yalnızca son 8 gün saklanır
  const keep = Object.keys(l).sort().slice(-8);
  setPref(KEY, JSON.stringify(Object.fromEntries(keep.map((k) => [k, l[k]]))));
}

/** Reklam gösterildi: g = geçiş reklamı, o = ödüllü reklam (ödül kazanıldı). */
export function recordAd(kind: 'g' | 'o') {
  if (isPremium()) return;
  const l = load();
  const k = dayKey();
  const d = l[k] ?? { g: 0, o: 0 };
  d[kind]++;
  l[k] = d;
  save(l);
}

export type WeekSummary = { gecis: number; odullu: number; gun: number };
export function weekSummary(): WeekSummary {
  const l = load();
  const since = dayKey(new Date(Date.now() - 6 * 86400e3));
  let gecis = 0;
  let odullu = 0;
  let gun = 0;
  for (const [k, d] of Object.entries(l)) {
    if (k < since) continue;
    gecis += d.g;
    odullu += d.o;
    if (d.g + d.o > 0) gun++;
  }
  return { gecis, odullu, gun };
}

/** ISO haftası (özet haftada bir kez gösterilir). */
const isoWeek = () => {
  const d = new Date();
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-${Math.ceil(((t.getTime() - y.getTime()) / 86400e3 + 1) / 7)}`;
};

const subs = new Set<() => void>();
let ver = 0;
/** Bu hafta özet gösterilmeli mi: Şampiyon değil, en az 3 gün oynamış ve en az 6 reklam izlemiş. */
export function weeklyDue(): boolean {
  if (isPremium() || getPref(SEEN) === isoWeek()) return false;
  const w = weekSummary();
  return w.gun >= 3 && w.gecis + w.odullu >= 6;
}
export function dismissWeekly() {
  setPref(SEEN, isoWeek());
  ver++;
  subs.forEach((f) => f());
}
export function useWeeklyDue(): boolean {
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => ver,
    () => ver,
  );
  return weeklyDue();
}
