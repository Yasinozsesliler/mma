// Web: reklam ve satın alma yok (web sürümü tamamen ücretsiz ve reklamsız). Arayüz yerel sürümle aynıdır.
export { dismissWeekly, useWeeklyDue, weekSummary } from './weekly';
export { hasAll, isAdFree, isPremium, owns, ownsForever, useAdFree, useOwned, usePremium } from './premium';
export { chestReady, clubActive, clubAvailable, closeClub, CLUB_CHEST_TICKETS, CLUB_DAILY_TICKETS, maybeOfferClub, openClub, takeChest, useChestReady, takeDaily, useDailyReady, dailyNextStreak, dailyStreak, giftReady, giftOpensAt, takeGift, useGiftReady, useClub, useClubOpen, useClubPlans, type ClubPlan } from './club';

export const MONETIZATION = false;
export const PURCHASES = false;
export const PACK_STORE = false;
export const LEGENDS_STORE = true;
export const COACH_STORE = true;
/** Hakem Modu şimdilik yalnızca iPhone'da (Play'de ürünü yok). */
export const REF_STORE = true;
export const MGR_STORE = true;
export { dismissUpsell, useUpsellDue } from './upsell';
export { HOUR_GOAL, hourActive, startHour, takeHourEndOffer, useHour } from './hour';
export { closeShop, currentDeal, dealSeen, fmtLeft, markDealSeen, maybeStartBeltDeal, maybeStartBeltLossDeal, maybeStartLastChance, noteDealDismissed, maybeStartBirthdayDeal, maybeStartComebackDeal, maybeStartTrialDeal, maybeStartWelcome, startWelcomeAfterPurchase, openShop, useDeal, useNow, useShop, useShopHost, type Deal, type DealKind } from './deals';
export { grantMoment, markMomentGranted, markMomentSeen, maybeStartMoment, momentDef, momentOpen, momentsDue, MOMENT_H, MOMENTS, useMomentState } from './momentPacks';
export { FIRSTBLOOD_CASH, FIRSTBLOOD_LAST, FIRSTBLOOD_TICKETS, firstBloodRetry, firstBloodEnds, firstBloodGrantDue, firstBloodSeen, markFirstBloodGranted, markFirstBloodSeen, markTasteEndSeen, maybeStartFirstBlood, tasteEnds, tasteJustEnded, useFirstBloodState } from './firstBlood';
export { closeExit, exitEnds, maybeShowExit, noteOfferDismissed, useExitOpen } from './exitOffer';
export { closeNudge, closeOffer, milestoneOffer, noteInterstitialShown, openOffer, rewardedCount, useNudge, useOffer, type OfferReason } from './offers';

export async function initMonetization() {}
export function showRewarded(_yer?: string): Promise<'odul' | 'iptal' | 'yok'> {
  return Promise.resolve('yok');
}
export function noteRewardedOffer(_yer: string) {}
export const rewardedAvailable = () => false;
export async function prepareInterstitial(_careerFights: number) {}
export const adPrivacyRequired = () => false;
export async function showAdPrivacyOptions() {}
export const ARENA_AD_EVERY = 3;
export function prepareArenaInterstitial() {}
export function noteArenaFight() {}
export async function maybeArenaInterstitial(): Promise<boolean> {
  return false;
}
export async function maybeInterstitial(_careerFights: number, _afterLoss = false): Promise<boolean> {
  return false;
}
export const priceOf = (_sku: string): string | null => null;
export function usePrice(_sku: string): string | null {
  return null;
}
export const saleOn = (_sku: string) => false;
export const useSale = (): import('./sale').Sale | null => null;
export const usePremiumPrice = () => null;
export function useAmounts(skus: string[]): ({ n: number; cur: string } | null)[] {
  return skus.map(() => null);
}
export const useBuyConfirm = (): string | null => null;
export const confirmBuy = () => undefined;
export const cancelBuy = () => undefined;
export function buy(_sku: string, _skip = false): Promise<'ok' | 'iptal' | 'hata'> {
  return Promise.resolve('hata');
}
export const buyPremium = () => buy('');
export const clubLoyal = () => false;
export function buyClub(_plan: import('./skus').ClubPlanId, _trial = true): Promise<'ok' | 'iptal' | 'hata'> {
  return Promise.resolve('hata');
}
export const buyErrorText = () => '';
/** Play'e ulaşılamadı penceresi yalnızca Android'de. */
export const useBuyHelp = (): { sku: string; code: string } | null => null;
export const openPayHelp = () => undefined;
export const closeBuyHelp = () => {};
export const retryBuyHelp = async (): Promise<'ok' | 'iptal' | 'hata'> => 'iptal';
export async function restorePurchases(): Promise<boolean> {
  return false;
}
export const restorePremium = restorePurchases;
export function PremiumManager() {
  return null;
}
