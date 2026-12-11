// Kontrat maddeleri: teklife en fazla iki madde eklenir; her biri sabit ücretten keser, karşılığında bir hak verir.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { money } from '../engine/career';
import { clausedPay, MADDE, MADDELER, toggleClause } from '../engine/depth';
import type { GameState, Offer } from '../engine/types';
import { L } from '../i18n';
import type { Act } from './GameScreens';
import { C, F } from './theme';

export function ClausePanel({ o, act }: { s: GameState; o: Offer; act: Act }) {
  const ms = o.maddeler ?? [];
  const pay = clausedPay(o);
  return (
    <View style={st.box}>
      <Text style={st.h}>{L("KONTRAT MADDELERİ (en fazla 2)")}</Text>
      <View style={st.wrap}>
        {MADDELER.map((m) => {
          const on = ms.includes(m);
          return (
            <Pressable key={m} onPress={() => act((x) => toggleClause(x, o.id, m))} style={[st.chip, on && st.on]}>
              <Text style={[st.tx, on && { color: '#111' }]}>{MADDE[m].ad()}</Text>
            </Pressable>
          );
        })}
      </View>
      {ms.map((m) => (
        <Text key={m} style={st.sub}>
          • {MADDE[m].aciklama()}
        </Text>
      ))}
      {ms.length ? <Text style={st.pay}>{L("Maddelerle: ücret {0} · galibiyet +{1}", [money(pay.ucret), money(pay.bonus)])}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  box: { borderWidth: 1, borderColor: C.border, borderRadius: 8, padding: 10, gap: 6 },
  h: { color: C.dim, fontFamily: F.bold, fontSize: 11, letterSpacing: 0.8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.cardAlt },
  on: { backgroundColor: C.gold, borderColor: C.gold },
  tx: { color: C.text, fontFamily: F.semi, fontSize: 12 },
  sub: { color: C.dim, fontFamily: F.body, fontSize: 12 },
  pay: { color: C.gold, fontFamily: F.semi, fontSize: 12 },
});
