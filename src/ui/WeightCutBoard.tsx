// Kilo düşme ve hidrasyon yönetimi: haftalık ilerleme eğrisi, kesim yöntemi, etki önizlemesi ve hoca tavsiyesi.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { cutCost } from '../engine/camp';
import { CUT_IDS, CUT_METHODS, cutNote, hydration, setCutMethod, weightTrack } from '../engine/campCare';
import { WEIGHT_CLASSES } from '../engine/data';
import type { GameState, StatKey } from '../engine/types';
import { L, LOC } from '../i18n';
import { Icon, type IconName } from './components';
import { Box, CREAM, GOLD, Inner, LINE, Meter, MiniRadar, Panel, pk } from './PanelKit';
import { C, F } from './theme';

type Act = (fn: (s: GameState) => void) => void;

function Chart({ s, w }: { s: GameState; w: number }) {
  const limit = WEIGHT_CLASSES[s.fighter.siklet].kg;
  const t = weightTrack(s, limit);
  const h = 170;
  const pad = { l: 46, r: 10, t: 10, b: 22 };
  const lo = limit - 0.8;
  const hi = t.start + 0.6;
  const X = (wk: number) => pad.l + ((w - pad.l - pad.r) * wk) / Math.max(1, t.total);
  const Y = (kg: number) => pad.t + ((h - pad.t - pad.b) * (hi - kg)) / (hi - lo);
  const line = (f: (wk: number) => number, upto: number) => Array.from({ length: upto + 1 }, (_, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(f(i)).toFixed(1)}`).join(' ');
  const kg = (n: number) => `${n.toLocaleString(LOC, { maximumFractionDigits: 1 })} kg`;
  return (
    <Svg width={w} height={h}>
      <Line x1={pad.l} y1={pad.t} x2={pad.l} y2={h - pad.b} stroke="#8a8478" strokeWidth={1} />
      <Line x1={pad.l} y1={h - pad.b} x2={w - pad.r} y2={h - pad.b} stroke="#8a8478" strokeWidth={1} />
      {[t.start, limit].map((v) => (
        <SvgText key={v} x={pad.l - 6} y={Y(v) + 4} fill={CREAM} fontSize={10.5} fontFamily={F.semi} textAnchor="end">
          {kg(v)}
        </SvgText>
      ))}
      <Line x1={pad.l} y1={Y(limit)} x2={w - pad.r} y2={Y(limit)} stroke="#e0393e" strokeWidth={1.2} strokeDasharray="5 4" />
      <Path d={line(t.ideal, t.total)} stroke="#e0393e" strokeWidth={2} fill="none" />
      <Path d={line(t.actual, t.cur)} stroke="#ffffff" strokeWidth={2.5} fill="none" />
      <Circle cx={X(t.cur)} cy={Y(t.actual(t.cur))} r={4.5} fill="#fff" />
      {Array.from({ length: t.total + 1 }, (_, i) => (
        <SvgText key={i} x={X(i)} y={h - 6} fill={i === t.cur ? GOLD : '#8a8478'} fontSize={9.5} fontFamily={F.semi} textAnchor="middle">
          {i === 0 ? '' : L("H{0}", [i])}
        </SvgText>
      ))}
    </Svg>
  );
}

const AXES: [StatKey, () => string][] = [
  ['kondisyon', () => L("Kondisyon")],
  ['cene', () => L("Çene")],
  ['hiz', () => L("Hız")],
  ['vurus', () => L("Güç")],
  ['gures', () => L("Güreş")],
];

export function WeightCutBoard({ s, act, width }: { s: GameState; act?: Act; width: number }) {
  const k = s.pending.kamp!;
  const m = k.kilo ?? 'normal';
  const d = CUT_METHODS[m];
  const limit = WEIGHT_CLASSES[s.fighter.siklet].kg;
  const t = weightTrack(s, limit);
  const su = hydration(s);
  const kilit = !!k.kesim;
  const sapma = t.now - t.ideal(t.cur);
  const durum = m === 'sert' ? L("RİSKLİ") : sapma > 0.6 ? L("GERİDE") : L("PLANA UYGUN (GÜVENLİ)");
  const durumRenk = m === 'sert' ? '#ff5a5a' : sapma > 0.6 ? '#f0a030' : C.green;
  const st = s.fighter.stats;
  const base = AXES.map(([a]) => Math.min(1, st[a] / 85));
  const now = AXES.map(([a]) => Math.min(1.15, Math.max(0.05, (st[a] + (d.mods[a] ?? 0) * 4) / 85)));
  const deltas = AXES.map(([a]) => (d.mods[a] ? `${d.mods[a]! > 0 ? '+' : ''}${d.mods[a]}` : null));
  return (
    <Panel title={L("KİLO DÜŞME")}>
      <Box title={L("HAFTALIK İLERLEME")}>
        <Chart s={s} w={width - 36} />
        <View style={{ flexDirection: 'row', gap: 14, justifyContent: 'center' }}>
          <View style={wc.leg}>
            <View style={[wc.legLine, { backgroundColor: '#e0393e' }]} />
            <Text style={wc.legT}>{L("İDEAL KESİM EĞRİSİ")}</Text>
          </View>
          <View style={wc.leg}>
            <View style={[wc.legLine, { backgroundColor: '#fff' }]} />
            <Text style={wc.legT}>{L("GERÇEK KİLO")}</Text>
          </View>
        </View>
        <Text style={wc.status}>
          {L("KESİM DURUMU:")} <Text style={{ color: durumRenk }}>{durum}</Text>
        </Text>
        <Meter pct={su} renk={su >= 80 ? '#4fc37a' : su >= 65 ? '#f0a030' : '#e0393e'} />
        <Text style={wc.status}>
          {L("SU DENGESİ:")} <Text style={{ color: su >= 80 ? C.green : su >= 65 ? '#f0a030' : '#ff5a5a' }}>{`%${su} (${su >= 80 ? L("İYİ") : su >= 65 ? L("ORTA") : L("DÜŞÜK")})`}</Text>
        </Text>
      </Box>

      <Box title={L("KESİM STRATEJİSİ")}>
        <Text style={wc.pick}>{kilit ? L("SON 48 SAAT BAŞLADI: YÖNTEM KİLİTLİ") : L("YÖNTEM SEÇ")}</Text>
        {CUT_IDS.map((id) => {
          const x = CUT_METHODS[id];
          const on = m === id;
          return (
            <Pressable key={id} disabled={!act || kilit} onPress={() => act?.((g) => setCutMethod(g, id))} style={[wc.opt, on && wc.optOn]}>
              <Icon name={x.icon as IconName} size={26} color={x.renk} />
              <View style={{ flex: 1 }}>
                <Text style={[wc.optT, on && { color: '#fff' }]}>[{x.ad()}]</Text>
                <Text style={[wc.optA, { color: x.riskRenk }]}>{x.alt()}</Text>
              </View>
              <Icon name="chevron-right" size={18} color={on ? CREAM : '#6d6455'} />
            </Pressable>
          );
        })}
        <Inner>
          <View style={pk.kv}>
            <Text style={pk.kBig}>{L("SÜRE:")}</Text>
            <Text style={[pk.kBig, { color: C.green }]}>{m === 'sert' ? L("Son 48 saat") : L("{0} hafta", [t.total])}</Text>
          </View>
          <View style={pk.kv}>
            <Text style={pk.kBig}>{L("TARTI YÜKÜ:")}</Text>
            <Text style={[pk.kBig, { color: C.green }]}>{`${d.tartiYuku.toLocaleString(LOC)} kg`}</Text>
          </View>
          {m === 'kademeli' ? (
            <View style={pk.kv}>
              <Text style={pk.kBig}>{L("MALİYET:")}</Text>
              <Text style={[pk.kBig, { color: GOLD }]}>{`$${cutCost(s).toLocaleString(LOC)}`}</Text>
            </View>
          ) : null}
          <View style={[pk.kv, m === 'sert' && wc.riskRow]}>
            <Text style={pk.kBig}>{L("RİSK:")}</Text>
            <Text style={[pk.kBig, { color: d.riskRenk }]}>{d.risk()}</Text>
          </View>
        </Inner>
        <Text style={wc.hint}>{L("Tartı yükü: son 48 saatte atman gereken kiloyu azaltır. Sert yöntem kafeste iri çıkarır ama enerji ve çene kaybettirir.")}</Text>
      </Box>

      <Box title={L("ETKİ VE HOCA TAVSİYESİ")}>
        <Inner title={L("ETKİ ÖNİZLEMESİ")}>
          <View style={{ alignItems: 'center' }}>
            <MiniRadar size={Math.min(270, width - 60)} axes={AXES.map(([, a]) => a())} base={base} now={now} deltas={deltas} renk="#4fd1b5" />
          </View>
        </Inner>
        <Inner title={L("HOCANIN NOTU")}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={pk.coach}>
              <Icon name="whistle" size={24} color={GOLD} />
            </View>
            <View style={pk.bubble}>
              <Text style={pk.note}>{cutNote(s)}</Text>
            </View>
          </View>
        </Inner>
      </Box>
    </Panel>
  );
}

const wc = StyleSheet.create({
  leg: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legLine: { width: 18, height: 3, borderRadius: 2 },
  legT: { color: CREAM, fontFamily: F.semi, fontSize: 10 },
  status: { color: CREAM, fontFamily: F.display, fontSize: 13, textAlign: 'center' },
  pick: { color: GOLD, fontFamily: F.display, fontSize: 13, textAlign: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 5, borderWidth: 1, borderColor: LINE, backgroundColor: '#1f1a14' },
  optOn: { borderColor: '#e8dcc4', backgroundColor: '#3a332a' },
  optT: { color: '#e3d6bd', fontFamily: F.display, fontSize: 13.5 },
  optA: { fontFamily: F.semi, fontSize: 11.5 },
  riskRow: { backgroundColor: 'rgba(224,57,62,0.15)', marginHorizontal: -8, paddingHorizontal: 8, paddingVertical: 4 },
  hint: { color: C.dim, fontFamily: F.medium, fontSize: 10.5, lineHeight: 15 },
});
