// Sezon sonu özeti: sezon skoru, kemerle sahne, sezon başarıları, hocanın değerlendirmesi ve gelecek planları.
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AWARD_NAMES, chooseSeasonPlan, seasonCoachNote, seasonRecord, type AwardResult, type SeasonPlan } from '../engine/awards';
import { currentOrg } from '../engine/character';
import { ORGS, WEIGHT_CLASSES } from '../engine/data';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { AvatarHD } from './avatarHD';
import { Belt } from './Belt';
import { Icon, type IconName } from './components';
import { CoverImage } from './CoverImage';
import { Box, CREAM, GOLD, Inner, LINE, Panel, pk } from './PanelKit';
import { C, F } from './theme';

type Act = (fn: (s: GameState) => void) => void;

export function SeasonSummary({ s, act, yil, yas, won }: { s: GameState; act: Act; yil: number; yas: number; won: AwardResult[] }) {
  const [msg, setMsg] = useState('');
  const r = seasonRecord(s, yas);
  const org = currentOrg(s);
  const sik = WEIGHT_CLASSES[s.fighter.siklet].ad.toLocaleUpperCase(LOC);
  const unvan = s.sampiyon ? L("{0} SIKLET ŞAMPİYONU", [sik]) : s.rank ? L("{0} SIKLET #{1}", [sik, s.rank]) : `${ORGS[org].kisa} · ${sik}`;
  const secildi = s.sezonHedefi && s.sezonHedefi.yil === s.odulYil ? s.sezonHedefi.plan : null;
  const basari: [IconName, string][] = [
    ...(s.sampiyon ? ([['crown', L("ŞAMPİYONLUK KEMERİ SAVUNMASI: {0}", [s.savunma])]] as [IconName, string][]) : []),
    ...won.map((w) => ['trophy', L("{0}: KAZANILDI", [AWARD_NAMES[w.kat]().toLocaleUpperCase(LOC)])] as [IconName, string]),
    ['flash', L("BİTİRİŞLE GALİBİYET: {0}", [r.ko])],
    ['account-group', L("TAKİPÇİ VE POPÜLERLİK: %{0}", [s.populerlik])],
  ];
  const plans: { id: SeasonPlan; ad: string; alt: string; ok: boolean }[] = [
    s.sampiyon ? { id: 'koru', ad: L("KEMERİ KORU"), alt: L("Sıradaki maç: 1 numaralı aday · motivasyon +1"), ok: true } : { id: 'tirman', ad: L("ZİRVEYE TIRMAN"), alt: L("Sıralamada yüksel · motivasyon +1"), ok: true },
    { id: 'siklet', ad: L("ÜST SIKLETE ÇIK"), alt: L("Yeni sıklette yeni bir kemer peşine düş"), ok: s.fighter.siklet !== 'agir' },
    { id: 'super', ad: L("SÜPER MAÇ İSTE"), alt: L("Büyük bir isme meydan oku · popülerlik +3"), ok: s.stage === 'ufc' || s.stage === 'buyuk' },
  ];
  return (
    <Panel title={L("SEZON SONU ÖZETİ")}>
      <Text style={ss.sub}>{L("YIL {0} · SEZON SONU", [yil])}</Text>
      <Box>
        <View style={ss.scene}>
          <CoverImage source={require('../../assets/art/arena_gold.jpg')} iw={900} ih={300} />
          <LinearGradient colors={['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.75)']} style={StyleSheet.absoluteFill} />
          {s.sampiyon ? (
            <View style={ss.belt}>
              <Belt org={org} siklet={s.fighter.siklet} width={220} />
            </View>
          ) : null}
          <View style={{ alignItems: 'center' }}>
            <AvatarHD look={s.fighter.gorunum} size={150} ring="transparent" bg="transparent" frame="kare" />
          </View>
          <View style={ss.cap}>
            <Text style={ss.score}>{L("SEZON SKORU: {0}-{1}{2}", [r.g, r.m, r.b ? `-${r.b}` : ''])}</Text>
            <Text style={ss.title}>{unvan}</Text>
          </View>
        </View>
      </Box>

      <Box title={L("SEZON BAŞARILARI")}>
        {basari.map(([ic, t]) => (
          <View key={t} style={ss.ach}>
            <View style={ss.medal}>
              <Icon name={ic} size={16} color="#2a1a05" />
            </View>
            <Text style={ss.achT}>{t}</Text>
          </View>
        ))}
      </Box>

      <Box title={L("HOCANIN SEZON DEĞERLENDİRMESİ")}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <View style={pk.coach}>
            <Icon name="whistle" size={24} color={GOLD} />
          </View>
          <View style={pk.bubble}>
            <Text style={pk.note}>{seasonCoachNote(s, r)}</Text>
          </View>
        </View>
      </Box>

      <Box title={L("GELECEK İÇİN PLANLAR")}>
        {plans
          .filter((p) => p.ok)
          .map((p) => {
            const on = secildi === p.id;
            return (
              <Pressable
                key={p.id}
                disabled={!!secildi}
                onPress={() => {
                  let out = '';
                  act((g) => {
                    out = chooseSeasonPlan(g, p.id);
                  });
                  setMsg(out);
                }}
                style={[ss.plan, on && ss.planOn, secildi && !on && { opacity: 0.45 }]}
              >
                <Text style={[ss.planT, on && { color: '#fff' }]}>({p.ad})</Text>
                <Text style={ss.planA}>{p.alt}</Text>
              </Pressable>
            );
          })}
        {msg ? (
          <Inner>
            <Text style={ss.msg}>{msg}</Text>
          </Inner>
        ) : null}
      </Box>
    </Panel>
  );
}

const ss = StyleSheet.create({
  sub: { color: '#cfc4ae', fontFamily: F.semi, fontSize: 12, textAlign: 'center', marginTop: -4 },
  scene: { height: 300, borderRadius: 4, overflow: 'hidden', borderWidth: 1, borderColor: LINE, justifyContent: 'flex-end' },
  belt: { position: 'absolute', top: 14, alignSelf: 'center' },
  cap: { position: 'absolute', bottom: 10, left: 0, right: 0, alignItems: 'center' },
  score: { color: '#fff', fontFamily: F.display, fontSize: 20, textShadowColor: '#000', textShadowRadius: 6 },
  title: { color: GOLD, fontFamily: F.display, fontSize: 16, textShadowColor: '#000', textShadowRadius: 6 },
  ach: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  medal: { width: 28, height: 28, borderRadius: 14, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#ffe7a6' },
  achT: { flex: 1, color: CREAM, fontFamily: F.display, fontSize: 13.5 },
  plan: { borderWidth: 1, borderColor: LINE, borderRadius: 5, padding: 10, backgroundColor: '#1f1a14' },
  planOn: { borderColor: '#e8b85a', borderWidth: 2, backgroundColor: '#3a2c14' },
  planT: { color: '#efe4cd', fontFamily: F.display, fontSize: 15 },
  planA: { color: '#cfc4ae', fontFamily: F.medium, fontSize: 12 },
  msg: { color: C.green, fontFamily: F.semi, fontSize: 12.5, textAlign: 'center' },
});
