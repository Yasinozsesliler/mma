// Ekip ve kadro: baş antrenör, kadro üyeleri (seviye, haftalık maaş), ekip kimyası ve etkenleri, ekip yemeği.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { chemFactors, chemLabel, dinnerCost, staffRows, teamChemistry, teamDinner } from '../engine/teamChem';
import { weeklyStaffCost } from '../engine/staff';
import { RITUALS, setRitual, type RitualId } from '../engine/ritual';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { Icon, type IconName } from './components';
import { Box, CREAM, GOLD, Inner, Meter } from './PanelKit';
import { F } from './theme';

type Act = (fn: (s: GameState) => void) => void;
const money = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

export function TeamBoard({ s, act }: { s: GameState; act?: Act }) {
  const [msg, setMsg] = useState('');
  const chem = teamChemistry(s);
  const rows = staffRows(s);
  const facs = chemFactors(s).filter((f) => f.v);
  const k = s.pending.kamp;
  const renk = chem >= 62 ? '#4fc37a' : chem >= 45 ? GOLD : '#ff6b6b';
  const fx = Math.round((0.94 + chem * 0.0012 - 1) * 100);
  return (
    <Box title={L("EKİP VE KADRO")}>
      <View style={tb.coach}>
        <Icon name="whistle" size={18} color={GOLD} />
        <View style={{ flex: 1 }}>
          <Text style={tb.name}>{s.takim.antrenor}</Text>
          <Text style={tb.role}>{L("Baş antrenör · güven {0}", [s.hoca?.bag ?? 55])}</Text>
        </View>
      </View>
      {rows.length ? (
        rows.map((r) => (
          <View key={r.rol} style={tb.row}>
            <Icon name={r.ikon as IconName} size={18} color="#cfc4ae" />
            <View style={{ flex: 1 }}>
              <Text style={tb.name} numberOfLines={1}>
                {r.ad}
              </Text>
              <Text style={tb.role} numberOfLines={1}>{`${r.unvan} · ${r.seviye}`}</Text>
            </View>
            <View style={tb.lvl}>
              {[1, 2, 3].map((i) => (
                <View key={i} style={[tb.pip, i <= r.lvl && { backgroundColor: GOLD }]} />
              ))}
            </View>
            <Text style={tb.pay}>{L("{0}/hf", [money(r.maas)])}</Text>
          </View>
        ))
      ) : (
        <Text style={tb.empty}>{L("Kadron yok. Kadroyu ana sayfadaki Takım bölümünden kurabilirsin.")}</Text>
      )}
      {rows.length ? <Text style={tb.total}>{L("Haftalık maaş toplamı: {0}", [money(weeklyStaffCost(s))])}</Text> : null}
      <Inner title={L("EKİP KİMYASI")}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[tb.chem, { color: renk }]}>{chem}</Text>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[tb.chemL, { color: renk }]}>{chemLabel(chem)}</Text>
            <Meter pct={chem} renk={renk} />
          </View>
        </View>
        <Text style={tb.fx}>{L("Kamp gelişimi: {0}%{1}", [fx >= 0 ? '+' : '-', Math.abs(fx)])}</Text>
        {facs.map((f) => (
          <View key={f.ad} style={tb.fRow}>
            <Text style={tb.fK}>{f.ad}</Text>
            <Text style={[tb.fV, { color: f.v > 0 ? '#4fc37a' : '#ff6b6b' }]}>{`${f.v > 0 ? '+' : ''}${f.v}`}</Text>
          </View>
        ))}
        {k && act ? (
          <Pressable
            disabled={!!k.ekipYemegi || s.para < dinnerCost(s)}
            onPress={() => {
              let out = '';
              act((g) => {
                out = teamDinner(g);
              });
              setMsg(out);
            }}
            style={[tb.btn, (k.ekipYemegi || s.para < dinnerCost(s)) && { opacity: 0.45 }]}
          >
            <Icon name="silverware-fork-knife" size={15} color="#1a1206" />
            <Text style={tb.btnT}>{k.ekipYemegi ? L("EKİP YEMEĞİ VERİLDİ") : L("EKİP YEMEĞİ VER · {0}", [money(dinnerCost(s))])}</Text>
          </Pressable>
        ) : null}
        {msg ? <Text style={tb.msg}>{msg}</Text> : null}
      </Inner>
      <Inner title={L("RİTÜELİN")}>
        <Text style={tb.role}>{L("Korunursa maçta +1 zekâ, kampta bozulursa -1. Seçmemek nötr.")}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {(Object.keys(RITUALS) as RitualId[]).map((id) => {
            const on = s.rituel === id;
            return (
              <Pressable key={id} disabled={!act} onPress={() => act?.((g) => setRitual(g, on ? null : id))} style={[tb.chip, on && tb.chipOn]}>
                <Icon name={RITUALS[id].ikon as IconName} size={13} color={on ? '#1a1206' : '#cfc4ae'} />
                <Text style={[tb.chipT, on && { color: '#1a1206' }]}>{RITUALS[id].ad()}</Text>
              </Pressable>
            );
          })}
        </View>
        {s.pending.kamp?.rituelBozuk ? <Text style={[tb.msg, { color: '#ff6b6b' }]}>{L("Bu kampta ritüelin bozuldu.")}</Text> : null}
      </Inner>
    </Box>
  );
}

const tb = StyleSheet.create({
  coach: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 4, backgroundColor: '#2a2010', borderWidth: 1, borderColor: '#6b5226' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#2a251d' },
  name: { color: CREAM, fontFamily: F.display, fontSize: 14 },
  role: { color: '#8a8478', fontFamily: F.semi, fontSize: 11 },
  lvl: { flexDirection: 'row', gap: 3 },
  pip: { width: 7, height: 12, backgroundColor: '#3a342a', transform: [{ skewX: '-15deg' }] },
  pay: { color: '#d6cdbb', fontFamily: F.display, fontSize: 12, width: 64, textAlign: 'right' },
  empty: { color: '#8a8478', fontFamily: F.semi, fontSize: 12, textAlign: 'center' },
  total: { color: '#d6cdbb', fontFamily: F.semi, fontSize: 12, textAlign: 'right' },
  chem: { fontFamily: F.display, fontSize: 34, width: 56, textAlign: 'center' },
  chemL: { fontFamily: F.display, fontSize: 14 },
  fx: { color: GOLD, fontFamily: F.semi, fontSize: 12, marginTop: 4 },
  fRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  fK: { color: '#d6cdbb', fontFamily: F.semi, fontSize: 12 },
  fV: { fontFamily: F.display, fontSize: 13 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: GOLD, paddingVertical: 9, borderRadius: 3, marginTop: 8 },
  btnT: { color: '#1a1206', fontFamily: F.display, fontSize: 13 },
  msg: { color: GOLD, fontFamily: F.semi, fontSize: 12, textAlign: 'center', marginTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 3, borderWidth: 1, borderColor: '#4a4030', backgroundColor: '#15120d' },
  chipOn: { backgroundColor: GOLD, borderColor: GOLD },
  chipT: { color: '#d6cdbb', fontFamily: F.semi, fontSize: 11.5 },
});
