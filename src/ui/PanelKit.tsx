// Kamp yönetim ekranlarının ortak parçaları: altın çizgili koyu panel, başlık bandı, kutu ve iç kart.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { F } from './theme';

export const GOLD = '#d9a441';
export const LINE = '#5a4626';
export const CREAM = '#efe4cd';

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <LinearGradient colors={['rgba(30,25,19,0.97)', 'rgba(14,12,10,0.98)']} style={pk.panel}>
      <LinearGradient colors={['#2c241a', '#17130e']} style={pk.head}>
        <Text style={pk.headT}>{title}</Text>
      </LinearGradient>
      {children}
    </LinearGradient>
  );
}

export function Box({ title, children, style }: { title?: string; children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[pk.box, style]}>
      {title ? <Text style={pk.sec}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Inner({ title, children, style }: { title?: string; children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[pk.inner, style]}>
      {title ? <Text style={pk.innerT}>{title}</Text> : null}
      {children}
    </View>
  );
}

/** Değer çubuğu (yüzde). */
export function Meter({ pct, renk, h = 12 }: { pct: number; renk: string; h?: number }) {
  return (
    <View style={[pk.meter, { height: h }]}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', backgroundColor: renk }} />
    </View>
  );
}

/** Basit radar: eksen adları, değerler (0-1) ve eksen altında renkli fark etiketleri. */
export function MiniRadar({ size, axes, base, now, deltas, renk = GOLD }: { size: number; axes: string[]; base: number[]; now: number[]; deltas: (string | null)[]; renk?: string }) {
  const c = size / 2;
  const R = size * 0.29;
  const pt = (i: number, v: number) => {
    const a = (-90 + (360 / axes.length) * i) * (Math.PI / 180);
    return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v];
  };
  const poly = (f: (i: number) => number) => axes.map((_, i) => pt(i, f(i)).join(',')).join(' ');
  return (
    <Svg width={size} height={size}>
      {[0.33, 0.66, 1].map((r) => (
        <Polygon key={r} points={poly(() => r)} fill="none" stroke={LINE} strokeWidth={1} />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, 1);
        return <Line key={i} x1={c} y1={c} x2={x} y2={y} stroke={LINE} strokeWidth={1} />;
      })}
      <Polygon points={poly((i) => base[i])} fill="rgba(160,160,170,0.15)" stroke="#8a8f99" strokeWidth={1} strokeDasharray="3 3" />
      <Polygon points={poly((i) => now[i])} fill={`${renk}66`} stroke={renk} strokeWidth={2} />
      {axes.map((_, i) => {
        const [x, y] = pt(i, now[i]);
        return <Circle key={i} cx={x} cy={y} r={3} fill={renk} />;
      })}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 1.38);
        const d = deltas[i];
        return (
          <G key={a}>
            <SvgText x={x} y={y - (d ? 3 : -3)} fill="#d8cfbf" fontSize={10} fontFamily={F.semi} textAnchor="middle">
              {a}
            </SvgText>
            {d ? (
              <SvgText x={x} y={y + 10} fill={d.startsWith('-') ? '#ff6b6b' : '#5ccf8a'} fontSize={11} fontFamily={F.bold} textAnchor="middle">
                {d}
              </SvgText>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );
}

export const pk = StyleSheet.create({
  panel: { borderRadius: 10, borderWidth: 1, borderColor: LINE, padding: 8, gap: 8 },
  head: { marginHorizontal: -8, marginTop: -8, paddingVertical: 9, borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomWidth: 1, borderBottomColor: GOLD, alignItems: 'center' },
  headT: { color: '#f3e8d2', fontFamily: F.display, fontSize: 20, letterSpacing: 1 },
  box: { borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 9, gap: 8, backgroundColor: 'rgba(10,9,8,0.55)' },
  sec: { color: CREAM, fontFamily: F.display, fontSize: 14, letterSpacing: 0.5, textAlign: 'center' },
  inner: { borderWidth: 1, borderColor: LINE, borderRadius: 5, padding: 8, backgroundColor: 'rgba(24,20,15,0.9)', gap: 4 },
  innerT: { color: CREAM, fontFamily: F.display, fontSize: 13, textAlign: 'center', marginBottom: 2 },
  meter: { borderRadius: 2, backgroundColor: '#2a2a2e', borderWidth: 1, borderColor: '#3a3a40', overflow: 'hidden' },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  k: { color: '#e7dfcf', fontFamily: F.medium, fontSize: 12 },
  kBig: { color: CREAM, fontFamily: F.display, fontSize: 14 },
  note: { color: '#1d1a15', fontFamily: F.medium, fontSize: 13, lineHeight: 19 },
  bubble: { flex: 1, backgroundColor: '#f1ece2', borderRadius: 8, padding: 10 },
  coach: { width: 52, height: 52, borderRadius: 6, borderWidth: 1, borderColor: LINE, backgroundColor: '#1a150f', alignItems: 'center', justifyContent: 'center' },
});
