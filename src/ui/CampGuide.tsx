// Kamp rehberi ve sade kamp menüsü: ilk kampta adım adım anlatım (sonradan "?" ile yeniden açılır),
// bütün bölümlere tek dokunuşla giden ikonlu menü ve yapılmamış işler için işaret + "sıradaki adım" önerisi.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { boxingActive } from '../engine/boxing';
import { pressAnsweredThisWeek } from '../engine/campBiz';
import { STORY_KINDS, storyWatched } from '../engine/rivalStories';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { Icon, type IconName } from './components';
import { C, F } from './theme';

export type CampTab = 'genel' | 'haftalik' | 'oyun' | 'hoca' | 'kilo' | 'saglik' | 'medya';
type Act = (fn: (s: GameState) => void) => void;

const GUIDE: { ikon: IconName; baslik: () => string; metin: () => string }[] = [
  { ikon: 'calendar-month', baslik: () => L("Kamp nedir?"), metin: () => L("Maça kadar her hafta bir kamp haftasıdır. Yaptığın seçimler maç gecesi gücünü belirler. Hiçbir şeye dokunmasan da kamp ilerler; ama iyi hazırlanan kazanır.") },
  { ikon: 'calendar-week', baslik: () => L("1. Haftalık plan"), metin: () => boxingActive() ? L("Haftanın 6 gününe antrenman koy: vuruş, savunma, güç, sparring, kardiyo ya da toparlanma. Çok sparring hızlı geliştirir ama sakatlık riskini artırır.") : L("Haftanın 6 gününe antrenman koy: vuruş, güreş, güç, sparring, kardiyo ya da toparlanma. Çok sparring hızlı geliştirir ama sakatlık riskini artırır.") },
  { ikon: 'strategy', baslik: () => L("2. Oyun planı"), metin: () => boxingActive() ? L("Rakibe göre maçı nasıl kazanacağını seç: baskı, kontra, gövde ya da puan. Simülasyonla planını önceden dene.") : L("Rakibe göre maçı nerede kazanacağını seç: ayakta, klinçte ya da yerde. Simülasyonla planını önceden dene.") },
  { ikon: 'scale-bathroom', baslik: () => L("3. Kilo ve toparlanma"), metin: () => L("Tartıyı kaçırmamak için kilo yöntemini seç. Haftada bir toparlanma seansı (masaj, buz, fizyo) sakatlık riskini düşürür.") },
  { ikon: 'cellphone-message', baslik: () => L("4. Medya ve sosyal"), metin: () => L("Rakibin story'lerini izle, basın sorularına cevap ver, sponsorlu paylaşım yap. Sosyal medyanın tamamı da buradan açılır.") },
  { ikon: 'gesture-tap', baslik: () => L("Kısayol"), metin: () => L("Aşağıdaki menüde kırmızı nokta olan bölümlerde yapılacak bir şey var. Hepsi bitince DEVAM'a basıp haftayı ilerlet.") },
];

/** Yapılmamış işler: menüde kırmızı nokta, "sıradaki adım" önerisi. */
export function campTodos(s: GameState): Partial<Record<CampTab, string>> {
  const k = s.pending.kamp;
  if (!k) return {};
  const t: Partial<Record<CampTab, string>> = {};
  if (!k.haftaPlan) t.haftalik = L("Haftalık antrenman planını kur");
  if (!k.strateji) t.oyun = L("Rakibe göre oyun planını seç");
  if (!k.kilo) t.kilo = L("Kilo düşme yöntemini seç");
  if (s.stage !== 'amator' && s.pending.rakip && (!STORY_KINDS.every((x) => storyWatched(s, x)) || !pressAnsweredThisWeek(s))) t.medya = L("Rakibin story'lerine ve basın sorusuna bak");
  return t;
}

export function CampGuide({ s, act, open, onClose }: { s: GameState; act?: Act; open: boolean; onClose: () => void }) {
  const [i, setI] = useState(0);
  const first = !s.kampRehber;
  if (!open && !first) return null;
  const g = GUIDE[i];
  const done = () => {
    setI(0);
    act?.((x) => void (x.kampRehber = true));
    onClose();
  };
  return (
    <View style={st.box}>
      <View style={st.head}>
        <View style={st.badge}>
          <Icon name={g.ikon} size={18} color="#1f1605" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.kicker}>{L("KAMP REHBERİ · {0}/{1}", [i + 1, GUIDE.length])}</Text>
          <Text style={st.title}>{g.baslik()}</Text>
        </View>
        <Pressable onPress={done} hitSlop={10}>
          <Icon name="close" size={18} color="#8a8478" />
        </Pressable>
      </View>
      <Text style={st.text}>{g.metin()}</Text>
      <View style={st.dots}>
        {GUIDE.map((_, j) => (
          <View key={j} style={[st.dot, j === i && st.dotOn]} />
        ))}
      </View>
      <View style={st.row}>
        {i > 0 ? (
          <Pressable onPress={() => setI(i - 1)} style={st.ghost}>
            <Text style={st.ghostT}>{L("GERİ")}</Text>
          </Pressable>
        ) : (
          <Pressable onPress={done} style={st.ghost}>
            <Text style={st.ghostT}>{L("ATLA")}</Text>
          </Pressable>
        )}
        <Pressable onPress={() => (i < GUIDE.length - 1 ? setI(i + 1) : done())} style={st.ok}>
          <Text style={st.okT}>{i < GUIDE.length - 1 ? L("SONRAKİ") : L("ANLADIM")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const MENU: { id: CampTab; ikon: IconName; ad: () => string }[] = [
  { id: 'genel', ikon: 'view-dashboard', ad: () => L("Özet") },
  { id: 'haftalik', ikon: 'calendar-week', ad: () => L("Antrenman") },
  { id: 'oyun', ikon: 'strategy', ad: () => L("Oyun planı") },
  { id: 'kilo', ikon: 'scale-bathroom', ad: () => L("Kilo") },
  { id: 'saglik', ikon: 'spa', ad: () => L("Toparlanma") },
  { id: 'medya', ikon: 'cellphone-message', ad: () => L("Medya") },
  { id: 'hoca', ikon: 'whistle', ad: () => L("Ekip") },
];

/** Kamp menüsü: 7 bölüm, ikonlu; yapılacak iş olan bölümde kırmızı nokta. */
export function CampMenu({ s, tab, setTab, onHelp }: { s: GameState; tab: CampTab; setTab: (t: CampTab) => void; onHelp: () => void }) {
  const todo = campTodos(s);
  const next = MENU.find((m) => todo[m.id]);
  return (
    <View style={{ gap: 8 }}>
      {next ? (
        <Pressable onPress={() => setTab(next.id)} style={st.next}>
          <Icon name="arrow-right-bold-circle" size={18} color={C.gold} />
          <Text style={st.nextT} numberOfLines={2}>
            <Text style={{ color: C.gold, fontFamily: F.display }}>{L("SIRADAKİ ADIM: ")}</Text>
            {todo[next.id]}
          </Text>
          <Pressable onPress={onHelp} hitSlop={10} accessibilityLabel={L("Kamp rehberi")}>
            <Icon name="help-circle-outline" size={20} color="#a59e90" />
          </Pressable>
        </Pressable>
      ) : (
        <View style={st.next}>
          <Icon name="check-circle" size={18} color={C.green} />
          <Text style={[st.nextT, { color: C.green }]}>{L("Bu hafta her şey hazır. DEVAM'a basıp haftayı ilerletebilirsin.")}</Text>
          <Pressable onPress={onHelp} hitSlop={10} accessibilityLabel={L("Kamp rehberi")}>
            <Icon name="help-circle-outline" size={20} color="#a59e90" />
          </Pressable>
        </View>
      )}
      <View style={st.grid}>
        {MENU.map((m) => {
          const on = tab === m.id;
          return (
            <Pressable key={m.id} onPress={() => setTab(m.id)} style={[st.item, on && st.itemOn]}>
              <Icon name={m.ikon} size={20} color={on ? '#1a1612' : '#e8dfcf'} />
              <Text style={[st.itemT, on && { color: '#1a1612' }]} numberOfLines={1} adjustsFontSizeToFit>
                {m.ad()}
              </Text>
              {todo[m.id] ? <View style={st.badgeDot} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  box: { backgroundColor: '#17130c', borderWidth: 1.5, borderColor: '#c9a24a', borderRadius: 10, padding: 12, gap: 8, marginBottom: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  kicker: { color: '#c9a24a', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.5 },
  title: { color: '#fff', fontFamily: F.display, fontSize: 17 },
  text: { color: '#e2dacb', fontFamily: F.body, fontSize: 13.5, lineHeight: 19 },
  dots: { flexDirection: 'row', gap: 5, justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4a4030' },
  dotOn: { backgroundColor: C.gold, width: 16 },
  row: { flexDirection: 'row', gap: 8 },
  ghost: { flex: 1, paddingVertical: 10, borderRadius: 6, borderWidth: 1, borderColor: '#4a4030', alignItems: 'center' },
  ghostT: { color: '#d6cdbb', fontFamily: F.display, fontSize: 13 },
  ok: { flex: 2, paddingVertical: 10, borderRadius: 6, backgroundColor: C.gold, alignItems: 'center' },
  okT: { color: '#1a1206', fontFamily: F.display, fontSize: 13 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#14110c', borderWidth: 1, borderColor: '#3a3222' },
  nextT: { flex: 1, color: '#e2dacb', fontFamily: F.semi, fontSize: 12.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  item: { width: '23.2%', alignItems: 'center', gap: 3, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: '#3e372b', backgroundColor: '#1a1612' },
  itemOn: { backgroundColor: '#ece6da', borderColor: '#fff' },
  itemT: { color: '#e8dfcf', fontFamily: F.display, fontSize: 11.5 },
  badgeDot: { position: 'absolute', top: 6, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: '#ff4d4f' },
});
