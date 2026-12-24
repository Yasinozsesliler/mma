// Online Arena'nın premium görsel parçaları: lig amblemi, lobi başlığı, bilet şeridi, rakip kartı, VS afişi, kürsülü sıralama.
import { cosmeticById } from '../engine/cosmetics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { eloDelta, LEAGUES, leagueOf, type ArenaPlayer, type League } from '../arena';
import { isBot } from '../arenaBots';
import type { DreamFighter } from '../engine/dreamFight';
import { STAT_KEYS } from '../engine/types';
import { L, LOC } from '../i18n';
import { PACK_STORE } from '../monetization';
import { Icon, SLANT, upName, type IconName } from './components';
import { FighterAvatar } from './FighterAvatar';
import { C, F } from './theme';

export function leagueName(l: League) {
  return { bronz: L("Bronz Lig"), gumus: L("Gümüş Lig"), altin: L("Altın Lig"), elmas: L("Elmas Lig"), efsane: L("Efsane Lig") }[l.id];
}
const ICON: Record<League['id'], IconName> = { bronz: 'shield-half-full', gumus: 'shield-star', altin: 'crown', elmas: 'diamond-stone', efsane: 'fire' };
/** Ligin iki tonlu gradyanı (açık → koyu). */
const TONE: Record<League['id'], [string, string]> = {
  bronz: ['#e0a070', '#6b3a1c'],
  gumus: ['#eef1f5', '#6d7480'],
  altin: ['#ffe08a', '#a8701c'],
  elmas: ['#a9f0ff', '#1f7fa0'],
  efsane: ['#ff7a5c', '#8f0a17'],
};
const fname = (f: DreamFighter) => `${f.ad} ${f.soyad}`;
export const power = (f: DreamFighter) => Math.round(STAT_KEYS.reduce((a, k) => a + f.stats[k], 0) / STAT_KEYS.length);

/** Elmas biçimli lig amblemi. */
export function LeagueEmblem({ lig, size = 64 }: { lig: League; size?: number }) {
  const s = size * 0.72;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: s + 8, height: s + 8, borderRadius: 6, transform: [{ rotate: '45deg' }], borderWidth: 1, borderColor: TONE[lig.id][0] + '66' }} />
      <LinearGradient colors={TONE[lig.id]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: s, height: s, borderRadius: 5, transform: [{ rotate: '45deg' }] }} />
      <View style={StyleSheet.absoluteFill}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={ICON[lig.id]} size={size * 0.34} color="#140d06" />
        </View>
      </View>
    </View>
  );
}

/** Küçük lig rozeti. */
export function LeagueChip({ puan }: { puan: number }) {
  const lig = leagueOf(puan);
  return (
    <View style={[st.chip, { borderColor: lig.renk + '88', backgroundColor: lig.renk + '1f' }]}>
      <Icon name={ICON[lig.id]} size={11} color={lig.renk} />
      <Text style={[st.chipText, { color: lig.renk }]}>
        {leagueName(lig).toLocaleUpperCase(LOC)} · {puan}
      </Text>
    </View>
  );
}

/** Lobinin üst kartı: amblem, puan, sonraki lige ilerleme ve üç istatistik. */
export function ArenaHero({ me, ben, rank, seasonLeft }: { me: ArenaPlayer; ben: DreamFighter | null; rank: number | null; seasonLeft: string }) {
  const lig = leagueOf(me.puan);
  const i = LEAGUES.findIndex((x) => x.id === lig.id);
  const next = LEAGUES[i + 1];
  const pct = next ? Math.max(0.04, Math.min(1, (me.puan - lig.min) / (next.min - lig.min))) : 1;
  return (
    <View style={[st.hero, { borderColor: lig.renk + '55' }]}>
      <LinearGradient colors={[TONE[lig.id][1] + 'cc', '#0a0b0e', '#050506']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={st.heroTop}>
        <Text style={st.season}>
          {L("SEZON")} · {seasonLeft}
        </Text>
        {ben ? (
          <View style={st.heroMe}>
            <FighterAvatar look={ben.gorunum} size={26} ring={lig.renk} />
            <Text style={st.heroMeName} numberOfLines={1}>
              {upName(fname(ben), ben.uyruk)}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={st.heroMid}>
        <LeagueEmblem lig={lig} size={92} />
        <View style={{ flex: 1 }}>
          <Text style={[st.heroLeague, SLANT, { color: lig.renk }]}>{leagueName(lig).toLocaleUpperCase(LOC)}</Text>
          <Text style={st.heroPuan}>{me.puan}</Text>
          <Text style={st.heroPuanLbl}>{L("ARENA PUANI")}</Text>
        </View>
      </View>
      <View style={st.barTrack}>
        <LinearGradient colors={TONE[lig.id]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[st.barFill, { width: `${pct * 100}%` }]} />
      </View>
      <Text style={st.barText}>{next ? L("{0} için {1} puan", [leagueName(next), next.min - me.puan]) : L("En üst ligdesin")}</Text>
      <View style={st.tiles}>
        <Tile k={L("KARNE")} v={`${me.g}-${me.m}`} />
        <Tile k={L("BU HAFTA")} v={`${me.hp}`} />
        <Tile k={L("SIRA")} v={rank ? `#${rank}` : '—'} gold={!!rank && rank <= 10} />
      </View>
    </View>
  );
}
function Tile({ k, v, gold }: { k: string; v: string; gold?: boolean }) {
  return (
    <View style={st.tile}>
      <Text style={[st.tileV, gold && { color: C.gold }]}>{v}</Text>
      <Text style={st.tileK}>{k}</Text>
    </View>
  );
}

/** Ayrımlı başlık. */
export function Section({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={st.section}>
      <View style={st.sectionBar} />
      <Text style={[st.sectionText, SLANT]}>{children.toLocaleUpperCase(LOC)}</Text>
      <View style={st.sectionLine} />
      {right}
    </View>
  );
}

/** Sen yokken olanlar. */
export function DefenseRow({ rakip, kazandin, p }: { rakip: string; kazandin: boolean; p: number }) {
  const c = kazandin ? C.green : C.red;
  return (
    <View style={st.defRow}>
      <View style={[st.defIcon, { backgroundColor: c + '22', borderColor: c + '66' }]}>
        <Icon name={kazandin ? 'shield-check' : 'sword-cross'} size={15} color={c} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.defName} numberOfLines={1}>
          {rakip}
        </Text>
        <Text style={st.defSub}>{kazandin ? L("Saldırdı, savundun") : L("Saldırdı, kazandı")}</Text>
      </View>
      <Text style={[st.defP, { color: c }]}>
        {kazandin ? '+' : '−'}
        {p}
      </Text>
    </View>
  );
}

/** Rakip kartı: lig renginde çerçeve, güç, zorluk ve kazanç/kayıp. */
export function OpponentCard({ r, me, onPress, onInfo }: { r: ArenaPlayer; me: ArenaPlayer; onPress: () => void; onInfo?: () => void }) {
  const lig = leagueOf(r.puan);
  const win = eloDelta(me.puan, r.puan, 'G');
  const loss = eloDelta(me.puan, r.puan, 'M');
  const diff = r.puan - me.puan;
  const zor = diff > 60 ? { t: L("ZOR"), c: C.red } : diff < -60 ? { t: L("KOLAY"), c: C.green } : { t: L("DENK"), c: C.gold };
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.opp, { borderColor: lig.renk + '66' }, pressed && { transform: [{ scale: 0.985 }], borderColor: C.gold }]}>
      <LinearGradient colors={[lig.renk + '26', '#0c0d10']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 0 }} style={StyleSheet.absoluteFill} />
      <View style={[st.oppEdge, { backgroundColor: lig.renk }]} />
      <Pressable onPress={onInfo} disabled={!onInfo} hitSlop={6}>
        <FighterAvatar look={r.f.gorunum} size={62} ring={lig.renk} />
        {onInfo ? (
          <View style={st.info}>
            <Icon name="information-variant" size={13} color="#1f1605" />
          </View>
        ) : null}
      </Pressable>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[st.oppName, SLANT, r.k && st.champName]} numberOfLines={1}>
          {upName(fname(r.f), r.f.uyruk)}
          {r.k ? <Text> <Icon name="check-decagram" size={14} color={C.gold} /></Text> : null}
        </Text>
        <Text style={st.oppSub} numberOfLines={1}>
          {r.f.lakap ? `“${r.f.lakap}” · ` : ''}
          {r.f.rekor.g}-{r.f.rekor.m}-{r.f.rekor.b}
        </Text>
        {r.kit ? <OppGear kit={r.kit} /> : null}
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <LeagueChip puan={r.puan} />
          <View style={[st.tag, { borderColor: zor.c + '77' }]}>
            <Text style={[st.tagText, { color: zor.c }]}>{zor.t}</Text>
          </View>
          {isBot(r.uid) ? (
            <View style={[st.tag, { borderColor: C.dim + '77' }]}>
              <Text style={[st.tagText, { color: C.dim }]}>{L("SPARRING")}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={st.oppRight}>
        <View style={st.power}>
          <Text style={st.powerV}>{power(r.f)}</Text>
          <Text style={st.powerK}>{L("GÜÇ")}</Text>
        </View>
        <Text style={[st.stake, { color: C.green }]}>+{win}</Text>
        <Text style={[st.stake, { color: C.red, fontSize: 11 }]}>{loss}</Text>
      </View>
    </Pressable>
  );
}

/** Maç öncesi VS afişi: kırmızı ve mavi köşe, puanlar ve maçın bedeli. */
export function VersusBanner({ ben, me, r }: { ben: DreamFighter; me: ArenaPlayer; r: ArenaPlayer }) {
  const win = eloDelta(me.puan, r.puan, 'G');
  const loss = eloDelta(me.puan, r.puan, 'M');
  return (
    <View style={st.vsWrap}>
      <View style={st.vsHalves}>
        <LinearGradient colors={['#5a0b14', '#1a0507']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.vsHalf} />
        <LinearGradient colors={['#0d2a66', '#050c1e']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={st.vsHalf} />
      </View>
      <View style={st.vsSlash} />
      <View style={st.vsRow}>
        {[
          { f: ben, puan: me.puan, ring: C.red, k: L("SEN") },
          { f: r.f, puan: r.puan, ring: C.blue, k: L("RAKİP") },
        ].map((x, i) => (
          <View key={i} style={st.vsSide}>
            <Text style={[st.vsCorner, { color: x.ring }]}>{x.k}</Text>
            <FighterAvatar look={x.f.gorunum} size={96} ring={x.ring} />
            <Text style={[st.vsName, SLANT]} numberOfLines={2}>
              {upName(fname(x.f), x.f.uyruk)}
            </Text>
            <LeagueChip puan={x.puan} />
            <Text style={st.vsRec}>
              {x.f.rekor.g}-{x.f.rekor.m}-{x.f.rekor.b} · {L("GÜÇ")} {power(x.f)}
            </Text>
          </View>
        ))}
      </View>
      <Text style={[st.vsText, SLANT]}>VS</Text>
      <View style={st.stakes}>
        <Stake k={L("Kazanırsan")} v={`+${win}`} c={C.green} />
        <View style={st.stakeSep} />
        <Stake k={L("Kaybedersen")} v={`${loss}`} c={C.red} />
        <View style={st.stakeSep} />
        <Stake k={L("Giriş")} v="🎟️ 1" c={C.gold} />
      </View>
    </View>
  );
}
function Stake({ k, v, c }: { k: string; v: string; c: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={[st.stakeV, { color: c }]}>{v}</Text>
      <Text style={st.stakeK}>{k.toLocaleUpperCase(LOC)}</Text>
    </View>
  );
}

const MEDAL = ['#f2c14e', '#c9ced6', '#c07a45'];
/** Haftalık sıralama: ilk üç kürsüde, gerisi liste; sen listede yoksan altta sabit satır. */
export function Podium({ list, me, rank, onPick }: { list: ArenaPlayer[] | null; me: ArenaPlayer; rank: number | null; onPick?: (p: ArenaPlayer) => void }) {
  if (!list) return <ActivityIndicator color={C.gold} style={{ marginTop: 24 }} />;
  if (!list.length) return <Text style={st.empty}>{L("Bu hafta henüz kimse dövüşmedi. İlk sen ol!")}</Text>;
  const top = [list[1], list[0], list[2]];
  const inList = list.some((p) => p.uid === me.uid);
  return (
    <View>
      <View style={st.podium}>
        {top.map((p, j) => {
          if (!p) return <View key={j} style={{ flex: 1 }} />;
          const place = j === 1 ? 0 : j === 0 ? 1 : 2;
          const h = [118, 92, 76][place];
          return (
            <Pressable key={p.uid} style={st.podCol} onPress={() => onPick?.(p)}>
              {place === 0 ? <Icon name="crown" size={22} color={MEDAL[0]} /> : null}
              <FighterAvatar look={p.f.gorunum} size={place === 0 ? 70 : 56} ring={MEDAL[place]} />
              <Text style={[st.podName, p.uid === me.uid && { color: C.gold }]} numberOfLines={1}>
                {upName(p.f.soyad, p.f.uyruk)}
                {p.k ? <Text> <Icon name="check-decagram" size={14} color={C.gold} /></Text> : null}
              </Text>
              <LinearGradient colors={[MEDAL[place] + 'aa', MEDAL[place] + '18']} style={[st.podBlock, { height: h, borderColor: MEDAL[place] + '99' }]}>
                <Text style={[st.podNo, { color: MEDAL[place] }]}>{place + 1}</Text>
                <Text style={st.podHp}>{p.hp}</Text>
                <Text style={st.podHpK}>{L("PUAN")}</Text>
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
      <View style={st.lbCard}>
        {list.slice(3).map((p, i) => (
          <LbRow key={p.uid} no={i + 4} p={p} mine={p.uid === me.uid} onPick={onPick} />
        ))}
      </View>
      {!inList && me.hp > 0 ? (
        <View style={{ marginTop: 10 }}>
          <LbRow no={rank} p={me} mine />
        </View>
      ) : null}
    </View>
  );
}
function LbRow({ no, p, mine, onPick }: { no: number | null; p: ArenaPlayer; mine: boolean; onPick?: (p: ArenaPlayer) => void }) {
  const lig = leagueOf(p.puan);
  return (
    <Pressable onPress={() => onPick?.(p)} style={[st.lbRow, mine && st.lbMine]}>
      <Text style={st.lbNo}>{no ?? '—'}</Text>
      <FighterAvatar look={p.f.gorunum} size={34} ring={lig.renk} />
      <View style={{ flex: 1 }}>
        <Text style={[st.lbName, p.k && st.champName, mine && { color: C.gold }]} numberOfLines={1}>
          {upName(fname(p.f), p.f.uyruk)}
          {p.k ? <Text> <Icon name="check-decagram" size={14} color={C.gold} /></Text> : null}
          {mine ? ` · ${L("SEN")}` : ''}
        </Text>
        <Text style={[st.lbLig, { color: lig.renk }]}>{leagueName(lig)}</Text>
      </View>
      <Text style={st.lbHp}>{p.hp}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  /** Şampiyon Paketi / Kulüp sahiplerinin adı (Arena'da görünür) */
  champName: { color: '#f3c969' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  chipText: { fontFamily: F.bold, fontSize: 9.5, letterSpacing: 0.6 },
  hero: { borderRadius: 18, borderWidth: 1, padding: 16, overflow: 'hidden', marginBottom: 14 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  season: { color: C.dim, fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.4 },
  heroMe: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '55%' },
  heroMeName: { color: C.text, fontFamily: F.display, fontSize: 12 },
  heroMid: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroLeague: { fontFamily: F.display, fontSize: 15, letterSpacing: 1.5 },
  heroPuan: { color: '#fff', fontFamily: F.display, fontSize: 48, lineHeight: 54 },
  heroPuanLbl: { color: C.faint, fontFamily: F.semi, fontSize: 10, letterSpacing: 1.6 },
  barTrack: { height: 7, borderRadius: 4, backgroundColor: '#ffffff14', marginTop: 14, overflow: 'hidden' },
  barFill: { height: 7, borderRadius: 4 },
  barText: { color: C.dim, fontFamily: F.medium, fontSize: 11.5, marginTop: 6 },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tile: { flex: 1, backgroundColor: '#ffffff0a', borderWidth: 1, borderColor: '#ffffff12', borderRadius: 12, paddingVertical: 9, alignItems: 'center' },
  tileV: { color: C.text, fontFamily: F.display, fontSize: 20 },
  tileK: { color: C.faint, fontFamily: F.semi, fontSize: 9.5, letterSpacing: 1.2, marginTop: 1 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, marginBottom: 10 },
  sectionBar: { width: 4, height: 16, backgroundColor: C.red, borderRadius: 2 },
  sectionText: { color: C.text, fontFamily: F.display, fontSize: 14, letterSpacing: 1.4 },
  sectionLine: { flex: 1, height: 1, backgroundColor: C.border },
  defRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#ffffff0d' },
  defIcon: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  defName: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  defSub: { color: C.faint, fontFamily: F.body, fontSize: 11 },
  defP: { fontFamily: F.display, fontSize: 18 },
  opp: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 12, paddingLeft: 16, marginBottom: 10, overflow: 'hidden' },
  info: { position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  oppEdge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  oppName: { color: C.text, fontFamily: F.display, fontSize: 16 },
  oppSub: { color: C.dim, fontFamily: F.medium, fontSize: 11.5 },
  tag: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  tagText: { fontFamily: F.bold, fontSize: 9.5, letterSpacing: 0.8 },
  oppRight: { alignItems: 'center', gap: 2, minWidth: 54 },
  power: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#ffffff0c', borderWidth: 1, borderColor: '#ffffff1a', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  powerV: { color: C.gold, fontFamily: F.display, fontSize: 18, lineHeight: 21 },
  powerK: { color: C.faint, fontFamily: F.bold, fontSize: 8, letterSpacing: 1 },
  stake: { fontFamily: F.display, fontSize: 14 },
  vsWrap: { borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#ffffff1a', marginBottom: 14 },
  vsHalves: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  vsHalf: { flex: 1 },
  vsSlash: { position: 'absolute', top: -20, bottom: 78, left: '50%', width: 3, backgroundColor: C.gold, transform: [{ rotate: '12deg' }], opacity: 0.85 },
  vsRow: { flexDirection: 'row', paddingTop: 16, paddingHorizontal: 8 },
  vsSide: { flex: 1, alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  vsCorner: { fontFamily: F.bold, fontSize: 10, letterSpacing: 2 },
  vsName: { color: '#fff', fontFamily: F.display, fontSize: 16, textAlign: 'center' },
  vsRec: { color: C.dim, fontFamily: F.medium, fontSize: 11 },
  vsText: { position: 'absolute', alignSelf: 'center', top: 64, color: C.gold, fontFamily: F.display, fontSize: 34, textShadowColor: '#000', textShadowRadius: 8 },
  stakes: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingVertical: 12, backgroundColor: '#000000a0', borderTopWidth: 1, borderTopColor: '#ffffff14' },
  stakeSep: { width: 1, height: 28, backgroundColor: '#ffffff1c' },
  stakeV: { fontFamily: F.display, fontSize: 20 },
  stakeK: { color: C.faint, fontFamily: F.semi, fontSize: 9.5, letterSpacing: 1.1, marginTop: 1 },
  empty: { color: C.dim, fontFamily: F.body, fontSize: 13, textAlign: 'center', marginTop: 20 },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 6, marginBottom: 12 },
  podCol: { flex: 1, alignItems: 'center', gap: 5 },
  podName: { color: C.text, fontFamily: F.display, fontSize: 12.5, maxWidth: '100%' },
  podBlock: { width: '100%', borderTopLeftRadius: 10, borderTopRightRadius: 10, borderWidth: 1, borderBottomWidth: 0, alignItems: 'center', paddingTop: 6 },
  podNo: { fontFamily: F.display, fontSize: 26, lineHeight: 30 },
  podHp: { color: '#fff', fontFamily: F.display, fontSize: 15 },
  podHpK: { color: C.faint, fontFamily: F.bold, fontSize: 8, letterSpacing: 1 },
  lbCard: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 6 },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#ffffff0a' },
  lbMine: { backgroundColor: '#2a2210', borderRadius: 12, borderWidth: 1, borderColor: C.goldDeep },
  lbNo: { width: 26, color: C.dim, fontFamily: F.display, fontSize: 15, textAlign: 'center' },
  lbName: { color: C.text, fontFamily: F.display, fontSize: 13.5 },
  lbLig: { fontFamily: F.semi, fontSize: 10.5 },
  lbHp: { color: C.gold, fontFamily: F.display, fontSize: 17 },
});

/** Rakibin kuşandığı şort ve eldiven (kozmetik satışına göz kırpan küçük satır). */
export function OppGear({ kit }: { kit?: { sort?: string; eldiven?: string } }) {
  const sort = kit?.sort ? cosmeticById(kit.sort) : undefined;
  const eld = kit?.eldiven ? cosmeticById(kit.eldiven) : undefined;
  if (!sort && !eld) return null;
  return (
    <View style={gs.gear}>
      {eld ? (
        <View style={gs.gearItem}>
          <View style={[gs.swatch, { backgroundColor: eld.renk[0], borderColor: eld.renk[1] ?? eld.renk[0] }]} />
          <Text style={gs.gearT} numberOfLines={1}>{L("Eldiven: {0}", [eld.ad])}</Text>
        </View>
      ) : null}
      {sort ? (
        <View style={gs.gearItem}>
          <View style={[gs.swatch, { backgroundColor: sort.renk[0], borderColor: sort.renk[1] ?? sort.renk[0] }]} />
          <Text style={gs.gearT} numberOfLines={1}>{L("Şort: {0}", [sort.ad])}</Text>
        </View>
      ) : null}
      {PACK_STORE && [sort, eld].some((x) => x && (x.kaynak.tur === 'paket' || x.kaynak.tur === 'vitrin')) ? (
        <Text style={gs.shop}>{L("🛒 Bu eşyalar Dolap › Mağaza'da")}</Text>
      ) : null}
    </View>
  );
}

const gs = StyleSheet.create({
  shop: { width: '100%', color: C.gold, fontFamily: F.semi, fontSize: 11 },
  gear: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gearItem: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#ffffff0a', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, maxWidth: '100%' },
  swatch: { width: 14, height: 14, borderRadius: 4, borderWidth: 2 },
  gearT: { color: C.text, fontFamily: F.semi, fontSize: 12, flexShrink: 1 },
});
