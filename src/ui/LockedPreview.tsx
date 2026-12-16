// Kariyer ana ekranında "Şampiyon'a özel" kilitli içerik şeridi: oyuncu neyi kaçırdığını görür, dokununca o içeriğe
// özel teklif penceresi açılır. Şampiyon Paketi ya da Tam Paket sahibine görünmez.
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { track } from '../analytics';
import { CORE_LEGEND_IDS } from '../engine/legendRun';
import { L } from '../i18n';
import { MONETIZATION, openOffer, PURCHASES, useOwned, usePremiumPrice, type OfferReason } from '../monetization';
import { PREMIUM_SKU, ULTIMATE_SKU } from '../monetization/skus';
import { Icon, type IconName } from './components';
import { C, F } from './theme';

const TILES: { r: OfferReason; icon: IconName; t: () => string; d: () => string }[] = [
  { r: 'efsane', icon: 'star-circle', t: () => L("Efsane Yolları"), d: () => L("{0} efsanenin tamamı", [CORE_LEGEND_IDS.length]) },
  { r: 'studyo', icon: 'movie-open', t: () => L("Hayalî Maç"), d: () => L("İstediğin iki dövüşçü") },
  { r: 'tasarim', icon: 'palette', t: () => L("Tasarım"), d: () => L("Şort, kemer, dövme") },
  { r: 'yuva5', icon: 'account-multiple-plus', t: () => L("5 Kariyer"), d: () => L("Aynı anda 5 yuva") },
  { r: 'reklamsiz', icon: 'cancel', t: () => L("Reklamsız"), d: () => L("Ödüller anında") },
];

export function LockedPreview() {
  const owned = useOwned();
  const price = usePremiumPrice();
  if (!MONETIZATION || !PURCHASES || !price || owned.has(PREMIUM_SKU) || owned.has(ULTIMATE_SKU)) return null;
  return (
    <View style={st.wrap}>
      <View style={st.head}>
        <Icon name="crown" size={14} color={C.gold} />
        <Text style={st.kicker}>{L("ŞAMPİYON'A ÖZEL")}</Text>
        <Text style={st.price}>{L("Tek seferlik · {0}", [price])}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 4 }}>
        {TILES.map((x) => (
          <Pressable
            key={x.r}
            onPress={() => {
              track('locked_tap', { tur: x.r });
              openOffer(x.r, true);
            }}
            style={({ pressed }) => [pressed && { opacity: 0.8 }]}
          >
            <LinearGradient colors={['#241a06', '#101114']} style={st.tile}>
              <View style={st.lock}>
                <Icon name="lock" size={11} color="#1f1605" />
              </View>
              <Icon name={x.icon} size={24} color={C.gold} />
              <Text style={st.t} numberOfLines={1}>
                {x.t()}
              </Text>
              <Text style={st.d} numberOfLines={1}>
                {x.d()}
              </Text>
            </LinearGradient>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { marginBottom: 12, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kicker: { color: C.gold, fontFamily: F.display, fontSize: 12, letterSpacing: 1.5, flex: 1 },
  price: { color: C.dim, fontFamily: F.medium, fontSize: 11 },
  tile: { width: 104, height: 96, borderRadius: 12, borderWidth: 1, borderColor: '#4a3a12', padding: 10, gap: 3, justifyContent: 'flex-end' },
  lock: { position: 'absolute', top: 7, right: 7, width: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  t: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  d: { color: C.dim, fontFamily: F.body, fontSize: 10.5 },
});
