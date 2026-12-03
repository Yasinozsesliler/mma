// Vücut haritası: ön görünüşte sakatlık (kırmızı) ve yorgunluk (turuncu) parlamaları.
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, RadialGradient, Stop } from 'react-native-svg';
import { fatigue, fatigueLabel } from '../engine/fatigue';
import type { GameState, Injury, StatKey } from '../engine/types';
import { L, LOC } from '../i18n';
import { C } from './theme';

/** Sakatlığın vücuttaki yeri (ön görünüş, 100×200): sporcunun sağı ekranın solunda. */
export const PART: Record<StatKey, { x: number; y: number; ad: () => string }> = {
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

export function BodyMap({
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


export type BodyMark = { x: number; y: number; renk: string; ust: string; alt: string; pct: number };

/** Aktif sakatlıklar (en fazla iki) ve yorgunluk işaretleri. */
export function bodyMarks(s: GameState): BodyMark[] {
  const k = s.pending.kamp;
  const inj: Injury[] = [...(k?.sakatlik ? [k.sakatlik] : []), ...s.sakatliklar.filter((x) => x !== k?.sakatlik)];
  const out: BodyMark[] = inj.slice(0, 2).map((i) => ({ ...PART[i.stat], renk: C.red, ust: PART[i.stat].ad(), alt: L("SAKAT"), pct: Math.min(95, i.ceza * 5) }));
  const y = Math.round(fatigue(s));
  if (y >= 20) out.push({ x: 42, y: 146, renk: C.orange, ust: L("BACAKLAR"), alt: fatigueLabel(s).toLocaleUpperCase(LOC), pct: y });
  return out;
}

export type { StatKey };
