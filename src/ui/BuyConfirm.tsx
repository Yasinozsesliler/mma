// Ödeme öncesi özet: ana paketlerde Apple/Google ödeme penceresinden önce paketin içinde ne olduğunu tek ekranda gösterir.
// "Satın al" mağazanın penceresini açar; "Şimdi değil" hiçbir şey almadan kapatır.
import { LinearGradient } from 'expo-linear-gradient';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { L } from '../i18n';
import { cancelBuy, confirmBuy, usePrice, useBuyConfirm } from '../monetization';
import { DEAL_SKU, EXIT_SKU, FIRSTBLOOD_SKU, LASTCHANCE_SKU, PREMIUM_SKU, ULTIMATE_SKU, UPGRADE_SKU } from '../monetization/skus';
import { Button, Icon } from './components';
import { C, F } from './theme';

const champ = () => [
  L("Reklamsız oyun"),
  L("Bütün ödüller reklam izlemeden anında"),
  L("5 kariyer yuvası"),
  L("Bütün Efsane Yolları"),
  L("Her gün +2 Arena bileti"),
  L("Oto kamp ve Şampiyon girişi"),
  L("Arena'da altın isim ve onay rozeti"),
];
const extra = () => [L("Bütün kozmetik paketleri"), L("Antrenör, Hakem, Menajer ve Patron modları")];

function info(sku: string): { title: string; items: string[] } {
  switch (sku) {
    case PREMIUM_SKU:
      return { title: L("Şampiyon Paketi"), items: champ() };
    case EXIT_SKU:
      return { title: L("Şampiyon Paketi · indirimli"), items: champ() };
    case ULTIMATE_SKU:
    case DEAL_SKU:
    case LASTCHANCE_SKU:
      return { title: sku === ULTIMATE_SKU ? L("Tam Paket") : L("Tam Paket · indirimli"), items: [L("Şampiyon Paketi'nin her şeyi"), ...extra(), ...champ().slice(0, 3)] };
    case UPGRADE_SKU:
      return { title: L("Tam Paket'e yükseltme"), items: extra() };
    case FIRSTBLOOD_SKU:
      return { title: L("İlk Kan Paketi"), items: [L("Oyun parası"), L("İlk Kan şortu ve eldiveni"), L("Nadir kart"), L("3 günlük Şampiyon tadımı")] };
    default:
      return { title: '', items: [] };
  }
}

export function BuyConfirmModal() {
  const sku = useBuyConfirm();
  const price = usePrice(sku ?? PREMIUM_SKU);
  if (!sku) return null;
  const x = info(sku);
  return (
    <Modal transparent animationType="fade" onRequestClose={cancelBuy}>
      <View style={st.wrap}>
        <LinearGradient colors={['#241a07', '#0c0d10']} style={st.box}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="crown" size={22} color={C.gold} />
            <Text style={[st.title, { flex: 1 }]}>{x.title}</Text>
            <Pressable onPress={cancelBuy} hitSlop={10} accessibilityLabel={L("Şimdi değil")}>
              <Icon name="close" size={20} color={C.faint} />
            </Pressable>
          </View>
          <Text style={st.k}>{L("HEMEN HESABINA GEÇENLER")}</Text>
          <View style={{ gap: 7 }}>
            {x.items.map((t) => (
              <View key={t} style={st.row}>
                <Icon name="check-circle" size={16} color={C.gold} />
                <Text style={st.item}>{t}</Text>
              </View>
            ))}
          </View>
          <Text style={st.once}>{L("Tek seferlik ödeme · abonelik değil · sonsuza dek senin")}</Text>
          <Button label={price ? L("Satın al · {0}", [price]) : L("Satın al")} icon="lock-open-variant" tone="gold" onPress={confirmBuy} />
          <Pressable onPress={cancelBuy} hitSlop={8} style={{ alignSelf: 'center' }}>
            <Text style={st.later}>{L("Şimdi değil")}</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  box: { width: '100%', maxWidth: 420, borderRadius: 16, borderWidth: 1, borderColor: C.gold + '66', padding: 18, gap: 12 },
  title: { color: C.gold, fontFamily: F.display, fontSize: 19, letterSpacing: 0.5 },
  k: { color: C.faint, fontFamily: F.semi, fontSize: 11, letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  item: { flex: 1, color: C.text, fontFamily: F.semi, fontSize: 14 },
  once: { color: C.dim, fontFamily: F.body, fontSize: 12, textAlign: 'center' },
  later: { color: C.faint, fontFamily: F.semi, fontSize: 13 },
});
