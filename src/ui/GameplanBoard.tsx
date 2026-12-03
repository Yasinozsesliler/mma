// Oyun planı ekranı: rakip keşif raporu, strateji kurucu (ayakta / klinç / yer), etki radarı, hoca notu ve uyum çubuğu.
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { riskLabel, strategyRisk, AXES, AXIS_AD, gameplanNote, gameplanSync, LAYER_INFO, LAYERS, radarValues, scoutSides, setPrimary, setStyle, strategyOf, STYLES, type Layer } from '../engine/gameplan';
import { HABITS } from '../engine/habits';
import { simHeadline, simulatePlan } from '../engine/fightSim';
import { claimScout } from '../engine/rewards';
import { STAT_LABELS, type GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { AdOffer } from './AdOffer';
import { AvatarHD } from './avatarHD';
import { BodyMap, bodyMarks } from './BodyMap';
import { CoverImage } from './CoverImage';
import { Icon, type IconName } from './components';
import { C, F } from './theme';

type Act = (fn: (s: GameState) => void) => void;

const GOLD = '#d9a441';
const LINE = '#5a4626';
const TILE = ['#3a2f22', '#241d15'] as const;
const BEIGE = '#e8d9bd';

export function Radar({ s, size }: { s: GameState; size: number }) {
  const { base, boost } = radarValues(s);
  const c = size / 2;
  const R = size * 0.3;
  const pt = (i: number, v: number) => {
    const a = (-90 + (360 / AXES.length) * i) * (Math.PI / 180);
    return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v];
  };
  const poly = (f: (i: number) => number) => AXES.map((_, i) => pt(i, f(i)).join(',')).join(' ');
  const b = (i: number) => Math.min(1, base[AXES[i]] / 100);
  const n = (i: number) => Math.min(1.15, (base[AXES[i]] * (1 + boost[AXES[i]] / 100)) / 100);
  return (
    <Svg width={size} height={size}>
      {[0.33, 0.66, 1].map((r) => (
        <Polygon key={r} points={poly(() => r)} fill="none" stroke={LINE} strokeWidth={1} />
      ))}
      {AXES.map((_, i) => {
        const [x, y] = pt(i, 1);
        return <Line key={i} x1={c} y1={c} x2={x} y2={y} stroke={LINE} strokeWidth={1} />;
      })}
      <Polygon points={poly(b)} fill="rgba(160,160,170,0.18)" stroke="#8a8f99" strokeWidth={1} strokeDasharray="3 3" />
      <Polygon points={poly(n)} fill="rgba(217,164,65,0.45)" stroke={GOLD} strokeWidth={2} />
      {AXES.map((_, i) => {
        const [x, y] = pt(i, n(i));
        return <Circle key={i} cx={x} cy={y} r={3.2} fill="#ffd27a" />;
      })}
      {AXES.map((a, i) => {
        const [x, y] = pt(i, 1.32);
        const words = AXIS_AD[a]().split(' ');
        const d = Math.round(boost[a]);
        return (
          <G key={a}>
            {words.map((w, j) => (
              <SvgText key={j} x={x} y={y + (j - words.length / 2) * 11 + 3} fill="#d8cfbf" fontSize={9.5} fontFamily={F.semi} textAnchor="middle">
                {w}
              </SvgText>
            ))}
            {d ? (
              <SvgText x={x} y={y + (words.length / 2) * 11 + 4} fill={d > 0 ? '#5ccf8a' : '#ff6b6b'} fontSize={10} fontFamily={F.bold} textAnchor="middle">
                {d > 0 ? `+%${d}` : `-%${-d}`}
              </SvgText>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );
}

/** Yarım daire risk göstergesi. */
function RiskGauge({ v, size }: { v: number; size: number }) {
  const r = size * 0.4;
  const cx = size / 2;
  const cy = size * 0.52;
  const arc = (a0: number, a1: number) => {
    const p = (a: number) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const end = Math.PI + (Math.PI * v) / 100;
  const renk = v >= 60 ? '#e0393e' : v >= 35 ? '#f0a030' : '#4fc37a';
  const [nx, ny] = [cx + Math.cos(end) * r, cy + Math.sin(end) * r];
  return (
    <Svg width={size} height={size * 0.62}>
      <Path d={arc(Math.PI, 2 * Math.PI - 0.001)} stroke="#3a3a3e" strokeWidth={10} fill="none" strokeLinecap="round" />
      <Path d={arc(Math.PI, Math.max(Math.PI + 0.01, end))} stroke={renk} strokeWidth={10} fill="none" strokeLinecap="round" />
      <Line x1={cx + Math.cos(end) * (r - 9)} y1={cy + Math.sin(end) * (r - 9)} x2={nx + Math.cos(end) * 8} y2={ny + Math.sin(end) * 8} stroke="#fff" strokeWidth={2.5} />
      <SvgText x={cx} y={cy - 2} fill="#fff" fontSize={size * 0.17} fontFamily={F.display} textAnchor="middle">
        {`%${v}`}
      </SvgText>
    </Svg>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <Text style={st.sec}>{children}</Text>;
}

export function GameplanBoard({ s, act }: { s: GameState; act?: Act }) {
  const k = s.pending.kamp!;
  const o = s.pending.rakip!;
  const st0 = strategyOf(s);
  const sides = scoutSides(o);
  const sync = gameplanSync(s);
  const { boost } = radarValues(s);
  const top = (Object.entries(boost) as [keyof typeof boost, number][]).sort((a, b) => b[1] - a[1]).slice(0, 2);
  const acik = !!k.kesif;
  const huylar = o.huylar ?? [];
  const bilinen = (h: (typeof huylar)[number]) => acik || (o.huyBilinen ?? []).includes(h);
  const edit = !!act;
  const risk = strategyRisk(s);
  const marks = bodyMarks(s);
  const [tur, setTur] = useState(0);
  const key = `${st0.ana}|${st0.ayakta}|${st0.klinc}|${st0.yer}|${s.sakatliklar.length}|${tur}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => simulatePlan(s, 30), [key]);

  return (
    <LinearGradient colors={['rgba(30,25,19,0.97)', 'rgba(14,12,10,0.98)']} style={st.panel}>
      <LinearGradient colors={['#2c241a', '#17130e']} style={st.head}>
        <Text style={st.headT}>{L("OYUN PLANI")}</Text>
      </LinearGradient>

      {/* Rakip: keşif raporu */}
      <View style={st.box}>
        <SectionTitle>{L("RAKİP: KEŞİF RAPORU")}</SectionTitle>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ alignItems: 'center', width: 112 }}>
            <LinearGradient colors={['#1d2a33', '#0c1116']} style={st.photo}>
              <AvatarHD look={o.gorunum} size={110} ring="transparent" bg="#152029" frame="kare" />
            </LinearGradient>
            <Text style={st.oppName} numberOfLines={2}>
              {L("RAKİP: {0}", [o.lakap ? `${o.ad} '${o.lakap}' ${o.soyad}` : `${o.ad} ${o.soyad}`])}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[st.grp, { color: C.green }]}>{L("GÜÇLÜ YANLAR")}</Text>
            {sides.guclu.map((x) => (
              <View key={x.k} style={st.kv}>
                <Text style={st.k}>{STAT_LABELS[x.k]}</Text>
                <Text style={[st.v, { color: C.green }]}>{x.seviye}</Text>
              </View>
            ))}
            <Text style={[st.grp, { color: C.red, marginTop: 4 }]}>{L("ZAYIF YANLAR")}</Text>
            {sides.zayif.map((x, i) => (
              <View key={x.k} style={st.kv}>
                <Text style={st.k}>{acik || i === 0 ? STAT_LABELS[x.k] : '???'}</Text>
                <Text style={[st.v, { color: '#f07a4a' }]}>{acik || i === 0 ? x.seviye : '???'}</Text>
              </View>
            ))}
            <Text style={[st.grp, { color: C.green, marginTop: 4 }]}>{L("EĞİLİMLER")}</Text>
            {huylar.map((h) => (
              <Text key={h} style={st.k}>
                {bilinen(h) ? HABITS[h].ad() : '???'}
              </Text>
            ))}
          </View>
        </View>
        {!acik && edit ? <AdOffer icon="file-search" title={L("Raporun tamamını aç")} desc={L("Tüm zaafları ve eğilimleri gör.")} onReward={() => act?.(claimScout)} /> : null}
      </View>

      {/* Fiziksel durum ve risk analizi */}
      <View style={st.box}>
        <SectionTitle>{L("FİZİKSEL DURUM VE RİSK ANALİZİ")}</SectionTitle>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ flex: 1, gap: 10 }}>
            {marks.length ? (
              marks.map((m) => (
                <View key={m.ust}>
                  <Text style={st.k}>{m.ust}</Text>
                  <Text style={[st.v, { color: m.renk }]}>{`%${m.pct} ${m.alt}`}</Text>
                </View>
              ))
            ) : (
              <Text style={[st.v, { color: C.green }]}>{L("Sakatlık yok")}</Text>
            )}
          </View>
          <BodyMap marks={marks} w={58} />
          <View style={{ alignItems: 'center', width: 132 }}>
            <Text style={st.gaugeT}>{L("STRATEJİ RİSKİ")}</Text>
            <RiskGauge v={risk} size={128} />
            <Text style={[st.gaugeL, { color: risk >= 60 ? '#ff5a5a' : risk >= 35 ? '#f0a030' : C.green }]}>{riskLabel(risk)}</Text>
            <Text style={st.gaugeS}>[{LAYER_INFO[st0.ana].agirlik()}]</Text>
          </View>
        </View>
        {risk >= 60 ? <Text style={st.warn}>{L("Bu planla sakat bölgen maçta daha çok zorlanır (sakatlık cezası +2).")}</Text> : null}
      </View>

      {/* Strateji kurucu */}
      <View style={st.box}>
        <SectionTitle>{L("STRATEJİ KURUCU")}</SectionTitle>
        <View style={st.selRow}>
          <View style={{ flex: 1 }}>
            <Text style={st.selK}>{L("SEÇİLİ STRATEJİ")}</Text>
            <Text style={st.selV}>[{LAYER_INFO[st0.ana].agirlik()}]</Text>
          </View>
          {LAYERS.map((l) => (
            <Pressable key={l} disabled={!edit} onPress={() => act?.((x) => setPrimary(x, l))} style={[st.selChip, st0.ana === l && st.selChipOn]}>
              <Icon name={LAYER_INFO[l].icon as IconName} size={22} color={st0.ana === l ? '#2a2015' : BEIGE} />
            </Pressable>
          ))}
        </View>
        {LAYERS.map((l: Layer) => (
          <View key={l} style={{ gap: 5 }}>
            <Text style={st.layerT}>{LAYER_INFO[l].ad()}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {STYLES[l].map((x) => {
                const on = st0[l] === x.plan;
                return (
                  <Pressable key={x.plan} disabled={!edit} onPress={() => act?.((g) => setStyle(g, l, x.plan))} style={{ flex: 1 }}>
                    <LinearGradient colors={on ? ['#5a4321', '#33260f'] : TILE} style={[st.tile, on && st.tileOn]}>
                      {on ? (
                        <View style={st.check}>
                          <Icon name="check-bold" size={12} color={C.green} />
                        </View>
                      ) : null}
                      <Icon name={x.icon as IconName} size={30} color={on ? '#f3e2bf' : '#cbb994'} />
                      <Text style={[st.tileT, on && { color: '#fff' }]} numberOfLines={2}>
                        [{x.ad()}]
                      </Text>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        <View style={st.sync}>
          <LinearGradient colors={['#f2c46a', '#b9832b']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[st.syncFill, { width: `${sync}%` }]} />
          <Text style={st.syncT}>{L("OYUN PLANI UYUMU: %{0}", [sync])}</Text>
        </View>
      </View>

      {/* Etki ve hoca notu */}
      <View style={st.box}>
        <SectionTitle>{L("ETKİ, SİMÜLASYON VE HOCA NOTU")}</SectionTitle>
        <View style={st.inner}>
          <Text style={st.innerT}>{L("ETKİ ÖNİZLEMESİ")}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Radar s={s} size={230} />
            <View style={{ flex: 1, gap: 6 }}>
              {top.map(([a, v]) => (
                <View key={a}>
                  <Text style={st.boostV}>+%{Math.round(v)}</Text>
                  <Text style={st.boostK}>{AXIS_AD[a]()}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={st.inner}>
          <Text style={st.innerT}>{L("DÖVÜŞ SİMÜLASYONU ÖNİZLEMESİ")}</Text>
          <View style={st.simImg}>
            <CoverImage source={require('../../assets/art/arena_t2.jpg')} iw={900} ih={300} />
            <LinearGradient colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} />
            <View style={st.simFaces}>
              <View style={[st.glow, { shadowColor: '#4fc37a', borderColor: '#4fc37a' }]}>
                <AvatarHD look={s.fighter.gorunum} size={70} ring="transparent" bg="transparent" frame="kare" />
              </View>
              <Text style={st.simVs}>VS</Text>
              <View style={[st.glow, { shadowColor: '#e0393e', borderColor: '#e0393e' }]}>
                <AvatarHD look={o.gorunum} size={70} ring="transparent" bg="transparent" frame="kare" />
              </View>
            </View>
          </View>
          <Text style={st.simK}>{L("SİMÜLASYON SONUCU")}</Text>
          <Text style={[st.simV, { color: sim.kontrol >= 45 ? '#5ccf8a' : '#f0a030' }]}>{simHeadline(sim)}</Text>
          <Text style={st.simS}>{L("{0} simülasyon · galibiyet %{1} · KO %{2} · submission %{3} · karar %{4}", [sim.n, sim.galibiyet, sim.ko, sim.sub, sim.karar])}</Text>
          <Pressable onPress={() => setTur(tur + 1)} style={st.simBtn}>
            <Icon name="refresh" size={13} color={GOLD} />
            <Text style={st.simBtnT}>{L("Yeniden simüle et")}</Text>
          </Pressable>
        </View>
        <View style={st.inner}>
          <Text style={st.innerT}>{L("HOCANIN NOTU")}</Text>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={st.coach}>
              <Icon name="whistle" size={22} color={GOLD} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.note}>{gameplanNote(s)}</Text>
              <Text style={st.coachName}>— {s.takim.antrenor.toLocaleUpperCase(LOC)}</Text>
            </View>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

const st = StyleSheet.create({
  panel: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: LINE,
    padding: 8,
    gap: 8,
  },
  head: {
    marginHorizontal: -8,
    marginTop: -8,
    paddingVertical: 9,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomWidth: 1,
    borderBottomColor: GOLD,
    alignItems: 'center',
  },
  headT: {
    color: '#f3e8d2',
    fontFamily: F.display,
    fontSize: 20,
    letterSpacing: 1,
  },
  box: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 6,
    padding: 9,
    gap: 8,
    backgroundColor: 'rgba(10,9,8,0.55)',
  },
  sec: {
    color: '#efe4cd',
    fontFamily: F.display,
    fontSize: 14,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  photo: {
    width: 112,
    height: 112,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  oppName: {
    color: '#efe4cd',
    fontFamily: F.bold,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 4,
  },
  grp: { fontFamily: F.black, fontSize: 11, letterSpacing: 0.4 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  k: { color: '#e7dfcf', fontFamily: F.medium, fontSize: 11.5 },
  v: { fontFamily: F.semi, fontSize: 11.5 },
  selRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  selK: { color: GOLD, fontFamily: F.bold, fontSize: 11 },
  selV: { color: '#5aa8ff', fontFamily: F.bold, fontSize: 12 },
  selChip: {
    width: 44,
    height: 44,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: '#211b14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selChipOn: { backgroundColor: '#d9b878', borderColor: '#f3dca6' },
  layerT: {
    color: '#efe4cd',
    fontFamily: F.display,
    fontSize: 13,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  tile: {
    minHeight: 84,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 4,
  },
  tileOn: { borderColor: '#e8b85a', borderWidth: 1.5 },
  tileT: {
    color: '#e3d6bd',
    fontFamily: F.semi,
    fontSize: 10.5,
    textAlign: 'center',
  },
  check: { position: 'absolute', top: 3, right: 4 },
  sync: {
    height: 26,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#7a5e2c',
    backgroundColor: '#2a2216',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 2,
  },
  syncFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  syncT: {
    color: '#1d150a',
    fontFamily: F.display,
    fontSize: 14,
    textAlign: 'center',
    textShadowColor: 'rgba(255,230,180,0.6)',
    textShadowRadius: 2,
  },
  inner: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 5,
    padding: 8,
    backgroundColor: 'rgba(24,20,15,0.9)',
  },
  innerT: {
    color: '#efe4cd',
    fontFamily: F.display,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 4,
  },
  boostV: { color: C.green, fontFamily: F.display, fontSize: 20 },
  boostK: { color: '#d8cfbf', fontFamily: F.medium, fontSize: 11 },
  coach: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: '#1a150f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    color: '#f1e9d8',
    fontFamily: F.medium,
    fontSize: 13,
    lineHeight: 19,
    fontStyle: 'italic',
  },
  gaugeT: { color: '#efe4cd', fontFamily: F.display, fontSize: 12 },
  gaugeL: { fontFamily: F.display, fontSize: 14, marginTop: -4 },
  gaugeS: { color: '#cfc4ae', fontFamily: F.medium, fontSize: 10.5 },
  warn: { color: '#ff8a7a', fontFamily: F.medium, fontSize: 11.5 },
  simImg: { height: 120, borderRadius: 4, overflow: 'hidden', borderWidth: 1, borderColor: LINE, justifyContent: 'center' },
  simFaces: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  glow: { borderWidth: 2, borderRadius: 6, overflow: 'hidden', shadowOpacity: 0.9, shadowRadius: 10, elevation: 8 },
  simVs: { color: '#fff', fontFamily: F.display, fontSize: 22 },
  simK: { color: '#efe4cd', fontFamily: F.display, fontSize: 13, textAlign: 'center', marginTop: 8 },
  simV: { fontFamily: F.display, fontSize: 15, textAlign: 'center' },
  simS: { color: C.dim, fontFamily: F.medium, fontSize: 10.5, textAlign: 'center', marginTop: 2 },
  simBtn: { flexDirection: 'row', gap: 5, alignSelf: 'center', alignItems: 'center', marginTop: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 4, borderWidth: 1, borderColor: LINE },
  simBtnT: { color: GOLD, fontFamily: F.semi, fontSize: 11 },
  coachName: { color: GOLD, fontFamily: F.bold, fontSize: 10, marginTop: 4 },
});
