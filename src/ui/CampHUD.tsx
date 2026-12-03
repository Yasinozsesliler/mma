// Kamp ekranının üst paneli: spiralli kamp takvimi, vücut durumu haritası, kilo düşme göstergesi,
// sıradaki maç afişi ve sekmeler (antrenman programı, oyun planı, toparlanma, sparring).
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGrad,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";
import { INTENSITY, WEIGHT_CUTS } from "../engine/camp";
import { currentOrg } from "../engine/character";
import { ORGS, WEIGHT_CLASSES } from "../engine/data";
import { fatigue, fatigueLabel } from "../engine/fatigue";
import { PLANS } from "../engine/fight";
import { siteById } from "../engine/gyms";
import {
  STAT_LABELS,
  type GameState,
  type Injury,
  type StatKey,
} from "../engine/types";
import {
  clearPlan,
  coachFeedback,
  defaultWeekPlan,
  MODULE_IDS,
  MODULES,
  modulePreview,
  planEffect,
  setPlanSlot,
  weekPlan,
  type ModuleId,
} from "../engine/weekPlan";
import { L, LOC } from "../i18n";
import { AvatarHD } from "./avatarHD";
import { Icon, type IconName } from "./components";
import { GameplanBoard } from "./GameplanBoard";
import { CoverImage } from "./CoverImage";
import { CAMP_ART } from "./NewCamp";
import { C, F } from "./theme";

const MAROON = "#7a1f24";
const PAPER = ["#f1ece2", "#d9d2c4"] as const;

/** Sakatlığın vücuttaki yeri (ön görünüş, 100×200): sporcunun sağı ekranın solunda. */
const PART: Record<StatKey, { x: number; y: number; ad: () => string }> = {
  vurus: { x: 17, y: 100, ad: () => L("SAĞ EL") },
  yer: { x: 31, y: 38, ad: () => L("SAĞ OMUZ") },
  gures: { x: 58, y: 146, ad: () => L("SOL DİZ") },
  kondisyon: { x: 56, y: 58, ad: () => L("KABURGA") },
  hiz: { x: 42, y: 178, ad: () => L("SAĞ AYAK BİLEĞİ") },
  cene: { x: 50, y: 17, ad: () => L("BAŞ") },
  iq: { x: 50, y: 17, ad: () => L("BAŞ") },
};

const BODY =
  "M50 6 a11 11 0 1 1 -0.1 0 Z M44 29 L56 29 L57 33 Q66 33 70 38 L74 64 L78 92 Q80 100 78 106 L73 106 L71 94 L66 66 L65 92 L61 100 L62 140 L63 178 Q63 187 58 188 L54 188 L52 150 L50 112 L48 150 L46 188 L42 188 Q37 187 37 178 L38 140 L39 100 L35 92 L34 66 L29 94 L27 106 L22 106 Q20 100 22 92 L26 64 L30 38 Q34 33 43 33 Z";

function BodyMap({
  marks,
  w,
}: {
  marks: { x: number; y: number; renk: string }[];
  w: number;
}) {
  return (
    <Svg width={w} height={w * 2} viewBox="0 0 100 200">
      <Defs>
        <SvgGrad id="cb" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5b616c" />
          <Stop offset="1" stopColor="#2e3239" />
        </SvgGrad>
        {marks.map((m, i) => (
          <RadialGradient key={i} id={`cg${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={m.renk} stopOpacity={0.95} />
            <Stop offset="0.55" stopColor={m.renk} stopOpacity={0.55} />
            <Stop offset="1" stopColor={m.renk} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Path
        d={BODY}
        fill="url(#cb)"
        stroke="#9aa1ac"
        strokeWidth={0.8}
        opacity={0.9}
      />
      {marks.map((m, i) => (
        <Circle key={i} cx={m.x} cy={m.y} r={13} fill={`url(#cg${i})`} />
      ))}
    </Svg>
  );
}

/** Dikey kilo göstergesi: doluluk mevcut kilonun hedefin ne kadar üstünde olduğunu gösterir. */
function WeightGauge({ fill, h }: { fill: number; h: number }) {
  return (
    <View style={[st.gauge, { height: h }]}>
      {Array.from({ length: 14 }, (_, i) => (
        <View key={i} style={st.gaugeTick} />
      ))}
      <LinearGradient
        colors={["#f4f4f4", "#b8bcc4"]}
        style={[st.gaugeFill, { height: `${Math.round(fill * 100)}%` }]}
      />
    </View>
  );
}

type Tab = "genel" | "haftalik" | "oyun" | "hoca";
type Act = (fn: (s: GameState) => void) => void;

const DAYS = () => [
  L("PZT"),
  L("SAL"),
  L("ÇAR"),
  L("PER"),
  L("CUM"),
  L("CMT"),
  L("PAZ"),
];
const PARTS = () => [L("SABAH"), L("ÖĞLE"), L("AKŞAM")];

/** Haftalık plan: modül seç, seansa dokun. */
function WeekPlanner({ s, act }: { s: GameState; act?: Act }) {
  const k = s.pending.kamp!;
  const plan = weekPlan(k);
  const [sel, setSel] = useState<ModuleId>("vurus");
  const e = planEffect(plan);
  const pv = modulePreview(plan, sel);
  const edit = !!act;
  const gains = Object.entries(e.gain) as [StatKey, number][];
  return (
    <View style={{ gap: 10 }}>
      <LinearGradient colors={PAPER} style={st.grid}>
        <View style={st.gRow}>
          <View style={st.gSide} />
          {DAYS().map((d) => (
            <Text key={d} style={st.gDay}>
              {d}
            </Text>
          ))}
        </View>
        {PARTS().map((p, r) => (
          <View key={p} style={st.gRow}>
            <View style={st.gSide}>
              <Text style={st.gPart}>{p}</Text>
            </View>
            {DAYS().map((_, d) => {
              const i = d * 3 + r;
              const m = plan[i];
              return (
                <Pressable
                  key={d}
                  disabled={!edit}
                  onPress={() => act?.((x) => setPlanSlot(x, i, sel))}
                  style={({ pressed }) => [
                    st.gCell,
                    m && st.gCellOn,
                    m === "toparlanma" && st.gCellRest,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  {m ? (
                    <Icon
                      name={MODULES[m].icon as IconName}
                      size={17}
                      color={m === "toparlanma" ? "#2a6f5a" : MAROON}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </LinearGradient>

      <View style={st.mHead}>
        <Text style={st.pTitle}>{L("MODÜLLER")}</Text>
        {edit ? (
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Pressable
              onPress={() =>
                act?.((x) => {
                  x.pending.kamp!.haftaPlan = defaultWeekPlan(
                    x.pending.kamp!.focus,
                  );
                })
              }
              style={st.mini}
            >
              <Text style={st.miniT}>{L("Hocanın planı")}</Text>
            </Pressable>
            <Pressable onPress={() => act?.(clearPlan)} style={st.mini}>
              <Text style={st.miniT}>{L("Temizle")}</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      <View style={st.mods}>
        {MODULE_IDS.map((id) => {
          const m = MODULES[id];
          const n = plan.filter((x) => x === id).length;
          return (
            <Pressable
              key={id}
              onPress={() => setSel(id)}
              style={[st.mod, sel === id && st.modOn]}
            >
              <Icon
                name={m.icon as IconName}
                size={30}
                color={sel === id ? C.gold : "#d8d2c6"}
              />
              <Text style={st.modT} numberOfLines={1} adjustsFontSizeToFit>
                {m.ad()}
              </Text>
              {m.alt() ? (
                <Text style={st.modA} numberOfLines={1} adjustsFontSizeToFit>
                  {m.alt()}
                </Text>
              ) : null}
              <View style={st.dots}>
                {Array.from({ length: Math.min(6, Math.max(3, n)) }, (_, j) => (
                  <View key={j} style={[st.dot, j < n && st.dotOn]} />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={st.prev}>
        <Text style={st.prevH}>
          {L("ÖNİZLEME · {0}", [
            `${MODULES[sel].ad()} ${MODULES[sel].alt()}`.trim(),
          ])}
        </Text>
        {pv.stats.map((x, j) => (
          <View key={x} style={st.kv}>
            <Text style={st.prevK}>{STAT_LABELS[x]}</Text>
            <Text style={[st.prevV, { color: C.green }]}>
              {j === 0 ? L("+ hızlı") : L("+ yavaş")}
            </Text>
          </View>
        ))}
        <View style={st.kv}>
          <Text style={st.prevK}>{L("Sakatlık riski")}</Text>
          <Text
            style={[st.prevV, { color: pv.riskDelta > 0 ? C.orange : C.green }]}
          >
            {pv.riskDelta > 0
              ? `+%${pv.riskDelta}`
              : pv.riskDelta < 0
                ? `-%${-pv.riskDelta}`
                : "±0"}
          </Text>
        </View>
        <View style={st.kv}>
          <Text style={st.prevK}>{L("Yorgunluk")}</Text>
          <Text
            style={[
              st.prevV,
              { color: pv.yorgunlukDelta > 0 ? C.orange : C.green },
            ]}
          >
            {pv.yorgunlukDelta > 0
              ? `+${pv.yorgunlukDelta}`
              : pv.yorgunlukDelta < 0
                ? `${pv.yorgunlukDelta}`
                : "±0"}
          </Text>
        </View>
        <View style={st.rule} />
        <Text style={st.prevH}>{L("BU PLANLA KAMP SONUNDA")}</Text>
        <Text style={st.prevSum}>
          {gains.length
            ? gains.map(([x, v]) => `${STAT_LABELS[x]} +${v}`).join(" · ")
            : L("Ek gelişim yok")}
          {"  ·  "}
          {L("Risk ×{0}", [e.risk.toFixed(2)])}
          {e.saglik
            ? `  ·  ${L("Sağlık {0}", [e.saglik > 0 ? `+${e.saglik}` : e.saglik])}`
            : ""}
        </Text>
      </View>
    </View>
  );
}

export function CampHUD({
  s,
  act,
  onPlanning,
}: {
  s: GameState;
  act?: Act;
  onPlanning?: (on: boolean) => void;
}) {
  const k = s.pending.kamp!;
  const o = s.pending.rakip!;
  const [tab, setTabRaw] = useState<Tab>("genel");
  const setTab = (t: Tab) => {
    setTabRaw(t);
    onPlanning?.(t === "haftalik" || t === "oyun");
  };

  // Takvim hücreleri: serbest haftalar, kamp haftaları, maç haftası
  const total = k.macHafta ?? k.hafta;
  const free = total - k.hafta;
  const doneFree = k.takvimIdx ?? 0;
  const doneCamp = k.kampIdx ?? 0;
  const left = Math.max(0, total - doneFree - doneCamp);
  const cur = doneFree + doneCamp;
  const cells = Array.from({ length: total }, (_, i) => ({
    done: i < cur,
    current: i === cur,
    camp: i >= free,
    last: i === total - 1,
  }));

  // Vücut: aktif sakatlıklar ve yorgunluk
  const inj: Injury[] = [
    ...(k.sakatlik ? [k.sakatlik] : []),
    ...s.sakatliklar.filter((x) => x !== k.sakatlik),
  ];
  const y = Math.round(fatigue(s));
  const marks: {
    x: number;
    y: number;
    renk: string;
    ust: string;
    alt: string;
    pct: number;
  }[] = inj.slice(0, 2).map((i) => ({
    ...PART[i.stat],
    renk: C.red,
    ust: PART[i.stat].ad(),
    alt: L("SAKAT"),
    pct: Math.min(95, i.ceza * 5),
  }));
  if (y >= 20)
    marks.push({
      x: 42,
      y: 146,
      renk: C.orange,
      ust: L("BACAKLAR"),
      alt: fatigueLabel(s).toLocaleUpperCase(LOC),
      pct: y,
    });

  // Kilo: kamp başında limitin ~%9 üstü, maç haftasına doğru limite iner
  const limit = WEIGHT_CLASSES[s.fighter.siklet].kg;
  const start = Math.round(limit * 1.09 * 10) / 10;
  const prog = total ? Math.min(1, cur / total) : 0;
  const now = Math.round((start - (start - limit * 1.02) * prog) * 10) / 10;
  const kesim = k.kilo;
  const durum = !kesim
    ? L("PLANLANIYOR")
    : kesim === "sert"
      ? L("RİSKLİ")
      : L("PLANA UYGUN");
  const durumRenk = !kesim ? C.dim : kesim === "sert" ? C.orange : C.green;
  const kalori = kesim === "kademeli" ? -300 : kesim === "sert" ? -900 : -500;
  const su = kesim === "sert" && left <= 1 ? L("DÜŞÜK") : L("İYİ");

  const org = ORGS[currentOrg(s)];
  const site = siteById(k.yer ?? "salon");

  const rows: Partial<Record<Tab, [IconName, string, string][]>> = {
    genel: [
      ["map-marker", L("Kamp yeri"), site.ad],
      ["target", L("Odak"), k.focus ? STAT_LABELS[k.focus] : "—"],
      [
        "speedometer",
        L("Yoğunluk"),
        k.intensity ? INTENSITY[k.intensity].ad : "—",
      ],
      ["strategy", L("Oyun planı"), k.plan ? PLANS[k.plan].ad : "—"],
      ["scale-bathroom", L("Kilo planı"), kesim ? WEIGHT_CUTS[kesim].ad : "—"],
    ],
    hoca: [],
  };
  rows.genel = [
    ...(rows.genel ?? []),
    ["heart-pulse", L("Sağlık"), `${s.saglik}/100`],
    ["battery-medium", L("Yorgunluk"), `${y}% · ${fatigueLabel(s)}`],
    [
      "bandage",
      L("Sakatlık"),
      inj.length ? inj.map((i) => i.ad).join(", ") : L("Yok"),
    ],
    [
      "spa",
      L("Toparlanma seansı"),
      L("Haftada {0}", [weekPlan(k).filter((x) => x === "toparlanma").length]),
    ],
  ];
  const TABS: [Tab, string][] = [
    ["genel", L("GENEL BAKIŞ")],
    ["haftalik", L("HAFTALIK PLAN")],
    ["oyun", L("OYUN PLANI")],
    ["hoca", L("HOCA YORUMU")],
  ];

  return (
    <View style={st.wrap}>
      <View style={st.photo}>
        <CoverImage
          source={CAMP_ART[site.id] ?? CAMP_ART.salon}
          iw={900}
          ih={300}
        />
        <LinearGradient
          colors={["rgba(8,6,5,0.05)", "rgba(8,6,5,0.55)", "#0b0908"]}
          locations={[0, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Spiralli takvim */}
      <View style={st.cal}>
        <View style={st.rings}>
          {Array.from({ length: 8 }, (_, i) => (
            <LinearGradient
              key={i}
              colors={["#e9e9ec", "#7c8088", "#3a3d43"]}
              style={st.ring}
            />
          ))}
        </View>
        <LinearGradient colors={["#8e2a2f", "#5e1519"]} style={st.calHead}>
          <Text style={st.calTitle} numberOfLines={1} adjustsFontSizeToFit>
            {L("KAMP TAKVİMİ: MAÇA {0} HAFTA", [left])}
          </Text>
        </LinearGradient>
        <LinearGradient colors={PAPER} style={st.calBody}>
          <View style={st.cells}>
            {cells.map((c, i) => (
              <View
                key={i}
                style={[
                  st.cell,
                  c.done && st.cellDone,
                  c.current && st.cellCur,
                  c.last && !c.current && st.cellLast,
                ]}
              >
                {c.last ? (
                  <Icon
                    name="boxing-glove"
                    size={11}
                    color={c.current ? "#fff" : MAROON}
                  />
                ) : null}
                <Text
                  style={[
                    st.cellT,
                    total > 10 && { fontSize: 10 },
                    c.current && { color: "#fff" },
                    c.done && { color: "#8b857a" },
                  ]}
                >
                  {L("H{0}", [i + 1])}
                </Text>
              </View>
            ))}
          </View>
        </LinearGradient>
      </View>

      {/* Vücut durumu ve kilo */}
      <View style={st.row}>
        <View style={[st.panel, { flex: 1.15 }]}>
          <Text style={st.pTitle}>{L("FİZİKSEL DURUM")}</Text>
          <View style={st.rule} />
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1, gap: 14 }}>
              {marks.length ? (
                marks.map((m) => (
                  <View key={m.ust}>
                    <Text style={st.mUst}>{m.ust}:</Text>
                    <Text style={[st.mPct, { color: m.renk }]}>%{m.pct}</Text>
                    <Text style={[st.mAlt, { color: m.renk }]}>{m.alt}</Text>
                  </View>
                ))
              ) : (
                <View>
                  <Text style={st.mUst}>{L("VÜCUT:")}</Text>
                  <Text style={[st.mPct, { color: C.green }]}>
                    {L("SAĞLAM")}
                  </Text>
                  <Text style={[st.mAlt, { color: C.green }]}>
                    {L("Sağlık {0}/100", [s.saglik])}
                  </Text>
                </View>
              )}
            </View>
            <BodyMap marks={marks} w={78} />
          </View>
        </View>

        <View style={[st.panel, { flex: 1 }]}>
          <Text style={st.pTitle}>{L("KİLO DÜŞME")}</Text>
          <View style={st.rule} />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Text style={st.kgNow}>{L("{0} kg", [now])}</Text>
            <WeightGauge
              fill={Math.max(0.08, (now - limit) / (start - limit))}
              h={104}
            />
            <View>
              <Text style={st.kgLab}>{L("Hedef")}</Text>
              <Text style={st.kgTarget}>{L("{0} kg", [limit])}</Text>
            </View>
          </View>
          <View style={st.rule} />
          <Text style={st.cutLab}>{L("KESİM DURUMU:")}</Text>
          <Text style={[st.cutVal, { color: durumRenk }]}>{durum}</Text>
          <View style={st.bar}>
            <View
              style={[
                st.barFill,
                {
                  width: `${Math.round(prog * 100)}%`,
                  backgroundColor: durumRenk,
                },
              ]}
            />
          </View>
          <View style={st.kv}>
            <Text style={st.kvK}>{L("SU DENGESİ:")}</Text>
            <Text
              style={[st.kvV, { color: su === L("İYİ") ? C.green : C.orange }]}
            >
              {su}
            </Text>
          </View>
          <View style={st.kv}>
            <Text style={st.kvK}>{L("KALORİ:")}</Text>
            <Text style={[st.kvV, { color: C.red }]}>{kalori}</Text>
          </View>
        </View>
      </View>

      {/* Sıradaki maç afişi */}
      <LinearGradient
        colors={["#1a0608", "#3b0b10", "#1a0608"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={st.poster}
      >
        <AvatarHD look={s.fighter.gorunum} size={44} ring={C.red} />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={st.posterOrg}>{org.kisa}</Text>
          <Text style={st.posterVs} numberOfLines={1}>
            {s.fighter.soyad.toLocaleUpperCase(LOC)} vs{" "}
            {o.soyad.toLocaleUpperCase(LOC)}
          </Text>
          <Text style={st.posterSub}>
            {WEIGHT_CLASSES[s.fighter.siklet].ad.toLocaleUpperCase(LOC)}
          </Text>
        </View>
        <AvatarHD look={o.gorunum} size={44} ring={C.blue} />
      </LinearGradient>

      {/* Sekmeler */}
      <View style={st.tabs}>
        {TABS.map(([id, ad]) => (
          <Pressable
            key={id}
            onPress={() => setTab(id)}
            style={[st.tab, tab === id && st.tabOn]}
          >
            <Text
              style={[st.tabT, tab === id && st.tabTOn]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {ad}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === "haftalik" ? (
        <WeekPlanner s={s} act={act} />
      ) : tab === "oyun" ? (
        <GameplanBoard s={s} act={act} />
      ) : tab === "hoca" ? (
        <View style={st.tabBody}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="whistle" size={16} color={C.gold} />
            <Text style={st.pTitle}>
              {s.takim.antrenor.toLocaleUpperCase(LOC)}
            </Text>
          </View>
          {coachFeedback(s).map((t) => (
            <Text key={t} style={st.quote}>
              {t}
            </Text>
          ))}
        </View>
      ) : (
        <View style={st.tabBody}>
          {(rows[tab] ?? []).map(([ic, a, v]) => (
            <View key={a} style={st.tRow}>
              <Icon name={ic} size={14} color={C.gold} />
              <Text style={st.tK}>{a}</Text>
              <Text style={st.tV} numberOfLines={1}>
                {v}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  photo: { position: "absolute", top: 0, left: 0, right: 0, height: 170 },
  wrap: {
    backgroundColor: "#0b0908",
    borderRadius: 14,
    overflow: "hidden",
    padding: 10,
    paddingTop: 92,
    gap: 10,
    borderWidth: 1,
    borderColor: "#2a2420",
    marginBottom: 10,
  },
  cal: {
    borderRadius: 10,
    overflow: "visible",
    marginTop: 6,
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 6,
  },
  rings: {
    position: "absolute",
    top: -9,
    left: 18,
    right: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 2,
  },
  ring: { width: 7, height: 18, borderRadius: 4 },
  calHead: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  calTitle: {
    color: "#fff",
    fontFamily: F.display,
    fontSize: 17,
    letterSpacing: 0.5,
  },
  calBody: {
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    padding: 8,
  },
  cells: { flexDirection: "row", gap: 4, justifyContent: "center" },
  cell: {
    flex: 1,
    maxWidth: 44,
    height: 34,
    borderRadius: 5,
    borderWidth: 1.2,
    borderColor: "#a39b8c",
    backgroundColor: "#ece6da",
    alignItems: "center",
    justifyContent: "center",
  },
  cellDone: { backgroundColor: "#ddd6c8", borderColor: "#c2baab" },
  cellCur: { backgroundColor: MAROON, borderColor: "#3d0c0f", borderWidth: 2 },
  cellLast: { borderColor: MAROON, borderWidth: 1.6 },
  cellT: { color: "#4a443a", fontFamily: F.display, fontSize: 13 },
  row: { flexDirection: "row", gap: 8 },
  panel: {
    backgroundColor: "rgba(14,13,12,0.92)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#3a332c",
    padding: 9,
  },
  pTitle: {
    color: "#ece6da",
    fontFamily: F.display,
    fontSize: 15,
    textAlign: "center",
    letterSpacing: 0.4,
  },
  rule: { height: 1, backgroundColor: "#3a332c", marginVertical: 6 },
  mUst: { color: "#e9e4da", fontFamily: F.bold, fontSize: 10 },
  mPct: { fontFamily: F.display, fontSize: 20, lineHeight: 24 },
  mAlt: { fontFamily: F.bold, fontSize: 10 },
  kgNow: { color: "#e9e4da", fontFamily: F.display, fontSize: 15 },
  kgLab: { color: C.dim, fontFamily: F.medium, fontSize: 10 },
  kgTarget: { color: "#e9e4da", fontFamily: F.display, fontSize: 15 },
  gauge: {
    width: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#4a4a4f",
    backgroundColor: "#1b1c1f",
    overflow: "hidden",
    justifyContent: "space-evenly",
  },
  gaugeTick: { height: 1, backgroundColor: "#3a3b40", marginHorizontal: 2 },
  gaugeFill: { position: "absolute", left: 0, right: 0, bottom: 0 },
  cutLab: {
    color: "#e9e4da",
    fontFamily: F.bold,
    fontSize: 10,
    textAlign: "center",
  },
  cutVal: { fontFamily: F.display, fontSize: 18, textAlign: "center" },
  bar: {
    height: 8,
    borderRadius: 2,
    backgroundColor: "#24252a",
    borderWidth: 1,
    borderColor: "#3a3b40",
    marginVertical: 6,
    overflow: "hidden",
  },
  barFill: { height: "100%" },
  kv: { flexDirection: "row", justifyContent: "space-between" },
  kvK: { color: "#e9e4da", fontFamily: F.bold, fontSize: 10 },
  kvV: { fontFamily: F.bold, fontSize: 10 },
  poster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: "#5a1a20",
  },
  posterOrg: {
    color: C.gold,
    fontFamily: F.display,
    fontSize: 13,
    letterSpacing: 2,
  },
  posterVs: { color: "#fff", fontFamily: F.display, fontSize: 18 },
  posterSub: {
    color: C.dim,
    fontFamily: F.semi,
    fontSize: 10,
    letterSpacing: 1,
  },
  tabs: { flexDirection: "row", gap: 5 },
  tab: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 3,
    borderRadius: 4,
    backgroundColor: "rgba(30,28,26,0.95)",
    borderWidth: 1,
    borderColor: "#3a332c",
    alignItems: "center",
  },
  tabOn: { backgroundColor: "#ece6da", borderColor: "#fff" },
  tabT: { color: "#d8d2c6", fontFamily: F.display, fontSize: 12 },
  tabTOn: { color: "#1a1612" },
  tabBody: {
    backgroundColor: "rgba(14,13,12,0.92)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#3a332c",
    padding: 10,
    gap: 8,
  },
  tRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tK: { color: C.dim, fontFamily: F.medium, fontSize: 12, width: 104 },
  tV: { color: C.text, fontFamily: F.semi, fontSize: 12, flex: 1 },
  quote: {
    color: "#e9e4da",
    fontFamily: F.medium,
    fontSize: 13,
    lineHeight: 19,
    fontStyle: "italic",
  },
  grid: { borderRadius: 8, padding: 6, gap: 4 },
  gRow: { flexDirection: "row", gap: 3, alignItems: "center" },
  gSide: { width: 16, alignItems: "center", justifyContent: "center" },
  gPart: {
    color: "#6e675b",
    fontFamily: F.bold,
    fontSize: 8,
    transform: [{ rotate: "-90deg" }],
    width: 48,
    textAlign: "center",
  },
  gDay: {
    flex: 1,
    textAlign: "center",
    color: "#4a443a",
    fontFamily: F.display,
    fontSize: 11,
  },
  gCell: {
    flex: 1,
    aspectRatio: 0.8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#b4ac9c",
    backgroundColor: "#f6f2ea",
    alignItems: "center",
    justifyContent: "center",
  },
  gCellOn: { backgroundColor: "#ead7cf", borderColor: MAROON },
  gCellRest: { backgroundColor: "#d4e8df", borderColor: "#2a6f5a" },
  mHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  mini: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#3a332c",
    backgroundColor: "rgba(30,28,26,0.95)",
  },
  miniT: { color: "#d8d2c6", fontFamily: F.semi, fontSize: 11 },
  mods: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  mod: {
    width: "31.6%",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#3a332c",
    backgroundColor: "rgba(22,20,18,0.95)",
  },
  modOn: { borderColor: C.gold, backgroundColor: "#2a2214" },
  modT: { color: "#ece6da", fontFamily: F.display, fontSize: 13, marginTop: 4 },
  modA: { color: C.dim, fontFamily: F.display, fontSize: 10 },
  dots: { flexDirection: "row", gap: 3, marginTop: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#4a443a" },
  dotOn: { backgroundColor: C.gold },
  prev: {
    backgroundColor: "rgba(14,13,12,0.95)",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#5a4a2a",
    padding: 10,
    gap: 4,
  },
  prevH: {
    color: C.gold,
    fontFamily: F.bold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  prevK: { color: "#e9e4da", fontFamily: F.medium, fontSize: 12 },
  prevV: { fontFamily: F.bold, fontSize: 12 },
  prevSum: {
    color: "#e9e4da",
    fontFamily: F.semi,
    fontSize: 12,
    lineHeight: 18,
  },
});
