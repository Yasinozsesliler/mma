import { L, LOC } from '../i18n';
import { useBeltSkin } from '../cosmetics';
import { useId } from 'react';
import { Platform } from 'react-native';
import Svg, { Defs, G, Image as SvgImage, LinearGradient, Path, Stop, Text as SvgText, TextPath, TSpan } from 'react-native-svg';
import { ORGS } from '../engine/data';
import type { OrgId, WeightClass } from '../engine/types';
import { WEIGHT_CLASSES } from '../engine/data';
import { BELT_IMAGES } from './beltAssets';

/** Organizasyona göre kemer renkleri: [metal açık, metal koyu, kayış, taş, logo]. */
const PALETTE: Record<OrgId, [string, string, string, string, string]> = {
  ufc: ['#ffe9a8', '#b8862b', '#0b0b0c', '#d7263d', '#d20a0a'],
  pfl: ['#f4f6f9', '#8a929e', '#0e1116', '#3a86ff', '#1c4fc4'],
  one: ['#ffe39a', '#c18f2a', '#4a080d', '#f2c14e', '#c8102e'],
  mvp: ['#ffd98a', '#9c6d1c', '#14110b', '#2ec4b6', '#0f8a80'],
  cfc: ['#e8ebf0', '#7d8591', '#2a080c', '#e63946', '#e63946'],
  oktagon: ['#ffe08a', '#b8862b', '#0a1a3a', '#e63946', '#e63946'],
  tkl: ['#f4f6f9', '#9aa3ad', '#3a0508', '#e30a17', '#e30a17'],
  dwcs: ['#ffe9a8', '#b8862b', '#0b0b0c', '#d7263d', '#d20a0a'],
  amator: ['#d9d9d9', '#8a8a8a', '#222', '#e63946', '#e63946'],
};

/** Kemer görselinin kırpılmış ölçüsü; yazılar bu koordinatlarda yerleşir. */
const VB_W = 2381;
const VB_H = 1124;
/** Web'de varsayılan yazı tipi serif; telefondaki kalın sans görünüm korunur. */
const FONT = Platform.OS === 'web' ? 'Arial Black, Arial, Helvetica, sans-serif' : undefined;

const hex = (h: string) => {
  const s = h.replace('#', '');
  const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
};
const dist = (a: string, b: string) => {
  const x = hex(a);
  const y = hex(b);
  return x.reduce((t, v, i) => t + Math.abs(v - y[i]), 0);
};

/** Renklere en yakın hazır kemer görseli (metal açık, metal koyu, kayış). */
function pickImage(hi: string, lo: string, strap: string) {
  let best = BELT_IMAGES[0];
  let bd = Infinity;
  for (const b of BELT_IMAGES) {
    const d = dist(hi, b.renk[0]) + dist(lo, b.renk[1]) * 1.5 + dist(strap, b.renk[2]) * 1.2;
    if (d < bd) {
      bd = d;
      best = b;
    }
  }
  return best.src;
}

/** Yazının verilen genişliğe sığacağı yazı boyu. */
const fit = (text: string, max: number, room: number, k = 0.62) => Math.min(max, room / Math.max(2, text.length * k));

function star(cx: number, cy: number, R: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + 36 * i) * Math.PI) / 180;
    const rr = i % 2 ? r : R;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/** Şampiyonluk kemeri: kartallı altın orta plaka, altıgen yan plakalar, deri kayış.
 *  Organizasyon adı ve şampiyonluk yazıları görselin üstüne yazılır. */
export function Belt({ org, siklet, width = 300, dim = false, skin, logoText, ribbonOverride }: { org: OrgId; siklet?: WeightClass; width?: number; dim?: boolean; skin?: string[] | null; /** Dövüş sporları ligi: logo plakası ve kurdele yazısı */ logoText?: string; ribbonOverride?: string }) {
  const equipped = useBeltSkin();
  const sk = skin === undefined ? equipped : skin;
  const [hi, lo, strap, gem] = sk && sk.length >= 4 ? sk : PALETTE[org];
  const src = pickImage(hi, lo, strap);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const metal = `m${id}`;
  const banner = `b${id}`;
  const arc = `a${id}`;

  const mark = logoText ?? ORGS[org].kisa;
  const ribbonText = ribbonOverride ?? L("WORLD CHAMPION{0}", [siklet ? ' · ' + WEIGHT_CLASSES[siklet].ad.toLocaleUpperCase(LOC) : '']);
  const arcText = logoText ? L("ŞAMPİYONLUK KEMERİ") : 'MMA WORLD CHAMPION';
  // Küçük kemerlerde ince yazılar okunmaz; yalnızca ad kalır.
  const small = width < 140;

  const topFs = fit(mark, 104, 236);
  const shieldFs = fit(mark, 66, 160);
  const hexFs = fit(mark, 72, 175);
  const sideFs = fit(mark, 46, 150);
  const ribbonFs = Math.max(26, Math.min(62, 600 / (ribbonText.length * 0.68)));
  const arcFs = Math.max(20, Math.min(32, 330 / (arcText.length * 0.6)));

  /** Kabartma yazı: koyu gölge + metal dolgu. */
  const raised = (x: number, y: number, fs: number, text: string, fill: string) => (
    <G>
      <SvgText x={x + fs * 0.03} y={y + fs * 0.41} fill="#000" opacity={0.55} fontSize={fs} fontFamily={FONT} fontWeight="bold" fontStyle="italic" textAnchor="middle">
        {text}
      </SvgText>
      <SvgText x={x} y={y + fs * 0.36} fill={fill} stroke="rgba(0,0,0,0.45)" strokeWidth={fs * 0.025} fontSize={fs} fontFamily={FONT} fontWeight="bold" fontStyle="italic" textAnchor="middle">
        {text}
      </SvgText>
    </G>
  );

  return (
    <Svg width={width} height={(width * VB_H) / VB_W} viewBox={`0 0 ${VB_W} ${VB_H}`} opacity={dim ? 0.35 : 1}>
      <Defs>
        <LinearGradient id={metal} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" />
          <Stop offset="0.35" stopColor={hi} />
          <Stop offset="1" stopColor={lo} />
        </LinearGradient>
        <Path id={banner} d="M878 834 Q1193 1066 1528 813" />
        <Path id={arc} d="M1001 352 Q1193 241 1380 345" />
      </Defs>

      <SvgImage href={src} x={0} y={0} width={VB_W} height={VB_H} preserveAspectRatio="none" />

      {/* Üst logo plakası */}
      {raised(1193, 190, topFs, mark, `url(#${metal})`)}

      {/* Kalkan: gümüş yazı */}
      {raised(1193, 560, shieldFs, mark, '#eef1f5')}

      {/* Sol altıgen: logo; sağ altıgen: defne içinde yıldız */}
      {raised(408, 561, hexFs, mark, `url(#${metal})`)}
      <Path d={star(1988, 548, 40, 16)} fill={gem} stroke="rgba(0,0,0,0.5)" strokeWidth={3} />
      <Path d={star(1984, 542, 22, 9)} fill="#fff" opacity={0.25} />

      {/* Dış yan plakalar: perspektifle daralan logo */}
      {[38, 2343].map((x) => (
        <G key={x} transform={`translate(${x} 578) scale(0.42 1)`}>
          {raised(0, 0, sideFs, mark, `url(#${metal})`)}
        </G>
      ))}

      {!small && (
        <>
          {/* Orta plakadaki kavisli bant: oyma yazı */}
          <SvgText fill="rgba(0,0,0,0.62)" fontSize={arcFs} fontFamily={FONT} fontWeight="bold" textAnchor="middle" letterSpacing={arcFs * 0.06}>
            <TextPath href={`#${arc}`} startOffset="50%">
              <TSpan dy={arcFs * 0.36}>{arcText}</TSpan>
            </TextPath>
          </SvgText>

          {/* Alt kurdele */}
          <SvgText fill={`url(#${metal})`} stroke="rgba(0,0,0,0.5)" strokeWidth={1.6} fontSize={ribbonFs} fontFamily={FONT} fontWeight="bold" textAnchor="middle" letterSpacing={ribbonFs * 0.04}>
            <TextPath href={`#${banner}`} startOffset="50%">
              <TSpan dy={ribbonFs * 0.36}>{ribbonText}</TSpan>
            </TextPath>
          </SvgText>
        </>
      )}
    </Svg>
  );
}
