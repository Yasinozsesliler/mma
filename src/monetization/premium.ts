// Satın alınan ürünler (tüm platformlar). Satın alma yerelde doğrulanır ve cihazda saklanır; mağazadan geri yüklenebilir.
import { useSyncExternalStore } from 'react';
import { getPref, setPref } from '../prefs';
import { ADFREE_SKU, BUNDLE_SKU, DEAL_SKU, EXIT_SKU, LASTCHANCE_SKU, PREMIUM_SKU, ULTIMATE_SKU, UPGRADE_SKU } from './skus';

/** Tam Paket Fırsatı = Tam Paket; Tam Paket (Şampiyon + Koleksiyon) içerdiği ürünleri de verir (diğer kontroller değişmeden çalışsın). */
const expand = (set: Set<string>) => {
  // Çıkış teklifinin indirimli ürünü = Şampiyon Paketi
  if (set.has(EXIT_SKU)) set.add(PREMIUM_SKU);
  // Tam Paket Fırsatı, Yükseltme ve Son Şans: üçü de Tam Paket'in kendisini verir
  if (set.has(DEAL_SKU) || set.has(UPGRADE_SKU) || set.has(LASTCHANCE_SKU)) set.add(ULTIMATE_SKU);
  if (set.has(ULTIMATE_SKU)) {
    set.add(PREMIUM_SKU);
    set.add(BUNDLE_SKU);
  }
  return set;
};

const LEGACY_KEY = 'yol_premium';
const KEY = 'yol_satinalim';

function load(): ReadonlySet<string> {
  const set = new Set<string>();
  try {
    for (const x of JSON.parse(getPref(KEY) || '[]') as string[]) set.add(x);
  } catch {}
  if (getPref(LEGACY_KEY) === '1') set.add(PREMIUM_SKU);
  return expand(set);
}

let owned = load();
const subs = new Set<() => void>();

export const owns = (sku: string) => owned.has(sku);
export const isPremium = () => owned.has(PREMIUM_SKU);
/** Tam Paket (ya da fırsat fiyatıyla alınmışı) sahibi mi? */
export const hasAll = () => owned.has(ULTIMATE_SKU);
/** Geçiş reklamları kapalı mı? (Şampiyon Paketi ya da Reklamsız Paket) */
export const isAdFree = () => owned.has(PREMIUM_SKU) || owned.has(ADFREE_SKU);

export function grant(sku: string) {
  if (owned.has(sku)) return;
  owned = expand(new Set([...owned, sku]));
  setPref(KEY, JSON.stringify([...owned]));
  if (owned.has(PREMIUM_SKU)) setPref(LEGACY_KEY, '1');
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const snap = () => owned;

export function useOwned(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, snap, snap);
}
export const usePremium = () => useOwned().has(PREMIUM_SKU);
export const useAdFree = () => {
  const o = useOwned();
  return o.has(PREMIUM_SKU) || o.has(ADFREE_SKU);
};
