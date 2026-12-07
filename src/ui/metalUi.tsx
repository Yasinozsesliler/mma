// Karakter oluşturma için metal arayüz parçaları: karbon fiber zemin, fırçalanmış metal, altın çerçeveli
// sekizgen bayrak ve metal kimlik kartı. Hepsi kodla çizilir (resim dosyası yok), her ülke için aynı çalışır.
import { useId, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient as SvgLinear, Path, Pattern, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { FlagArt } from './flags';
import { F } from './theme';

const sid = (s: string) => s.replace(/[^a-zA-Z0-9]/g, '');

/** Karbon fiber dokusu: kutuyu doldurur (absolute) */
export function Carbon({ style, tint = '#141416', op = 1 }: { style?: ViewStyle; tint?: string; op?: number }) {
  const id = `cb${sid(useId())}`;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} patternUnits="userSpaceOnUse" width={8} height={8}>
            <Rect width={8} height={8} fill={tint} />
            <Rect x={0} y={0} width={4} height={4} fill="#26272b" />
            <Rect x={4} y={4} width={4} height={4} fill="#26272b" />
            <Rect x={0} y={0} width={4} height={1.2} fill="#34363b" />
            <Rect x={4} y={4} width={4} height={1.2} fill="#34363b" />
            <Rect x={4} y={0} width={1.2} height={4} fill="#1d1e21" />
            <Rect x={0} y={4} width={1.2} height={4} fill="#1d1e21" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} opacity={op} />
      </Svg>
    </View>
  );
}

export const METAL = {
  altin: { on: ['#fff0b8', '#f0c24e', '#a8771f', '#e2b245'], off: ['#9a7a34', '#5e4818', '#3b2c0e'], fgOn: '#1a1205', fgOff: '#f1dc9c', edge: '#ffe7a0' },
  gumus: { on: ['#f6f8fa', '#c3c9cf', '#7b828a', '#d2d7dc'], off: ['#6d737a', '#3e4247', '#24272a'], fgOn: '#141618', fgOff: '#e3e6ea', edge: '#ffffff' },
  bronz: { on: ['#f3d095', '#bf8a40', '#6c4517', '#b07a36'], off: ['#6f5228', '#3f2d12', '#22180a'], fgOn: '#1a1205', fgOff: '#e8c48a', edge: '#ffe0b0' },
  kirmizi: { on: ['#ff8a80', '#d8222e', '#7a0b13', '#bd1621'], off: ['#4f141a', '#2c0a0d', '#170507'], fgOn: '#ffffff', fgOff: '#ff6b6b', edge: '#ffb3ad' },
} as const;
export type MetalKind = keyof typeof METAL;

/** Metal buton zemini: degrade, üstte parlama çizgisi, eğik kesim */
export function MetalPlate({ kind, on, children, style }: { kind: MetalKind; on: boolean; children: ReactNode; style?: ViewStyle }) {
  const m = METAL[kind];
  const cols = (on ? m.on : m.off) as unknown as [string, string, ...string[]];
  return (
    <LinearGradient colors={cols} start={{ x: 0, y: 0 }} end={{ x: 0.2, y: 1 }} style={[ms.plate, { borderColor: on ? m.edge : m.off[0], borderBottomColor: on ? m.on[2] : '#000' }, on && ms.plateGlow, style]}>
      <View pointerEvents="none" style={[ms.gloss, { opacity: on ? 0.75 : 0.25 }]} />
      <View pointerEvents="none" style={ms.brush} />
      {children}
    </LinearGradient>
  );
}

function octPts(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = ((22.5 + i * 45) * Math.PI) / 180;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

/** Amblemi direğe yakın bayraklarda amblem sekizgenin içinde kalsın diye bayrak biraz kaydırılır */
const FOCUS: Record<string, number> = { tr: 6, az: 2, us: 6, au: 8, cz: 6, kz: 4 };

/** Altın çerçeveli, parlak sekizgen bayrak rozeti */
export function OctFlag({ code, size = 120 }: { code: string; size?: number }) {
  const u = sid(useId());
  const c = 60;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <SvgLinear id={`g${u}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#fff3c4" />
          <Stop offset="0.3" stopColor="#e7b648" />
          <Stop offset="0.55" stopColor="#8f6418" />
          <Stop offset="0.8" stopColor="#f1cd6a" />
          <Stop offset="1" stopColor="#7a5312" />
        </SvgLinear>
        <SvgLinear id={`s${u}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity="0.08" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </SvgLinear>
        <ClipPath id={`k${u}`}>
          <Polygon points={octPts(c, c, 44)} />
        </ClipPath>
      </Defs>
      {/* Gölge ve altın çerçeve (dış kenar, oluk, iç kenar) */}
      <Polygon points={octPts(c + 1.5, c + 2.5, 57)} fill="#000" opacity={0.55} />
      <Polygon points={octPts(c, c, 57)} fill={`url(#g${u})`} />
      <Polygon points={octPts(c, c, 52)} fill="none" stroke="#5c3f0c" strokeWidth={1.4} opacity={0.8} />
      <Polygon points={octPts(c, c, 49)} fill={`url(#g${u})`} transform="rotate(180 60 60)" />
      <Polygon points={octPts(c, c, 45.5)} fill="#2a1c06" />
      {/* Bayrak */}
      <G clipPath={`url(#k${u})`}>
        <G transform={`translate(${-7.5 + (FOCUS[code] ?? 0)} 15) scale(0.9)`}>
          <FlagArt code={code} />
        </G>
        <Polygon points={octPts(c, c, 44)} fill={`url(#s${u})`} />
        <Path d="M20 44 Q60 26 100 44 L100 16 L20 16 Z" fill="#ffffff" opacity={0.12} />
      </G>
      <Polygon points={octPts(c, c, 44)} fill="none" stroke="#000" strokeWidth={1.2} opacity={0.45} />
      <Polygon points={octPts(c, c, 56)} fill="none" stroke="#fff6d0" strokeWidth={0.8} opacity={0.7} />
    </Svg>
  );
}

/** Metal kimlik kartı: fırçalanmış çelik çerçeve, karbon zemin, sol çelik panel, bayrak rozeti, isim plakası */
export function MetalIdCard({ ovr, kod, siklet, ad, soyad, alt, ulke }: { ovr: number; kod: string; siklet: string; ad: string; soyad: string; alt: string; ulke: string }) {
  const [w, setW] = useState(340);
  const u = sid(useId());
  const H = 232;
  const iw = w - 12;
  const ih = H - 12;
  const plateX = iw * 0.27;
  const plateW = iw * 0.73 - 6;
  const flag = Math.min(128, iw * 0.38);
  return (
    <View style={{ marginBottom: 16 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <LinearGradient colors={['#eef1f4', '#9aa1a9', '#5d636a', '#d9dde1', '#8a9098']} locations={[0, 0.25, 0.5, 0.75, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[ms.idFrame, { height: H }]}>
        <View style={ms.idInner}>
          <Carbon />
          <Svg width={iw} height={ih} style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgLinear id={`st${u}`} x1="0" y1="0" x2="1" y2="0.3">
                <Stop offset="0" stopColor="#c9ced3" />
                <Stop offset="0.35" stopColor="#8d939a" />
                <Stop offset="0.6" stopColor="#b8bdc3" />
                <Stop offset="1" stopColor="#5f656c" />
              </SvgLinear>
              <SvgLinear id={`pl${u}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#1b1c1f" />
                <Stop offset="1" stopColor="#060607" />
              </SvgLinear>
              <Pattern id={`br${u}`} patternUnits="userSpaceOnUse" width={6} height={3}>
                <Line x1={0} y1={1} x2={6} y2={1} stroke="#ffffff" strokeWidth={0.4} opacity={0.25} />
              </Pattern>
            </Defs>
            {/* Sol çelik panel, çapraz kesik kenarlı */}
            <Polygon points={`0,0 ${iw * 0.46},0 ${iw * 0.22},${ih} 0,${ih}`} fill={`url(#st${u})`} />
            <Polygon points={`0,0 ${iw * 0.46},0 ${iw * 0.22},${ih} 0,${ih}`} fill={`url(#br${u})`} />
            <Line x1={iw * 0.46} y1={0} x2={iw * 0.22} y2={ih} stroke="#f4f6f8" strokeWidth={2} opacity={0.8} />
            <Line x1={iw * 0.46 + 3} y1={0} x2={iw * 0.22 + 3} y2={ih} stroke="#000" strokeWidth={2} opacity={0.6} />
            {/* Üst orta çentik */}
            <Path d={`M${iw * 0.3} 0 L${iw * 0.33} 9 L${iw * 0.67} 9 L${iw * 0.7} 0 Z`} fill="#9aa1a9" />
            <Path d={`M${iw * 0.33} 9 L${iw * 0.67} 9`} stroke="#f4f6f8" strokeWidth={1} opacity={0.7} />
            {/* İsim plakası: eğik köşeli, çelik kenarlı */}
            <Path d={`M${plateX} ${ih} L${plateX + 22} ${ih - 66} L${plateX + plateW - 6} ${ih - 66} L${plateX + plateW + 6} ${ih} Z`} fill={`url(#pl${u})`} stroke="#b9bec4" strokeWidth={2.2} />
            <Path d={`M${plateX + 24} ${ih - 62} L${plateX + plateW - 8} ${ih - 62}`} stroke="#ffffff" strokeWidth={0.8} opacity={0.25} />
          </Svg>
          {/* Sol sütun: genel puan, ülke kodu, sıklet */}
          <View style={[ms.idLeft, { width: iw * 0.26 }]}>
            <Text style={ms.idOvr}>{ovr}</Text>
            <Text style={ms.idOvrL}>GNL</Text>
            <View style={ms.idDiv} />
            <Text style={ms.idKod}>{kod}</Text>
            <Text style={ms.idSik}>{siklet}</Text>
          </View>
          <View style={[ms.idFlag, { right: iw * 0.05 }]} accessibilityLabel={ulke}>
            <OctFlag code={kod.toLowerCase()} size={flag} />
          </View>
          <View style={[ms.idPlate, { left: plateX + 18, width: plateW - 18 }]}>
            <Text style={ms.idName} numberOfLines={1} adjustsFontSizeToFit>
              {ad} <Text style={{ color: '#f3cf6b' }}>{soyad}</Text>
            </Text>
            <Text style={ms.idSub} numberOfLines={1} adjustsFontSizeToFit>
              {alt}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const ms = StyleSheet.create({
  plate: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 6, borderRadius: 7, borderWidth: 1.2, overflow: 'hidden', transform: [{ skewX: '-8deg' }] },
  plateGlow: { shadowColor: '#f3cf6b', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  gloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.18)' },
  brush: { position: 'absolute', left: 0, right: 0, top: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.7)' },
  idFrame: { borderRadius: 16, padding: 6, shadowColor: '#000', shadowOpacity: 0.7, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  idInner: { flex: 1, borderRadius: 11, overflow: 'hidden', backgroundColor: '#101012', borderWidth: 1, borderColor: '#2b2d31' },
  idLeft: { position: 'absolute', left: 0, top: 14, alignItems: 'center' },
  idOvr: { color: '#f3cf6b', fontFamily: F.display, fontSize: 58, lineHeight: 62, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3, textShadowOffset: { width: 1, height: 2 } },
  idOvrL: { color: '#7a5a14', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 2.4, marginTop: -4 },
  idDiv: { width: 40, height: 1.5, backgroundColor: '#7a5a14', marginVertical: 9 },
  idKod: { color: '#202326', fontFamily: F.display, fontSize: 22, letterSpacing: 1 },
  idSik: { color: '#3d4247', fontFamily: F.display, fontSize: 11, letterSpacing: 1, marginTop: 2 },
  idFlag: { position: 'absolute', top: 14 },
  idPlate: { position: 'absolute', bottom: 8, alignItems: 'center', paddingHorizontal: 6 },
  idName: { color: '#fff', fontFamily: F.display, fontSize: 28, lineHeight: 33, letterSpacing: 0.5, transform: [{ skewX: '-6deg' }] },
  brk: { position: 'absolute', width: 18, height: 18 },
  brkH: { position: 'absolute', left: 0, top: 0, height: 4, borderTopLeftRadius: 2 },
  brkV: { position: 'absolute', left: 0, top: 0, width: 4, borderTopLeftRadius: 2 },
  brkTip: { position: 'absolute', left: 0, top: 0, width: 6, height: 6, backgroundColor: '#e7b94e', borderTopLeftRadius: 2 },
  bpFrame: { borderRadius: 8, padding: 1.6 },
  bpOn: { shadowColor: '#e7b94e', shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  bpInner: { borderRadius: 7, overflow: 'hidden' },
  bpGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.45)' },
  tileOuter: { borderRadius: 8, padding: 1.8 },
  tileGlow: { shadowColor: '#e7b94e', shadowOpacity: 0.55, shadowRadius: 9, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  tileInner: { borderRadius: 6.5, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fbOuter: { borderRadius: 9, padding: 2 },
  fbRedGlow: { shadowColor: '#ff2a35', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  fbInner: { borderRadius: 7.5, paddingVertical: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fbText: { fontFamily: F.display, fontSize: 21, letterSpacing: 1.2, transform: [{ skewX: '-8deg' }], textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  idSub: { color: '#c9ccd1', fontFamily: F.semi, fontSize: 9.5, letterSpacing: 0.6, marginTop: 1 },
});

/* ---------------- Salon kartı: işlemeli metal levha ve sekizgen amblem ---------------- */

export type PlateTier = 'altin' | 'koyu' | 'pas';

/** Basit sabit tohumlu rastgele (pas lekeleri her çizimde aynı yerde dursun) */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

/** Kartın zemini: işlemeli koyu metal (desen + ortada madalyon), seçiliyken bronz tonlu, düşük salonda paslı çelik */
export function GymPlateBg({ tier, on, seed = 1 }: { tier: PlateTier; on: boolean; seed?: number }) {
  const u = sid(useId());
  const pas = tier === 'pas' && !on;
  const base = on ? ['#3a2c14', '#1d160b', '#0d0b08'] : pas ? ['#8d8a86', '#6b6763', '#4d4945'] : ['#2a2a2d', '#18181b', '#0c0c0e'];
  const ink = pas ? '#2b2622' : on ? '#e7b94e' : '#9a9aa2';
  const r = seeded(seed * 97 + 13);
  const spots = pas ? Array.from({ length: 34 }, () => ({ x: r() * 100, y: r() * 100, rr: 3 + r() * 12, o: 0.15 + r() * 0.3 })) : [];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinear id={`g${u}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={base[0]} />
            <Stop offset="0.5" stopColor={base[1]} />
            <Stop offset="1" stopColor={base[2]} />
          </SvgLinear>
          {/* Kıvrımlı işleme deseni */}
          <Pattern id={`d${u}`} patternUnits="userSpaceOnUse" width={44} height={44}>
            <Path d="M22 4 C30 4 34 12 28 16 C24 19 19 15 22 11 M22 40 C14 40 10 32 16 28 C20 25 25 29 22 33 M4 22 C4 14 12 10 16 16 C19 20 15 25 11 22 M40 22 C40 30 32 34 28 28 C25 24 29 19 33 22" stroke={ink} strokeWidth={1.1} fill="none" opacity={0.5} />
            <Circle cx={22} cy={22} r={2.2} fill={ink} opacity={0.35} />
            <Circle cx={0} cy={0} r={1.6} fill={ink} opacity={0.3} />
            <Circle cx={44} cy={44} r={1.6} fill={ink} opacity={0.3} />
          </Pattern>
          <RadialGradient id={`r${u}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#7a3410" stopOpacity="0.9" />
            <Stop offset="0.6" stopColor="#5a2a10" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#5a2a10" stopOpacity="0" />
          </RadialGradient>
          <Pattern id={`b${u}`} patternUnits="userSpaceOnUse" width={200} height={3}>
            <Line x1={0} y1={1} x2={200} y2={1} stroke="#ffffff" strokeWidth={0.5} opacity={pas ? 0.18 : 0.05} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#g${u})`} />
        <Rect width="100%" height="100%" fill={`url(#d${u})`} opacity={pas ? 0.35 : on ? 0.38 : 0.42} />
        <Rect width="100%" height="100%" fill={`url(#b${u})`} />
        {/* Ortada madalyon halkaları */}
        <Circle cx="50%" cy="50%" r={78} stroke={ink} strokeWidth={1.4} fill="none" opacity={pas ? 0.25 : 0.35} />
        <Circle cx="50%" cy="50%" r={70} stroke={ink} strokeWidth={6} fill="none" opacity={pas ? 0.1 : 0.16} strokeDasharray="3 5" />
        <Circle cx="50%" cy="50%" r={60} stroke={ink} strokeWidth={1} fill="none" opacity={pas ? 0.2 : 0.3} />
        {spots.map((p, i) => (
          <Ellipse key={i} cx={`${p.x}%`} cy={`${p.y}%`} rx={p.rr * 1.6} ry={p.rr} fill={`url(#r${u})`} opacity={p.o + 0.15} />
        ))}
      </Svg>
      {/* Kenar ışığı ve köşe gölgesi */}
      <LinearGradient colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.35)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const BADGE = {
  altin: ['#fff1b8', '#e3ad3f', '#8a5f17', '#f3cf6b', '#6e4a10'],
  bronz: ['#e2b98a', '#9a6a38', '#4e3216', '#b98a54', '#3d2610'],
  celik: ['#f2f4f6', '#a8aeb5', '#5b6168', '#c6cbd0', '#40454b'],
} as const;
export type BadgeKind = keyof typeof BADGE;

/** Sekizgen metal amblem (kabartmalı kenar, perçinler); ikon üstüne ayrıca konur */
export function OctBadge({ kind, size = 110, children }: { kind: BadgeKind; size?: number; children?: ReactNode }) {
  const u = sid(useId());
  const c = BADGE[kind];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 120 120" style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinear id={`a${u}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c[0]} />
            <Stop offset="0.3" stopColor={c[1]} />
            <Stop offset="0.55" stopColor={c[2]} />
            <Stop offset="0.8" stopColor={c[3]} />
            <Stop offset="1" stopColor={c[4]} />
          </SvgLinear>
          <SvgLinear id={`i${u}`} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={c[3]} />
            <Stop offset="0.6" stopColor={c[1]} />
            <Stop offset="1" stopColor={c[2]} />
          </SvgLinear>
        </Defs>
        <Polygon points={octPts(61.5, 63, 57)} fill="#000" opacity={0.6} />
        <Polygon points={octPts(60, 60, 57)} fill={`url(#a${u})`} />
        <Polygon points={octPts(60, 60, 50)} fill={`url(#a${u})`} transform="rotate(180 60 60)" />
        <Polygon points={octPts(60, 60, 44)} fill={`url(#i${u})`} />
        <Polygon points={octPts(60, 60, 44)} fill="none" stroke="#000" strokeOpacity={0.45} strokeWidth={1.4} />
        <Polygon points={octPts(60, 60, 56)} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={0.8} />
        {/* Perçinler */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = ((i * 45) * Math.PI) / 180;
          return <Circle key={i} cx={60 + Math.cos(a) * 49} cy={60 + Math.sin(a) * 49} r={2} fill={c[0]} stroke="#000" strokeOpacity={0.4} strokeWidth={0.6} />;
        })}
        <Path d="M22 48 Q60 24 98 48 L96 30 Q60 12 24 30 Z" fill="#ffffff" opacity={0.14} />
      </Svg>
      {children}
    </View>
  );
}

/* ---------------- Köşe braketli çelik panel, çelik karo ve metal alt butonlar ---------------- */

/** Fırçalanmış koyu çelik panel; dört köşede kırmızı-altın braket */
export function BracketPanel({ children, style, accent = '#c81e28', on }: { children: ReactNode; style?: ViewStyle; accent?: string; on?: boolean }) {
  const k = 18;
  const corner = (pos: ViewStyle, rot: string) => (
    <View pointerEvents="none" style={[ms.brk, pos, { transform: [{ rotate: rot }] }]}>
      <View style={[ms.brkH, { width: k, backgroundColor: accent }]} />
      <View style={[ms.brkV, { height: k, backgroundColor: accent }]} />
      <View style={ms.brkTip} />
    </View>
  );
  return (
    <View style={[{ padding: 3 }, style]}>
      <LinearGradient colors={['#8d939a', '#3c4046', '#6b7178', '#2a2d31']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[ms.bpFrame, on && ms.bpOn]}>
        <LinearGradient colors={['#34373c', '#202226', '#151618']} start={{ x: 0, y: 0 }} end={{ x: 0.3, y: 1 }} style={ms.bpInner}>
          <View pointerEvents="none" style={ms.bpGloss} />
          {children}
        </LinearGradient>
      </LinearGradient>
      {corner({ left: 0, top: 0 }, '0deg')}
      {corner({ right: 0, top: 0 }, '90deg')}
      {corner({ right: 0, bottom: 0 }, '180deg')}
      {corner({ left: 0, bottom: 0 }, '270deg')}
    </View>
  );
}

/** Altın çerçeveli yuvarlak madalyon (ikon için) */
export function GoldMedallion({ size = 56, children }: { size?: number; children?: ReactNode }) {
  return (
    <LinearGradient colors={['#fff0b8', '#d9a53c', '#7d5813', '#f1cd6a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, padding: 3.5, shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } }}>
      <LinearGradient colors={['#3a2c10', '#17120a']} style={{ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#5c4313' }}>
        {children}
      </LinearGradient>
    </LinearGradient>
  );
}

/** Kabartmalı çelik karo (seçiliyken kırmızı, altın kenarlı) */
export function MetalTile({ on, children, style }: { on: boolean; children: ReactNode; style?: ViewStyle }) {
  return (
    <LinearGradient colors={on ? ['#f3cf6b', '#8a5f17', '#e7b94e'] : ['#a3a9b0', '#454a50', '#7b8188']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[ms.tileOuter, on && ms.tileGlow, style]}>
      <LinearGradient colors={on ? ['#b8222c', '#7a0f17', '#4a080d'] : ['#4a4f56', '#2c3035', '#1d2024']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={ms.tileInner}>
        <View pointerEvents="none" style={[ms.bpGloss, { opacity: on ? 0.5 : 0.35 }]} />
        {children}
      </LinearGradient>
    </LinearGradient>
  );
}

/** Alt çubuk butonu: çelik çerçeve, içi çelik (geri), kırmızı (devam) ya da altın (başla) */
export function FooterMetalButton({ label, tone, onPress, disabled }: { label: string; tone: 'celik' | 'kirmizi' | 'altin'; onPress: () => void; disabled?: boolean }) {
  const inner = tone === 'kirmizi' ? ['#e0313c', '#a3121c', '#5e0910'] : tone === 'altin' ? ['#fbe3a0', '#e3ad3f', '#9a6c1d'] : ['#4d535a', '#2c3035', '#1a1c20'];
  const fg = tone === 'altin' ? '#1f1605' : tone === 'kirmizi' ? '#f3e9e6' : '#d6d9de';
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={({ pressed }) => [{ opacity: disabled ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      <LinearGradient colors={['#c5cad0', '#5d636a', '#9aa1a9', '#3b3f44']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[ms.fbOuter, tone === 'kirmizi' && ms.fbRedGlow]}>
        <LinearGradient colors={inner as unknown as [string, string, string]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={ms.fbInner}>
          <View pointerEvents="none" style={[ms.bpGloss, { opacity: 0.55 }]} />
          <Text style={[ms.fbText, { color: fg }]}>{label}</Text>
        </LinearGradient>
      </LinearGradient>
    </Pressable>
  );
}

