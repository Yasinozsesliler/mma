// Toparlanma ve sağlık merkezi: sakatlık haritası, haftalık toparlanma yöntemi, genel sakatlık riski ve hoca tavsiyesi.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CARE, careCost, careNote, careUsedThisWeek, doCare, generalInjuryRisk, injuryEffect, injuryPct, worstInjury, type CareId } from '../engine/campCare';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { BodyMap, bodyMarks } from './BodyMap';
import { Icon, type IconName } from './components';
import { Box, CREAM, GOLD, Inner, LINE, Meter, Panel, pk } from './PanelKit';
import { C, F } from './theme';

type Act = (fn: (s: GameState) => void) => void;

export function RecoveryBoard({ s, act }: { s: GameState; act?: Act }) {
  const [sel, setSel] = useState<CareId>(worstInjury(s) ? 'fizyo' : (s.yorgunluk ?? 0) >= 30 ? 'buz' : 'masaj');
  const [msg, setMsg] = useState('');
  const marks = bodyMarks(s);
  const risk = generalInjuryRisk(s);
  const used = careUsedThisWeek(s);
  const d = CARE[sel];
  const cost = careCost(s, sel);
  const w = worstInjury(s);
  const etki =
    sel === 'fizyo' && w
      ? L("{0}: %{1} → %{2}", [w.ad, injuryPct(w), injuryPct({ ...w, ceza: Math.max(1, w.ceza - 2) })])
      : L("Yorgunluk -{0} · sağlık +{1}", [d.yorgunluk, d.saglik]);
  const riskRenk = risk >= 55 ? '#e0393e' : risk >= 30 ? '#f0a030' : '#4fc37a';
  const riskAd = risk >= 55 ? L("YÜKSEK") : risk >= 30 ? L("ORTA") : L("DÜŞÜK");

  const card = (id: CareId, half = false) => {
    const x = CARE[id];
    const on = sel === id;
    return (
      <Pressable key={id} onPress={() => setSel(id)} style={[rb.card, half && { flex: 1 }, on && rb.cardOn]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Icon name={x.icon as IconName} size={16} color={on ? '#fff' : GOLD} />
          <Text style={[rb.cardT, on && { color: '#fff' }]} numberOfLines={2}>
            [{x.ad()}]
          </Text>
        </View>
        <View style={rb.items}>
          {x.maddeler().map((t) => (
            <Text key={t} style={[rb.item, half && { width: '100%' }]}>
              • {t}
            </Text>
          ))}
        </View>
      </Pressable>
    );
  };

  return (
    <Panel title={L("TOPARLANMA VE SAĞLIK MERKEZİ")}>
      <Box title={L("FİZİKSEL DURUM VE SAKATLIK HARİTASI")}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 14 }}>
            {marks.length ? (
              marks.map((m) => (
                <View key={m.ust} style={{ borderLeftWidth: 2, borderLeftColor: m.renk, paddingLeft: 8 }}>
                  <Text style={rb.mU}>{m.ust}:</Text>
                  <Text style={[rb.mP, { color: m.renk }]}>{`%${m.pct} ${m.alt}`}</Text>
                </View>
              ))
            ) : (
              <Text style={[rb.mP, { color: C.green }]}>{L("Vücudun sağlam.")}</Text>
            )}
          </View>
          <BodyMap marks={marks} w={96} />
        </View>
        {s.sakatliklar.map((i) => (
          <View key={i.ad} style={rb.injRow}>
            <Text style={rb.injK}>{i.ad.toLocaleUpperCase(LOC)}:</Text>
            <Text style={rb.injV}>{injuryEffect(i)}</Text>
          </View>
        ))}
      </Box>

      <Box title={L("TOPARLANMA YÖNTEMİ SEÇ")}>
        {card('dinlenme')}
        {card('fizyo')}
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {card('buz', true)}
          {card('masaj', true)}
        </View>
        <Inner>
          <View style={pk.kv}>
            <Text style={pk.kBig}>{L("SÜRE:")}</Text>
            <Text style={[pk.kBig, { color: C.green }]}>{d.sure()}</Text>
          </View>
          <Text style={pk.kBig}>{L("BEKLENEN ETKİ:")}</Text>
          <Text style={[pk.kBig, { color: C.green }]}>{etki}</Text>
          <View style={pk.kv}>
            <Text style={pk.kBig}>{L("ÜCRET:")}</Text>
            <Text style={[pk.kBig, { color: cost ? '#c6e06b' : C.green }]}>{cost ? `$${cost.toLocaleString(LOC)}` : L("Ücretsiz")}</Text>
          </View>
        </Inner>
        {act ? (
          <Pressable
            disabled={used}
            onPress={() => {
              let out = '';
              act((g) => {
                out = doCare(g, sel);
              });
              setMsg(out);
            }}
            style={[rb.btn, used && { opacity: 0.45 }]}
          >
            <Text style={rb.btnT}>{used ? L("BU HAFTA YAPILDI") : L("UYGULA")}</Text>
          </Pressable>
        ) : null}
        {msg ? <Text style={rb.msg}>{msg}</Text> : null}
        <Text style={rb.hint}>{L("Her kamp haftası bir toparlanma yapabilirsin. Dinlenme günleri kamp gelişimini %5 düşürür; fizyoterapi ve masaj kamp sonu sakatlık riskini azaltır.")}</Text>
      </Box>

      <Box title={L("RİSK DEĞERLENDİRMESİ VE HOCA TAVSİYESİ")}>
        <Text style={rb.risk}>
          {L("GENEL SAKATLIK RİSKİ:")} <Text style={{ color: riskRenk }}>{`${riskAd} (%${risk})`}</Text>
        </Text>
        <Meter pct={risk} renk={riskRenk} h={16} />
        <Inner title={L("HOCANIN NOTU")}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={pk.coach}>
              <Icon name="whistle" size={24} color={GOLD} />
            </View>
            <View style={pk.bubble}>
              <Text style={pk.note}>{careNote(s)}</Text>
            </View>
          </View>
        </Inner>
      </Box>
    </Panel>
  );
}

const rb = StyleSheet.create({
  mU: { color: CREAM, fontFamily: F.display, fontSize: 14 },
  mP: { fontFamily: F.display, fontSize: 15 },
  injRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: LINE, paddingTop: 6 },
  injK: { color: CREAM, fontFamily: F.display, fontSize: 12.5, flex: 1 },
  injV: { color: '#ff6b6b', fontFamily: F.display, fontSize: 12.5 },
  card: { borderWidth: 1, borderColor: LINE, borderRadius: 5, padding: 9, backgroundColor: '#1f1a14', gap: 5 },
  cardOn: { borderColor: '#e8dcc4', backgroundColor: '#3a332a' },
  cardT: { color: '#e3d6bd', fontFamily: F.display, fontSize: 13.5, textAlign: 'center', flexShrink: 1 },
  items: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 },
  item: { width: '50%', color: '#d6cdbb', fontFamily: F.medium, fontSize: 11.5 },
  btn: { backgroundColor: GOLD, borderRadius: 5, paddingVertical: 11, alignItems: 'center' },
  btnT: { color: '#1d150a', fontFamily: F.display, fontSize: 15, letterSpacing: 0.5 },
  msg: { color: C.green, fontFamily: F.semi, fontSize: 12, textAlign: 'center' },
  hint: { color: C.dim, fontFamily: F.medium, fontSize: 10.5, lineHeight: 15 },
  risk: { color: CREAM, fontFamily: F.display, fontSize: 15, textAlign: 'center' },
});
