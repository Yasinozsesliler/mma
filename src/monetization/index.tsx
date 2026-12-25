// Yerel (Android): AdMob ödüllü + geçiş reklamları ve Google Play satın alma (Şampiyon Paketi).
// Web sürümü reklamsızdır (index.web.tsx).
import { isEligibleForIntroOfferIOS, isUserCancelledError, useIAP } from 'expo-iap';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import mobileAds, { AdEventType, AdsConsent, InterstitialAd, RewardedAd, RewardedAdEventType } from 'react-native-google-mobile-ads';
import { track, trackAdRevenue, trackPurchase } from '../analytics';
import { getPref, setPref } from '../prefs';
import { pushScene } from '../audio/engine';
import { L } from '../i18n';
import { AD_IDS } from './ids';
import { grant, isAdFree, isPremium, owns, ownsForever } from './premium';
import { DEAL_SKU, EXIT_SKU, FIRSTBLOOD_SKU, LASTCHANCE_SKU, UPGRADE_SKU } from './skus';
import { ALL_SKUS, CLUB_IOS, CLUB_IOS_SKUS, CLUB_PLANS, CLUB_SUB, clubPlanOfIos, isClubSku, CLUB_LOYAL_OFFER, CLUB_INTRO_OFFER, CLUB_TRIAL_OFFER, isTicketSku, PREMIUM_SKU, TICKET_SKUS, ULTIMATE_SKU, type ClubPlanId } from './skus';
import { clubPlan, setClubFromStore, setClubPlans, type ClubPlan } from './club';
import { grantTickets } from '../arenaTickets';
import { activeSale, isDiscounted, pct, SALE_REF, type Sale } from './sale';

import { initMeta } from './meta';
import { initRevenueCat, rcBuyAndroid, rcLastErr, rcOwnedAndroid, rcRecordPurchase, rcSync } from './revenuecat';
import { noteRewardedWatched } from './offers';
import { noteAdShown } from './upsell';
import { hourActive } from './hour';
import { recordAd } from './weekly';
export { dismissWeekly, useWeeklyDue, weekSummary } from './weekly';
export { hasAll, isAdFree, isPremium, owns, ownsForever, useAdFree, useOwned, usePremium } from './premium';
export { chestReady, clubActive, clubAvailable, closeClub, CLUB_CHEST_TICKETS, CLUB_DAILY_TICKETS, maybeOfferClub, openClub, takeChest, useChestReady, takeDaily, useDailyReady, dailyNextStreak, dailyStreak, giftReady, giftOpensAt, takeGift, useGiftReady, useClub, useClubOpen, useClubPlans, type ClubPlan } from './club';

/** Bu platformda reklam ve satın alma var mı? */
export const MONETIZATION = true;
/** Uygulama içi satın almalar (Şampiyon Paketi, Reklamsız Paket): her iki platformda açık. */
export const PURCHASES = true;
/** Dolaptaki kozmetik paket mağazası (eldiven, şort, kemer, çerçeve paketleri + Efsane Koleksiyonu) açık (iPhone ve Android). */
export const PACK_STORE = true;
/** Efsaneler Paketi, Şampiyon + Koleksiyon ve kilitli efsanelerin 1. bölüm denemesi (iPhone ve Android). */
export const LEGENDS_STORE = true;
/** Antrenör Modu (antrenor_modu) — iPhone ve Android. */
export const COACH_STORE = true;
/** Hakem Modu (hakem_modu) — iPhone ve Android. */
export const REF_STORE = true;
/** Menajer Modu (menajer_modu): mağaza ürünleri açılana kadar mobilde kapalı (web'de açık). */
export const MGR_STORE = true;
export { dismissUpsell, useUpsellDue } from './upsell';
export { HOUR_GOAL, hourActive, startHour, takeHourEndOffer, useHour } from './hour';
export { closeShop, currentDeal, dealSeen, fmtLeft, markDealSeen, maybeStartBeltDeal, maybeStartBeltLossDeal, maybeStartLastChance, noteDealDismissed, maybeStartBirthdayDeal, maybeStartComebackDeal, maybeStartTrialDeal, maybeStartWelcome, startWelcomeAfterPurchase, openShop, useDeal, useNow, useShop, useShopHost, type Deal, type DealKind } from './deals';
export { grantMoment, markMomentGranted, markMomentSeen, maybeStartMoment, momentDef, momentOpen, momentsDue, MOMENT_H, MOMENTS, useMomentState } from './momentPacks';
export { FIRSTBLOOD_CASH, FIRSTBLOOD_LAST, FIRSTBLOOD_TICKETS, firstBloodRetry, firstBloodEnds, firstBloodGrantDue, firstBloodSeen, markFirstBloodGranted, markFirstBloodSeen, markTasteEndSeen, maybeStartFirstBlood, tasteEnds, tasteJustEnded, useFirstBloodState } from './firstBlood';
export { closeExit, exitEnds, maybeShowExit, noteOfferDismissed, useExitOpen } from './exitOffer';
export { closeNudge, closeOffer, milestoneOffer, noteInterstitialShown, openOffer, rewardedCount, useNudge, useOffer, type OfferReason } from './offers';

// ---------- Reklamlar ----------

let started = false;
let canAds = false;
let privacyRequired = false;
let rewarded: RewardedAd | null = null;
let rewardedReady = false;
let interstitial: InterstitialAd | null = null;
let interstitialReady = false;
let sdkReady = false;
let wantRewarded = false;
let wantInterstitial = false;

/** Uygulama açılışında: gerekiyorsa (AB/İngiltere) izin formu ve reklam SDK'sı. Reklam İSTENMEZ: istek yalnızca
 *  oyuncunun reklamı görebileceği an yaklaşınca atılır (teklif ekranda göründüğünde / reklam anına bir maç kala).
 *  Görülmeyecek reklam için istek atmak eşleşme oranını değil, gösterim oranını düşürür ve AdMob'da boşa istek sayılır. */
export async function initMonetization() {
  if (started) return;
  started = true;
  try {
    const info = await AdsConsent.gatherConsent();
    canAds = info.canRequestAds;
    privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
  } catch {
    try {
      canAds = (await AdsConsent.getConsentInfo()).canRequestAds;
    } catch {
      canAds = false;
    }
  }
  if (!canAds) return;
  // iPhone: reklam kimliği yalnızca Apple'ın izin penceresiyle (ATT). AdMob'daki açıklama mesajı pencereyi zaten
  // açtıysa bu çağrı yalnızca durumu döndürür; açmadıysa pencere burada, reklamlar istenmeden önce çıkar.
  if (Platform.OS === 'ios') {
    const att = await requestTrackingPermissionsAsync().catch(() => undefined);
    // Meta SDK (yalnızca iPhone): reklam kampanyalarının kurulum ölçümü
    void initMeta(att?.granted === true);
  } else if (Platform.OS === 'android') {
    // Android: reklam onayı (UMP) alındıysa Meta SDK açılır; Meta kurulum kampanyaları kurulumları görebilsin
    void initMeta(true);
  }
  await mobileAds()
    .initialize()
    .catch(() => undefined);
  sdkReady = true;
  // SDK hazır olmadan ekrana gelmiş teklifler varsa onlar için şimdi iste
  if (wantRewarded) loadNow(rSlot, rewardedReady, loadRewarded);
  if (wantInterstitial) loadNow(iSlot, interstitialReady, loadInterstitial);
}

// Yükleme: aynı anda tek istek. Otomatik yeniden deneme ve uygulamaya dönüşte istek YOK: başarısız olursa bir sonraki
// gösterim fırsatında (teklif yeniden göründüğünde ya da oyuncu dokunduğunda) yeniden istenir. Reklamın az olduğu
// yerlerde aynı oturumda art arda boş istek atılmasın diye son başarısızlıktan sonra 60 sn beklenir (dokunuşta beklenmez).
type Slot = { loading: boolean; failAt: number };
const rSlot: Slot = { loading: false, failAt: 0 };
const iSlot: Slot = { loading: false, failAt: 0 };
const cooled = (slot: Slot) => Date.now() - slot.failAt > 60_000;

function failed(slot: Slot) {
  slot.loading = false;
  slot.failAt = Date.now();
}

/** Hazır değilse ve şu an yüklenmiyorsa yükler. `force`: oyuncu reklamı şimdi istedi, bekleme süresine bakma. */
function loadNow(slot: Slot, ready: boolean, load: () => void, force = false) {
  if (ready || slot.loading || !started || !sdkReady || !canAds) return;
  if (!force && !cooled(slot)) return;
  load();
}

/** Gösterim başına reklam geliri Analytics'e (oyuncu başına toplam gelir hesaplanabilsin). */
function paid(e: { value?: number; currency?: string; responseInfo?: unknown } | undefined, format: string) {
  if (!e || !(Number(e.value) > 0)) return;
  const src = (e.responseInfo as { loadedAdapterResponse?: { adSourceName?: unknown } | null } | null | undefined)?.loadedAdapterResponse?.adSourceName;
  trackAdRevenue({ value: Number(e.value), currency: e.currency || 'USD', format, source: typeof src === 'string' ? src : '' });
}

function loadRewarded() {
  if (rSlot.loading) return;
  try {
    rSlot.loading = true;
    const ad = RewardedAd.createForAdRequest(AD_IDS.rewarded);
    rewarded = ad;
    rewardedReady = false;
    ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      rewardedReady = true;
      rSlot.loading = false;
    });
    ad.addAdEventListener(AdEventType.PAID, (e) => paid(e, 'rewarded'));
    ad.addAdEventListener(AdEventType.ERROR, () => {
      // Gösterim sırasındaki hata showRewarded'da ele alınır; burada yalnızca yükleme hatası yeniden denenir
      if (rewardedReady) return;
      failed(rSlot);
    });
    ad.load();
  } catch {
    failed(rSlot);
  }
}

function loadInterstitial() {
  if (iSlot.loading || isAdFree()) return;
  try {
    iSlot.loading = true;
    const ad = InterstitialAd.createForAdRequest(AD_IDS.interstitial);
    interstitial = ad;
    interstitialReady = false;
    ad.addAdEventListener(AdEventType.LOADED, () => {
      interstitialReady = true;
      iSlot.loading = false;
    });
    ad.addAdEventListener(AdEventType.PAID, (e) => paid(e, 'interstitial'));
    ad.addAdEventListener(AdEventType.ERROR, () => {
      if (interstitialReady) return;
      failed(iSlot);
    });
    ad.load();
  } catch {
    failed(iSlot);
  }
}

/**
 * Ödüllü reklam. Şampiyon Paketi sahiplerine ödül reklamsız ve anında verilir.
 * 'odul': ödül kazanıldı · 'iptal': reklam yarıda kapatıldı · 'yok': şu an reklam yok (internet/doluluk)
 */
/** Reklam hazır değilse yüklenmesini en fazla `ms` bekler (yükleme hata verirse erken bırakır). */
function waitRewarded(ms: number): Promise<boolean> {
  wantRewarded = true;
  loadNow(rSlot, rewardedReady, loadRewarded, true);
  const end = Date.now() + ms;
  return new Promise((resolve) => {
    const tick = () => {
      if (rewardedReady) return resolve(true);
      if (!rSlot.loading || Date.now() > end) return resolve(false);
      setTimeout(tick, 250);
    };
    tick();
  });
}

/** Hangi teklifin sonuçlandığını olay adında taşır (GA'da özel boyut tanımlamadan kırılım). */
const rwTrack = (yer: string, r: 'odul' | 'iptal' | 'yok' | 'gor') => {
  const y = yer.replace(/[^a-z0-9]/gi, '_').slice(0, 24);
  track(`rw_${r}_${y}`);
};
const seenOffers = new Set<string>();
/** Ödüllü teklif ekranda göründü: reklam bu an istenir (oyuncu dokununca hazır olsun). Ölçüm oturumda yer başına bir kez. */
export function noteRewardedOffer(yer: string) {
  if (isPremium() || hourActive()) return;
  wantRewarded = true;
  loadNow(rSlot, rewardedReady, loadRewarded);
  if (!canAds || seenOffers.has(yer)) return;
  seenOffers.add(yer);
  rwTrack(yer, 'gor');
}

export async function showRewarded(yer = 'genel'): Promise<'odul' | 'iptal' | 'yok'> {
  if (isPremium() || hourActive()) return 'odul';
  // Hazır değilse hemen "reklam yok" demek yerine birkaç saniye yüklenmesini bekle
  if ((!rewarded || !rewardedReady) && canAds && started && !(await waitRewarded(8000))) {
    track('rewarded_ad', { sonuc: 'yok', yer });
    rwTrack(yer, 'yok');
    return 'yok';
  }
  const ad = rewarded;
  if (!ad || !rewardedReady) {
    track('rewarded_ad', { sonuc: 'yok', yer });
    rwTrack(yer, 'yok');
    return 'yok';
  }
  return new Promise((resolve) => {
    let earned = false;
    const unmute = pushScene('off'); // reklam sesi oyunun müziğiyle karışmasın
    const offs: (() => void)[] = [];
    const done = (r: 'odul' | 'iptal' | 'yok') => {
      offs.forEach((f) => f());
      unmute();
      rewardedReady = false;
      rewarded = null; // bir sonraki reklam, teklif yeniden göründüğünde istenir
      track('rewarded_ad', { sonuc: r, yer });
      rwTrack(yer, r);
      if (r === 'odul') (noteRewardedWatched(), recordAd('o'));
      resolve(r);
    };
    offs.push(ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => (earned = true)));
    offs.push(ad.addAdEventListener(AdEventType.CLOSED, () => done(earned ? 'odul' : 'iptal')));
    offs.push(ad.addAdEventListener(AdEventType.ERROR, () => done(earned ? 'odul' : 'yok')));
    ad.show().catch(() => done('yok'));
  });
}

export const rewardedAvailable = () => isPremium() || (canAds && rewardedReady);

/** Geçiş reklamı yalnızca bir sonraki maç sonunda gerçekten gösterilecekse istenir: dövüş ekranı açıldığında çağrılır,
 *  reklam dövüş sürerken yüklenir ve maç bitince hazır olur. Gösterilmeyecek maçlarda istek atılmaz. */
export async function prepareInterstitial(careerFights: number) {
  if (isAdFree() || hourActive() || !canAds) return;
  // maybeInterstitial maç bitince sayacı bir artırıp aynı kuralı uygular (ilk 5 maç reklamsız, 4 maçta ve 6 dakikada bir)
  const due = careerFights + 1 >= 5 && fightsSinceAd + 1 >= 4 && Date.now() - lastAdAt > 300_000;
  if (!due) return;
  wantInterstitial = true;
  loadNow(iSlot, interstitialReady, loadInterstitial);
}

/** AB/İngiltere kullanıcıları reklam iznini sonradan değiştirebilmeli. */
export const adPrivacyRequired = () => privacyRequired;
export async function showAdPrivacyOptions() {
  try {
    const info = await AdsConsent.showPrivacyOptionsForm();
    canAds = info.canRequestAds;
  } catch {}
}

let fightsSinceAd = 0;
let lastAdAt = 0;

/** Maç sonrası geçiş reklamı (oyuncuyu bunaltmadan): ilk 5 dövüş reklamsız, sonra en az 4 dövüşte ve 6 dakikada bir;
 *  mağlubiyetten hemen sonra hiç gösterilmez (kötü anı reklamla bölmeyiz). */
// ---------- Arena geçiş reklamı ----------
// Her 3 Arena maçında bir; sonuç ekranından çıkarken gösterilir (sonucu görmeden araya girmez).
// Kariyer reklamlarıyla aynı "son reklamdan bu yana" süresini paylaşır (iki mod arasında art arda reklam çıkmaz).
export const ARENA_AD_EVERY = 3;
let arenaSinceAd = 0;
/** Arena maçı başlarken: bu maçın sonunda reklam sırası geliyorsa reklam şimdiden yüklenir. */
export function prepareArenaInterstitial() {
  if (isAdFree() || hourActive() || !canAds) return;
  if (arenaSinceAd + 1 < ARENA_AD_EVERY || Date.now() - lastAdAt < 180_000) return;
  wantInterstitial = true;
  loadNow(iSlot, interstitialReady, loadInterstitial);
}
/** Arena maçı bitti (sayaç artar). */
export function noteArenaFight() {
  arenaSinceAd++;
}
/** Sonuç ekranından çıkarken: sırası geldiyse ve reklam hazırsa gösterir. */
export async function maybeArenaInterstitial(): Promise<boolean> {
  if (isAdFree() || hourActive() || !canAds) return false;
  if (arenaSinceAd < ARENA_AD_EVERY || Date.now() - lastAdAt < 180_000) return false;
  const ad = interstitial;
  if (!ad || !interstitialReady) return false;
  await new Promise<void>((resolve) => {
    const unmute = pushScene('off');
    const offs: (() => void)[] = [];
    const done = () => {
      offs.forEach((f) => f());
      unmute();
      resolve();
    };
    offs.push(ad.addAdEventListener(AdEventType.CLOSED, done));
    offs.push(ad.addAdEventListener(AdEventType.ERROR, done));
    ad.show().catch(done);
  });
  arenaSinceAd = 0;
  fightsSinceAd = 0;
  lastAdAt = Date.now();
  noteAdShown();
  recordAd('g');
  track('interstitial_shown', { yer: 'arena' });
  interstitial = null;
  interstitialReady = false;
  wantInterstitial = false;
  return true;
}
export async function maybeInterstitial(careerFights: number, afterLoss = false): Promise<boolean> {
  if (isAdFree() || hourActive() || !canAds) return false;
  fightsSinceAd++;
  if (afterLoss || careerFights < 5 || fightsSinceAd < 4 || Date.now() - lastAdAt < 360_000) return false;
  const ad = interstitial;
  if (!ad || !interstitialReady) return false; // hazır değil: bir sonraki maçın dövüş ekranında yeniden istenir
  await new Promise<void>((resolve) => {
    const unmute = pushScene('off');
    const offs: (() => void)[] = [];
    const done = () => {
      offs.forEach((f) => f());
      unmute();
      resolve();
    };
    offs.push(ad.addAdEventListener(AdEventType.CLOSED, done));
    offs.push(ad.addAdEventListener(AdEventType.ERROR, done));
    ad.show().catch(done);
  });
  fightsSinceAd = 0;
  lastAdAt = Date.now();
  noteAdShown();
  recordAd('g');
  track('interstitial_shown', { mac_no: careerFights });
  interstitial = null;
  interstitialReady = false;
  wantInterstitial = false;
  return true;
}

// ---------- Satın alma (Google Play) ----------

type BuyResult = 'ok' | 'iptal' | 'hata';

/** Ödemesi henüz onaylanmamış satın alma mı? (Play'de nakit/operatör ödemesi; App Store'da "Satın almak için sor") */
function isPendingPurchase(p: unknown): boolean {
  const x = p as { purchaseState?: unknown; purchaseStateAndroid?: unknown } | null;
  const st = String(x?.purchaseState ?? '').toLowerCase();
  return st === 'pending' || st === 'deferred' || x?.purchaseStateAndroid === 2;
}
let prices: Record<string, string> = {};
/** Sayısal fiyat ve para birimi ("ayrı ayrı alsan" toplamı ve indirim oranı için) */
let amounts: Record<string, { n: number; cur: string }> = {};
const priceSubs = new Set<() => void>();
let buyFn: ((sku: string) => Promise<unknown>) | null = null;
let fetchFn: (() => Promise<unknown>) | null = null;
/** Ürünler 15'lik gruplar halinde istenir: Play tek istekte çok ürünü bazı cihazlarda reddedebiliyor. */
/** Fiyatı istenen bütün ürünler: sahiplik ürünleri + tüketilen Arena bileti paketleri. */
const FETCH_SKUS = [...ALL_SKUS, ...Object.keys(TICKET_SKUS)];
const CHUNKS: string[][] = Array.from({ length: Math.ceil(FETCH_SKUS.length / 15) }, (_, i) => FETCH_SKUS.slice(i * 15, i * 15 + 15));
/** Tüketilen ürünün işlem kimliği (aynı satın almanın iki kez bilet vermemesi için). */
const txId = (p: unknown) => {
  const x = p as { purchaseToken?: unknown; transactionId?: unknown; id?: unknown } | null;
  return String(x?.purchaseToken ?? x?.transactionId ?? x?.id ?? '');
};
let fetchOneFn: ((sku: string) => Promise<unknown>) | null = null;
let restoreFn: (() => Promise<unknown>) | null = null;
let pending: { sku: string; resolve: (r: BuyResult) => void; tries?: number; rc?: boolean; busy?: boolean; code?: string } | null = null;

/** Android'de mağaza bağlantısı/ürün sorgusu hatasında yeniden deneme beklemeleri (Google: NETWORK_ERROR ve SERVICE_UNAVAILABLE
 *  artan aralıklarla yeniden denenmeli). iOS'ta tek yeniden deneme yeter. */
const RETRY_WAIT = Platform.OS === 'android' ? [1_500, 4_000, 8_000] : [1_500, 4_000];

// ---------- Play'e ulaşılamadı penceresi (Android) ----------
/** Bütün denemelerden sonra hâlâ Google Play'e ulaşılamadıysa oyuncuya ne yapacağını gösteren pencere. */
let buyHelp: { sku: string; code: string } | null = null;
const helpSubs = new Set<() => void>();
const setBuyHelp = (v: typeof buyHelp) => {
  buyHelp = v;
  helpSubs.forEach((f) => f());
};
export const closeBuyHelp = () => setBuyHelp(null);
/** Android: ödeme düğmesinin altındaki "Kart yok mu?" notu ödeme yolları penceresini açar (satın alma başlatmadan). */
export const openPayHelp = () => {
  track('pay_help_note');
  setBuyHelp({ sku: '', code: 'iptal' });
};
export const useBuyHelp = () =>
  useSyncExternalStore(
    (f) => {
      helpSubs.add(f);
      return () => void helpSubs.delete(f);
    },
    () => buyHelp,
    () => null,
  );
/** Pencereyi gerektiren hatalar: Play'e/ürün bilgisine ulaşılamadı ya da ödeme sistemi kullanılamıyor. */
const HELP_CODES = new Set(['query_product', 'sku_not_found', 'network_error', 'service_unavailable', 'service_disconnected', 'service_error', 'service_timeout', 'not_prepared', 'billing_unavailable', 'item_unavailable']);

/** Android: Google'ın ödeme penceresinden geri dönen oyuncuya (çoğunlukla Play'de ödeme yöntemi yok) en çok 3 günde bir
 *  ödeme yolu yardımı gösterilir. */
const PAY_HELP_KEY = 'yol_odeme_yardim';
function payHelpDue() {
  return Platform.OS === 'android' && Date.now() - Number(getPref(PAY_HELP_KEY) || 0) > 3 * 86_400_000;
}

/** Satın alma geliri Analytics'e (GA4 "purchase"): oyuncu başına gelir ve kampanya kârı ölçülebilsin. */
function logRevenue(sku: string) {
  const a = amounts[sku];
  if (!a || !(a.n > 0)) return;
  trackPurchase({ value: a.n, currency: a.cur, sku, tur: isTicketSku(sku) ? 'bilet' : 'paket' });
}

const settle = (r: BuyResult) => {
  // Sonuç olay adında: Analytics'te özel boyut tanımlamadan vazgeçme ile hatayı ve ürünü ayırabilmek için
  if (pending) {
    track(r === 'ok' ? 'iap_success' : 'iap_fail', { sku: pending.sku, sonuc: r });
    if (r === 'ok' && pending.sku !== CLUB_SUB) logRevenue(pending.sku);
    if (r === 'iptal' && payHelpDue() && pending.sku !== CLUB_SUB) {
      setPref(PAY_HELP_KEY, String(Date.now()));
      track('pay_help_shown', { sku: pending.sku });
      setBuyHelp({ sku: pending.sku, code: 'iptal' });
    }
    track(`iap_${r === 'ok' ? 'ok' : r === 'iptal' ? 'cancel' : 'error'}_${pending.sku}`.slice(0, 40));
    // Android'de Play'e hiç ulaşılamadıysa oyuncuya çözümü gösteren pencere açılır (yalnız oyuncunun başlattığı satın almada)
    if (r === 'hata' && Platform.OS === 'android' && pending.code && HELP_CODES.has(pending.code)) {
      track('iap_help_shown', { kod: pending.code });
      setBuyHelp({ sku: pending.sku, code: pending.code });
    }
  }
  pending?.resolve(r);
  pending = null;
};

/** Mağaza hata kodu (expo-iap ErrorCode: already-owned, sku-not-found, billing-unavailable …) */
const errCode = (e: unknown) =>
  String((e as { code?: unknown } | null)?.code ?? 'unknown')
    .replace(/[^a-z0-9]+/gi, '_')
    .toLowerCase();
/** Bağlantı / ürün listesi kaynaklı, bir kez yeniden denemeye değer hatalar */
const RETRY = new Set(['sku_not_found', 'not_prepared', 'service_disconnected', 'service_unavailable', 'item_unavailable', 'service_error', 'network_error', 'query_product', 'service_timeout']);
/** Son başarısız satın almanın hata kodu (oyuncuya doğru mesajı göstermek için) */
let lastErr = '';
/** Satın alma hatasında gösterilecek metin: Play faturalandırması yoksa ya da mağazaya ulaşılamıyorsa ne yapılacağını söyler. */
export function buyErrorText() {
  if (lastErr === 'bekliyor') return L("Ödemen onay bekliyor. Onaylanınca paket kendiliğinden açılır.");
  if (lastErr === 'billing_unavailable') return L("Google Play ödeme sistemi bu cihazda kullanılamıyor. Play Store'u güncelleyip Google hesabınla giriş yaptığından emin ol, sonra tekrar dene.");
  if (RETRY.has(lastErr)) return L("Mağazaya şu an ulaşılamadı. İnternet bağlantını kontrol edip birkaç saniye sonra tekrar dene.");
  return L("Satın alma şu an yapılamadı. Biraz sonra tekrar dene.");
}

/** Satın alma hatası: iptal mi, kurtarılabilir mi, gerçek hata mı? Kod olay adına yazılır (Analytics'te özel boyut gerekmez). */
/** Mağazanın ham cevap kodu (Play BillingResponseCode / StoreKit), teşhis için olay adına yazılır. */
function rawCode(e: unknown): string {
  const x = e as { responseCode?: unknown; message?: unknown } | null;
  if (x?.responseCode != null) return String(x.responseCode);
  const m = String(x?.message ?? '').match(/"responseCode"\s*:\s*(-?\d+)/);
  return m ? m[1] : 'x';
}

async function failPurchase(e: unknown) {
  const cur = pending;
  // Aynı hata iki kez gelir (hata dinleyicisi + reddedilen requestPurchase sözü). Kurtarma sürerken ya da bekleyen satın
  // alma yokken gelen kopyalar yok sayılır; yoksa yedek yol ile yeniden deneme aynı anda iki ödeme penceresi açıyordu.
  if (!cur) {
    track(`iap_bg_${errCode(e)}`.slice(0, 40));
    return;
  }
  if (cur.busy) return;
  if (isUserCancelledError(e)) return settle('iptal');
  const code = errCode(e);
  lastErr = code;
  cur.code = code;
  track(`iap_e_${code}`.slice(0, 40), { sku: cur.sku, platform: Platform.OS, rc: rawCode(e), fiyat: prices[cur.sku] ? 1 : 0 });
  if (code === 'query_product' || code === 'sku_not_found') track(`iap_q_${Platform.OS}_${rawCode(e)}_${prices[cur.sku] ? 'f' : 'nf'}`.slice(0, 40));
  cur.busy = true;
  try {
    await recover(cur, code);
  } finally {
    cur.busy = false;
  }
}

async function recover(cur: NonNullable<typeof pending>, code: string) {
  // Abonelik: "zaten üyesin" → mağazadan doğrula; başka hatada yeniden deneme ya da yedek yol yok
  if (cur.sku === CLUB_SUB) {
    if (code === 'already_owned') {
      await restoreFn?.().catch(() => undefined);
      setClubFromStore(true);
      return settle('ok');
    }
    return settle('hata');
  }
  // Mağaza "zaten sahipsin" diyorsa: daha önce alınmış ama açılmamış → geri yükle ve aç
  if (code === 'already_owned') {
    await restoreFn?.().catch(() => undefined);
    // Bilet paketi: tüketilmemiş eski satın alma, geri yüklenen listede bilete çevrilip tüketilir (aşağıdaki StoreManager)
    if (isTicketSku(cur.sku)) return settle('hata');
    grant(cur.sku);
    void rcSync();
    return settle('ok');
  }
  // Mağaza bağlantısı / ürün listesi henüz hazır değilse: yalnız bu ürünü yeniden iste ve yeniden dene.
  // Android'de iki kez, artan aralıklarla (1,5 sn, 4 sn) denenir: Play'in NETWORK_ERROR (12) cevabı çoğunlukla geçicidir.
  const tries = cur.tries ?? 0;
  if (RETRY.has(code) && tries < RETRY_WAIT.length && buyFn) {
    cur.tries = tries + 1;
    track(`iap_retry_${tries + 1}`, { sku: cur.sku, kod: code });
    await new Promise((r) => setTimeout(r, RETRY_WAIT[tries]));
    await (fetchOneFn?.(cur.sku) ?? fetchFn?.() ?? Promise.resolve()).catch(() => undefined);
    if (pending !== cur) return;
    const f = buyFn as ((sku: string) => Promise<unknown>) | null;
    if (f) {
      cur.busy = false;
      return void f(cur.sku).catch((x) => void failPurchase(x));
    }
    // Bağlantı bu arada düştüyse doğrudan yedek yola geçilir
  }
  // Android: expo-iap Play'e ulaşamadıysa (çoğunlukla query_product) aynı satın alma RevenueCat'in kendi Play bağlantısıyla
  // bir kez denenir. Oyuncu yalnızca Google'ın ödeme penceresini görür.
  if (Platform.OS === 'android' && !cur.rc && code !== 'developer_error' && !isTicketSku(cur.sku)) {
    cur.rc = true;
    track('iap_rc_try', { sku: cur.sku });
    const r = await rcBuyAndroid(cur.sku);
    if (pending !== cur) return;
    track(`iap_rc_${r}`, { sku: cur.sku, neden: rcLastErr() });
    // Neden olay adında: Analytics'te özel boyut tanımlamadan görünsün
    if (r === 'hata') track(`iap_rch_${rcLastErr()}`.replace(/[^a-z0-9_]+/gi, '_').slice(0, 40));
    if (r === 'ok') track('iap_rc_kurtardi', { sku: cur.sku, kod: code });
    if (r === 'ok') {
      grant(cur.sku);
      return settle('ok');
    }
    return settle(r);
  }
  settle('hata');
}

/** Ürünün mağazadaki yerel fiyatı (yüklenmediyse null). */
/** Fiyat biliniyor mu (hook olmadan; teklif penceresi açılırken bakılır). */
export const priceOf = (sku: string): string | null => prices[sku] ?? null;

/** Süreli indirimde mağazanın gerçekten indirimli verdiği ürün mü (sale.ts) */
export const saleOn = (sku: string): boolean => isDiscounted(sku, amounts[sku]?.n, amounts[SALE_REF.sku]?.n);

export function usePrice(sku: string): string | null {
  return useSyncExternalStore(
    (f) => {
      priceSubs.add(f);
      return () => void priceSubs.delete(f);
    },
    () => (prices[sku] ? (saleOn(sku) ? `${prices[sku]} · −${pct(activeSale()?.oran ?? 0)}` : prices[sku]) : null),
    () => null,
  );
}
/** İndirimin kendisi (mağaza gerçekten indirimli fiyat veriyorsa; yoksa null). */
export function useSale(): Sale | null {
  return useSyncExternalStore(
    (f) => {
      priceSubs.add(f);
      return () => void priceSubs.delete(f);
    },
    () => (saleOn(ULTIMATE_SKU) || saleOn(PREMIUM_SKU) ? activeSale() : null),
    () => null,
  );
}
export const usePremiumPrice = () => usePrice(PREMIUM_SKU);

/** Ürünlerin sayısal fiyatı (yüklenmediyse null). Bileşen başına bir kez çağrılır: hepsi gelince dolar. */
export function useAmounts(skus: string[]): ({ n: number; cur: string } | null)[] {
  const key = useSyncExternalStore(
    (f) => {
      priceSubs.add(f);
      return () => void priceSubs.delete(f);
    },
    () => skus.map((k) => (amounts[k] ? `${amounts[k].n}${amounts[k].cur}` : '')).join('|'),
    () => '',
  );
  return key.split('|').map((_, i) => amounts[skus[i]] ?? null);
}

/** Ödeme öncesi özet: ana paketlerde mağazanın ödeme penceresinden önce oyuncuya ne alacağı tek ekranda gösterilir
 *  (dünkü veride ödeme penceresine gelenlerin çoğu orada vazgeçiyordu). Onaylarsa satın alma başlar. */
const CONFIRM_SKUS = new Set([PREMIUM_SKU, ULTIMATE_SKU, DEAL_SKU, EXIT_SKU, UPGRADE_SKU, LASTCHANCE_SKU, FIRSTBLOOD_SKU]);
let confirmState: { sku: string; resolve: (r: BuyResult) => void } | null = null;
const confirmSubs = new Set<() => void>();
const setConfirm = (v: typeof confirmState) => {
  confirmState = v;
  confirmSubs.forEach((f) => f());
};
export const useBuyConfirm = () =>
  useSyncExternalStore(
    (f) => {
      confirmSubs.add(f);
      return () => void confirmSubs.delete(f);
    },
    () => confirmState?.sku ?? null,
    () => null,
  );
/** Özet ekranında "Satın al": pencere kapanır, mağazanın ödeme penceresi açılır */
export function confirmBuy() {
  const c = confirmState;
  if (!c) return;
  setConfirm(null);
  track('iap_ozet_onay', { sku: c.sku });
  void startBuy(c.sku).then(c.resolve);
}
/** Özet ekranında vazgeçti */
export function cancelBuy() {
  const c = confirmState;
  if (!c) return;
  setConfirm(null);
  track('iap_ozet_vazgec', { sku: c.sku });
  track(`iap_ozet_vazgec_${c.sku}`.slice(0, 40));
  c.resolve('iptal');
}

export function buy(sku: string, skipConfirm = false): Promise<BuyResult> {
  if (skipConfirm || !CONFIRM_SKUS.has(sku) || (!buyFn && Platform.OS !== 'android')) return startBuy(sku);
  confirmState?.resolve('iptal');
  track('iap_ozet', { sku });
  return new Promise((resolve) => setConfirm({ sku, resolve }));
}

function startBuy(sku: string): Promise<BuyResult> {
  // Android'de mağaza bağlantısı yoksa da RevenueCat yedek yolu denenir
  if (!buyFn && Platform.OS !== 'android') return Promise.resolve('hata');
  settle('iptal');
  track('iap_start', { sku });
  return new Promise((resolve) => {
    pending = { sku, resolve };
    // Ürün listesi henüz gelmediyse önce yeniden istenir (mağaza ilk açılışta geç cevap verebiliyor). Android'de ürün bilgisi
    // bağlantı yenilenince düşebiliyor (query_product hatası): satın almadan önce her seferinde tazelenir.
    lastErr = '';
    if (!buyFn) return void failPurchase({ code: 'not_prepared' });
    // Play satın almadan hemen önce ürünü zaten tazeliyor; fiyat hiç gelmediyse yalnız bu ürün istenir (30 ürünlük toplu istek değil).
    const go = prices[sku] ? Promise.resolve() : (fetchOneFn?.(sku) ?? Promise.resolve()).catch(() => undefined);
    void go.then(() => buyFn!(sku)).catch((e) => void failPurchase(e));
  });
}
export const buyPremium = () => buy(PREMIUM_SKU);

/** YOL Kulüp aboneliği: seçilen plan (deneme teklifi varsa onunla) Google Play'den satın alınır. */
/** Paketi kalıcı olarak satın almış (Kulüp üyeliğiyle açılan sayılmaz) */
export const clubLoyal = () => ownsForever(PREMIUM_SKU);

export function buyClub(plan: ClubPlanId, trial = true): Promise<BuyResult> {
  const p = clubPlan(plan);
  if (!subBuyFn || !p) return Promise.resolve('hata');
  settle('iptal');
  // Şampiyon / Tam Paket'i satın almış oyuncu: ilk ay indirimi (deneme yerine)
  // İlk ay indirimi yalnızca paket sahiplerine (yeni oyunculara zaten başka indirimler var)
  const token = (clubLoyal() && (p.loyalToken || p.introToken)) || (trial && p.trialToken) || p.token;
  // Deneme ya da ilk ay indirimi: tam fiyat gelir olarak yazılmaz
  lastClubTrial = token !== p.token || (Platform.OS === 'ios' && !!p.introPrice);
  track('club_buy_start', { plan, deneme: token === p.trialToken ? 1 : 0 });
  return new Promise((resolve) => {
    pending = { sku: CLUB_SUB, resolve };
    lastErr = '';
    void subBuyFn!(token).catch((e) => void failPurchase(e));
  });
}

/** Play'e ulaşılamadı penceresindeki "Tekrar dene": pencere kapanır, aynı ürün yeniden satın alınır. */
export async function retryBuyHelp(): Promise<BuyResult> {
  const h = buyHelp;
  if (!h) return 'iptal';
  setBuyHelp(null);
  track('iap_help_retry', { kod: h.code });
  const r = await buy(h.sku, true);
  if (r === 'ok') track('iap_help_ok', { kod: h.code });
  return r;
}

/** Önceki satın alımları mağazadan geri yükler; en az bir ürün bulunduysa true. */
export async function restorePurchases(): Promise<boolean> {
  if (!restoreFn) return false;
  await restoreFn().catch(() => undefined);
  void rcSync();
  // Android: RevenueCat'in kaydındaki satın almalar da açılır (yedek yoldan alınanlar ve Play'e ulaşılamayan cihazlar)
  for (const id of await rcOwnedAndroid()) if (ALL_SKUS.includes(id)) grant(id);
  // Liste durum güncellemesiyle gelir; bir sonraki çizimde işlenmesini bekle.
  await new Promise((r) => setTimeout(r, 400));
  return ALL_SKUS.some(owns);
}
export const restorePremium = restorePurchases;

/** Uygulama kökünde bir kez bulunur: mağaza bağlantısını, ürünleri ve önceki satın alımları yönetir. */
export function PremiumManager() {
  return PURCHASES ? <StoreManager /> : null;
}

/** App Store'daki öne çıkan satın almaya dokunulduysa mağaza bağlanınca satın alma başlatılır (iOS). */
let promotedSku: string | null = null;
const startPromoted = () => {
  if (!promotedSku || !buyFn) return;
  const sku = promotedSku;
  promotedSku = null;
  if (ALL_SKUS.includes(sku)) void buyFn(sku).catch(() => undefined);
};

let lastClubTrial = false;
let subBuyFn: ((offerToken: string) => Promise<unknown>) | null = null;

/** Satın almanın planı (Android currentPlanId; iOS'ta ürün kimliğinden) */
const planOf = (p: unknown) => {
  const x = p as { currentPlanId?: unknown; productId?: string } | null;
  if (Platform.OS === 'ios') return clubPlanOfIos(String(x?.productId ?? ''));
  return String(x?.currentPlanId ?? '');
};
/** iOS aboneliği hâlâ geçerli mi (süresi bilinmiyorsa mağazanın listesine güvenilir) */
const subLive = (p: unknown) => {
  const e = (p as { expirationDateIOS?: number | null } | null)?.expirationDateIOS;
  return !e || e > Date.now();
};

type IosSub = { id: string; displayPrice: string; price?: number | null; currency: string; introductoryPriceIOS?: string | null; introductoryPricePaymentModeIOS?: string; subscriptionGroupIdIOS?: string | null };
/** App Store Kulüp ürünlerinden planlar (token = ürün kimliği). Tanıtım fiyatı yalnızca oyuncu uygunsa gösterilir. */
function clubPlansIos(subs: unknown[], introOk: boolean): Partial<Record<ClubPlanId, ClubPlan>> {
  const out: Partial<Record<ClubPlanId, ClubPlan>> = {};
  for (const id of CLUB_PLANS) {
    const p = (subs as IosSub[]).find((x) => x.id === CLUB_IOS[id]);
    if (!p) continue;
    const intro = introOk && p.introductoryPricePaymentModeIOS === 'pay-as-you-go' && p.introductoryPriceIOS ? p.introductoryPriceIOS : undefined;
    out[id] = { id, price: p.displayPrice, n: typeof p.price === 'number' ? p.price : 0, cur: p.currency, token: p.id, ...(intro ? { introToken: p.id, introPrice: intro } : {}) };
  }
  return out;
}

type SubOffer = {
  id: string;
  basePlanIdAndroid?: string | null;
  offerTokenAndroid?: string | null;
  pricingPhasesAndroid?: { pricingPhaseList: { billingPeriod: string; formattedPrice: string; priceAmountMicros: string; priceCurrencyCode: string; recurrenceMode: number }[] } | null;
};
/** Play abonelik tekliflerinden plan başına yenilenen fiyat ve (uygunsa) ücretsiz deneme. */
function clubPlansOf(sub: unknown): Partial<Record<ClubPlanId, ClubPlan>> {
  const offers = ((sub as { subscriptionOffers?: SubOffer[] }).subscriptionOffers ?? []).filter((o) => o.offerTokenAndroid);
  const out: Partial<Record<ClubPlanId, ClubPlan>> = {};
  for (const id of CLUB_PLANS) {
    const mine = offers.filter((o) => o.basePlanIdAndroid === id);
    const phases = (o: SubOffer) => o.pricingPhasesAndroid?.pricingPhaseList ?? [];
    // Temel teklif: tek aşamalı (yalnızca yenilenen fiyat) olan; yoksa herhangi biri
    const base = mine.find((o) => phases(o).length === 1) ?? mine[0];
    if (!base) continue;
    const last = phases(base)[phases(base).length - 1];
    if (!last) continue;
    const trial = mine.find((o) => o.id === CLUB_TRIAL_OFFER || phases(o).some((x) => x.priceAmountMicros === '0'));
    const loyal = mine.find((o) => o.id === CLUB_LOYAL_OFFER);
    const intro = mine.find((o) => o.id === CLUB_INTRO_OFFER);
    const free = trial ? phases(trial).find((x) => x.priceAmountMicros === '0') : undefined;
    const days = free ? isoDays(free.billingPeriod) : 0;
    out[id] = {
      id,
      price: last.formattedPrice,
      n: Number(last.priceAmountMicros) / 1e6,
      cur: last.priceCurrencyCode,
      token: base.offerTokenAndroid!,
      ...(trial && days ? { trialToken: trial.offerTokenAndroid!, trialDays: days } : {}),
      ...(loyal && phases(loyal)[0] ? { loyalToken: loyal.offerTokenAndroid!, loyalPrice: phases(loyal)[0].formattedPrice } : {}),
      ...(intro && phases(intro)[0] ? { introToken: intro.offerTokenAndroid!, introPrice: phases(intro)[0].formattedPrice } : {}),
    };
  }
  return out;
}
/** ISO 8601 süre (P3D, P1W) → gün */
function isoDays(p: string) {
  const m = p.match(/^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?$/);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 365 + Number(m[2] ?? 0) * 30 + Number(m[3] ?? 0) * 7 + Number(m[4] ?? 0);
}

function StoreManager() {
  const { connected, products, subscriptions, availablePurchases, fetchProducts, requestPurchase, finishTransaction, getAvailablePurchases } = useIAP({
    onPromotedProductIOS: (product) => {
      promotedSku = product.id;
      startPromoted();
    },
    onPurchaseSuccess: async (purchase) => {
      if (isClubSku(purchase.productId)) {
        if (isPendingPurchase(purchase)) {
          if (pending?.sku === CLUB_SUB) {
            lastErr = 'bekliyor';
            settle('hata');
          }
          return;
        }
        setClubFromStore(true, planOf(purchase));
        track('club_buy_ok', { plan: planOf(purchase) });
        {
          const pl = clubPlan(planOf(purchase) as ClubPlanId);
          // Deneme başlangıcı gelir değildir; yalnız ücretli planın fiyatı yazılır (deneme sonrası yenileme mağazada görünür)
          if (pl && pending?.sku === CLUB_SUB && !lastClubTrial) trackPurchase({ value: pl.n, currency: pl.cur, sku: `${CLUB_SUB}_${pl.id}`, tur: 'abonelik' });
        }
        await rcRecordPurchase(purchase.productId);
        // Abonelik onaylanır (onaylanmayan abonelik 3 gün sonra iade edilir); tüketilmez
        await finishTransaction({ purchase, isConsumable: false }).catch(() => undefined);
        if (pending?.sku === CLUB_SUB) settle('ok');
        return;
      }
      if (!ALL_SKUS.includes(purchase.productId) && !isTicketSku(purchase.productId)) return;
      // Ödemesi henüz onaylanmamış (bekleyen) satın alma: ürün açılmaz, onaylanınca mağaza yeniden bildirir
      if (isPendingPurchase(purchase)) {
        track('iap_pending', { sku: purchase.productId });
        if (pending?.sku === purchase.productId) {
          lastErr = 'bekliyor';
          settle('hata');
        }
        return;
      }
      const consumable = isTicketSku(purchase.productId);
      if (consumable) {
        if (grantTickets(TICKET_SKUS[purchase.productId], txId(purchase))) track('arena_ticket_buy', { sku: purchase.productId });
      } else grant(purchase.productId);
      await rcRecordPurchase(purchase.productId);
      // Onaylanmayan satın alımlar 3 gün sonra iade edilir. Bilet paketi tüketilir (yeniden alınabilsin).
      await finishTransaction({ purchase, isConsumable: consumable }).catch(() => undefined);
      if (pending?.sku === purchase.productId) settle('ok');
    },
    onPurchaseError: (error) => void failPurchase(error),
  });

  // Ürünler gelene kadar artan aralıklarla yeniden istenir; uygulama öne gelince de tekrar denenir.
  // (Tek istek boş dönerse fiyatlar hiç görünmüyor, satın alma düğmeleri çalışmıyordu.)
  // Her 15'lik grup en az bir ürünle dönmüş olmalı (biri başarısız olunca o gruptaki ürünlerin fiyatı hiç gelmiyordu).
  const loaded = CHUNKS.every((c) => products.some((p) => c.includes(p.id)));
  useEffect(initRevenueCat, []);
  // Android: RevenueCat yedek yoluyla alınmış ürünler açılışta da açılır (Play listesi gelmese bile)
  useEffect(() => {
    void rcOwnedAndroid().then((ids) => ids.forEach((id) => ALL_SKUS.includes(id) && grant(id)));
  }, []);
  // Satın alma listesi mağazadan geldi mi (abonelik durumu yalnızca o zaman güncellenir; boş ilk liste üyeliği kapatmasın)
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (!connected) return;
    void getAvailablePurchases()
      .then(() => setChecked(true))
      .catch(() => undefined);
  }, [connected, getAvailablePurchases]);

  // YOL Kulüp: planlar ve fiyatlar (Android: tek abonelik ürünü; iOS: plan başına ürün)
  useEffect(() => {
    if (!connected) return;
    let n = 0;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      void fetchProducts({ skus: Platform.OS === 'ios' ? CLUB_IOS_SKUS : [CLUB_SUB], type: 'subs' }).catch(() => undefined);
      if (++n < 5) t = setTimeout(go, 4_000 * n);
    };
    go();
    return () => {
      if (t) clearTimeout(t);
    };
  }, [connected, fetchProducts]);
  const subKey = subscriptions.map((p) => `${p.id}:${(p as { subscriptionOffers?: unknown[] }).subscriptionOffers?.length ?? 0}`).join('|');
  // iOS: tanıtım teklifine (ilk ay indirimi) uygun mu (grupta daha önce abonelik yoksa)
  const [introOk, setIntroOk] = useState(false);
  const groupId = Platform.OS === 'ios' ? ((subscriptions as unknown as IosSub[]).find((p) => CLUB_IOS_SKUS.includes(p.id))?.subscriptionGroupIdIOS ?? '') : '';
  useEffect(() => {
    if (!groupId) return;
    void isEligibleForIntroOfferIOS(groupId)
      .then((ok) => setIntroOk(!!ok))
      .catch(() => undefined);
  }, [groupId]);
  useEffect(() => {
    if (Platform.OS === 'ios') {
      setClubPlans(clubPlansIos(subscriptions.filter((p) => CLUB_IOS_SKUS.includes(p.id)), introOk));
      return;
    }
    const sub = subscriptions.find((p) => p.id === CLUB_SUB);
    setClubPlans(sub ? clubPlansOf(sub) : {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subKey, introOk]);
  // Etkin abonelik var mı: mağazanın listesi gelince karar verilir
  useEffect(() => {
    if (!checked) return;
    const p = availablePurchases.find((x) => isClubSku(x.productId) && !isPendingPurchase(x) && subLive(x));
    setClubFromStore(!!p, p ? planOf(p) : '');
    // Onaylanmamış abonelik (satın alma sırasında uygulama kapandıysa) burada onaylanır
    if (p) void finishTransaction({ purchase: p, isConsumable: false }).catch(() => undefined);
  }, [checked, availablePurchases, finishTransaction]);
  useEffect(() => {
    if (!connected || loaded) return;
    let n = 0;
    let t: ReturnType<typeof setTimeout> | undefined;
    const tryFetch = () => {
      for (const c of CHUNKS) void fetchProducts({ skus: c, type: 'in-app' }).catch(() => undefined);
      n++;
      if (n < 8) t = setTimeout(tryFetch, Math.min(30_000, 2_000 * 2 ** n));
    };
    tryFetch();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') for (const c of CHUNKS) void fetchProducts({ skus: c, type: 'in-app' }).catch(() => undefined);
    });
    return () => {
      if (t) clearTimeout(t);
      sub.remove();
    };
  }, [connected, loaded, fetchProducts]);

  // Daha önce (bu ya da başka bir cihazda) satın alınanları geri ver.
  useEffect(() => {
    const found = new Set<string>();
    for (const p of availablePurchases) {
      // Tüketilmeden kalmış bilet paketi (uygulama satın alma sırasında kapandıysa): bilete çevrilip tüketilir
      if (isTicketSku(p.productId) && !isPendingPurchase(p)) {
        grantTickets(TICKET_SKUS[p.productId], txId(p));
        void finishTransaction({ purchase: p, isConsumable: true }).catch(() => undefined);
        continue;
      }
      if (isClubSku(p.productId)) continue;
      if (!ALL_SKUS.includes(p.productId) || found.has(p.productId) || isPendingPurchase(p)) continue;
      found.add(p.productId);
      grant(p.productId);
      void finishTransaction({ purchase: p, isConsumable: false }).catch(() => undefined);
    }
  }, [availablePurchases, finishTransaction]);

  const key = products.map((p) => `${p.id}=${p.displayPrice}`).join('|');
  useEffect(() => {
    prices = Object.fromEntries(products.map((p) => [p.id, p.displayPrice]));
    amounts = Object.fromEntries(products.filter((p) => typeof p.price === 'number' && p.price > 0).map((p) => [p.id, { n: p.price as number, cur: p.currency }]));
    priceSubs.forEach((f) => f());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    buyFn = connected ? (sku) => requestPurchase({ request: { google: { skus: [sku] }, apple: { sku } }, type: 'in-app' }) : null;
    restoreFn = connected ? () => getAvailablePurchases() : null;
    fetchFn = connected ? () => Promise.all(CHUNKS.map((c) => fetchProducts({ skus: c, type: 'in-app' }).catch(() => undefined))) : null;
    fetchOneFn = connected ? (sku) => fetchProducts({ skus: [sku], type: 'in-app' }) : null;
    subBuyFn = !connected
      ? null
      : Platform.OS === 'ios'
        ? (sku) => requestPurchase({ request: { apple: { sku } }, type: 'subs' })
        : (offerToken) => requestPurchase({ request: { google: { skus: [CLUB_SUB], subscriptionOffers: [{ sku: CLUB_SUB, offerToken }] } }, type: 'subs' });
    startPromoted();
  }, [connected, requestPurchase, getAvailablePurchases, fetchProducts]);

  return null;
}
