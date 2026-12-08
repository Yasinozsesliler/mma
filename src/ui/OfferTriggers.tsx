// Kariyer ekranında sessizce çalışan teklif tetikleyicileri:
//  • Doğum günü: dövüşçü yaş gününden sonraki 2 hafta içinde kariyer ekranındaysa 24 saatlik Doğum Günü Fırsatı açılır.
//  • Sponsor mesajı: Premium'u olmayan oyuncuya 4. maçtan sonra, en fazla 16 haftada bir Kafesgram'dan Şampiyon Paketi teklifi.
// Ürün mağazada bulunmazsa (fiyat yoksa) hiçbiri tetiklenmez.
import { useEffect } from 'react';
import { sendSponsorDeal, sponsorDealWeeks, type DmMsg } from '../engine/dm';
import { careerFights } from '../engine/rewards';
import type { GameState } from '../engine/types';
import { maybeStartBirthdayDeal, openShop, PURCHASES, useOwned, usePrice } from '../monetization';
import { DEAL_SKU, PREMIUM_SKU } from '../monetization/skus';
import { DealPopup } from './ShopSheet';
import type { Act } from './GameScreens';

const SPONSOR_EVERY = 16;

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
