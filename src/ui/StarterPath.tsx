// 7 günlük başlangıç yolu kartı (menüde): günlerin ödülleri, bugünün ödülünü al düğmesi; 7. gün Şampiyon teklifi.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../analytics';
import { L } from '../i18n';
import { openShop, PURCHASES, usePremium } from '../monetization';
import { claimStarter, STARTER_REWARDS, starterClaimed, useStarter } from '../starterPath';
import { Icon } from './components';
import { C, F } from './theme';

export function StarterPath() {
  const { day, claimed } = useStarter();
  const prem = usePremium();
  const [msg, setMsg] = useState('');
  if (!day) return null;
  // Bugünün ödülü alındıysa ve son gün değilse kart küçük kalır (yarın yeniden öne çıkar)
  return (
    <View style={st.box}>
      <View style={st.head}>
        <Icon name="flag-checkered" size={16} color={C.gold} />
        <Text style={st.k}>{L("7 GÜNLÜK BAŞLANGIÇ YOLU · {0}. GÜN", [day])}</Text>
      </View>
      <View style={st.row}>
        {STARTER_REWARDS.map((n, i) => {
          const d = i + 1;
          const done = starterClaimed(d);
          const today = d === day;
          const past = d < day && !done;
          return (
            <View key={d} style={[st.cell, today && st.today, done && st.done, past && { opacity: 0.35 }]}>
              <Text style={[st.d, today && { color: C.gold }]}>{d}</Text>
              <Text style={st.n}>{done ? '✓' : `${n}🎟️`}</Text>
            </View>
          );
        })}
      </View>
      {!claimed ? (
        <Pressable
          onPress={() => {
            const n = claimStarter();
            if (n) {
              track('baslangic_odul', { gun: day, bilet: n });
              setMsg(L("+{0} Arena bileti hesabına eklendi. Yarın yine gel!", [n]));
            }
          }}
          style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}
        >
          <Text style={st.btnT}>{L("{0}. günün ödülünü al: +{1} bilet", [day, STARTER_REWARDS[day - 1]])}</Text>
        </Pressable>
      ) : (
        <Text style={st.hint}>{msg || (day < 7 ? L("Bugünün ödülünü aldın. Yarın {0}. gün seni bekliyor.", [day + 1]) : L("Başlangıç yolunu tamamladın!"))}</Text>
      )}
      {day >= 6 && !prem && PURCHASES ? (
        <Pressable
          onPress={() => {
            track('spot_tap', { yer: 'baslangic_yolu' });
            openShop('baslangic_yolu');
          }}
          style={st.offer}
        >
          <Icon name="crown" size={15} color={C.gold} />
          <Text style={st.offerT}>{L("İlk haftanı bitiriyorsun: Şampiyon Paketi ile reklamsız oyna, her gün +2 Arena bileti al.")}</Text>
          <Icon name="chevron-right" size={15} color={C.gold} />
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  box: { backgroundColor: C.card, borderWidth: 1, borderColor: C.goldDeep, borderRadius: 14, padding: 12, gap: 10, marginBottom: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  k: { color: C.gold, fontFamily: F.display, fontSize: 11, letterSpacing: 1.5 },
  row: { flexDirection: 'row', gap: 5 },
  cell: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingVertical: 6, backgroundColor: '#101116' },
  today: { borderColor: C.gold },
  done: { backgroundColor: '#1d1a0e' },
  d: { color: C.faint, fontFamily: F.display, fontSize: 12 },
  n: { color: C.text, fontFamily: F.semi, fontSize: 11, marginTop: 2 },
  btn: { backgroundColor: C.gold, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  btnT: { color: '#1f1605', fontFamily: F.bold, fontSize: 14 },
  hint: { color: C.dim, fontFamily: F.body, fontSize: 13 },
  offer: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10 },
  offerT: { flex: 1, color: C.gold, fontFamily: F.semi, fontSize: 13, lineHeight: 18 },
});
