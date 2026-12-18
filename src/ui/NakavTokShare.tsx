// Nakavt tekrarının altında "NakavTok'ta paylaş" düğmesi.
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text } from 'react-native';
import { L } from '../i18n';
import { Icon } from './components';
import { C, F } from './theme';

export function ShareKoButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={({ pressed }) => [st.wrap, pressed && { opacity: 0.85 }]}>
      <LinearGradient colors={['#f7d57a', '#c8902e']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.btn}>
        <Icon name="play-box-multiple" size={18} color="#1f1605" />
        <Text style={st.t}>{L("NakavTok'ta paylaş")}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const st = StyleSheet.create({
  wrap: { alignSelf: 'center', marginTop: 12, borderRadius: 22, overflow: 'hidden' },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 10 },
  t: { color: '#1f1605', fontFamily: F.display, fontSize: 15, letterSpacing: 0.5 },
});
export const shareColor = C.gold;
