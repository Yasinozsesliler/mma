// Sıklet haberleri ve unvan tablosu: sıradaki unvan maçı, oranlar ve sıkletteki son gelişmeler.
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { statAverage } from '../engine/character';
import { ORGS, WEIGHT_CLASSES } from '../engine/data';
import { moneyline } from '../engine/fightPrep';
import { rankingRows } from '../engine/division';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { Icon } from './components';
import { Box, CREAM, GOLD, Panel } from './PanelKit';
import { F } from './theme';

/** Son 5 maç (kaydına göre, rakip kimliğinden türetilmiş sabit dizi): 1 galibiyet, 0 mağlubiyet. */
export function formOf(id: string, g: number, m: number) {
  let h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const p = (g + 1) / (g + m + 2);
  return Array.from({ length: 5 }, () => {
    h = (h * 1103515245 + 12345) >>> 0;
    return (h % 1000) / 1000 < p ? 1 : 0;
  });
}

export function FormBars({ f }: { f: number[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2, alignItems: 'flex-end' }}>
      {f.map((v, i) => (
        <View key={i} style={{ width: 4, height: v ? 14 : 9, backgroundColor: v ? '#39c46a' : '#e0393e', borderRadius: 1 }} />
      ))}
    </View>
  );
}

export function TitlePicture({ s }: { s: GameState }) {
  const rows = rankingRows(s);
  if (!s.bolum || !rows.length) return null;
  const org = ORGS[s.bolum.org];
  const champ = rows[0];
  const one = rows[1];
  const nm = (r: typeof champ) => (r.player ? s.fighter.soyad : r.opp?.soyad ?? '—');
  const pw = (r: typeof champ) => statAverage(r.player ? s.fighter.stats : (r.opp?.stats ?? s.fighter.stats));
  const p = 1 / (1 + Math.exp(-(pw(champ) - pw(one)) / 6));
  const haber = s.haberler.filter((h) => /sıra|Sıra|rank|kemer|unvan|şampiyon|Şampiyon/.test(h)).slice(0, 5);
  return (
    <Panel title={L("{0} UNVAN TABLOSU", [org.kisa])}>
      <Box>
        <Text style={tp.next}>
          {L("SIRADAKİ UNVAN MAÇI:")} {nm(champ).toLocaleUpperCase(LOC)} vs {nm(one).toLocaleUpperCase(LOC)}
        </Text>
        <LinearGradient colors={['#5a4321', '#2a1f10']} style={tp.odds}>
          <View style={tp.medal}>
            <Icon name="crown" size={22} color="#2a1a05" />
          </View>
          <Text style={tp.oddsT}>
            {L("ORANLAR:")} {nm(champ).toLocaleUpperCase(LOC)} ({moneyline(p + 0.02)}) / {nm(one).toLocaleUpperCase(LOC)} ({moneyline(1 - p - 0.04)})
          </Text>
        </LinearGradient>
        <Text style={tp.sub}>{L("{0} SIKLET · ŞAMPİYON VE 1 NUMARA", [WEIGHT_CLASSES[s.fighter.siklet].ad.toLocaleUpperCase(LOC)])}</Text>
      </Box>
      {haber.length ? (
        <Box title={L("SIKLETTE SON GELİŞMELER")}>
          {haber.map((h) => (
            <Text key={h} style={tp.news} numberOfLines={2}>
              {h}
            </Text>
          ))}
        </Box>
      ) : null}
    </Panel>
  );
}

const tp = StyleSheet.create({
  next: { color: GOLD, fontFamily: F.display, fontSize: 16, textAlign: 'center' },
  odds: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 30, borderWidth: 1, borderColor: '#c9952e', paddingVertical: 8, paddingHorizontal: 10 },
  medal: { width: 40, height: 40, borderRadius: 20, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ffe7a6' },
  oddsT: { flex: 1, color: '#f6deaa', fontFamily: F.display, fontSize: 13.5 },
  sub: { color: CREAM, fontFamily: F.semi, fontSize: 10.5, textAlign: 'center' },
  news: { color: CREAM, fontFamily: F.medium, fontSize: 12.5, lineHeight: 18 },
});
