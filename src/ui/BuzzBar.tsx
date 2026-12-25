// Gündem şeridi: dövüşçünün ne kadar konuşulduğu ve kemer maçı için organizasyonun beklediği eşik (engine/buzz.ts).
import { StyleSheet, Text, View } from 'react-native';
import { buzz, buzzNeed } from '../engine/buzz';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { C, F } from './theme';

export function BuzzBar({ s, hint = false }: { s: GameState; hint?: boolean }) {
  if (s.stage === 'amator' || s.efsane) return null;
  const v = buzz(s);
  const need = s.sampiyon ? 0 : buzzNeed(s);
  const ok = !need || v >= need;
  const col = ok ? C.gold : C.orange;
  return (
    <View style={st.wrap}>
      <View style={st.row}>
        <Text style={st.k}>{L("GÜNDEM")}</Text>
        <Text style={[st.v, { color: col }]}>{v}</Text>
        <View style={{ flex: 1 }} />
        {need ? <Text style={[st.need, { color: col }]}>{ok ? L("Kemer maçı için yeterli") : L("Kemer maçı için {0}", [need])}</Text> : null}
      </View>
      <View style={st.track}>
        <View style={[st.fill, { width: `${v}%`, backgroundColor: col }]} />
        {need ? <View style={[st.mark, { left: `${need}%` }]} /> : null}
      </View>
      {hint && !ok ? <Text style={st.hint}>{L("Paylaşım yap, basında konuş, rakibine meydan oku, maçları bitir. Her maçla gündem biraz düşer.")}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { marginTop: 10, gap: 5 },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  k: { color: C.faint, fontFamily: F.semi, fontSize: 10, letterSpacing: 1 },
  v: { fontFamily: F.display, fontSize: 15 },
  need: { fontFamily: F.semi, fontSize: 11 },
  track: { height: 5, borderRadius: 3, backgroundColor: '#ffffff14', overflow: 'visible' },
  fill: { height: 5, borderRadius: 3 },
  mark: { position: 'absolute', top: -3, width: 2, height: 11, backgroundColor: C.text },
  hint: { color: C.dim, fontFamily: F.body, fontSize: 11.5, lineHeight: 16 },
});
