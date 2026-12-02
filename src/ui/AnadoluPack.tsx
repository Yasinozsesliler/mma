// Anadolu Efsaneleri: yalnızca Türkiye ve gurbetçi ülkelerinde satılan bölgesel paket.
// Mağaza ürünü o bölgede satılmıyorsa (fiyat dönmüyorsa) paket ve efsaneleri oyunda hiç görünmez.
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { ANADOLU_IDS, LEGENDS } from '../engine/legendRun';
import { L } from '../i18n';
import { buy, buyErrorText, PURCHASES, restorePurchases, useOwned, usePrice } from '../monetization';
import { ANADOLU_SKU } from '../monetization/skus';
import { Button } from './components';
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

export function AnadoluPack({ compact, lead }: { compact?: boolean; lead?: string }) {
  const price = usePrice(ANADOLU_SKU);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const chapters = ANADOLU_IDS.reduce((n, id) => n + LEGENDS[id].bolumler.length, 0);
  const purchase = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    const r = await buy(ANADOLU_SKU);
    setBusy(false);
    if (r === 'hata') setMsg(buyErrorText());
  };
  return (
    <LinearGradient colors={['#3a0508', '#120405']} style={[st.pack, compact && { marginBottom: 0 }]}>
      {!compact ? <Text style={st.kicker}>{L("ANADOLU EFSANELERİ")}</Text> : null}
      {lead ? <Text style={[st.text, { fontFamily: F.bold, color: '#ff8a8a' }]}>{lead}</Text> : null}
      <Text style={st.text}>
        {L("{0} Türk efsanesi, {1} bölüm, her birine özel şort. Pakette ayrıca Kırmızı-Beyaz şort, Ay Yıldız eldiveni, Anadolu çerçevesi ve davul-zurnalı giriş var.", [ANADOLU_IDS.length, chapters])}
      </Text>
      <Button label={price ? L("Paketi al · {0}", [price]) : L("Paketi al")} icon="star-crescent" tone="gold" disabled={busy} onPress={purchase} />
      {!compact ? (
        <Pressable onPress={async () => setMsg((await restorePurchases()) ? L("Satın alımların geri yüklendi.") : L("Bu hesapta satın alma bulunamadı."))} hitSlop={8} style={{ alignSelf: 'center', marginTop: 8 }}>
          <Text style={st.link}>{L("Satın alımları geri yükle")}</Text>
        </Pressable>
      ) : null}
      {msg ? <Text style={st.warn}>{msg}</Text> : null}
    </LinearGradient>
  );
}

const st = StyleSheet.create({
  pack: { borderRadius: 14, borderWidth: 1, borderColor: '#e30a1788', padding: 14, marginBottom: 12, gap: 8 },
  kicker: { color: '#ff8a8a', fontFamily: F.display, fontSize: 14, letterSpacing: 1.5 },
  text: { color: C.text, fontFamily: F.body, fontSize: 13, lineHeight: 19 },
  link: { color: C.faint, fontFamily: F.semi, fontSize: 12, textDecorationLine: 'underline' },
  warn: { color: C.orange, fontFamily: F.body, fontSize: 12, textAlign: 'center' },
});
