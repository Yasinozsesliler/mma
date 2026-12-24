// Kariyer ekranında sessizce çalışan teklif tetikleyicileri:
//  • Doğum günü: dövüşçü yaş gününden sonraki 2 hafta içinde kariyer ekranındaysa 24 saatlik Doğum Günü Fırsatı açılır.
//  • Sponsor mesajı: Premium'u olmayan oyuncuya 4. maçtan sonra, en fazla 8 haftada bir Kafesgram'dan Şampiyon Paketi teklifi.
// Ürün mağazada bulunmazsa (fiyat yoksa) hiçbiri tetiklenmez.
import { useEffect } from 'react';
import { comebackGift, sendSponsorDeal, sponsorDealWeeks, type DmMsg } from '../engine/dm';
import { careerFights } from '../engine/rewards';
import { money } from '../engine/career';
import { L } from '../i18n';
import { takeComebackGift } from '../comeback';
import type { GameState } from '../engine/types';
import { maybeStartBeltLossDeal, maybeStartBirthdayDeal, maybeStartComebackDeal, maybeStartLastChance, openShop, PURCHASES, useOwned, usePrice } from '../monetization';
import { DEAL_SKU, LASTCHANCE_SKU, PREMIUM_SKU } from '../monetization/skus';
import { DealPopup } from './ShopSheet';
import type { Act } from './GameScreens';

const SPONSOR_EVERY = 8;

export function OfferTriggers({ s, act }: { s: GameState; act: Act }) {
  const owned = useOwned();
  const dealReady = !!usePrice(DEAL_SKU);
  const premReady = !!usePrice(PREMIUM_SKU);
  const bday = s.dm?.son['dogum_gunu'];
  const bdayFresh = bday != null && s.hafta - bday <= 2;
  const key = `${s.fighter.ad}-${s.fighter.soyad}-${s.fighter.yas}`;
  useEffect(() => {
    if (PURCHASES && bdayFresh) maybeStartBirthdayDeal(dealReady, key);
  }, [bdayFresh, dealReady, key]);
  // Kemeri geri al: kemer kaybından sonraki 2 hafta içinde kariyer ekranındaysa
  const lost = s.kemerKaybi != null && s.hafta - s.kemerKaybi <= 2;
  const lostKey = `${s.fighter.ad}-${s.fighter.soyad}-${s.kemerKaybi}`;
  useEffect(() => {
    if (PURCHASES && lost) maybeStartBeltLossDeal(dealReady, lostKey);
  }, [lost, dealReady, lostKey]);
  // Geri dönen oyuncu (5+ gün ara): 24 saatlik Tam Paket Fırsatı
  useEffect(() => {
    if (PURCHASES) maybeStartComebackDeal(dealReady);
  }, [dealReady]);
  // Son Şans: Tam Paket Fırsatı'nı kapatan oyuncuya bir sonraki oturumda bir kez (deneyin a grubu)
  const lastReady = !!usePrice(LASTCHANCE_SKU);
  useEffect(() => {
    if (PURCHASES) maybeStartLastChance(lastReady);
  }, [lastReady]);
  // Geri dönüş hediyesi: 13 günden uzun ara verip dönen oyuncuya bir kez
  useEffect(() => {
    if (s.efsane || !takeComebackGift()) return;
    act((x) => {
      const n = comebackGift(x);
      x.para += n;
      x.haberler.unshift(L("🎁 Tekrar hoş geldin! Geri dönüş hediyesi: {0} hesabına yatırıldı.", [money(n)]));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const fights = careerFights(s);
  const sponsorDue = PURCHASES && premReady && !owned.has(PREMIUM_SKU) && !s.efsane && fights >= 4 && sponsorDealWeeks(s) >= SPONSOR_EVERY;
  useEffect(() => {
    if (sponsorDue) act(sendSponsorDeal);
  }, [sponsorDue, act]);
  return <DealPopup />;
}

/** DM cevabından sonra: sponsorun teklifine "Teklife bak" denince paket mağazası açılır. */
export function afterDmAnswer(m: DmMsg, i: number) {
  if (m.tpl === 'iap_sponsor' && i === 0) openShop('sponsor_dm');
}
