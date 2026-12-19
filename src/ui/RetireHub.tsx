// Emeklilik ekranının üstü: "Sıradaki adım" kartları (geri dönüş, yeni nesil, antrenörlük, organizasyon) ve
// Online Onur Listesi kartı (kariyer puanı, dünya sırası, prestij yıldızları) + liste penceresi.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { arenaSupported, arenaUid, hofRank, hofTop, hofTotal, type HofRow } from '../arena';
import { careerKey, careerScore, PRESTIGE_FAME, PRESTIGE_MAX, PRESTIGE_MIN, PRESTIGE_MONEY, recordRetirement, usePrestige } from '../careerHall';
import { comebackOffer } from '../engine/comeback';
import { legacyTier } from '../engine/legacy';
import { ORGS } from '../engine/data';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { flagIso } from './ArenaOnline';
import { useCoachUnlocked } from './CoachScreen';
import { Icon, SLANT, type IconName } from './components';
import { C, F } from './theme';

const money = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
const Stars = ({ n, size = 12 }: { n: number; size?: number }) =>
  n > 0 ? (
    <View style={{ flexDirection: 'row' }}>
      {Array.from({ length: n }, (_, i) => (
        <Icon key={i} name="star" size={size} color={C.gold} />
      ))}
    </View>
  ) : null;

export function NextSteps({
  s,
  onComeback,
  onDynasty,
  onCoach,
  onLeague,
  onHof,
}: {
  s: GameState;
  onComeback?: () => void;
  onDynasty?: () => void;
  onCoach?: (deneme: boolean) => void;
  onLeague?: () => void;
  onHof: () => void;
}) {
  const donus = comebackOffer(s);
  const coachOk = useCoachUnlocked();
  const tiles: { icon: IconName; c: string; t: string; d: string; on: () => void }[] = [];
  if (onDynasty) tiles.push({ icon: 'account-child', c: C.gold, t: L("Yeni nesil"), d: L("Çocuğun senin mirasınla başlar"), on: onDynasty });
  if (onCoach) tiles.push({ icon: 'whistle', c: C.blue, t: L("Antrenör ol"), d: coachOk ? L("Kendi salonunu aç, şampiyon yetiştir") : L("Salonunu aç · ücretsiz dene"), on: () => onCoach(!coachOk) });
  if (onLeague) tiles.push({ icon: 'office-building', c: '#e9a1ff', t: s.lig ? L("Organizasyonun") : L("Organizasyon kur"), d: s.lig ? s.lig.ad : L("Kendi gecelerini düzenle"), on: onLeague });
  tiles.push({ icon: 'trophy-variant', c: C.gold, t: L("Onur Listesi"), d: L("Kariyerini dünyayla kıyasla"), on: onHof });
  return (
    <View style={{ gap: 10, marginBottom: 14 }}>
      <Text style={[st.kick, SLANT]}>{L("SIRADAKİ ADIM")}</Text>
      {donus && onComeback ? (
        <Pressable onPress={onComeback} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
          <LinearGradient colors={['#5a2a06', '#1a0d05']} style={st.come}>
            <Text style={st.comeK}>{L("📞 {0} YIL SONRA… TELEFON ÇALDI", [donus.yil])}</Text>
            <Text style={st.comeT}>{donus.metin}</Text>
            <Text style={st.comeD}>
              {L("{0} · 2 maçlık kontrat · maç başı {1}. {2} yaşında döneceksin; yıllar hızını ve kondisyonunu törpüledi.", [ORGS[donus.org].kisa, money(donus.ucret), s.fighter.yas + donus.yil])}
            </Text>
            <View style={st.comeBtn}>
              <Icon name="fire" size={16} color="#1f1605" />
              <Text style={st.comeBtnT}>{L("Son bir dans")}</Text>
            </View>
          </LinearGradient>
        </Pressable>
      ) : null}
      <View style={st.grid}>
        {tiles.map((x) => (
          <Pressable key={x.t} onPress={x.on} style={({ pressed }) => [st.tile, { borderColor: x.c + '66' }, pressed && { opacity: 0.85 }]}>
            <View style={[st.tileIc, { backgroundColor: x.c + '22' }]}>
              <Icon name={x.icon} size={22} color={x.c} />
            </View>
            <Text style={st.tileT} numberOfLines={1}>{x.t}</Text>
            <Text style={st.tileD} numberOfLines={2}>{x.d}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Kariyer puanı + online sıra. Ekran açılınca kariyeri listeye gönderir. */
export function HofCard({ s, onOpen }: { s: GameState; onOpen: () => void }) {
  const p = careerScore(s);
  const tier = legacyTier(p);
  const stars = usePrestige();
  const [rank, setRank] = useState<number | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  useEffect(() => {
    let ok = true;
    void recordRetirement(s).then(async () => {
      if (!ok || !arenaSupported()) return;
      const [r, t] = await Promise.all([hofRank(p), hofTotal()]);
      if (ok) {
        setRank(r);
        setTotal(t);
      }
    });
    return () => {
      ok = false;
    };
  }, [s, p]);
  return (
    <Pressable onPress={onOpen} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
      <LinearGradient colors={['#2b2108', '#0d0c09']} style={[st.hof, { borderColor: tier.renk + '88' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="trophy-variant" size={30} color={tier.renk} />
          <View style={{ flex: 1 }}>
            <Text style={st.hofK}>{L("KARİYER PUANI")}</Text>
            <Text style={[st.hofP, { color: tier.renk }]}>{p.toLocaleString(LOC)}</Text>
            <Text style={st.hofTier}>{tier.ad}</Text>
          </View>
          {arenaSupported() ? (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={st.hofK}>{L("DÜNYA SIRASI")}</Text>
              {rank == null ? <ActivityIndicator color={C.gold} /> : <Text style={st.hofRank}>#{rank.toLocaleString(LOC)}</Text>}
              {total ? <Text style={st.hofTier}>{L("{0} kariyer içinde", [total.toLocaleString(LOC)])}</Text> : null}
            </View>
          ) : null}
        </View>
        <View style={st.prest}>
          <Stars n={stars} />
          <Text style={st.prestT}>
            {stars >= PRESTIGE_MAX
              ? L("Prestij tamam: her yeni kariyer +{0} ve +{1} tanınırlıkla başlar.", [money(PRESTIGE_MAX * PRESTIGE_MONEY), PRESTIGE_MAX * PRESTIGE_FAME])
              : p >= PRESTIGE_MIN
                ? L("Bu kariyer bir prestij yıldızı kazandırdı. Yeni kariyerin +{0} ve +{1} tanınırlıkla başlar.", [money(stars * PRESTIGE_MONEY), stars * PRESTIGE_FAME])
                : L("{0}+ puanla biten her kariyer bir prestij yıldızı verir (en çok {1}).", [PRESTIGE_MIN, PRESTIGE_MAX])}
          </Text>
        </View>
        <Text style={st.hofCta}>{L("Onur Listesi'ni aç ›")}</Text>
      </LinearGradient>
    </Pressable>
  );
}

/** Online Onur Listesi penceresi: dünya ve ülke sekmeleri. */
export function HofList({ visible, onClose: close, s }: { visible: boolean; onClose: () => void; s?: GameState | null }) {
  const [rows, setRows] = useState<HofRow[] | null | undefined>(undefined);
  const [uid, setUid] = useState<string | null>(null);
  const [tab, setTab] = useState<'dunya' | 'ulke'>('dunya');
  useEffect(() => {
    if (!visible) return;
    void hofTop(200).then(setRows);
    void arenaUid().then(setUid);
  }, [visible]);
  const onClose = () => {
    setRows(undefined);
    close();
  };
  const myKey = s ? careerKey(s) : null;
  const ulke = s && /^[a-z]{2}$/.test(s.fighter.uyruk) ? s.fighter.uyruk.toUpperCase() : null;
  const list = (rows ?? []).filter((r) => tab === 'dunya' || r.ulke === ulke);
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={st.back}>
        <View style={st.sheet}>
          <View style={st.head}>
            <Icon name="trophy-variant" size={22} color={C.gold} />
            <Text style={[st.title, SLANT]}>{L("ONLINE ONUR LİSTESİ")}</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Icon name="close" size={22} color={C.dim} />
            </Pressable>
          </View>
          <Text style={st.sub}>{L("Tüm oyuncuların biten kariyerleri, kariyer puanına göre.")}</Text>
          {ulke ? (
            <View style={st.tabs}>
              {(['dunya', 'ulke'] as const).map((k) => (
                <Pressable key={k} onPress={() => setTab(k)} style={[st.tab, tab === k && st.tabOn]}>
                  <Text style={[st.tabT, tab === k && { color: '#1f1605' }]}>{k === 'dunya' ? L("🌍 Dünya") : `${flagIso(ulke)} ${L("Ülkem")}`}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ gap: 6, paddingBottom: 12 }}>
            {rows === undefined ? <ActivityIndicator color={C.gold} style={{ marginTop: 20 }} /> : null}
            {rows === null ? <Text style={st.sub}>{L("Şu an bağlanılamadı. Biraz sonra tekrar dene.")}</Text> : null}
            {rows && !list.length ? <Text style={st.sub}>{L("Henüz kimse yok. İlk efsane sen ol!")}</Text> : null}
            {list.map((r, i) => {
              const mine = !!uid && r.u === uid;
              const bu = mine && !!myKey && r.id.endsWith('_' + myKey);
              const tier = legacyTier(r.p);
              return (
                <View key={r.id} style={[st.row, mine && { borderColor: C.gold + (bu ? 'ff' : '66') }]}>
                  <Text style={[st.no, i < 3 && { color: C.gold }]}>{i + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={st.name} numberOfLines={1}>{flagIso(r.ulke)} {r.ad}</Text>
                      <Stars n={r.pr} size={10} />
                    </View>
                    <Text style={st.meta} numberOfLines={1}>
                      {r.g}-{r.m}-{r.b}
                      {r.kemer ? ` · ${L("{0} kemer", [r.kemer])}` : ''} · {tier.ad}
                    </Text>
                  </View>
                  <Text style={[st.pts, { color: tier.renk }]}>{r.p.toLocaleString(LOC)}</Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  kick: { color: C.gold, fontFamily: F.display, fontSize: 14, letterSpacing: 1.4 },
  come: { borderRadius: 14, borderWidth: 1, borderColor: C.orange + '99', padding: 14, gap: 6 },
  comeK: { color: C.orange, fontFamily: F.display, fontSize: 13, letterSpacing: 1 },
  comeT: { color: C.text, fontFamily: F.semi, fontSize: 14, lineHeight: 20 },
  comeD: { color: C.dim, fontFamily: F.body, fontSize: 12, lineHeight: 17 },
  comeBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: C.gold, borderRadius: 10, paddingVertical: 11, marginTop: 4 },
  comeBtnT: { color: '#1f1605', fontFamily: F.black, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48.5%', backgroundColor: C.card, borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  tileIc: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  tileT: { color: C.text, fontFamily: F.bold, fontSize: 14 },
  tileD: { color: C.dim, fontFamily: F.semi, fontSize: 11, lineHeight: 15 },
  hof: { borderRadius: 14, borderWidth: 1.2, padding: 14, gap: 10, marginBottom: 14 },
  hofK: { color: C.faint, fontFamily: F.black, fontSize: 10, letterSpacing: 1.2 },
  hofP: { fontFamily: F.display, fontSize: 30 },
  hofTier: { color: C.dim, fontFamily: F.semi, fontSize: 11 },
  hofRank: { color: C.text, fontFamily: F.display, fontSize: 24 },
  prest: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#00000044', borderRadius: 10, padding: 9 },
  prestT: { flex: 1, color: C.text, fontFamily: F.semi, fontSize: 12, lineHeight: 17 },
  hofCta: { color: C.gold, fontFamily: F.black, fontSize: 12, textAlign: 'right' },
  back: { flex: 1, backgroundColor: '#000000b0', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#111216', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 10, paddingBottom: 30 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, color: C.text, fontFamily: F.display, fontSize: 18 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingVertical: 8 },
  tabOn: { backgroundColor: C.gold, borderColor: C.gold },
  tabT: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#ffffff08', borderRadius: 10, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 10, paddingVertical: 8 },
  no: { width: 26, color: C.faint, fontFamily: F.display, fontSize: 15 },
  name: { flexShrink: 1, color: C.text, fontFamily: F.bold, fontSize: 13.5 },
  meta: { color: C.faint, fontFamily: F.semi, fontSize: 11, marginTop: 1 },
  pts: { fontFamily: F.display, fontSize: 17 },
});
