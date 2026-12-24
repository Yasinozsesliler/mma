// Tam Paket Fırsatı pencereleri ve Paket Mağazası'nın açık/kapalı durumu.
// Fırsat ayrı bir üründür (DEAL_SKU) ve yalnızca gerçek süreli pencerelerde satılır; sayaç gerçektir, pencere bitince kapanır:
//  • Hoş Geldin: oyuncu 2. maçını bitirince 72 saat, bir kez (ilk maçta İlk Kan paketi çıkar; yeni oyuncuların çoğu 3. maça kalmıyor).
//  • Kara Cuma: Kara Cuma Gecesi etkinliği boyunca; etkinliğin penceresi şimdilik kapalı (specialEvent.ts).
//  • Şampiyon: ilk UCC kemerinden sonra 24 saat, bir kez (Hoş Geldin bittiyse).
//  • Doğum günü: dövüşçünün doğum gününde 24 saat (en fazla 45 günde bir, başka fırsat açık değilse).
//  • Deneme sonu: Patron ya da Menajer Modu'nun ücretsiz denemesi bitince 24 saat, bir kez (başka fırsat açık değilse).
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { track } from '../analytics';
import { activeSpecial } from '../engine/specialEvent';
import { L } from '../i18n';
import { getPref, setPref } from '../prefs';
import { LASTCHANCE_SKU } from './skus';
import { hasAll } from './premium';

export type DealKind = 'hosgeldin' | 'karacuma' | 'kemer' | 'deneme' | 'dogumgunu' | 'kemergeri' | 'sonsans' | 'donus';
/** sku: satılan ürün (Son Şans'ta LASTCHANCE_SKU, diğerlerinde DEAL_SKU) */
export type Deal = { kind: DealKind; ends: number; key: string; sku?: string };

const KEY = 'yol_firsat';
const H = 3600 * 1000;
const WELCOME_H = 72;
const BELT_H = 24;

type St = { donus?: number; acilis?: number; hos?: number; kemer?: number; deneme?: number; dogum?: number; dogumKey?: string; geri?: number; geriKey?: string; kapat?: number; grup?: 'a' | 'b'; son?: number; goruldu: string[] };

function load(): St {
  try {
    const r = JSON.parse(getPref(KEY) || '{}') as Partial<St>;
    return { donus: r.donus, acilis: r.acilis, hos: r.hos, kemer: r.kemer, deneme: r.deneme, dogum: r.dogum, dogumKey: r.dogumKey, geri: r.geri, geriKey: r.geriKey, kapat: r.kapat, grup: r.grup, son: r.son, goruldu: r.goruldu ?? [] };
  } catch {
    return { goruldu: [] };
  }
}

let st = load();
let shop: string | null = null;
let onStart: (() => void) | null = null;
/** Fırsat penceresi açılınca çağrılır (bildirimler yeniden planlansın). */
export const onDealStart = (f: () => void) => {
  onStart = f;
};
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
function commit(next: St) {
  st = next;
  setPref(KEY, JSON.stringify(st));
  notify();
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

/** Şu an açık fırsat (Tam Paket sahibine hiç gösterilmez). */
export function currentDeal(now = Date.now()): Deal | null {
  if (hasAll()) return null;
  const sp = activeSpecial(new Date(now));
  if (sp?.id === 'karacuma') return { kind: 'karacuma', ends: sp.bitis, key: `karacuma-${sp.yil}` };
  if (st.hos && now < st.hos + WELCOME_H * H) return { kind: 'hosgeldin', ends: st.hos + WELCOME_H * H, key: `hos-${st.hos}` };
  if (st.kemer && now < st.kemer + BELT_H * H) return { kind: 'kemer', ends: st.kemer + BELT_H * H, key: `kemer-${st.kemer}` };
  if (st.deneme && now < st.deneme + BELT_H * H) return { kind: 'deneme', ends: st.deneme + BELT_H * H, key: `deneme-${st.deneme}` };
  if (st.dogum && now < st.dogum + BELT_H * H) return { kind: 'dogumgunu', ends: st.dogum + BELT_H * H, key: `dogum-${st.dogum}` };
  if (st.geri && now < st.geri + BELT_H * H) return { kind: 'kemergeri', ends: st.geri + BELT_H * H, key: `geri-${st.geri}` };
  if (st.son && now < st.son + BELT_H * H) return { kind: 'sonsans', ends: st.son + BELT_H * H, key: `son-${st.son}`, sku: LASTCHANCE_SKU };
  if (st.donus && now < st.donus + BELT_H * H) return { kind: 'donus', ends: st.donus + BELT_H * H, key: `donus-${st.donus}` };
  return null;
}

/** 3. maçtan sonra Hoş Geldin penceresini bir kez açar. ready: fırsat ürünü mağazada bulundu (yoksa pencere boşa yanmaz). */
export function maybeStartWelcome(careerFights: number, ready: boolean) {
  if (!ready || st.hos || careerFights < 2 || hasAll()) return;
  commit({ ...st, hos: Date.now() });
  track('deal_start', { tur: 'hosgeldin' });
  onStart?.();
}

/**
 * İlk küçük alımı (İlk Kan, an paketi) yapan oyuncuya Hoş Geldin fırsatı 3. maçı beklemeden hemen açılır:
 * ödemeye hazır olduğunu gösterdi, ikinci alım en kolay şimdi gelir. Pencere zaten açıldıysa ya da Tam Paket sahibiyse dokunmaz.
 */
export function startWelcomeAfterPurchase(ready: boolean, neden: string) {
  if (!ready || st.hos || hasAll() || currentDeal()) return;
  commit({ ...st, hos: Date.now() });
  track('deal_start', { tur: 'hosgeldin', neden });
  onStart?.();
}

/** İlk UCC kemerinden sonra (Hoş Geldin bittiyse) 24 saatlik fırsat, bir kez. */
export function maybeStartBeltDeal(ready: boolean) {
  if (!ready || st.kemer || hasAll() || currentDeal()) return;
  commit({ ...st, kemer: Date.now() });
  track('deal_start', { tur: 'kemer' });
  onStart?.();
}

/** Patron ya da Menajer Modu denemesi bitince 24 saatlik fırsat, bir kez (başka fırsat açıksa beklemez, hiç açılmaz). */
export function maybeStartTrialDeal(ready: boolean, mod: string) {
  if (!ready || st.deneme || hasAll() || currentDeal()) return;
  commit({ ...st, deneme: Date.now() });
  track('deal_start', { tur: 'deneme', mod });
  onStart?.();
}

/**
 * Geri dönen oyuncu: en az 5 gün ara verip dönene 24 saatlik Tam Paket Fırsatı (en fazla 30 günde bir, başka fırsat açık değilse).
 * Her açılışta son açılış zamanı güncellenir; ilk açılışta yalnızca kaydedilir.
 */
export function maybeStartComebackDeal(ready: boolean) {
  if (!ready) return; // fiyat gelmeden açılış sayılmaz (aynı oturumda fırsat kaçmasın)
  const now = Date.now();
  const last = st.acilis;
  if (last && now - last < H) return commit({ ...st, acilis: now }); // aynı oturum
  const away = last ? now - last : 0;
  if (last && away >= 5 * 24 * H && !hasAll() && !currentDeal() && (!st.donus || now - st.donus > 30 * 24 * H)) {
    commit({ ...st, acilis: now, donus: now });
    track('deal_start', { tur: 'donus', gun: Math.round(away / (24 * H)) });
    onStart?.();
    return;
  }
  commit({ ...st, acilis: now });
}

/** Dövüşçünün doğum günü: 24 saatlik fırsat. key: aynı doğum günü için bir kez (kariyer + yaş). En fazla 45 günde bir. */
export function maybeStartBirthdayDeal(ready: boolean, key: string) {
  if (!ready || hasAll() || currentDeal() || st.dogumKey === key) return;
  if (st.dogum && Date.now() - st.dogum < 45 * 24 * H) return;
  commit({ ...st, dogum: Date.now(), dogumKey: key });
  track('deal_start', { tur: 'dogumgunu' });
  onStart?.();
}

/** Tam Paket Fırsatı duyurusu satın almadan kapatıldı: yalnızca ilk kapatma sayılır, oyuncu deney grubuna atanır. */
export function noteDealDismissed(kind: DealKind) {
  if (st.kapat || kind === 'sonsans' || hasAll()) return;
  const grup = Math.random() < 0.5 ? 'a' : 'b';
  commit({ ...st, kapat: Date.now(), grup });
  track('lastchance_eligible', { grup });
}
/** Son Şans: kapatmadan en az 2 saat sonra, açık fırsat yokken, grup a'da ömür boyu bir kez 24 saat. */
export function maybeStartLastChance(ready: boolean) {
  if (!ready || !st.kapat || st.grup !== 'a' || st.son || hasAll() || currentDeal()) return;
  if (Date.now() - st.kapat < 2 * H) return;
  commit({ ...st, son: Date.now() });
  track('deal_start', { tur: 'sonsans' });
  onStart?.();
}

/** Kemeri kaybedince 24 saatlik "Kemeri geri al" fırsatı (aynı kayıp için bir kez, en fazla 30 günde bir). */
export function maybeStartBeltLossDeal(ready: boolean, key: string) {
  if (!ready || hasAll() || currentDeal() || st.geriKey === key) return;
  if (st.geri && Date.now() - st.geri < 30 * 24 * H) return;
  commit({ ...st, geri: Date.now(), geriKey: key });
  track('deal_start', { tur: 'kemergeri' });
  onStart?.();
}

/** Fırsat penceresi açıldığında bir kez çıkan duyuru gösterildi. */
export function markDealSeen(key: string) {
  if (st.goruldu.includes(key)) return;
  commit({ ...st, goruldu: [...st.goruldu.slice(-9), key] });
}
export const dealSeen = (key: string) => st.goruldu.includes(key);

/** Saniyede bir yenilenen saat (geri sayım için). Fırsat bitince de yeniden çizilir. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Açık fırsat (dakikada bir ve durum değişince yeniden hesaplanır). */
export function useDeal(): Deal | null {
  useSyncExternalStore(subscribe, () => st, () => st);
  const now = useNow(30_000);
  return currentDeal(now);
}

/** Kalan süre: "2 gün 14:05:09" / "14:05:09" */
export function fmtLeft(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${d > 0 ? `${L("{0} gün", [d])} ` : ''}${hh}:${mm}:${ss}`;
}

// ---------- Paket Mağazası (tek ekran, her yerden açılır) ----------

export function openShop(kaynak: string) {
  shop = kaynak;
  track('shop_open', { kaynak });
  notify();
}
export function closeShop() {
  shop = null;
  notify();
}
export function useShop(): string | null {
  return useSyncExternalStore(subscribe, () => shop, () => null);
}

// ---------- Mağaza penceresinin sahibi ----------
// iOS bir pencere (Modal) açıkken kökten ikinci bir pencere açamaz: mağaza hiç görünmez ve "açık" durumda takılı
// kalırdı (sonra her yerdeki Tam Paket düğmesi ölü olurdu). Bu yüzden mağaza düğmesi barındıran her pencere kendi
// içinde bir mağaza yeri açar; mağaza en üstteki pencerenin içinde çizilir. Hiç pencere yoksa uygulama kökünde çizilir.
let hosts: number[] = [];
let hostSeq = 0;

/** Bu mağaza yeri şu an mağazayı çizmeli mi? Kök (nested=false) yalnızca açık pencere yokken çizer. */
export function useShopHost(nested: boolean): boolean {
  const [id] = useState(() => (nested ? ++hostSeq : 0));
  useLayoutEffect(() => {
    if (!id) return;
    hosts = [...hosts, id];
    notify();
    return () => {
      const wasTop = hosts[hosts.length - 1] === id;
      hosts = hosts.filter((x) => x !== id);
      // Pencere kapanınca içindeki mağaza da kapanır (başka yerde yarım açık kalmasın)
      if (wasTop) shop = null;
      notify();
    };
  }, [id]);
  const top = useSyncExternalStore(subscribe, () => hosts[hosts.length - 1] ?? 0, () => 0);
  return top === id;
}
