// Çıkış teklifi: Şampiyon Paketi penceresini satın almadan kapatan oyuncuya, BİR SONRAKİ oturumda tek seferlik,
// 24 saatlik %30 indirim (ayrı ürün: EXIT_SKU, Şampiyon Paketi'nin aynısını verir).
// Kötüye kullanıma karşı kurallar:
//  • Oyuncu başına ömür boyu bir kez: ilk kapatma kaydedilir, sonraki kapatmalar hiçbir şey başlatmaz.
//  • Kapatıldığı oturumda değil, en az 2 saat sonra açılan yeni bir oturumda başlar (kapatınca anında ucuzlamaz).
//  • 24 saat sonra kapanır ve bir daha gelmez; pencere en fazla iki kez (iki ayrı açılışta) gösterilir.
//  • Şampiyon Paketi ya da Tam Paket sahibine, Tam Paket Fırsatı açıkken ve ürün mağazada yokken hiç çıkmaz.
//  • Deney: uygun oyuncuların yarısı (grup a) görür, yarısı (grup b) görmez; satışlar iki grup arasında karşılaştırılır.
import { useSyncExternalStore } from 'react';
import { track } from '../analytics';
import { getPref, setPref } from '../prefs';
import { currentDeal } from './deals';
import { hasAll, isPremium } from './premium';

const KEY = 'yol_cikis_teklif';
const H = 3600 * 1000;
const WINDOW = 24 * H;
const MIN_GAP = 2 * H;
const MAX_SHOWS = 2;
/** Deneyi kapatmak için false yapılır (pencere kimseye açılmaz). */
export const EXIT_OFFER_ON = true;

type St = { ret?: number; grup?: 'a' | 'b'; bas?: number; gosterim?: number };
const load = (): St => {
  try {
    return JSON.parse(getPref(KEY) || '{}') as St;
  } catch {
    return {};
  }
};
let st = load();
const sessionStart = Date.now();
let open = false;
let shownThisSession = false;
const subs = new Set<() => void>();
const save = (next: St) => {
  st = next;
  setPref(KEY, JSON.stringify(st));
  subs.forEach((f) => f());
};

/** Şampiyon Paketi teklif penceresi satın almadan kapatıldı (yalnızca ilk kapatma sayılır). */
export function noteOfferDismissed() {
  if (!EXIT_OFFER_ON || st.ret || isPremium() || hasAll()) return;
  const grup = Math.random() < 0.5 ? 'a' : 'b';
  save({ ret: Date.now(), grup });
  track('exit_eligible', { grup });
}

/** İndirimin bitiş zamanı (açık değilse null). */
export function exitEnds(now = Date.now()): number | null {
  if (!st.bas || isPremium() || hasAll()) return null;
  const end = st.bas + WINDOW;
  return now < end ? end : null;
}

/** Uygulama açılışında çağrılır. ready: indirimli ürünün fiyatı mağazadan geldi. */
export function maybeShowExit(ready: boolean) {
  if (!EXIT_OFFER_ON || !ready || open || shownThisSession || isPremium() || hasAll()) return;
  if (!st.ret || st.grup !== 'a') return;
  const now = Date.now();
  if (!st.bas) {
    // Kapatıldığı oturumda başlamaz
    if (st.ret >= sessionStart || now - st.ret < MIN_GAP || currentDeal()) return;
    save({ ...st, bas: now, gosterim: 0 });
    track('exit_start', {});
  }
  if (!exitEnds(now) || (st.gosterim ?? 0) >= MAX_SHOWS) return;
  save({ ...st, gosterim: (st.gosterim ?? 0) + 1 });
  open = true;
  shownThisSession = true;
  subs.forEach((f) => f());
  track('exit_shown', { n: st.gosterim ?? 1 });
}

export function closeExit() {
  open = false;
  subs.forEach((f) => f());
}

export function useExitOpen(): boolean {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => open,
    () => false,
  );
}
