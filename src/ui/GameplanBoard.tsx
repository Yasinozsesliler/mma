// Oyun planı ekranı: rakip keşif raporu, strateji kurucu (ayakta / klinç / yer), etki radarı, hoca notu ve uyum çubuğu.
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  G,
  Line,
  Polygon,
  Text as SvgText,
} from "react-native-svg";
import {
  AXES,
  AXIS_AD,
  gameplanNote,
  gameplanSync,
  LAYER_INFO,
  LAYERS,
  radarValues,
  scoutSides,
  setPrimary,
  setStyle,
  strategyOf,
  STYLES,
  type Layer,
} from "../engine/gameplan";
import { HABITS } from "../engine/habits";
import { claimScout } from "../engine/rewards";
import { STAT_LABELS, type GameState } from "../engine/types";
import { L, LOC } from "../i18n";
import { AdOffer } from "./AdOffer";
import { AvatarHD } from "./avatarHD";
import { Icon, type IconName } from "./components";
import { C, F } from "./theme";

type Act = (fn: (s: GameState) => void) => void;

const GOLD = "#d9a441";
const LINE = "#5a4626";
const TILE = ["#3a2f22", "#241d15"] as const;
const BEIGE = "#e8d9bd";

function Radar({ s, size }: { s: GameState; size: number }) {
  const { base, boost } = radarValues(s);
  const c = size / 2;
  const R = size * 0.3;
  const pt = (i: number, v: number) => {
    const a = (-90 + (360 / AXES.length) * i) * (Math.PI / 180);
    return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v];
  };
  const poly = (f: (i: number) => number) =>
    AXES.map((_, i) => pt(i, f(i)).join(",")).join(" ");
  const b = (i: number) => Math.min(1, base[AXES[i]] / 100);
  const n = (i: number) =>
    Math.min(1.15, (base[AXES[i]] * (1 + boost[AXES[i]] / 100)) / 100);
  return (
    <Svg width={size} height={size}>
      {[0.33, 0.66, 1].map((r) => (
        <Polygon
          key={r}
          points={poly(() => r)}
          fill="none"
          stroke={LINE}
          strokeWidth={1}
        />
      ))}
      {AXES.map((_, i) => {
        const [x, y] = pt(i, 1);
        return (
          <Line
            key={i}
            x1={c}
            y1={c}
            x2={x}
            y2={y}
            stroke={LINE}
            strokeWidth={1}
          />
        );
      })}
      <Polygon
        points={poly(b)}
        fill="rgba(160,160,170,0.18)"
        stroke="#8a8f99"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      <Polygon
        points={poly(n)}
        fill="rgba(217,164,65,0.45)"
        stroke={GOLD}
        strokeWidth={2}
      />
      {AXES.map((_, i) => {
        const [x, y] = pt(i, n(i));
        return <Circle key={i} cx={x} cy={y} r={3.2} fill="#ffd27a" />;
      })}
      {AXES.map((a, i) => {
        const [x, y] = pt(i, 1.32);
        const words = AXIS_AD[a]().split(" ");
        return (
          <G key={a}>
            {words.map((w, j) => (
              <SvgText
                key={j}
                x={x}
                y={y + (j - (words.length - 1) / 2) * 11 + 3}
                fill="#d8cfbf"
                fontSize={9.5}
                fontFamily={F.semi}
                textAnchor="middle"
              >
                {w}
              </SvgText>
            ))}
          </G>
        );
      })}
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
  const top = (Object.entries(boost) as [keyof typeof boost, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2);
  const acik = !!k.kesif;
  const huylar = o.huylar ?? [];
  const bilinen = (h: (typeof huylar)[number]) =>
    acik || (o.huyBilinen ?? []).includes(h);
  const edit = !!act;

  return (
    <LinearGradient
      colors={["rgba(30,25,19,0.97)", "rgba(14,12,10,0.98)"]}
      style={st.panel}
    >
      <LinearGradient colors={["#2c241a", "#17130e"]} style={st.head}>
        <Text style={st.headT}>{L("OYUN PLANI")}</Text>
      </LinearGradient>

      {/* Rakip: keşif raporu */}
      <View style={st.box}>
        <SectionTitle>{L("RAKİP: KEŞİF RAPORU")}</SectionTitle>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ alignItems: "center", width: 112 }}>
            <LinearGradient colors={["#1d2a33", "#0c1116"]} style={st.photo}>
              <AvatarHD
                look={o.gorunum}
                size={110}
                ring="transparent"
                bg="#152029"
                frame="kare"
              />
            </LinearGradient>
            <Text style={st.oppName} numberOfLines={2}>
              {L("RAKİP: {0}", [
                o.lakap
                  ? `${o.ad} '${o.lakap}' ${o.soyad}`
                  : `${o.ad} ${o.soyad}`,
              ])}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[st.grp, { color: C.green }]}>
              {L("GÜÇLÜ YANLAR")}
            </Text>
            {sides.guclu.map((x) => (
              <View key={x.k} style={st.kv}>
                <Text style={st.k}>{STAT_LABELS[x.k]}</Text>
                <Text style={[st.v, { color: C.green }]}>{x.seviye}</Text>
              </View>
            ))}
            <Text style={[st.grp, { color: C.red, marginTop: 4 }]}>
              {L("ZAYIF YANLAR")}
            </Text>
            {sides.zayif.map((x, i) => (
              <View key={x.k} style={st.kv}>
                <Text style={st.k}>
                  {acik || i === 0 ? STAT_LABELS[x.k] : "???"}
                </Text>
                <Text style={[st.v, { color: "#f07a4a" }]}>
                  {acik || i === 0 ? x.seviye : "???"}
                </Text>
              </View>
            ))}
            <Text style={[st.grp, { color: C.green, marginTop: 4 }]}>
              {L("EĞİLİMLER")}
            </Text>
            {huylar.map((h) => (
              <Text key={h} style={st.k}>
                {bilinen(h) ? HABITS[h].ad() : "???"}
              </Text>
            ))}
          </View>
        </View>
        {!acik && edit ? (
          <AdOffer
            icon="file-search"
            title={L("Raporun tamamını aç")}
            desc={L("Tüm zaafları ve eğilimleri gör.")}
            onReward={() => act?.(claimScout)}
          />
        ) : null}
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
            <Pressable
              key={l}
              disabled={!edit}
              onPress={() => act?.((x) => setPrimary(x, l))}
              style={[st.selChip, st0.ana === l && st.selChipOn]}
            >
              <Icon
                name={LAYER_INFO[l].icon as IconName}
                size={22}
                color={st0.ana === l ? "#2a2015" : BEIGE}
              />
            </Pressable>
          ))}
        </View>
        {LAYERS.map((l: Layer) => (
          <View key={l} style={{ gap: 5 }}>
            <Text style={st.layerT}>{LAYER_INFO[l].ad()}</Text>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {STYLES[l].map((x) => {
                const on = st0[l] === x.plan;
                return (
                  <Pressable
                    key={x.plan}
                    disabled={!edit}
                    onPress={() => act?.((g) => setStyle(g, l, x.plan))}
                    style={{ flex: 1 }}
                  >
                    <LinearGradient
                      colors={on ? ["#5a4321", "#33260f"] : TILE}
                      style={[st.tile, on && st.tileOn]}
                    >
                      {on ? (
                        <View style={st.check}>
                          <Icon name="check-bold" size={12} color={C.green} />
                        </View>
                      ) : null}
                      <Icon
                        name={x.icon as IconName}
                        size={30}
                        color={on ? "#f3e2bf" : "#cbb994"}
                      />
                      <Text
                        style={[st.tileT, on && { color: "#fff" }]}
                        numberOfLines={2}
                      >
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
          <LinearGradient
            colors={["#f2c46a", "#b9832b"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[st.syncFill, { width: `${sync}%` }]}
          />
          <Text style={st.syncT}>{L("OYUN PLANI UYUMU: %{0}", [sync])}</Text>
        </View>
      </View>

      {/* Etki ve hoca notu */}
      <View style={st.box}>
        <SectionTitle>{L("PLANIN ETKİSİ VE HOCA NOTLARI")}</SectionTitle>
        <View style={st.inner}>
          <Text style={st.innerT}>{L("ETKİ ÖNİZLEMESİ")}</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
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
          <Text style={st.innerT}>{L("HOCANIN NOTU")}</Text>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <View style={st.coach}>
              <Icon name="whistle" size={22} color={GOLD} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.note}>{gameplanNote(s)}</Text>
              <Text style={st.coachName}>
                — {s.takim.antrenor.toLocaleUpperCase(LOC)}
              </Text>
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
    alignItems: "center",
  },
  headT: {
    color: "#f3e8d2",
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
    backgroundColor: "rgba(10,9,8,0.55)",
  },
  sec: {
    color: "#efe4cd",
    fontFamily: F.display,
    fontSize: 14,
    letterSpacing: 0.5,
    textAlign: "center",
  },
  photo: {
    width: 112,
    height: 112,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  oppName: {
    color: "#efe4cd",
    fontFamily: F.bold,
    fontSize: 10,
    textAlign: "center",
    marginTop: 4,
  },
  grp: { fontFamily: F.black, fontSize: 11, letterSpacing: 0.4 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  k: { color: "#e7dfcf", fontFamily: F.medium, fontSize: 11.5 },
  v: { fontFamily: F.semi, fontSize: 11.5 },
  selRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  selK: { color: GOLD, fontFamily: F.bold, fontSize: 11 },
  selV: { color: "#5aa8ff", fontFamily: F.bold, fontSize: 12 },
  selChip: {
    width: 44,
    height: 44,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: "#211b14",
    alignItems: "center",
    justifyContent: "center",
  },
  selChipOn: { backgroundColor: "#d9b878", borderColor: "#f3dca6" },
  layerT: {
    color: "#efe4cd",
    fontFamily: F.display,
    fontSize: 13,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  tile: {
    minHeight: 84,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
    gap: 4,
  },
  tileOn: { borderColor: "#e8b85a", borderWidth: 1.5 },
  tileT: {
    color: "#e3d6bd",
    fontFamily: F.semi,
    fontSize: 10.5,
    textAlign: "center",
  },
  check: { position: "absolute", top: 3, right: 4 },
  sync: {
    height: 26,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "#7a5e2c",
    backgroundColor: "#2a2216",
    justifyContent: "center",
    overflow: "hidden",
    marginTop: 2,
  },
  syncFill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  syncT: {
    color: "#1d150a",
    fontFamily: F.display,
    fontSize: 14,
    textAlign: "center",
    textShadowColor: "rgba(255,230,180,0.6)",
    textShadowRadius: 2,
  },
  inner: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 5,
    padding: 8,
    backgroundColor: "rgba(24,20,15,0.9)",
  },
  innerT: {
    color: "#efe4cd",
    fontFamily: F.display,
    fontSize: 13,
    textAlign: "center",
    marginBottom: 4,
  },
  boostV: { color: C.green, fontFamily: F.display, fontSize: 20 },
  boostK: { color: "#d8cfbf", fontFamily: F.medium, fontSize: 11 },
  coach: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: "#1a150f",
    alignItems: "center",
    justifyContent: "center",
  },
  note: {
    color: "#f1e9d8",
    fontFamily: F.medium,
    fontSize: 13,
    lineHeight: 19,
    fontStyle: "italic",
  },
  coachName: { color: GOLD, fontFamily: F.bold, fontSize: 10, marginTop: 4 },
});
