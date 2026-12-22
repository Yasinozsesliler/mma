// Şampiyon Paketi teklif anları. Kural: günde en fazla 3 pencere; sıradan teklifler arasında en az 4 saat; kilometre
// taşları (ilk nakavt, 5/10 galibiyet, UCC, kemer, sezon sonu) 4 saati beklemez ama iki pencere arasında en az 30 dakika
// olur ve her biri bir kez çıkar (sınıra takılan taş harcanmaz, sonra çıkar). Oyuncunun kendisi açtığı pencere sınırsızdır.
import { maybeOfferClub } from './club';
import { useSyncExternalStore } from 'react';
import { getPref, setPref } from '../prefs';
import { isPremium } from './premium';
import { noteHourAd } from './hour';

export type OfferReason = 'reklam' | 'reklam10' | 'yuva' | 'yuva5' | 'kemer' | 'galibiyet10' | 'ucc' | 'emeklilik' | 'sezon' | 'ligKemer' | 'genclik' | 'seri7' | 'ilkKO' | 'seri3' | 'galibiyet5' | 'efsane' | 'studyo' | 'tasarim' | 'reklamsiz' | 'onayli' | 'analist' | 'analiz';

const LAST_KEY = 'yol_teklif_son';
const GAP = 4 * 3600 * 1000;
const MILESTONE_GAP = 30 * 60 * 1000;
const PER_DAY = 3;
const DAY = 24 * 3600 * 1000;
const DAY_KEY = 'yol_teklif_gun';
let sessionAds = 0;
let open: OfferReason | null = null;
/** Geçiş reklamından sonra ekranın altında beliren küçük not */
let nudge = false;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

const today = () => new Date().toDateString();
function shownToday(): number {
  try {
    const r = JSON.parse(getPref(DAY_KEY) || 'null') as { d: string; n: number } | null;
    return r && r.d === today() ? r.n : 0;
  } catch {
    return 0;
  }
}
const sinceLast = () => Date.now() - Number(getPref(LAST_KEY) || 0);
/** Kendiliğinden pencere açılabilir mi: sıradan teklif (4 saat) ya da kilometre taşı (30 dakika); ikisinde de günde en fazla 3. */
function allowed(milestone: boolean) {
  if (isPremium() || shownToday() >= PER_DAY) return false;
  return sinceLast() > (milestone ? MILESTONE_GAP : GAP);
}

/** force: oyuncunun kendisi açtı (kilitli yuva gibi). milestone: bekleme süresi atlanır, oturum kuralı kalır. */
export function openOffer(reason: OfferReason, mode: boolean | 'milestone' = false) {
  if (isPremium()) return;
  if (mode !== true && !allowed(mode === 'milestone')) return;
  if (mode !== true) setPref(DAY_KEY, JSON.stringify({ d: today(), n: shownToday() + 1 }));
  setPref(LAST_KEY, String(Date.now()));
  open = reason;
  nudge = false;
  notify();
}

export function closeOffer() {
  open = null;
  notify();
}

/** Bir kez çıkan kilometre taşı teklifi (anahtar daha önce kullanıldıysa sessizce geçer; sınıra takılırsa harcanmaz). Açıldıysa true. */
export function milestoneOffer(reason: OfferReason, key: string, delay = 900): boolean {
  if (getPref(key) === '1' || open || !allowed(true)) return false;
  setPref(key, '1');
  setTimeout(() => openOffer(reason, 'milestone'), delay);
  return true;
}

/** Ödüllü reklam izlendi: oturumdaki 3. reklamdan sonra bir kez; ayrıca 10 reklamda bir (en fazla haftada bir). */
const ADS_DAY_KEY = 'yol_odullu_gun';
/** Bugün izlenen ödüllü reklam sayısı (Şampiyon Paketi'yle kaçırılanı göstermek için) */
export function adsWatchedToday(): number {
  try {
    const r = JSON.parse(getPref(ADS_DAY_KEY) || 'null') as { d: string; n: number } | null;
    return r && r.d === new Date().toDateString() ? r.n : 0;
  } catch {
    return 0;
  }
}
export function noteRewardedWatched() {
  sessionAds++;
  setPref(ADS_DAY_KEY, JSON.stringify({ d: new Date().toDateString(), n: adsWatchedToday() + 1 }));
  // Şampiyon Saati bu reklamla kazanıldıysa araya satış penceresi girmesin.
  if (noteHourAd()) return;
  const n = Number(getPref('yol_odullu_sayac') || 0) + 1;
  setPref('yol_odullu_sayac', String(n));
  const weekly = n >= 10 && Date.now() - Number(getPref('yol_teklif_reklam10') || 0) > 7 * DAY;
  if (weekly && allowed(true)) {
    setPref('yol_teklif_reklam10', String(Date.now()));
    setPref('yol_odullu_sayac', '0');
    setTimeout(() => openOffer('reklam10', 'milestone'), 1500);
  } else if (sessionAds === 3)
    setTimeout(() => {
      // Android'de abonelik satıştaysa üçüncü reklamdan sonra YOL Kulüp (reklamsız oyun) önerilir
      if (!maybeOfferClub('reklam3')) openOffer('reklam');
    }, 1500);
}

/** Kaç ödüllü reklam izlendi (haftalık teklif metninde). */
export const rewardedCount = () => Math.max(10, Number(getPref('yol_odullu_sayac') || 0));

/** Geçiş reklamı kapandı: günde en fazla bir kez küçük "reklamsız oyna" notu. */
export function noteInterstitialShown() {
  if (isPremium() || sinceLast() < MILESTONE_GAP) return;
  if (Date.now() - Number(getPref('yol_teklif_gecis') || 0) < DAY / 2) return;
  setPref('yol_teklif_gecis', String(Date.now()));
  nudge = true;
  notify();
}

export function closeNudge() {
  nudge = false;
  notify();
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

export function useOffer(): OfferReason | null {
  return useSyncExternalStore(subscribe, () => open, () => null);
}

export function useNudge(): boolean {
  return useSyncExternalStore(subscribe, () => nudge, () => false);
}
