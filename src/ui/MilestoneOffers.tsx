// Kariyer ekranına dönüşte kilometre taşı teklifleri (her biri ömür boyu bir kez; offers.ts günlük sınırına uyar) ve
// her sekmede görünen küçük sayaçlı fırsat rozeti (açık fırsat ya da indirim varken).
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { careerFights } from '../engine/rewards';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { fmtLeft, milestoneOffer, MONETIZATION, openShop, PURCHASES, useDeal, useNow, useOwned, usePrice, useSale } from '../monetization';
import type { OfferReason } from '../monetization';
import { pct as salePct } from '../monetization/sale';
import { DEAL_SKU, PREMIUM_SKU, ULTIMATE_SKU } from '../monetization/skus';
import { Icon } from './components';
import { C, F } from './theme';

/** Sırayla denenir; ilk uygun olan açılır (bir dönüşte en fazla bir pencere). */
function pick(s: GameState): [OfferReason, string] | null {
  const r = s.rekor;
  const all: [boolean, OfferReason, string][] = [
    [s.stage === 'ufc', 'ucc', 'yol_teklif_ucc'],
    [r.g >= 10, 'galibiyet10', 'yol_teklif_g10'],
    [r.g >= 5, 'galibiyet5', 'yol_teklif_g5'],
    [r.ko + s.amator.ko >= 1, 'ilkKO', 'yol_teklif_ilkko'],
    [s.seri >= 3, 'seri3', 'yol_teklif_seri3'],
  ];
  const hit = all.find(([ok, , k]) => ok && !wasShown(k));
  return hit ? [hit[1], hit[2]] : null;
}
const shownKeys = new Set<string>();
const wasShown = (k: string) => shownKeys.has(k);

export function MilestoneTriggers({ s }: { s: GameState }) {
  const fights = careerFights(s);
  useEffect(() => {
    if (!MONETIZATION || !PURCHASES || s.efsane || fights < 2) return;
    const p = pick(s);
    if (!p) return;
    // Aynı oturumda aynı taş tekrar denenmesin (sınıra takıldıysa bir sonraki oturumda yeniden denenir)
    shownKeys.add(p[1]);
    milestoneOffer(p[0], p[1], 1200);
    // Yalnızca maç sayısı değişince (maç dönüşü) ve ilk açılışta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fights]);
  return null;
}

/** Her sekmede, kahraman alanının altında: açık fırsat ya da indirim sayacı. Dokununca paket mağazası açılır. */
export function DealBadge() {
  const owned = useOwned();
  const deal = useDeal();
  const sale = useSale();
  const now = useNow(30_000);
  const dealPrice = usePrice(deal?.sku ?? DEAL_SKU);
  if (!MONETIZATION || !PURCHASES || owned.has(ULTIMATE_SKU)) return null;
  const hot = deal && dealPrice && !owned.has(PREMIUM_SKU);
  const onSale = !hot && sale && now < sale.ends;
  if (!hot && !onSale) return null;
  const left = fmtLeft((hot ? deal!.ends : sale!.ends) - now);
  return (
    <View style={st.row}>
      <Pressable onPress={() => openShop(hot ? 'rozet_firsat' : 'rozet_indirim')} style={({ pressed }) => [st.chip, hot ? st.hot : st.sale, pressed && { opacity: 0.8 }]}>
        <Icon name={hot ? 'fire' : 'crown'} size={14} color={hot ? '#ff8a91' : C.gold} />
        <Text style={[st.t, { color: hot ? '#ff8a91' : C.gold }]} numberOfLines={1}>
          {hot ? L("Tam Paket {0}", [dealPrice!]) : L("Şampiyon Paketi {0}", [salePct(sale!.oran)])}
        </Text>
        <Text style={st.left}>{left}</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  row: { alignItems: 'center', marginTop: -4, marginBottom: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  hot: { borderColor: '#ff6b7488', backgroundColor: '#2a0d10' },
  sale: { borderColor: C.goldDeep, backgroundColor: '#1f1806' },
  t: { fontFamily: F.bold, fontSize: 12 },
  left: { color: C.dim, fontFamily: F.medium, fontSize: 11 },
});
