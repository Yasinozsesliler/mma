// Animasyon stüdyosu (yalnızca web, ?studyo): oyunun iskeletli dövüşçüleri ve sahne çizimleriyle hikâye sahneleri.
// Zaman dışarıdan sürülür: window.__T (sn) ve 'studyo-t' olayı; puppeteer her karede zamanı ayarlayıp ekran görüntüsü alır.
// Sahne: window.__SAHNE (SAHNELER anahtarı). Çıktı 1080×1920 (tarayıcıda 540×960 @2x).
import { Oswald_700Bold } from '@expo-google-fonts/oswald/700Bold';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Image as SvgImage, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import type { Appearance } from '../engine/types';
import { Figure, HIP_H, lerpPose, POSES, type Kit, type Pose, type PoseName } from '../ui/rig';

const W = 1080;
const H = 1920;
const ART = {
  gym: require('../../assets/art/gym.jpg'),
  salon: require('../../assets/art/camp_salon.jpg'),
  sehir: require('../../assets/art/scene_sehir.jpg'),
  ev: require('../../assets/art/camp_ev.jpg'),
  oda: require('../../assets/art/office.jpg'),
};

// ---------- Karakterler ----------
type Kisi = { look: Appearance; kit: Kit; build: number; k: number };
const LOOK = (o: Partial<Appearance>): Appearance => ({ ten: 2, sac: 'kisa', sacRenk: 0, goz: 0, sakal: 'yok', yara: false, dovme: false, ...o });
export const KISI: Record<string, Kisi> = {
  // Can, 12 yaşında: küçük ve ince, lacivert tişört
  can: { look: LOOK({ ten: 2, sac: 'kisa', sacRenk: 1, goz: 0, yuz: 0, kas: 1 }), kit: { shorts: '#2c4f8a', trim: '#e9edf5', glove: '#000', ref: true }, build: -1.1, k: 6.4 },
  // Mert, 14: daha iri, kırmızı antrenman tişörtü, kendinden emin
  mert: { look: LOOK({ ten: 1, sac: 'yanayrik', sacRenk: 0, goz: 1, yuz: 1, kas: 2 }), kit: { shorts: '#b3262f', trim: '#ffffff', glove: '#b3262f', ust: 'rash', bare: true }, build: -0.55, k: 7.2 },
  // Antrenman kıyafetiyle (eldivenli) Can ve Mert
  canE: { look: LOOK({ ten: 2, sac: 'kisa', sacRenk: 1, goz: 0, yuz: 0, kas: 1 }), kit: { shorts: '#2c4f8a', trim: '#e9edf5', glove: '#b3262f', ust: 'rash' }, build: -1.1, k: 6.4 },
  mertE: { look: LOOK({ ten: 1, sac: 'yanayrik', sacRenk: 0, goz: 1, yuz: 1, kas: 2 }), kit: { shorts: '#b3262f', trim: '#ffffff', glove: '#1b1b1b', ust: 'rash' }, build: -0.55, k: 7.2 },
  // Can'ın annesi
  anne: { look: LOOK({ ten: 2, sac: 'topuz', sacRenk: 2, goz: 0, kadin: true, yuz: 0 }), kit: { shorts: '#6d3f5e', trim: '#ffffff', glove: '#000', ref: true }, build: 0, k: 7.3 },
  // Şampiyon: iri, kirli sakal, siyah-altın eşofman
  sampiyon: { look: LOOK({ ten: 1, sac: 'kisa', sacRenk: 0, goz: 0, sakal: 'kirli', yuz: 1, kas: 2, burun: 1 }), kit: { shorts: '#0d0d0f', trim: '#d4a017', glove: '#000', ref: true }, build: 0.75, k: 8.5 },
  sampiyonE: { look: LOOK({ ten: 1, sac: 'kisa', sacRenk: 0, goz: 0, sakal: 'kirli', yuz: 1, kas: 2, burun: 1 }), kit: { shorts: '#0d0d0f', trim: '#d4a017', glove: '#d4a017' }, build: 0.75, k: 7.2 },
  // Can'ın babası: koyu palto, kirli sakal, yorgun bakış
  baba: { look: LOOK({ ten: 2, sac: 'kisa', sacRenk: 1, goz: 0, sakal: 'kirli', yuz: 1, kas: 1, burun: 1 }), kit: { shorts: '#1b1d24', trim: '#3a3d47', glove: '#000', ref: true }, build: 0.35, k: 7.8 },
  // Rıza Hoca: gri saç, bıyık, koyu eşofman
  hoca: { look: LOOK({ ten: 3, sac: 'kisa', sacRenk: 7, goz: 0, sakal: 'biyik', yuz: 1, kas: 2, burun: 2 }), kit: { shorts: '#22314d', trim: '#ffffff', glove: '#000', ref: true }, build: 0.5, k: 8.2 },
};

// ---------- Pozlar ----------
const base: Pose = POSES.stance as Pose;
const P = (o: Partial<Pose>): Pose => ({ ...base, ...o });
export const POZ: Record<string, Pose> = {
  ...(POSES as Record<PoseName, Pose>),
  dur: P({ torso: 2, head: 0, aL1: 8, aL2: 14, aR1: -6, aR2: 14, lL1: 6, lL2: 2, lR1: -6, lR2: 2 }),
  durBak: P({ torso: 0, head: -10, aL1: 8, aL2: 14, aR1: -6, aR2: 14, lL1: 6, lL2: 2, lR1: -6, lR2: 2 }),
  yuru1: P({ torso: 6, head: 0, aL1: -22, aL2: 20, aR1: 24, aR2: 24, lL1: 24, lL2: 6, lR1: -20, lR2: 26 }),
  yuru2: P({ torso: 6, head: 0, aL1: 24, aL2: 24, aR1: -22, aR2: 20, lL1: -20, lL2: 26, lR1: 24, lR2: 6 }),
  yumrukSik: P({ torso: 4, head: -4, aL1: 30, aL2: 120, aR1: 8, aR2: 14, lL1: 8, lL2: 2, lR1: -8, lR2: 2 }),
  gul: P({ torso: -10, head: -22, aL1: 30, aL2: 70, aR1: 20, aR2: 70, lL1: 8, lL2: 2, lR1: -8, lR2: 2 }),
  elBel: P({ torso: -2, head: -4, aL1: 34, aL2: -100, aR1: 30, aR2: -100, lL1: 10, lL2: 2, lR1: -10, lR2: 2 }),
  isaret: P({ torso: 2, head: -2, aL1: 92, aL2: 4, aR1: -4, aR2: 14, lL1: 8, lL2: 2, lR1: -8, lR2: 2 }),
  cagir: P({ torso: 4, head: 0, aL1: 70, aL2: 70, aR1: -4, aR2: 14, lL1: 8, lL2: 2, lR1: -8, lR2: 2 }),
  at: P({ torso: 14, head: 0, aL1: 120, aL2: 10, aR1: -10, aR2: 20, lL1: 16, lL2: 6, lR1: -12, lR2: 4, x: 4 }),
  atHazir: P({ torso: -6, head: -4, aL1: -40, aL2: 40, aR1: 0, aR2: 20, lL1: 6, lL2: 2, lR1: -10, lR2: 4 }),
  zipla: P({ y: -3, lL2: 18, lR2: 20 }),
};

// ---------- Anahtar karelerle canlandırma ----------
type Key = { t: number; p: string | Pose; o?: Partial<Pose>; X?: number; Y?: number };
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const pz = (k: Key): Pose => ({ ...(typeof k.p === 'string' ? POZ[k.p] : k.p), ...(k.o ?? {}) });
function anim(keys: Key[], t: number) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const u = b === a || b.t <= a.t ? 0 : ease(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))));
  // X/Y: tanımsızsa önceki tanımlı değer
  const val = (f: 'X' | 'Y') => {
    let va = 0, vb: number | undefined;
    for (let j = i; j >= 0; j--) if (keys[j][f] != null) { va = keys[j][f]!; break; }
    vb = b[f] ?? va;
    return va + (vb - va) * u;
  };
  return { pose: lerpPose(pz(a), pz(b), u), X: val('X'), Y: val('Y') };
}
/** Yürüme döngüsü: t0..t1 arasında X0→X1, adım süresi */
export function yuru(t0: number, t1: number, X0: number, X1: number, adim = 0.32): Key[] {
  const out: Key[] = [];
  const n = Math.max(2, Math.round((t1 - t0) / adim));
  for (let i = 0; i <= n; i++) out.push({ t: t0 + ((t1 - t0) * i) / n, p: i === n ? 'dur' : i % 2 ? 'yuru1' : 'yuru2', X: X0 + ((X1 - X0) * i) / n });
  return out;
}

const FLOOR = 1560;
function Aktor({ kim, keys, t, f = 1, floor = FLOOR, ol = 1, hasar = 0 }: { kim: string; keys: Key[]; t: number; f?: 1 | -1; floor?: number; ol?: number; hasar?: number }) {
  const c = KISI[kim];
  const { pose, X, Y } = anim(keys, t);
  const k = c.k * ol;
  const gx = X + f * k * pose.x;
  const gy = floor - HIP_H * k + k * pose.y + Y;
  return (
    <G>
      <Ellipse cx={X} cy={floor + 6} rx={24 * k} ry={5 * k} fill="#000" opacity={0.3} />
      <G transform={`translate(${gx} ${gy}) scale(${f * k} ${k}) rotate(${pose.rot})`}>
        <Figure p={{ ...pose, rot: 0 }} look={c.look} kit={c.kit} build={c.build} hasar={hasar} />
      </G>
    </G>
  );
}

// Konuşurken baş sallama (konuşma aralıkları)
const kon = (t: number, ar: [number, number][]) => (ar.some(([a, b]) => t >= a && t <= b) ? Math.sin(t * 19) * 3 + Math.sin(t * 7) * 2 : 0);

// ---------- Sahne parçaları ----------
const Arka = ({ src, iw, ih, x = 0, y = 0, s = 1, dim = 0 }: { src: number; iw: number; ih: number; x?: number; y?: number; s?: number; dim?: number }) => {
  const sc = (H / ih) * s;
  const w = iw * sc;
  return (
    <G>
      <SvgImage href={src} x={(W - w) / 2 + x} y={y} width={w} height={ih * sc} preserveAspectRatio="none" />
      {dim ? <Rect x={0} y={0} width={W} height={H} fill="#000" opacity={dim} /> : null}
    </G>
  );
};

/** Ağır torba: zincirle asılı, vuruşla sallanır */
function Torba({ x, y, aci, renk = '#7a1f1f' }: { x: number; y: number; aci: number; renk?: string }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${aci})`}>
      <Line x1={0} y1={-420} x2={0} y2={0} stroke="#2a2a2a" strokeWidth={10} />
      <Rect x={-95} y={0} width={190} height={560} rx={70} fill={renk} />
      <Rect x={-95} y={0} width={60} height={560} rx={40} fill="#000" opacity={0.18} />
      <Rect x={-98} y={70} width={196} height={26} fill="#1b1b1b" opacity={0.6} />
      <Rect x={-98} y={460} width={196} height={26} fill="#1b1b1b" opacity={0.6} />
    </G>
  );
}

/** Mini kafes maçı (vitrindeki televizyonda): küçük iki figür döngüde vuruşuyor */
function TvMac({ t }: { t: number }) {
  const cyc = (t * 1.4) % 2;
  const a = cyc < 0.35 ? 'cross' : cyc < 0.7 ? 'stance' : cyc < 1.05 ? 'hook' : cyc < 1.4 ? 'stance' : cyc < 1.7 ? 'bodyKick' : 'stance';
  const b = cyc < 0.35 ? 'hurt' : cyc < 1.05 && cyc > 0.7 ? 'reel' : 'stance';
  const k = 2.1;
  const mk = (p: string, X: number, f: number, look: Appearance, kit: Kit) => (
    <G transform={`translate(${X} ${150 - HIP_H * k}) scale(${f * k} ${k})`}>
      <Figure p={POZ[p]} look={look} kit={kit} build={0.2} />
    </G>
  );
  return (
    <G>
      <Rect x={0} y={0} width={360} height={220} fill="#0d1220" />
      <Ellipse cx={180} cy={170} rx={190} ry={40} fill="#e8e8e8" opacity={0.9} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <Line key={i} x1={i * 60} y1={0} x2={i * 60} y2={170} stroke="#556" strokeWidth={2} opacity={0.6} />)}
      {mk(a, 140, 1, LOOK({ ten: 2, sac: 'kazik', sakal: 'kirli' }), { shorts: '#c0392b', trim: '#fff', glove: '#c0392b' })}
      {mk(b, 225, -1, LOOK({ ten: 5, sac: 'kel', sakal: 'tam' }), { shorts: '#1f4fbf', trim: '#fff', glove: '#1740a8' })}
      <Rect x={0} y={0} width={360} height={220} fill="url(#tvParla)" />
    </G>
  );
}

function Yagmur({ t, op = 0.35 }: { t: number; op?: number }) {
  return (
    <G opacity={op}>
      {Array.from({ length: 90 }, (_, i) => {
        const x = (i * 137.5) % W;
        const sp = 1500 + (i % 7) * 120;
        const y = ((i * 211 + t * sp) % (H + 200)) - 100;
        return <Line key={i} x1={x} y1={y} x2={x - 10} y2={y + 46} stroke="#cfe3ff" strokeWidth={3} />;
      })}
    </G>
  );
}

const Defsler = () => (
  <Defs>
    <LinearGradient id="tvParla" x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
      <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
    </LinearGradient>
    <RadialGradient id="tvIsik" cx="0.5" cy="0.5" r="0.5">
      <Stop offset="0" stopColor="#8fb4ff" stopOpacity="0.55" />
      <Stop offset="1" stopColor="#8fb4ff" stopOpacity="0" />
    </RadialGradient>
    <LinearGradient id="sabah" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#f6c48a" />
      <Stop offset="1" stopColor="#e9e0cf" />
    </LinearGradient>
    <LinearGradient id="kaldirim" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#2a2d36" />
      <Stop offset="1" stopColor="#14161b" />
    </LinearGradient>
    <LinearGradient id="altKarart" x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor="#000" stopOpacity="0" />
      <Stop offset="1" stopColor="#000" stopOpacity="0.85" />
    </LinearGradient>
    <RadialGradient id="vinyet" cx="0.5" cy="0.5" r="0.75">
      <Stop offset="0.55" stopColor="#000" stopOpacity="0" />
      <Stop offset="1" stopColor="#000" stopOpacity="0.85" />
    </RadialGradient>
    <RadialGradient id="spot" cx="0.5" cy="0.5" r="0.5">
      <Stop offset="0" stopColor="#ffe2a8" stopOpacity="0.5" />
      <Stop offset="1" stopColor="#ffe2a8" stopOpacity="0" />
    </RadialGradient>
  </Defs>
);

// ---------- Yazılar (altyazı, başlık, karar kartı) ----------
const fade = (t: number, a: number, b: number, f = 0.18) => Math.max(0, Math.min(1, (t - a) / f, (b - t) / f));
const RENK: Record<string, string> = { can: '#6fa8ff', mert: '#ff6b6b', hoca: '#f2c14e', anne: '#e59bd0', sampiyon: '#ffb703', sampiyonE: '#ffb703', baba: '#c9ced6', yabanci: '#c9ced6', '': '#ffffff' };
const AD: Record<string, string> = { can: 'CAN', mert: 'MERT', hoca: 'RIZA HOCA', anne: 'ANNESİ', baba: 'YABANCI', yabanci: '???', sampiyon: 'ŞAMPİYON', '': '' };
/** Altyazı: [başlangıç, bitiş, konuşan, metin] (sahne içi saniye) */
type Alt = [number, number, string, string];
function Altyazi({ t, list, y = 1330 }: { t: number; list: Alt[]; y?: number }) {
  const a = list.find(([s, e]) => t >= s - 0.05 && t <= e + 0.25);
  if (!a) return null;
  const [s, e, kim, metin] = a;
  const op = fade(t, s - 0.05, e + 0.25, 0.12);
  // satırlara böl (yaklaşık 26 karakter)
  const sat: string[] = [];
  for (const w of metin.split(' ')) {
    if (!sat.length || (sat[sat.length - 1] + ' ' + w).length > 26) sat.push(w);
    else sat[sat.length - 1] += ' ' + w;
  }
  const h = 40 + sat.length * 74 + (kim ? 50 : 0);
  return (
    <G opacity={op}>
      <Rect x={70} y={y} width={940} height={h} rx={28} fill="#0b0c10" opacity={0.78} />
      {kim ? <SvgText x={110} y={y + 62} fontFamily="Oswald_700Bold" fontSize={40} fill={RENK[kim]} letterSpacing={4}>{AD[kim]}</SvgText> : null}
      {sat.map((l, i) => (
        <SvgText key={i} x={540} y={y + (kim ? 50 : 0) + 92 + i * 74} fontFamily="Oswald_700Bold" fontSize={60} fill={kim ? '#ffffff' : '#ffe7b0'} textAnchor="middle">{l}</SvgText>
      ))}
    </G>
  );
}
function Baslik({ t, a, b, metin }: { t: number; a: number; b: number; metin: string }) {
  const op = fade(t, a, b, 0.3);
  if (!op) return null;
  return (
    <G opacity={op}>
      <Rect x={0} y={190} width={W} height={300} fill="#000" opacity={0.45} />
      <SvgText x={540} y={300} fontFamily="Oswald_700Bold" fontSize={70} fill="#e63946" textAnchor="middle" letterSpacing={30}>YOL</SvgText>
      <SvgText x={540} y={420} fontFamily="Oswald_700Bold" fontSize={metin.length > 20 ? 76 : 96} fill="#ffffff" textAnchor="middle" letterSpacing={metin.length > 20 ? 2 : 4}>{metin}</SvgText>
    </G>
  );
}
function KararKart({ t, a, k, soru }: { t: number; a: number; k: [string, string][]; soru?: [string, string] }) {
  if (t < a) return null;
  const u = (d: number) => ease(Math.max(0, Math.min(1, (t - a - d) / 0.35)));
  const kart = (i: number, ust: string, alt: string, y: number, d: number) => (
    <G opacity={u(d)} transform={`translate(${(1 - u(d)) * -200} 0)`}>
      <Rect x={90} y={y} width={900} height={170} rx={26} fill="#15161c" stroke="#f2c14e" strokeWidth={6} />
      <Circle cx={185} cy={y + 85} r={52} fill="none" stroke="#f2c14e" strokeWidth={6} />
      <SvgText x={185} y={y + 108} fontFamily="Oswald_700Bold" fontSize={64} fill="#f2c14e" textAnchor="middle">{i}</SvgText>
      <SvgText x={270} y={y + 82} fontFamily="Oswald_700Bold" fontSize={62} fill="#ffffff" letterSpacing={2}>{ust}</SvgText>
      <SvgText x={272} y={y + 132} fontFamily="Oswald_700Bold" fontSize={34} fill="#b9b2a6" letterSpacing={1}>{alt}</SvgText>
    </G>
  );
  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill="#000" opacity={0.5 * u(0)} />
      <G opacity={u(0)}>
        <Rect x={330} y={300} width={420} height={70} rx={14} fill="#f2c14e" />
        <SvgText x={540} y={352} fontFamily="Oswald_700Bold" fontSize={44} fill="#111" textAnchor="middle" letterSpacing={6}>KARAR ANI</SvgText>
        <SvgText x={540} y={490} fontFamily="Oswald_700Bold" fontSize={92} fill="#ffffff" textAnchor="middle">{soru ? soru[0] : 'SEN OLSAN'}</SvgText>
        <SvgText x={540} y={600} fontFamily="Oswald_700Bold" fontSize={92} fill="#f2c14e" textAnchor="middle">{soru ? soru[1] : 'NE YAPARDIN?'}</SvgText>
      </G>
      {kart(1, k[0][0], k[0][1], 700, 0.9)}
      {kart(2, k[1][0], k[1][1], 900, 1.5)}
    </G>
  );
}
function Son({ t, a, sonraki, ek }: { t: number; a: number; sonraki: number; ek?: string }) {
  if (t < a) return null;
  const u = ease(Math.max(0, Math.min(1, (t - a) / 0.4)));
  return (
    <G opacity={u}>
      <Rect x={90} y={1120} width={900} height={150} rx={26} fill="#e63946" />
      <SvgText x={540} y={1222} fontFamily="Oswald_700Bold" fontSize={66} fill="#fff" textAnchor="middle" letterSpacing={1}>YORUMLARA YAZ: 1 Mİ, 2 Mİ?</SvgText>
      <SvgText x={540} y={1360} fontFamily="Oswald_700Bold" fontSize={46} fill="#ffe7b0" textAnchor="middle" letterSpacing={3}>{`ÇOĞUNLUK NE DERSE BÖLÜM ${sonraki} ÖYLE BAŞLAR`}</SvgText>
      <G opacity={ease(Math.max(0, Math.min(1, (t - a - 1.0) / 0.4)))}>
        {ek ? <SvgText x={540} y={1450} fontFamily="Oswald_700Bold" fontSize={56} fill="#f2c14e" textAnchor="middle" letterSpacing={2}>{ek}</SvgText> : null}
        <SvgText x={540} y={ek ? 1525 : 1450} fontFamily="Oswald_700Bold" fontSize={40} fill="#ffffff" opacity={0.85} textAnchor="middle" letterSpacing={2}>OYUNDA KARARLARI SEN VER · YOL: KAFESTEN KEMERE</SvgText>
      </G>
    </G>
  );
}
/** Atılan eldivenler (kırmızı, bağcıklı çift) */
function Eldiven({ x, y, aci }: { x: number; y: number; aci: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${aci})`}>
      <Ellipse cx={-34} cy={0} rx={44} ry={36} fill="#b3262f" />
      <Ellipse cx={-34} cy={-8} rx={30} ry={18} fill="#d1404a" />
      <Rect x={-58} y={26} width={48} height={28} rx={8} fill="#f2f2f2" />
      <Ellipse cx={40} cy={10} rx={44} ry={36} fill="#a01f28" />
      <Rect x={18} y={36} width={48} height={28} rx={8} fill="#e6e6e6" />
    </G>
  );
}

/** Salonun boks ringi: arka halatlar (figürlerden önce) ve ön halatlar (sonra) ayrı çizilir */
const RING_Y = 1470;
function RingArka({ altin = false }: { altin?: boolean }) {
  return (
    <G>
      <Polygon points={`60,${RING_Y + 20} 1020,${RING_Y + 20} 900,${RING_Y - 120} 180,${RING_Y - 120}`} fill={altin ? '#2b2b33' : '#3d5a8a'} />
      {altin ? <SvgText x={540} y={RING_Y - 32} fontFamily="Oswald_700Bold" fontSize={70} fill="#d4a017" opacity={0.55} textAnchor="middle" letterSpacing={20}>YOL</SvgText> : null}
      <Polygon points={`60,${RING_Y + 20} 1020,${RING_Y + 20} 1020,${RING_Y + 150} 60,${RING_Y + 150}`} fill={altin ? '#111' : '#1d2c4a'} />
      <Rect x={60} y={RING_Y + 60} width={960} height={14} fill={altin ? '#d4a017' : '#e63946'} opacity={0.8} />
      {altin ? <SvgText x={540} y={RING_Y + 128} fontFamily="Oswald_700Bold" fontSize={44} fill="#ffd166" textAnchor="middle" letterSpacing={8}>ŞAMPİYONLUK GECESİ</SvgText> : null}
      {[180, 900].map((x) => <Rect key={x} x={x - 9} y={RING_Y - 560} width={18} height={440} fill={altin ? '#d4a017' : '#c9c9c9'} />)}
      {[0, 1, 2].map((i) => <Line key={i} x1={180} y1={RING_Y - 520 + i * 120} x2={900} y2={RING_Y - 520 + i * 120} stroke={altin ? '#d4a017' : '#e63946'} strokeWidth={7} />)}
    </G>
  );
}
function RingOn({ altin = false }: { altin?: boolean }) {
  return (
    <G>
      {[60, 1020].map((x) => <Rect key={x} x={x - 14} y={RING_Y - 520} width={28} height={540} fill={altin ? '#e0b12a' : '#e5e5e5'} />)}
      {[0, 1, 2].map((i) => <Line key={i} x1={60} y1={RING_Y - 440 + i * 140} x2={1020} y2={RING_Y - 440 + i * 140} stroke={i === 1 ? '#f5f5f5' : altin ? '#e0b12a' : '#e63946'} strokeWidth={13} opacity={0.95} />)}
    </G>
  );
}

// ---------- Şampiyonluk arenası (Bölüm 8) ----------
const hs = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const KALABALIK = Array.from({ length: 10 }, (_, r) => {
  const n = 30 + r * 3; const y = 640 + r * 64; const rr = 14 + r * 1.7;
  return { y, rr, kafa: Array.from({ length: n }, (_, i) => ({ x: -520 + (i + 0.5) * (2120 / n) + (hs(r * 100 + i) - 0.5) * 26, dy: (hs(r * 77 + i * 3) - 0.5) * 10, ton: hs(r * 31 + i * 7), faz: hs(r * 13 + i) * 6.28 })) };
});
const FLASLAR = Array.from({ length: 70 }, (_, i) => ({ x: -500 + hs(i * 9.1) * 2080, y: 650 + hs(i * 4.7) * 600, faz: hs(i * 2.3) * 40 }));
function Arena({ t, ekran = ['ŞAMPİYONLUK MAÇI', 'MERT  vs  ŞAMPİYON'], coskun = 0.5, ekranOp = 1 }: { t: number; ekran?: string[] | null; coskun?: number; ekranOp?: number }) {
  const lambalar = [-120, 230, 850, 1200];
  return (
    <G>
      <Defs>
        <LinearGradient id="arSpot" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff6dc" stopOpacity="0.55" /><Stop offset="1" stopColor="#fff6dc" stopOpacity="0" /></LinearGradient>
        <RadialGradient id="arHale" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#ffd98a" stopOpacity="0.45" /><Stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></RadialGradient>
        <LinearGradient id="arEkran" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1b0f2e" /><Stop offset="1" stopColor="#3a0d14" /></LinearGradient>
        <LinearGradient id="arAlev" x1="0" y1="1" x2="0" y2="0"><Stop offset="0" stopColor="#fff3b0" /><Stop offset="0.35" stopColor="#ffb703" /><Stop offset="0.75" stopColor="#e85d04" stopOpacity="0.85" /><Stop offset="1" stopColor="#9d0208" stopOpacity="0" /></LinearGradient>
      </Defs>
      <Rect x={-800} y={-800} width={2680} height={3600} fill="#06060c" />
      {/* tavan: ışık iskelesi */}
      <Rect x={-700} y={-80} width={2480} height={26} fill="#22222c" />
      {Array.from({ length: 22 }, (_, i) => <Circle key={i} cx={-640 + i * 112} cy={-50} r={13} fill="#fff2c8" opacity={0.75 + 0.25 * Math.sin(t * 5 + i)} />)}
      {ekran ? (
        <G opacity={ekranOp}>
      
      <Line x1={260} y1={-54} x2={260} y2={120} stroke="#333" strokeWidth={6} />
      <Line x1={820} y1={-54} x2={820} y2={120} stroke="#333" strokeWidth={6} />
      <Rect x={110} y={110} width={860} height={420} rx={14} fill="#ffb703" opacity={0.25 + 0.1 * Math.sin(t * 3)} />
      <Rect x={130} y={130} width={820} height={380} rx={10} fill="url(#arEkran)" stroke="#d4a017" strokeWidth={8} />
      <SvgText x={540} y={240} fontFamily="Oswald_700Bold" fontSize={44} fill="#ffd166" textAnchor="middle" letterSpacing={10}>★ YOL ★</SvgText>
      <SvgText x={540} y={350} fontFamily="Oswald_700Bold" fontSize={86} fill="#fff" textAnchor="middle" letterSpacing={3}>{ekran[0]}</SvgText>
      <SvgText x={540} y={450} fontFamily="Oswald_700Bold" fontSize={58} fill="#ffb703" textAnchor="middle" letterSpacing={4}>{ekran[1]}</SvgText>
        </G>
      ) : null}
      {/* yan pankartlar */}
      {[-330, 1410].map((x) => (
        <G key={x}>
          <Rect x={x - 90} y={60} width={180} height={520} fill="#9d0208" />
          <Rect x={x - 90} y={60} width={180} height={16} fill="#d4a017" />
          <SvgText x={x} y={300} fontFamily="Oswald_700Bold" fontSize={96} fill="#ffd166" textAnchor="middle">YOL</SvgText>
          <SvgText x={x} y={380} fontFamily="Oswald_700Bold" fontSize={34} fill="#fff" textAnchor="middle" letterSpacing={3}>KEMER</SvgText>
        </G>
      ))}
      {/* tribünler */}
      {KALABALIK.map((row, r) => (
        <G key={r}>
          <Rect x={-800} y={row.y + row.rr * 0.6} width={2680} height={64} fill={r % 2 ? '#101019' : '#0c0c14'} />
          {row.kafa.map((k, i) => {
            const zip = Math.abs(Math.sin(t * (6 + coskun * 4) + k.faz)) * (4 + coskun * 10);
            const y = row.y + k.dy - zip;
            const c = k.ton < 0.33 ? '#1f1d2b' : k.ton < 0.66 ? '#2a2333' : '#191a24';
            return (
              <G key={i}>
                <Rect x={k.x - row.rr * 1.25} y={y + row.rr * 0.7} width={row.rr * 2.5} height={row.rr * 2.4} rx={row.rr * 0.8} fill={c} />
                <Circle cx={k.x} cy={y} r={row.rr} fill={c} />
                {k.ton > 0.9 && coskun > 0.3 ? <Line x1={k.x + row.rr} y1={y + row.rr} x2={k.x + row.rr * 1.6} y2={y - row.rr * 1.8 - zip} stroke={c} strokeWidth={row.rr * 0.7} strokeLinecap="round" /> : null}
              </G>
            );
          })}
        </G>
      ))}
      {/* telefon / foto flaşları */}
      {FLASLAR.map((f, i) => {
        const v = Math.sin(t * (2 + coskun * 3) + f.faz);
        return v > 0.9 - coskun * 0.12 ? <G key={i}><Circle cx={f.x} cy={f.y} r={22} fill="#fff" opacity={0.18} /><Circle cx={f.x} cy={f.y} r={7} fill="#fff" /></G> : null;
      })}
      {/* ring üstü hale + spot ışıkları */}
      <Ellipse cx={540} cy={RING_Y - 250} rx={900} ry={700} fill="url(#arHale)" />
      {lambalar.map((lx, i) => {
        const hx = 540 + Math.sin(t * 0.8 + i * 1.7) * 280;
        return <Polygon key={i} points={`${lx - 18},-40 ${lx + 18},-40 ${hx + 170},${RING_Y + 60} ${hx - 170},${RING_Y + 60}`} fill="url(#arSpot)" opacity={0.42} />;
      })}
    </G>
  );
}
/** Ön sıra seyirci siluetleri (ring önü) */
function OnSira({ t, y = 1780 }: { t: number; y?: number }) {
  return (
    <G>
      <Rect x={-800} y={y + 40} width={2680} height={1200} fill="#030305" />
      {Array.from({ length: 22 }, (_, i) => {
        const x = -560 + i * 105 + (hs(i * 5) - 0.5) * 30; const r = 34 + hs(i) * 10;
        const zip = Math.abs(Math.sin(t * 7 + i)) * 14; const kol = hs(i * 11) > 0.6;
        return (
          <G key={i}>
            <Rect x={x - r * 1.4} y={y - zip + r * 0.8} width={r * 2.8} height={600} rx={r} fill="#030305" />
            <Circle cx={x} cy={y - zip} r={r} fill="#030305" />
            {kol ? <Line x1={x + r} y1={y + r - zip} x2={x + r * 1.5} y2={y - r * 2.6 - zip * 1.5} stroke="#030305" strokeWidth={r * 0.6} strokeLinecap="round" /> : null}
            {hs(i * 7) > 0.8 && Math.sin(t * 4 + i * 3) > 0.6 ? <G><Circle cx={x + r * 1.5} cy={y - r * 2.6 - zip * 1.5} r={30} fill="#fff" opacity={0.2} /><Circle cx={x + r * 1.5} cy={y - r * 2.6 - zip * 1.5} r={9} fill="#fff" /></G> : null}
          </G>
        );
      })}
    </G>
  );
}
/** Piroteknik alev sütunu (ring kenarlarında) */
function Alev({ t, at, x, sure = 1.3 }: { t: number; at: number; x: number; sure?: number }) {
  const u = (t - at) / sure;
  if (u < 0 || u > 1) return null;
  const h = 900 * Math.sin(Math.min(1, u * 3) * Math.PI / 2) * (u > 0.7 ? (1 - u) / 0.3 : 1);
  const y0 = RING_Y + 160; const fl = Math.sin(t * 40 + x) * 30;
  return (
    <G>
      <Ellipse cx={x} cy={y0 - h * 0.45} rx={260} ry={h * 0.6 + 50} fill="#ff7b00" opacity={0.22} />
      <Path d={`M${x - 60} ${y0} Q${x - 110} ${y0 - h * 0.5} ${x + fl} ${y0 - h} Q${x + 110} ${y0 - h * 0.5} ${x + 60} ${y0} Z`} fill="url(#arAlev)" />
      <Path d={`M${x - 30} ${y0} Q${x - 55} ${y0 - h * 0.35} ${x - fl * 0.5} ${y0 - h * 0.7} Q${x + 55} ${y0 - h * 0.35} ${x + 30} ${y0} Z`} fill="#fff3b0" opacity={0.85} />
      {Array.from({ length: 14 }, (_, i) => <Circle key={i} cx={x + (hs(i + x) - 0.5) * 260 * u} cy={y0 - h * (0.5 + hs(i * 3 + x) * 0.6) - u * 120} r={5 + hs(i) * 6} fill="#ffd166" opacity={1 - u} />)}
      <Rect x={x - 55} y={y0} width={110} height={60} fill="#222" />
    </G>
  );
}
const flash = (t: number, a: number) => (t >= a && t < a + 0.25 ? 0.7 * (1 - (t - a) / 0.25) : 0);

// ---------- Sinematik fragman parçaları ----------
/** Sinema şeritleri + karartma (vinyet) */
const Sinema = ({ op = 1 }: { op?: number }) => (
  <G>
    <Rect x={0} y={0} width={W} height={H} fill="url(#vinyet)" opacity={op} />
    <Rect x={0} y={1200} width={W} height={570} fill="url(#altKarart)" />
    <Rect x={0} y={0} width={W} height={150} fill="#000" />
    <Rect x={0} y={H - 150} width={W} height={150} fill="#000" />
  </G>
);
/** Sinematik yazı: harf aralıklı, yumuşak giriş/çıkış */
function Yazi({ t, a, b, metin, y, size = 92, renk = '#ffffff', ls = 10 }: { t: number; a: number; b: number; metin: string; y: number; size?: number; renk?: string; ls?: number }) {
  const op = fade(t, a, b, 0.25);
  if (!op) return null;
  const k = 1 + (1 - Math.min(1, (t - a) / 0.6)) * 0.06;
  return (
    <G opacity={op} transform={`translate(540 ${y}) scale(${k}) translate(-540 ${-y})`}>
      <SvgText x={540} y={y} fontFamily="Oswald_700Bold" fontSize={size} fill={renk} textAnchor="middle" letterSpacing={ls}>{metin}</SvgText>
    </G>
  );
}
/** Oyundan görsel (web'de /ek/ altından) */
const Resim = ({ href, x, y, w, h, op = 1 }: { href: string; x: number; y: number; w: number; h: number; op?: number }) => (
  <SvgImage href={`/ek/${href}`} x={x} y={y} width={w} height={h} opacity={op} preserveAspectRatio="xMidYMid slice" />
);
const kare = (dir: string, t: number, start = 0, rate = 1, max = 271) => `${dir}/${String(Math.min(max, Math.max(1, Math.floor((start + t * rate) * 30) + 1))).padStart(5, '0')}.jpg`;

// ---------- Sahneler (t: sahne içi saniye) ----------
type Sahne = (t: number) => { kam?: { x: number; y: number; s: number }; el: React.ReactNode };
const lin = (t: number, a: number, b: number, v0: number, v1: number) => v0 + (v1 - v0) * ease(Math.max(0, Math.min(1, (t - a) / (b - a))));

/** Montaj sahnesinin köşe etiketi (bölüme göre değişir) */
const MONTAJ_ETIKET = { v: ['06:00', '1. AY', '3. AY'] };
const montajIle = (et: string[], t: number) => { const eski = MONTAJ_ETIKET.v; MONTAJ_ETIKET.v = et; const r = SAHNELER.b2bmontaj(t); MONTAJ_ETIKET.v = eski; return r; };

export 
// Bölüm 6: torbaya vururken el kırılır (c: kırılma anı)
const kirik = (t: number, c: number, acilis: boolean) => {
  const hits = [c - 0.5, c - 0.25, c].filter((x) => x > 0);
  const v = hits.filter((x) => t >= x).pop();
  const aci = v == null ? 0 : Math.sin((t - v) * 9) * Math.exp(-(t - v) * 3) * 10;
  const kara = acilis && t > 2.15;
  return {
    kam: { x: lin(t, c, c + 0.8, -40, 40), y: lin(t, c, c + 0.8, 60, 160), s: lin(t, c, c + 0.8, 1.3, 1.6) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.5} />
        <Ellipse cx={560} cy={1100} rx={500} ry={600} fill="#fff3d6" opacity={0.08} />
        <Torba x={700} y={560} aci={aci} />
        <Aktor kim="canE" t={t} hasar={0.3} keys={[{ t: 0, p: 'stance', X: 440 }, ...hits.flatMap((h, i) => [{ t: h - 0.12, p: 'stance' }, { t: h, p: i % 2 ? 'hook' : 'cross' }]), { t: c + 0.12, p: 'hurt', o: { aR1: 60, aR2: 120, aL1: 80, aL2: 110, head: 20 } }, { t: c + 0.45, p: 'dejected', o: { aR1: 60, aR2: 120, head: 24 } }]} />
        <Aktor kim="hoca" t={t} keys={[{ t: 0, p: 'dur', X: -200 }, ...yuru(c + 0.5, c + 1.3, -200, 220, 0.25), { t: c + 1.5, p: 'dur', o: { head: 14 + kon(t, acilis ? [] : [[c + 0.85, c + 2.65]]) }, X: 220 }]} />
        <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#c1121f" opacity={flash(t, c) * 0.7} />
        {kara ? <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" /> : null}
      </G>
    ),
  };
};

// Bölüm 7: haber yayını (şampiyonun açıklaması) — tam ekran ya da küçük ekranda
const Yayin = ({ t, kon2 }: { t: number; kon2: [number, number][] }) => {
  const fl = [0.1, 0.45, 0.9, 1.5, 2.1, 2.6, 3.3, 3.9].map((a, i) => ({ a, x: [180, 860, 300, 760, 120, 940, 420, 700][i], y: [700, 640, 1100, 900, 1300, 1180, 560, 1250][i] }));
  return (
    <G>
      <Arka src={ART.gym} iw={1200} ih={1000} dim={0.72} />
      <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#0d2a66" opacity={0.35} />
      <G transform={`translate(540 1380) scale(${1.25 + t * 0.03}) translate(-540 -1380)`}>
        <Aktor kim="sampiyon" t={t} keys={[{ t: 0, p: 'dur', o: { head: 2 + kon(t, kon2) }, X: 540 }]} />
        <Rect x={612} y={900} width={10} height={700} fill="#222" />
        <Ellipse cx={600} cy={890} rx={26} ry={34} fill="#333" />
      </G>
      {fl.map((f, i) => { const u = (((t - f.a) % 2.2) + 2.2) % 2.2; return u < 0.18 ? <Circle key={i} cx={f.x} cy={f.y} r={90} fill="#fff" opacity={0.85 * (1 - u / 0.18)} /> : null; })}
      <Rect x={0} y={1380} width={W} height={96} fill="#c1121f" />
      <Rect x={0} y={1380} width={300} height={96} fill="#fff" />
      <SvgText x={150} y={1446} fontFamily="Oswald_700Bold" fontSize={52} fill="#c1121f" textAnchor="middle">SON DAKİKA</SvgText>
      <SvgText x={330} y={1446} fontFamily="Oswald_700Bold" fontSize={50} fill="#fff">CAN DEMİR MAÇI ERTELEDİ</SvgText>
      <Rect x={0} y={1476} width={W} height={64} fill="#0b0c10" />
      <SvgText x={1080 - ((t * 220) % 2200)} y={1520} fontFamily="Oswald_700Bold" fontSize={38} fill="#ffcf5a">ŞAMPİYON: “KAÇTI. ÇÜNKÜ KORKTU.”   •   TARAFTARLAR İKİYE BÖLÜNDÜ   •   KEMER MAÇI BELİRSİZ</SvgText>
    </G>
  );
};

// Bölüm 8: oyundaki gibi maç göstergesi (isimler, can barları, raunt saati) — ekran koordinatında
const Hud = ({ tr, hpA, hpB, raunt, saat }: { tr: string; hpA: number; hpB: number; raunt: string; saat: string }) => (
  <G transform={tr}>
    <Rect x={40} y={70} width={1000} height={150} rx={22} fill="#0b0c10" opacity={0.82} />
    <SvgText x={70} y={118} fontFamily="Oswald_700Bold" fontSize={40} fill="#fff">MERT</SvgText>
    <SvgText x={1010} y={118} fontFamily="Oswald_700Bold" fontSize={40} fill="#ffb703" textAnchor="end">ŞAMPİYON 18-0</SvgText>
    <Rect x={70} y={140} width={400} height={28} rx={8} fill="#333" />
    <Rect x={70} y={140} width={400 * hpA} height={28} rx={8} fill={hpA > 0.35 ? '#2ecc71' : '#e63946'} />
    <Rect x={610} y={140} width={400} height={28} rx={8} fill="#333" />
    <Rect x={610 + 400 * (1 - hpB)} y={140} width={400 * hpB} height={28} rx={8} fill={hpB > 0.35 ? '#2ecc71' : '#e63946'} />
    <Rect x={482} y={86} width={116} height={110} rx={14} fill="#c1121f" />
    <SvgText x={540} y={134} fontFamily="Oswald_700Bold" fontSize={38} fill="#fff" textAnchor="middle">{raunt}</SvgText>
    <SvgText x={540} y={178} fontFamily="Oswald_700Bold" fontSize={34} fill="#fff" textAnchor="middle">{saat}</SvgText>
  </G>
);
const ekranTr = (k: { x: number; y: number; s: number }, qx = 540, qy = 960) => `translate(${(qx - 540 - k.x) / k.s + 540} ${(qy - 960 - k.y) / k.s + 960}) scale(${1 / k.s})`;
const SAHNELER: Record<string, Sahne> = {
  // Karakter tanıtım/deneme
  test: (t) => ({
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.15} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', X: 230 }]} />
        <Aktor kim="mert" t={t} keys={[{ t: 0, p: 'elBel', X: 560 }]} f={-1} />
        <Aktor kim="hoca" t={t} keys={[{ t: 0, p: 'isaret', X: 870 }]} f={-1} />
      </G>
    ),
  }),

  // 1) Gece, yağmur: vitrindeki televizyonda kafes maçı; Can izliyor (6.0 sn; n1 0.7'de)
  vitrin: (t) => {
    const s = lin(t, 0, 6, 1, 1.22);
    return {
      kam: { x: lin(t, 0, 6, 0, -120), y: lin(t, 0, 6, 0, -160), s },
      el: (
        <G>
          <Arka src={ART.sehir} iw={1200} ih={1000} y={-260} />
          <Rect x={420} y={560} width={760} height={1020} fill="#1b1d24" />
          <Rect x={420} y={560} width={760} height={110} fill="#2a2f3b" />
          <SvgText x={800} y={645} fontSize={64} fontFamily="Oswald_700Bold" fill="#ffcf5a" textAnchor="middle" letterSpacing={6}>ELEKTRONİK</SvgText>
          <Rect x={470} y={720} width={640} height={640} fill="#0b0d12" stroke="#3a3f4c" strokeWidth={14} />
          <Ellipse cx={790} cy={980} rx={520} ry={420} fill="url(#tvIsik)" opacity={0.7 + Math.sin(t * 9) * 0.08} />
          <G transform="translate(540 820) scale(1.4)">
            <Rect x={-14} y={-14} width={388} height={248} rx={10} fill="#111" />
            <TvMac t={t} />
          </G>
          <Rect x={640} y={1160} width={300} height={20} fill="#222" />
          <Rect x={760} y={1180} width={60} height={60} fill="#222" />
          <Rect x={470} y={720} width={640} height={640} fill="url(#tvParla)" />
          <Rect x={0} y={1560} width={W} height={360} fill="url(#kaldirim)" />
          <Rect x={0} y={1556} width={W} height={10} fill="#3c404c" />
          <Ellipse cx={600} cy={1640} rx={420} ry={40} fill="#8fb4ff" opacity={0.12 + Math.sin(t * 9) * 0.03} />
          <Aktor kim="can" t={t} keys={[{ t: 0, p: 'durBak', o: { head: -14 + Math.sin(t * 1.3) * 2 }, X: 300 }, { t: 4.4, p: 'durBak', o: { head: -16 } }, { t: 5.1, p: 'yumrukSik' }]} />
          <Yagmur t={t} />
        </G>
      ),
    };
  },

  // 2) Sabah: salonun kapısı, Can yürüyerek gelir (3.9 sn)
  kapi: (t) => ({
    kam: { x: lin(t, 0, 3.9, 60, -40), y: 0, s: 1.02 },
    el: (
      <G>
        <Rect x={-200} y={0} width={W + 400} height={H} fill="url(#sabah)" />
        <Rect x={120} y={260} width={1000} height={1300} fill="#8c4a35" />
        {Array.from({ length: 26 }, (_, r) => (
          <G key={r}>
            {Array.from({ length: 12 }, (_, c) => <Rect key={c} x={120 + c * 86 + (r % 2 ? 43 : 0)} y={262 + r * 50} width={80} height={44} fill={(r * 7 + c * 3) % 5 ? '#9a553d' : '#7f4330'} />)}
          </G>
        ))}
        <Rect x={250} y={330} width={760} height={150} fill="#16181e" />
        <SvgText x={630} y={440} fontSize={92} fontFamily="Oswald_700Bold" fill="#f2c14e" textAnchor="middle" letterSpacing={8}>RIZA BOKS</SvgText>
        <Rect x={480} y={820} width={300} height={740} fill="#2b2f38" />
        <Rect x={505} y={850} width={250} height={330} fill="#c9d6e3" opacity={0.75} />
        <Circle cx={730} cy={1230} r={14} fill="#d9b24a" />
        <Rect x={180} y={620} width={230} height={230} fill="#2f3542" />
        <Rect x={850} y={620} width={230} height={230} fill="#2f3542" />
        <Rect x={190} y={630} width={210} height={210} fill="#ffe6b5" opacity={0.55} />
        <Rect x={860} y={630} width={210} height={210} fill="#ffe6b5" opacity={0.55} />
        <Rect x={-200} y={1560} width={W + 400} height={360} fill="#bdb3a3" />
        <Rect x={-200} y={1556} width={W + 400} height={12} fill="#8d8476" />
        <Aktor kim="can" t={t} keys={[...yuru(0, 2.6, -120, 420), { t: 3.0, p: 'durBak', o: { head: -20 }, X: 420 }]} />
      </G>
    ),
  }),

  // 3) Salon: Mert torbaya vurur, Can'ı görünce güler (3.0 sn; m1 1.7'de)
  salon: (t) => {
    const vur = [0.3, 0.7, 1.1];
    const son = vur.filter((v) => t >= v).pop();
    const aci = son != null ? Math.sin((t - son) * 9) * Math.exp(-(t - son) * 3) * 9 : 0;
    return {
      kam: { x: lin(t, 0, 3, -40, 30), y: 0, s: 1.05 },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.05} />
          <Torba x={760} y={560} aci={aci} />
          <Aktor kim="mert" f={1} t={t} keys={[
            { t: 0, p: 'stance', X: 560 }, { t: 0.25, p: 'jab' }, { t: 0.4, p: 'stance' }, { t: 0.62, p: 'cross' }, { t: 0.78, p: 'stance' }, { t: 1.02, p: 'hook' }, { t: 1.2, p: 'stance' },
            { t: 1.45, p: 'dur' }, { t: 1.75, p: 'gul' }, { t: 2.9, p: 'gul', o: { torso: -14, head: -26 } },
          ]} />
          <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', X: 130 }, { t: 2, p: 'dur', o: { head: 10 } }]} />
        </G>
      ),
    };
  },

  // 4) Rıza Hoca gelir: Mert'i susturur, Can'ı çağırır (3.0 sn; h1 0.25'te)
  hoca: (t) => ({
    kam: { x: lin(t, 0, 3, 40, -20), y: 0, s: 1.04 },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.05} />
        <Torba x={760} y={560} aci={0} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', o: { head: 10 }, X: 150 }, { t: 2.0, p: 'dur', o: { head: -4 } }]} />
        <Aktor kim="mert" f={-1} t={t} keys={[{ t: 0, p: 'gul', X: 560 }, { t: 0.9, p: 'dejected', o: { head: 10, torso: 4 } }]} />
        <Aktor kim="hoca" f={-1} t={t} keys={[...yuru(0, 0.9, 1260, 900, 0.3), { t: 1.1, p: 'isaret', o: { head: kon(t, [[0.25, 0.9]]) }, X: 900 }, { t: 1.8, p: 'cagir', o: { head: kon(t, [[1.1, 2.7]]) } }, { t: 2.4, p: 'cagir', o: { aL2: 110 } }, { t: 3, p: 'cagir', o: { aL2: 60 } }]} />
      </G>
    ),
  }),

  // 5) Can yakın plan: "Can. Bir gün şampiyon olacağım." (2.6 sn)
  can: (t) => ({
    kam: { x: 430, y: -60, s: lin(t, 0, 2.6, 1.75, 1.9) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.1} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', o: { head: -2 }, X: 300 }, { t: 1.0, p: 'dur', o: { head: -6 } }, { t: 1.4, p: 'yumrukSik', o: { head: -8 + kon(t, [[1.3, 2.3]]) } }]} />
      </G>
    ),
  }),

  // 6) Mert eldivenleri Can'ın önüne atar, kafesi gösterir (3.1 sn; m2 0.35'te)
  meydan: (t) => {
    const u = Math.max(0, Math.min(1, (t - 0.95) / 0.5));
    const ex = 470 + (230 - 470) * u;
    const ey = 1040 + (1545 - 1040) * u - Math.sin(u * Math.PI) * 220;
    return {
      kam: { x: lin(t, 0, 3.1, 0, 40), y: lin(t, 0, 3.1, 0, 60), s: lin(t, 0, 3.1, 1.05, 1.15) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.05} />
          <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', X: 150 }, { t: 1.4, p: 'dur', o: { head: 16, torso: 6 } }]} />
          <Aktor kim="mert" f={-1} t={t} keys={[{ t: 0, p: 'dur', X: 560 }, { t: 0.5, p: 'atHazir' }, { t: 1.0, p: 'at' }, { t: 1.5, p: 'dur' }, { t: 1.9, p: 'isaret', o: { aL1: 120, head: kon(t, [[1.6, 2.8]]) } }, { t: 3.1, p: 'isaret', o: { aL1: 124 } }]} />
          {t >= 0.95 ? <Eldiven x={ex} y={ey} aci={u * 380} /> : null}
        </G>
      ),
    };
  },

  // 7) Karar: Can kafese bakar, Mert içeride zıplar; donma, karar kartı, çağrı (15.2 sn)
  karar: (t0) => {
    const DON = 4.2;
    const t = Math.min(t0, DON);
    const zip = Math.abs(Math.sin(t * 6)) * -4;
    return {
      kam: { x: lin(t0, 0, 15.2, 0, -60), y: lin(t0, 0, 15.2, 0, -40), s: lin(t0, 0, 15.2, 1.05, 1.2) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={t0 > DON ? 0.2 : 0.05} />
          <Aktor kim="mert" f={-1} t={t} ol={0.82} floor={1430} keys={[{ t: 0, p: 'stance', o: { y: zip }, X: 640 }, { t: 2, p: 'stance', o: { y: zip, x: 4 } }, { t: 4.2, p: 'stance', o: { y: zip } }]} />
          <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', o: { head: -6 }, X: 230 }, { t: 2.5, p: 'dur', o: { head: -10 } }, { t: 4.2, p: 'yumrukSik', o: { head: -10 } }]} />
          <Aktor kim="hoca" f={-1} t={t} ol={0.9} floor={1480} keys={[{ t: 0, p: 'elBel', X: 960 }]} />
        </G>
      ),
    };
  },

  // ===== BÖLÜM 2 (Ringe çık): İlk Dayak =====
  // 1) Can eldivenleri alır, Mert ringde bekler (5.6 sn; n1 0.4, m1 3.9)
  b2eldiven: (t) => {
    const ell = t >= 1.3;
    return {
      kam: { x: lin(t, 3.2, 3.9, 230, -330), y: 0, s: 1.12 },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.08} />
          <G transform="translate(380 0)"><RingArka /></G>
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 1050 }, { t: 3.6, p: 'stance', o: { y: Math.abs(Math.sin(t * 5)) * -3 } }, { t: 4.0, p: 'elBel', o: { head: kon(t, [[3.9, 5.3]]) } }]} />
          <G transform="translate(380 0)"><RingOn /></G>
          {!ell ? <Eldiven x={300} y={1545} aci={10} /> : null}
          <Aktor kim={ell ? 'canE' : 'can'} t={t} keys={[{ t: 0, p: 'dur', X: 220 }, { t: 0.4, p: 'dur', o: { torso: 30, head: 24, aL1: 24, aR1: 14, lL1: 20, lL2: 34, lR1: -4, lR2: 30, y: 5 } }, { t: 1.2, p: 'dur', o: { torso: 30, head: 24, aL1: 24, aR1: 14, lL1: 20, lL2: 34, lR1: -4, lR2: 30, y: 5 } }, { t: 1.9, p: 'dur', o: { aL1: 60, aL2: 100, aR1: 50, aR2: 110, head: 14 } }, { t: 3.2, p: 'dur', o: { aL1: 60, aL2: 104, aR1: 52, aR2: 112, head: 16 } }, { t: 3.8, p: 'stance' }]} />
        </G>
      ),
    };
  },

  // 2) Rıza Hoca ringin ortasında: "Bir raunt." (3.2 sn; h1 0.3)
  b2hakem: (t) => ({
    kam: { x: 0, y: lin(t, 0, 3.2, 40, 0), s: lin(t, 0, 3.2, 1.08, 1.14) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.08} />
        <RingArka />
        <Aktor kim="hoca" f={1} t={t} floor={RING_Y - 40} ol={0.9} keys={[{ t: 0, p: 'refIdle', o: { head: kon(t, [[0.3, 2.8]]) }, X: 540 }, { t: 0.5, p: 'refSeparate', o: { head: kon(t, [[0.3, 2.8]]) } }, { t: 2.6, p: 'refSeparate' }, { t: 3.0, p: 'refIdle' }]} />
        <Aktor kim="canE" f={1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', o: { y: Math.abs(Math.sin(t * 4)) * -2 }, X: 270 }]} />
        <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', o: { y: Math.abs(Math.sin(t * 5 + 1)) * -3 }, X: 820 }]} />
        <RingOn />
      </G>
    ),
  }),

  // 3) Dövüş: Mert oynar, kroşe, Can yere; "Herkes onun kalkmayacağını düşündü." Can kalkar; "Hâlâ kalkıyor musun?" (8.8 sn)
  b2dovus: (t) => {
    const sh = t >= 2.3 && t < 2.7 ? Math.sin(t * 80) * 14 * (1 - (t - 2.3) / 0.4) : 0;
    return {
      kam: t < 3.0 ? { x: sh, y: 0, s: 1.1 } : t < 6.6 ? { x: lin(t, 3.0, 5.4, 0, 440), y: lin(t, 3.0, 5.4, 0, -200), s: lin(t, 3.0, 5.4, 1.1, 1.4) } : { x: lin(t, 6.6, 7.3, 440, 0), y: lin(t, 6.6, 7.3, -200, 0), s: lin(t, 6.6, 7.3, 1.4, 1.1) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={t > 3 && t < 5.4 ? 0.3 : 0.08} />
          <RingArka />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[
            { t: 0, p: 'stance', X: 640 }, { t: 0.35, p: 'jab' }, { t: 0.55, p: 'stance' }, { t: 0.85, p: 'jab' }, { t: 1.05, p: 'stance' },
            { t: 1.4, p: 'sprawl', o: { torso: 30, head: 10, y: 4 } }, { t: 1.7, p: 'stance' }, { t: 2.15, p: 'hook' }, { t: 2.45, p: 'stance' },
            { t: 3.0, p: 'dur', o: { head: 16 } }, { t: 7.2, p: 'dur', o: { head: 16 } }, { t: 7.6, p: 'dur', o: { head: -6, torso: -4, aL1: 20, aR1: 10 } },
          ]} />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={t > 2.3 ? 0.5 : 0} keys={[
            { t: 0, p: 'stance', X: 420 }, { t: 0.4, p: 'hurt', o: { x: -3 } }, { t: 0.6, p: 'stance' }, { t: 0.9, p: 'hurt', o: { x: -5 } }, { t: 1.1, p: 'stance' },
            { t: 1.35, p: 'cross', o: { x: 4 } }, { t: 1.7, p: 'stance' }, { t: 2.3, p: 'reel', o: { x: -10 } }, { t: 2.6, p: 'hurt', o: { x: -16 } },
            { t: 3.0, p: 'knockedOut', o: { x: -20 } }, { t: 5.4, p: 'knockedOut', o: { x: -20 } }, { t: 6.2, p: 'sitUp', o: { x: -20 } },
            { t: 7.0, p: 'stanceLow', o: { x: -14 } }, { t: 7.4, p: 'stance', o: { x: -12 } },
          ]} />
          <RingOn />
          <Rect x={-300} y={-300} width={W + 600} height={H + 600} fill="#fff" opacity={flash(t, 2.3)} />
        </G>
      ),
    };
  },

  // 4) Can yakın plan, morarmış: "Daha gong çalmadı." (2.4 sn)
  b2kalk: (t) => ({
    kam: { x: 420, y: -40, s: lin(t, 0, 2.4, 1.8, 1.95) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.15} />
        <RingArka />
        <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.6} keys={[{ t: 0, p: 'stance', o: { head: kon(t, [[0.25, 1.75]]) }, X: 300 }]} />
        <RingOn />
      </G>
    ),
  }),

  // 5) Gong; Rıza Hoca: "Yarın sabah altıda burada ol." (2.4 sn)
  b2gong: (t) => ({
    kam: { x: -40, y: 160, s: 1.25 },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.1} />
        <RingArka />
        <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.6} keys={[{ t: 0, p: 'dur', o: { head: 4 }, X: 360 }, { t: 1.2, p: 'dur', o: { head: -8 } }]} />
        <Aktor kim="hoca" f={-1} t={t} floor={RING_Y - 20} ol={0.95} keys={[{ t: 0, p: 'elBel', X: 700 }, { t: 0.4, p: 'elBel', o: { head: 6 + kon(t, [[0.3, 1.9]]) } }, { t: 2.4, p: 'elBel', o: { head: 8 } }]} />
        <RingOn />
      </G>
    ),
  }),

  // 6) Evde: annesi morluğu görür (4.3 sn; a1 0.3)
  b2ev: (t) => ({
    kam: { x: lin(t, 0, 4.3, 20, -20), y: 0, s: lin(t, 0, 4.3, 1.05, 1.12) },
    el: (
      <G>
        <Arka src={ART.ev} iw={1200} ih={1000} dim={0.1} />
        <Rect x={0} y={1560} width={W} height={360} fill="#2a1d14" />
        <Aktor kim="can" f={1} t={t} hasar={0.6} keys={[{ t: 0, p: 'dur', X: 280 }, { t: 1.0, p: 'dejected', o: { head: 20 } }]} />
        <Aktor kim="anne" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: kon(t, [[0.3, 3.9]]) }, X: 840 }, { t: 0.6, p: 'cagir', o: { aL1: 40, aL2: 90, head: kon(t, [[0.3, 3.9]]) } }, { t: 1.9, p: 'isaret', o: { aL1: 100, head: kon(t, [[0.3, 3.9]]) } }, { t: 3.9, p: 'isaret', o: { aL1: 104 } }]} />
      </G>
    ),
  }),

  // 7) Gece, odasında pencereden bakar; donma, karar (16 sn)
  b2karar: (t0) => {
    const DON = 3.6;
    const t = Math.min(t0, DON);
    return {
      kam: { x: lin(t0, 0, 16, 0, -40), y: lin(t0, 0, 16, 0, -40), s: lin(t0, 0, 16, 1.05, 1.18) },
      el: (
        <G>
          <Arka src={ART.oda} iw={1200} ih={1000} dim={t0 > DON ? 0.2 : 0.05} />
          <Aktor kim="can" f={1} t={t} hasar={0.6} keys={[{ t: 0, p: 'dur', o: { head: -10 }, X: 420 }, { t: 2.4, p: 'yumrukSik', o: { head: -12 } }]} />
        </G>
      ),
    };
  },

  // ===== BÖLÜM 2 (Bekle, önce öğren): Korkak mı? =====
  // 1) Can eldivenleri almaz; Mert alay eder (5.3 sn; n1 0.3, m1 3.0)
  b2beldiven: (t) => ({
    kam: { x: lin(t, 2.7, 3.2, 120, -60), y: 0, s: 1.1 },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.08} />
        <Eldiven x={430} y={1545} aci={10} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', o: { head: 24, torso: 8 }, X: 250 }, { t: 1.6, p: 'dur', o: { head: 24, torso: 8 } }, { t: 2.1, p: 'dur', o: { head: 6 }, X: 190 }]} />
        <Aktor kim="mert" f={-1} t={t} keys={[{ t: 0, p: 'elBel', X: 760 }, { t: 2.9, p: 'elBel' }, { t: 3.2, p: 'gul', o: { head: -20 + kon(t, [[3.0, 5.0]]) } }, { t: 4.0, p: 'isaret', o: { head: kon(t, [[3.0, 5.0]]) } }, { t: 5.3, p: 'isaret' }]} />
      </G>
    ),
  }),

  // 2) Rıza Hoca: "Korkmak ayıp değil..." (3.8 sn; h1 0.3)
  b2bhoca: (t) => ({
    kam: { x: lin(t, 0, 3.8, 0, -40), y: 80, s: lin(t, 0, 3.8, 1.15, 1.25) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.08} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', o: { head: 10 }, X: 330 }, { t: 2.0, p: 'dur', o: { head: -8 } }]} />
        <Aktor kim="hoca" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 8 + kon(t, [[0.3, 3.5]]) }, X: 640 }, { t: 1.6, p: 'elBel', o: { head: 8 + kon(t, [[0.3, 3.5]]) } }, { t: 3.8, p: 'elBel', o: { head: 8 } }]} />
        <Aktor kim="mert" f={-1} t={t} ol={0.85} floor={1450} keys={[{ t: 0, p: 'elBel', X: 930 }, { t: 1.2, p: 'dejected', o: { head: 4 } }]} />
      </G>
    ),
  }),

  // 3) Montaj: sabah 06.00 gölge boksu, torba, Hoca'yla pede vuruş (5.6 sn; n2 0.2, h2 3.7)
  b2bmontaj: (t) => {
    const etiketler = MONTAJ_ETIKET.v;
    const parca = t < 1.8 ? 0 : t < 3.4 ? 1 : 2;
    const tt = parca === 0 ? t : parca === 1 ? t - 1.8 : t - 3.4;
    const vur = (dizi: number[]) => { const v = dizi.filter((x) => tt >= x).pop(); return v == null ? 0 : Math.sin((tt - v) * 9) * Math.exp(-(tt - v) * 3) * 8; };
    const ritim = (d: number, a: string, b: string) => (Math.floor(tt / d) % 2 ? a : b);
    const etiket = etiketler[parca];
    return {
      kam: { x: 0, y: [40, 0, 120][parca], s: [1.12, 1.18, 1.25][parca] + tt * 0.02 },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={parca === 0 ? 0.35 : 0.05} x={[0, -120, 80][parca]} />
          {parca === 0 ? <Aktor kim="canE" t={t} keys={[{ t: 0, p: ritim(0.28, 'jab', 'stance'), X: 470 }]} /> : null}
          {parca === 1 ? (
            <G>
              <Torba x={700} y={560} aci={vur([0.25, 0.55, 0.85, 1.15])} />
              <Aktor kim="canE" t={tt} keys={[{ t: 0, p: 'stance', X: 430 }, { t: 0.2, p: 'jab' }, { t: 0.35, p: 'stance' }, { t: 0.5, p: 'cross' }, { t: 0.65, p: 'stance' }, { t: 0.8, p: 'hook' }, { t: 0.95, p: 'stance' }, { t: 1.1, p: 'cross' }, { t: 1.3, p: 'stance' }]} />
            </G>
          ) : null}
          {parca === 2 ? (
            <G>
              <Aktor kim="hoca" f={-1} t={tt} keys={[{ t: 0, p: 'refSeparate', o: { aL1: 62, aR1: 56, head: kon(tt, [[0.3, 1.8]]) }, X: 790 }]} />
              <Aktor kim="canE" t={tt} keys={[{ t: 0, p: ritim(0.3, 'cross', 'stance'), X: 360 }]} />
            </G>
          ) : null}
          <G transform="translate(540 250)">
            <Rect x={-170} y={-70} width={340} height={110} rx={18} fill="#e63946" />
            <SvgText x={0} y={18} fontFamily="Oswald_700Bold" fontSize={78} fill="#fff" textAnchor="middle" letterSpacing={4}>{etiket}</SvgText>
          </G>
        </G>
      ),
    };
  },

  // 4) Kura panosu: 1. tur CAN – MERT (4.9 sn; n3 0.2, c1 3.3)
  b2bkura: (t) => ({
    kam: { x: lin(t, 0, 3.2, 0, -20), y: lin(t, 0, 3.2, 0, 380), s: lin(t, 0, 3.2, 1.0, 1.5) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.12} />
        <G transform="translate(230 260)">
          <Rect x={0} y={0} width={620} height={520} rx={12} fill="#efe6d2" stroke="#5a3a22" strokeWidth={12} />
          <SvgText x={310} y={80} fontFamily="Oswald_700Bold" fontSize={50} fill="#1b1b1b" textAnchor="middle" letterSpacing={3}>GENÇLER TURNUVASI</SvgText>
          <SvgText x={310} y={130} fontFamily="Oswald_700Bold" fontSize={32} fill="#7a6a55" textAnchor="middle" letterSpacing={3}>1. TUR KURASI</SvgText>
          {[['EMRE K.', 'BURAK T.'], ['CAN', 'MERT'], ['YUSUF A.', 'ONUR S.']].map(([a, b], i) => (
            <G key={i}>
              <Rect x={40} y={170 + i * 110} width={540} height={86} rx={10} fill={i === 1 ? '#e63946' : '#ffffff'} opacity={i === 1 ? 0.15 + 0.85 * Math.min(1, Math.max(0, (t - 1.6) / 0.4)) : 1} />
              <SvgText x={180} y={228 + i * 110} fontFamily="Oswald_700Bold" fontSize={44} fill={i === 1 && t > 1.6 ? '#fff' : '#1b1b1b'} textAnchor="middle">{a}</SvgText>
              <SvgText x={310} y={228 + i * 110} fontFamily="Oswald_700Bold" fontSize={34} fill={i === 1 && t > 1.6 ? '#fff' : '#9a8a75'} textAnchor="middle">VS</SvgText>
              <SvgText x={440} y={228 + i * 110} fontFamily="Oswald_700Bold" fontSize={44} fill={i === 1 && t > 1.6 ? '#fff' : '#1b1b1b'} textAnchor="middle">{b}</SvgText>
            </G>
          ))}
        </G>
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'durBak', o: { head: -24 }, X: 160 }, { t: 3.3, p: 'durBak', o: { head: -10 + kon(t, [[3.3, 4.6]]) } }]} />
      </G>
    ),
  }),

  // 5) Gece salonda yalnız; karar (13 sn)
  b2bkarar: (t0) => {
    const t = Math.min(t0, 0.3);
    return {
      kam: { x: lin(t0, 0, 13, 0, -30), y: lin(t0, 0, 13, 0, -30), s: lin(t0, 0, 13, 1.05, 1.16) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.35} />
          <Torba x={700} y={560} aci={2} />
          <Aktor kim="canE" t={t} keys={[{ t: 0, p: 'stance', X: 430 }]} />
        </G>
      ),
    };
  },

  // ===== SİNEMATİK FRAGMAN =====
  // 1) Gece, yağmur, televizyon ışığı Can'ın yüzünde: "Her efsane... bir yerden başlar." (3.2 sn)
  fr1: (t) => {
    const v = SAHNELER.vitrin(1.5 + t * 0.6);
    return { kam: { x: 120 + t * 10, y: 60, s: 1.45 + t * 0.06 }, el: <G>{v.el}<Rect x={0} y={0} width={W} height={H} fill="#0a1a3a" opacity={0.25} /></G> };
  },
  // 2) Ringde yere düşüş, ağır çekim (2.6 sn)
  fr2: (t) => {
    const tt = 1.9 + t * 0.55;
    const v = SAHNELER.b2dovus(tt);
    return { kam: v.kam, el: v.el };
  },
  // 3) Kalkış ve yakın plan: "Daha gong çalmadı." (3.0 sn)
  fr3: (t) => (t < 1.2 ? SAHNELER.b2dovus(5.9 + t * 1.25) : SAHNELER.b2kalk(t - 1.0)),
  // 4) Antrenman montajı (3.6 sn): gölge boksu, torba, ped
  fr4: (t) => SAHNELER.b2bmontaj(t < 0.85 ? 0.2 + t : t < 1.75 ? 1.9 + (t - 0.85) : 3.5 + (t - 1.75)),
  // 5) Oyundan kafes: geniş şeritte canlı maç (3.4 sn)
  fr5: (t) => ({
    el: (
      <G>
        <Rect x={0} y={0} width={W} height={H} fill="#07080b" />
        <G transform={`translate(540 960) scale(${1.25 + t * 0.06}) translate(-540 -960)`}>
          <Resim href={kare('kafesk', t, 1.0, 1.2)} x={-20} y={690} w={1120} h={556} />
        </G>
        <Rect x={0} y={680} width={W} height={10} fill="#000" />
      </G>
    ),
  }),
  // 6) Kemer: Yeni Şampiyon (3.4 sn)
  fr6: (t) => ({
    el: (
      <G>
        <Rect x={0} y={0} width={W} height={H} fill="#07080b" />
        <G transform={`translate(540 960) scale(${1.0 + t * 0.05}) translate(-540 -960)`}>
          <Resim href="kemer-k.jpg" x={0} y={150} w={W} h={1620} />
        </G>
        {Array.from({ length: 40 }, (_, i) => {
          const x = (i * 211) % W;
          const y = ((i * 97 + t * (160 + (i % 5) * 60)) % 1500) + 150;
          return <Rect key={i} x={x} y={y} width={10} height={18} fill={i % 3 ? '#f2c14e' : '#ffffff'} opacity={0.75} transform={`rotate(${i * 37 + t * 200} ${x} ${y})`} />;
        })}
      </G>
    ),
  }),
  // 7) Oyun ekranlarından hızlı kesmeler (2.8 sn)
  fr7: (t) => {
    const lst = ['karar.jpg', 'genclik.jpg', 'menajer.jpg', 'patron-giris.jpg'];
    const i = Math.min(lst.length - 1, Math.floor(t / 0.55));
    return {
      el: (
        <G>
          <Rect x={0} y={0} width={W} height={H} fill="#07080b" />
          <G transform={`translate(540 960) scale(${1.08 + (t % 0.55) * 0.12}) translate(-540 -960)`}>
            <Resim href={lst[i]} x={0} y={0} w={W} h={H} />
          </G>
          <Rect x={0} y={0} width={W} height={H} fill="#000" opacity={0.62} />
        </G>
      ),
    };
  },
  // 8) Kapanış (4.6 sn)
  fr8: (t) => ({
    el: (
      <G>
        <Rect x={0} y={0} width={W} height={H} fill="#050506" />
        <Ellipse cx={540} cy={860} rx={620} ry={420} fill="#e63946" opacity={0.12 * Math.min(1, t / 0.8)} />
      </G>
    ),
  }),

  // ===== BÖLÜM 3 (gizlice git): Gizli Antrenman =====
  // 1) Sabah 05.55, oda karanlık: Can parmak uçlarında evden çıkar (5.0 sn; n1 0.3)
  b3gece: (t) => ({
    kam: { x: lin(t, 0, 5, 60, -60), y: 40, s: 1.1 },
    el: (
      <G>
        <Arka src={ART.oda} iw={1200} ih={1000} dim={0.55} />
        <Rect x={-200} y={0} width={W + 400} height={H} fill="#0a1840" opacity={0.35} />
        {/* Duvar saati 05:55 */}
        <G transform="translate(840 470)">
          <Circle r={95} fill="#f3ead6" stroke="#3a2a1a" strokeWidth={12} />
          <Line x1={0} y1={0} x2={0} y2={-62} stroke="#222" strokeWidth={9} transform="rotate(330)" />
          <Line x1={0} y1={0} x2={0} y2={-78} stroke="#222" strokeWidth={6} transform="rotate(330)" />
          <Circle r={9} fill="#222" />
        </G>
        <G transform="translate(840 620)">
          <Rect x={-110} y={-44} width={220} height={74} rx={14} fill="#111" opacity={0.85} />
          <SvgText x={0} y={14} fontFamily="Oswald_700Bold" fontSize={52} fill="#7CFF8A" textAnchor="middle" letterSpacing={4}>05:55</SvgText>
        </G>
        {/* Annenin kapısı: aralık, içeriden horlama */}
        <Rect x={40} y={760} width={230} height={800} fill="#1d1712" />
        <Rect x={60} y={780} width={190} height={780} fill="#2c231b" />
        <SvgText x={150} y={720 - Math.sin(t * 2) * 10} fontFamily="Oswald_700Bold" fontSize={56} fill="#c9d6ff" opacity={0.75} textAnchor="middle">z z z</SvgText>
        <Aktor kim="can" t={t} keys={[...yuru(0.2, 4.4, 360, 900, 0.5).map((k) => ({ ...k, o: { torso: 10, head: k.t < 2 ? 22 : 6, aL1: k.p === 'yuru1' ? -10 : 14 } })), { t: 4.8, p: 'durBak', o: { head: 24 }, X: 900 }]} />
      </G>
    ),
  }),

  // 2) Salon: Hoca bekliyor. "Geç kaldın evlat." / "Bir daha olmayacak hocam." (3.6 sn)
  b3salon: (t) => ({
    kam: { x: lin(t, 0, 3.6, 40, -20), y: 60, s: 1.12 },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.08} />
        <Aktor kim="hoca" f={-1} t={t} keys={[{ t: 0, p: 'elBel', o: { head: 6 + kon(t, [[0.3, 1.25]]) }, X: 760 }]} />
        <Aktor kim="can" t={t} keys={[...yuru(0, 1.2, 120, 380, 0.3), { t: 1.5, p: 'dur', o: { head: 14 }, X: 380 }, { t: 1.7, p: 'dur', o: { head: 8 + kon(t, [[1.6, 2.95]]) } }, { t: 3.6, p: 'dur', o: { head: 4 } }]} />
      </G>
    ),
  }),

  // 3) Montaj: haftalar geçer (5.6 sn; n2 0.2)
  b3montaj: (t) => montajIle(['1. HAFTA', '3. HAFTA', '6. HAFTA'], t < 1.85 ? 0.2 + t * 0.9 : t < 3.7 ? 1.9 + (t - 1.85) * 0.8 : 3.5 + (t - 3.7) * 0.9),

  // 4) Mert yaklaşır: "Annen biliyor mu buraya geldiğini?" (2.6 sn; m1 0.4)
  b3mert: (t) => {
    const aci = Math.sin(t * 9) * Math.exp(-t * 3) * 6;
    return {
      kam: t < 3.4 ? { x: lin(t, 0, 2.6, 0, 60), y: 120, s: lin(t, 0, 2.6, 1.15, 1.3) } : { x: lin(t, 3.4, 4.2, 60, 126), y: lin(t, 3.4, 4.2, 120, -142), s: lin(t, 3.4, 4.2, 1.3, 1.8) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.1} />
          <Torba x={300} y={560} aci={aci} />
          <Aktor kim="canE" t={t} keys={[{ t: 0, p: 'stance', X: 470 }, { t: 0.5, p: 'stance', o: { head: 0 } }, { t: 0.9, p: 'dur', o: { head: 10, torso: -4 } }]} f={t < 0.75 ? -1 : 1} />
          <Aktor kim="mert" f={t < 3.55 ? -1 : 1} t={t} keys={[...yuru(0, 0.4, 1000, 800, 0.2), { t: 0.5, p: 'elBel', o: { head: 12 + kon(t, [[0.4, 1.97]]) }, X: 800 }, { t: 2.4, p: 'elBel', o: { head: 4 + kon(t, [[2.4, 3.52]]) } }, { t: 3.5, p: 'elBel', o: { head: 4 } }, ...yuru(3.6, 4.2, 800, 1250, 0.25)]} />
        </G>
      ),
    };
  },

  // 5) Evde: annesi çantada eldivenleri bulur (5.6 sn; n3 0.2, a1 3.0)
  b3ev: (t) => {
    const elde = t >= 1.6;
    return {
      kam: { x: lin(t, 0, 8.6, -40, 40), y: 0, s: lin(t, 0, 8.6, 1.08, 1.22) },
      el: (
        <G>
          <Arka src={ART.ev} iw={1200} ih={1000} dim={0.12} />
          <Rect x={-200} y={1560} width={W + 400} height={360} fill="#2a1d14" />
          {/* Spor çantası */}
          <G transform="translate(600 1470)">
            <Rect x={-120} y={0} width={240} height={95} rx={30} fill="#1f3a6b" />
            <Path d="M-70 0 Q0 -70 70 0" stroke="#162a4e" strokeWidth={14} fill="none" />
            <Rect x={-120} y={36} width={240} height={10} fill="#e9edf5" opacity={0.6} />
          </G>
          {!elde ? <Eldiven x={600} y={1460} aci={-8} /> : <Eldiven x={lin(t, 1.6, 2.1, 600, 720)} y={lin(t, 1.6, 2.1, 1460, 1020)} aci={lin(t, 1.6, 2.1, -8, -20)} />}
          <Aktor kim="anne" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { torso: 36, head: 26, aL1: 40, aR1: 30, lL2: 20, lR2: 20, y: 3 }, X: 820 }, { t: 1.5, p: 'dur', o: { torso: 36, head: 26, aL1: 40, aR1: 30, lL2: 20, lR2: 20, y: 3 } }, { t: 2.1, p: 'dur', o: { aL1: 70, aL2: 60, aR1: 64, aR2: 70, head: 4 } }, { t: 3.0, p: 'dur', o: { aL1: 72, aL2: 60, aR1: 66, aR2: 70, head: kon(t, [[3.0, 5.5], [5.8, 8.25]]) } }, { t: 5.6, p: 'dur', o: { aL1: 72, aL2: 60, aR1: 66, aR2: 70, head: kon(t, [[5.8, 8.25]]) } }, { t: 6.2, p: 'isaret', o: { aL1: 96, head: kon(t, [[5.8, 8.25]]) } }, { t: 8.6, p: 'isaret', o: { aL1: 98 } }]} />
          {t > 2.6 ? <Aktor kim="can" t={t} keys={[...yuru(2.6, 3.4, 80, 300, 0.25), { t: 3.6, p: 'dejected', o: { head: 22 }, X: 300 }]} /> : null}
        </G>
      ),
    };
  },

  // 6) Karar: Can başı önde, annesinin karşısında; donma (13.3 sn)
  b3karar: (t0) => {
    const t = Math.min(t0, 0.3);
    return {
      kam: { x: lin(t0, 0, 13.3, 0, -40), y: lin(t0, 0, 13.3, 0, -40), s: lin(t0, 0, 13.3, 1.08, 1.2) },
      el: (
        <G>
          <Arka src={ART.ev} iw={1200} ih={1000} dim={0.25} />
          <Rect x={-200} y={1560} width={W + 400} height={360} fill="#2a1d14" />
          <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dejected', o: { head: 22 }, X: 330 }]} />
          <Aktor kim="anne" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { aL1: 72, aL2: 60, aR1: 66, aR2: 70 }, X: 760 }]} />
          <Eldiven x={680} y={1020} aci={-20} />
        </G>
      ),
    };
  },

  // 0) Soğuk açılış (sonradan): karanlık odada annesi, elinde eldivenler. Sonra "3 hafta önce" (3.4 sn)
  b3soguk: (t) => ({
    kam: { x: -330, y: 260, s: lin(t, 0, 1.6, 1.7, 1.85) },
    el: (
      <G>
        <Arka src={ART.ev} iw={1200} ih={1000} dim={0.55} />
        <Rect x={-300} y={-300} width={W + 600} height={H + 600} fill="#5a0a10" opacity={0.35} />
        <Aktor kim="anne" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { aL1: 72, aL2: 60, aR1: 66, aR2: 70, head: kon(t, [[0.15, 1.3]]) }, X: 760 }]} />
        <Eldiven x={680} y={1020} aci={-20} />
        {t > 1.6 ? <Rect x={-300} y={-300} width={W + 600} height={H + 600} fill="#000" /> : null}
      </G>
    ),
  }),

  // 6) Kim söyledi? Karanlık salonda Mert'in silueti (3.0 sn)
  b3kim: (t) => ({
    kam: { x: -140, y: 260, s: lin(t, 0, 3, 1.5, 1.75) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.75} />
        <Ellipse cx={720} cy={900} rx={420} ry={620} fill="#c1121f" opacity={0.28} />
        <Aktor kim="mert" f={-1} t={t} keys={[{ t: 0, p: 'elBel', o: { head: 14 }, X: 720 }, { t: 1.6, p: 'elBel', o: { head: 6 } }]} />
        <Rect x={-300} y={-300} width={W + 600} height={H + 600} fill="#07070a" opacity={0.55} />
        <SvgText x={540} y={700} fontFamily="Oswald_700Bold" fontSize={420} fill="#e63946" opacity={Math.min(1, Math.max(0, (t - 1.3) / 0.3)) * 0.9} textAnchor="middle">?</SvgText>
      </G>
    ),
  }),

  // ===== BÖLÜM 3 (gerçeği anlat): Son Şans =====
  // Ring gecesi (ortak): karanlık salon, spot ışığı; Can yerde, Mert köşede, annesi ring kenarında
  c3ringYerde: (t) => {
    const titre = Math.sin(t * 40) * 2;
    return {
      kam: { x: -40 + titre, y: -150, s: lin(t, 0, 3, 1.15, 1.25) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.72} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.16} />
          <RingArka />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', o: { y: Math.abs(Math.sin(t * 4)) * -3 }, X: 920 }]} />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'knockedOut', o: { x: -6 }, X: 640 }]} />
          <RingOn />
          <Aktor kim="anne" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'cagir', o: { aL1: 120, aL2: 30, aR1: 100, aR2: 40, head: -10 + kon(t, [[1.7, 2.7]]) }, X: 170 }]} />
        </G>
      ),
    };
  },
  // 0) Soğuk açılış: sayım ve annesinin çığlığı, sonra "2 gün önce" (4.6 sn)
  c3soguk: (t) => {
    const v = SAHNELER.c3ringYerde(t);
    return { kam: v.kam, el: <G>{v.el}{t > 2.9 ? <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" /> : null}</G> };
  },
  // 1) Gece mutfak: Can gerçeği anlatır, annesi sırtı dönük (6.0 sn; c1 0.3)
  c3mutfak: (t) => ({
    kam: { x: lin(t, 0, 6, 40, -20), y: 170, s: lin(t, 0, 6, 1.38, 1.5) },
    el: (
      <G>
        <Arka src={ART.ev} iw={1200} ih={1000} dim={0.35} />
        <Rect x={-200} y={1560} width={W + 400} height={360} fill="#2a1d14" />
        <Aktor kim="can" t={t} hasar={0.3} keys={[{ t: 0, p: 'dur', o: { head: 16 }, X: 330 }, { t: 1.6, p: 'dur', o: { head: 4 + kon(t, [[1.6, 5.6]]) } }, { t: 6, p: 'dur', o: { head: 2 } }]} />
        <Aktor kim="anne" f={t < 4.1 ? 1 : -1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 10, torso: 6 }, X: 740 }, { t: 3.6, p: 'dur', o: { head: 10, torso: 6 } }, { t: 4.6, p: 'dur', o: { head: -6, torso: 2 } }]} />
      </G>
    ),
  }),
  // 2) Annesi döner: "Yarın... beni o salona götür." (3.0 sn; a1 0.5)
  c3anne: (t) => ({
    kam: { x: -260, y: 120, s: lin(t, 0, 3, 1.6, 1.75) },
    el: (
      <G>
        <Arka src={ART.ev} iw={1200} ih={1000} dim={0.35} />
        <Rect x={-200} y={1560} width={W + 400} height={360} fill="#2a1d14" />
        <Aktor kim="anne" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 6 }, X: 760 }, { t: 0.5, p: 'dur', o: { head: 2 + kon(t, [[0.5, 2.45]]) } }]} />
      </G>
    ),
  }),
  // 3) Ertesi sabah salon: herkes susar (3.4 sn; n1 0.2)
  c3giris: (t) => ({
    kam: { x: lin(t, 0, 3.4, 60, -40), y: 60, s: 1.1 },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.06} />
        <Torba x={820} y={560} aci={t < 0.9 ? Math.sin(t * 9) * 7 : Math.sin(t * 9) * Math.exp(-(t - 0.9) * 3) * 7} />
        <Aktor kim="mertE" f={t < 1.0 ? 1 : -1} t={t} keys={[{ t: 0, p: 'stance', X: 640 }, { t: 0.3, p: 'jab' }, { t: 0.5, p: 'stance' }, { t: 1.1, p: 'dur', o: { head: 8 } }]} />
        <Aktor kim="hoca" f={-1} t={t} ol={0.9} floor={1480} keys={[{ t: 0, p: 'elBel', X: 950 }]} />
        <Aktor kim="anne" t={t} keys={[...yuru(0.2, 1.7, -160, 230, 0.32), { t: 2.0, p: 'dur', o: { head: -4 }, X: 230 }]} />
        <Aktor kim="can" t={t} keys={[...yuru(0.4, 1.9, -300, 70, 0.3), { t: 2.2, p: 'dur', o: { head: 14 }, X: 70 }]} />
      </G>
    ),
  }),
  // 4) Anne ve Rıza Hoca yüz yüze (8.4 sn; a2 0.2, h1 3.0)
  c3yuzyuze: (t) => ({
    kam: t < 2.9 ? { x: 150, y: 120, s: 1.35 } : { x: -150, y: 120, s: 1.35 },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.1} />
        <Aktor kim="anne" t={t} keys={[{ t: 0, p: 'elBel', o: { head: kon(t, [[0.2, 2.75]]) }, X: 360 }, { t: 2.8, p: 'dur', o: { head: -2 } }]} />
        <Aktor kim="hoca" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 4 }, X: 720 }, { t: 3.0, p: 'cagir', o: { aL1: 40, aL2: 80, head: kon(t, [[3.0, 7.0]]) } }, { t: 5.5, p: 'dur', o: { head: kon(t, [[3.0, 7.0]]) } }, { t: 8.4, p: 'dur' }]} />
      </G>
    ),
  }),
  // 5) Şart: "Bir maç. Kaybederse... her şey biter." (3.2 sn; a3 0.3)
  c3sart: (t) => ({
    kam: { x: 280, y: 160, s: lin(t, 0, 3.2, 1.65, 1.95) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.25} />
        <Aktor kim="anne" t={t} keys={[{ t: 0, p: 'dur', o: { head: -2 + kon(t, [[0.3, 2.7]]) }, X: 380 }, { t: 1.9, p: 'isaret', o: { aL1: 60, head: kon(t, [[0.3, 2.7]]) } }]} />
      </G>
    ),
  }),
  // 6) Rakip açıklanır: "Rakibi... Mert." / "Bu sefer kalkamayacaksın." (4.0 sn)
  c3rakip: (t) => ({
    kam: t < 1.2 ? { x: -160, y: 120, s: 1.4 } : { x: lin(t, 1.2, 2.2, -160, -330), y: lin(t, 1.2, 2.2, 120, 300), s: lin(t, 1.2, 2.2, 1.4, 1.9) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={t < 1.2 ? 0.1 : 0.35} />
        <Aktor kim="hoca" f={-1} t={t} keys={[{ t: 0, p: 'isaret', o: { aL1: 20, head: kon(t, [[0.2, 1.65]]) }, X: 560 }]} />
        <Aktor kim="mertE" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 6 }, X: 860 }, { t: 2.2, p: 'elBel', o: { head: 10 + kon(t, [[2.3, 3.55]]) } }]} />
        <Ellipse cx={860} cy={1000} rx={300} ry={520} fill="#c1121f" opacity={t > 1.2 ? 0.16 : 0} />
      </G>
    ),
  }),
  // 7) Maç günü → yerde, "Sekiz..." donma, karar (13 sn)
  c3final: (t0) => {
    if (t0 < 1.6) {
      return {
        kam: { x: 0, y: -40, s: lin(t0, 0, 1.6, 1.1, 1.18) },
        el: (
          <G>
            <Arka src={ART.gym} iw={1200} ih={1000} dim={0.7} />
            <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.16} />
            <RingArka />
            <Aktor kim="canE" f={1} t={t0} floor={RING_Y} keys={[{ t: 0, p: 'stance', o: { y: Math.abs(Math.sin(t0 * 4)) * -2 }, X: 300 }]} />
            <Aktor kim="mertE" f={-1} t={t0} floor={RING_Y} keys={[{ t: 0, p: 'stance', o: { y: Math.abs(Math.sin(t0 * 5)) * -3 }, X: 780 }]} />
            <RingOn />
          </G>
        ),
      };
    }
    const v = SAHNELER.c3ringYerde(Math.min(t0 - 1.6, 1.3));
    return { kam: v.kam, el: v.el };
  },

  // ===== BÖLÜM 4 (kalkar): Dokuz =====
  // 0) "Dokuz..." — Can yerde, annesinin sesi, gözler açılır (5.0 sn)
  c4dokuz: (t) => {
    const kalkis = t < 3.3 ? 'knockedOut' : t < 3.9 ? 'onBack' : 'sitUp';
    return {
      kam: { x: lin(t, 0, 5, 260, 160), y: lin(t, 0, 5, -470, -380), s: lin(t, 0, 5, 1.65, 1.45) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.78} />
          <Ellipse cx={600} cy={1420} rx={520} ry={220} fill="#fff3d6" opacity={0.18} />
          <RingArka />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', o: { y: Math.abs(Math.sin(t * 4)) * -3 }, X: 920 }]} />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'knockedOut', o: { x: -6 }, X: 640 }, { t: 3.3, p: 'knockedOut', o: { x: -6 } }, { t: 3.8, p: 'onBack' }, { t: 4.5, p: 'sitUp' }]} />
          <RingOn />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={kalkis === 'knockedOut' ? 0.25 + 0.15 * Math.sin(t * 7) : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={flash(t, 4.7)} />
        </G>
      ),
    };
  },
  // 1) Kalkış: seyirci ayakta, Mert şokta (3.8 sn)
  c4kalk: (t) => ({
    kam: { x: lin(t, 0, 3.8, -20, 20), y: -150, s: lin(t, 0, 3.8, 1.2, 1.32) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
        <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
        <RingArka />
        <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 880 }, { t: 0.9, p: 'stance' }, { t: 1.4, p: 'dur', o: { head: -14, torso: -8 }, X: 900 }, { t: 3.8, p: 'dur', o: { head: -10, torso: -6 } }]} />
        <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'sitUp', X: 560 }, { t: 0.5, p: 'hurt' }, { t: 1.0, p: 'stance', o: { y: Math.abs(Math.sin(t * 3)) * -2 }, X: 480 }]} />
        <RingOn />
      </G>
    ),
  }),
  // 2) Karşı atak: Mert saldırır, Can sıyrılır, kombinasyon, Mert yerde (6.0 sn)
  c4dovus: (t) => {
    const vur = [2.7, 3.0, 3.3, 3.7];
    const sars = vur.reduce((a, v) => a + (t > v && t < v + 0.2 ? (1 - (t - v) / 0.2) * 14 : 0), 0);
    return {
      kam: { x: -40 + Math.sin(t * 60) * sars, y: -150 + Math.cos(t * 50) * sars, s: t < 2.6 ? 1.25 : lin(t, 2.6, 4.0, 1.25, 1.45) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 880 }, { t: 0.3, p: 'stance', X: 860 }, { t: 0.85, p: 'stance', X: 700 }, { t: 1.0, p: 'cross', X: 680 }, { t: 1.3, p: 'stance', X: 690 }, { t: 2.6, p: 'stance', X: 690 }, { t: 2.8, p: 'hurt', X: 710 }, { t: 3.1, p: 'hurt', X: 730 }, { t: 3.4, p: 'reel', X: 760 }, { t: 3.85, p: 'reel', X: 790 }, { t: 4.2, p: 'knockedOut', X: 820 }]} />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'stance', X: 470 }, { t: 0.9, p: 'stance' }, { t: 1.05, p: 'stanceLow', o: { torso: 26, head: 20 }, X: 450 }, { t: 1.5, p: 'stance', X: 470 }, { t: 2.55, p: 'stance', X: 500 }, { t: 2.7, p: 'jab', X: 520 }, { t: 2.85, p: 'stance' }, { t: 3.0, p: 'cross', X: 540 }, { t: 3.15, p: 'stance' }, { t: 3.3, p: 'hook', X: 560 }, { t: 3.5, p: 'stance' }, { t: 3.7, p: 'upper', X: 580 }, { t: 4.3, p: 'stance', X: 570 }]} />
          <RingOn />
          <Aktor kim="hoca" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'yumrukSik', X: 120 }, { t: 1.3, p: 'cagir', o: { aL1: 120, aL2: 30, head: -10 + kon(t, [[1.3, 2.6]]) } }, { t: 2.6, p: 'yumrukSik' }]} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...vur.map((v) => flash(t, v + 0.02))) * 0.6} />
        </G>
      ),
    };
  },
  // 3) Zafer: kol havada, annesi koşar (4.0 sn)
  c4zafer: (t) => ({
    kam: { x: 40, y: -120, s: lin(t, 0, 4, 1.2, 1.3) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.5} />
        <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#ffe08a" opacity={0.22} />
        <RingArka />
        <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'dejected', X: 880 }]} />
        <Aktor kim="hoca" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'refRaise', X: 650 }]} />
        <Aktor kim="canE" f={1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'win', X: 520 }, { t: 0.6, p: 'winHeld' }]} />
        <RingOn />
        <Aktor kim="anne" t={t} floor={1700} keys={[...yuru(0.0, 1.2, -120, 260, 0.2), { t: 1.4, p: 'gul', X: 260 }]} />
      </G>
    ),
  }),
  // 4) Ama biri daha vardı: karanlıkta bekleyen adam (5.4 sn)
  c4yabanci: (t) => ({
    kam: { x: lin(t, 0.3, 2.6, 280, -330), y: lin(t, 0.3, 2.6, 60, 160), s: lin(t, 0.3, 2.6, 1.15, 1.6) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.72} />
        <Rect x={760} y={760} width={260} height={820} fill="#d9c7a0" opacity={0.22} />
        <Aktor kim="anne" t={t} keys={[{ t: 0, p: 'gul', X: 230 }, { t: 3.4, p: 'gul' }, { t: 3.9, p: 'dur', o: { head: -6 } }]} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'win', X: 90 }]} />
        <Aktor kim="baba" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 6 }, X: 890 }]} />
        <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={0.25} />
      </G>
    ),
  }),
  // 5) Anne ve Can: "Sen... burada ne arıyorsun?" / "Anne... kim bu adam?" (4.4 sn)
  c4yuzles: (t) => ({
    kam: { x: 230, y: 140, s: lin(t, 0, 4.4, 1.5, 1.62) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.45} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', o: { head: -4 }, X: 260 }, { t: 2.3, p: 'dur', o: { head: -2 + kon(t, [[2.4, 3.7]]) } }]} />
        <Aktor kim="anne" t={t} keys={[{ t: 0, p: 'dur', o: { head: -6 + kon(t, [[0.2, 1.75]]) }, X: 470 }, { t: 1.8, p: 'yumrukSik', o: { head: -4 } }]} />
      </G>
    ),
  }),
  // 6) "Oğlumu görmeye geldim." (3.6 sn)
  c4baba: (t) => ({
    kam: { x: -380, y: 260, s: lin(t, 0, 3.6, 1.85, 2.15) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
        <Rect x={760} y={700} width={260} height={900} fill="#d9c7a0" opacity={0.2} />
        <Aktor kim="baba" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 4 + kon(t, [[0.2, 1.4]]) }, X: 890 }]} />
        <Ellipse cx={890} cy={900} rx={260} ry={480} fill="#c1121f" opacity={t > 1.6 ? 0.14 : 0} />
        <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={flash(t, 1.6)} />
      </G>
    ),
  }),
  // 7) Karar (13.4 sn)
  c4karar: (t) => {
    const v = SAHNELER.c4baba(Math.min(t, 0.0) + 3.5);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 3.6, 0.15, 0.35)} /></G> };
  },

  // ===== BÖLÜM 4 v2 (kalkar): Dokuz — maç bitmez, yabancı gizli kalır =====
  d4acilis: (t) => SAHNELER.c4dokuz(t),
  d4kalk: (t) => SAHNELER.c4kalk(t),
  // Gölgedeki adam: yüz kadraj dışında, yalnızca palto ve sıkılı yumruk (3.0 sn)
  d4golge: (t) => ({
    kam: { x: lin(t, 0, 3, -700, -720), y: lin(t, 0, 3, -1030, -1070), s: lin(t, 0, 3, 2.15, 2.3) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.8} />
        <Rect x={770} y={640} width={240} height={940} fill="#d9c7a0" opacity={0.28} />
        <Aktor kim="baba" f={-1} t={t} keys={[{ t: 0, p: 'dur', X: 890 }, { t: 1.4, p: 'dur' }, { t: 1.9, p: 'yumrukSik', o: { aL1: 20, aL2: 100 } }]} />
        <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={0.3} />
      </G>
    ),
  }),
    d4dovus: (t) => {
    const vur = [2.7, 3.0, 3.3, 3.7];
    const sars = vur.reduce((a, v) => a + (t > v && t < v + 0.2 ? (1 - (t - v) / 0.2) * 14 : 0), 0);
    return {
      kam: { x: -40 + Math.sin(t * 60) * sars, y: -150 + Math.cos(t * 50) * sars, s: t < 2.6 ? 1.25 : lin(t, 2.6, 4.0, 1.25, 1.45) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 880 }, { t: 0.3, p: 'stance', X: 860 }, { t: 0.85, p: 'stance', X: 700 }, { t: 1.0, p: 'cross', X: 680 }, { t: 1.3, p: 'stance', X: 690 }, { t: 2.6, p: 'stance', X: 690 }, { t: 2.8, p: 'hurt', X: 710 }, { t: 3.1, p: 'hurt', X: 730 }, { t: 3.4, p: 'reel', X: 760 }, { t: 3.85, p: 'reel', X: 800 }, { t: 4.5, p: 'hurt', X: 810 }, { t: 5.1, p: 'stance', X: 780 }]} />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'stance', X: 470 }, { t: 0.9, p: 'stance' }, { t: 1.05, p: 'stanceLow', o: { torso: 26, head: 20 }, X: 450 }, { t: 1.5, p: 'stance', X: 470 }, { t: 2.55, p: 'stance', X: 500 }, { t: 2.7, p: 'jab', X: 520 }, { t: 2.85, p: 'stance' }, { t: 3.0, p: 'cross', X: 540 }, { t: 3.15, p: 'stance' }, { t: 3.3, p: 'hook', X: 560 }, { t: 3.5, p: 'stance' }, { t: 3.7, p: 'upper', X: 580 }, { t: 4.3, p: 'stance', X: 570 }]} />
          <RingOn />
          <Aktor kim="hoca" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'yumrukSik', X: 120 }, { t: 1.3, p: 'cagir', o: { aL1: 120, aL2: 30, head: -10 + kon(t, [[1.3, 2.6]]) } }, { t: 2.6, p: 'yumrukSik' }]} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...vur.map((v) => flash(t, v + 0.02))) * 0.6} />
        </G>
      ),
    };
  },
  // Annesi o adamı görür (3.4 sn)
  d4anne: (t) => ({
    kam: { x: lin(t, 0, 3.4, 470, 490), y: lin(t, 0, 3.4, -240, -290), s: lin(t, 0, 3.4, 1.95, 2.15) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.55} />
        <Aktor kim="anne" t={t} floor={1700} keys={[{ t: 0, p: 'gul', X: 300 }, { t: 0.9, p: 'gul' }, { t: 1.3, p: 'dur', o: { head: -2 } }, { t: 1.6, p: 'dur', o: { head: -2 + kon(t, [[1.6, 2.9]]) } }]} />
        <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#c1121f" opacity={t > 1.25 ? 0.12 + 0.05 * Math.sin(t * 8) : 0} />
      </G>
    ),
  }),
  // "Sonunda... buldum seni." — yalnızca ağız ve çene görünür (2.6 sn)
  d4golge2: (t) => ({
    kam: { x: lin(t, 0, 2.6, -850, -880), y: lin(t, 0, 2.6, 40, 20), s: lin(t, 0, 2.6, 2.95, 3.1) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.8} />
        <Rect x={770} y={640} width={240} height={940} fill="#d9c7a0" opacity={0.28} />
        <Aktor kim="baba" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 4 + kon(t, [[0.3, 1.75]]) }, X: 890 }]} />
        <Defs>
          <LinearGradient id="golgeYuz" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#030304" stopOpacity="1" />
            <Stop offset="0.95" stopColor="#030304" stopOpacity="0.97" />
            <Stop offset="1" stopColor="#030304" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x={600} y={500} width={560} height={384} fill="url(#golgeYuz)" />
        <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={0.28} />
        <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#c1121f" opacity={t > 1.9 ? 0.16 : 0} />
      </G>
    ),
  }),
  // Dikkati dağılır: "Anne?" / "Can! Dikkat et!" / "Bitti!" — yumruk yüzüne santimler kala donar (4.4 sn)
  d4dikkat: (t0) => {
    const t = Math.min(t0, 3.05);
    const donuk = t0 >= 3.05;
    return {
      kam: t < 2.3 ? { x: -40, y: -150, s: 1.25 } : { x: lin(t, 2.3, 3.05, -40, 130), y: lin(t, 2.3, 3.05, -150, 20), s: lin(t, 2.3, 3.05, 1.25, 1.7) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 720 }, { t: 1.6, p: 'stance', X: 700 }, { t: 2.3, p: 'stance', o: { torso: -14, aL1: -30 }, X: 690 }, { t: 3.45, p: 'hook', X: 650 }]} />
          <Aktor kim="canE" f={t < 0.25 ? 1 : -1} t={t} floor={RING_Y} hasar={0.6} keys={[{ t: 0, p: 'stance', X: 500 }, { t: 0.25, p: 'dur', o: { head: -6 } }, { t: 1.0, p: 'dur', o: { head: -10 } }]} />
          <RingOn />
          <Aktor kim="anne" t={t} floor={1700} keys={[{ t: 0, p: 'dur', X: 140 }, { t: 0.95, p: 'cagir', o: { aL1: 120, aL2: 30, aR1: 100, aR2: 40, head: -10 + kon(t, [[1.0, 2.3]]) } }]} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={t > 2.3 ? lin(t, 2.3, 3.05, 0, 0.25) : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#c1121f" opacity={donuk ? 0.18 : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={flash(t0, 3.05)} />
        </G>
      ),
    };
  },
  // Karar: donmuş an (12.8 sn)
  d4karar: (t) => {
    const v = SAHNELER.d4dikkat(4.0);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.4)} /></G> };
  },

  // ===== BÖLÜM 4 v3 (kalkar): tamamen maçın içinde =====
  // Mert'in baskısı: Can iplerde (4.2 sn)
  e4baski: (t) => {
    const vur = [0.45, 0.75, 1.05, 1.5, 2.0];
    const sars = vur.reduce((a, v) => a + (t > v && t < v + 0.2 ? (1 - (t - v) / 0.2) * 12 : 0), 0);
    return {
      kam: { x: 120 + Math.sin(t * 60) * sars, y: -170 + Math.cos(t * 50) * sars, s: lin(t, 0, 4.2, 1.3, 1.42) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'stanceLow', X: 330 }, { t: 0.5, p: 'hurt', X: 320 }, { t: 0.62, p: 'stanceLow' }, { t: 0.8, p: 'hurt', X: 310 }, { t: 0.92, p: 'stanceLow' }, { t: 1.1, p: 'reel', X: 300 }, { t: 1.3, p: 'stanceLow' }, { t: 1.55, p: 'hurt', X: 290 }, { t: 1.8, p: 'stanceLow' }, { t: 2.05, p: 'hurt', X: 285 }, { t: 2.5, p: 'stanceLow', X: 290 }, { t: 3.2, p: 'stance', X: 330 }, { t: 4.2, p: 'stance', X: 350 }]} />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 590 }, { t: 0.35, p: 'stance' }, { t: 0.45, p: 'jab', X: 575 }, { t: 0.6, p: 'stance' }, { t: 0.75, p: 'cross', X: 570 }, { t: 0.9, p: 'stance' }, { t: 1.05, p: 'hook', X: 560 }, { t: 1.25, p: 'stance' }, { t: 1.5, p: 'bodyKick', X: 580 }, { t: 1.75, p: 'stance' }, { t: 2.0, p: 'knee', X: 520 }, { t: 2.3, p: 'stance', X: 560 }, { t: 3.2, p: 'stance', X: 560 }, { t: 4.2, p: 'stance', X: 580 }]} />
          <RingOn />
          <Aktor kim="anne" t={t} floor={1700} keys={[{ t: 0, p: 'dur', X: 0 }, { t: 3.0, p: 'cagir', o: { aL1: 120, aL2: 30, aR1: 100, aR2: 40, head: -10 + kon(t, [[3.1, 3.8]]) } }]} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...vur.map((v) => flash(t, v + 0.02))) * 0.45} />
        </G>
      ),
    };
  },
  // Gong ve köşe: "Hocam... onu yenebilirim." / "Biliyorum. Ya şimdi... ya hiç." (5.8 sn)
  e4kose: (t) => ({
    kam: { x: lin(t, 0, 5.8, 400, 420), y: lin(t, 0, 5.8, -170, -230), s: lin(t, 0, 5.8, 1.5, 1.65) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
        <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'dur', o: { torso: 8 + Math.sin(t * 5) * 3, head: 10 }, X: 900 }]} />
        <Aktor kim="canE" f={-1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'dur', o: { torso: 12 + Math.sin(t * 5.5) * 4, head: 16 + kon(t, [[0.6, 1.95]]) }, X: 400 }, { t: 2.4, p: 'dur', o: { torso: 6 + Math.sin(t * 5.5) * 3, head: 6 } }]} />
        <RingOn />
        <Aktor kim="hoca" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'elBel', X: 70 }, { t: 2.2, p: 'isaret', o: { aL1: 40, head: -6 + kon(t, [[2.3, 4.7]]) } }]} />
      </G>
    ),
  }),
  // Son raunt: geri sayım, karşılıklı atak, klinç (5.2 sn)
  e4son: (t) => {
    const vur = [1.85, 3.0];
    const sars = vur.reduce((a, v) => a + (t > v && t < v + 0.25 ? (1 - (t - v) / 0.25) * 16 : 0), 0);
    return {
      kam: { x: -40 + Math.sin(t * 60) * sars, y: -150 + Math.cos(t * 50) * sars, s: lin(t, 0, 5.2, 1.22, 1.35) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'stance', X: 430 }, { t: 0.4, p: 'jab', X: 450 }, { t: 0.55, p: 'stance' }, { t: 0.95, p: 'stanceLow', o: { torso: 28, head: 22 } }, { t: 1.3, p: 'stance' }, { t: 1.9, p: 'reel', X: 400 }, { t: 2.4, p: 'stance', X: 420 }, { t: 3.0, p: 'upper', X: 450 }, { t: 3.3, p: 'stance', X: 430 }, { t: 4.2, p: 'stance', o: { torso: 8 }, X: 410 }, { t: 5.2, p: 'stance', X: 430 }]} />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 680 }, { t: 0.45, p: 'hurt', X: 690 }, { t: 0.7, p: 'stance' }, { t: 1.0, p: 'headKick', X: 650 }, { t: 1.35, p: 'stance', X: 640 }, { t: 1.85, p: 'hook', X: 600 }, { t: 2.1, p: 'stance' }, { t: 3.05, p: 'hurt', X: 680 }, { t: 3.5, p: 'reel', X: 720 }, { t: 4.2, p: 'stance', o: { torso: -6 }, X: 700 }, { t: 5.2, p: 'stance', X: 680 }]} />
          <RingOn />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={t > 1.9 && t < 2.5 ? 0.35 * Math.sin(((t - 1.9) / 0.6) * Math.PI) : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...vur.map((v) => flash(t, v + 0.02))) * 0.5} />
        </G>
      ),
    };
  },
  // Son 3 saniye: iki yumruk aynı anda, havada donar (4.2 sn)
  e4final: (t0) => {
    const F = 2.6;
    const t = Math.min(t0, F);
    return {
      kam: t < 1.7 ? { x: -40, y: -150, s: lin(t, 0, 1.7, 1.25, 1.35) } : { x: lin(t, 1.7, F, -40, -10), y: lin(t, 1.7, F, -150, -40), s: lin(t, 1.7, F, 1.35, 1.6) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'stance', X: 360 }, { t: 1.7, p: 'stance', o: { torso: 8 }, X: 330 }, { t: 3.05, p: 'cross', X: 330 }]} />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 720 }, { t: 1.7, p: 'stance', o: { torso: -10 }, X: 760 }, { t: 3.05, p: 'hook', X: 760 }]} />
          <RingOn />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={t > 1.7 ? lin(t, 1.7, F, 0, 0.22) : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={flash(t0, F)} />
        </G>
      ),
    };
  },
  e4karar: (t) => {
    const v = SAHNELER.e4final(4.0);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.4)} /></G> };
  },

  // ===== BÖLÜM 5: Yükseliş =====
  // Donan yumruklar çözülür: Can'ınki önce değer, Mert yere (4.4 sn)
  f5ko: (t) => {
    const sars = t > 0.3 && t < 0.6 ? (1 - (t - 0.3) / 0.3) * 22 : 0;
    return {
      kam: t < 0.3 ? { x: -10, y: -40, s: 1.6 } : { x: lin(t, 0.3, 1.6, -10, -40) + Math.sin(t * 70) * sars, y: lin(t, 0.3, 1.6, -40, -150) + Math.cos(t * 60) * sars, s: lin(t, 0.3, 1.6, 1.6, 1.22) },
      el: (
        <G>
          <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', o: { torso: -10 }, X: 760 }, { t: 0.28, p: 'hook', X: 760 }, { t: 0.34, p: 'reel', X: 790 }, { t: 0.9, p: 'reel', X: 840 }, { t: 1.35, p: 'knockedOut', X: 880 }]} />
          <Aktor kim="canE" f={1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'stance', o: { torso: 8 }, X: 330 }, { t: 0.3, p: 'cross', X: 350 }, { t: 0.9, p: 'stance', X: 380 }, { t: 1.9, p: 'win', X: 420 }]} />
          <RingOn />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={flash(t, 0.3)} />
        </G>
      ),
    };
  },
  f5zafer: (t) => SAHNELER.c4zafer(t),
  // Şampiyon ringe girer (10.4 sn)
  f5sampiyon: (t) => ({
    kam: t < 2.6 ? { x: lin(t, 0, 2.6, 0, -120), y: -140, s: lin(t, 0, 2.6, 1.15, 1.25) } : { x: lin(t, 2.6, 10.4, -30, -60), y: lin(t, 2.6, 10.4, 60, 140), s: lin(t, 2.6, 10.4, 1.38, 1.6) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.6} />
          <Ellipse cx={540} cy={1250} rx={620} ry={420} fill="#fff3d6" opacity={0.2} />
          <RingArka />
        <Aktor kim="canE" f={1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'winHeld', X: 380 }, { t: 1.4, p: 'winHeld' }, { t: 1.9, p: 'dur', o: { head: 4 } }, { t: 6.5, p: 'stance', o: { head: 2 } }]} />
        <Aktor kim="sampiyon" f={-1} t={t} floor={RING_Y} keys={[...yuru(0.9, 2.5, 1250, 720, 0.3), { t: 2.7, p: 'dur', o: { head: 6 }, X: 720 }, { t: 2.9, p: 'dur', o: { head: 4 + kon(t, [[2.9, 6.2]]) } }, { t: 6.5, p: 'isaret', o: { aL1: 30, head: 4 + kon(t, [[6.5, 10.1]]) } }, { t: 8.0, p: 'dur', o: { head: 4 + kon(t, [[6.5, 10.1]]) } }]} />
        <RingOn />
        <Ellipse cx={720} cy={1000} rx={300} ry={520} fill="#ffb703" opacity={t > 2.6 ? 0.1 : 0} />
      </G>
    ),
  }),
  f5karar: (t) => {
    const v = SAHNELER.f5sampiyon(10.4);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.42)} /></G> };
  },

  // ===== BÖLÜM 6: Kamp =====
  g6acilis: (t) => kirik(t, 0.65, true),
  g6kirik: (t) => kirik(t, 2.1, false),
  // Hoca'nın sözü (3.9 sn)
  g6soz: (t) => ({
    kam: { x: lin(t, 0, 3.9, 120, 150), y: 140, s: lin(t, 0, 3.9, 1.45, 1.58) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.15} />
        <Aktor kim="can" t={t} keys={[{ t: 0, p: 'dur', o: { head: 6 }, X: 300 }, { t: 3.4, p: 'dur', o: { head: 14 } }, { t: 3.7, p: 'dur', o: { head: 2 } }]} />
        <Aktor kim="hoca" f={-1} t={t} keys={[{ t: 0, p: 'isaret', o: { aL1: 40, head: kon(t, [[0.2, 1.56], [2.32, 3.54]]) }, X: 610 }, { t: 1.7, p: 'elBel', o: { head: kon(t, [[0.2, 1.56], [2.32, 3.54]]) } }]} />
      </G>
    ),
  }),
  // 6 hafta, 6 kesit (12 sn)
  g6montaj: (t) => {
    const p = Math.min(5, Math.floor(t / 2));
    const tt = t - p * 2;
    const vur = (dizi: number[]) => { const v = dizi.filter((x) => tt >= x).pop(); return v == null ? 0 : Math.sin((tt - v) * 9) * Math.exp(-(tt - v) * 3) * 10; };
    const ritim = (d: number, a: string, b: string) => (Math.floor(tt / d) % 2 ? a : b);
    const etiket = `${p + 1}. HAFTA`;
    const cip = ['KONDİSYON +3', 'VURUŞ +4', 'HIZ +3', 'ÇENE +3', 'DAYANIKLILIK +5', 'GÜÇ +5'][p];
    const pop = Math.min(1, Math.max(0, (tt - 0.25) / 0.18));
    const kams = [{ x: 0, y: 60, s: 1.1 }, { x: -60, y: 40, s: 1.25 }, { x: 40, y: 80, s: 1.3 }, { x: -20, y: -130, s: 1.2 }, { x: 0, y: 60, s: 1.15 }, { x: -60, y: 60, s: 1.4 }];
    const k = kams[p];
    const S = k.s + tt * 0.03;
    const ekran = (qx: number, qy: number) => `translate(${(qx - 540 - k.x) / S + 540} ${(qy - 960 - k.y) / S + 960}) scale(${1 / S})`;
    return {
      kam: { x: k.x, y: k.y, s: S },
      el: (
        <G>
          {p === 0 ? (
            <G>
              <Arka src={ART.sehir} iw={1200} ih={1000} dim={0.2} />
              <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#ff9f43" opacity={0.12} />
              <Aktor kim="can" t={tt} keys={yuru(0, 2, 120, 960, 0.15)} />
            </G>
          ) : null}
          {p === 1 ? (
            <G>
              <Arka src={ART.gym} iw={1200} ih={1000} dim={0.1} />
              <Torba x={700} y={560} aci={vur([0.2, 0.45, 0.7, 0.95, 1.25, 1.55])} />
              <Aktor kim="canE" t={tt} keys={[{ t: 0, p: 'stance', X: 430 }, { t: 0.15, p: 'jab' }, { t: 0.3, p: 'stance' }, { t: 0.4, p: 'cross' }, { t: 0.55, p: 'stance' }, { t: 0.65, p: 'hook' }, { t: 0.8, p: 'stance' }, { t: 0.9, p: 'cross' }, { t: 1.05, p: 'stance' }, { t: 1.2, p: 'hook' }, { t: 1.35, p: 'stance' }, { t: 1.5, p: 'upper' }, { t: 1.7, p: 'stance' }]} />
            </G>
          ) : null}
          {p === 2 ? (
            <G>
              <Arka src={ART.gym} iw={1200} ih={1000} dim={0.2} />
              <Aktor kim="can" t={tt} keys={[{ t: 0, p: ritim(0.16, 'zipla', 'dur'), o: { y: Math.floor(tt / 0.16) % 2 ? -40 : 0, aL1: 40, aR1: 40 }, X: 540 }]} />
              <Ellipse cx={540} cy={Math.floor(tt / 0.16) % 2 ? 1500 : 820} rx={190} ry={30} fill="none" stroke="#ddd" strokeWidth={6} opacity={0.7} />
            </G>
          ) : null}
          {p === 3 ? (
            <G>
              <Arka src={ART.gym} iw={1200} ih={1000} dim={0.35} />
              <RingArka />
              <Aktor kim="mertE" f={-1} t={tt} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 700 }, { t: 0.15, p: 'cross', X: 680 }, { t: 0.35, p: 'stance', X: 690 }, { t: 0.5, p: 'elBel', o: { head: 10 + kon(tt, [[0.3, 1.42]]) } }, { t: 1.5, p: 'stance' }]} />
              <Aktor kim="canE" f={1} t={tt} floor={RING_Y} hasar={0.4} keys={[{ t: 0, p: 'stance', X: 470 }, { t: 0.17, p: 'reel', X: 440 }, { t: 0.45, p: 'sitUp', X: 420 }, { t: 1.4, p: 'sitUp' }, { t: 1.75, p: 'stance', X: 460 }]} />
              <RingOn />
            </G>
          ) : null}
          {p === 4 ? (
            <G>
              <Arka src={ART.sehir} iw={1200} ih={1000} dim={0.6} />
              <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#1d3557" opacity={0.25} />
              <Aktor kim="can" f={-1} t={tt} keys={yuru(0, 2, 960, 120, 0.15)} />
              <Yagmur t={t} op={0.5} />
            </G>
          ) : null}
          {p === 5 ? (
            <G>
              <Arka src={ART.gym} iw={1200} ih={1000} dim={0.3} />
              <Torba x={700} y={560} aci={vur([0.3, 0.8, 1.3]) * 2.2} />
              <Aktor kim="canE" t={tt} keys={[{ t: 0, p: 'stance', X: 440 }, { t: 0.3, p: 'hook' }, { t: 0.55, p: 'stance' }, { t: 0.8, p: 'cross' }, { t: 1.05, p: 'stance' }, { t: 1.3, p: 'upper' }, { t: 1.6, p: 'stance' }]} />
              <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(flash(tt, 0.32), flash(tt, 0.82), flash(tt, 1.32)) * 0.35} />
            </G>
          ) : null}
          <G transform={ekran(540, 250)}>
            <Rect x={-170} y={-70} width={340} height={110} rx={18} fill="#e63946" />
            <SvgText x={0} y={18} fontFamily="Oswald_700Bold" fontSize={78} fill="#fff" textAnchor="middle" letterSpacing={4}>{etiket}</SvgText>
          </G>
          <G transform={ekran(540, 400)} opacity={pop}><G transform={`scale(${0.6 + 0.4 * pop})`}>
            <Rect x={-230} y={-48} width={460} height={88} rx={44} fill="#0f2416" stroke="#2ecc71" strokeWidth={4} />
            <SvgText x={0} y={14} fontFamily="Oswald_700Bold" fontSize={50} fill="#7CFC8A" textAnchor="middle" letterSpacing={2}>{'▲ ' + cip}</SvgText>
          </G></G>
        </G>
      ),
    };
  },
  // "Hazırsın." (2.6 sn)
  g6hazir: (t) => ({
    kam: { x: 60, y: 100, s: lin(t, 0, 2.6, 1.3, 1.4) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.15} />
        <Aktor kim="canE" t={t} keys={[{ t: 0, p: 'stance', X: 360 }]} />
        <Aktor kim="hoca" f={-1} t={t} keys={[{ t: 0, p: 'elBel', o: { head: 4 + kon(t, [[0.5, 1.06]]) }, X: 680 }]} />
        <G transform="translate(540 1120)" opacity={Math.min(1, Math.max(0, (t - 0.9) / 0.2))}>
          <Rect x={-260} y={-40} width={520} height={64} rx={32} fill="#0f2416" stroke="#2ecc71" strokeWidth={4} />
          <SvgText x={0} y={7} fontFamily="Oswald_700Bold" fontSize={36} fill="#7CFC8A" textAnchor="middle" letterSpacing={3}>KAMP TAMAMLANDI</SvgText>
        </G>
      </G>
    ),
  }),
  g6karar: (t) => {
    const v = SAHNELER.g6kirik(4.8);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.42)} /></G> };
  },

  // ===== BÖLÜM 7: Erteleme =====
  h7acilis: (t) => ({ kam: { x: 0, y: 0, s: 1.0 }, el: <Yayin t={t} kon2={[[0.5, 0.98], [1.34, 2.0]]} /> }),
  // Evde: Can televizyonda izliyor, annesi gelir (4.6 sn)
  h7ev: (t) => ({
    kam: { x: lin(t, 0, 4.6, 30, -10), y: 40, s: lin(t, 0, 4.6, 1.12, 1.22) },
    el: (
      <G>
        <Arka src={ART.ev} iw={1200} ih={1000} dim={0.45} />
        <Rect x={0} y={1560} width={W} height={360} fill="#2a1d14" />
        <Rect x={560} y={640} width={440} height={300} rx={10} fill="#0d2a66" stroke="#111" strokeWidth={18} />
        <G transform="translate(560 640) scale(0.4074 0.1563)"><Rect x={0} y={0} width={W} height={H} fill="#0d2a66" /></G>
        <G transform="translate(700 600) scale(0.16)"><Aktor kim="sampiyon" t={t} keys={[{ t: 0, p: 'dur', o: { head: 2 + Math.sin(t * 7) * 3 }, X: 540 }]} /></G>
        <Rect x={572} y={880} width={416} height={44} fill="#c1121f" />
        <SvgText x={780} y={912} fontFamily="Oswald_700Bold" fontSize={26} fill="#fff" textAnchor="middle">SON DAKİKA · CAN DEMİR MAÇI ERTELEDİ</SvgText>
        <Ellipse cx={780} cy={800} rx={420} ry={360} fill="#8fb4ff" opacity={0.1 + Math.sin(t * 9) * 0.03} />
        <Rect x={740} y={940} width={80} height={60} fill="#111" />
        <Aktor kim="can" t={t} hasar={0.4} keys={[{ t: 0, p: 'durBak', o: { head: -10, aR1: 60, aR2: 120 }, X: 300 }, { t: 0.4, p: 'dejected', o: { head: 16 + kon(t, [[0.4, 1.87]]), aR1: 60, aR2: 120 } }, { t: 3.4, p: 'dejected', o: { head: 4, aR1: 60, aR2: 120 } }]} />
        <Aktor kim="anne" f={-1} t={t} keys={[{ t: 0, p: 'dur', X: -200 }, ...yuru(1.3, 2.2, -200, 120, 0.25), { t: 2.3, p: 'dur', o: { head: 8 + kon(t, [[2.3, 3.43]]) }, X: 120 }]} />
      </G>
    ),
  }),
  // İyileşme: 3 hafta (6 sn)
  h7iyiles: (t) => {
    const p = Math.min(2, Math.floor(t / 2)); const tt = t - p * 2;
    const kams = [{ x: 80, y: 120, s: 1.35 }, { x: 0, y: 80, s: 1.25 }, { x: -60, y: 60, s: 1.35 }];
    const k = kams[p]; const S = k.s + tt * 0.03;
    const ekran = (qx: number, qy: number) => `translate(${(qx - 540 - k.x) / S + 540} ${(qy - 960 - k.y) / S + 960}) scale(${1 / S})`;
    const pop = Math.min(1, Math.max(0, (tt - 0.25) / 0.18));
    const vur = [0.3, 0.75, 1.2, 1.6].filter((x) => tt >= x).pop();
    const aci = p === 2 && vur != null ? Math.sin((tt - vur) * 9) * Math.exp(-(tt - vur) * 3) * 22 : 0;
    return {
      kam: { x: k.x, y: k.y, s: S },
      el: (
        <G>
          <Arka src={p === 0 ? ART.ev : ART.gym} iw={1200} ih={1000} dim={p === 0 ? 0.4 : 0.2} />
          {p === 0 ? <Aktor kim="can" t={tt} keys={[{ t: 0, p: Math.floor(tt / 0.4) % 2 ? 'yumrukSik' : 'dur', o: { head: 10 }, X: 420 }]} /> : null}
          {p === 1 ? <Aktor kim="canE" t={tt} keys={[{ t: 0, p: 'stance', X: 460 }, { t: 0.3, p: 'jab' }, { t: 0.45, p: 'stance' }, { t: 0.8, p: 'jab' }, { t: 0.95, p: 'stance' }, { t: 1.3, p: 'jab' }, { t: 1.45, p: 'stance' }]} /> : null}
          {p === 2 ? (
            <G>
              <Torba x={700} y={560} aci={aci} />
              <Aktor kim="canE" t={tt} keys={[{ t: 0, p: 'stance', X: 440 }, { t: 0.3, p: 'cross' }, { t: 0.5, p: 'stance' }, { t: 0.75, p: 'hook' }, { t: 0.95, p: 'stance' }, { t: 1.2, p: 'cross' }, { t: 1.4, p: 'stance' }, { t: 1.6, p: 'upper' }, { t: 1.85, p: 'stance' }]} />
            </G>
          ) : null}
          <G transform={ekran(540, 250)}>
            <Rect x={-170} y={-70} width={340} height={110} rx={18} fill="#e63946" />
            <SvgText x={0} y={18} fontFamily="Oswald_700Bold" fontSize={78} fill="#fff" textAnchor="middle" letterSpacing={4}>{`${p + 1}. HAFTA`}</SvgText>
          </G>
          <G transform={ekran(540, 400)} opacity={pop}><G transform={`scale(${0.6 + 0.4 * pop})`}>
            <Rect x={-200} y={-48} width={400} height={88} rx={44} fill="#0f2416" stroke="#2ecc71" strokeWidth={4} />
            <SvgText x={0} y={14} fontFamily="Oswald_700Bold" fontSize={50} fill="#7CFC8A" textAnchor="middle" letterSpacing={2}>{['▲ EL %40', '▲ EL %75', '▲ EL %100'][p]}</SvgText>
          </G></G>
          {p === 2 && tt > 1.6 ? <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(tt, 1.6, 2.0, 0, 0.5)} /> : null}
        </G>
      ),
    };
  },
  // Hoca haberi getirir (4.0 sn)
  h7haber: (t) => ({
    kam: { x: lin(t, 0, 4, 20, 40), y: 60, s: lin(t, 0, 4, 1.08, 1.18) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.2} />
        <Torba x={820} y={560} aci={t < 0.6 ? Math.sin(t * 9) * 8 : Math.sin(t * 9) * Math.exp(-(t - 0.6) * 3) * 8} />
        <Aktor kim="canE" t={t} keys={[{ t: 0, p: 'stance', X: 600 }, { t: 0.2, p: 'cross' }, { t: 0.4, p: 'stance' }, { t: 0.9, p: 'dur', o: { head: 6 } }, { t: 1.2, p: 'dur', o: { head: 4 }, X: 600 }]} f={t < 0.9 ? 1 : -1} />
        <Aktor kim="hoca" t={t} keys={[...yuru(0, 0.9, -150, 260, 0.22), { t: 1.0, p: 'dur', o: { head: kon(t, [[0.6, 0.98], [1.34, 3.04]]) }, X: 260 }, { t: 1.6, p: 'elBel', o: { head: kon(t, [[0.6, 0.98], [1.34, 3.04]]) } }]} />
      </G>
    ),
  }),
  // Mert gelir: "Bana teklif geldi... Can." (4.2 sn)
  h7mert: (t) => ({
    kam: t < 2.6 ? { x: lin(t, 0, 2.6, -80, -200), y: 100, s: lin(t, 0, 2.6, 1.3, 1.6) } : { x: -60, y: 60, s: lin(t, 2.6, 4.2, 1.25, 1.32) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.3} />
        <Aktor kim="canE" f={1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 4 }, X: 380 }, { t: 2.6, p: 'dur', o: { head: -6 } }]} />
        <Aktor kim="hoca" f={1} t={t} ol={0.95} keys={[{ t: 0, p: 'elBel', X: 170 }]} />
        <Aktor kim="mert" f={-1} t={t} keys={[...yuru(0, 0.9, 1250, 790, 0.25), { t: 1.0, p: 'dur', o: { head: 10 + kon(t, [[1.0, 1.91], [2.2, 2.54]]) }, X: 790 }, { t: 2.6, p: 'dur', o: { head: 16 } }]} />
        <Ellipse cx={790} cy={1000} rx={300} ry={520} fill="#c1121f" opacity={t > 2.6 ? 0.14 : 0} />
      </G>
    ),
  }),
  h7karar: (t) => {
    const v = SAHNELER.h7mert(4.2);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.42)} /></G> };
  },

  // ===== BÖLÜM 8: Kemer maçı (Mert kabul etti) =====
  i8kabul: (t) => ({
    kam: t < 2.5 ? { x: lin(t, 0, 2.5, -120, -200), y: 120, s: lin(t, 0, 2.5, 1.45, 1.6) } : t < 3.4 ? { x: 220, y: 140, s: 1.55 } : { x: lin(t, 3.4, 5.2, -160, -230), y: 140, s: lin(t, 3.4, 5.2, 1.5, 1.68) },
    el: (
      <G>
        <Arka src={ART.gym} iw={1200} ih={1000} dim={0.25} />
        <Aktor kim="can" f={1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 4 }, X: 330 }, { t: 2.6, p: 'dur', o: { head: kon(t, [[2.6, 3.26]]) } }, { t: 4.6, p: 'dur', o: { head: -4 } }]} />
        <Aktor kim="mert" f={-1} t={t} keys={[{ t: 0, p: 'dur', o: { head: 8 + kon(t, [[0.3, 1.01], [1.5, 2.35]]) }, X: 740 }, { t: 3.5, p: 'isaret', o: { aL1: 30, head: kon(t, [[3.5, 4.57]]) } }, { t: 4.7, p: 'dur', o: { head: 2 } }]} />
      </G>
    ),
  }),
  i8kamp: (t) => {
    const p = Math.min(1, Math.floor(t / 2)); const tt = t - p * 2;
    const k = p === 0 ? { x: -20, y: 80, s: 1.25 + tt * 0.03 } : { x: 0, y: -120, s: 1.2 + tt * 0.03 };
    const pop = Math.min(1, Math.max(0, (tt - 0.25) / 0.18));
    const vur = [0.2, 0.5, 0.8, 1.1, 1.45].filter((x) => tt >= x).pop();
    return {
      kam: k,
      el: (
        <G>
          {p === 0 ? (
            <G>
              <Arka src={ART.gym} iw={1200} ih={1000} dim={0.15} />
              <Torba x={760} y={560} aci={vur != null ? Math.sin((tt - vur) * 9) * Math.exp(-(tt - vur) * 3) * 14 : 0} />
              <Aktor kim="mertE" t={tt} keys={[{ t: 0, p: 'stance', X: 520 }, { t: 0.2, p: 'cross' }, { t: 0.35, p: 'stance' }, { t: 0.5, p: 'hook' }, { t: 0.65, p: 'stance' }, { t: 0.8, p: 'cross' }, { t: 0.95, p: 'stance' }, { t: 1.1, p: 'upper' }, { t: 1.3, p: 'stance' }, { t: 1.45, p: 'cross' }, { t: 1.6, p: 'stance' }]} />
              <Aktor kim="can" f={1} t={tt} keys={[{ t: 0, p: 'isaret', o: { aL1: 30, head: Math.sin(tt * 6) * 3 }, X: 220 }]} />
            </G>
          ) : (
            <G>
              <Arka src={ART.gym} iw={1200} ih={1000} dim={0.35} />
              <RingArka />
              <Aktor kim="mertE" f={1} t={tt} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 270 }, { t: 0.3, p: 'stanceLow', o: { torso: 24, head: 18 } }, { t: 0.6, p: 'cross', X: 290 }, { t: 0.8, p: 'stance' }, { t: 1.2, p: 'stanceLow', o: { torso: 24, head: 18 } }, { t: 1.5, p: 'hook', X: 300 }, { t: 1.7, p: 'stance' }]} />
              <Aktor kim="canE" f={-1} t={tt} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 830 }, { t: 0.2, p: 'jab', X: 820 }, { t: 0.4, p: 'stance' }, { t: 1.05, p: 'hook', X: 820 }, { t: 1.3, p: 'stance' }]} />
              <RingOn />
            </G>
          )}
          <G transform={ekranTr(k, 540, 250)}>
            <Rect x={-200} y={-70} width={400} height={110} rx={18} fill="#e63946" />
            <SvgText x={0} y={18} fontFamily="Oswald_700Bold" fontSize={72} fill="#fff" textAnchor="middle" letterSpacing={4}>{p ? 'MAÇA 2 GÜN' : 'MAÇA 7 GÜN'}</SvgText>
          </G>
          <G transform={ekranTr(k, 540, 400)} opacity={pop}><G transform={`scale(${0.6 + 0.4 * pop})`}>
            <Rect x={-260} y={-48} width={520} height={88} rx={44} fill="#0f2416" stroke="#2ecc71" strokeWidth={4} />
            <SvgText x={0} y={14} fontFamily="Oswald_700Bold" fontSize={46} fill="#7CFC8A" textAnchor="middle" letterSpacing={2}>{p ? '▲ MERT · SAVUNMA +4' : '▲ MERT · GÜÇ +5'}</SvgText>
          </G></G>
        </G>
      ),
    };
  },
  i8giris: (t) => {
    const e = Math.min(1, Math.max(0, (t - 1.3) / 1.9)); const ee = e * e * (3 - 2 * e);
    const k = { x: 0, y: lin(ee, 0, 1, 85, -150), s: lin(ee, 0, 1, 0.85, 1.15) };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={0.9} ekranOp={1 - Math.min(1, Math.max(0, (t - 2.5) / 0.5))} />
          <RingArka altin />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'zipla', X: 330 }, { t: 0.9, p: 'stance', o: { y: Math.abs(Math.sin(t * 4)) * -3 }, X: 360 }]} />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'win', X: 760 }, { t: 1.1, p: 'stance', o: { y: Math.abs(Math.sin(t * 3.5)) * -3 }, X: 760 }]} />
          <RingOn altin />
          <OnSira t={t} />
          <Alev t={t} at={0.05} x={-10} />
          <Alev t={t} at={0.05} x={1090} />
          <Alev t={t} at={0.45} x={-170} sure={1.1} />
          <Alev t={t} at={0.45} x={1250} sure={1.1} />
          <Rect x={-800} y={-800} width={2680} height={3600} fill="#fff" opacity={flash(t, 0.05) * 0.8} />
          <G opacity={Math.min(1, Math.max(0, (t - 3.1) / 0.3))}><Hud tr={ekranTr(k, 0, 0)} hpA={1} hpB={1} raunt="R1" saat="5:00" /></G>
        </G>
      ),
    };
  },
  i8dovus: (t) => {
    const vurA = [0.6, 0.9, 1.25, 1.7]; const vurB = [3.3, 3.6, 3.95, 4.4, 4.85];
    const sars = [...vurA, ...vurB].reduce((a, v) => a + (t > v && t < v + 0.2 ? (1 - (t - v) / 0.2) * 14 : 0), 0);
    const k = { x: (t < 3 ? -70 : lin(t, 3, 5.2, 120, 260)) + Math.sin(t * 60) * sars, y: -150 + Math.cos(t * 50) * sars, s: t < 3 ? 1.22 : lin(t, 3, 5.2, 1.22, 1.42) };
    const r3 = t >= 3;
    const hpA = r3 ? lin(t, 3.3, 5.0, 0.55, 0.12) : 1;
    const hpB = r3 ? 0.62 : lin(t, 0.6, 1.9, 1, 0.62);
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={t < 2.3 ? 0.7 : 0.4 + Math.min(0.6, Math.max(0, t - 3.3) * 0.5)} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 720 }, { t: 0.65, p: 'hurt', X: 735 }, { t: 0.95, p: 'hurt', X: 750 }, { t: 1.3, p: 'reel', X: 780 }, { t: 1.8, p: 'hurt', X: 790 }, { t: 2.3, p: 'stance', X: 770 }, { t: 3.0, p: 'stance', X: 650 }, { t: 3.3, p: 'cross', X: 620 }, { t: 3.45, p: 'stance' }, { t: 3.6, p: 'hook', X: 600 }, { t: 3.8, p: 'stance' }, { t: 3.95, p: 'bodyKick', X: 600 }, { t: 4.2, p: 'stance' }, { t: 4.4, p: 'upper', X: 580 }, { t: 4.6, p: 'stance' }, { t: 4.85, p: 'hook', X: 560 }, { t: 5.1, p: 'stance', X: 560 }, { t: 5.2, p: 'elBel', o: { head: 8 + kon(t, [[5.2, 6.24]]) }, X: 560 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={r3 ? 0.8 : 0.2} keys={[{ t: 0, p: 'stance', X: 420 }, { t: 0.6, p: 'jab', X: 450 }, { t: 0.75, p: 'stance' }, { t: 0.9, p: 'cross', X: 470 }, { t: 1.05, p: 'stance' }, { t: 1.25, p: 'hook', X: 490 }, { t: 1.45, p: 'stance' }, { t: 1.7, p: 'upper', X: 500 }, { t: 1.95, p: 'stance', X: 490 }, { t: 3.0, p: 'stance', X: 380 }, { t: 3.32, p: 'hurt', X: 360 }, { t: 3.62, p: 'reel', X: 330 }, { t: 3.97, p: 'hurt', X: 300 }, { t: 4.42, p: 'reel', X: 270 }, { t: 4.87, p: 'hurt', X: 250 }, { t: 5.3, p: 'dejected', o: { head: 22 }, X: 240 }]} />
          <RingOn altin />
          <Hud tr={ekranTr(k, 0, 0)} hpA={hpA} hpB={hpB} raunt={r3 ? 'R3' : 'R1'} saat={r3 ? `0:${String(Math.max(0, 42 - Math.floor((t - 3) * 2))).padStart(2, '0')}` : `4:${String(Math.max(0, 31 - Math.floor(t * 3))).padStart(2, '0')}`} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={t > 2.4 && t < 3.0 ? Math.sin(((t - 2.4) / 0.6) * Math.PI) : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...[...vurA, ...vurB].map((v) => flash(t, v + 0.02))) * 0.45} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#c1121f" opacity={t > 5.0 ? 0.12 + 0.06 * Math.sin(t * 8) : 0} />
        </G>
      ),
    };
  },
  i8havlu: (t0) => {
    const t = Math.min(t0, 3.9);
    const yakin = t < 2.8;
    return {
      kam: yakin ? { x: 360, y: 60, s: lin(t, 0, 2.8, 1.5, 1.62) } : { x: -60, y: -60, s: lin(t, 2.8, 3.9, 1.6, 1.85) },
      el: (
        <G>
          <Arena t={t} coskun={1} ekran={null} />
          <RingArka altin />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} hasar={0.9} keys={[{ t: 0, p: 'hurt', o: { head: 14 }, X: 560 }, { t: 3.0, p: 'hurt', o: { head: 4 + kon(t, [[3.0, 3.47]]) } }]} />
          <RingOn altin />
          <Aktor kim="hoca" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'cagir', o: { aL1: 110, aL2: 40, head: -6 + kon(t, [[0.2, 1.36], [1.87, 2.6]]) }, X: 40 }]} />
          <Aktor kim="can" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'cagir', o: { aR1: 150, aR2: 10, aL1: 20, head: -8 }, X: 230 }]} />
          <Rect x={258} y={968} width={90} height={150} rx={10} fill="#f4f4f4" stroke="#ccc" strokeWidth={3} transform={`rotate(${Math.sin(t * 5) * 6} ${258 + 45} ${968})`} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#c1121f" opacity={t0 >= 3.9 ? 0.16 : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={flash(t0, 3.9)} />
        </G>
      ),
    };
  },
  i8karar: (t) => {
    const v = SAHNELER.i8havlu(4.4);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.42)} /></G> };
  },

  // ===== BÖLÜM 10: Sabır (Mert bekledi, kontra, giyotin) =====
  k10zil: (t) => {
    const kose = t >= 2.5;
    const k = kose ? { x: lin(t, 2.5, 5.6, 380, 310), y: 60, s: lin(t, 2.5, 5.6, 1.6, 1.7) } : { x: lin(t, 0, 2.5, -40, -60), y: -150, s: lin(t, 0, 2.5, 1.1, 1.2) };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={0.8} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} hasar={0.6} keys={[{ t: 0, p: 'stance', X: 880 }, { t: 2.4, p: 'stance', o: { y: Math.abs(Math.sin(t * 5)) * -4 }, X: 730 }, { t: 4.8, p: 'stance', X: 690 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'stance', X: 280 }, { t: 2.4, p: 'stance', o: { y: Math.abs(Math.sin(t * 4)) * -3 }, X: 330 }, { t: 4.8, p: 'stance', X: 360 }]} />
          <RingOn altin />
          {kose ? <Aktor kim="hoca" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'elBel', o: { head: -8 }, X: 40 }]} /> : null}
          {kose ? <Aktor kim="can" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'cagir', o: { aR1: 150, aR2: 10, aL1: 20, head: -8 + kon(t, [[2.65, 5.35]]) }, X: 230 }]} /> : null}
          {!kose ? <Hud tr={ekranTr(k, 0, 0)} hpA={0.3} hpB={0.36} raunt="R4" saat={`4:${String(59 - Math.floor(t)).padStart(2, '0')}`} /> : null}
        </G>
      ),
    };
  },
  k10baski: (t) => {
    const vur = [0.4, 0.9, 1.5, 2.4, 4.2];
    const sars = vur.reduce((a, v) => a + (t > v && t < v + 0.18 ? (1 - (t - v) / 0.18) * 9 : 0), 0);
    const k = { x: -20 + Math.sin(t * 60) * sars, y: -170 + Math.cos(t * 50) * sars, s: lin(t, 0, 5.4, 1.28, 1.4) };
    const gard = { torso: 18, head: 22, aL1: 120, aL2: 150, aR1: 110, aR2: 155 };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={0.6} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} hasar={0.6} keys={[{ t: 0, p: 'stance', X: 800 }, { t: 0.4, p: 'jab', X: 770 }, { t: 0.6, p: 'stance' }, { t: 0.9, p: 'cross', X: 750 }, { t: 1.1, p: 'stance' }, { t: 1.5, p: 'hook', X: 730 }, { t: 1.75, p: 'stance' }, { t: 2.4, p: 'jab', X: 700 }, { t: 2.6, p: 'stance', X: 700 }, { t: 3.2, p: 'stance', o: { aL1: 40, aR1: 30, head: -14 + kon(t, [[0.3, 1.8]]) }, X: 720 }, { t: 3.9, p: 'stance', X: 690 }, { t: 4.2, p: 'cross', X: 670 }, { t: 4.4, p: 'stance', X: 680 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'stance', o: gard, X: 380 }, { t: 0.45, p: 'stance', o: { ...gard, head: 14, torso: 8 }, X: 365 }, { t: 0.95, p: 'stance', o: { ...gard, head: 10, torso: 4 }, X: 345 }, { t: 1.55, p: 'hurt', o: { aL1: 100, aL2: 150 }, X: 320 }, { t: 2.0, p: 'stance', o: gard, X: 310 }, { t: 2.45, p: 'stance', o: { ...gard, head: 12 }, X: 295 }, { t: 3.0, p: 'stance', o: gard, X: 290 }, { t: 4.25, p: 'stance', o: { ...gard, head: 10, torso: 6 }, X: 270 }, { t: 5.4, p: 'stance', o: gard, X: 280 }]} />
          <RingOn altin />
          <Hud tr={ekranTr(k, 0, 0)} hpA={lin(t, 0, 5.4, 0.3, 0.26)} hpB={0.36} raunt="R4" saat={`4:${String(54 - Math.floor(t)).padStart(2, '0')}`} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...vur.map((v) => flash(t, v + 0.02))) * 0.25} />
        </G>
      ),
    };
  },
  k10an: (t) => {
    const darbe = 2.0;
    const sars = t > darbe && t < darbe + 0.3 ? (1 - (t - darbe) / 0.3) * 22 : 0;
    const yavas = t > 0.6 && t < darbe;
    const k = { x: -40 + Math.sin(t * 60) * sars, y: -170 + Math.cos(t * 50) * sars, s: yavas ? lin(t, 0.6, darbe, 1.25, 1.55) : t < 0.6 ? 1.22 : lin(t, darbe, 4.8, 1.5, 1.3) };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={t > darbe ? 1 : 0.5} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} hasar={0.6} keys={[{ t: 0, p: 'stance', X: 760 }, { t: 0.6, p: 'stance', o: { torso: -8, aL1: 60, aL2: 90 }, X: 740 }, { t: 1.8, p: 'hook', X: 690 }, { t: darbe + 0.05, p: 'reel', X: 740 }, { t: 2.6, p: 'hurt', X: 840 }, { t: 3.4, p: 'hurt', o: { head: -20 }, X: 860 }, { t: 4.8, p: 'hurt', X: 865 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'stance', X: 400 }, { t: 1.1, p: 'stance', X: 410 }, { t: 1.7, p: 'stanceLow', o: { torso: 52, head: 40, y: 16 }, X: 430 }, { t: darbe, p: 'upper', X: 560 }, { t: 2.4, p: 'stance', X: 580 }, { t: 3.2, p: 'stance', o: { head: -6 }, X: 600 }]} />
          <RingOn altin />
          <Hud tr={ekranTr(k, 0, 0)} hpA={0.26} hpB={lin(t, darbe, darbe + 0.4, 0.36, 0.15)} raunt="R4" saat="4:47" />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#0a1a33" opacity={yavas ? 0.25 : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={t >= darbe ? flash(t, darbe) * 0.8 : 0} />
        </G>
      ),
    };
  },
  k10bitir: (t) => {
    const vur = [0.3, 0.6];
    const kapan = 1.45;
    const sars = vur.reduce((a, v) => a + (t > v && t < v + 0.2 ? (1 - (t - v) / 0.2) * 12 : 0), 0) + (t > kapan && t < kapan + 0.3 ? (1 - (t - kapan) / 0.3) * 24 : 0);
    const k = { x: -200 + Math.sin(t * 60) * sars, y: -220 + Math.cos(t * 50) * sars, s: t < kapan ? lin(t, 0, kapan, 1.35, 1.5) : lin(t, kapan, 4.4, 1.75, 1.6) };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={t < kapan ? 1 : 0.4} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'hurt', X: 830 }, { t: 0.32, p: 'reel', X: 840 }, { t: 0.62, p: 'hurt', X: 845 }, { t: 1.1, p: 'hurt', o: { torso: 10, head: 20 }, X: 840 }, { t: kapan, p: 'guillotine', X: 800 }, { t: 4.4, p: 'guillotine', o: { torso: -18 }, X: 800 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.8} keys={[{ t: 0, p: 'stance', X: 600 }, { t: 0.3, p: 'jab', X: 680 }, { t: 0.45, p: 'stance', X: 690 }, { t: 0.6, p: 'cross', X: 710 }, { t: 0.8, p: 'stance', X: 720 }, { t: 1.25, p: 'clinch', X: 735 }, { t: kapan, p: 'guillotineVictim', X: 740 }, { t: 4.4, p: 'guillotineVictim', X: 735 }]} />
          <RingOn altin />
          <Hud tr={ekranTr(k, 0, 0)} hpA={lin(t, kapan, 4.4, 0.26, 0.18)} hpB={0.15} raunt="R4" saat="4:41" />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...vur.map((v) => flash(t, v))) * 0.35} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#c1121f" opacity={t >= kapan ? flash(t, kapan) * 0.6 : 0} />
        </G>
      ),
    };
  },
  k10bogaz: (t) => {
    const nab = Math.max(0, Math.sin(t * 7.5)) ** 3;
    const sik = Math.sin(t * 3) * 3;
    const k = { x: lin(t, 0, 5.6, -360, -390), y: lin(t, 0, 5.6, -420, -470), s: lin(t, 0, 5.6, 1.8, 1.95) };
    const sn = Math.max(8, 12 - Math.floor(t * 0.75));
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={0.4} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'guillotine', o: { torso: -18 + sik, head: 18 + kon(t, [[0.3, 1.2]]) }, X: 800 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.85} keys={[{ t: 0, p: 'guillotineVictim', o: { aR1: 40 + sik * 2 }, X: 735 }, { t: 3.6, p: 'guillotineVictim', o: { aR1: 45 }, X: 735 }, { t: 5.4, p: 'guillotineVictim', o: { aR1: 125 + Math.sin(t * 30) * 4, aR2: 15 }, X: 735 }]} />
          <RingOn altin />
          <Hud tr={ekranTr(k, 0, 0)} hpA={lin(t, 0, 5.6, 0.18, 0.06)} hpB={0.15} raunt="R4" saat={`0:${String(sn).padStart(2, '0')}`} />
          <Rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill="#5a0000" opacity={0.18 + nab * 0.22} />
        </G>
      ),
    };
  },
  k10karar: (t) => {
    const v = SAHNELER.k10bogaz(5.4);
    return { kam: { ...v.kam, s: v.kam.s * (1 + 0.16 * (t / 10.4)), y: v.kam.y - 140 * (t / 10.4) }, el: <G>{v.el}<Rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.45)} /></G> };
  },
  // ===== BÖLÜM 9: Güven (Can havluyu atmadı) =====
  j9havlu: (t) => {
    const indi = t > 0.55;
    const ty = indi ? lin(t, 0.55, 0.9, 968, 1330) : 968;
    return {
      kam: { x: lin(t, 0, 4.6, 360, 300), y: 60, s: lin(t, 0, 4.6, 1.62, 1.5) },
      el: (
        <G>
          <Arena t={t} coskun={1} ekran={null} />
          <RingArka altin />
          <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} hasar={0.9} keys={[{ t: 0, p: 'hurt', o: { head: 4 }, X: 560 }, { t: 1.4, p: 'hurt', o: { head: 10 + kon(t, [[3.2, 3.8]]) * 0.5 } }, { t: 3.6, p: 'stance', o: { head: 6 }, X: 560 }]} />
          <RingOn altin />
          <Aktor kim="hoca" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'cagir', o: { aL1: 110, aL2: 40, head: -6 }, X: 40 }, { t: 0.8, p: 'elBel', o: { head: -10 } }]} />
          <Aktor kim="can" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'cagir', o: { aR1: 150, aR2: 10, aL1: 20, head: -8 + kon(t, [[0.2, 0.62]]) }, X: 230 }, { t: 0.6, p: 'isaret', o: { aL1: 40, head: -6 + kon(t, [[1.0, 4.42]]) } }]} />
          <Rect x={258} y={ty} width={90} height={150} rx={10} fill="#f4f4f4" stroke="#ccc" strokeWidth={3} transform={`rotate(${indi ? lin(t, 0.55, 0.9, 0, 70) : Math.sin(t * 5) * 6} ${258 + 45} ${ty})`} opacity={indi ? lin(t, 0.8, 1.1, 1, 0) : 1} />
        </G>
      ),
    };
  },
  j9kontra: (t) => {
    const darbe = 2.2;
    const sars = t > darbe && t < darbe + 0.25 ? (1 - (t - darbe) / 0.25) * 18 : 0;
    const yavas = t > 0.9 && t < 2.2;
    const k = { x: -60 + Math.sin(t * 60) * sars, y: -150 + Math.cos(t * 50) * sars, s: yavas ? lin(t, 0.9, 2.2, 1.12, 1.35) : t < 0.9 ? 1.1 : lin(t, 2.2, 4.6, 1.3, 1.18) };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={t > darbe ? 1 : 0.6} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'stance', X: 820 }, { t: 0.5, p: 'stance', X: 800 }, { t: 1.6, p: 'hook', X: 740 }, { t: 2.0, p: 'hook', X: 730 }, { t: 2.25, p: 'reel', X: 790 }, { t: 2.8, p: 'hurt', X: 840 }, { t: 3.6, p: 'reel', X: 850 }, { t: 4.6, p: 'hurt', X: 840 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.85} keys={[{ t: 0, p: 'stance', X: 300 }, { t: 0.9, p: 'stance', X: 320 }, { t: 1.7, p: 'stanceLow', o: { torso: 32, head: 26 }, X: 360 }, { t: 2.05, p: 'stanceLow', o: { torso: 30, head: 24 }, X: 420 }, { t: 2.2, p: 'upper', X: 500 }, { t: 2.55, p: 'stance', X: 480 }, { t: 3.3, p: 'stance', X: 470 }]} />
          <RingOn altin />
          <Hud tr={ekranTr(k, 0, 0)} hpA={0.14} hpB={lin(t, 2.2, 2.6, 0.62, 0.34)} raunt="R3" saat={`0:${String(Math.max(0, 31 - Math.floor(t))).padStart(2, '0')}`} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#0a1a33" opacity={yavas ? 0.22 : 0} />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={t >= darbe ? flash(t, darbe) * 0.7 : 0} />
        </G>
      ),
    };
  },
  j9kombo: (t) => {
    const vur = [0.3, 0.55, 0.85, 1.4];
    const sars = vur.reduce((a, v) => a + (t > v && t < v + 0.2 ? (1 - (t - v) / 0.2) * (v === 1.4 ? 26 : 12) : 0), 0);
    const k = { x: 20 + Math.sin(t * 60) * sars, y: -150 + Math.cos(t * 50) * sars, s: t < 1.4 ? lin(t, 0, 1.4, 1.35, 1.45) : lin(t, 1.4, 4.0, 1.45, 1.2) };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={t > 1.4 ? 1 : 0.8} ekran={null} />
          <RingArka altin />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} keys={[{ t: 0, p: 'hurt', X: 660 }, { t: 0.32, p: 'hurt', X: 675 }, { t: 0.57, p: 'reel', X: 690 }, { t: 0.87, p: 'hurt', X: 700 }, { t: 1.42, p: 'reel', X: 720 }, { t: 1.65, p: 'knockedOut', X: 760 }]} />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.85} keys={[{ t: 0, p: 'stance', X: 480 }, { t: 0.3, p: 'jab', X: 500 }, { t: 0.45, p: 'stance' }, { t: 0.55, p: 'cross', X: 515 }, { t: 0.7, p: 'stance' }, { t: 0.85, p: 'hook', X: 530 }, { t: 1.05, p: 'stance' }, { t: 1.4, p: 'headKick', X: 540 }, { t: 1.8, p: 'stance', X: 520 }, { t: 2.4, p: 'yumrukSik', X: 500 }]} />
          <RingOn altin />
          <Alev t={t} at={1.6} x={-10} />
          <Alev t={t} at={1.6} x={1090} />
          <Hud tr={ekranTr(k, 0, 0)} hpA={0.14} hpB={lin(t, 0.3, 1.5, 0.34, 0.03)} raunt="R3" saat="0:24" />
          <Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#fff" opacity={Math.max(...vur.map((v) => flash(t, v + 0.02))) * (t > 1.3 ? 0.8 : 0.4)} />
        </G>
      ),
    };
  },
  j9sayim: (t) => {
    const k = { x: lin(t, 0, 4.6, -40, -60), y: -120, s: lin(t, 0, 4.6, 1.12, 1.25) };
    return {
      kam: k,
      el: (
        <G>
          <Arena t={t} coskun={t < 2.6 ? 1 : 0.5} ekran={null} />
          <RingArka altin />
          <Aktor kim="mertE" f={1} t={t} floor={RING_Y} hasar={0.85} keys={[{ t: 0, p: 'stance', o: { y: Math.abs(Math.sin(t * 5)) * -4 }, X: 290 }, { t: 2.6, p: 'stance', o: { head: 8 }, X: 290 }]} />
          <Aktor kim="sampiyonE" f={-1} t={t} floor={RING_Y} hasar={0.7} keys={[{ t: 0, p: 'knockedOut', X: 800 }, { t: 1.9, p: 'knockedOut', X: 800 }, { t: 2.3, p: 'sitUp', X: 800 }, { t: 2.9, p: 'hurt', X: 820 }, { t: 3.4, p: 'stance', o: { head: 6 + kon(t, [[3.3, 4.07]]) }, X: 820 }]} />
          <RingOn altin />
        </G>
      ),
    };
  },
  j9kose: (t) => ({
    kam: t < 4.9 ? { x: lin(t, 0, 4.9, 380, 300), y: 60, s: 1.55 } : { x: -60, y: -40, s: lin(t, 4.9, 7.2, 1.7, 1.85) },
    el: (
      <G>
        <Arena t={t} coskun={0.7} ekran={null} />
        <RingArka altin />
        <Aktor kim="mertE" f={-1} t={t} floor={RING_Y} hasar={0.85} keys={[{ t: 0, p: 'dur', o: { torso: 10 + Math.sin(t * 3) * 3, head: 14 }, X: 560 }, { t: 4.9, p: 'dur', o: { torso: 6, head: 4 + kon(t, [[5.4, 6.8]]) }, X: 560 }]} />
        <RingOn altin />
        <Aktor kim="hoca" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'cagir', o: { aL1: 120, aL2: 30, head: -8 + kon(t, [[0.2, 1.86]]) }, X: 40 }, { t: 2.0, p: 'elBel', o: { head: -4 } }]} />
        <Aktor kim="can" f={1} t={t} floor={1700} keys={[{ t: 0, p: 'dur', o: { head: -10 }, X: 230 }, { t: 2.0, p: 'isaret', o: { aL1: 30, head: -10 + kon(t, [[2.1, 5.25]]) } }, { t: 5.3, p: 'dur', o: { head: -12 } }]} />
      </G>
    ),
  }),
  j9karar: (t) => {
    const v = SAHNELER.j9kose(7.0);
    return { kam: v.kam, el: <G>{v.el}<Rect x={-400} y={-400} width={W + 800} height={H + 800} fill="#000" opacity={lin(t, 0, 0.5, 0.1, 0.42)} /></G> };
  },
};

type Bolum = { baslikSahne: string; baslik: string; kararSahne: string; kararAn: number; sonAn: number; kart: [string, string][]; sonraki: number; ek?: string; soru?: [string, string] };
const BOLUMLER: Bolum[] = [
  { baslikSahne: 'b2eldiven', baslik: 'BÖLÜM 2 · İLK DAYAK', kararSahne: 'b2karar', kararAn: 3.7, sonAn: 10.35, sonraki: 3, kart: [['GİZLİCE GİT', 'Annene yalan söyle, antrenmana kaç'], ['GERÇEĞİ ANLAT', 'Onu ikna etmeye çalış']] },
  { baslikSahne: 'k10zil', baslik: 'BÖLÜM 10 · SABIR', kararSahne: 'k10karar', kararAn: 0.3, sonAn: 6.2, sonraki: 11, ek: 'GİYOTİNDEN KURTULMAYI YOL\'DA DENE · ÜCRETSİZ', soru: ['GİYOTİNDE 12 SANİYE', 'MERT NE YAPMALI?'], kart: [['ZİLE KADAR DAYANSIN', 'Nefesini tut, bekle'], ['KALDIRIP ÇAKSIN', 'Slam ile kurtulsun']] },
  { baslikSahne: 'j9havlu', baslik: 'BÖLÜM 9 · GÜVEN', kararSahne: 'j9karar', kararAn: 0.3, sonAn: 5.6, sonraki: 10, ek: 'KENDİ KEMERİNİ YOL\'DA KAZAN · ÜCRETSİZ', soru: ['4. RAUNT', 'MERT NE YAPMALI?'], kart: [['BİTİRMEYE GİTSİN', 'Şampiyon sarsık'], ['SABIRLI OLSUN', 'Kontrayla vursun']] },
  { baslikSahne: 'i8kabul', baslik: 'BÖLÜM 8 · KEMER MAÇI', kararSahne: 'i8karar', kararAn: 0.3, sonAn: 5.0, sonraki: 9, ek: 'KENDİ KEMERİNİ YOL\'DA KAZAN · ÜCRETSİZ', soru: ['SENCE CAN', 'NE YAPMALI?'], kart: [['HAVLUYU ATSIN', 'Mert’i korusun'], ['MERT’E GÜVENSİN', 'Son söz Mert’in'] ] },
  { baslikSahne: 'h7ev', baslik: 'BÖLÜM 7 · ERTELEME', kararSahne: 'h7karar', kararAn: 0.3, sonAn: 5.75, sonraki: 8, ek: 'KENDİ HİKÂYENİ YOL\'DA YAZ · ÜCRETSİZ', soru: ['SENCE MERT', 'NE YAPMALI?'], kart: [['KABUL ETSİN', 'Şampiyonla dövüşsün'], ['REDDETSİN', 'Can için geri adım'] ] },
  { baslikSahne: 'g6soz', baslik: 'BÖLÜM 6 · KAMP', kararSahne: 'g6karar', kararAn: 0.3, sonAn: 5.95, sonraki: 7, ek: 'KENDİ KAMPINI YOL\'DA KUR · ÜCRETSİZ', soru: ['SENCE CAN', 'NE YAPMALI?'], kart: [['DÖVÜŞSÜN', 'Kırık elle kafese çık'], ['ERTELESİN', 'Kemer bekleyebilir']] },
  { baslikSahne: 'f5zafer', baslik: 'BÖLÜM 5 · YÜKSELİŞ', kararSahne: 'f5karar', kararAn: 0.3, sonAn: 6.1, sonraki: 6, ek: 'KEMER BEKLİYOR.', soru: ['SENCE CAN', 'NE YAPMALI?'], kart: [['MEYDAN OKUSUN', 'Hemen, bu gece'], ['KAMPA GİRSİN', 'Önce hazırlansın']] },
  { baslikSahne: 'd4kalk', baslik: 'BÖLÜM 4 · DOKUZ', kararSahne: 'e4karar', kararAn: 0.4, sonAn: 5.8, sonraki: 5, ek: 'SON 3 SANİYE.', soru: ['SENCE HANGİ YUMRUK', 'ÖNCE DEĞECEK?'], kart: [['CAN\'INKİ', 'Ve salon yıkılır'], ['MERT\'İNKİ', 'Ve her şey biter']] },
  { baslikSahne: 'd4kalk-eski', baslik: 'BÖLÜM 4 · DOKUZ', kararSahne: 'd4karar', kararAn: 0.4, sonAn: 6.0, sonraki: 5, ek: 'PEKİ O ADAM KİM?', soru: ['SENCE CAN', 'KURTULACAK MI?'], kart: [['KAÇAR', 'Son anda sıyrılır'], ['YUMRUĞU YER', 'Ve her şey değişir']] },
  { baslikSahne: 'c4kalk', baslik: 'BÖLÜM 4 · DOKUZ', kararSahne: 'c4karar', kararAn: 3.85, sonAn: 8.75, sonraki: 5, ek: 'NEDEN ŞİMDİ GERİ DÖNDÜ?', soru: ['SENCE CAN', 'NE YAPMALI?'], kart: [['DİNLESİN', 'Babasının hikâyesini öğrensin'], ['ARKASINI DÖNSÜN', 'Onu asla affetmesin']] },
  { baslikSahne: 'c3mutfak', baslik: 'BÖLÜM 3 · SON ŞANS', kararSahne: 'c3final', kararAn: 2.95, sonAn: 7.3, sonraki: 4, ek: 'KAYBEDERSE... HER ŞEY BİTER.', soru: ['SENCE CAN', 'KALKACAK MI?'], kart: [['KALKAR', 'Herkesi şaşırtır'], ['KALKAMAZ', 'Ve hikâye bambaşka döner']] },
  { baslikSahne: 'b3gece', baslik: 'BÖLÜM 3 · GİZLİ ANTRENMAN', kararSahne: 'b3karar', kararAn: 0.3, sonAn: 8.5, sonraki: 4, ek: 'VE SENCE ANNESİNE KİM SÖYLEDİ?', kart: [['ÖZÜR DİLE', 'Bırakacağına söz ver'], ['SALONA GÖTÜR', 'Annesi kendi gözüyle görsün']] },
  { baslikSahne: 'b2beldiven', baslik: 'BÖLÜM 2 · KORKAK MI?', kararSahne: 'b2bkarar', kararAn: 0.3, sonAn: 7.45, sonraki: 3, kart: [["MERT'İ GİZLİCE İZLE", 'Zayıf noktasını bul'], ['KENDİ OYUNUNA ODAKLAN', 'Hocanın planına güven']] },
  { baslikSahne: 'vitrin', baslik: 'BÖLÜM 1 · İLK GÜN', kararSahne: 'karar', kararAn: 4.3, sonAn: 9.75, sonraki: 2, kart: [['RİNGE ÇIK', 'Korkmadığını hemen göster'], ['BEKLE, ÖNCE ÖĞREN', 'Sabret, zamanı gelince çık']] },
];

const ALT_Y: Record<string, number> = { k10zil: 1660, k10baski: 1660, k10an: 1660, k10bitir: 1660, k10bogaz: 1660, b2dovus: 230, j9havlu: 1660, j9kontra: 1660, j9kombo: 1660, j9sayim: 1660, j9kose: 1660, i8dovus: 1660, i8havlu: 1660, h7acilis: 1640, f5ko: 1660, f5zafer: 1660, f5sampiyon: 1640, e4baski: 1660, e4kose: 1660, e4final: 1660, d4acilis: 1660, d4kalk: 1640, d4dovus: 1640, d4dikkat: 1660, d4golge: 1500, d4golge2: 1500, d4anne: 1560, c4dokuz: 1660, c4kalk: 1640, c4dovus: 1640, c4zafer: 1640, c4karar: 1500, c3soguk: 1640, c3final: 1640 };
// Fragman yazıları: [başlangıç, bitiş, metin, y, boyut, renk]
const FR: Record<string, [number, number, string, number, number?, string?][]> = {
  fr1: [[0.05, 1.5, 'HER EFSANE...', 1480, 104], [1.55, 3.0, 'BİR YERDEN BAŞLAR.', 1480, 104]],
  fr2: [[0.95, 2.4, 'YERE DÜŞERSİN.', 1480, 110]],
  fr3: [[0.0, 0.0, '', 0]],
  b3soguk: [[1.75, 3.4, '3 HAFTA ÖNCE', 990, 120]],
  i8dovus: [[2.45, 3.0, '3. RAUNT', 960, 150, '#ffffff']],
  k10zil: [[0.25, 1.9, '4. RAUNT', 960, 160, '#ffffff']],
  k10bitir: [[1.6, 3.6, 'GİYOTİN!', 1600, 170, '#e63946']],
  j9sayim: [[0.1, 0.65, '7', 430, 240, '#ffffff'], [0.72, 1.3, '8', 430, 240, '#ffffff'], [1.85, 2.5, '9', 430, 300, '#ffd166']],
  h7mert: [[2.65, 4.2, 'YENİ RAKİP: MERT', 430, 120, '#e63946']],
  g6acilis: [[0, 2.1, 'MAÇA 3 GÜN KALA', 330, 110, '#ffffff'], [2.2, 3.6, '6 HAFTA ÖNCE', 990, 130, '#ffffff']],
  g6hazir: [[0.9, 2.6, 'HAZIRSIN', 420, 190, '#f2c14e']],
  f5ko: [[0.9, 2.9, 'NAKAVT!', 640, 200, '#f2c14e']],
  f5sampiyon: [[2.7, 6.3, 'ŞAMPİYON · 18-0', 430, 110, '#ffb703']],
  e4kose: [[4.9, 5.8, 'SON RAUNT', 1680, 150, '#f2c14e']],
  e4son: [[0, 1, '0:10', 330, 120, '#ffd166'], [1, 2, '0:09', 330, 120, '#ffd166'], [2, 3, '0:08', 330, 120, '#ffd166'], [3, 4, '0:07', 330, 120, '#ffd166'], [4, 5.2, '0:06', 330, 120, '#ffd166']],
  e4final: [[0, 4.2, '0:03', 330, 150, '#e63946']],
  d4acilis: [[0.3, 2.4, '9', 640, 320, '#e63946']],
  d4kalk: [[0.7, 1.9, 'KALKTI!', 1720, 190, '#f2c14e']],
  c4dokuz: [[0.2, 2.6, '9', 640, 320, '#e63946']],
  c4kalk: [[0.7, 1.9, 'KALKTI!', 1720, 190, '#f2c14e']],
  c4baba: [[1.65, 3.6, 'BABASI.', 520, 170, '#e63946']],
  c3soguk: [[0.1, 1.15, '6', 640, 300, '#ffffff'], [1.19, 2.85, '7', 640, 300, '#ffffff'], [3.0, 4.6, '2 GÜN ÖNCE', 990, 120]],
  c3final: [[2.0, 2.9, '8', 640, 300, '#e63946']],
  fr4: [[0.1, 0.85, 'KALKARSIN.', 1480, 110], [0.9, 1.75, 'ÇALIŞIRSIN.', 1480, 110], [1.8, 3.2, 'BİR DAHA. BİR DAHA.', 1480, 96]],
  fr5: [[0.2, 1.15, 'VE BİR GÜN...', 520, 104], [1.15, 2.9, 'KAFESİN ORTASINDASIN.', 1430, 92, '#ffffff']],
  fr6: [[0.15, 2.6, 'BÜTÜN DÜNYA', 1610, 92, '#f2c14e'], [0.7, 2.6, 'ADINI HAYKIRIYOR.', 1715, 92]],
  fr7: [[0.2, 2.6, 'BU HİKÂYEYİ', 880, 120], [1.55, 2.6, 'SEN YAZIYORSUN.', 1020, 120, '#e63946']],
};
const ALT: Record<string, Alt[]> = {
  i8kabul: [[0.3, 1.05, 'mert', 'Kabul ediyorum...'], [1.5, 2.4, 'mert', '...ama bir şartla.'], [2.6, 3.3, 'can', 'Ne şartı?'], [3.5, 4.62, 'mert', 'Köşemde sen olacaksın.']],
  i8kamp: [[0.2, 3.0, '', 'Bir hafta boyunca Can, onu kendi yöntemleriyle hazırladı.']],
  i8giris: [[0.6, 1.85, '', 'Ve kemer maçı başladı.']],
  i8dovus: [[5.2, 5.7, 'sampiyon', 'Bitti,'], [5.91, 6.3, 'sampiyon', 'Bitti, çocuk.'], [6.35, 7.3, 'can', 'Kalk Mert! Kalk!']],
  k10zil: [[2.65, 5.35, 'can', 'Sabret... O sol kroşe gelecek.']],
  k10baski: [[0.3, 2.3, 'sampiyon', 'Kaçma çocuk! Vur bana!'], [3.2, 4.6, 'hoca', 'Ne bekliyorsun Mert?!']],
  k10an: [[1.05, 1.85, 'can', 'Eğil!'], [2.7, 4.4, '', 'Can\'ın planı... işledi!']],
  k10bogaz: [[0.3, 1.35, 'sampiyon', 'Uyu, çocuk.'], [1.8, 4.45, 'can', 'Bırakma Mert! Ellerini kurtar!']],
  j9havlu: [[0.2, 0.85, 'can', 'Atmıyorum!'], [1.0, 4.42, 'can', 'Kontrayı bekle Mert! Sol kroşesini bekle!']],
  j9kontra: [[1.6, 2.25, 'can', 'Şimdi!']],
  j9kombo: [[1.7, 3.9, '', 'Ve şampiyon... yerde!']],
  j9sayim: [[0.0, 3.0, '', 'Yedi... sekiz... dokuz... ve kalkıyor.'], [3.3, 4.1, 'sampiyon', 'Daha bitmedi.']],
  j9kose: [[0.2, 1.86, 'hoca', 'Bitir onu Mert! Şimdi bitir!'], [2.1, 3.65, 'can', 'Hayır. Sabret.'], [4.1, 5.25, 'can', 'O hâlâ tehlikeli.'], [5.4, 6.8, 'mert', 'Sen ne dersen... o.']],
  i8havlu: [[0.2, 1.4, 'hoca', 'Havluyu at Can!'], [1.87, 2.65, 'hoca', 'Onu bitirecek!'], [3.0, 3.5, 'mert', 'Atma...']],
  h7acilis: [[0.5, 1.0, 'sampiyon', 'Kaçtı.'], [1.34, 2.05, 'sampiyon', 'Çünkü korktu.']],
  h7ev: [[0.4, 1.9, 'can', 'Herkes korktuğumu sanıyor...'], [2.3, 3.45, 'anne', 'Onları dinleme oğlum.']],
  h7iyiles: [[0.2, 2.55, '', 'Can, elinin iyileşmesini bekledi.'], [3.6, 4.35, '', 'Ama zaman...'], [4.86, 5.7, '', '...onu beklemedi.']],
  h7haber: [[0.6, 1.0, 'hoca', 'Can...'], [1.34, 3.08, 'hoca', 'Şampiyon yeni rakibini açıkladı.'], [3.3, 3.7, 'can', 'Kim?']],
  h7mert: [[1.0, 1.95, 'mert', 'Bana teklif geldi...'], [2.2, 2.6, 'mert', '...Can.']],
  g6acilis: [[0.7, 1.35, 'can', 'Aaah! Elim!'], [1.45, 1.95, 'hoca', 'Can!'], [2.3, 3.35, '', 'Altı hafta önce...']],
  g6soz: [[0.2, 1.6, 'hoca', 'Şampiyonu yenmek istiyorsan...'], [2.32, 3.6, 'hoca', '...önce kendini yeneceksin.']],
  g6montaj: [[0.24, 0.85, '', 'Her sabah.'], [1.03, 2.75, '', 'Her gece. Altı hafta boyunca.'], [6.3, 7.45, 'mert', 'Hadi şampiyon, kalk!'], [7.55, 8.2, 'can', 'Bir daha!']],
  g6hazir: [[0.5, 1.1, 'hoca', 'Hazırsın.']],
  g6kirik: [[0.1, 1.45, '', 'Ama maça üç gün kala...'], [2.15, 2.8, 'can', 'Aaah! Elim!'], [2.95, 3.35, 'hoca', 'Elin...'], [3.7, 4.78, 'hoca', 'Elin... kırılmış olabilir.']],
  f5ko: [[1.5, 2.45, '', 'Can\'ın yumruğu...'], [2.62, 3.3, '', '...önce değdi.']],
  f5zafer: [[0.9, 1.85, 'anne', 'Başardın oğlum!'], [2.0, 2.65, '', 'O gece...'], [2.92, 3.98, '', '...bir yıldız doğdu.']],
  f5sampiyon: [[0.2, 1.55, '', 'Ama kemere giden yolda...'], [1.82, 2.55, '', '...biri daha var.'], [2.9, 4.15, 'sampiyon', 'Güzel yumruktu, çocuk.'], [5.04, 6.2, 'sampiyon', 'Ama ben Mert değilim.'], [6.5, 7.2, 'sampiyon', 'Kemer bende.'], [8.33, 9.3, 'sampiyon', 'Gelip alabilirsen...'], [9.85, 10.3, 'sampiyon', '...al.']],
  e4baski: [[0.2, 1.15, 'mert', 'Yat artık yere!'], [2.0, 3.05, 'hoca', 'Gardını indirme!'], [3.1, 3.85, 'anne', 'Hadi oğlum!']],
  e4kose: [[0.7, 1.05, 'can', 'Hocam...'], [1.25, 1.95, 'can', 'Hocam... onu yenebilirim.'], [2.3, 2.8, 'hoca', 'Biliyorum.'], [3.05, 3.65, 'hoca', 'Ya şimdi...'], [4.1, 4.7, 'hoca', 'Ya şimdi... ya hiç.']],
  e4final: [[0.2, 0.95, '', 'Üç saniye...'], [1.2, 1.85, '', 'İki yumruk.']],
  d4acilis: [[2.0, 3.0, 'anne', 'Kalk... oğlum.']],
  d4kalk: [[2.0, 3.25, 'mert', 'Bu... imkânsız.']],
  d4golge: [[0.2, 1.4, '', 'Ama salonda biri...'], [1.65, 2.6, '', '...Can\'ı izliyordu.']],
  d4dovus: [[1.3, 2.65, 'hoca', 'Şimdi Can! Şimdi!']],
  d4anne: [[1.6, 2.95, 'anne', 'Hayır... olamaz.']],
  d4golge2: [[0.3, 1.85, 'yabanci', 'Sonunda... buldum seni.']],
  d4dikkat: [[0.3, 0.85, 'can', 'Anne?'], [1.0, 2.35, 'anne', 'Can! Dikkat et!'], [2.4, 2.95, 'mert', 'Bitti!']],
  c4dokuz: [[2.25, 3.35, 'anne', 'Kalk... oğlum.']],
  c4kalk: [[2.05, 3.3, 'mert', 'Bu... imkânsız.']],
  c4dovus: [[1.3, 2.65, 'hoca', 'Şimdi Can! Şimdi!']],
  c4zafer: [[0.6, 1.3, 'anne', 'Oğlum!']],
  c4yabanci: [[0.2, 1.5, '', 'Ama o gece salonda...'], [1.75, 2.9, '', '...biri daha vardı.']],
  c4yuzles: [[0.2, 0.55, 'anne', 'Sen...'], [0.75, 1.8, 'anne', 'Sen... burada ne arıyorsun?'], [2.4, 2.8, 'can', 'Anne...'], [3.05, 3.8, 'can', 'Anne... kim bu adam?']],
  c4baba: [[0.2, 1.45, 'baba', 'Oğlumu görmeye geldim.']],
  c4karar: [[0.3, 2.1, '', 'On yıl önce kaybolan baba...'], [2.39, 3.65, '', '...neden şimdi geri döndü?']],
  c3soguk: [[1.7, 2.66, 'anne', 'Can! Kalk!']],
  c3mutfak: [[0.3, 0.77, 'can', 'Anne...'], [1.92, 3.35, 'can', 'Sana yalan söylemeyeceğim.'], [3.75, 5.61, 'can', 'Her sabah o salona gidiyorum.']],
  c3anne: [[0.5, 0.89, 'anne', 'Yarın...'], [1.4, 2.42, 'anne', 'Yarın... beni o salona götür.']],
  c3giris: [[0.2, 1.05, '', 'Ertesi sabah...'], [1.48, 2.72, '', 'Salonda herkes sustu.']],
  c3yuzyuze: [[0.2, 1.43, 'anne', 'Oğluma bir şey olursa,'], [1.62, 2.74, 'anne', 'Karşında beni bulursun.'], [3.0, 3.85, 'hoca', 'Hanımefendi,'], [4.37, 6.0, 'hoca', 'Oğlunuzda ben bir şey gördüm.'], [6.26, 7.01, 'hoca', 'Bir şans verin.']],
  c3sart: [[0.3, 0.88, 'anne', 'Bir maç.'], [1.03, 1.71, 'anne', 'Kaybederse...'], [2.0, 2.67, 'anne', 'Her şey biter.']],
  c3rakip: [[0.2, 0.96, 'hoca', 'Rakibi...'], [1.28, 1.64, 'hoca', 'Rakibi... Mert.'], [2.3, 3.53, 'mert', 'Bu sefer kalkamayacaksın.']],
  c3final: [[0.2, 1.45, '', 'Ve maç günü geldi.']],
  b3gece: [[0.3, 1.29, '', 'Annesi uyurken...'], [2.11, 4.53, '', 'Can, sabahın altısında sessizce evden çıktı.']],
  b3salon: [[0.3, 1.22, 'hoca', 'Geç kaldın evlat.'], [1.6, 2.95, 'can', 'Bir daha olmayacak hocam.']],
  b3montaj: [[0.2, 2.92, '', 'Haftalarca her sabah aynı yalan, aynı salon.'], [3.39, 5.23, '', 'Ve Can her gün biraz daha güçlendi.']],
  b3mert: [[0.4, 1.97, 'mert', 'Annen biliyor mu buraya geldiğini?'], [2.4, 3.52, 'mert', 'Görürüz bakalım.']],
  b3soguk: [[0.15, 1.33, 'anne', 'Bu eldivenler ne Can?']],
  b3kim: [[0.27, 0.63, '', 'Peki...'], [1.49, 2.59, '', 'Peki... annesine kim söyledi?']],
  b3ev: [[0.2, 2.86, '', 'O akşam annesi, çantasında bir şey buldu.'], [3.0, 4.18, 'anne', 'Bu eldivenler ne Can?'], [4.38, 5.51, 'anne', 'Bana yalan mı söyledin?'], [5.8, 7.54, 'anne', 'Biri bana her şeyi anlattı, Can.'], [7.74, 8.25, 'anne', 'Her şeyi.']],
  fr3: [[1.35, 2.84, 'can', 'Daha gong çalmadı.']],
  b2beldiven: [[0.3, 1.75, '', 'Can eldivenlere baktı...'], [1.94, 2.6, '', '...ve almadı.'], [3.0, 3.58, 'mert', 'Korktu!'], [3.81, 5.0, 'mert', 'Ben demiştim, bebek bu.']],
  b2bhoca: [[0.3, 1.33, 'hoca', 'Korkmak ayıp değil.'], [1.85, 3.46, 'hoca', 'Hazır olmadan ringe çıkmak ayıp.']],
  b2bmontaj: [[0.2, 1.37, '', 'O günden sonra Can,'], [1.63, 3.2, '', 'her sabah altıda salondaydı.'], [3.7, 5.16, 'hoca', 'Bir daha. Bir daha! Bir daha!']],
  b2bkura: [[0.2, 1.18, '', 'Üç ay geçti.'], [1.38, 3.07, '', 'Gençler turnuvasının kurası çekildi.'], [3.3, 3.86, 'can', 'İlk maçım...'], [4.2, 4.6, 'can', "Mert'le."]],
  b2eldiven: [[0.4, 1.96, '', 'Can eldivenleri yerden aldı.'], [2.24, 3.25, '', 'Elleri titriyordu.'], [3.9, 5.3, 'mert', 'Merak etme, yavaş vuracağım.']],
  b2hakem: [[0.3, 1.02, 'hoca', 'Bir raunt.'], [1.55, 2.81, 'hoca', 'Ben durdurmadıkça devam.']],
  b2dovus: [[3.3, 5.06, '', 'Herkes onun kalkmayacağını düşündü.'], [7.4, 8.55, 'mert', 'Hâlâ kalkıyor musun?']],
  b2kalk: [[0.25, 1.74, 'can', 'Daha gong çalmadı.']],
  b2gong: [[0.3, 1.89, 'hoca', 'Yarın sabah altıda burada ol.']],
  b2ev: [[0.3, 0.69, 'anne', 'Can!'], [0.92, 1.84, 'anne', 'Yüzüne ne oldu?'], [2.24, 3.91, 'anne', 'Bir daha o salona gitmeyeceksin!']],
  b2karar: [[0.3, 1.36, '', 'Annesi yasakladı.'], [1.58, 3.42, '', "Ama Can'ın aklı hâlâ o ringde."]],
  vitrin: [[0.7, 2.68, '', 'İstanbul. On iki yaşında bir çocuk...'], [3.25, 5.77, '', '...ve bir vitrinde, hayatını değiştirecek bir maç.']],
  kapi: [[0.25, 3.61, '', 'Ertesi sabah, mahallenin eski boks salonunun kapısındaydı.']],
  salon: [[1.7, 2.75, 'mert', 'Hocam, kreş mi açtık?']],
  hoca: [[0.25, 2.68, 'hoca', 'Kes sesini Mert. Gel evlat. Adın ne?']],
  can: [[0.25, 0.55, 'can', 'Can.'], [1.3, 2.4, 'can', 'Can. Bir gün şampiyon olacağım.']],
  meydan: [[0.35, 2.79, 'mert', 'Öyle mi? Çık o zaman ringe. Hemen şimdi.']],
  karar: [[0.3, 0.9, '', 'İlk günü.'], [1.27, 4.05, '', 'Karşısında iki yaş büyük, bir yıldır çalışan biri.']],
};

function Kapanis({ t }: { t: number }) {
  const u = (d: number, f = 0.5) => ease(Math.max(0, Math.min(1, (t - d) / f)));
  return (
    <G>
      <G opacity={u(0.1, 0.6)} transform={`translate(540 860) scale(${1.25 - 0.25 * u(0.1, 0.8)}) translate(-540 -860)`}>
        <SvgText x={540} y={930} fontFamily="Oswald_700Bold" fontSize={300} fill="#e63946" textAnchor="middle" letterSpacing={60}>YOL</SvgText>
      </G>
      <G opacity={u(0.7)}>
        <SvgText x={540} y={1050} fontFamily="Oswald_700Bold" fontSize={70} fill="#ffffff" textAnchor="middle" letterSpacing={18}>KAFESTEN KEMERE</SvgText>
      </G>
      <G opacity={u(1.6)}>
        <Rect x={250} y={1150} width={580} height={110} rx={55} fill="#e63946" />
        <SvgText x={540} y={1225} fontFamily="Oswald_700Bold" fontSize={62} fill="#fff" textAnchor="middle" letterSpacing={6}>ŞİMDİ ÜCRETSİZ</SvgText>
        <SvgText x={540} y={1340} fontFamily="Oswald_700Bold" fontSize={44} fill="#b9b2a6" textAnchor="middle" letterSpacing={8}>APP STORE · GOOGLE PLAY</SvgText>
      </G>
    </G>
  );
}

export default function Studyo() {
  const [fontOk] = useFonts({ Oswald_700Bold });
  const [t, setT] = useState<number>((globalThis as any).__T ?? 0);
  const [sahne, setSahne] = useState<string>((globalThis as any).__SAHNE ?? 'test');
  useEffect(() => {
    const on = () => {
      setT((globalThis as any).__T ?? 0);
      setSahne((globalThis as any).__SAHNE ?? 'test');
    };
    window.addEventListener('studyo-t', on);
    return () => window.removeEventListener('studyo-t', on);
  }, []);
  useEffect(() => {
    if (fontOk) (globalThis as any).__STUDYO_HAZIR = true;
  }, [fontOk]);
  const s = (SAHNELER[sahne] ?? SAHNELER.test)(t);
  const kam = s.kam ?? { x: 0, y: 0, s: 1 };
  return (
    <View style={{ width: 540, height: 960, overflow: 'hidden', backgroundColor: '#000' }}>
      <Svg width={540} height={960} viewBox={`0 0 ${W} ${H}`}>
        <Defsler />
        <G transform={`translate(${W / 2 + kam.x} ${H / 2 + kam.y}) scale(${kam.s}) translate(${-W / 2} ${-H / 2})`}>{s.el}</G>
        {BOLUMLER.map((b) => (
          <G key={b.baslikSahne}>
            {sahne === b.baslikSahne ? <Baslik t={t} a={0} b={2.4} metin={b.baslik} /> : null}
            {sahne === b.kararSahne ? <KararKart t={t} a={b.kararAn} k={b.kart} soru={b.soru} /> : null}
            {sahne === b.kararSahne ? <Son t={t} a={b.sonAn} sonraki={b.sonraki} ek={b.ek} /> : null}
          </G>
        ))}
        <Altyazi t={t} list={ALT[sahne] ?? []} y={ALT_Y[sahne] ?? 1330} />
        {sahne.startsWith('fr') ? <Sinema /> : null}
        {(FR[sahne] ?? []).filter((x) => x[2]).map(([a, b, m, y, sz, r], i) => <Yazi key={i} t={t} a={a} b={b} metin={m} y={y} size={sz ?? 100} renk={r ?? '#fff'} />)}
        {sahne === 'fr8' ? <Kapanis t={t} /> : null}
      </Svg>
    </View>
  );
}
