// Arena biletleri: her gün 5 ücretsiz bilet (gece yarısı yenilenir, birikmez), günde en fazla 3 ödüllü reklam bileti
// ve satın alınan biletler (bakiye; süresi dolmaz). Bir Arena maçı bir bilet harcar: önce günlük, sonra satın alınan.
// Satın alınan biletler mağaza işlem kimliğiyle bir kez verilir (aynı satın alma iki kez bildirilse de çift bilet çıkmaz).
import { useSyncExternalStore } from 'react';
import { getPref, setPref } from './prefs';
import { CLUB_DAILY_TICKETS, clubActive, onClubChange } from './monetization/club';
import { isPremium, onOwnedChange } from './monetization/premium';

export const FREE_PER_DAY = 5;
export const AD_PER_DAY = 3;
/** Şampiyon Paketi sahiplerine her gün ek ücretsiz bilet */
export const PREMIUM_DAILY_TICKETS = 2;
/** Bugünkü ücretsiz bilet hakkı (YOL Kulüp üyelerine +5, Şampiyon Paketi sahiplerine +2) */
export const freeDay = () => FREE_PER_DAY + (clubActive() ? CLUB_DAILY_TICKETS : 0) + (isPremium() ? PREMIUM_DAILY_TICKETS : 0);
const KEY = 'yol_arena_bilet';

type St = { gun: string; harcanan: number; reklam: number; bakiye: number; islemler: string[] };
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
function load(): St {
  try {
    const s = JSON.parse(getPref(KEY) || 'null') as St | null;
    if (s && typeof s.bakiye === 'number') return { ...s, islemler: Array.isArray(s.islemler) ? s.islemler : [] };
  } catch {}
  return { gun: today(), harcanan: 0, reklam: 0, bakiye: 0, islemler: [] };
}
let st = load();
const subs = new Set<() => void>();
function fresh() {
  if (st.gun !== today()) st = { ...st, gun: today(), harcanan: 0, reklam: 0 };
  return st;
}
function commit(next: St) {
  st = next;
  setPref(KEY, JSON.stringify(st));
  subs.forEach((f) => f());
}

export type Tickets = { free: number; ads: number; bought: number; total: number };
function view(s: St): Tickets {
  const free = Math.max(0, freeDay() + s.reklam - s.harcanan);
  return { free, ads: AD_PER_DAY - s.reklam, bought: s.bakiye, total: free + s.bakiye };
}
let cache: { s: St; v: Tickets } | null = null;
let cacheKey = '';
const hakKey = () => `${clubActive()}|${isPremium()}`;
const invalidate = () => {
  cache = null;
  subs.forEach((f) => f());
};
onClubChange(invalidate);
onOwnedChange(invalidate);
export function tickets(): Tickets {
  const s = fresh();
  if (cache?.s !== s || cacheKey !== hakKey()) {
    cacheKey = hakKey();
    cache = { s, v: view(s) };
  }
  return cache.v;
}
export function useTickets(): Tickets {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    tickets,
    tickets,
  );
}

/** Bir bilet harcar; bilet yoksa false. */
export function spendTicket(): boolean {
  const s = fresh();
  if (freeDay() + s.reklam - s.harcanan > 0) return commit({ ...s, harcanan: s.harcanan + 1 }), true;
  if (s.bakiye > 0) return commit({ ...s, bakiye: s.bakiye - 1 }), true;
  return false;
}
/** Bilet Mağazası: yalnızca bakiyeden (satın alınan, kazanılan, hediye) harcar; günlük ücretsiz biletler maç içindir. */
export function spendBalance(n: number): boolean {
  const s = fresh();
  if (n <= 0 || s.bakiye < n) return false;
  commit({ ...s, bakiye: s.bakiye - n });
  return true;
}
/** Maç sunucuya kaydedilemeden düştüyse bilet geri verilir (satın alınana eklenmez, günlüğe döner). */
export function refundTicket() {
  const s = fresh();
  if (s.harcanan > 0) commit({ ...s, harcanan: s.harcanan - 1 });
  else commit({ ...s, bakiye: s.bakiye + 1 });
}
/** Ödüllü reklam izlendi: bugünkü sınır dolmadıysa +1 günlük bilet. */
export function addAdTicket(): boolean {
  const s = fresh();
  if (s.reklam >= AD_PER_DAY) return false;
  commit({ ...s, reklam: s.reklam + 1 });
  return true;
}
/** Satın alınan biletler; aynı işlem kimliği ikinci kez gelirse yok sayılır. */
export function grantTickets(n: number, islem: string): boolean {
  const s = fresh();
  if (islem && s.islemler.includes(islem)) return false;
  commit({ ...s, bakiye: s.bakiye + n, islemler: islem ? [...s.islemler, islem].slice(-60) : s.islemler });
  return true;
}
