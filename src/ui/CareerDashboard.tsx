// Kariyer merkezi (ana sayfa denemesi): unvan kartı, miras ilerlemesi ve rozetler, tarihsel sıralama,
// dövüşçü durumu, sıradaki maç ve oyun planı, sezon analizi ve hoca değerlendirmesi.
import { Platform, StyleSheet, Text, View } from 'react-native';
import { seasonCoachNote, seasonRecord } from '../engine/awards';
import { currentOrg } from '../engine/character';
import { ORGS, WEIGHT_CLASSES } from '../engine/data';
import { fatigue, fatigueLabel } from '../engine/fatigue';
import { gameplanSync, LAYER_INFO, strategyOf } from '../engine/gameplan';
import { ACHIEVEMENTS, activeBelts, legacyScore, legacyTier } from '../engine/legacy';
import { LEGENDS } from '../engine/legends';
import { brandById } from '../engine/sponsors';
import { KIMLIK } from '../engine/identity';
import { SIGNATURE_LEVEL } from '../engine/signature';
import { techById } from '../engine/techniques';
import { currentNews } from '../engine/worldNews';
import { lookFor } from '../engine/tale';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { AvatarHD } from './avatarHD';
import { Belt } from './Belt';
import { Icon, type IconName } from './components';
import { Box, CREAM, GOLD, Inner, LINE, Meter, pk } from './PanelKit';
import { PlayerFigure } from './SceneFighter';
import { C, F } from './theme';

/** Tarihsel sıralamadaki efsanelerin sabit miras puanları (kurgusal). */
const LEGEND_SCORE: Record<string, number> = { fyodor: 980, gsp: 950, anderson: 910, royce: 840, mirko: 720 };
const TIERS = [150, 350, 600, 900, 1200];
const money = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

export function CareerDashboard({ s }: { s: GameState }) {
  const org = currentOrg(s);
  const sik = WEIGHT_CLASSES[s.fighter.siklet].ad.toLocaleUpperCase(LOC);
  const belt = activeBelts(s)[0];
  const skor = legacyScore(s);
  const tier = legacyTier(skor);
  const next = TIERS.find((t) => t > skor) ?? TIERS[TIERS.length - 1];
  const rozet = (s.basarimlar ?? [])
    .slice(-3)
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
    .filter(Boolean);
  const me = { id: 'me', ad: `${s.fighter.ad} ${s.fighter.soyad}`, skor, me: true };
  const list = [...LEGENDS.map((l) => ({ id: l.id, ad: l.ad, skor: LEGEND_SCORE[l.id] ?? 600, me: false })), me].sort((a, b) => b.skor - a.skor);
  const myIdx = list.findIndex((x) => x.me);
  const shown = list.slice(Math.max(0, myIdx - 2), Math.max(0, myIdx - 2) + 4);
  const yas = s.fighter.baslangicYasi + Math.floor(s.hafta / 52);
  const sezon = seasonRecord(s, yas);
  const k = s.pending.kamp;
  const o = s.pending.rakip;
  const sponsor = (s.sponsorlar ?? []).reduce((a, d) => a + d.dovusBasi, 0);
  const markalar = (s.sponsorlar ?? []).map((d) => brandById(d.marka)?.ad).filter(Boolean).slice(0, 2).join(', ');
  const y = Math.round(fatigue(s));
  const sakat = s.sakatliklar[0];
  const news = currentNews(s);
  const bestTech = Object.entries(s.teknik ?? {})
    .map(([id, t]) => ({ id, sv: t.sv, ad: techById(id)?.ad ?? id }))
    .filter((t) => t.sv < SIGNATURE_LEVEL)
    .sort((a, b) => b.sv - a.sv)[0];

  return (
    <View style={{ gap: 8 }}>
      <View style={cd.top}>
        <Text style={cd.topT}>{L("YIL {0} · {1}", [Math.floor(s.hafta / 52) + 1, `${s.fighter.ad} ${s.fighter.soyad}`.toLocaleUpperCase(LOC)])}</Text>
        <Text style={cd.topO}>{ORGS[org].kisa}</Text>
      </View>

      {/* Unvan */}
      <Box>
        <Text style={cd.title}>{belt ? L("{0} SIKLET ŞAMPİYONU", [sik]) : s.rank ? L("{0} SIKLET #{1}", [sik, s.rank]) : sik}</Text>
        <View style={{ alignItems: 'center', opacity: belt ? 1 : 0.35 }}>
          <Belt org={belt?.org ?? (org === 'amator' ? 'amator' : org)} siklet={s.fighter.siklet} width={260} />
        </View>
        <Text style={cd.sub}>{belt ? L("Savunma: {0}", [belt.savunma]) : L("Kemer için sıralamada yüksel")}</Text>
      </Box>

      {/* Miras */}
      <Box title={L("MİRAS İLERLEMESİ")}>
        <View style={cd.legacyBar}>
          {Array.from({ length: 12 }, (_, i) => (
            <View key={i} style={[cd.seg, i < Math.round((skor / next) * 12) && cd.segOn]} />
          ))}
        </View>
        <Text style={cd.legacyT}>
          {L("MİRAS PUANI: {0} / {1}", [skor.toLocaleString(LOC), next.toLocaleString(LOC)])} · <Text style={{ color: tier.renk }}>{tier.ad}</Text>
        </Text>
        {rozet.length ? (
          <View style={cd.badges}>
            {rozet.map((a) => (
              <View key={a!.id} style={cd.badge}>
                <View style={cd.badgeIc}>
                  <Icon name={a!.ikon as IconName} size={20} color={GOLD} />
                </View>
                <Text style={cd.badgeT} numberOfLines={2}>
                  {a!.ad}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </Box>

      {/* Tarihsel sıralama */}
      <Box title={L("TÜM ZAMANLARIN EN İYİLERİ")}>
        {shown.map((x) => {
          const n = list.indexOf(x) + 1;
          return (
            <View key={x.id} style={[cd.row, x.me && cd.rowMe]}>
              <Text style={[cd.rank, x.me && { color: GOLD }]}>{n}.</Text>
              {x.me ? <AvatarHD look={s.fighter.gorunum ?? lookFor({ id: 'oyuncu', uyruk: s.fighter.uyruk })} size={34} ring={GOLD} /> : <AvatarHD look={lookFor({ id: x.id, uyruk: 'xx' })} size={34} ring="#555" />}
              <View style={{ flex: 1 }}>
                <Text style={[cd.name, x.me && { color: '#fff' }]} numberOfLines={1}>
                  {x.me ? L("{0} (Sen)", [x.ad]) : x.ad}
                </Text>
                <Text style={cd.pts}>{L("{0} miras puanı", [x.skor.toLocaleString(LOC)])}</Text>
              </View>
            </View>
          );
        })}
      </Box>

      {/* Dövüşçü durumu */}
      <Box title={L("DÖVÜŞÇÜ DURUMU")}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <PlayerFigure s={s} h={150} pose="stance" />
          <View style={{ flex: 1, gap: 6, paddingBottom: 6 }}>
            <Text style={[cd.stat, { color: sakat ? '#ff6b6b' : C.green }]}>{sakat ? L("{0}: %{1}", [sakat.ad, Math.min(95, sakat.ceza * 5)]) : L("SAKATLIK YOK")}</Text>
            <Text style={cd.k}>{L("Sağlık")}</Text>
            <Meter pct={s.saglik} renk={s.saglik >= 75 ? '#4fc37a' : s.saglik >= 50 ? '#f0a030' : '#e0393e'} />
            <Text style={cd.k}>{L("Yorgunluk: {0}", [fatigueLabel(s)])}</Text>
            <Meter pct={y} renk={y >= 45 ? '#e0393e' : y >= 20 ? '#f0a030' : '#4fc37a'} />
          </View>
        </View>
        {sponsor ? (
          <Text style={cd.money}>
            {L("SPONSOR GELİRİ:")} <Text style={{ color: C.green }}>{L("{0} / maç", [money(sponsor)])}</Text> {markalar ? `(${markalar})` : ''}
          </Text>
        ) : null}
      </Box>

      {/* Kimlik ve imza */}
      {s.kimlik?.id || s.imza || bestTech ? (
        <Box title={L("DÖVÜŞÇÜ KİMLİĞİ")}>
          {s.kimlik?.id ? (
            <View style={pk.kv}>
              <Text style={cd.k}>{L("Dövüş kimliği")}</Text>
              <Text style={cd.v}>{`${KIMLIK[s.kimlik.id].ikon} ${KIMLIK[s.kimlik.id].ad()}`}</Text>
            </View>
          ) : null}
          {s.imza ? (
            <View style={pk.kv}>
              <Text style={cd.k}>{L("İmza hareketi")}</Text>
              <Text style={[cd.v, { color: GOLD }]} numberOfLines={1}>{`★ ${s.imza.ad}${s.imza.sayi ? ` · ${s.imza.sayi}×` : ''}`}</Text>
            </View>
          ) : bestTech ? (
            <Text style={cd.k}>{L("İmza hareketine {0} seviye kaldı: {1} ({2}/{3})", [SIGNATURE_LEVEL - bestTech.sv, bestTech.ad, bestTech.sv, SIGNATURE_LEVEL])}</Text>
          ) : null}
        </Box>
      ) : null}

      {/* MMA gündemi: gazete sayfası */}
      {news.length ? <NewsPaper s={s} news={news} /> : null}

      {/* Sıradaki maç ve plan */}
      <Box title={L("SIRADAKİ MAÇ VE OYUN PLANI")}>
        {o ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <AvatarHD look={lookFor(o)} size={64} ring={C.blue} />
            <View style={{ flex: 1 }}>
              <Text style={cd.name}>{`${o.ad} ${o.soyad}`}</Text>
              <Text style={cd.pts}>{`${o.rekor.g}-${o.rekor.m}-${o.rekor.b}`}</Text>
              {k?.strateji ? (
                <Text style={[cd.k, { color: GOLD }]}>{L("{0} · UYUM %{1}", [LAYER_INFO[strategyOf(s).ana].agirlik(), gameplanSync(s)])}</Text>
              ) : (
                <Text style={cd.k}>{k ? L("Kamp sürüyor") : L("Kamp henüz kurulmadı")}</Text>
              )}
            </View>
          </View>
        ) : (
          <Text style={cd.k}>{L("Henüz maç yok. Teklifleri kontrol et.")}</Text>
        )}
      </Box>

      {/* Sezon analizi */}
      <Box title={L("SEZON ANALİZİ")}>
        <View style={pk.kv}>
          <Text style={cd.k}>{L("Bu sezon")}</Text>
          <Text style={cd.v}>{`${sezon.g}-${sezon.m}${sezon.b ? `-${sezon.b}` : ''}`}</Text>
        </View>
        <View style={pk.kv}>
          <Text style={cd.k}>{L("Kariyer")}</Text>
          <Text style={cd.v}>{`${s.rekor.g}-${s.rekor.m}-${s.rekor.b}`}</Text>
        </View>
        {s.sampiyon ? (
          <View style={pk.kv}>
            <Text style={cd.k}>{L("Kemer savunması")}</Text>
            <Text style={cd.v}>{s.savunma}</Text>
          </View>
        ) : null}
        <Inner title={L("HOCANIN DEĞERLENDİRMESİ")}>
          <View style={pk.bubble}>
            <Text style={pk.note}>{sezon.g + sezon.m + sezon.b ? seasonCoachNote(s, sezon) : s.sampiyon ? L("“Yeni sezon, aynı açlık. Kemeri korumak için kampı hafife alma.”") : L("“Yeni sezon başlıyor. Her maç bizi kemere bir adım yaklaştırır.”")}</Text>
          </View>
        </Inner>
      </Box>
    </View>
  );
}

const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });

/** Haftalık MMA gündemi, eski bir spor gazetesi sayfası gibi: künye, manşet, iki sütun. */
export function NewsPaper({ s, news }: { s: GameState; news: { ikon: string; baslik?: string; metin: string }[] }) {
  const [lead, ...rest] = news;
  // Eski kayıtlardaki başlıksız manşetler için: metni başlığa çevir
  const split = (n: { baslik?: string; metin: string }) => (n.baslik ? { h: n.baslik, b: n.metin } : { h: n.metin, b: '' });
  const L0 = split(lead);
  return (
    <View style={np.paper}>
      <View style={np.mastRow}>
        <Text style={np.mastSide}>{L("SAYI {0}", [s.hafta])}</Text>
        <Text style={np.mast}>{L("Kafes Postası")}</Text>
        <Text style={np.mastSide}>{L("{0}. YIL", [Math.floor(s.hafta / 52) + 1])}</Text>
      </View>
      <View style={np.ruleThick} />
      <Text style={np.tag}>{L("HAFTALIK MMA GAZETESİ · FİYATI 1 JAB")}</Text>
      <View style={np.rule} />
      <Text style={np.headline}>{L0.h.toLocaleUpperCase(LOC)}</Text>
      {L0.b ? <Text style={np.lead}>{L0.b}</Text> : null}
      <View style={np.rule} />
      <View style={np.cols}>
        {rest.map((n, i) => {
          const x = split(n);
          return (
            <View key={i} style={[np.col, i > 0 && np.colLine]}>
              {x.b ? <Text style={np.colHead}>{x.h}</Text> : null}
              <Text style={np.colBody}>{x.b || x.h}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const np = StyleSheet.create({
  paper: { backgroundColor: '#efe6d2', borderRadius: 3, padding: 12, gap: 6, transform: [{ rotate: '-0.6deg' }], shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  mastRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  mast: { fontFamily: SERIF, fontWeight: '900', fontSize: 28, color: '#1b1712', letterSpacing: -0.5 },
  mastSide: { fontFamily: SERIF, fontSize: 9.5, color: '#4a4236', letterSpacing: 1, width: 56 },
  ruleThick: { height: 3, backgroundColor: '#1b1712' },
  rule: { height: 1, backgroundColor: '#1b171266' },
  tag: { fontFamily: SERIF, fontSize: 9.5, color: '#4a4236', textAlign: 'center', letterSpacing: 2 },
  headline: { fontFamily: SERIF, fontWeight: '900', fontSize: 21, lineHeight: 24, color: '#14110d', textAlign: 'center' },
  lead: { fontFamily: SERIF, fontSize: 13, lineHeight: 18, color: '#2a241c', textAlign: 'center', fontStyle: 'italic' },
  cols: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 3 },
  colLine: { borderLeftWidth: 1, borderLeftColor: '#1b171255', paddingLeft: 10 },
  colHead: { fontFamily: SERIF, fontWeight: '800', fontSize: 13.5, lineHeight: 16, color: '#14110d' },
  colBody: { fontFamily: SERIF, fontSize: 11.5, lineHeight: 15.5, color: '#2f281f' },
});

const cd = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  topT: { color: CREAM, fontFamily: F.display, fontSize: 15, letterSpacing: 0.5, flexShrink: 1 },
  topO: { color: GOLD, fontFamily: F.display, fontSize: 16, fontStyle: 'italic' },
  title: { color: GOLD, fontFamily: F.display, fontSize: 19, textAlign: 'center', letterSpacing: 0.5 },
  sub: { color: CREAM, fontFamily: F.semi, fontSize: 12, textAlign: 'center' },
  legacyBar: { flexDirection: 'row', gap: 3, transform: [{ skewX: '-20deg' }], paddingHorizontal: 6 },
  seg: { flex: 1, height: 14, backgroundColor: '#2a241c', borderWidth: 1, borderColor: LINE },
  segOn: { backgroundColor: GOLD, borderColor: '#f6deaa' },
  legacyT: { color: CREAM, fontFamily: F.display, fontSize: 13, textAlign: 'center' },
  badges: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 4 },
  badge: { alignItems: 'center', width: '31%', gap: 4 },
  badgeIc: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: GOLD, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1b150d' },
  badgeT: { color: CREAM, fontFamily: F.display, fontSize: 11.5, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 4 },
  rowMe: { backgroundColor: '#3a2c14', borderWidth: 1.5, borderColor: '#e8b85a' },
  rank: { color: '#e8a63a', fontFamily: F.display, fontSize: 20, width: 30 },
  name: { color: CREAM, fontFamily: F.display, fontSize: 15 },
  pts: { color: '#8a8478', fontFamily: F.semi, fontSize: 11 },
  stat: { fontFamily: F.display, fontSize: 13 },
  k: { color: '#d6cdbb', fontFamily: F.semi, fontSize: 12 },
  v: { color: '#fff', fontFamily: F.display, fontSize: 15 },
  money: { color: CREAM, fontFamily: F.display, fontSize: 13 },
  news: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingVertical: 3 },
  newsT: { flex: 1, color: '#e2dacb', fontFamily: F.body, fontSize: 12.5, lineHeight: 17 },
});
