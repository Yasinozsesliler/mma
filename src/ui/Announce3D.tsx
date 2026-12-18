// Bir kerelik duyuru: "Yeni: 3D dövüş". 2D varsayılan kalır; oyuncu buradan ya da Ayarlar'dan 3D'yi açar.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../analytics';
import { ANDROID_3D_WARN, announceSeen, markAnnounced, set3D, supports3D } from '../fight3d/pref';
import { L } from '../i18n';
import { Icon, SLANT } from './components';
import { C, F } from './theme';

export function Announce3D() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!supports3D() || announceSeen()) return;
    const t = setTimeout(() => {
      setOpen(true);
      track('duyuru_3d');
    }, 4000);
    return () => clearTimeout(t);
  }, []);
  if (!open) return null;
  const done = (on: boolean) => {
    markAnnounced();
    if (on) set3D(true);
    track('duyuru_3d_secim', { acik: on ? 1 : 0 });
    setOpen(false);
  };
  return (
    <Modal transparent animationType="fade" onRequestClose={() => done(false)}>
      <View style={st.dim}>
        <LinearGradient colors={['#0e2230', '#07080b']} style={st.card}>
          <View style={st.badge}>
            <Icon name="cube-outline" size={34} color="#4cc9f0" />
          </View>
          <Text style={[st.kick, SLANT]}>{L("YENİ")}</Text>
          <Text style={[st.title, SLANT]}>{L("3D DÖVÜŞ")}</Text>
          <Text style={st.body}>{L("MMA maçlarını artık 3D kafeste oynayabilirsin: ayakta vur, bacaklara dal, yerde VUR · KONTROL · SUBMISSION. Kendi dövüşçün, şortun ve eldivenin 3D'de.")}</Text>
          {Platform.OS === 'android' ? <Text style={[st.note, { color: '#f2c14e' }]}>{'⚠️ ' + L(ANDROID_3D_WARN)}</Text> : null}
          <Text style={st.note}>{L("İstersen 2D'de devam et; Ayarlar'dan istediğin zaman değiştirebilirsin.")}</Text>
          <Pressable onPress={() => done(true)} style={({ pressed }) => [st.go, pressed && { opacity: 0.85 }]}>
            <Text style={st.goT}>{L("3D'Yİ AÇ")}</Text>
          </Pressable>
          <Pressable onPress={() => done(false)} hitSlop={8}>
            <Text style={st.later}>{L("2D'de kalayım")}</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  dim: { flex: 1, backgroundColor: '#000000c0', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 420, borderRadius: 18, borderWidth: 1, borderColor: '#4cc9f055', padding: 22, alignItems: 'center', gap: 8 },
  badge: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#4cc9f01f', alignItems: 'center', justifyContent: 'center' },
  kick: { color: '#4cc9f0', fontFamily: F.display, fontSize: 13, letterSpacing: 3 },
  title: { color: C.text, fontFamily: F.display, fontSize: 32, letterSpacing: 1 },
  body: { color: C.text, fontFamily: F.body, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  note: { color: C.dim, fontFamily: F.body, fontSize: 12, textAlign: 'center', marginBottom: 6 },
  go: { alignSelf: 'stretch', backgroundColor: '#4cc9f0', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  goT: { color: '#04141c', fontFamily: F.display, fontSize: 18, letterSpacing: 1 },
  later: { color: C.dim, fontFamily: F.semi, fontSize: 13, paddingVertical: 8 },
});
