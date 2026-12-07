// Yeni görünüm: ana menünün üst bölümü (kartlı düzen). Klasik görünümde hiç çizilmez.
// Kariyer büyük kahraman kartı, Efsane Yolları ve Patron yan yana, diğer modlar yana kaydırılan kartlar,
// paket kartı ve süreli fırsat ana menüde (PremiumCard). Satın alma ve reklam akışı değişmez; kartlar mevcut ekranları açar.
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line as SvgLine, LinearGradient as SvgLinear, Path, Pattern, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { STAGE_LABELS } from '../engine/career';
import { WEIGHT_CLASSES } from '../engine/data';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { markLookIntro, setLook, useLookIntro } from '../lookPref';
import { Icon, SLANT, upName, type IconName } from './components';
import { C, F } from './theme';

export type ModeCard = { key: string; title: string; sub: string; color: string; icon: IconName; badge?: string; onPress: () => void };

function Head({ text }: { text: string }) {
  return (
    <View style={s.head}>
      <Text style={s.headText}>{text}</Text>
      <View style={s.headLine} />
    </View>
  );
}

/** Güncellemeden sonra bir kez: yeni görünüm duyurusu ve tek dokunuşla klasiğe dönüş. */
function LookIntro() {
  const show = useLookIntro();
  if (!show) return null;
  return (
    <View style={s.intro}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="palette" size={18} color={C.gold} />
        <Text style={s.introTitle}>{L("Yeni görünüm geldi!")}</Text>
      </View>
      <Text style={s.introText}>{L("Eski görünümü mü seviyorsun? Tek dokunuşla klasik görünüme dönebilirsin. İstediğin zaman Ayarlar › Görünüm'den değiştirebilirsin.")}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={markLookIntro} style={({ pressed }) => [s.introOk, pressed && { opacity: 0.8 }]}>
          <Text style={s.introOkText}>{L("YENİSİ GÜZEL")}</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            markLookIntro();
            setLook('klasik');
          }}
          style={({ pressed }) => [s.introBack, pressed && { opacity: 0.8 }]}
        >
          <Text style={s.introBackText}>{L("KLASİĞE DÖN")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function NewMenuTop({
  cur,
  canContinue,
  onContinue,
  onNewCareer,
  onSettings,
  onLegends,
  onPatron,
  modes,
}: {
  cur: GameState | null;
  canContinue: boolean;
  onContinue: () => void;
  onNewCareer?: () => void;
  onSettings: () => void;
  onLegends: () => void;
  onPatron: () => void;
  modes: ModeCard[];
}) {
  const f = cur?.fighter;
  const pro = cur ? cur.stage !== 'amator' : false;
  const r = cur ? (pro ? cur.rekor : cur.amator) : null;
  const belts = cur ? (cur.kemerler ?? []).filter((b) => b.aktif).length : 0;
  const go = canContinue ? onContinue : onNewCareer;
  return (
    <View>
      {/* Üst çubuk */}
      <View style={s.top}>
        <Text style={s.brand}>YOL</Text>
        <View style={s.brandSlash} />
        <Text style={s.brandSub}>{L("KAFESTEN KEMERE")}</Text>
        <View style={{ flex: 1 }} />
        <Pressable onPress={onSettings} accessibilityLabel={L("Ayarlar")} hitSlop={8} style={({ pressed }) => [s.gear, pressed && { borderColor: C.gold }]}>
          <Icon name="cog" size={20} color={C.text} />
        </Pressable>
      </View>

      <LookIntro />

      <Head text={L("OYNA")} />
      {/* Kariyer kahraman kartı: soyunma odasında kemerli dövüşçü görseli */}
      <Pressable onPress={go} disabled={!go} style={({ pressed }) => [s.hero, pressed && { transform: [{ scale: 0.99 }] }]}>
        <LinearGradient colors={['#141920', '#0b0e12', '#07080a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <Image source={HERO_ART} style={s.heroArt} resizeMode="cover" accessibilityIgnoresInvertColors />
        <LinearGradient pointerEvents="none" colors={['#090b0e', 'rgba(9,11,14,0.85)', 'rgba(9,11,14,0)']} locations={[0, 0.3, 0.62]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} start={{ x: 0, y: 0.6 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={s.heroChips}>
          {r ? <Text style={s.chip}>{`${pro ? '' : L("Amatör ")}${r.g}-${r.m}-${r.b}`}</Text> : null}
          {belts ? <Text style={[s.chip, s.chipGold]}>{L("🏆 {0} KEMER", [belts])}</Text> : null}
        </View>
        <View style={s.heroText}>
          <Text style={[s.heroTitle, SLANT]}>{L("KARİYER\nMODU")}</Text>
          <View style={s.heroBar} />
          {f && canContinue ? (
            <View>
              <Text style={s.heroName} numberOfLines={1}>{upName(`${f.ad} ${f.soyad}`, f.uyruk)}</Text>
              <Text style={s.heroSub} numberOfLines={1}>
                {WEIGHT_CLASSES[f.siklet].ad} · {STAGE_LABELS[cur!.stage].replace(/^Aşama \d · /, '')}
              </Text>
            </View>
          ) : (
            <Text style={s.heroSub}>{L("Sıfırdan UCC şampiyonluğuna. Her karar senin.")}</Text>
          )}
          {go ? <GoldHexButton label={canContinue ? L("DEVAM ET") : L("YENİ KARİYER")} /> : null}
        </View>
      </Pressable>

      {/* Efsane Yolları (çelik levha) + Patron (mavi plan kâğıdı) */}
      <View style={s.pair}>
        <Pressable onPress={onLegends} style={({ pressed }) => [s.pairCard, s.pairSteel, pressed && { borderColor: C.gold }]}>
          <LinearGradient colors={['#7b8087', '#4a4e54', '#2c2f33']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <SteelArt />
          <View style={s.pairText}>
            <Text style={[s.pairTitle, s.pairTitleShadow, SLANT]}>{L("EFSANE\nYOLLARI")}</Text>
            <View style={[s.pairBar, { backgroundColor: C.gold }]} />
            <Text style={[s.pairSub, { color: '#e6dcc0' }]} numberOfLines={1} adjustsFontSizeToFit>{L("Büyük kariyerleri yeniden yaz")}</Text>
          </View>
        </Pressable>
        <Pressable onPress={onPatron} style={({ pressed }) => [s.pairCard, s.pairBlue, pressed && { borderColor: '#9cc3ff' }]}>
          <LinearGradient colors={['#2160a8', '#123b72', '#0a2148']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <BlueprintArt />
          <Text style={s.pairNew}>{L("YENİ")}</Text>
          <View style={s.pairText}>
            <Text style={[s.pairTitle, s.pairTitleShadow, SLANT]}>{L("PATRON\nMODU")}</Text>
            <View style={[s.pairBar, { backgroundColor: '#8fc0ff' }]} />
            <Text style={[s.pairSub, { color: '#cfe0f8' }]} numberOfLines={1} adjustsFontSizeToFit>{L("Kendi organizasyonunu kur")}</Text>
          </View>
        </Pressable>
      </View>

      <Head text={L("DİĞER MODLAR")} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.modes} style={{ marginHorizontal: -16 }}>
        {modes.map((m) => (
          <Pressable key={m.key} onPress={m.onPress} style={({ pressed }) => [s.mode, pressed && { borderColor: m.color }]}>
            <View style={[s.modeTop, { backgroundColor: m.color }]} />
            <View style={[s.modeBlob, { backgroundColor: m.color }]} />
            <Icon name={m.icon} size={22} color={m.color} />
            {m.badge ? <Text style={[s.modeBadge, { color: m.color, borderColor: m.color + '66' }]}>{m.badge}</Text> : null}
            <View style={{ flex: 1 }} />
            <Text style={s.modeTitle} numberOfLines={2}>
              {m.title.toLocaleUpperCase(LOC)}
            </Text>
            <Text style={s.modeSub} numberOfLines={2}>
              {m.sub}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const HERO_ART = require('../../assets/art/menu_kariyer.webp');

/** Altın, iki ucu sivri (altıgen) buton */
function GoldHexButton({ label }: { label: string }) {
  return (
    <View style={s.hexBtn}>
      <Svg width={150} height={46} viewBox="0 0 150 46" style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinear id="hexg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff0b8" />
            <Stop offset="0.45" stopColor="#e9b949" />
            <Stop offset="1" stopColor="#9a6c1d" />
          </SvgLinear>
          <SvgLinear id="hexd" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#7a5414" />
            <Stop offset="1" stopColor="#3d2a08" />
          </SvgLinear>
        </Defs>
        <Polygon points="14,1 136,1 149,23 136,45 14,45 1,23" fill="url(#hexd)" />
        <Polygon points="15,3 135,3 147,23 135,43 15,43 3,23" fill="url(#hexg)" />
        <Polygon points="19,7 131,7 141,23 131,39 19,39 9,23" fill="none" stroke="#7a5414" strokeWidth={1} opacity={0.7} />
        <Polygon points="15,3 135,3 141,13 9,13" fill="#ffffff" opacity={0.25} />
      </Svg>
      <Text style={s.hexText}>{label}</Text>
    </View>
  );
}

/** Çelik levha: fırça çizgileri, kazınmış kupa, devre çizgileri, köşe perçinleri */
function SteelArt() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="brs" patternUnits="userSpaceOnUse" width={120} height={3}>
            <SvgLine x1={0} y1={1} x2={120} y2={1} stroke="#ffffff" strokeWidth={0.5} opacity={0.12} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#brs)" />
        <Path d="M60 150 L95 115 L150 115 M80 160 L110 130 L170 130 M120 160 L135 145 L190 145" stroke="#e7e9ec" strokeWidth={1} fill="none" opacity={0.22} />
        <Circle cx={8} cy={8} r={2.4} fill="#c9ced3" stroke="#222" strokeWidth={0.6} />
        <Circle cx={8} cy={152} r={2.4} fill="#c9ced3" stroke="#222" strokeWidth={0.6} />
      </Svg>
      <View style={s.steelTrophy}>
        <View style={{ position: 'absolute', left: 1, top: 1 }}>
          <Icon name="trophy-outline" size={74} color="#ffffff" />
        </View>
        <Icon name="trophy-outline" size={74} color="#1c1e21" />
      </View>
      <View style={s.steelEdge} />
    </View>
  );
}

/** Mavi plan kâğıdı: kareli zemin ve yukarıdan görülen sekizgen arena çizimi */
function BlueprintArt() {
  const oct = (cx: number, cy: number, r: number) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = ((22.5 + i * 45) * Math.PI) / 180;
      return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r * 0.62).toFixed(1)}`;
    }).join(' ');
  const B = '#cfe3ff';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="bpg" patternUnits="userSpaceOnUse" width={14} height={14}>
            <Path d="M14 0 H0 V14" stroke={B} strokeWidth={0.5} fill="none" opacity={0.18} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#bpg)" />
        <G transform="translate(0 0)">
          <Polygon points={oct(118, 62, 62)} stroke={B} strokeWidth={1} fill="none" opacity={0.45} />
          <Polygon points={oct(118, 62, 50)} stroke={B} strokeWidth={0.8} fill="none" opacity={0.35} strokeDasharray="3 3" />
          <Polygon points={oct(118, 62, 30)} stroke={B} strokeWidth={1.6} fill={B} fillOpacity={0.08} opacity={0.75} />
          <Polygon points={oct(118, 58, 30)} stroke={B} strokeWidth={0.8} fill="none" opacity={0.6} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = ((22.5 + i * 45) * Math.PI) / 180;
            return <SvgLine key={i} x1={118 + Math.cos(a) * 30} y1={62 + Math.sin(a) * 30 * 0.62} x2={118 + Math.cos(a) * 62} y2={62 + Math.sin(a) * 62 * 0.62} stroke={B} strokeWidth={0.6} opacity={0.35} />;
          })}
          <SvgLine x1={118} y1={44} x2={118} y2={80} stroke={B} strokeWidth={0.6} opacity={0.4} />
          <SvgLine x1={90} y1={62} x2={146} y2={62} stroke={B} strokeWidth={0.6} opacity={0.4} />
        </G>
        <SvgText x={150} y={18} fill={B} fillOpacity={0.55} fontSize={7}>
          A-01
        </SvgText>
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  brand: { color: C.text, fontFamily: F.display, fontSize: 30, letterSpacing: 2 },
  brandSlash: { width: 18, height: 4, backgroundColor: C.red, transform: [{ skewX: '-20deg' }], marginTop: 6 },
  brandSub: { color: C.dim, fontFamily: F.displayMed, fontSize: 11, letterSpacing: 2, marginTop: 6 },
  gear: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, marginBottom: 10 },
  headText: { color: C.dim, fontFamily: F.displayMed, fontSize: 12, letterSpacing: 3 },
  headLine: { flex: 1, height: 1, backgroundColor: C.border },
  hero: { height: 300, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#2a2f36' },
  heroArt: { position: 'absolute', right: -10, top: 0, height: 300, width: 312 },
  heroName: { color: C.text, fontFamily: F.bold, fontSize: 16 },
  hexBtn: { width: 150, height: 46, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  hexText: { color: '#3a2606', fontFamily: F.display, fontSize: 17, letterSpacing: 1.5 },
  pairSteel: { borderColor: '#9aa1a9' },
  pairBlue: { borderColor: '#4b84d1' },
  pairTitleShadow: { textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 3, textShadowOffset: { width: 1, height: 2 } },
  steelTrophy: { position: 'absolute', right: 8, top: 10, opacity: 0.55 },
  steelEdge: { position: 'absolute', left: 0, right: 0, top: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.55)' },
  heroChips: { position: 'absolute', left: 16, top: 16, flexDirection: 'row', gap: 6 },
  chip: { color: '#ffd9dc', backgroundColor: 'rgba(70,8,14,0.85)', borderWidth: 1, borderColor: '#c8303a', fontFamily: F.bold, fontSize: 11, letterSpacing: 1, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 3, overflow: 'hidden' },
  chipGold: { backgroundColor: C.gold, color: '#1f1605', borderColor: C.gold },
  heroText: { position: 'absolute', left: 16, bottom: 18, width: '50%', gap: 6 },
  heroTitle: { color: C.text, fontFamily: F.display, fontSize: 38, lineHeight: 40, letterSpacing: 1, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6, textShadowOffset: { width: 1, height: 2 } },
  heroBar: { width: 34, height: 4, backgroundColor: C.text },
  heroSub: { color: '#c9ccd1', fontFamily: F.medium, fontSize: 12, lineHeight: 17 },
  heroBtn: { alignSelf: 'flex-start', backgroundColor: C.text, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 3, marginTop: 4 },
  heroBtnText: { color: C.redDeep, fontFamily: F.display, fontSize: 15, letterSpacing: 1.5 },
  pair: { flexDirection: 'row', gap: 10, marginTop: 10 },
  pairCard: { flex: 1, height: 160, borderRadius: 6, overflow: 'hidden', borderWidth: 1, borderColor: 'transparent' },
  pairIcon: { position: 'absolute', right: 8, top: 10 },
  pairNew: { position: 'absolute', right: 10, top: 10, backgroundColor: C.red, color: '#fff', fontFamily: F.black, fontSize: 10, letterSpacing: 1, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 3, overflow: 'hidden' },
  pairText: { position: 'absolute', left: 12, right: 12, bottom: 12, gap: 5 },
  pairTitle: { color: C.text, fontFamily: F.display, fontSize: 21, lineHeight: 22, letterSpacing: 0.5 },
  pairBar: { width: 22, height: 3 },
  pairSub: { fontFamily: F.medium, fontSize: 11 },
  modes: { gap: 10, paddingHorizontal: 16 },
  mode: { width: 136, height: 156, borderRadius: 6, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, padding: 12, overflow: 'hidden' },
  modeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 4 },
  modeBlob: { position: 'absolute', right: -18, top: -18, width: 90, height: 90, borderRadius: 45, opacity: 0.14 },
  modeBadge: { position: 'absolute', right: 8, top: 12, fontFamily: F.display, fontSize: 10, borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, overflow: 'hidden' },
  modeTitle: { color: C.text, fontFamily: F.display, fontSize: 16, lineHeight: 18, letterSpacing: 0.5 },
  modeSub: { color: C.dim, fontFamily: F.body, fontSize: 11, lineHeight: 14, marginTop: 4 },
  intro: { marginTop: 8, marginBottom: 2, padding: 12, gap: 8, borderRadius: 8, borderWidth: 1, borderColor: C.goldDeep, backgroundColor: '#15110a' },
  introTitle: { color: C.gold, fontFamily: F.display, fontSize: 16, letterSpacing: 0.5 },
  introText: { color: C.dim, fontFamily: F.body, fontSize: 12.5, lineHeight: 18 },
  introOk: { flex: 1, backgroundColor: C.gold, borderRadius: 4, paddingVertical: 10, alignItems: 'center' },
  introOkText: { color: '#1f1605', fontFamily: F.display, fontSize: 13, letterSpacing: 1 },
  introBack: { flex: 1, borderWidth: 1, borderColor: C.border, backgroundColor: C.cardAlt, borderRadius: 4, paddingVertical: 10, alignItems: 'center' },
  introBackText: { color: C.text, fontFamily: F.display, fontSize: 13, letterSpacing: 1 },
});
