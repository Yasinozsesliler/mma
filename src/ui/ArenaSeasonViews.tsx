// Online Arena: sezon yolu kartı, sezon karnesi, terfi/küme düşme bandı ve ek sıralama tabloları
// (sezon, sıklet, şehir, nakavt krallığı).
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { lastSeasonTop, myCityKey, seasonTop, weekBoards, type ArenaPlayer, type WeekBoards } from '../arena';
import { LEAGUES } from '../arenaCore';
import { longSeasonEnds, ROAD, seasonCard, seasonNo, type SeasonCard } from '../arenaSeason';
import { cosmeticById } from '../engine/cosmetics';
import { WEIGHT_CLASSES } from '../engine/data';
import type { WeightClass } from '../engine/types';
import { L, LOC } from '../i18n';
import { leagueName } from './ArenaParts';
import { Icon, upName } from './components';
import { FighterAvatar } from './FighterAvatar';
import { C, F } from './theme';

const ligAd = (i: number) => leagueName(LEAGUES[Math.max(0, Math.min(LEAGUES.length - 1, i))]);

function left(ms: number) {
  const d = Math.max(0, Math.floor(ms / 86_400_000));
  const h = Math.max(0, Math.floor((ms % 86_400_000) / 3_600_000));
  return L("{0} gün {1} sa kaldı", [d, h]);
}

/** Sezon Yolu: Elo'dan bağımsız, oynadıkça dolan ödül yolu (4 haftalık sezon). */
export function SeasonRoadCard({ tick }: { tick: number }) {
  const [c, setC] = useState<SeasonCard>(() => seasonCard());
  const [now] = useState(() => Date.now());
  useEffect(() => {
    const t = setTimeout(() => setC(seasonCard()), 0);
    return () => clearTimeout(t);
  }, [tick]);
  const max = ROAD[ROAD.length - 1].xp;
  return (
    <View style={st.box}>
      <View style={st.head}>
        <Text style={st.title}>{L("🛣️ SEZON {0} YOLU", [seasonNo(c.sz)])}</Text>
        <Text style={st.pts}>{c.xp} XP</Text>
      </View>
      <View style={st.bar}>
        <View style={[st.fill, { width: `${Math.min(100, (c.xp / max) * 100)}%` }]} />
        {ROAD.map((r) => (
          <View key={r.xp} style={[st.mark, { left: `${(r.xp / max) * 100}%` }]} />
        ))}
      </View>
      <View style={st.steps}>
        {ROAD.map((r, i) => (
          <View key={r.xp} style={st.step}>
            <Text style={[st.stepHp, i < c.alinan && { color: '#b28cff' }]}>{i < c.alinan ? '✓ ' : ''}{r.xp}</Text>
            <Text style={st.stepTx} numberOfLines={2}>
              {L("+{0} bilet", [r.bilet])}
              {r.kozmetik ? `\n${cosmeticById(r.kozmetik)?.ad ?? ''}` : ''}
            </Text>
          </View>
        ))}
      </View>
      <Text style={st.note}>{L("Galibiyet 3, mağlubiyet 1, nakavt +1 XP. Puanın düşse de yol ilerler.")} · {left(longSeasonEnds(now) - now)}</Text>
      <Text style={st.note}>{L("Sezon sonunda zirvedeki dövüşçü Sezon Kemeri'ni kazanır.")}</Text>
    </View>
  );
}

/** Terfi / küme düşme maçı bandı */
export function LadderBanner({ terfi, dusme }: { terfi?: string; dusme?: string }) {
  if (!terfi && !dusme) return null;
  const i = LEAGUES.findIndex((l) => l.id === (terfi ?? dusme));
  return (
    <View style={[st.ladder, { borderColor: terfi ? C.gold : C.red }]}>
      <Icon name={terfi ? 'arrow-up-bold-circle' : 'alert-circle'} size={22} color={terfi ? C.gold : C.red} />
      <View style={{ flex: 1 }}>
        <Text style={[st.ladderT, { color: terfi ? C.gold : C.red }]}>{terfi ? L("TERFİ MAÇI") : L("KÜME DÜŞME MAÇI")}</Text>
        <Text style={st.ladderS}>
          {terfi ? L("Sıradaki maçı kazan, {0} ligine yüksel. Rakibin bir üst ligden.", [ligAd(i)]) : L("Sıradaki maçı kaybedersen {0} liginden düşersin.", [ligAd(i)])}
        </Text>
      </View>
    </View>
  );
}

/** Biten sezonun karnesi (bir kez) */
export function SeasonReport({ c, onClose }: { c: SeasonCard | null; onClose: () => void }) {
  if (!c) return null;
  const n = c.g + c.m;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={st.back} onPress={onClose}>
        <Pressable style={st.card} onPress={() => {}}>
          <Text style={st.kicker}>{L("SEZON {0} KARNESİ", [seasonNo(c.sz)])}</Text>
          <View style={st.grid}>
            <Cell k={L("Maç")} v={String(n)} />
            <Cell k={L("G-M")} v={`${c.g}-${c.m}`} />
            <Cell k={L("Nakavt")} v={String(c.ko)} />
            <Cell k={L("Sezon puanı")} v={String(c.szp)} />
            <Cell k={L("En iyi lig")} v={ligAd(c.enIyiLig)} />
            <Cell k={L("En iyi sıra")} v={c.enIyiSira ? `#${c.enIyiSira}` : '–'} />
          </View>
          <Text style={st.sub}>{c.alinan >= ROAD.length ? L("Sezon Yolu'nu bitirdin. Efsane bir sezon!") : L("Sezon Yolu'nda {0}/{1} basamak.", [c.alinan, ROAD.length])}</Text>
          <Text style={st.sub}>{L("Yeni sezon başladı: puan tablosu sıfırlandı, yol yeniden açıldı.")}</Text>
          <Pressable onPress={onClose} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}>
            <Text style={st.btnT}>{L("Yeni sezona başla")}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
function Cell({ k, v }: { k: string; v: string }) {
  return (
    <View style={st.cell}>
      <Text style={st.cellV} numberOfLines={1}>{v}</Text>
      <Text style={st.cellK} numberOfLines={1}>{k}</Text>
    </View>
  );
}

/** Geçen sezonun şampiyonu (Arena girişinde) */
export function LastChampion() {
  const [r, setR] = useState<{ p: ArenaPlayer; puan: number } | null>(null);
  useEffect(() => {
    void lastSeasonTop(1).then((x) => setR(x[0] ?? null));
  }, []);
  if (!r) return null;
  return (
    <View style={st.champ}>
      <Icon name="crown" size={16} color={C.gold} />
      <Text style={st.champT} numberOfLines={1}>{L("Geçen sezonun şampiyonu: {0} · {1} puan", [upName(`${r.p.f.ad} ${r.p.f.soyad}`, r.p.f.uyruk), r.puan])}</Text>
    </View>
  );
}

type Kind = 'sezon' | 'siklet' | 'sehir' | 'ko';
/** Haftalık sıralamanın yanındaki tablolar */
export function ExtraBoards({ me, onPick }: { me: ArenaPlayer; onPick: (p: ArenaPlayer) => void }) {
  const [k, setK] = useState<Kind>('sezon');
  const [sz, setSz] = useState<ArenaPlayer[] | null>(null);
  const [wb, setWb] = useState<WeekBoards | null | undefined>(undefined);
  const [sk, setSk] = useState<WeightClass>(me.f.siklet);
  useEffect(() => {
    void seasonTop(50).then(setSz);
    void weekBoards().then(setWb);
  }, []);
  const tabs: [Kind, string][] = [
    ['sezon', L("Sezon")],
    ['siklet', L("Sıklet")],
    ['sehir', L("Şehir")],
    ['ko', L("Nakavt")],
  ];
  return (
    <View style={{ gap: 8, marginTop: 14 }}>
      <View style={st.chips}>
        {tabs.map(([id, ad]) => (
          <Pressable key={id} onPress={() => setK(id)} style={[st.chip, k === id && st.chipOn]}>
            <Text style={[st.chipT, k === id && { color: '#1f1605' }]}>{ad}</Text>
          </Pressable>
        ))}
      </View>
      {k === 'sezon' ? (
        sz == null ? <ActivityIndicator color={C.gold} /> : <PlayerList list={sz} me={me} val={(p) => `${p.szp ?? 0} ${L("SP")}`} onPick={onPick} empty={L("Bu sezon henüz puan yok.")} />
      ) : wb === undefined ? (
        <ActivityIndicator color={C.gold} />
      ) : !wb ? (
        <Text style={st.sub}>{L("Şu an bağlanılamadı. Biraz sonra tekrar dene.")}</Text>
      ) : k === 'siklet' ? (
        <>
          <View style={st.chips}>
            {(Object.keys(WEIGHT_CLASSES) as WeightClass[]).filter((w) => wb.siklet[w]?.length || w === me.f.siklet).map((w) => (
              <Pressable key={w} onPress={() => setSk(w)} style={[st.chip, sk === w && st.chipOn]}>
                <Text style={[st.chipT, sk === w && { color: '#1f1605' }]}>{WEIGHT_CLASSES[w].ad}</Text>
              </Pressable>
            ))}
          </View>
          <PlayerList list={(wb.siklet[sk] ?? []).slice(0, 20)} me={me} val={(p) => `${p.hp} ${L("SP")}`} onPick={onPick} empty={L("Bu sıklette bu hafta henüz kimse dövüşmedi.")} />
        </>
      ) : k === 'sehir' ? (
        <CityList rows={wb.sehir} mine={myCityKey(me.f.memleket)} />
      ) : (
        <>
          <Text style={st.sub}>{L("Haftanın nakavt kralı: en çok KO/TKO galibiyeti.")}</Text>
          <PlayerList list={wb.ko} me={me} val={(p) => `${p.ko ?? 0} KO`} onPick={onPick} empty={L("Bu hafta henüz nakavt yok. İlk nakavt senden!")} crown />
        </>
      )}
    </View>
  );
}

function PlayerList({ list, me, val, onPick, empty, crown }: { list: ArenaPlayer[]; me: ArenaPlayer; val: (p: ArenaPlayer) => string; onPick: (p: ArenaPlayer) => void; empty: string; crown?: boolean }) {
  if (!list.length) return <Text style={st.sub}>{empty}</Text>;
  return (
    <View style={{ gap: 4 }}>
      {list.map((p, i) => (
        <Pressable key={p.uid} onPress={() => onPick(p)} style={[st.row, p.uid === me.uid && { borderColor: C.gold }]}>
          <Text style={st.no}>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</Text>
          <FighterAvatar look={p.f.gorunum} size={28} />
          <Text style={st.name} numberOfLines={1}>
            {crown && i === 0 ? '👑 ' : ''}
            {upName(`${p.f.ad} ${p.f.soyad}`, p.f.uyruk)}
          </Text>
          <Text style={st.val}>{val(p)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function CityList({ rows, mine }: { rows: { id: string; ad: string; hp: number; n: number }[]; mine: string }) {
  if (!rows.length) return <Text style={st.sub}>{L("Bu hafta henüz şehir puanı yok.")}</Text>;
  const i = rows.findIndex((r) => r.id === mine);
  return (
    <View style={{ gap: 4 }}>
      {mine ? <Text style={st.sub}>{i >= 0 ? L("Şehrin bu hafta {0}. sırada.", [i + 1]) : L("Şehrin bu hafta henüz tabloda yok.")} {L("Şehir, dövüşçünün memleketi.")}</Text> : null}
      {rows.slice(0, 15).map((r, k) => (
        <View key={r.id} style={[st.row, r.id === mine && { borderColor: C.gold }]}>
          <Text style={st.no}>{k < 3 ? ['🥇', '🥈', '🥉'][k] : k + 1}</Text>
          <Text style={st.name} numberOfLines={1}>{r.ad}</Text>
          <Text style={st.sub}>{r.n} {L("kişi")}</Text>
          <Text style={st.val}>{r.hp.toLocaleString(LOC)} {L("SP")}</Text>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  box: { marginTop: 12, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#7b2cbf66', backgroundColor: '#120d18', gap: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: C.text, fontFamily: F.display, fontSize: 15, letterSpacing: 1 },
  pts: { color: '#b28cff', fontFamily: F.display, fontSize: 15 },
  bar: { height: 10, borderRadius: 5, backgroundColor: '#23252c', marginTop: 2 },
  fill: { height: '100%', borderRadius: 5, backgroundColor: '#9b5de5' },
  mark: { position: 'absolute', top: -3, width: 3, height: 16, marginLeft: -2, backgroundColor: '#ffffffaa', borderRadius: 2 },
  steps: { flexDirection: 'row', gap: 4 },
  step: { flex: 1, alignItems: 'center' },
  stepHp: { color: C.dim, fontFamily: F.display, fontSize: 13 },
  stepTx: { color: C.dim, fontFamily: F.semi, fontSize: 10, textAlign: 'center' },
  note: { color: C.faint, fontFamily: F.semi, fontSize: 11 },
  ladder: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: 14, padding: 12, marginTop: 12, backgroundColor: '#ffffff08' },
  ladderT: { fontFamily: F.display, fontSize: 15, letterSpacing: 1 },
  ladderS: { color: C.dim, fontFamily: F.semi, fontSize: 12, marginTop: 2 },
  back: { flex: 1, backgroundColor: '#000000c0', justifyContent: 'center', padding: 18 },
  card: { backgroundColor: '#121318', borderRadius: 18, borderWidth: 1.5, borderColor: '#9b5de5aa', padding: 16, gap: 10 },
  kicker: { color: '#b28cff', fontFamily: F.display, fontSize: 18, letterSpacing: 1.2, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '31.5%', backgroundColor: '#ffffff0a', borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  cellV: { color: C.text, fontFamily: F.display, fontSize: 16 },
  cellK: { color: C.faint, fontFamily: F.semi, fontSize: 10, marginTop: 2 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12, lineHeight: 17 },
  btn: { alignItems: 'center', backgroundColor: C.gold, borderRadius: 10, paddingVertical: 12, marginTop: 4 },
  btnT: { color: '#1f1605', fontFamily: F.black, fontSize: 13 },
  champ: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f2c14e14', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, marginTop: 10 },
  champT: { flex: 1, color: C.gold, fontFamily: F.bold, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 99, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 6 },
  chipOn: { backgroundColor: C.gold, borderColor: C.gold },
  chipT: { color: C.dim, fontFamily: F.bold, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffffff08', borderRadius: 8, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 10, paddingVertical: 6 },
  no: { color: C.faint, fontFamily: F.black, fontSize: 12, width: 22 },
  name: { flex: 1, color: C.text, fontFamily: F.bold, fontSize: 13 },
  val: { color: C.gold, fontFamily: F.black, fontSize: 12 },
});
