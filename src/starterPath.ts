// 7 günlük başlangıç yolu: oyunu ilk açtığı günden itibaren 7 gün boyunca her gün girişte küçük bir ödül (Arena bileti).
// Kaçırılan gün yanmaz ama birikmez: o günün ödülü alınabilir, geçmiş günler alınamaz. 7. gün en büyük ödül ve Şampiyon teklifi.
import { useSyncExternalStore } from 'react';
import { grantTickets } from './arenaTickets';
import { getPref, setPref } from './prefs';

export const STARTER_REWARDS = [1, 1, 2, 1, 2, 2, 3];
const KEY = 'yol_baslangic';
type St = { ilk: number; alinan: number[] };

const dayStart = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
function load(): St {
  try {
    const r = JSON.parse(getPref(KEY) || 'null') as St | null;
    if (r && typeof r.ilk === 'number') return { ilk: r.ilk, alinan: Array.isArray(r.alinan) ? r.alinan : [] };
  } catch {}
  const st = { ilk: dayStart(Date.now()), alinan: [] };
  setPref(KEY, JSON.stringify(st));
  return st;
}
let st: St | null = null;
const get = () => (st ??= load());
const subs = new Set<() => void>();

/** Bugün kaçıncı gün (1-7); 7 gün geçtiyse 0. */
export function starterDay(now = Date.now()): number {
  const n = Math.floor((dayStart(now) - get().ilk) / 86400e3) + 1;
  return n >= 1 && n <= 7 ? n : 0;
}
export const starterClaimed = (day: number) => get().alinan.includes(day);

/** Bugünün ödülünü verir; verilen bilet sayısı (alınmışsa 0). */
export function claimStarter(): number {
  const day = starterDay();
  if (!day || starterClaimed(day)) return 0;
  const n = STARTER_REWARDS[day - 1];
  grantTickets(n, `baslangic-${day}`);
  st = { ...get(), alinan: [...get().alinan, day] };
  setPref(KEY, JSON.stringify(st));
  subs.forEach((f) => f());
  return n;
}

export function useStarter(): { day: number; claimed: boolean } {
  const v = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => `${starterDay()}|${get().alinan.length}`,
    () => '',
  );
  void v;
  const day = starterDay();
  return { day, claimed: day ? starterClaimed(day) : true };
}
