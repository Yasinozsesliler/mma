// Maç sonrası analiz raporu: metrik radarı (sen ve rakip), sonuç kartı ve hasar haritası.
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, RadialGradient, Stop } from 'react-native-svg';
import type { FightState, GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { AvatarHD } from './avatarHD';
import { CoverImage } from './CoverImage';
import { Box, CREAM, GOLD, Inner, LINE, MiniRadar, Panel } from './PanelKit';
import { F } from './theme';

const BODY =
  'M50 6 a11 11 0 1 1 -0.1 0 Z M44 29 L56 29 L57 33 Q66 33 70 38 L74 64 L78 92 Q80 100 78 106 L73 106 L71 94 L66 66 L65 92 L61 100 L62 140 L63 178 Q63 187 58 188 L54 188 L52 150 L50 112 L48 150 L46 188 L42 188 Q37 187 37 178 L38 140 L39 100 L35 92 L34 66 L29 94 L27 106 L22 106 Q20 100 22 92 L26 64 L30 38 Q34 33 43 33 Z';

/** Hasar ısısı: 0 (mavi) … 1 (kırmızı). */
const heat = (v: number) => (v >= 0.66 ? '#ff2a2a' : v >= 0.4 ? '#ff9a1f' : v >= 0.18 ? '#ffe14a' : '#36d27a');

function HeatBody({ bas, govde, bacak, w, id }: { bas: number; govde: number; bacak: number; w: number; id: string }) {
  const spots = [
    { x: 50, y: 17, v: bas, r: 15 },
    { x: 50, y: 60, v: govde, r: 22 },
    { x: 42, y: 150, v: bacak, r: 16 },
    { x: 58, y: 150, v: bacak, r: 16 },
  ];
  return (
    <Svg width={w} height={w * 2} viewBox="0 0 100 200">
      <Defs>
        <SvgGrad id={`hb${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2a4fd8" />
          <Stop offset="1" stopColor="#1a2f8a" />
        </SvgGrad>
        {spots.map((p, i) => (
          <RadialGradient key={i} id={`hs${id}${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={heat(p.v)} stopOpacity={0.95} />
            <Stop offset="0.6" stopColor={heat(p.v)} stopOpacity={0.5} />
            <Stop offset="1" stopColor={heat(p.v)} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Path d={BODY} fill={`url(#hb${id})`} opacity={0.9} />
      {spots.map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={p.r * (0.6 + p.v * 0.6)} fill={`url(#hs${id}${i})`} />
      ))}
    </Svg>
  );
}

const level = (v: number) => (v >= 0.66 ? L("Ağır") : v >= 0.4 ? L("Orta") : L("Hafif"));

export function PostFightAnalytics({ s, fs }: { s: GameState; fs: FightState }) {
  const o = fs.opp;
  const r = fs.sonuc;
  const pb = fs.pBolge ?? { govde: 0, bacak: 0 };
  const ob = fs.oBolge ?? { govde: 0, bacak: 0 };
  const n = (v: number, max: number) => Math.min(1, v / max);
  const axes = [L("Puan"), L("Kafa hasarı"), L("Gövde"), L("Bacak"), L("Takedown")];
  const pv = [fs.pPuan, fs.oHasar, ob.govde, ob.bacak, fs.tdDeneme ?? 0];
  const ov = [fs.oPuan, fs.pHasar, pb.govde, pb.bacak, Math.max(0, Math.round((fs.rakipTaktikGecmisi ?? []).filter((t) => t === 'takedown').length))];
  const maxes = pv.map((v, i) => Math.max(1, v, ov[i]) * 1.1);
  const deltas = pv.map((v, i) => `${Math.round(v)} / ${Math.round(ov[i])}`);
  const bitirdi = !!r && ['KO', 'TKO', 'SUB'].includes(r.yontem);
  const baslik = !r ? '' : r.yontem === 'KO' || r.yontem === 'TKO' ? L("NAKAVT ({0})", [r.yontem]) : r.yontem === 'SUB' ? L("SUBMISSION") : r.yontem === 'DRAW' ? L("BERABERE") : L("HAKEM KARARI");
  const kazanan = r?.kazanan === 'p' ? s.fighter.soyad : r?.kazanan === 'o' ? o.soyad : null;
  const yontem = r ? (['UD', 'SD', 'MD'].includes(r.yontem) ? `${L("KARAR")} (${r.yontem === 'UD' ? L("OYBİRLİĞİ") : r.yontem === 'SD' ? L("AYRIK") : L("ÇOĞUNLUK")})` : r.yontem === 'DRAW' ? L("BERABERE") : `${r.yontem} · R${r.raunt} ${r.sure}`) : '';
  const pDmg = { bas: n(fs.pHasar, 100), govde: n(pb.govde, 60), bacak: n(pb.bacak, 60) };
  const oDmg = { bas: n(fs.oHasar, 100), govde: n(ob.govde, 60), bacak: n(ob.bacak, 60) };
  const worst = (d: typeof pDmg) => (d.bas >= d.govde && d.bas >= d.bacak ? [L("Kafa"), d.bas] : d.govde >= d.bacak ? [L("Gövde"), d.govde] : [L("Bacak"), d.bacak]) as [string, number];
  const pw = worst(pDmg);
  const ow = worst(oDmg);

  return (
    <Panel title={L("MAÇ SONRASI ANALİZ RAPORU")}>
      <Box>
        <Text style={pa.final}>{L("FİNAL SONUCU: {0}", [baslik])}</Text>
        <Text style={pa.sub}>{`${s.fighter.soyad.toLocaleUpperCase(LOC)} vs ${o.soyad.toLocaleUpperCase(LOC)} · ${fs.anaMac ? L("ANA MAÇ") : L("MAÇ")}`}</Text>
        <View style={pa.scene}>
          <CoverImage source={require('../../assets/art/arena_t2.jpg')} iw={900} ih={300} />
          <LinearGradient colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.6)']} style={StyleSheet.absoluteFill} />
          {r?.kartlar ? (
            <View style={pa.cards}>
              <Text style={pa.cardsT}>{r.kartlar}</Text>
            </View>
          ) : null}
          <View style={pa.faces}>
            {[
              { look: s.fighter.gorunum, win: r?.kazanan === 'p' },
              { look: o.gorunum, win: r?.kazanan === 'o' },
            ].map((x, i) => {
              const yerde = bitirdi && !x.win && r?.kazanan !== 'berabere';
              return (
                <View key={i} style={[yerde && pa.down, x.win && pa.winner]}>
                  <AvatarHD look={x.look} size={x.win ? 104 : 84} ring="transparent" bg="transparent" frame="kare" />
                </View>
              );
            })}
          </View>
        </View>
        <Text style={pa.res}>{kazanan ? L("KAZANAN: {0} · {1}", [kazanan.toLocaleUpperCase(LOC), yontem]) : yontem}</Text>
      </Box>

      <Box title={L("MAÇ METRİKLERİ")}>
        <Text style={pa.vs}>
          <Text style={{ color: GOLD }}>{L("SEN")}</Text> vs <Text style={{ color: '#7fb8ff' }}>{o.soyad.toLocaleUpperCase(LOC)}</Text>
        </Text>
        <View style={{ alignItems: 'center' }}>
          <MiniRadar size={290} axes={axes} base={ov.map((v, i) => Math.max(0.04, v / maxes[i]))} now={pv.map((v, i) => Math.max(0.04, v / maxes[i]))} deltas={deltas.map(() => null)} />
        </View>
        {axes.map((a, i) => (
          <View key={a} style={pa.row}>
            <Text style={[pa.rowV, { color: GOLD }]}>{deltas[i].split(' / ')[0]}</Text>
            <Text style={pa.rowK}>{a}</Text>
            <Text style={[pa.rowV, { color: '#7fb8ff' }]}>{deltas[i].split(' / ')[1]}</Text>
          </View>
        ))}
        <Text style={pa.legend}>{L("Solda sen, sağda rakip. Hasar değerleri rakibe verilen hasardır. Grafikte altın alan sen, kesikli çizgi rakip.")}</Text>
      </Box>

      <Box title={L("HASAR RAPORU")}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          {[
            { ad: L("SEN"), d: pDmg, w: pw, id: 'p', renk: GOLD },
            { ad: o.soyad.toLocaleUpperCase(LOC), d: oDmg, w: ow, id: 'o', renk: '#7fb8ff' },
          ].map((x) => (
            <View key={x.id} style={{ alignItems: 'center', width: '46%' }}>
              <Text style={[pa.who, { color: x.renk }]} numberOfLines={1}>
                {x.ad}
              </Text>
              <HeatBody bas={x.d.bas} govde={x.d.govde} bacak={x.d.bacak} w={74} id={x.id} />
              <Text style={pa.dmg}>{x.w[1] < 0.18 ? L("Temiz") : L("{0} hasar: {1}", [level(x.w[1]), x.w[0]])}</Text>
            </View>
          ))}
        </View>
        <Inner>
          <Text style={pa.sum}>
            {L("KAFA HASARI:")} <Text style={{ color: GOLD }}>{Math.round(fs.pHasar)}</Text> {L("(SEN)")} / <Text style={{ color: '#7fb8ff' }}>{Math.round(fs.oHasar)}</Text> ({o.soyad})
          </Text>
          <Text style={pa.sum}>
            {L("KNOCKDOWN:")} <Text style={{ color: GOLD }}>{fs.oKnockdown}</Text> / <Text style={{ color: '#7fb8ff' }}>{fs.pKnockdown}</Text>
          </Text>
        </Inner>
      </Box>
    </Panel>
  );
}

const pa = StyleSheet.create({
  final: { color: '#f3e8d2', fontFamily: F.display, fontSize: 20, textAlign: 'center' },
  sub: { color: '#cfc4ae', fontFamily: F.semi, fontSize: 11.5, textAlign: 'center' },
  down: { transform: [{ rotate: '-80deg' }, { translateX: -20 }], opacity: 0.75 },
  winner: { borderBottomWidth: 3, borderBottomColor: GOLD },
  res: { color: '#f6deaa', fontFamily: F.display, fontSize: 15, textAlign: 'center' },
  scene: { height: 170, borderRadius: 4, overflow: 'hidden', borderWidth: 1, borderColor: LINE, justifyContent: 'flex-end' },
  faces: { flexDirection: 'row', justifyContent: 'center', gap: 50 },
  cards: { position: 'absolute', top: 8, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, borderWidth: 1, borderColor: LINE },
  cardsT: { color: '#fff', fontFamily: F.display, fontSize: 14 },
  vs: { color: CREAM, fontFamily: F.display, fontSize: 15, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#2a241c', paddingVertical: 4 },
  rowV: { width: 60, textAlign: 'center', fontFamily: F.display, fontSize: 15 },
  rowK: { flex: 1, textAlign: 'center', color: CREAM, fontFamily: F.semi, fontSize: 12 },
  legend: { color: '#8a8478', fontFamily: F.medium, fontSize: 10.5, textAlign: 'center' },
  who: { fontFamily: F.display, fontSize: 14, marginBottom: 4 },
  dmg: { color: CREAM, fontFamily: F.semi, fontSize: 11.5, marginTop: 4 },
  sum: { color: CREAM, fontFamily: F.display, fontSize: 13, textAlign: 'center' },
});
