// Maç teklifi masası: seçili teklifin türü, maç tarihi, ücret ve PPV payı; ücret ve PPV için tek seferlik pazarlık.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { canHaggle, haggle, haggleChance, OFFER_KIND, offerKind, offerPurse, type Haggle } from '../engine/fightOffer';
import { isBigFight } from '../engine/hype';
import { mmColor, mmLabel, mmRel } from '../engine/matchmakerRel';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { Button, Icon } from './components';
import type { Act } from './GameScreens';
import { Box, CREAM, GOLD } from './PanelKit';
import { F } from './theme';

const money = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

export function OfferDesk({ s, idx, act }: { s: GameState; idx: number; act: Act }) {
  const [msg, setMsg] = useState<string | null>(null);
  const o = s.pending.secenekler?.[idx];
  if (!o || !s.contract) return null;
  const kind = OFFER_KIND[offerKind(s, o)];
  const big = isBigFight(s, o);
  const p = o.pazarlik ?? {};
  const ask = (ne: Haggle) => {
    let out = '';
    act((x) => {
      out = haggle(x, idx, ne);
    });
    setMsg(out);
  };
  const btn = (ne: Haggle, label: string) => {
    const tried = (p.denendi ?? []).includes(ne);
    const ok = ne === 'ucret' ? !!p.ucret : !!p.ppv;
    if (ne === 'ppv' && !big) return null;
    return (
      <View style={{ flex: 1 }}>
        <Button
          label={tried ? (ok ? L("Kabul edildi") : L("Reddedildi")) : label}
          icon={tried ? (ok ? 'check' : 'close') : 'handshake'}
          tone={tried ? 'ghost' : 'gold'}
          disabled={!canHaggle(s, o, ne)}
          onPress={() => ask(ne)}
        />
      </View>
    );
  };
  return (
    <Box title={L("TEKLİF MASASI")}>
      <View style={[od.tag, { borderColor: kind.renk }]}>
        <Text style={[od.tagT, { color: kind.renk }]}>{kind.ad()}</Text>
      </View>
      <Text style={od.note}>{kind.not()}</Text>
      <View style={od.grid}>
        <View style={od.cell}>
          <Icon name="calendar" size={16} color={GOLD} />
          <Text style={od.k}>{L("MAÇ TARİHİ")}</Text>
          <Text style={od.v}>{L("{0} hafta", [o.macHafta ?? '–'])}</Text>
        </View>
        <View style={od.cell}>
          <Icon name="cash" size={16} color={GOLD} />
          <Text style={od.k}>{L("ÜCRET")}</Text>
          <Text style={[od.v, p.ucret ? { color: '#4fc37a' } : null]}>{money(offerPurse(s, o))}</Text>
        </View>
        <View style={od.cell}>
          <Icon name="television-play" size={16} color={GOLD} />
          <Text style={od.k}>{L("PPV PAYI")}</Text>
          <Text style={[od.v, p.ppv ? { color: '#4fc37a' } : null]}>{big ? (p.ppv ? L("Yüksek") : L("Standart")) : L("Yok")}</Text>
        </View>
      </View>
      {s.contract.bonus ? <Text style={od.note}>{L("Galibiyet bonusu: {0}", [money(s.contract.bonus)])}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {btn('ucret', L("Ücret iste"))}
        {btn('ppv', L("PPV payı iste"))}
      </View>
      {canHaggle(s, o, 'ucret') || canHaggle(s, o, 'ppv') ? (
        <Text style={od.chance}>
          {[canHaggle(s, o, 'ucret') ? L("Ücret şansı %{0}", [haggleChance(s, o, 'ucret')]) : '', canHaggle(s, o, 'ppv') ? L("PPV şansı %{0}", [haggleChance(s, o, 'ppv')]) : ''].filter(Boolean).join(' · ')}
        </Text>
      ) : null}
      {msg ? <Text style={od.msg}>{msg}</Text> : null}
      <Text style={od.chance}>
        {L("Matchmaker ilişkisi:")} <Text style={{ color: mmColor(mmRel(s)), fontFamily: F.display }}>{`${mmRel(s)} · ${mmLabel(mmRel(s))}`}</Text>
      </Text>
    </Box>
  );
}

const od = StyleSheet.create({
  tag: { alignSelf: 'center', borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 3 },
  tagT: { fontFamily: F.display, fontSize: 14, letterSpacing: 1 },
  note: { color: '#d6cdbb', fontFamily: F.semi, fontSize: 12, textAlign: 'center' },
  grid: { flexDirection: 'row', gap: 6 },
  cell: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, backgroundColor: '#14110c', borderWidth: 1, borderColor: '#3a3222', borderRadius: 4 },
  k: { color: '#8a8478', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 0.5 },
  v: { color: CREAM, fontFamily: F.display, fontSize: 15 },
  chance: { color: '#a59e90', fontFamily: F.semi, fontSize: 11.5, textAlign: 'center' },
  msg: { color: GOLD, fontFamily: F.semi, fontSize: 12.5, textAlign: 'center' },
});
