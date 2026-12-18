// İlk Kan Paketi: ilk galibiyetten sonra bir kez açılan 48 saatlik başlangıç teklifi (FIRSTBLOOD_SKU, 0,99 $).
// İçinde: $25.000 oyun parası (o anki kariyere, bir kez), İlk Kan şort ve eldiveni (dolap), İlk Zafer kartının parlak
// olması ve 3 günlük Premium tadımı. Tadım YALNIZCA telefondaki alışverişte %10 indirim ve 👑 ürünleri açar; reklamsız
// oyun, 5 kayıt yuvası, Altın telefon gibi diğer Premium özellikleri AÇMAZ (usePremium'u değiştirmez).
import { useSyncExternalStore } from 'react';
import { track } from '../analytics';
import { getPref, setPref } from '../prefs';
import { owns } from './premium';
import { FIRSTBLOOD_SKU, PREMIUM_SKU } from './skus';

const KEY = 'yol_ilkkan';
const H = 3600 * 1000;
export const FIRSTBLOOD_H = 48;
export const TASTE_H = 72;
export const FIRSTBLOOD_CASH = 25000;
/** Pakete eklenen Arena bileti */
export const FIRSTBLOOD_TICKETS = 10;
/** Kaçırılan teklif, önceki pencere açıldıktan bu kadar gün sonra bir sonraki maçta yeniden açılır (gerçek, 48 saatlik pencere). */
const REOPEN_AFTER_D = [4, 10];

type St = {
  /** Teklif penceresinin açıldığı an */
  bas?: number;
  /** Duyuru penceresi gösterildi */
  goruldu?: boolean;
  /** Para ve kart verildi (satın almadan sonra bir kez) */
  verildi?: boolean;
  /** Premium tadımının başladığı an */
  tadim?: number;
  /** Tadım bittikten sonraki "Premium'u kalıcı yap" hatırlatması gösterildi */
  bittiGoruldu?: boolean;
  /** Kaçırılan teklifin kaç kez yeniden açıldığı (en çok REOPEN_AFTER_D.length) */
  tekrar?: number;
};

function load(): St {
  try {
    return JSON.parse(getPref(KEY) || '{}') as St;
  } catch {
    return {};
  }
}

let st = load();
const subs = new Set<() => void>();
const commit = (next: St) => {
  st = next;
  setPref(KEY, JSON.stringify(st));
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
let onStart: (() => void) | null = null;
/** Pencere açılınca çağrılır (bildirimler yeniden planlansın). */
export const onFirstBloodStart = (f: () => void) => {
  onStart = f;
};

/** Teklif açık mı ve ne zaman bitiyor? Paket alındıysa ya da Premium varsa null. */
export function firstBloodEnds(now = Date.now()): number | null {
  if (!st.bas || owns(FIRSTBLOOD_SKU) || owns(PREMIUM_SKU)) return null;
  const end = st.bas + FIRSTBLOOD_H * H;
  return now < end ? end : null;
}

/** İlk galibiyette pencereyi bir kez açar. ready: ürün mağazada bulundu (yoksa pencere boşa yanmaz). */
export function maybeStartFirstBlood(ready: boolean, busy: boolean) {
  if (!ready || busy || owns(FIRSTBLOOD_SKU) || owns(PREMIUM_SKU)) return;
  const now = Date.now();
  if (!st.bas) {
    commit({ ...st, bas: now });
    track('firstblood_start');
    onStart?.();
    return;
  }
  // Kaçırıldıysa: birkaç gün sonra "son şans" olarak yeniden (pencere bittikten sonra, en çok iki kez)
  const n = st.tekrar ?? 0;
  if (n >= REOPEN_AFTER_D.length || now < st.bas + FIRSTBLOOD_H * H) return;
  if (now - st.bas < REOPEN_AFTER_D[n] * 24 * H) return;
  commit({ ...st, bas: now, tekrar: n + 1, goruldu: false });
  track('firstblood_reopen', { n: n + 1 });
  onStart?.();
}
/** Kaçırılan teklifin kaçıncı yeniden açılışı (0: ilk pencere). Son açılışta "bir daha gelmeyecek" doğrudur. */
export const firstBloodRetry = () => st.tekrar ?? 0;
export const FIRSTBLOOD_LAST = REOPEN_AFTER_D.length;

export const firstBloodSeen = () => !!st.goruldu;
export const markFirstBloodSeen = () => commit({ ...st, goruldu: true });

/** Satın alındı ama para/kart henüz verilmedi mi? (Bekleyen ya da geri yüklenen alım da dahil.) */
export const firstBloodGrantDue = () => owns(FIRSTBLOOD_SKU) && !st.verildi;
/** Para ve kart verildi; tadım şimdi başlar. */
export function markFirstBloodGranted() {
  if (st.verildi) return;
  commit({ ...st, verildi: true, tadim: st.tadim ?? Date.now() });
  track('firstblood_granted');
}

/** Premium tadımının bitişi (yoksa ya da bittiyse null). Gerçek Premium sahibinde tadım anlamsız: null. */
export function tasteEnds(now = Date.now()): number | null {
  if (!st.tadim || owns(PREMIUM_SKU)) return null;
  const end = st.tadim + TASTE_H * H;
  return now < end ? end : null;
}
/** Tadım bitti ve oyuncu henüz Premium almadı: bir kez "kalıcı yap" hatırlatması. */
export const tasteJustEnded = (now = Date.now()) => !!st.tadim && !owns(PREMIUM_SKU) && now >= st.tadim + TASTE_H * H && !st.bittiGoruldu;
export const markTasteEndSeen = () => commit({ ...st, bittiGoruldu: true });

/** Durum değişince yeniden çizer. */
export function useFirstBloodState() {
  return useSyncExternalStore(subscribe, () => st, () => st);
}
