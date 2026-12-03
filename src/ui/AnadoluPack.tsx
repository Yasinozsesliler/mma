// Anadolu Efsaneleri: yalnızca Türkiye ve gurbetçi ülkelerinde satılan bölgesel paket.
// Mağaza ürünü o bölgede satılmıyorsa (fiyat dönmüyorsa) paket ve efsaneleri oyunda hiç görünmez.
// Vitrin paketin içini gösterir: 5 efsane (portre, memleket, branş, ödül şortu, hikâye), paketle hemen açılan kozmetikler
// ve davul-zurna girişinin dinlenebilir önizlemesi.
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { playWalkout, pushScene, sfx, walkoutSeconds } from '../audio';
import { COSMETICS, type Cosmetic } from '../engine/cosmetics';
import { BACKGROUNDS } from '../engine/data';
import { ANADOLU_IDS, LEGENDS } from '../engine/legendRun';
import type { LegendId } from '../engine/legendRun';
import { L, LOC } from '../i18n';
import { buy, buyErrorText, PURCHASES, restorePurchases, useOwned, usePrice } from '../monetization';
import { ANADOLU_SKU } from '../monetization/skus';
import { AvatarHD } from './avatarHD';
import { Button, Icon, SLANT } from './components';
import { Swatch } from './LockerScreen';
import { C, F } from './theme';

/** Paket bu oyuncuya gösterilir mi: satın alınmışsa, mağaza bu bölgede ürünü döndürüyorsa ya da satın alma yoksa (web). */
export function useAnadoluVisible() {
  const owned = useOwned();
  const price = usePrice(ANADOLU_SKU);
  return !PURCHASES || owned.has(ANADOLU_SKU) || price != null;
}

export function useAnadoluOwned() {
  const owned = useOwned();
  return !PURCHASES || owned.has(ANADOLU_SKU);
}

const GOLD = ['#fff1c1', '#e7b94e', '#8a5f17', '#f3cf6b', '#a8761f'] as const;
const cos = (id: string) => COSMETICS.find((x) => x.id === id) as Cosmetic | undefined;
const shortsOf = (id: LegendId) => cos(`sort_${id}`);

function usePurchase() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const purchase = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    const r = await buy(ANADOLU_SKU);
    setBusy(false);
    if (r === 'hata') setMsg(buyErrorText());
  };
  return { busy, msg, setMsg, purchase };
}

export function AnadoluPack({ compact, lead }: { compact?: boolean; lead?: string }) {
  const price = usePrice(ANADOLU_SKU);
  const { busy, msg, setMsg, purchase } = usePurchase();
  const [sel, setSel] = useState<LegendId>(ANADOLU_IDS[0]);
  const chapters = ANADOLU_IDS.reduce((n, id) => n + LEGENDS[id].bolumler.length, 0);
  const buyLabel = price ? L("Paketi al · {0}", [price]) : L("Paketi al");

  if (compact) {
    return (
      <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.frame}>
        <LinearGradient colors={['#4a070d', '#160304']} style={st.inner}>
          {lead ? <Text style={st.lead}>{lead}</Text> : null}
          <View style={st.faces}>
            {ANADOLU_IDS.map((id) => (
              <View key={id} style={{ alignItems: 'center', gap: 2 }}>
                <AvatarHD look={LEGENDS[id].gorunum} size={46} ring={LEGENDS[id].renk} bg="#160304" />
                <Text style={st.faceName} numberOfLines={1}>
                  {LEGENDS[id].lakap()}
                </Text>
              </View>
            ))}
          </View>
          <Text style={st.text}>{L("{0} Türk efsanesi, {1} bölüm, her birine özel şort. Pakette ayrıca Kırmızı-Beyaz şort, Ay Yıldız eldiveni, Anadolu çerçevesi ve davul-zurnalı giriş var.", [ANADOLU_IDS.length, chapters])}</Text>
          <Button label={buyLabel} icon="star-crescent" tone="gold" disabled={busy} onPress={purchase} />
          {msg ? <Text style={st.warn}>{msg}</Text> : null}
        </LinearGradient>
      </LinearGradient>
    );
  }

  const g = LEGENDS[sel];
  const prize = shortsOf(sel);
  const instant = ['sort_kirmizibeyaz', 'eld_ayyildiz', 'cer_anadolu', 'gir_davulzurna'].map(cos).filter(Boolean) as Cosmetic[];
  const listen = (x: Cosmetic) => {
    if (!x.giris) return;
    const un = pushScene('off');
    playWalkout(x.giris);
    setTimeout(un, walkoutSeconds(x.giris) * 1000);
  };

  return (
    <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.frame, st.glow]}>
      <LinearGradient colors={['#5a0810', '#250406', '#0e0203']} locations={[0, 0.5, 1]} style={st.inner}>
        <View style={st.water} pointerEvents="none">
          <Icon name="star-crescent" size={190} color="#ffffff10" />
        </View>

        {/* Başlık */}
        <Text style={st.kicker}>{L("TÜRKİYE'YE ÖZEL PAKET")}</Text>
        <Text style={[st.title, SLANT]}>
          {L("ANADOLU")} <Text style={{ color: '#f3cf6b' }}>{L("EFSANELERİ")}</Text>
        </Text>
        <View style={st.badges}>
          <View style={st.badge}>
            <Icon name="account-group" size={13} color="#f3cf6b" />
            <Text style={st.badgeText}>{L("{0} EFSANE", [ANADOLU_IDS.length])}</Text>
          </View>
          <View style={st.badge}>
            <Icon name="book-open-variant" size={13} color="#f3cf6b" />
            <Text style={st.badgeText}>{L("{0} BÖLÜM", [chapters])}</Text>
          </View>
          <View style={st.badge}>
            <Icon name="gift-outline" size={13} color="#f3cf6b" />
            <Text style={st.badgeText}>{L("İLK 2 BÖLÜM ÜCRETSİZ")}</Text>
          </View>
        </View>

        {/* Efsaneler */}
        <Text style={st.section}>{L("EFSANELER")}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 4 }}>
          {ANADOLU_IDS.map((id) => {
            const x = LEGENDS[id];
            const on = id === sel;
            return (
              <Pressable
                key={id}
                onPress={() => {
                  sfx('click');
                  setSel(id);
                }}
                style={[st.card, { borderColor: on ? x.renk : '#ffffff1f' }, on && { backgroundColor: x.renk + '26' }]}
              >
                <AvatarHD look={x.gorunum} size={74} ring={x.renk} bg="#160304" />
                <Text style={[st.cardNick, { color: on ? '#fff' : '#f3cf6b' }]} numberOfLines={1}>
                  {x.lakap().toLocaleUpperCase(LOC)}
                </Text>
                <Text style={st.cardName} numberOfLines={1}>
                  {x.ad} {x.soyad}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Seçili efsanenin hikâyesi ve ödülü */}
        <View style={[st.detail, { borderColor: g.renk + '88' }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[st.detailName, { color: g.renk === '#e30a17' ? '#ff6b73' : g.renk }]}>
              {g.ad} “{g.lakap()}” {g.soyad}
            </Text>
            <Text style={st.detailMeta}>
              {g.memleket().toLocaleUpperCase(LOC)} · {BACKGROUNDS[g.gecmis].ad.toLocaleUpperCase(LOC)}
            </Text>
            <Text style={st.detailText}>{g.ozet()}</Text>
            <Text style={st.detailMeta}>{L("{0} bölüm · ilk 2 bölüm ücretsiz", [g.bolumler.length])}</Text>
          </View>
          {prize ? (
            <View style={st.prize}>
              <Swatch x={prize} look={g.gorunum} />
              <Text style={st.prizeLabel}>{L("ÖDÜL ŞORTU")}</Text>
              <Text style={st.prizeName} numberOfLines={1}>
                {prize.ad}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Paketle hemen açılanlar */}
        <Text style={st.section}>{L("PAKETLE HEMEN AÇILANLAR")}</Text>
        <View style={st.items}>
          {instant.map((x) => (
            <Pressable key={x.id} onPress={() => listen(x)} disabled={!x.giris} style={st.item}>
              <View style={st.itemArt}>
                <Swatch x={x} look={LEGENDS[ANADOLU_IDS[0]].gorunum} />
                {x.giris ? (
                  <View style={st.play}>
                    <Icon name="play" size={12} color="#1a1205" />
                  </View>
                ) : null}
              </View>
              <Text style={st.itemName} numberOfLines={2}>
                {x.ad}
              </Text>
              <Text style={st.itemSlot}>
                {x.slot === 'sort' ? L("Şort") : x.slot === 'eldiven' ? L("Eldiven") : x.slot === 'cerceve' ? L("Çerçeve") : L("Giriş · dinle")}
              </Text>
            </Pressable>
          ))}
        </View>

        <Button label={buyLabel} icon="star-crescent" tone="gold" disabled={busy} onPress={purchase} />
        <Text style={st.foot}>{L("Tek seferlik satın alma. Tam Paket ve Efsaneler Paketi'ne dahil değildir.")}</Text>
        <Pressable onPress={async () => setMsg((await restorePurchases()) ? L("Satın alımların geri yüklendi.") : L("Bu hesapta satın alma bulunamadı."))} hitSlop={8} style={{ alignSelf: 'center', marginTop: 2 }}>
          <Text style={st.link}>{L("Satın alımları geri yükle")}</Text>
        </Pressable>
        {msg ? <Text style={st.warn}>{msg}</Text> : null}
      </LinearGradient>
    </LinearGradient>
  );
}

const st = StyleSheet.create({
  frame: { borderRadius: 16, padding: 2, marginBottom: 14 },
  glow: { shadowColor: '#e7b94e', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  inner: { borderRadius: 14, padding: 14, gap: 10, overflow: 'hidden' },
  water: { position: 'absolute', right: -40, top: -30 },
  kicker: { color: '#ffb3b8', fontFamily: F.semi, fontSize: 11, letterSpacing: 2.4 },
  title: { color: '#fff', fontFamily: F.display, fontSize: 30, lineHeight: 34, marginTop: -4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, borderWidth: 1, borderColor: '#f3cf6b55', backgroundColor: '#00000040', paddingHorizontal: 9, paddingVertical: 4 },
  badgeText: { color: '#f3cf6b', fontFamily: F.display, fontSize: 11, letterSpacing: 0.8 },
  section: { color: '#f3cf6b', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 2, marginTop: 4 },
  card: { width: 104, alignItems: 'center', gap: 3, paddingTop: 10, paddingBottom: 8, borderRadius: 12, borderWidth: 1.5, backgroundColor: '#00000038' },
  cardNick: { fontFamily: F.display, fontSize: 13, letterSpacing: 0.6 },
  cardName: { color: C.dim, fontFamily: F.medium, fontSize: 11 },
  detail: { flexDirection: 'row', gap: 10, borderRadius: 12, borderWidth: 1, backgroundColor: '#00000045', padding: 12 },
  detailName: { fontFamily: F.display, fontSize: 17, lineHeight: 21 },
  detailMeta: { color: '#f3cf6b', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.2 },
  detailText: { color: '#f1e3e4', fontFamily: F.body, fontSize: 12.5, lineHeight: 18 },
  prize: { width: 84, alignItems: 'center', gap: 2 },
  prizeLabel: { color: '#f3cf6b', fontFamily: F.semi, fontSize: 9, letterSpacing: 1.2 },
  prizeName: { color: '#fff', fontFamily: F.display, fontSize: 12 },
  items: { flexDirection: 'row', gap: 8 },
  item: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: '#ffffff1f', backgroundColor: '#00000038' },
  itemArt: { height: 80, justifyContent: 'center', alignItems: 'center' },
  play: { position: 'absolute', right: -4, bottom: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#f3cf6b', alignItems: 'center', justifyContent: 'center' },
  itemName: { color: '#fff', fontFamily: F.display, fontSize: 12, textAlign: 'center', paddingHorizontal: 2 },
  itemSlot: { color: C.dim, fontFamily: F.semi, fontSize: 9.5 },
  faces: { flexDirection: 'row', justifyContent: 'space-between' },
  faceName: { color: '#f3cf6b', fontFamily: F.display, fontSize: 10, maxWidth: 60 },
  lead: { color: '#ff8a8a', fontFamily: F.bold, fontSize: 13, lineHeight: 19 },
  text: { color: C.text, fontFamily: F.body, fontSize: 13, lineHeight: 19 },
  foot: { color: C.faint, fontFamily: F.body, fontSize: 11, textAlign: 'center' },
  link: { color: C.faint, fontFamily: F.semi, fontSize: 12, textDecorationLine: 'underline' },
  warn: { color: C.orange, fontFamily: F.body, fontSize: 12, textAlign: 'center' },
});
