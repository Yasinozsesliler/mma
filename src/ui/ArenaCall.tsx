// Online Arena'yı görünür kılan küçük çağrılar: menü şeridi (aktif oyuncu + bilet) ve maç sonu davet kartı
// (3. kariyer maçından sonra ilk tanıtım + hediye bilet; sonra kısa bir hatırlatma satırı).
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { activeThisWeek, arenaFighterKey, arenaSupported } from '../arena';
import { grantTickets, useTickets } from '../arenaTickets';
import { careerFights } from '../engine/rewards';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { requestMode } from '../modeNav';
import { getPref, setPref } from '../prefs';
import { track } from '../analytics';
import { Icon, SLANT } from './components';
import { C, F } from './theme';

export const ARENA_GIFT = 2;
const GIFT_KEY = 'yol_arena_ilk_hediye';

function useActive() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (arenaSupported()) void activeThisWeek().then(setN);
  }, []);
  return n;
}

/** Ana menü: Arena şeridi. */
export function ArenaStrip({ onPress }: { onPress: () => void }) {
  const n = useActive();
  const t = useTickets();
  if (!arenaSupported()) return null;
  return (
    <Pressable
      onPress={() => {
        track('arena_strip');
        onPress();
      }}
      style={({ pressed }) => [st.strip, pressed && { opacity: 0.88 }]}
    >
      <LinearGradient colors={['#5a0f1a', '#1a0a0e']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <View style={st.live} />
      <View style={{ flex: 1 }}>
        <Text style={[st.k, SLANT]}>{L("ONLINE ARENA")}</Text>
        <Text style={st.s} numberOfLines={1}>
          {n ? L("Bu hafta {0} dövüşçü kapışıyor", [n.toLocaleString(LOC)]) : L("Gerçek oyunculara karşı dövüş")}
        </Text>
      </View>
      <View style={st.tk}>
        <Icon name="ticket-confirmation" size={14} color="#1f1605" />
        <Text style={st.tkT}>{t.total}</Text>
      </View>
      <Icon name="chevron-right" size={20} color={C.text} />
    </Pressable>
  );
}

/** Kariyer maç sonu: Arena çağrısı. */
export function ArenaPostFight({ s }: { s: GameState }) {
  const n = useActive();
  if (!arenaSupported() || careerFights(s) < 3) return null;
  const go = (kaynak: string) => {
    track('arena_open_kaynak', { kaynak });
    requestMode('arena');
  };
  if (!arenaFighterKey() && !getPref(GIFT_KEY))
    return (
      <LinearGradient colors={['#4a0d16', '#14080b']} style={st.intro}>
        <Text style={[st.introK, SLANT]}>{L("🏟️ ONLINE ARENA AÇILDI")}</Text>
        <Text style={st.introT}>{L("Dövüşçün hazır. Gerçek oyuncuların dövüşçülerine karşı çık, ligde yüksel; sen yokken bile savunma yapsın.")}</Text>
        {n ? <Text style={st.introS}>{L("Bu hafta {0} dövüşçü kapışıyor", [n.toLocaleString(LOC)])}</Text> : null}
        <Pressable
          onPress={() => {
            grantTickets(ARENA_GIFT, 'arena-ilk-hediye');
            setPref(GIFT_KEY, '1');
            go('ilk_tanitim');
          }}
          style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}
        >
          <Icon name="gift" size={16} color="#1f1605" />
          <Text style={st.btnT}>{L("Arena'ya gir · +{0} hediye bilet", [ARENA_GIFT])}</Text>
        </Pressable>
      </LinearGradient>
    );
  return (
    <Pressable onPress={() => go('mac_sonu')} style={({ pressed }) => [st.row, pressed && { opacity: 0.85 }]}>
      <Icon name="stadium" size={18} color={C.red} />
      <Text style={st.rowT} numberOfLines={1}>
        {n ? L("Arena'da {0} rakip seni bekliyor", [n.toLocaleString(LOC)]) : L("Online Arena'da dövüş")}
      </Text>
      <Icon name="chevron-right" size={18} color={C.dim} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, borderWidth: 1, borderColor: C.red + '77', paddingHorizontal: 14, paddingVertical: 11, overflow: 'hidden', marginBottom: 12 },
  live: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#3ddc84' },
  k: { color: C.text, fontFamily: F.display, fontSize: 14, letterSpacing: 1.2 },
  s: { color: C.dim, fontFamily: F.semi, fontSize: 11.5, marginTop: 1 },
  tk: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.gold, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  tkT: { color: '#1f1605', fontFamily: F.black, fontSize: 12 },
  intro: { borderRadius: 14, borderWidth: 1, borderColor: C.red + '88', padding: 14, gap: 8, marginVertical: 10 },
  introK: { color: C.gold, fontFamily: F.display, fontSize: 15, letterSpacing: 1 },
  introT: { color: C.text, fontFamily: F.semi, fontSize: 13, lineHeight: 18 },
  introS: { color: '#3ddc84', fontFamily: F.bold, fontSize: 12 },
  btn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: C.gold, borderRadius: 10, paddingVertical: 12, marginTop: 2 },
  btnT: { color: '#1f1605', fontFamily: F.black, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 10, marginVertical: 8 },
  rowT: { flex: 1, color: C.text, fontFamily: F.bold, fontSize: 13 },
});
