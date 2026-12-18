// Maç girişi: kamp tamamlandı. Son durum kontrolü, oyun planı onayı, hocanın son sözü ve bahis oranları; KAFESE GİR.
import { PlayerFigure } from './SceneFighter';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ORGS } from '../engine/data';
import { currentOrg } from '../engine/character';
import { campGrade, finalCoachWords, fightInjuryRisk, gradeColor, moneyline, onWeight, overallCondition } from '../engine/fightPrep';
import { simulatePlan } from '../engine/fightSim';
import { gameplanSync, LAYER_INFO, strategyOf } from '../engine/gameplan';
import { STAT_LABELS, type GameState } from '../engine/types';
import { fanHype, fanHypeLabel } from '../engine/campBiz';
import { hypeEffects } from '../engine/hypeFight';
import { fightReferee, REF_INFO } from '../engine/refProfile';
import { L, LOC } from '../i18n';
import { Icon } from './components';
import type { Act } from './GameScreens';
import { LockScreen } from './PhoneCall';
import { CoverImage } from './CoverImage';
import { Radar } from './GameplanBoard';
import { Box, CREAM, GOLD, Inner, LINE, Panel, pk } from './PanelKit';
import { C, F } from './theme';

function Check({ ok }: { ok: boolean }) {
  return <Text style={{ color: ok ? C.green : '#ff5a5a', fontFamily: F.display }}>{ok ? ' [✓]' : ' [✗]'}</Text>;
}

export function MainEventScreen({ s, onEnter, act }: { s: GameState; onEnter: () => void; act?: Act }) {
  const k = s.pending.kamp!;
  const o = s.pending.rakip!;
  const w = onWeight(s);
  const kond = overallCondition(s);
  const risk = fightInjuryRisk(s);
  const grade = campGrade(s);
  const st = strategyOf(s);
  const sync = k.strateji ? gameplanSync(s) : k.planUyum ? 85 : 55;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => simulatePlan(s, 40), []);
  const p = sim.galibiyet / 100;
  const org = ORGS[currentOrg(s)];
  const ana = !!(o.champion || s.sampiyon);
  const kondAd = kond >= 90 ? L("ZİRVE") : kond >= 70 ? L("İYİ") : kond >= 50 ? L("ORTA") : L("KÖTÜ");
  const riskAd = risk <= 10 ? L("MİNİMAL") : risk <= 30 ? L("DÜŞÜK") : risk <= 55 ? L("ORTA") : L("YÜKSEK");
  const syncAd = sync >= 85 ? L("OPTİMAL") : sync >= 65 ? L("İYİ") : sync >= 45 ? L("ORTA") : L("ZAYIF");
  const hype = fanHype(s);
  const hfx = hypeEffects(s);
  const ref = fightReferee(s);
  const [detay, setDetay] = useState(false);
  const kg = (n: number) => `${n.toLocaleString(LOC, { maximumFractionDigits: 1 })} kg`;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#070605' }} contentContainerStyle={{ padding: 12, paddingBottom: 40, gap: 10, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
      <View style={me.top}>
        <Text style={me.topL}>{L("KAMP TAMAMLANDI")}</Text>
        <Text style={me.topR}>{org.kisa}</Text>
      </View>
      <LinearGradient colors={['#5a4321', '#2a1f10']} style={me.banner}>
        <Text style={me.bannerT}>{ana ? L("DÖVÜŞ GECESİ: ANA MAÇ") : L("DÖVÜŞ GECESİ")}</Text>
      </LinearGradient>
      {act ? <LockScreen s={s} act={act} /> : null}

      <Panel title={L("SON DURUM KONTROLÜ")}>
        <Box title={L("DÖVÜŞÇÜNÜN SON DURUMU")}>
          {detay ? (
            <View style={{ alignItems: 'center' }}>
              <LinearGradient colors={['#2a2219', '#0d0b09']} style={me.portrait}>
                <PlayerFigure s={s} h={190} pose="stance" />
              </LinearGradient>
            </View>
          ) : null}
          <Text style={me.line}>
            {L("SON KİLO:")} <Text style={{ color: w.tamam ? C.green : '#ff5a5a' }}>{`${kg(w.kilo)} · ${w.tamam ? L("KİLODA") : L("KİLOYU KAÇIRDI")}`}</Text>
            <Check ok={w.tamam} />
          </Text>
          <Text style={me.line}>
            {L("GENEL KONDİSYON:")} <Text style={{ color: kond >= 70 ? C.green : '#f0a030' }}>{`%${kond} (${kondAd})`}</Text>
            <Check ok={kond >= 70} />
          </Text>
          <Text style={me.line}>
            {L("SAKATLIK RİSKİ:")} <Text style={{ color: risk <= 30 ? C.green : '#f0a030' }}>{`${riskAd} (%${risk})`}</Text>
            <Check ok={risk <= 30} />
          </Text>
          <View style={me.rule} />
          <Text style={me.grade}>
            {L("KAMP BAŞARI NOTU:")} <Text style={{ color: gradeColor(grade.harf) }}>{L("{0} SEVİYE", [grade.harf])}</Text>
          </Text>
        </Box>

        <Pressable onPress={() => setDetay((v) => !v)} style={({ pressed }) => [me.detBtn, pressed && { opacity: 0.8 }]}>
          <Icon name={detay ? 'chevron-up' : 'chevron-down'} size={18} color={GOLD} />
          <Text style={me.detT}>{detay ? L("Detayları gizle") : L("Detaylar: tartı, face-off, hakem, plan radarı")}</Text>
        </Pressable>

        {detay ? (
        <Box title={L("TARTI VE FACE-OFF")}>
          <View style={me.wRow}>
            <View style={me.wCell}>
              <Icon name="scale-bathroom" size={20} color={GOLD} />
              <Text style={me.wK}>{L("TARTI")}</Text>
              <Text style={[me.wV, { color: w.tamam ? C.green : '#ff5a5a' }]}>{kg(w.kilo)}</Text>
            </View>
            <View style={me.wCell}>
              <Icon name="account-switch" size={20} color={GOLD} />
              <Text style={me.wK}>{L("FACE-OFF")}</Text>
              <Text style={[me.wV, { color: k.yuzyuzeSonuc?.kazanan === 'p' ? C.green : k.yuzyuzeSonuc?.kazanan === 'o' ? '#ff5a5a' : CREAM }]} numberOfLines={2}>
                {k.yuzyuzeSonuc?.baslik ?? L("Sakin")}
              </Text>
            </View>
            <View style={me.wCell}>
              <Icon name="fire" size={20} color={GOLD} />
              <Text style={me.wK}>{L("HYPE")}</Text>
              <Text style={me.wV}>{`${hype}`}</Text>
            </View>
          </View>
          <Text style={me.hypeL}>{fanHypeLabel(hype)}</Text>
          {(k.yuzyuzeSonuc?.etkiler ?? []).length ? <Text style={me.fxSmall}>{(k.yuzyuzeSonuc?.etkiler ?? []).join(' · ')}</Text> : null}
          {hfx.length ? (
            hfx.map((f) => {
              const good = f.rakip ? f.v < 0 : f.v > 0;
              return (
                <View key={f.ad} style={me.fxRow}>
                  <Icon name={good ? 'arrow-up-bold' : 'arrow-down-bold'} size={14} color={good ? C.green : '#ff5a5a'} />
                  <Text style={me.fxT}>{f.ad}</Text>
                  <Text style={[me.fxV, { color: good ? C.green : '#ff5a5a' }]}>{`${f.rakip ? L("Rakip") + ' ' : ''}${STAT_LABELS[f.stat]} ${f.v > 0 ? '+' : ''}${f.v}`}</Text>
                </View>
              );
            })
          ) : (
            <Text style={me.fxSmall}>{L("Hype maça henüz etki edecek seviyede değil (70+ gerekir).")}</Text>
          )}
        </Box>
        ) : null}

        {ref && detay ? (
          <Box title={L("MAÇIN HAKEMİ")}>
            <View style={me.fxRow}>
              <Icon name={REF_INFO[ref.stil].ikon as never} size={22} color={GOLD} />
              <View style={{ flex: 1 }}>
                <Text style={me.refN}>{ref.ad}</Text>
                <Text style={me.refS}>{REF_INFO[ref.stil].ad()}</Text>
              </View>
            </View>
            <Text style={me.fxT}>{REF_INFO[ref.stil].not()}</Text>
          </Box>
        ) : null}

        <Box title={L("OYUN PLANI ONAYI")}>
          <Text style={me.plan}>{LAYER_INFO[st.ana].agirlik()}</Text>
          {detay ? (
            <View style={{ alignItems: 'center' }}>
              <Radar s={s} size={250} />
            </View>
          ) : null}
          <Pressable onPress={onEnter} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}>
            <LinearGradient colors={['#f6d27a', '#c9952e', '#8a5f15']} style={me.enter}>
              <Text style={me.enterT}>{L("KAFESE GİR")}</Text>
            </LinearGradient>
          </Pressable>
          <View style={me.sync}>
            <LinearGradient colors={['#3fb6d8', '#8fe1ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[StyleSheet.absoluteFill, { width: `${sync}%` }]} />
            <Text style={me.syncT}>{L("PLAN UYUMU: %{0} · {1}", [sync, syncAd])}</Text>
          </View>
        </Box>

        <Box title={L("HOCA VE ORANLAR")}>
          {detay ? (
          <View style={me.scene}>
            <CoverImage source={require('../../assets/art/arena_t3.jpg')} iw={900} ih={300} />
            <LinearGradient colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.7)']} style={StyleSheet.absoluteFill} />
            <View style={me.sceneRow}>
              <PlayerFigure s={s} h={150} pose="stance" />
              <View style={me.coachBadge}>
                <Icon name="whistle" size={30} color={GOLD} />
                <Text style={me.coachName} numberOfLines={1}>
                  {s.takim.antrenor}
                </Text>
              </View>
            </View>
          </View>
          ) : null}
          <Text style={me.odds}>
            {L("ORANLAR:")} {L("SEN")} <Text style={{ color: p >= 0.5 ? C.green : '#f0a030' }}>({moneyline(p + 0.02)})</Text> / {L("RAKİP")} <Text style={{ color: p < 0.5 ? C.green : '#f0a030' }}>({moneyline(1 - p - 0.04)})</Text>
          </Text>
          <Inner>
            <View style={[pk.bubble, { backgroundColor: '#f1ece2' }]}>
              <Text style={pk.note}>{finalCoachWords(s)}</Text>
            </View>
          </Inner>
        </Box>
      </Panel>
    </ScrollView>
  );
}

const me = StyleSheet.create({
  detBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderWidth: 1, borderColor: '#3a2e1a', borderRadius: 10, marginVertical: 4 },
  detT: { color: GOLD, fontFamily: F.semi, fontSize: 13 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  topL: { color: CREAM, fontFamily: F.display, fontSize: 18, letterSpacing: 0.5 },
  topR: { color: GOLD, fontFamily: F.display, fontSize: 18, fontStyle: 'italic' },
  banner: { borderWidth: 1, borderColor: '#c9952e', borderRadius: 6, paddingVertical: 10, alignItems: 'center' },
  bannerT: { color: '#f6deaa', fontFamily: F.display, fontSize: 21, letterSpacing: 1 },
  portrait: { width: 200, height: 200, borderRadius: 6, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  line: { color: CREAM, fontFamily: F.display, fontSize: 14, textAlign: 'center' },
  rule: { height: 1, backgroundColor: LINE },
  grade: { color: CREAM, fontFamily: F.display, fontSize: 16, textAlign: 'center' },
  plan: { color: CREAM, fontFamily: F.display, fontSize: 15, textAlign: 'center', letterSpacing: 0.5 },
  enter: { borderRadius: 6, borderWidth: 2, borderColor: '#ffe7a6', paddingVertical: 14, alignItems: 'center', shadowColor: '#f6c04a', shadowOpacity: 0.8, shadowRadius: 14, elevation: 10 },
  enterT: { color: '#2a1a05', fontFamily: F.display, fontSize: 26, letterSpacing: 1.5 },
  sync: { height: 26, borderRadius: 3, overflow: 'hidden', backgroundColor: '#123040', justifyContent: 'center', borderWidth: 1, borderColor: '#2c6c88' },
  syncT: { color: '#fff', fontFamily: F.display, fontSize: 13, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 3 },
  scene: { height: 170, borderRadius: 4, overflow: 'hidden', borderWidth: 1, borderColor: LINE, justifyContent: 'flex-end' },
  sceneRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 20 },
  coachBadge: { alignItems: 'center', paddingBottom: 12, gap: 4, width: 110 },
  coachName: { color: CREAM, fontFamily: F.bold, fontSize: 11 },
  odds: { color: CREAM, fontFamily: F.display, fontSize: 15, textAlign: 'center' },
  wRow: { flexDirection: 'row', gap: 6 },
  wCell: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, paddingHorizontal: 4, backgroundColor: '#14110c', borderWidth: 1, borderColor: LINE, borderRadius: 4 },
  wK: { color: '#8a8478', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 0.5 },
  wV: { color: CREAM, fontFamily: F.display, fontSize: 14, textAlign: 'center' },
  hypeL: { color: GOLD, fontFamily: F.display, fontSize: 14, textAlign: 'center', letterSpacing: 0.5 },
  fxRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fxT: { flex: 1, color: CREAM, fontFamily: F.semi, fontSize: 12 },
  fxV: { fontFamily: F.display, fontSize: 12 },
  fxSmall: { color: '#a59e90', fontFamily: F.semi, fontSize: 11.5, textAlign: 'center' },
  refN: { color: CREAM, fontFamily: F.display, fontSize: 15 },
  refS: { color: GOLD, fontFamily: F.semi, fontSize: 12 },
});
