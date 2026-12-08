// Telefondaki alışveriş uygulamaları (Refmania'daki gibi): eski Mağaza ekranının her sekmesi artık
// telefonun ana ekranında ayrı bir uygulama. Üstte uygulamanın kendi başlığı ve bakiye, altında içerik.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { money } from '../engine/career';
import type { Feature } from '../engine/onboarding';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { Icon, type IconName } from './components';
import type { Act } from './GameScreens';
import { ShopBody, type ShopTab } from './ShopBody';
import { openPhoneAt } from './phoneBus';
import { F } from './theme';

export interface ShopAppDef {
  id: ShopTab;
  ad: () => string;
  alt: () => string;
  icon: IconName;
  renk: [string, string];
  feature?: Feature;
}

export const SHOP_APPS: ShopAppDef[] = [
  { id: 'sepet', ad: () => L("Sepet"), alt: () => L("Moda, saat, elektronik ve ev ürünleri"), icon: 'cart', renk: ['#ffb547', '#f07a2a'] },
  { id: 'ekipman', ad: () => L("Ekipman"), alt: () => L("Kafeste kalıcı bonus veren ekipmanlar"), icon: 'boxing-glove', renk: ['#ff5a5f', '#a3132a'] },
  { id: 'yasam', ad: () => L("Yaşam"), alt: () => L("Ev, araba, saat ve lüks eşyalar"), icon: 'home-heart', renk: ['#c86bff', '#6b2bb3'] },
  { id: 'emlak', ad: () => L("Emlak"), alt: () => L("Daire, villa ve malikâneler"), icon: 'home-city', renk: ['#25c2a0', '#0e7f6b'] },
  { id: 'oto', ad: () => L("Arabalar"), alt: () => L("Otomobil, tekne ve özel jet"), icon: 'car-sports', renk: ['#4a5d86', '#1b2438'] },
  { id: 'deneyim', ad: () => L("Deneyim"), alt: () => L("Haftada bir: motivasyon, sağlık ve takipçi"), icon: 'party-popper', renk: ['#ff4f9a', '#8e1f63'] },
  { id: 'yatirim', ad: () => L("Yatırım"), alt: () => L("İşletme aç, her hafta gelir kazan"), icon: 'chart-line', renk: ['#34c759', '#1c7c3a'] },
  { id: 'hayvan', ad: () => L("Hayvan"), alt: () => L("Evcil hayvan sahiplen, bakımını yap"), icon: 'paw', renk: ['#f4a261', '#b5651d'] },
  { id: 'tatil', ad: () => L("Tatil"), alt: () => L("Dinlen, toparlan, kartpostal topla"), icon: 'beach', renk: ['#4fd1ff', '#1f7fd6'], feature: 'tatil' },
];

export const shopApp = (id: string) => SHOP_APPS.find((a) => a.id === id);

export function ShopPhoneApp({ s, act, id }: { s: GameState; act: Act; id: ShopTab }) {
  const a = shopApp(id) ?? SHOP_APPS[0];
  return (
    <View>
      <LinearGradient colors={a.renk} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ps.head}>
        <View style={ps.icon}>
          <Icon name={a.icon} size={26} color="#fff" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={ps.title} numberOfLines={1}>
            {a.ad()}
          </Text>
          <Text style={ps.sub} numberOfLines={2}>
            {a.alt()}
          </Text>
        </View>
      </LinearGradient>
      <View style={ps.wallet}>
        <Icon name="wallet" size={16} color="#7ee2a0" />
        <Text style={ps.walletL}>{L("BAKİYE")}</Text>
        <Text style={ps.walletV}>{money(s.para)}</Text>
      </View>
      <ShopBody key={id} s={s} act={act} tab={id} />
    </View>
  );
}

const ps = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14, marginBottom: 10 },
  icon: { width: 46, height: 46, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.22)', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontFamily: F.display, fontSize: 24, letterSpacing: 0.5 },
  sub: { color: 'rgba(255,255,255,0.85)', fontFamily: F.body, fontSize: 12, lineHeight: 16 },
  wallet: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#12201a', borderWidth: 1, borderColor: '#2f6b3f', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  walletL: { color: '#7ee2a0', fontFamily: F.display, fontSize: 12, letterSpacing: 1.5, flex: 1 },
  walletV: { color: '#fff', fontFamily: F.display, fontSize: 20 },
});

/** Eski "Mağaza" / "Tatil" ekranına giden yollar (eski kayıtlar dahil): kariyere döner ve telefonu o uygulamada açar. */
export function ShopRedirect({ act, to }: { act: Act; to: `shop:${ShopTab}` }) {
  useEffect(() => {
    act((x) => (x.phase = 'hub'));
    openPhoneAt(to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
