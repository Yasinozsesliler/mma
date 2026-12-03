// Rakip story halkaları: izlenmemiş story renkli halkayla görünür; dokununca sahne ve ipucu açılır.
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { rivalStories, STORY_KINDS, storyWatched, watchStory, type StoryKind } from '../engine/rivalStories';
import { lookFor } from '../engine/tale';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { AvatarHD } from './avatarHD';
import { Icon, type IconName } from './components';
import { CREAM, GOLD, Inner } from './PanelKit';
import { F } from './theme';

type Act = (fn: (s: GameState) => void) => void;

export function StoryRings({ s, act }: { s: GameState; act?: Act }) {
  const [open, setOpen] = useState<StoryKind | null>(null);
  const o = s.pending.rakip;
  const list = rivalStories(s);
  if (!o || !list.length) return null;
  const cur = list.find((x) => x.tur === open);
  const all = STORY_KINDS.every((t) => storyWatched(s, t));
  const tap = (t: StoryKind) => {
    setOpen(open === t ? null : t);
    act?.((x) => watchStory(x, t));
  };
  return (
    <Inner title={L("RAKİBİN STORY'LERİ")}>
      <View style={sr.row}>
        {list.map((st) => {
          const seen = storyWatched(s, st.tur);
          return (
            <Pressable key={st.tur} onPress={() => tap(st.tur)} accessibilityLabel={st.baslik} style={sr.item}>
              <LinearGradient colors={seen ? ['#4a463e', '#2c2a25'] : ['#f9ce34', '#ee2a7b', '#6228d7']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={sr.ring}>
                <View style={sr.inner}>
                  <AvatarHD look={lookFor(o)} size={56} ring="transparent" bg="#1b1f24" frame="kare" />
                </View>
              </LinearGradient>
              <View style={sr.kind}>
                <Icon name={st.ikon as IconName} size={11} color={seen ? '#8a8478' : CREAM} />
                <Text style={[sr.kindT, seen && { color: '#8a8478' }]}>{st.baslik}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {cur ? (
        <View style={sr.card}>
          <Text style={sr.handle}>{`@${o.soyad.toLocaleLowerCase()} · ${cur.baslik}`}</Text>
          <Text style={sr.scene}>{cur.sahne}</Text>
          <View style={[sr.hint, { borderColor: cur.renk }]}>
            <Icon name="lightbulb-on" size={13} color={cur.renk} />
            <Text style={[sr.hintT, { color: cur.renk }]}>{cur.ipucu}</Text>
          </View>
        </View>
      ) : (
        <Text style={sr.help}>{all ? L("Rakibi okudun: maçta +1 dövüş zekâsı.") : L("Story'leri izle: rakibin formu, kilosu ve morali hakkında ipucu verir.")}</Text>
      )}
    </Inner>
  );
}

const sr = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-around' },
  item: { alignItems: 'center', gap: 4 },
  ring: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  inner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#0d0d0f', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  kindT: { color: CREAM, fontFamily: F.display, fontSize: 11, letterSpacing: 0.5 },
  card: { marginTop: 8, padding: 10, borderRadius: 6, backgroundColor: '#15120d', borderWidth: 1, borderColor: '#3a3222', gap: 6 },
  handle: { color: '#8a8478', fontFamily: F.semi, fontSize: 11 },
  scene: { color: CREAM, fontFamily: F.semi, fontSize: 13, lineHeight: 18 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', borderWidth: 1, borderRadius: 3, paddingHorizontal: 7, paddingVertical: 3 },
  hintT: { fontFamily: F.display, fontSize: 12 },
  help: { color: GOLD, fontFamily: F.semi, fontSize: 12, textAlign: 'center', marginTop: 6 },
});
