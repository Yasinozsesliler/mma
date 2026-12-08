// Salonlar Ligi kartı: salonunun takımı, son tur sonucu ve (dokununca) puan tablosu.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { canRerunBout, LIG_TUR, rerunBout, sirala } from '../engine/gymLeague';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import type { Act } from './GameScreens';
import { AdOffer } from './AdOffer';
import { Card } from './components';
import { C, F } from './theme';

export function GymLeagueCard({ s, act }: { s: GameState; act: Act }) {
  const [acik, setAcik] = useState(false);
  if (s.stage === 'amator') return null;
  const l = s.salonLig;
  if (!l) {
    return (
      <Card accent={C.blue}>
        <Text style={st.kicker}>{L("SALONLAR LİGİ")}</Text>
        <Text style={st.title}>{s.takim.salon}</Text>
        <Text style={st.sub}>{L("Salonun 5 kişilik takımla lige katıldı. Senin profesyonel maçın takımın dövüşlerinden biri sayılır. İlk tur sıradaki maçından sonra.")}</Text>
      </Card>
    );
  }
  const tablo = sirala(l);
  const biz = tablo.findIndex((t) => t.biz);
  const son = l.son;
  return (
    <Card accent={C.blue}>
      <Pressable onPress={() => setAcik((v) => !v)}>
        <View style={st.head}>
          <Text style={st.kicker}>{L("SALONLAR LİGİ · SEZON {0} · TUR {1}/{2}", [l.sezon, l.tur, LIG_TUR])}</Text>
          <Text style={st.trophy}>{l.kupa ? `🏆×${l.kupa}` : ''}</Text>
        </View>
        <Text style={st.title}>{tablo[biz].ad}</Text>
        <Text style={st.sub}>
          {l.tur === 0
            ? l.gecen
              ? L("Yeni sezon başlıyor. Geçen sezon {0}. oldunuz.", [l.gecen.sira])
              : L("Sezon sıradaki maçınla başlıyor.")
            : L("{0}. sıradasınız · {1} puan", [biz + 1, tablo[biz].p])}
        </Text>
        {son && l.tur > 0 ? (
          <View style={st.last}>
            <Text style={st.lastT}>{L("{0}. tur · {1}", [son.tur, son.rakip])}</Text>
            <View style={st.bouts}>
              {son.detay.map((d, i) => (
                <View key={i} style={[st.bout, { borderColor: d.g === true ? C.green : d.g === false ? C.red : C.faint }, d.sen && st.me]}>
                  <Text style={st.boutT}>{d.sen ? L("SEN") : d.sik}</Text>
                  <Text style={[st.boutR, { color: d.g === true ? C.green : d.g === false ? C.red : C.dim }]}>{d.g === true ? 'G' : d.g === false ? 'M' : 'B'}</Text>
                </View>
              ))}
              <Text style={[st.score, { color: son.skor[0] > son.skor[1] ? C.green : son.skor[0] < son.skor[1] ? C.red : C.dim }]}>
                {son.skor[0]}-{son.skor[1]}
              </Text>
            </View>
          </View>
        ) : null}
        {son?.not && son.sezon === l.sezon ? <Text style={st.sub}>{son.not}</Text> : null}
        <Text style={st.more}>{acik ? L("Tabloyu gizle ▲") : L("Puan tablosu ▼")}</Text>
      </Pressable>
      {canRerunBout(s) ? (
        <AdOffer yer="lig_tekrar" icon="refresh" title={L("Takım dövüşünü yeniden oynat")} desc={L("Salonlar Ligi turunu kazanamadınız. Reklam izle, takım arkadaşının kaybettiği bir dövüş yeniden oynansın.")} onReward={() => act((x) => void rerunBout(x))} />
      ) : null}
      {acik ? (
        <View style={{ gap: 4, marginTop: 6 }}>
          {tablo.map((t, i) => (
            <View key={t.ad} style={[st.row, t.biz && st.meRow]}>
              <Text style={st.rank}>{i + 1}</Text>
              <Text style={[st.name, t.biz && { color: C.blue }]} numberOfLines={1}>
                {t.ad}
              </Text>
              <Text style={st.rec}>
                {t.g}-{t.b}-{t.m}
              </Text>
              <Text style={st.pts}>{t.p}</Text>
            </View>
          ))}
          <Text style={st.note}>{L("Takım maçı 5 dövüştür; galibiyet 3, beraberlik 1 puan. Sezon şampiyonuna kupa ve takım primi.")}</Text>
        </View>
      ) : null}
    </Card>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: C.faint, fontFamily: F.display, fontSize: 11, letterSpacing: 1.5, flex: 1 },
  trophy: { color: C.gold, fontFamily: F.display, fontSize: 13 },
  title: { color: C.text, fontFamily: F.display, fontSize: 19, marginTop: 2 },
  sub: { color: C.dim, fontFamily: F.body, fontSize: 12, marginTop: 4 },
  last: { marginTop: 10 },
  lastT: { color: C.faint, fontFamily: F.semi, fontSize: 11, marginBottom: 6 },
  bouts: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bout: { flex: 1, borderWidth: 1, borderRadius: 8, paddingVertical: 5, alignItems: 'center', backgroundColor: '#ffffff06' },
  me: { backgroundColor: '#0d1e33' },
  boutT: { color: C.dim, fontFamily: F.semi, fontSize: 9 },
  boutR: { fontFamily: F.display, fontSize: 14, marginTop: 1 },
  score: { fontFamily: F.display, fontSize: 20, marginLeft: 4, minWidth: 40, textAlign: 'right' },
  more: { color: C.blue, fontFamily: F.semi, fontSize: 11, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#ffffff08' },
  meRow: { backgroundColor: '#0d1e33' },
  rank: { width: 18, color: C.dim, fontFamily: F.display, fontSize: 13 },
  name: { flex: 1, color: C.text, fontFamily: F.semi, fontSize: 13 },
  rec: { color: C.faint, fontFamily: F.semi, fontSize: 11 },
  pts: { color: C.gold, fontFamily: F.display, fontSize: 14, minWidth: 22, textAlign: 'right' },
  note: { color: C.faint, fontFamily: F.body, fontSize: 11, marginTop: 6 },
});
