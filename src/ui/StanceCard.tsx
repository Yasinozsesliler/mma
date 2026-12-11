// Tartıda duruş seçimi: orthodox, solak ya da switch. Seçim kalıcıdır; maç içinde de değiştirilebilir.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { setStance, stanceName, STANCES } from '../engine/tape';
import { playerPhysique } from '../engine/tale';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import type { Act } from './GameScreens';
import { Card } from './components';
import { C, F } from './theme';

export function StanceCard({ s, act }: { s: GameState; act: Act }) {
  const cur = playerPhysique(s.fighter).durusId;
  return (
    <Card>
      <Text style={st.title}>{L("DURUŞUN")}</Text>
      <View style={st.row}>
        {STANCES.map((d) => (
          <Pressable key={d} onPress={() => act((x) => setStance(x, d))} style={[st.chip, cur === d && st.on]}>
            <Text style={[st.chipTx, cur === d && { color: '#111' }]}>{stanceName(d).split(' ')[0]}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={st.desc}>{L("Solak, orthodox rakibe karşı açı avantajıyla başlar. Switch kontrada rahattır.")}</Text>
    </Card>
  );
}

const st = StyleSheet.create({
  title: { color: C.gold, fontFamily: F.bold, fontSize: 12, letterSpacing: 1, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: C.gold, alignItems: 'center' },
  on: { backgroundColor: C.gold },
  chipTx: { color: C.gold, fontFamily: F.bold, fontSize: 13 },
  desc: { color: C.dim, fontSize: 12, marginTop: 8 },
});
