import { L, LOC, LANG } from '../i18n';
import { recOf, SPORTS, sportName, thaiCircuit } from '../engine/sportLeague';
import { SPORT_TACTICS, type Sport } from '../engine/sportRules';
import { WalkoutScene } from './WalkoutScene';
import { FightNightIntro } from './FightNight';
import { CoachTip } from './CoachTip';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { prepareInterstitial } from '../monetization';
import { careerFights } from '../engine/rewards';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { finishFight } from '../engine/career';
import { currentOrg, fullName } from '../engine/character';
import { ORGS, WEIGHT_CLASSES } from '../engine/data';
import { applyLiveRound, canCornerBoost, chooseTactic, cornerBoost, cornerBreath, cornerCut, finish3D, nextRound, resolveCritical, resolveDecision, startLiveRound, YAKIN_RAUNT } from '../engine/fight';
import { Fight3D } from '../fight3d/Fight3D';
import { fighter3D, stats3D, bodyScale3D } from '../fight3d/look3d';
import { is3D, kalite3D } from '../fight3d/pref';
import { playerKit } from '../cosmetics';
import { setLive, useLive } from '../livePref';
import { LiveFight, SPECIAL_NAMES, type Special } from './LiveFight';
import { SPECIAL_FOR } from '../engine/liveFight';

/** Oyuncunun tarza özel hamlesi (imza hareketi varsa onun adıyla). */
const specialOf = (s: GameState, kural?: Sport): Special => {
  // Boksta tarz hamlesi yerine kombinasyon
  if (kural === 'boks' || kural === 'ciplak') return { kind: 'kombo', imza: false, ad: SPECIAL_NAMES.kombo() };
  const kind = SPECIAL_FOR[s.fighter.gecmis] ?? 'kombo';
  // Muay Thai'de yere götüren tarz hamleleri yerine diz
  if (kural === 'muaythai' && (kind === 'suplex' || kind === 'guardCek')) return { kind: 'diz', imza: false, ad: SPECIAL_NAMES.diz() };
  if (kural === 'gures' && kind !== 'suplex') return { kind: 'suplex', imza: false, ad: SPECIAL_NAMES.suplex() };
  if (kural === 'grappling' && kind !== 'suplex' && kind !== 'guardCek') return { kind: 'guardCek', imza: false, ad: SPECIAL_NAMES.guardCek() };
  return { kind, imza: !!s.imza, ad: s.imza?.ad ?? SPECIAL_NAMES[kind]() };
};
import { CornerMoment } from './CornerMoment';
import { AdOffer } from './AdOffer';
import { BoxCornerOrders } from './BoxingCards';
import { applyCornerOrder, canProCutman, proCutman } from '../engine/boxCorner';
import { FightNotes } from './FightNotes';
import { speakCoach, stopAnnounce } from '../announcer';
import { criticalChoices, criticalLabel, TACTICS, tacticText } from '../engine/narration';
import { oppRecord } from '../engine/opponents';
import type { Bolge, CriticalKind, FightState, GameState, Tactic } from '../engine/types';
import { HABITS, knownEdge } from '../engine/habits';
import type { Act } from './GameScreens';
import { CageView } from './CageView';
import { arenaForOrg, buildOf } from './arena';
import { BroadcastBar } from './BroadcastBar';
import { ResultReveal, RoundBanner } from './FightFx';
import { FightQTE, qteFor, type QteSpec } from './FightQTE';
import { qteOn } from '../qtePref';
import { lookFor } from '../engine/tale';
import { Bar, Button, Card, Choice, Icon, P, Screen, Section, upName, type IconName } from './components';
import { C, F, G, R } from './theme';
import { orgShort } from './NewCareer';
import { arenaLook, arenaTier, cityTint, fightCity } from './arenaArt';
import { BroadcastScore, FightOption, FightPrompt, type OptBadge } from './NewFight';
import { currentLook as lookNow, useLook } from '../lookPref';
import { SLOT_LABEL } from '../engine/fightNight';

const TACTIC_ICONS: Record<Tactic, IconName> = {
  baski: 'boxing-glove',
  kontra: 'shield-sword',
  takedown: 'arrow-collapse-down',
  clinch: 'hand-back-right',
  mesafe: 'arrow-expand-horizontal',
};

/** Yeni görünüm: taktik renkleri (canlı dövüş düğmeleriyle uyumlu) */
const TACTIC_COLOR: Record<Tactic, string> = { baski: C.red, kontra: C.blue, takedown: '#b77dff', clinch: C.orange, mesafe: C.green };

const CRIT_ICONS: Record<CriticalKind, IconName[]> = {
  rakipSersem: ['fire', 'target', 'arrow-collapse-down'],
  sarsildin: ['hand-back-right', 'run-fast', 'lightning-bolt'],
  subFirsat: ['lock', 'shield-check'],
  subTehlike: ['meditation', 'flash', 'hand-wave'],
};

function Corner({ side, name, sub }: { side: 'red' | 'blue'; name: string; sub: string }) {
  return (
    <LinearGradient
      colors={side === 'red' ? G.red : G.blue}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[sb.corner, side === 'red' ? { borderTopLeftRadius: R, borderBottomLeftRadius: R } : { borderTopRightRadius: R, borderBottomRightRadius: R }]}
    >
      <Text style={[sb.cornerSub, side === 'blue' && { textAlign: 'right' }]}>{sub}</Text>
      <Text style={[sb.cornerName, side === 'blue' && { textAlign: 'right' }, name.length > 11 && { fontSize: 15, lineHeight: 18 }]} numberOfLines={2}>
        {name}
      </Text>
    </LinearGradient>
  );
}

/** Gövde ve bacak hasarı belirginleşince görünür. */
function RegionChips({ b }: { b?: Bolge }) {
  const g = Math.round(b?.govde ?? 0);
  const l = Math.round(b?.bacak ?? 0);
  if (g < 15 && l < 15) return null;
  return (
    <Text style={sb.cut}>
      {l >= 15 ? `🦵 ${l}` : ''}
      {l >= 15 && g >= 15 ? '  ' : ''}
      {g >= 15 ? `🫁 ${g}` : ''}
    </Text>
  );
}

function Scoreboard({ fs, org, pUyruk, band }: { fs: FightState; org: string; pUyruk: string; band?: { org: string; caption: string; pRank: string; oRank: string } }) {
  if (band && lookNow() === 'yeni')
    return (
      <BroadcastScore
        pName={fs.pAd}
        oName={fs.oAd}
        pHp={100 - fs.pHasar}
        oHp={100 - fs.oHasar}
        pSta={fs.pKondisyon}
        oSta={fs.oKondisyon}
        org={band.org}
        round={fs.durum === 'bitti' ? L('SON') : `R${fs.raunt}/${fs.maxRaunt}`}
        caption={band.caption}
        pRank={band.pRank}
        oRank={band.oRank}
        style={{ marginBottom: 12 }}
        below={
          <View style={sb.newBelow}>
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              {fs.kesik ? <Text style={sb.cut}>{L("🩸 Kesik var")}</Text> : null}
              <RegionChips b={fs.pBolge} />
            </View>
            <View style={sb.dots}>
              {Array.from({ length: fs.maxRaunt }, (_, i) => {
                const d = fs.rauntFarklari[i];
                const col = d == null ? C.border : d > 0 ? C.red : d < 0 ? C.blue : C.dim;
                return <View key={i} style={[sb.dot, { backgroundColor: col }]} />;
              })}
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              {fs.oKesik ? <Text style={sb.cut}>{L("🩸 Kesik var")}</Text> : null}
              <RegionChips b={fs.oBolge} />
            </View>
          </View>
        }
      />
    );
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={sb.row}>
        <Corner side="red" name={upName(fs.pAd, pUyruk)} sub={L("KIRMIZI KÖŞE")} />
        <View style={sb.center}>
          <Text style={sb.org}>{org}</Text>
          <Text style={sb.round}>{fs.durum === 'bitti' ? L('SON') : `R${fs.raunt}`}</Text>
          <Text style={sb.org}>/ {fs.maxRaunt}</Text>
        </View>
        <Corner side="blue" name={upName(fs.oAd, fs.opp.uyruk)} sub={L("MAVİ KÖŞE")} />
      </View>
      <View style={sb.dots}>
        {Array.from({ length: fs.maxRaunt }, (_, i) => {
          const d = fs.rauntFarklari[i];
          const col = d == null ? C.border : d >= YAKIN_RAUNT ? C.red : d <= -YAKIN_RAUNT ? C.blue : C.dim;
          return <View key={i} style={[sb.dot, { backgroundColor: col }]} />;
        })}
      </View>
      <View style={sb.bars}>
        <View style={{ flex: 1 }}>
          <Bar value={100 - fs.pHasar} color={fs.pHasar > 60 ? C.orange : C.green} label={L("Sağlık")} right={`${Math.round(100 - fs.pHasar)}`} />
          <Bar value={fs.pKondisyon} color={C.gold} label={L("Kondisyon")} right={`${Math.round(fs.pKondisyon)}`} />
          {fs.kesik ? <Text style={sb.cut}>{L("🩸 Kesik var")}</Text> : null}
          <RegionChips b={fs.pBolge} />
        </View>
        <View style={{ width: 14 }} />
        <View style={{ flex: 1 }}>
          <Bar value={100 - fs.oHasar} color={fs.oHasar > 60 ? C.orange : C.green} label={L("Sağlık")} right={`${Math.round(100 - fs.oHasar)}`} />
          <Bar value={fs.oKondisyon} color={C.gold} label={L("Kondisyon")} right={`${Math.round(fs.oKondisyon)}`} />
          {fs.oKesik ? <Text style={sb.cut}>{L("🩸 Kesik var")}</Text> : null}
          <RegionChips b={fs.oBolge} />
        </View>
      </View>
    </View>
  );
}

/** Maç akışı: en yeni olay en üstte (Football Manager tarzı yorum akışı). */
function Feed({ fs, shown }: { fs: FightState; shown: number }) {
  const lines = fs.log.slice(0, shown);
  return (
    <Card>
      {lines
        .map((l, i) => ({ l, i }))
        .reverse()
        .map(({ l, i }, k) => {
          if (l.startsWith('—')) {
            return (
              <View key={i} style={sb.roundChip}>
                <Text style={sb.roundChipText}>{l.replace(/—/g, '').trim()}</Text>
              </View>
            );
          }
          const decision = l.startsWith('➤');
          const oppMove = l.startsWith('🔄');
          const who = decision ? C.gold : oppMove ? C.blue : l.includes(fs.pAd) ? C.red : l.includes(fs.oAd) ? C.blue : C.faint;
          return (
            <View key={i} style={[sb.feedRow, k === 0 && sb.feedNew]}>
              <View style={[sb.feedDot, { backgroundColor: who }]} />
              <Text style={[sb.feedText, k === 0 && { color: C.text, fontFamily: F.semi }, decision && { color: C.gold }]}>{l}</Text>
            </View>
          );
        })}
    </Card>
  );
}

function Pulse({ children }: { children: ReactNode }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  // Kenar rengi JS'te canlandırılamaz (native sürücü renk desteklemez); koyu kenarın üstüne altın kenar
  // bindirilip yalnızca saydamlığı native olarak oynatılır. Dövüş boyunca JS thread'i meşgul edilmez.
  return (
    <View style={[sb.crit, { borderColor: C.goldDeep }]}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -2, left: -2, right: -2, bottom: -2, borderWidth: 2, borderRadius: R, borderColor: C.gold, opacity: a }} />
      {children}
    </View>
  );
}

/** Raundun kimde olduğunu gösteren kontrol çubuğu. */
function Momentum({ fs, shown, logLen }: { fs: FightState; shown: number; logLen: number }) {
  const dk = Math.min(5, fs.vurusSira);
  const total = fs.pPuan + fs.oPuan;
  const p = total > 0 ? fs.pPuan / total : 0.5;
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[sb.momLabel, { color: C.red }]}>{L("KONTROL")}</Text>
        <Text style={sb.momLabel}>
          {fs.durum === 'bitti' && shown >= logLen ? L("MAÇ BİTTİ") : L("{0}. RAUNT · {1}:00", [fs.raunt, dk])}
        </Text>
        <Text style={[sb.momLabel, { color: C.blue }]}>{L("KONTROL")}</Text>
      </View>
      <View style={sb.momBar}>
        <View style={{ flex: Math.max(0.02, p), backgroundColor: C.red }} />
        <View style={{ width: 2, backgroundColor: '#fff' }} />
        <View style={{ flex: Math.max(0.02, 1 - p), backgroundColor: C.blue }} />
      </View>
    </View>
  );
}

function Flowing({ speed, setSpeed, onSkip }: { speed: number; setSpeed: (n: number) => void; onSkip: () => void }) {
  const a = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 1, duration: 500, useNativeDriver: true }), Animated.timing(a, { toValue: 0.4, duration: 500, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [a]);
  return (
    <View style={sb.flow}>
      <Animated.View style={{ opacity: a, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={sb.liveDot} />
        <Text style={sb.flowText}>{L("MAÇ AKIYOR")}</Text>
      </Animated.View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2].map((x) => (
          <Pressable key={x} onPress={() => setSpeed(x)} style={[sb.speed, speed === x && sb.speedOn]}>
            <Text style={[sb.speedText, speed === x && { color: '#fff' }]}>{x}x</Text>
          </Pressable>
        ))}
        <Pressable onPress={onSkip} style={sb.speed}>
          <Text style={sb.speedText}>{L("ATLA ⏭")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Dövüş modu: canlı (elle oyna) ya da taktik (izle). */
function ModeSwitch() {
  const live = useLive();
  return (
    <View style={sb.mode}>
      {(
        [
          [true, 'gamepad-variant', L("CANLI DÖVÜŞ")],
          [false, 'eye', L("TAKTİK İZLE")],
        ] as const
      ).map(([v, icon, label]) => (
        <Pressable key={label} onPress={() => setLive(v)} style={[sb.modeBtn, live === v && sb.modeOn]}>
          <Icon name={icon} size={15} color={live === v ? '#fff' : C.dim} />
          <Text style={[sb.modeText, live === v && { color: '#fff' }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function TacticList({ fs, onPick, title }: { fs: FightState; onPick: (t: Tactic) => void; title: string }) {
  const yeni = useLook() === 'yeni';
  const last = fs.oyuncuTaktikGecmisi?.at(-1);
  // Liste raunt arasında da açılır: not sıradaki raunda göre yazılır.
  const sira = fs.durum === 'rauntSonu' ? fs.raunt + 1 : fs.raunt;
  const bilinen = fs.opp.huyBilinen ?? [];
  const not = (t: Tactic) => {
    const e = knownEdge(fs, t, sira);
    return e > 0 ? L("\n🎯 Bildiğin zaafına uyuyor.") : e < 0 ? L("\n⚠️ Bu raunt ona uygun.") : '';
  };
  // Dövüş sporları ligi: yalnızca kurala uygun taktikler; maç her zaman canlı oynanır
  const tacticKeys = fs.mods.kural ? SPORT_TACTICS[fs.mods.kural] : (Object.keys(TACTICS) as Tactic[]);
  return (
    <>
      <Section>{title}</Section>
      <ModeSwitch />
      {bilinen.length ? (
        <Card accent={C.blue}>
          <Text style={sb.habitHead}>{L("BİLDİĞİN ZAAFLAR")}</Text>
          {bilinen.map((h) => (
            <Text key={h} style={sb.habit}>• {HABITS[h].ad()}: {HABITS[h].ipucu()}</Text>
          ))}
        </Card>
      ) : null}
      {tacticKeys.map((t) => {
        if (!yeni) return null;
        const e = knownEdge(fs, t, sira);
        const badges: OptBadge[] = [
          ...(last === t ? [{ text: L("Geçen raunt bunu yaptın, rakip bekliyor olabilir"), color: C.orange, icon: 'alert' as const }] : []),
          ...(e > 0 ? [{ text: L("Bildiğin zaafına uyuyor"), color: C.green, icon: 'target' as const }] : e < 0 ? [{ text: L("Bu raunt ona uygun"), color: '#ff4d5e', icon: 'alert-octagon' as const }] : []),
        ];
        return <FightOption key={t} icon={TACTIC_ICONS[t]} title={tacticText(fs.mods.kural, t).ad} desc={tacticText(fs.mods.kural, t).aciklama} color={TACTIC_COLOR[t]} badges={badges} dim={last === t} onPress={() => onPick(t)} />;
      })}
      {yeni ? null : tacticKeys.map((t) => (
        <Choice
          key={t}
          icon={TACTIC_ICONS[t]}
          label={tacticText(fs.mods.kural, t).ad}
          desc={tacticText(fs.mods.kural, t).aciklama + (last === t ? L("\n⚠️ Geçen raunt bunu yaptın. Rakip bekliyor olabilir.") : '') + not(t)}
          tone={last === t ? 'plain' : 'red'}
          onPress={() => onPick(t)}
        />
      ))}
    </>
  );
}

/** Akışta gösterilen son satıra karşılık gelen durum (yoksa güncel durum). */
function viewAt(fs: FightState, shown: number): FightState {
  if (shown >= fs.log.length || !fs.anlar?.length) return fs;
  const past = fs.anlar.filter((a) => a.i <= shown);
  const a = past[past.length - 1] ?? fs.anlar[0];
  return { ...fs, pPuan: a.pP, oPuan: a.oP, pHasar: a.pH, oHasar: a.oH, pKondisyon: a.pK, oKondisyon: a.oK, vurusSira: a.dk, salon: a.sl ?? fs.salon };
}

/** Salonun sesi: ıslık … ayakta. Ayakta salon baskı yapanı besler, ıslıkta jüri kaçanı cezalandırır. */
function CrowdMeter({ v }: { v: number }) {
  const lbl = v >= 75 ? L("AYAKTA") : v >= 55 ? L("ISINIYOR") : v > 25 ? L("İZLİYOR") : L("ISLIKLIYOR");
  const col = v >= 75 ? C.gold : v > 25 ? C.dim : C.red;
  return (
    <View style={sb.crowd}>
      <Icon name={v <= 25 ? 'bullhorn' : 'account-group'} size={14} color={col} />
      <Text style={sb.crowdK}>{L("SEYİRCİ")}</Text>
      <View style={sb.crowdBg}>
        <View style={[sb.crowdFg, { width: `${Math.max(4, v)}%`, backgroundColor: col }]} />
      </View>
      <Text style={[sb.crowdV, { color: col }]}>{lbl}</Text>
    </View>
  );
}

export function FightScreen({ s, act }: { s: GameState; act: Act }) {
  const fs = s.pending.dovus!;
  const setFs = (fn: (f: typeof fs) => typeof fs) => act((x) => (x.pending.dovus = fn(x.pending.dovus!)));
  const fresh = fs.raunt === 1 && fs.log.length === 0;
  // Maç sonu geçiş reklamı bu maçta gösterilecekse istek şimdi atılır; dövüş sürerken yüklenir.
  useEffect(() => {
    void prepareInterstitial(careerFights(s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Dövüşün başında (bir kez): kafese yürüyüş ve ring anonsu.
  // Lig maçında kariyerin kafes yürüyüşü ve dövüş gecesi kulisi yok (organizasyon bilgisi MMA'ya ait)
  // Boks Modu kariyer maçı: kural boks ama lig maçı değil (kariyer yürüyüşü, kariyer bandı, 3D ring)
  const ligKural = fs.mods.boksKariyer ? undefined : fs.mods.kural;
  const [intro, setIntro] = useState(fresh && !ligKural);
  const [kulis, setKulis] = useState(fresh && !!s.pending.gece);
  // 3D görünüm (ayarlardan): yalnızca MMA maçı, kafes yürüyüşünden sonra 3D sahnede oynanır
  const [mode3d, setMode3d] = useState(() => fresh && is3D() && !ligKural && fs.durum !== 'bitti');
  const [atmo, setAtmo] = useState(false);
  // Maç gecesi sürprizi 3D maçtan önce okunur (3D sahne açılınca ekranı kaplıyor)
  const [olayOk, setOlayOk] = useState(() => !fs.mods.olay);
  const lig = ligKural ? SPORTS[ligKural] : null;
  const org = (lig ? lig.kisa : ORGS[currentOrg(s)].kisa) + (fs.unvanMaci ? L(" · ÜNVAN") : fs.anaMac ? L(" · ANA MAÇ") : '');
  /** Yeni görünüm yayın bandı (canlı dövüş ve taktik izleme aynı) */
  // Gençlik turnuvasında gençlik karnesi, ligde lig karnesi
  const ligRec = ligKural && fs.mods.kural ? (s.genclik ? { ...recOf(s, fs.mods.kural), ...s.genclik.rekor, sira: 11, kemer: false } : recOf(s, fs.mods.kural)) : null;
  const band = lig
    ? {
        ...arenaLook(s),
        org: fs.mods.ligAd ? L("GENÇ") : lig.kisa,
        caption: fs.mods.ligAd ? fs.mods.ligAd.toLocaleUpperCase(LOC) : `${(fs.mods.kural ? sportName(s, fs.mods.kural) : lig.ad()).toLocaleUpperCase(LOC)}${fs.unvanMaci ? ` · ${L("ÜNVAN MAÇI")}` : ''}`,
        pRank: ligRec?.kemer ? 'C' : ligRec && ligRec.sira < 11 ? String(ligRec.sira) : '',
        oRank: fs.opp.champion ? 'C' : fs.opp.rank ? String(fs.opp.rank) : '',
      }
    : {
    ...arenaLook(s),
    sehir: fightCity(s),
    renk: arenaForOrg(currentOrg(s)).renk,
    logo: arenaForOrg(currentOrg(s)).logo,
    org: orgShort(s),
    caption: `${WEIGHT_CLASSES[s.fighter.siklet].ad.toLocaleUpperCase(LOC)} · ${fs.unvanMaci ? L("ÜNVAN MAÇI") : fs.anaMac ? L("ANA MAÇ") : s.pending.gece ? SLOT_LABEL[s.pending.gece.konum] : ORGS[currentOrg(s)].ad.toLocaleUpperCase(LOC)}`,
    pRank: s.sampiyon ? 'C' : s.rank ? String(s.rank) : '',
    oRank: fs.opp.champion ? 'C' : fs.opp.rank ? String(fs.opp.rank) : '',
  };

  // Olaylar tek tek akar; kullanıcı hız seçebilir ya da atlayabilir.
  const [shown, setShown] = useState(fs.log.length);
  const [speed, setSpeed] = useState(1);
  // Kritik anda seçilen hamle için elle oynanan an (BİTİR!, KAÇ!, SIK!…)
  const [qte, setQte] = useState<{ i: number; spec: QteSpec } | null>(null);
  const pickCritical = (i: number) => {
    const o = fs.opp.stats;
    const resist = Math.max(0.2, Math.min(0.42, 0.3 + ((o.yer + o.gures) / 2 - (fs.pStats.yer + fs.pStats.gures) / 2) / 250));
    const spec = qteOn() ? qteFor(fs.kritik!, i, resist) : null;
    if (spec) setQte({ i, spec });
    else setFs((f) => resolveCritical(f, i));
  };
  const roundRef = useRef(fs.raunt);
  useEffect(() => {
    if (fs.raunt !== roundRef.current || fs.log.length < shown) {
      roundRef.current = fs.raunt;
      setShown(0);
    }
  }, [fs.raunt, fs.log.length, shown]);
  useEffect(() => {
    if (shown >= fs.log.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), 1100 / speed);
    return () => clearTimeout(t);
  }, [shown, fs.log.length, speed]);
  const flowing = shown < fs.log.length;
  // Raunt arası: hoca köşede konuşur (spiker sesi açıksa), plan seçilince susar
  const koseSes = !flowing && fs.durum === 'rauntSonu' && fs.kose ? `${fs.raunt}:${fs.kose}` : null;
  useEffect(() => {
    if (!koseSes) return;
    speakCoach(koseSes.slice(koseSes.indexOf(':') + 1));
    return () => stopAnnounce();
  }, [koseSes]);
  const view = viewAt(fs, shown);

  const live = useLive();
  /** Raundu seçilen modda başlat: canlı oynanır ya da akış olarak izlenir. */
  const begin = (f: FightState, t: Tactic) => (live ? startLiveRound(f, t) : chooseTactic(f, t));
  let footer = null;
  if (!flowing && fs.durum === 'rauntSonu')
    footer = <Button label={L("Aynı planla {0}. raunda çık", [fs.raunt + 1])} icon="bell-ring" onPress={() => setFs((f) => begin(nextRound(f), f.taktik ?? 'mesafe'))} />;
  if (!flowing && fs.durum === 'bitti') footer = <Button label={L("Dövüş sonrası")} tone="gold" icon="microphone-variant" onPress={() => act(finishFight)} />;

  return (
    <Screen footer={footer}>
      <Scoreboard fs={view} org={org} pUyruk={s.fighter.uyruk} band={band} />
      {/* Anons bitene kadar kafes beklemede: ilk zil anonstan sonra çalsın. */}
      {intro ? (
        <View style={{ height: 252, marginBottom: 10 }} />
      ) : (
        <View>
          <CageView fs={fs} shown={shown} speed={speed} pLook={s.fighter.gorunum} oLook={lookFor(fs.opp)} arena={lig ? { tier: fs.unvanMaci ? 3 : 1, logo: lig.kisa, renk: lig.renk } : { ...arenaForOrg(currentOrg(s)), tier: arenaTier(s), tint: cityTint(fightCity(s)), sehir: fightCity(s) }} pBuild={buildOf(s.fighter.siklet, s.fighter.kadin)} oBuild={buildOf(s.fighter.siklet, s.fighter.kadin)} />
          {fs.durum !== 'bitti' && shown <= 1 ? <RoundBanner key={fs.raunt} raunt={fs.raunt} max={fs.maxRaunt} /> : null}
          {!flowing && fs.durum === 'rauntSonu' ? <BroadcastBar key={fs.raunt} fs={fs} org={lig ? lig.kisa : ORGS[currentOrg(s)].kisa} /> : null}
        </View>
      )}
      {intro && kulis ? <FightNightIntro s={s} onDone={() => setKulis(false)} onPredict={(p) => act((x) => x.pending.gece && (x.pending.gece.tahmin = p))} /> : null}
      {intro && !kulis ? <WalkoutScene s={s} onDone={() => setIntro(false)} /> : null}
      {mode3d && !intro && olayOk ? (
        <Fight3D
          cfg={{
            mod: fs.mods.boksKariyer ? 'boks' : 'mma',
            raunt: fs.maxRaunt,
            kalite: kalite3D(),
            dil: LANG,
            org: org.toLocaleUpperCase(LOC),
            orgId: lig ? 'cfc' : currentOrg(s),
            a: { ad: fullName(s.fighter), st: stats3D(fs.pStats), o: fighter3D(s.fighter.gorunum ?? lookFor({ id: 'oyuncu', uyruk: s.fighter.uyruk }), playerKit(), bodyScale3D(s.fighter.siklet, s.fighter.boy)) },
            b: { ad: fs.oAd, st: stats3D(fs.opp.stats), o: fighter3D(lookFor(fs.opp), { shorts: '#1f4fbf', trim: '#ffffff', glove: '#1740a8' }, bodyScale3D(s.fighter.siklet)) },
          }}
          onResult={(r) => {
            setMode3d(false);
            setFs((f) => finish3D(f, r));
          }}
          onClose={() => setMode3d(false)}
        />
      ) : null}
      {fresh ? <CoachTip s={s} act={act} id="dovus" /> : null}
      {fresh && fs.mods.olay ? <FightPrompt kicker={L("MAÇ GECESİ SÜRPRİZİ")} text={`${fs.mods.olay.baslik}. ${fs.mods.olay.metin}`} color={fs.mods.olay.yon > 0 ? C.green : C.orange} icon={fs.mods.olay.ikon as IconName} /> : null}
      {mode3d && !intro && !olayOk && fs.mods.olay ? <Button label={L("Kafese çık")} icon="arrow-right" tone="gold" onPress={() => setOlayOk(true)} /> : null}
      {!fresh && view.salon != null ? <CrowdMeter v={view.salon} /> : null}
      {!fresh ? <Momentum fs={view} shown={shown} logLen={fs.log.length} /> : null}

      {fresh ? (
        <Card>
          <View style={sb.faceoff}>
            <View style={{ flex: 1 }}>
              <Text style={[sb.foName, { color: C.red }]}>{upName(fullName(s.fighter), s.fighter.uyruk)}</Text>
              <Text style={sb.foRec}>
                {ligRec ? `${ligRec.g}-${ligRec.m}` : `${s.rekor.g}-${s.rekor.m}-${s.rekor.b}`}
              </Text>
            </View>
            <Text style={sb.vs}>VS</Text>
            <View style={{ flex: 1 }}>
              <Text style={[sb.foName, { color: C.blue, textAlign: 'right' }]}>
                {upName(`${fs.opp.ad} “${fs.opp.lakap}” ${fs.opp.soyad}`, fs.opp.uyruk)}
              </Text>
              <Text style={[sb.foRec, { textAlign: 'right' }]}>{oppRecord(fs.opp)}</Text>
            </View>
          </View>
          {lig ? <P style={{ color: lig.renk, fontFamily: F.semi }}>{lig.kural()}</P> : null}
          <Pressable onPress={() => setAtmo((v) => !v)} style={sb.atmoBtn}>
            <Text style={sb.atmoT}>{atmo ? L("Salon atmosferini gizle") : L("🎙️ Salon atmosferi")}</Text>
            <Icon name={atmo ? 'chevron-up' : 'chevron-down'} size={16} color={C.dim} />
          </Pressable>
          {atmo ? (
            <>
            <P dim>{lig ? (fs.mods.kural === 'grappling' || fs.mods.kural === 'gures' ? L("Işıklar kararıyor. Mindere çıkıyorsun; hakem ikinizi ortaya çağırıyor, tokalaşıyorsunuz.") : L("Işıklar kararıyor. Halatların arasından ringe giriyorsun; hakem ikinizi ortaya çağırıyor.")) : L("Işıklar kararıyor. Spiker mikrofonu kaldırıyor, salon uğulduyor. Kafes kapısı kapanıyor ve hakem ikinizin arasına giriyor.")}</P>
            {thaiCircuit(s, fs.mods.kural) && !fs.mods.ligAd ? (
              <>
                <P>{L("🙏 Wai Kru: ringin dört köşesine eğilip hocana ve atalarına saygını gösteriyorsun. Pi chawa'nın ezgisi yükseliyor.")}</P>
                <P dim>{L("🎲 Kenardaki bahisçiler el işaretleriyle oran bağırıyor. Her temiz diz ve tekmede salon inliyor.")}</P>
              </>
            ) : null}
            <P style={{ fontFamily: F.semi }}>{L("“Kurallar belli. Kendinizi koruyun. Dövüşün!”")}</P>
            </>
          ) : null}
        </Card>
      ) : null}
      {fresh ? <FightNotes notes={fs.mods.notlar} collapsible /> : null}
      {!flowing && fs.durum === 'rauntSonu' ? <FightNotes notes={fs.mods.notlar} collapsible /> : null}

      {flowing ? <Flowing speed={speed} setSpeed={setSpeed} onSkip={() => setShown(fs.log.length)} /> : null}

      {!flowing && fs.durum === 'taktik' && !(mode3d && !olayOk) && <TacticList fs={fs} title={L("OYUN PLANIN: MAÇA NASIL BAŞLAYACAKSIN?")} onPick={(t) => setFs((f) => begin(f, t))} />}
      {fs.durum === 'canli' && !intro ? <LiveFight
          key={fs.raunt}
          fs={fs}
          pLook={s.fighter.gorunum}
          oLook={lookFor(fs.opp)}
          ozel={specialOf(s, fs.mods.kural)}
          band={band}
          onEnd={(r) => setFs((f) => applyLiveRound(f, r))}
        /> : null}

      {!flowing && fs.durum === 'karar' && fs.karar && (
        <>
          {lookNow() === 'yeni' ? (
            <>
              <FightPrompt kicker={L("KARAR ANI")} text={fs.karar.metin} color={C.gold} icon="pause-circle" />
              {fs.karar.secenekler.map((o, i) => (
                <FightOption key={i} n={i + 1} title={o.ad} desc={o.aciklama} color={C.gold} onPress={() => setFs((f) => resolveDecision(f, i))} />
              ))}
            </>
          ) : (
            <>
          <Pulse>
            <Text style={sb.critKicker}>{L("⏸ KARAR ANI")}</Text>
            <Text style={sb.critText}>{fs.karar.metin}</Text>
          </Pulse>
          {fs.karar.secenekler.map((o, i) => (
            <Choice key={i} n={i + 1} label={o.ad} desc={o.aciklama} tone="gold" onPress={() => setFs((f) => resolveDecision(f, i))} />
          ))}
            </>
          )}
        </>
      )}

      {!flowing && fs.durum === 'kritik' && fs.kritik && (
        <>
          {lookNow() === 'yeni' ? (
            <>
              <FightPrompt kicker={L("KRİTİK AN · HIZLI KARAR!")} text={fs.kritikMetni} color={C.red} icon="lightning-bolt" />
              {criticalChoices(fs.kritik, fs.mods.kural).map((i) => ({ o: criticalLabel(fs.kritik!, i, fs.mods.kural), i })).map(({ o, i }) => (
                <FightOption key={i} icon={CRIT_ICONS[fs.kritik!][i]} title={o.ad} desc={o.aciklama} color={[C.red, C.gold, C.blue][i] ?? C.gold} onPress={() => pickCritical(i)} />
              ))}
            </>
          ) : (
            <>
          <Pulse>
            <Text style={sb.critKicker}>{L("⚡ KRİTİK AN")}</Text>
            <Text style={sb.critText}>{fs.kritikMetni}</Text>
          </Pulse>
          <Section>{L("HIZLI KARAR!")}</Section>
          {criticalChoices(fs.kritik, fs.mods.kural).map((i) => ({ o: criticalLabel(fs.kritik!, i, fs.mods.kural), i })).map(({ o, i }) => (
            <Choice key={i} icon={CRIT_ICONS[fs.kritik!][i]} label={o.ad} desc={o.aciklama} tone="gold" onPress={() => pickCritical(i)} />
          ))}
            </>
          )}
          {qte ? (
            <FightQTE
              spec={qte.spec}
              oLook={lookFor(fs.opp)}
              onDone={(q) => {
                const i = qte.i;
                setQte(null);
                setFs((f) => (f.kritik ? resolveCritical(f, i, q) : f));
              }}
            />
          ) : null}
        </>
      )}

      {!flowing && fs.durum === 'rauntSonu' && fs.kose && (
        <>
          <Section>{L("KÖŞE · 60 SANİYE")}</Section>
          <Card accent={C.gold}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Icon name="whistle" size={18} color={C.gold} />
              <Text style={{ color: C.gold, fontFamily: F.display, fontSize: 15, letterSpacing: 1 }}>{s.takim.antrenor.toUpperCase()}</Text>
            </View>
            {fs.kose.split('\n').map((l, i) => (
              <P key={i}>{l}</P>
            ))}
          </Card>
          <BoxCornerOrders fs={fs} onPick={(id) => setFs((f) => applyCornerOrder(f, id))} />
          {canProCutman(fs) ? (
            <AdOffer yer="usta_cutman" icon="medical-bag" title={L("Usta cutman")} desc={L("Reklam izle, ünlü cutman köşene girsin: şişlik iner, baş hasarı -10 (maçta bir kez).")} onReward={() => setFs((f) => proCutman(f))} />
          ) : null}
          <CornerMoment fs={fs} onBreath={(q) => setFs((f) => cornerBreath(f, q))} onCut={(ok) => setFs((f) => cornerCut(f, ok))} />
          {canCornerBoost(fs) ? (
            <AdOffer yer="kose_molasi" icon="lightning-bolt" title={L("Köşe molası")} desc={L("Son raunt geliyor. Reklam izle, köşen seni toparlasın: kondisyon +25.")} onReward={() => setFs((f) => cornerBoost(f))} />
          ) : fs.koseMolasi && fs.durum === 'rauntSonu' && fs.raunt + 1 === fs.maxRaunt ? (
            <P>{L("⚡ Köşe molası: kondisyonun tazelendi, son raunda dinç giriyorsun.")}</P>
          ) : null}
          <TacticList fs={fs} title={L("{0}. RAUNT İÇİN PLANI DEĞİŞTİR", [fs.raunt + 1])} onPick={(t) => setFs((f) => begin(nextRound(f), t))} />
        </>
      )}

      {!flowing && fs.durum === 'bitti' && fs.sonuc ? <ResultReveal r={fs.sonuc} /> : null}

      {!fresh && shown > 0 ? <Feed fs={fs} shown={shown} /> : null}
    </Screen>
  );
}

const sb = StyleSheet.create({
  atmoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  atmoT: { color: C.dim, fontFamily: F.semi, fontSize: 13 },
  crowd: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, paddingHorizontal: 2 },
  crowdK: { color: C.dim, fontFamily: F.bold, fontSize: 10, letterSpacing: 1 },
  crowdBg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#1c1f25', overflow: 'hidden' },
  crowdFg: { height: 6, borderRadius: 3 },
  crowdV: { fontFamily: F.bold, fontSize: 10, letterSpacing: 0.8, minWidth: 70, textAlign: 'right' },
  newBelow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 6 },
  habitHead: { color: C.blue, fontFamily: F.display, fontSize: 12, letterSpacing: 1, marginBottom: 4 },
  habit: { color: C.text, fontFamily: F.body, fontSize: 12, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  corner: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, justifyContent: 'center' },
  cornerSub: { color: 'rgba(255,255,255,0.7)', fontFamily: F.display, fontSize: 9, letterSpacing: 1.5 },
  cornerName: { color: '#fff', fontFamily: F.display, fontSize: 19 },
  center: { width: 70, backgroundColor: '#050608', alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.border },
  org: { color: C.faint, fontFamily: F.display, fontSize: 9, letterSpacing: 1 },
  round: { color: C.gold, fontFamily: F.display, fontSize: 26, lineHeight: 30 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
  dot: { width: 22, height: 5, borderRadius: 3 },
  bars: { flexDirection: 'row', marginTop: 8 },
  cut: { color: C.red, fontFamily: F.semi, fontSize: 11, marginTop: 2 },
  roundChip: { alignSelf: 'flex-start', backgroundColor: C.gold + '1f', borderColor: C.gold + '66', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 10 },
  roundChipText: { color: C.gold, fontFamily: F.display, fontSize: 12, letterSpacing: 1 },
  feedRow: { flexDirection: 'row', gap: 10, marginBottom: 9 },
  feedNew: { backgroundColor: 'rgba(255,255,255,0.04)', marginHorizontal: -8, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 6 },
  momLabel: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 1.2, marginBottom: 3 },
  momBar: { flexDirection: 'row', height: 8, borderRadius: 2, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  flow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 8, padding: 10, marginBottom: 10 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.red },
  flowText: { color: C.text, fontFamily: F.display, fontSize: 13, letterSpacing: 1.5 },
  speed: { borderWidth: 1, borderColor: C.border, borderRadius: 3, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: C.cardAlt },
  speedOn: { backgroundColor: C.red, borderColor: C.red },
  speedText: { color: C.dim, fontFamily: F.display, fontSize: 12, letterSpacing: 0.5 },
  feedDot: { width: 7, height: 7, borderRadius: 4, marginTop: 8 },
  feedText: { flex: 1, color: C.dim, fontFamily: F.body, fontSize: 15, lineHeight: 22 },
  crit: { borderWidth: 2, borderRadius: R, padding: 14, backgroundColor: '#1c1708', marginBottom: 6 },
  critKicker: { color: C.gold, fontFamily: F.display, fontSize: 12, letterSpacing: 2, marginBottom: 4 },
  critText: { color: C.text, fontFamily: F.bold, fontSize: 17, lineHeight: 24 },
  faceoff: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  foName: { fontFamily: F.display, fontSize: 18, lineHeight: 22 },
  foRec: { color: C.dim, fontFamily: F.semi, fontSize: 12, marginTop: 2 },
  vs: { color: C.gold, fontFamily: F.display, fontSize: 28 },
  mode: { flexDirection: 'row', backgroundColor: C.card, borderRadius: 10, borderWidth: 1, borderColor: C.border, padding: 3, marginBottom: 10 },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: 8 },
  modeOn: { backgroundColor: C.red },
  modeText: { color: C.dim, fontFamily: F.display, fontSize: 12, letterSpacing: 1 },
  result: { borderRadius: R, padding: 20, alignItems: 'center', marginTop: 4 },
  resultKicker: { color: 'rgba(255,255,255,0.75)', fontFamily: F.display, fontSize: 13, letterSpacing: 1.5 },
  resultTitle: { color: '#fff', fontFamily: F.display, fontSize: 44, letterSpacing: 2 },
  resultCards: { color: 'rgba(255,255,255,0.75)', fontFamily: F.body, fontSize: 13 },
});
