// Oyuncunun en çok vakit geçirdiği ekranlardaki küçük premium noktaları: rakip seçiminde kilitli efsane kartı,
// kampta Şampiyon kampı kartı, sosyal medyada Şampiyon rozeti. Paket sahibine teklif görünmez; rozet ise sahibinde görünür.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getPref, setPref } from '../prefs';
import { track } from '../analytics';
import { CORE_LEGEND_IDS } from '../engine/legendRun';
import { L } from '../i18n';
import { MONETIZATION, openOffer, PURCHASES, usePremium, usePremiumPrice, type OfferReason } from '../monetization';
import { Icon, type IconName } from './components';
import { C, F } from './theme';

/** Satın alma açık ve oyuncu paket sahibi değil mi (teklif gösterilebilir mi) */
function useCanPitch() {
  const premium = usePremium();
  const price = usePremiumPrice();
  return MONETIZATION && PURCHASES && !premium && !!price;
}

function Pitch({ yer, reason, icon, kicker, title, desc }: { yer: string; reason: OfferReason; icon: IconName; kicker: string; title: string; desc: string }) {
  const price = usePremiumPrice();
  return (
    <Pressable
      onPress={() => {
        track('spot_tap', { yer });
        openOffer(reason, true);
      }}
      style={({ pressed }) => [pressed && { opacity: 0.8 }]}
    >
      <LinearGradient colors={['#2a1f07', '#0f0f12']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.card}>
        <View style={st.icon}>
          <Icon name={icon} size={22} color={C.gold} />
          <View style={st.lock}>
            <Icon name="lock" size={10} color="#1f1605" />
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.kicker}>{kicker}</Text>
          <Text style={st.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={st.desc} numberOfLines={2}>
            {desc}
          </Text>
        </View>
        <View style={st.pill}>
          <Icon name="crown" size={12} color="#1f1605" />
          <Text style={st.pillT} numberOfLines={1}>
            {price}
          </Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

/** Rakip seçiminin altında: kilitli efsane rakip kartı (Efsane Yolları teklifi). */
export function LockedLegendCard() {
  if (!useCanPitch()) return null;
  return (
    <Pitch
      yer="rakip_efsane"
      reason="efsane"
      icon="star-four-points"
      kicker={L("ŞAMPİYON'A ÖZEL · EFSANE RAKİPLER")}
      title={L("Efsanelerin karşısına çık")}
      desc={L("Efsane Yolları'nda {0} efsanenin büyük maçları seni bekliyor.", [CORE_LEGEND_IDS.length])}
    />
  );
}

/** Kampta: Şampiyon kampı (kamptaki ödüller reklamsız ve anında). */
export function CampPremiumCard() {
  // Kamp kartı günde bir kez (her kampta değil): teklif yorgunluğunu azaltır
  const [today] = useState(() => getPref('yol_kamp_kart_gun') !== new Date().toDateString());
  const can = useCanPitch();
  useEffect(() => {
    if (today && can) setPref('yol_kamp_kart_gun', new Date().toDateString());
  }, [today, can]);
  if (!can || !today) return null;
  return (
    <Pitch
      yer="kamp"
      reason="reklamsiz"
      icon="weight-lifter"
      kicker={L("ŞAMPİYON KAMPI")}
      title={L("Kampı oto kampla geç")}
      desc={L("Şampiyon Paketi ile kamp kararları kendiliğinden verilir, ödüller reklam izlemeden gelir, her gün +2 Arena bileti alırsın.")}
    />
  );
}

/** Sosyal medyada isim yanındaki Şampiyon rozeti: sahibinde altın işaret, değilse dokununca teklif açılan kilitli işaret. */
export function ChampionBadge({ size = 16, locked = true }: { size?: number; locked?: boolean }) {
  const premium = usePremium();
  const can = MONETIZATION && PURCHASES;
  if (premium) return <Icon name="check-decagram" size={size} color={C.gold} />;
  if (!locked || !can) return null;
  return (
    <Pressable
      hitSlop={8}
      onPress={() => {
        track('spot_tap', { yer: 'sosyal_rozet' });
        openOffer('onayli', true);
      }}
      style={st.badgeLocked}
    >
      <Icon name="check-decagram-outline" size={size - 2} color={C.faint} />
      <Text style={st.badgeT}>{L("Şampiyon rozeti al")}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#5a4614', marginVertical: 8 },
  icon: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#2a2210', alignItems: 'center', justifyContent: 'center' },
  lock: { position: 'absolute', right: -2, bottom: -2, width: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  kicker: { color: C.gold, fontFamily: F.bold, fontSize: 10, letterSpacing: 1 },
  title: { color: C.text, fontFamily: F.bold, fontSize: 14, marginTop: 1 },
  desc: { color: C.dim, fontFamily: F.body, fontSize: 11.5, marginTop: 2, lineHeight: 15 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.gold, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, maxWidth: 110 },
  pillT: { color: '#1f1605', fontFamily: F.bold, fontSize: 11 },
  badgeLocked: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  badgeT: { color: C.faint, fontFamily: F.semi, fontSize: 10 },
});
