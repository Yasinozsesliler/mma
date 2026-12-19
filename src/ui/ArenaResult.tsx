import type { ReactNode } from 'react';
// Online Arena maç sonu: kafeste sonuç sahnesi, puan ve lig ilerlemesi, maç istatistikleri, rakip kartı (aranızdaki
// geçmiş, rövanş), kazanılanlar ve maç analizi (kısa hali herkese, raunt raunt hali Şampiyon Paketi / Kulüp üyelerine).
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, G } from 'react-native-svg';
import { track } from '../analytics';
import { leagueOf, LEAGUES, weekPoints, type ArenaPlayer } from '../arena';
import { kitFromIds, playerKit, useCosmetics } from '../cosmetics';
import type { DreamFighter } from '../engine/dreamFight';
import { bestCounter, tacticEdge } from '../engine/fight';
import { TACTICS } from '../engine/narration';
import { STAT_LABELS, type Appearance, type FightMoment, type Stats, type Tactic } from '../engine/types';
import { L, LOC } from '../i18n';
import { MONETIZATION, openOffer, PURCHASES, useClub, usePremium } from '../monetization';
import { getPref, setPref } from '../prefs';
import { AdOffer } from './AdOffer';
import { leagueName, OppGear } from './ArenaParts';
import { ClubMark } from './ClubScreen';
import { Button, CageBg, Icon, Screen, SLANT, upName, type IconName } from './components';
import { flagOf } from './NewCareer';
import { Figure, HIP_H, POSES, type Kit, type PoseName } from './rig';
import { C, F } from './theme';

export type Sonuc = 'G' | 'M' | 'B';

/** Maç bitince dövüş motorundan alınan özet (oyuncu = p, rakip = o). */
export type ArenaStats = {
  /** Kafaya alınan hasar (0-100) */
  pHasar: number;
  oHasar: number;
  pGovde: number;
  oGovde: number;
  pBacak: number;
  oBacak: number;
  /** Yerdeki rakip sayısı: oKd = oyuncunun yere gönderdiği */
  pKd: number;
  oKd: number;
  pKondisyon: number;
  oKondisyon: number;
  /** Raunt raunt puan farkı (+ oyuncu kazandı) */
  rauntlar: number[];
  pTaktik: Tactic[];
  oTaktik: Tactic[];
  anlar: FightMoment[];
  maxRaunt: number;
};

const REF_LOOK: Appearance = { ten: 1, sac: 'kazik', sacRenk: 7, goz: 0, sakal: 'yok', yara: false, dovme: false };
const BLUE_CORNER: Kit = { shorts: '#1f4fbf', trim: '#ffffff', glove: '#1740a8' };
const REF_KIT: Kit = { shorts: '#15161a', trim: '#fff', glove: '#000', ref: true };

// ---- Aranızdaki geçmiş ve seri (cihazda) ----
const H2H = 'yol_arena_h2h';
const SERI = 'yol_arena_seri';
type H2hMap = Record<string, [number, number, number]>;
const readH2h = (): H2hMap => {
  try {
    return JSON.parse(getPref(H2H) || '{}') as H2hMap;
  } catch {
    return {};
  }
};
/** Maç sonucunu kaydeder; güncel aramızdaki geçmişi ve seriyi döndürür (bir kez çağrılır). */
export function recordArenaResult(uid: string, sonuc: Sonuc): { h2h: [number, number, number]; seri: number } {
  const m = readH2h();
  const cur = m[uid] ?? [0, 0, 0];
  const next: [number, number, number] = [cur[0] + (sonuc === 'G' ? 1 : 0), cur[1] + (sonuc === 'M' ? 1 : 0), cur[2] + (sonuc === 'B' ? 1 : 0)];
  m[uid] = next;
  const keys = Object.keys(m);
  if (keys.length > 300) delete m[keys[0]];
  setPref(H2H, JSON.stringify(m));
  const prev = Number(getPref(SERI) || 0) || 0;
  const seri = sonuc === 'G' ? (prev > 0 ? prev + 1 : 1) : sonuc === 'M' ? (prev < 0 ? prev - 1 : -1) : 0;
  setPref(SERI, String(seri));
  return { h2h: next, seri };
}

function Fig({ x, pose, look, kit, flip, op = 1 }: { x: number; pose: PoseName; look: Appearance; kit: Kit; flip?: boolean; op?: number }) {
  return (
    <G opacity={op} transform={`translate(${x} ${118 - HIP_H * 1.05}) scale(${flip ? -1.05 : 1.05} 1.05)`}>
      <Figure p={POSES[pose]} look={look} kit={kit} />
    </G>
  );
}

const fname = (f: DreamFighter) => upName(`${f.ad} ${f.soyad}`, f.uyruk);

/** 1. Sonuç sahnesi */
function Hero({ ben, rakip, sonuc, yontem, raunt, oKit }: { ben: DreamFighter; rakip: DreamFighter; sonuc: Sonuc; yontem: string; raunt: number; oKit: Kit }) {
  useCosmetics();
  const pKit = playerKit() as Kit;
  const BLUE = oKit;
  const win = sonuc === 'G';
  const draw = sonuc === 'B';
  const tone = win ? C.gold : draw ? C.dim : C.red;
  const w = win ? ben : rakip;
  return (
    <View style={hs.wrap}>
      <LinearGradient colors={[tone + '55', '#0c0b0a', '#040405']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <CageBg opacity={0.08} />
      <Text style={hs.org}>{L("ONLINE ARENA")}</Text>
      <Text style={[hs.title, SLANT, { textShadowColor: tone }]} numberOfLines={1} adjustsFontSizeToFit>
        {win ? L("KAZANDIN") : draw ? L("BERABERE") : L("KAYBETTİN")}
      </Text>
      <View style={hs.stage} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 200 125">
          <Ellipse cx={100} cy={119} rx={86} ry={6} fill="#000" opacity={0.5} />
          {draw ? (
            <>
              <Fig x={56} pose="stance" look={ben.gorunum} kit={pKit} />
              <Fig x={100} pose="refIdle" look={REF_LOOK} kit={REF_KIT} />
              <Fig x={144} pose="stance" look={rakip.gorunum} kit={BLUE} flip />
            </>
          ) : (
            <>
              <Fig x={152} pose="dejected" look={win ? rakip.gorunum : ben.gorunum} kit={win ? BLUE : pKit} flip op={0.55} />
              <Fig x={92} pose="refRaise" look={REF_LOOK} kit={REF_KIT} flip />
              <Fig x={64} pose="winHeld" look={w.gorunum} kit={win ? pKit : BLUE} />
            </>
          )}
        </Svg>
      </View>
      <View style={hs.band}>
        {!draw ? (
          <View style={[hs.tag, { backgroundColor: tone }]}>
            <Text style={hs.tagText}>{L("KAZANAN")}</Text>
          </View>
        ) : null}
        <View style={hs.nameRow}>
          <View style={[hs.flag, { borderLeftColor: win || draw ? C.red : C.blue }]}>
            <Text style={{ fontSize: 22 }}>{flagOf(w.uyruk) || '🏳️'}</Text>
          </View>
          <View style={hs.nameBox}>
            {w.lakap ? <Text style={hs.nick}>“{w.lakap.toLocaleUpperCase(LOC)}”</Text> : null}
            <Text style={hs.name} numberOfLines={1} adjustsFontSizeToFit>
              {draw ? `${upName(ben.soyad, ben.uyruk)} · ${upName(rakip.soyad, rakip.uyruk)}` : fname(w)}
            </Text>
          </View>
        </View>
        <Text style={[hs.method, { color: tone }]}>
          {yontem.toLocaleUpperCase(LOC)} · {L("R{0}", [raunt])}
        </Text>
      </View>
    </View>
  );
}

/** 2. Puan ve lig ilerlemesi */
function Progress({ eski, delta, rankOnce, rankSonra, seri }: { eski: number; delta: number | null; rankOnce: number | null; rankSonra: number | null; seri: number }) {
  const yeni = delta == null ? eski : Math.max(0, eski + delta);
  const lig = leagueOf(yeni);
  const ligOnce = leagueOf(eski);
  const next = LEAGUES.find((l) => l.min > yeni);
  const lo = lig.min;
  const hi = next?.min ?? lo + 200;
  const pctOf = (v: number) => Math.max(0, Math.min(1, (v - lo) / Math.max(1, hi - lo)));
  const up = lig.min > ligOnce.min;
  const down = lig.min < ligOnce.min;
  return (
    <View style={ps.card}>
      <View style={ps.row}>
        <View>
          <Text style={ps.label}>{L("ARENA PUANI")}</Text>
          {delta == null ? (
            <ActivityIndicator color={C.gold} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
          ) : (
            <Text style={[ps.big, SLANT]}>
              {eski.toLocaleString(LOC)} <Text style={{ color: C.dim }}>→</Text> {yeni.toLocaleString(LOC)}
            </Text>
          )}
        </View>
        {delta != null ? (
          <Text style={[ps.delta, { color: delta >= 0 ? C.green : C.red }]}>
            {delta >= 0 ? '+' : ''}
            {delta}
          </Text>
        ) : null}
      </View>
      <View style={ps.bar}>
        <View style={[ps.fillOld, { width: `${pctOf(Math.min(eski, yeni)) * 100}%`, backgroundColor: lig.renk + '88' }]} />
        <View style={[ps.fill, { left: `${pctOf(Math.min(eski, yeni)) * 100}%`, width: `${Math.abs(pctOf(yeni) - pctOf(eski)) * 100}%`, backgroundColor: (delta ?? 0) >= 0 ? C.green : C.red }]} />
      </View>
      <View style={ps.row}>
        <Text style={[ps.lig, { color: lig.renk }]}>{leagueName(lig)}</Text>
        <Text style={ps.sub}>{next ? L("{0}: {1} puan kaldı", [leagueName(next), next.min - yeni]) : L("En üst lig")}</Text>
      </View>
      {up ? <Text style={[ps.event, { color: lig.renk }]}>{L("⬆ Lig atladın: {0}!", [leagueName(lig)])}</Text> : null}
      {down ? <Text style={[ps.event, { color: C.red }]}>{L("⬇ Bir alt lige düştün: {0}. Bir galibiyet seni geri taşır.", [leagueName(lig)])}</Text> : null}
      <View style={ps.chips}>
        {rankSonra != null ? (
          <View style={ps.chip}>
            <Icon name="podium" size={14} color={C.gold} />
            <Text style={ps.chipT}>
              {L("Haftalık sıra #{0}", [rankSonra])}
              {rankOnce != null && rankOnce !== rankSonra ? (
                <Text style={{ color: rankSonra < rankOnce ? C.green : C.red }}>
                  {'  '}
                  {rankSonra < rankOnce ? '▲' : '▼'}
                  {Math.abs(rankOnce - rankSonra)}
                </Text>
              ) : null}
            </Text>
          </View>
        ) : null}
        {seri >= 2 ? (
          <View style={ps.chip}>
            <Text style={ps.chipT}>{L("🔥 {0} maçtır yenilmiyorsun", [seri])}</Text>
          </View>
        ) : seri <= -2 ? (
          <View style={ps.chip}>
            <Text style={ps.chipT}>{L("{0} maç üst üste kayıp. Planını değiştir.", [-seri])}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** 3. Maç istatistikleri: iki taraf yan yana çubuklarla */
function StatRow({ label, a, b, fmt = (v: number) => String(Math.round(v)) }: { label: string; a: number; b: number; fmt?: (v: number) => string }) {
  const sum = Math.max(1, a + b);
  const aWin = a > b;
  const bWin = b > a;
  return (
    <View style={ss.row}>
      <View style={ss.head}>
        <Text style={[ss.val, aWin && { color: C.text }]}>{fmt(a)}</Text>
        <Text style={ss.label}>{label}</Text>
        <Text style={[ss.val, bWin && { color: C.text }]}>{fmt(b)}</Text>
      </View>
      <View style={ss.bars}>
        <View style={[ss.barL, { flex: a / sum, backgroundColor: aWin ? C.red : C.red + '66' }]} />
        <View style={[ss.barR, { flex: b / sum, backgroundColor: bWin ? C.blue : C.blue + '66' }]} />
      </View>
    </View>
  );
}

function FightStats({ st, ben, rakip }: { st: ArenaStats; ben: DreamFighter; rakip: DreamFighter }) {
  const won = st.rauntlar.filter((d) => d > 0).length;
  const lost = st.rauntlar.filter((d) => d < 0).length;
  const tacticScore = (mine: Tactic[], opp: Tactic[]) => mine.reduce((a, t, i) => a + (opp[i] ? Math.max(0, tacticEdge(t, opp[i])) * 100 : 0), 0);
  return (
    <View style={ss.card}>
      <View style={ss.names}>
        <Text style={[ss.nm, { color: C.red }]} numberOfLines={1}>
          {upName(ben.soyad, ben.uyruk)}
        </Text>
        <Text style={ss.kicker}>{L("MAÇ İSTATİSTİKLERİ")}</Text>
        <Text style={[ss.nm, { color: C.blue, textAlign: 'right' }]} numberOfLines={1}>
          {upName(rakip.soyad, rakip.uyruk)}
        </Text>
      </View>
      <StatRow label={L("Kafaya hasar")} a={st.oHasar} b={st.pHasar} />
      <StatRow label={L("Gövdeye hasar")} a={st.oGovde} b={st.pGovde} />
      <StatRow label={L("Bacağa hasar")} a={st.oBacak} b={st.pBacak} />
      <StatRow label={L("Yere gönderme")} a={st.oKd} b={st.pKd} />
      <StatRow label={L("Kalan kondisyon")} a={st.pKondisyon} b={st.oKondisyon} fmt={(v) => `%${Math.round(v)}`} />
      <StatRow label={L("Taktik üstünlüğü")} a={tacticScore(st.pTaktik, st.oTaktik)} b={tacticScore(st.oTaktik, st.pTaktik)} />
      {st.rauntlar.length ? (
        <>
          <Text style={ss.sub}>{L("Raunt raunt · {0} kazandın, {1} kaybettin", [won, lost])}</Text>
          <View style={ss.rounds}>
            {st.rauntlar.map((d, i) => (
              <View key={i} style={[ss.rnd, { borderColor: d > 0 ? C.red : d < 0 ? C.blue : C.border }]}>
                <Text style={ss.rndN}>R{i + 1}</Text>
                <Text style={[ss.rndV, { color: d > 0 ? C.red : d < 0 ? C.blue : C.dim }]}>{d > 0 ? '10-9' : d < 0 ? '9-10' : '10-10'}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** 5. Rakip kartı */
function Opponent({ r, h2h, sonuc, onRematch }: { r: ArenaPlayer; h2h: [number, number, number]; sonuc: Sonuc; onRematch?: () => void }) {
  const lig = leagueOf(r.puan);
  return (
    <View style={os.card}>
      <View style={os.row}>
        <Text style={{ fontSize: 26 }}>{flagOf(r.f.uyruk) || '🏳️'}</Text>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={os.name} numberOfLines={1}>
              {fname(r.f)}
            </Text>
            {r.k ? <ClubMark size={14} /> : null}
          </View>
          <Text style={os.meta}>
            <Text style={{ color: lig.renk }}>{leagueName(lig)}</Text> · {r.puan.toLocaleString(LOC)} {L("puan")} · {r.g}-{r.m}
          </Text>
        </View>
      </View>
      <OppGear kit={r.kit} />
      <View style={os.h2h}>
        <Text style={os.h2hLabel}>{L("ARANIZDAKİ GEÇMİŞ")}</Text>
        <Text style={os.h2hVal}>
          <Text style={{ color: C.green }}>{h2h[0]}</Text>
          {' - '}
          <Text style={{ color: C.red }}>{h2h[1]}</Text>
          {h2h[2] ? <Text style={{ color: C.dim }}> - {h2h[2]}</Text> : null}
        </Text>
      </View>
      {sonuc !== 'G' && onRematch ? (
        <AdOffer yer="arena_sonuc_rovans" icon="sword-cross" title={L("Rövanş: biletsiz tekrar dövüş")} desc={L("Reklam izle, aynı rakiple puanlı bir maç daha yap.")} onReward={onRematch} />
      ) : null}
    </View>
  );
}

/** 6. Kazanılanlar */
function Rewards({ sonuc, delta, deneme, kalan, etiket }: { sonuc: Sonuc; delta: number | null; deneme: boolean; kalan: number; etiket?: string }) {
  const items: { icon: IconName; t: string; c: string }[] = deneme
    ? [{ icon: 'flask-outline', t: etiket ?? L("Deneme maçı · puan değişmedi"), c: C.dim }]
    : [
        { icon: 'trophy-outline', t: delta == null ? '…' : L("{0}{1} Arena puanı", [delta >= 0 ? '+' : '', delta]), c: (delta ?? 0) >= 0 ? C.green : C.red },
        { icon: 'calendar-star', t: L("+{0} haftalık sezon puanı", [weekPoints(sonuc)]), c: C.gold },
      ];
  items.push({ icon: 'ticket-confirmation', t: L("{0} bilet kaldı", [kalan]), c: C.text });
  return (
    <View style={rs.card}>
      <Text style={rs.kicker}>{L("BU MAÇTAN")}</Text>
      <View style={rs.row}>
        {items.map((x, i) => (
          <View key={i} style={rs.item}>
            <Icon name={x.icon} size={18} color={x.c} />
            <Text style={[rs.t, { color: x.c }]}>{x.t}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---- 8. Maç analizi ----
const ADVICE: Record<keyof Stats, Tactic> = { vurus: 'takedown', hiz: 'clinch', gures: 'mesafe', yer: 'mesafe', kondisyon: 'kontra', cene: 'takedown', iq: 'kontra' };

function shortAnalysis(st: ArenaStats, ben: DreamFighter, rakip: DreamFighter, sonuc: Sonuc): string {
  const keys = (Object.keys(STAT_LABELS) as (keyof Stats)[]).filter((k) => typeof ben.stats[k] === 'number' && typeof rakip.stats[k] === 'number');
  if (sonuc === 'G') {
    const best = keys.reduce((a, k) => (ben.stats[k] - rakip.stats[k] > ben.stats[a] - rakip.stats[a] ? k : a), keys[0]);
    if (st.oKd > 0) return L("Rakibini {0} kez yere gönderdin; maçı vuruşların kazandırdı.", [st.oKd]);
    return L("{0} üstünlüğün fark yarattı (+{1}). Bu planla devam et.", [STAT_LABELS[best], Math.round(ben.stats[best] - rakip.stats[best])]);
  }
  const worst = keys.reduce((a, k) => (rakip.stats[k] - ben.stats[k] > rakip.stats[a] - ben.stats[a] ? k : a), keys[0]);
  const gap = Math.round(rakip.stats[worst] - ben.stats[worst]);
  const plan = ADVICE[worst] ?? 'kontra';
  if (gap <= 0) return L("Güçler denkti; maçı taktik seçimleri belirledi. Rakibin taktiklerini okumaya çalış.");
  return L("Rakibin {0} gücü senden {1} puan yüksekti. Ona karşı “{2}” planı şansını artırırdı.", [STAT_LABELS[worst], gap, TACTICS[plan].ad]);
}

function Analysis({ st, ben, rakip, sonuc }: { st: ArenaStats; ben: DreamFighter; rakip: DreamFighter; sonuc: Sonuc }) {
  const premium = usePremium();
  const club = useClub();
  const open = premium || club;
  const canSell = MONETIZATION && PURCHASES;
  return (
    <View style={as.card}>
      <View style={as.head}>
        <Icon name="chart-timeline-variant" size={18} color={C.gold} />
        <Text style={as.kicker}>{sonuc === 'G' ? L("NEDEN KAZANDIN") : L("NEDEN KAYBETTİN")}</Text>
      </View>
      <Text style={as.text}>{shortAnalysis(st, ben, rakip, sonuc)}</Text>
      {open ? (
        <View style={{ gap: 6, marginTop: 8 }}>
          <Text style={as.sub}>{L("👑 RAUNT RAUNT ANALİZ")}</Text>
          {st.pTaktik.map((t, i) => {
            const o = st.oTaktik[i];
            const d = st.rauntlar[i] ?? 0;
            const counter = o ? bestCounter(o) : null;
            return (
              <View key={i} style={as.rnd}>
                <Text style={[as.rndN, { color: d > 0 ? C.green : d < 0 ? C.red : C.dim }]}>R{i + 1}</Text>
                <Text style={as.rndT}>
                  {L("Sen: {0} · Rakip: {1}", [TACTICS[t].ad, o ? TACTICS[o].ad : '—'])}
                  {d < 0 && counter && counter !== t ? <Text style={{ color: C.gold }}>{'\n'}{L("“{0}” seçseydin üstün olurdun.", [TACTICS[counter].ad])}</Text> : null}
                </Text>
              </View>
            );
          })}
          {st.anlar.slice(0, 3).map((m, i) => (
            <Text key={`a${i}`} style={as.moment}>
              {m.ikon} {L("R{0}", [m.r])} · {m.metin}
            </Text>
          ))}
        </View>
      ) : canSell ? (
        <Pressable
          onPress={() => {
            track('spot_tap', { yer: 'arena_analiz' });
            openOffer('analiz', true);
          }}
          style={({ pressed }) => [as.lock, pressed && { opacity: 0.8 }]}
        >
          <Icon name="lock" size={14} color={C.gold} />
          <Text style={as.lockT}>{L("Raunt raunt analiz, rakibin taktikleri ve kilit anlar · Şampiyon Paketi ›")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ArenaResult({
  ben,
  rakip,
  eskiPuan,
  sonuc,
  yontem,
  raunt,
  delta,
  deneme,
  st,
  rankOnce,
  rankSonra,
  h2h,
  seri,
  kalan,
  msg,
  onAgain,
  onBack,
  onRematch,
  etiket,
  againLabel,
  extra,
}: {
  ben: DreamFighter;
  rakip: ArenaPlayer;
  eskiPuan: number;
  sonuc: Sonuc;
  yontem: string;
  raunt: number;
  delta: number | null;
  deneme: boolean;
  st: ArenaStats | null;
  rankOnce: number | null;
  rankSonra: number | null;
  h2h: [number, number, number];
  seri: number;
  kalan: number;
  msg: string;
  onAgain: () => void;
  onBack: () => void;
  onRematch?: () => void;
  /** Puansız maçlarda (deneme, dostluk, turnuva) "bu maçtan" satırı */
  etiket?: string;
  againLabel?: string;
  extra?: ReactNode;
}) {
  return (
    <Screen
      footer={
        <View style={{ gap: 8 }}>
          <Button label={againLabel ?? L("Yeni rakip bul")} icon="sword-cross" tone="red" onPress={onAgain} />
          <Button label={L("Arena'ya dön")} icon="arrow-left" tone="ghost" onPress={onBack} />
        </View>
      }
    >
      <Hero ben={ben} rakip={rakip.f} sonuc={sonuc} yontem={yontem} raunt={raunt} oKit={(kitFromIds(rakip.kit, BLUE_CORNER) as Kit | null) ?? BLUE_CORNER} />
      {msg ? <Text style={ps.msg}>{msg}</Text> : null}
      {extra}
      {deneme ? null : <Progress eski={eskiPuan} delta={delta} rankOnce={rankOnce} rankSonra={rankSonra} seri={seri} />}
      {st ? <FightStats st={st} ben={ben} rakip={rakip.f} /> : null}
      {st ? <Analysis st={st} ben={ben} rakip={rakip.f} sonuc={sonuc} /> : null}
      <Opponent r={rakip} h2h={h2h} sonuc={sonuc} onRematch={onRematch} />
      <Rewards sonuc={sonuc} delta={delta} deneme={deneme} kalan={kalan} etiket={etiket} />
    </Screen>
  );
}

const hs = StyleSheet.create({
  wrap: { height: 400, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#2a2d34', marginBottom: 12 },
  org: { position: 'absolute', top: 10, left: 0, right: 0, textAlign: 'center', color: C.dim, fontFamily: F.black, fontSize: 10, letterSpacing: 2 },
  title: { marginTop: 22, textAlign: 'center', color: '#fff', fontFamily: F.display, fontSize: 46, lineHeight: 52, letterSpacing: 2, textShadowRadius: 18, paddingHorizontal: 12 },
  stage: { position: 'absolute', left: 0, right: 0, top: 70, height: 220 },
  band: { position: 'absolute', left: 10, right: 10, bottom: 12 },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { color: '#1f1605', fontFamily: F.black, fontSize: 10, letterSpacing: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'stretch' },
  flag: { width: 48, backgroundColor: 'rgba(8,9,12,0.94)', borderLeftWidth: 4, alignItems: 'center', justifyContent: 'center' },
  nameBox: { flex: 1, backgroundColor: 'rgba(28,30,36,0.95)', paddingHorizontal: 12, paddingVertical: 5, justifyContent: 'center' },
  nick: { color: C.gold, fontFamily: F.displayMed, fontSize: 12.5 },
  name: { color: '#fff', fontFamily: F.display, fontSize: 24, lineHeight: 28, letterSpacing: 0.5 },
  method: { marginTop: 6, fontFamily: F.display, fontSize: 15, letterSpacing: 1 },
});
const ps = StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 14, marginBottom: 10, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 1.5 },
  big: { color: C.text, fontFamily: F.display, fontSize: 24 },
  delta: { fontFamily: F.display, fontSize: 30 },
  bar: { height: 10, borderRadius: 5, backgroundColor: '#ffffff12', overflow: 'hidden', flexDirection: 'row' },
  fillOld: { height: '100%' },
  fill: { position: 'absolute', top: 0, bottom: 0 },
  lig: { fontFamily: F.display, fontSize: 15, letterSpacing: 0.5 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12 },
  event: { fontFamily: F.bold, fontSize: 13.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ffffff0d', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  chipT: { color: C.text, fontFamily: F.semi, fontSize: 12 },
  msg: { color: C.gold, fontFamily: F.semi, fontSize: 13, lineHeight: 19, marginBottom: 8 },
});
const ss = StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 14, marginBottom: 10, gap: 10 },
  names: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nm: { flex: 1, fontFamily: F.display, fontSize: 13 },
  kicker: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 1.3 },
  row: { gap: 4 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  val: { width: 48, color: C.dim, fontFamily: F.display, fontSize: 15, textAlign: 'center' },
  label: { flex: 1, color: C.dim, fontFamily: F.semi, fontSize: 12, textAlign: 'center' },
  bars: { flexDirection: 'row', height: 6, gap: 3 },
  barL: { borderRadius: 3, minWidth: 3 },
  barR: { borderRadius: 3, minWidth: 3 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12, marginTop: 2 },
  rounds: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  rnd: { borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, alignItems: 'center' },
  rndN: { color: C.faint, fontFamily: F.bold, fontSize: 10 },
  rndV: { fontFamily: F.display, fontSize: 14 },
});
const os = StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 14, marginBottom: 10, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { color: C.text, fontFamily: F.display, fontSize: 16, flexShrink: 1 },
  meta: { color: C.dim, fontFamily: F.semi, fontSize: 12, marginTop: 2 },
  h2h: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#ffffff0a', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  h2hLabel: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 1.3 },
  h2hVal: { color: C.text, fontFamily: F.display, fontSize: 18 },
});
const rs = StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 14, marginBottom: 10, gap: 8 },
  kicker: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 1.3 },
  row: { gap: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  t: { fontFamily: F.semi, fontSize: 13.5 },
});
const as = StyleSheet.create({
  card: { backgroundColor: '#14110a', borderWidth: 1, borderColor: C.goldDeep + '88', borderRadius: 14, padding: 14, marginBottom: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  kicker: { color: C.gold, fontFamily: F.display, fontSize: 12, letterSpacing: 1.3 },
  text: { color: C.text, fontFamily: F.body, fontSize: 13.5, lineHeight: 20 },
  sub: { color: C.gold, fontFamily: F.bold, fontSize: 11.5, letterSpacing: 1 },
  rnd: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  rndN: { width: 26, fontFamily: F.display, fontSize: 14 },
  rndT: { flex: 1, color: C.dim, fontFamily: F.semi, fontSize: 12.5, lineHeight: 18 },
  moment: { color: C.text, fontFamily: F.body, fontSize: 12.5, lineHeight: 18 },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, borderWidth: 1, borderColor: C.goldDeep, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9 },
  lockT: { flex: 1, color: C.gold, fontFamily: F.semi, fontSize: 12.5 },
});
