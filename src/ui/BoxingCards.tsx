// Boks kartları: raunt arası köşe talimatı ve ünlü ring rakipleri paneli.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cornerOrderGiven, cornerOrders, cornerSpeech, type CornerOrderId } from '../engine/boxCorner';
import { boxRivals, RIVAL_TAG, rivalScore } from '../engine/boxRivals';
import type { FightState, GameState } from '../engine/types';
import { L } from '../i18n';
import { Icon } from './components';
import { flagOf } from './NewCareer';
import { C, F } from './theme';

export function BoxCornerOrders({ fs, onPick }: { fs: FightState; onPick: (id: CornerOrderId) => void }) {
  const orders = cornerOrders(fs);
  if (!orders.length) return null;
  const given = cornerOrderGiven(fs) ? fs.koseTalimat!.id : null;
  return (
    <View style={b.box}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="bullhorn" size={18} color={C.gold} />
        <Text style={b.k}>{L("KÖŞE TALİMATI")}</Text>
      </View>
      <Text style={b.speech}>“{cornerSpeech(fs)}”</Text>
      <View style={{ gap: 6 }}>
        {orders.map((o) => {
          const on = given === o.id;
          return (
            <Pressable
              key={o.id}
              disabled={!!given}
              onPress={() => onPick(o.id)}
              style={({ pressed }) => [b.opt, o.onerilen && b.optRec, on && b.optOn, !!given && !on && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}
            >
              <Icon name={on ? 'check-circle' : o.onerilen ? 'star-circle' : 'circle-outline'} size={18} color={on ? C.green : o.onerilen ? C.gold : C.faint} />
              <View style={{ flex: 1 }}>
                <Text style={b.optT}>
                  {o.ad}
                  {o.onerilen ? <Text style={{ color: C.gold }}>{L(" · hocanın önerisi")}</Text> : null}
                </Text>
                <Text style={b.optS}>{o.desc}{o.onerilen ? L(" (öneriye uyarsan etki %50 fazla)") : ''}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Yol sekmesi: ünlü ring rakipleri ve aradaki seriler. */
export function RingRivalsCard({ s }: { s: GameState }) {
  const list = boxRivals(s);
  if (!list.length) return null;
  return (
    <View style={b.box}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="boxing-glove" size={18} color="#ff7b54" />
        <Text style={[b.k, { color: '#ff7b54' }]}>{L("RING RAKİPLERİN")}</Text>
      </View>
      {list.map((r) => {
        const n = r.g + r.m + r.b;
        const col = r.bitti ? (r.g > r.m ? C.green : r.m > r.g ? C.red : C.dim) : C.text;
        return (
          <View key={r.id} style={b.row}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={b.name} numberOfLines={1}>
                {flagOf(r.uyruk)} {r.ad} “{r.lakap}” {r.soyad}
              </Text>
              <Text style={b.tag} numberOfLines={1}>
                {RIVAL_TAG[r.tur]()}
                {r.bitti ? L(" · rekabet bitti") : n === 2 ? L(" · üçleme bekleniyor") : n === 0 ? L(" · henüz karşılaşmadınız") : ''}
              </Text>
            </View>
            <Text style={[b.score, { color: col }]}>{n ? rivalScore(r) : '–'}</Text>
          </View>
        );
      })}
    </View>
  );
}

const b = StyleSheet.create({
  box: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 12, gap: 8, marginVertical: 6 },
  k: { color: C.gold, fontFamily: F.bold, fontSize: 12.5, letterSpacing: 1.2 },
  speech: { color: C.text, fontFamily: F.semi, fontSize: 13, lineHeight: 19, fontStyle: 'italic' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 10, backgroundColor: '#0f1013' },
  optRec: { borderColor: C.gold + '88' },
  optOn: { borderColor: C.green, backgroundColor: '#0f2a1b' },
  optT: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  optS: { color: C.dim, fontFamily: F.semi, fontSize: 11.5, marginTop: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#1a1c21' },
  name: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  tag: { color: C.dim, fontFamily: F.semi, fontSize: 11.5, marginTop: 1 },
  score: { fontFamily: F.display, fontSize: 18, minWidth: 40, textAlign: 'right' },
});
