// YOL Kulüp aboneliği: durum, planlar (mağaza fiyatları), ödeme ekranı açma ve üyelik ayrıcalıkları.
// Üyelik yalnızca mağazanın bildirdiği etkin abonelikle açılır (premium.ts kalıcı satın almalara dokunmaz; üyelik
// bitince Tam Paket içeriği de kapanır). Mağazaya ulaşılamazsa son doğrulamadan sonra en çok 3 gün önbellek geçerlidir.
import { useSyncExternalStore } from "react";
import { track } from "../analytics";
import { getPref, setPref } from "../prefs";
import type { ClubPlanId } from "./skus";

const KEY = "yol_kulup";
const DAY = 86_400_000;
/** Mağazaya ulaşılamadığında son doğrulanmış üyeliğin geçerli kaldığı süre */
const OFFLINE_GRACE = 3 * DAY;

type St = {
  aktif: boolean;
  plan: string;
  dogrulama: number;
  ilk: number;
  sandik: string;
  teklif: number;
  /** Aylık hediye kozmetiğin alındığı ay (YYYY-MM) */
  hediye: string;
  /** Günlük sandık: son açılan gün (YYYY-MM-DD) ve seri */
  gun?: string;
  seri?: number;
};
function load(): St {
  try {
    const s = JSON.parse(getPref(KEY) || "null") as Partial<St> | null;
    if (s)
      return {
        aktif: !!s.aktif,
        plan: s.plan ?? "",
        dogrulama: s.dogrulama ?? 0,
        ilk: s.ilk ?? 0,
        sandik: s.sandik ?? "",
        teklif: s.teklif ?? 0,
        hediye: s.hediye ?? "",
        gun: s.gun ?? "",
        seri: s.seri ?? 0,
      };
  } catch {}
  return {
    aktif: false,
    plan: "",
    dogrulama: 0,
    ilk: 0,
    sandik: "",
    teklif: 0,
    hediye: "",
  };
}
let st = load();
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
function commit(next: St) {
  st = next;
  setPref(KEY, JSON.stringify(st));
  notify();
}

/** Bu platformda abonelik satışı açık mı (StoreManager mağazadan planları alınca true olur). */
let available = false;
export const clubAvailable = () => available;

/** Kulüp üyesi mi? (mağaza doğruladı ya da çevrimdışı önbellek süresi dolmadı) */
export const clubActive = () =>
  st.aktif && Date.now() - st.dogrulama < OFFLINE_GRACE;

/** Kulüp ilk katılım zamanı (0: hiç üye olmadı) */
export const clubSince = () => st.ilk;

const listeners = new Set<(on: boolean) => void>();
/** Üyelik açılıp kapandığında haber verilir (premium.ts içerik hakkını buna göre açar). */
export function onClubChange(f: (on: boolean) => void) {
  listeners.add(f);
  f(clubActive());
  return () => void listeners.delete(f);
}

/** Mağazanın son sözü: etkin abonelik var mı? (StoreManager satın alma listesi gelince ve satın almada çağırır) */
export function setClubFromStore(aktif: boolean, plan = "") {
  const was = clubActive();
  const now = Date.now();
  commit({
    ...st,
    aktif,
    plan: aktif ? plan || st.plan : st.plan,
    dogrulama: aktif ? now : st.dogrulama,
    ilk: aktif && !st.ilk ? now : st.ilk,
  });
  const on = clubActive();
  if (on !== was) {
    track(on ? "club_on" : "club_off", { plan: st.plan });
    listeners.forEach((f) => f(on));
  }
}

export function useClub(): boolean {
  return useSyncExternalStore(subscribe, clubActive, clubActive);
}

// ---------- Planlar (mağaza fiyatları) ----------

export type ClubPlan = {
  id: ClubPlanId;
  /** Yenilenen fiyat ("244,99 TL") */
  price: string;
  /** Sayısal fiyat ve para birimi (karşılaştırma için) */
  n: number;
  cur: string;
  token: string;
  /** Ücretsiz deneme teklifi (oyuncu uygunsa mağaza verir) */
  trialToken?: string;
  trialDays?: number;
  /** Paket sahiplerine ilk ay indirimi (fiyatı) */
  loyalToken?: string;
  loyalPrice?: string;
  /** Yeni abonelere ilk ay indirimi (herkese açık teklif) */
  introToken?: string;
  introPrice?: string;
};
let plans: Partial<Record<ClubPlanId, ClubPlan>> = {};
let plansKey = "";
export function setClubPlans(p: Partial<Record<ClubPlanId, ClubPlan>>) {
  const k = JSON.stringify(p);
  if (k === plansKey) return;
  plansKey = k;
  plans = p;
  available = Object.keys(p).length > 0;
  notify();
}
export const clubPlan = (id: ClubPlanId) => plans[id] ?? null;
const snapPlans = () => plans;
export function useClubPlans(): Partial<Record<ClubPlanId, ClubPlan>> {
  return useSyncExternalStore(subscribe, snapPlans, snapPlans);
}

// ---------- Ödeme ekranı ----------

let open: string | null = null;
/** Ödeme ekranını açar. `uyeyse`: üyeyken de açılır (üye sayfası: sandık, abonelik yönetimi). */
export function openClub(kaynak: string, uyeyse = false) {
  if (!clubActive() ? !available : !uyeyse) return false;
  open = kaynak;
  track("club_open", { kaynak });
  notify();
  return true;
}
export function closeClub() {
  open = null;
  notify();
}
const snapOpen = () => open;
export function useClubOpen(): string | null {
  return useSyncExternalStore(subscribe, snapOpen, snapOpen);
}

/** Kendiliğinden açılan teklif (oyuncu istemeden): en çok 2 günde bir. Açıldıysa true. */
export function maybeOfferClub(kaynak: string): boolean {
  if (!available || clubActive() || Date.now() - st.teklif < 2 * DAY)
    return false;
  if (!openClub(kaynak)) return false;
  commit({ ...st, teklif: Date.now() });
  return true;
}

// ---------- Ayrıcalıklar ----------

/** Üyelere her gün ek Arena bileti */
export const CLUB_DAILY_TICKETS = 5;
/** Haftalık Kulüp sandığındaki bilet */
export const CLUB_CHEST_TICKETS = 10;

function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = 1 + Math.floor((t.getTime() - Date.UTC(y, 0, 1)) / (7 * DAY));
  return `${y}-W${String(w).padStart(2, "0")}`;
}
/** Bu haftanın sandığı açılabilir mi? */
export const chestReady = () => clubActive() && st.sandik !== isoWeek();
export function useChestReady(): boolean {
  return useSyncExternalStore(subscribe, chestReady, chestReady);
}
/** Sandığı açar; verilecek bilet sayısını ve işlem kimliğini döndürür (bilet arenaTickets.grantTickets ile eklenir). */
export function takeChest(): { n: number; id: string } | null {
  if (!chestReady()) return null;
  const w = isoWeek();
  commit({ ...st, sandik: w });
  track("club_chest");
  return { n: CLUB_CHEST_TICKETS, id: `kulup-sandik-${w}` };
}

// ---- Günlük giriş sandığı (seri) ----
/** Üyeler her gün bir sandık açar; seri her gün bir artar (en fazla 7), bir gün kaçarsa 1'e döner.
 *  Bilet: seri günü kadar (1-7); 7. gün büyük sandık. */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const yesterday = () => dayKey(new Date(Date.now() - DAY));
export const dailyReady = () => clubActive() && st.gun !== dayKey();
/** Bugün açılırsa serinin kaçıncı günü olur */
export const dailyNextStreak = () => (st.gun === yesterday() ? Math.min(7, (st.seri ?? 0) + 1) : 1);
/** Seri kaybolmak üzere mi (dün açıldı, bugün açılmadı) */
export const dailyStreak = () => (st.gun === dayKey() || st.gun === yesterday() ? st.seri ?? 0 : 0);
export function useDailyReady(): boolean {
  return useSyncExternalStore(subscribe, dailyReady, dailyReady);
}
/** Günlük sandığı açar; bilet sayısını, seri gününü ve işlem kimliğini döndürür. */
export function takeDaily(): { n: number; gun: number; id: string } | null {
  if (!dailyReady()) return null;
  const g = dailyNextStreak();
  const k = dayKey();
  commit({ ...st, gun: k, seri: g });
  track("club_daily", { seri: g });
  return { n: g === 7 ? 15 : g, gun: g, id: `kulup-gunluk-${k}` };
}

// ---- Aylık hediye kozmetik ----
/** Üyeler her takvim ayında ücretli kozmetiklerden birini hediye seçer (kalıcıdır, üyelik bitse de kalır).
 *  Ücretsiz deneme kaldırıldı (ilk ay indirimli ücretli): üye olur olmaz açılır. */
export const CLUB_GIFT_AFTER = 0;
const monthKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export const giftReady = () =>
  clubActive() && st.ilk > 0 && Date.now() - st.ilk >= CLUB_GIFT_AFTER && st.hediye !== monthKey();
/** Deneme süresinde: hediyenin açılacağı zaman (değilse 0) */
export const giftOpensAt = () =>
  clubActive() && st.hediye !== monthKey() && Date.now() - st.ilk < CLUB_GIFT_AFTER ? st.ilk + CLUB_GIFT_AFTER : 0;
export function useGiftReady(): boolean {
  return useSyncExternalStore(subscribe, giftReady, giftReady);
}
/** Bu ayın hediyesini kullanır; kozmetiği vermek çağıranın işi (cosmetics.grantCosmetic). */
export function takeGift(id: string): boolean {
  if (!giftReady()) return false;
  commit({ ...st, hediye: monthKey() });
  track("club_gift", { id });
  return true;
}
