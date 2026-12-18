// Android: bütün denemelerden sonra Google Play'e ulaşılamadıysa (ürün bilgisi gelmiyor, ödeme sistemi kullanılamıyor)
// oyuncuya sorunun telefondaki Google Play'de olduğunu ve ne yapacağını gösterir; "Tekrar dene" aynı ürünü yeniden satın alır.
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../analytics';
import { sfx } from '../audio';
import { L } from '../i18n';
import { closeBuyHelp, openPayHelp, PURCHASES, retryBuyHelp, useBuyHelp } from '../monetization';
import { Button, Icon } from './components';
import { C, F } from './theme';

const PKG = 'com.yolmma.game';

async function openPlay() {
  track('iap_help_play');
  try {
    await Linking.openURL(`market://details?id=${PKG}`);
  } catch {
    await Linking.openURL(`https://play.google.com/store/apps/details?id=${PKG}`).catch(() => undefined);
  }
}

/** Play'in ödeme yöntemleri sayfası (kart ekle, operatör faturası, hediye kodu) */
async function openPayments() {
  track('pay_help_open');
  await Linking.openURL('https://play.google.com/store/paymentmethods').catch(() => undefined);
}

export function BuyHelpModal() {
  const help = useBuyHelp();
  const [busy, setBusy] = useState(false);
  if (!help) return null;
  if (help.code === 'iptal') return <PayHelp busy={busy} setBusy={setBusy} retry={!!help.sku} />;
  const noBilling = help.code === 'billing_unavailable';
  return (
    <Modal transparent animationType="fade" onRequestClose={closeBuyHelp}>
      <View style={st.wrap}>
        <LinearGradient colors={['#14202e', '#0c0d10']} style={st.box}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="google-play" size={22} color={C.gold} />
            <Text style={[st.title, { flex: 1 }]}>{L("Google Play'e bağlanılamadı")}</Text>
            <Pressable onPress={closeBuyHelp} hitSlop={10}>
              <Icon name="close" size={20} color={C.faint} />
            </Pressable>
          </View>
          <Text style={st.lead}>
            {noBilling
              ? L("Bu telefonda Google Play ödeme sistemi şu an kullanılamıyor. Paran çekilmedi.")
              : L("Ödeme sayfası açılamadı; sorun telefondaki Google Play bağlantısında. Paran çekilmedi.")}
          </Text>
          <View style={{ gap: 6 }}>
            <Text style={st.step}>{L("1. Play Store'u aç ve güncelle (profil resmi › Ayarlar › Hakkında › Play Store'u güncelle).")}</Text>
            <Text style={st.step}>{L("2. Play Store'da Google hesabınla giriş yaptığından emin ol.")}</Text>
            <Text style={st.step}>{L("3. İnternetini değiştir (Wi-Fi ya da mobil veri) ve tekrar dene.")}</Text>
          </View>
          <Button
            label={busy ? L("Deneniyor…") : L("Tekrar dene")}
            icon="refresh"
            tone="gold"
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              const r = await retryBuyHelp();
              setBusy(false);
              if (r === 'ok') sfx('fanfare');
            }}
          />
          <Button label={L("Play Store'u aç")} icon="google-play" onPress={() => void openPlay()} />
          <Pressable onPress={closeBuyHelp} hitSlop={8} style={{ alignSelf: 'center' }}>
            <Text style={st.later}>{L("Kapat")}</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

/** Google'ın ödeme penceresinden geri dönen oyuncuya: ödeme yöntemi yoksa nasıl ödeyebileceği. */
function PayHelp({ busy, setBusy, retry }: { busy: boolean; setBusy: (v: boolean) => void; retry: boolean }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={closeBuyHelp}>
      <View style={st.wrap}>
        <LinearGradient colors={['#14202e', '#0c0d10']} style={st.box}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="credit-card-outline" size={22} color={C.gold} />
            <Text style={[st.title, { flex: 1 }]}>{L("Ödeme yöntemin mi yok?")}</Text>
            <Pressable onPress={closeBuyHelp} hitSlop={10}>
              <Icon name="close" size={20} color={C.faint} />
            </Pressable>
          </View>
          <Text style={st.lead}>{L("Google Play'de kayıtlı bir ödeme yöntemin yoksa kredi kartı olmadan da ödeyebilirsin:")}</Text>
          <View style={{ gap: 6 }}>
            <Text style={st.step}>{L("• Hat faturana ya da TL bakiyene yansıt (Google Play'de operatör ödemesi, ör. Turkcell Paycell)")}</Text>
            <Text style={st.step}>{L("• Google Play hediye kodu kullan (marketlerde ve online satılır)")}</Text>
            <Text style={st.step}>{L("• Banka kartı ya da kredi kartı ekle")}</Text>
          </View>
          <Button label={L("Ödeme yöntemlerini aç")} icon="google-play" tone="gold" onPress={() => void openPayments()} />
          {retry ? (
          <Button
            label={busy ? L("Deneniyor…") : L("Tekrar dene")}
            icon="refresh"
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              const r = await retryBuyHelp();
              setBusy(false);
              if (r === 'ok') sfx('fanfare');
            }}
          />
          ) : null}
          <Pressable onPress={closeBuyHelp} hitSlop={8} style={{ alignSelf: 'center' }}>
            <Text style={st.later}>{L("Kapat")}</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  note: { color: C.dim, fontFamily: F.semi, fontSize: 12, textDecorationLine: 'underline' },
  wrap: { flex: 1, backgroundColor: '#000000cc', justifyContent: 'center', paddingHorizontal: 16 },
  box: { borderWidth: 1, borderColor: C.gold + '66', borderRadius: 16, padding: 16, gap: 10 },
  title: { color: C.gold, fontFamily: F.display, fontSize: 18, letterSpacing: 1 },
  lead: { color: C.dim, fontFamily: F.body, fontSize: 13, lineHeight: 18 },
  step: { color: C.text, fontFamily: F.body, fontSize: 12, lineHeight: 17 },
  later: { color: C.faint, fontFamily: F.semi, fontSize: 12, textDecorationLine: 'underline' },
});

/** Android: ödeme düğmelerinin altında. Türkiye'de birçok oyuncunun Play'de kartı yok; faturaya yansıtma yolu ödeme
 *  penceresi açılmadan görünür. */
export function PayNote({ light }: { light?: boolean }) {
  if (Platform.OS !== 'android' || !PURCHASES) return null;
  return (
    <Pressable onPress={openPayHelp} hitSlop={6} style={{ alignSelf: 'center', marginTop: 6 }}>
      <Text style={[st.note, light && { color: '#e9e1cf' }]}>{L("💳 Kart yok mu? Hat faturana ya da hediye koduyla öde ›")}</Text>
    </Pressable>
  );
}
