// Mağazadaki sosyal kanıt satırı: son 7 günde paket alan oyuncu sayısı.
// Sayı RevenueCat raporundan alınır ve web sitesinde /stats.json olarak yayınlanır (uydurma sayı gösterilmez).
// Dosya yoksa, eskiyse (14 günden eski) ya da sayı küçükse satır hiç görünmez.
import { useEffect, useState } from 'react';
import { WEB_URL } from '../appConfig';
import { getPref, setPref } from '../prefs';

const KEY = 'yol_sosyal_kanit';
type Stats = { haftaAlim: number; tarih: string };
let cache: Stats | null = (() => {
  try {
    return JSON.parse(getPref(KEY) || 'null') as Stats | null;
  } catch {
    return null;
  }
})();
let fetched = false;

const fresh = (s: Stats | null) => !!s && s.haftaAlim >= 20 && Date.now() - new Date(s.tarih).getTime() < 14 * 24 * 3600 * 1000;

async function load(): Promise<void> {
  if (fetched || !WEB_URL) return;
  fetched = true;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch(`${WEB_URL}/stats.json`, { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return;
    const j = (await r.json()) as Partial<Stats>;
    if (typeof j.haftaAlim === 'number' && typeof j.tarih === 'string') {
      cache = { haftaAlim: Math.round(j.haftaAlim), tarih: j.tarih };
      setPref(KEY, JSON.stringify(cache));
    }
  } catch {
    // ağ yoksa önceki sayı kullanılır
  }
}

/** Son 7 günde paket alan oyuncu sayısı (gösterilecek kadar yeni ve büyükse), yoksa null. */
export function useWeeklyBuyers(): number | null {
  const [n, setN] = useState(() => (fresh(cache) ? cache!.haftaAlim : null));
  useEffect(() => {
    let on = true;
    void load().then(() => on && setN(fresh(cache) ? cache!.haftaAlim : null));
    return () => {
      on = false;
    };
  }, []);
  return n;
}
