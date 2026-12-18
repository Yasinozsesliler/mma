// Arena ödül yolu: haftalık sezon puanı basamakları (bilet + kozmetik) ve sıradaki lig ödülü.
import { StyleSheet, Text, View } from 'react-native';
import type { ArenaPlayer } from '../arena';
import { leagueOf, LEAGUES } from '../arenaCore';
import { LEAGUE_REWARDS, WEEK_STEPS, weekProgress } from '../arenaRewards';
import { cosmeticById } from '../engine/cosmetics';
import { L } from '../i18n';
import { C, F } from './theme';

const LIG_AD: Record<string, string> = { bronz: 'Bronz', gumus: 'Gümüş', altin: 'Altın', elmas: 'Elmas', efsane: 'Efsane' };

export function ArenaRewardsCard({ me }: { me: ArenaPlayer }) {
  const { hp, alinan } = weekProgress(me);
  const max = WEEK_STEPS[WEEK_STEPS.length - 1].hp;
  const cur = leagueOf(me.puan);
  const next = LEAGUES.find((l) => l.min > cur.min && LEAGUE_REWARDS[l.id]);
  const nextItem = next ? cosmeticById(LEAGUE_REWARDS[next.id]!) : null;
  return (
    <View style={st.box}>
      <View style={st.head}>
        <Text style={st.title}>{L("🏆 HAFTALIK ÖDÜLLER")}</Text>
        <Text style={st.pts}>{L("{0} puan", [hp])}</Text>
      </View>
      <View style={st.bar}>
        <View style={[st.fill, { width: `${Math.min(100, (hp / max) * 100)}%` }]} />
        {WEEK_STEPS.map((s) => (
          <View key={s.hp} style={[st.mark, { left: `${(s.hp / max) * 100}%` }]} />
        ))}
      </View>
      <View style={st.steps}>
        {WEEK_STEPS.map((s, i) => (
          <View key={s.hp} style={st.step}>
            <Text style={[st.stepHp, i < alinan && { color: C.gold }]}>{i < alinan ? '✓ ' : ''}{s.hp}</Text>
            <Text style={st.stepTx} numberOfLines={2}>{L("+{0} bilet", [s.bilet])}{'\n'}{cosmeticById(s.kozmetik)?.ad ?? ''}</Text>
          </View>
        ))}
      </View>
      <Text style={st.note}>{L("Galibiyet 3, mağlubiyet 1 puan. Biletler her hafta yeniden kazanılır; kozmetikler kalıcıdır.")}</Text>
      {next && nextItem ? (
        <Text style={st.lig}>
          {L("Sıradaki lig: {0} ({1} puan) → {2}", [L(LIG_AD[next.id]), next.min, nextItem.ad])}
        </Text>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  box: { marginTop: 12, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.border, backgroundColor: '#0e0f13', gap: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: C.text, fontFamily: F.display, fontSize: 15, letterSpacing: 1 },
  pts: { color: C.gold, fontFamily: F.display, fontSize: 15 },
  bar: { height: 10, borderRadius: 5, backgroundColor: '#23252c', overflow: 'visible', marginTop: 2 },
  fill: { height: '100%', borderRadius: 5, backgroundColor: C.gold },
  mark: { position: 'absolute', top: -3, width: 3, height: 16, marginLeft: -2, backgroundColor: '#ffffffaa', borderRadius: 2 },
  steps: { flexDirection: 'row', gap: 6 },
  step: { flex: 1, alignItems: 'center' },
  stepHp: { color: C.dim, fontFamily: F.display, fontSize: 14 },
  stepTx: { color: C.dim, fontFamily: F.semi, fontSize: 11, textAlign: 'center' },
  note: { color: C.faint, fontFamily: F.semi, fontSize: 11 },
  lig: { color: C.text, fontFamily: F.semi, fontSize: 12 },
});
