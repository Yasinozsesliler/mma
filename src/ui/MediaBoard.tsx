// Kampın iş tarafı: aktif sponsorlar, antrenman tesisi yükseltme, rakiple sosyal medya akışı,
// taraftar heyecanı ve haftalık basın röportajı (kahraman / kötü adam).
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { MEDIA_ID, mediaIdentity, replyRival, answerCampPress, buyFacility, currentPressQ, FACILITIES, facilityCost, facilityLevel, fanHype, fanHypeLabel, pressAnsweredThisWeek, reputation, reputationLabel } from '../engine/campBiz';
import { brandById, BRANDS } from '../engine/sponsors';
import { missionText, placeSponsor, placedBrand, placedThisWeek, placementFee } from '../engine/sponsorPlacement';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { AvatarHD } from './avatarHD';
import { Icon, type IconName } from './components';
import { CoverImage } from './CoverImage';
import { PhoneSheet, PhoneStrip } from './PhoneSheet';
import { StoryRings } from './StoryRings';
import { CAMP_ART } from './NewCamp';
import { Box, CREAM, GOLD, Inner, LINE, Meter, Panel } from './PanelKit';
import { C, F } from './theme';

type Act = (fn: (s: GameState) => void) => void;
const money = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
const FAC_ART = (art: string) => (art === 'gym' ? require('../../assets/art/gym.jpg') : CAMP_ART[art]);

function Ring({ v, size }: { v: number; size: number }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#2e2a24" strokeWidth={9} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={GOLD}
          strokeWidth={9}
          fill="none"
          strokeDasharray={`${(c * v) / 100} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={mb.ringT}>{`%${v}`}</Text>
    </View>
  );
}

export function MediaBoard({ s, act }: { s: GameState; act?: Act }) {
  const [msg, setMsg] = useState('');
  const [pmsg, setPmsg] = useState('');
  const deals = s.sponsorlar ?? [];
  const toplam = deals.reduce((a, d) => a + d.dovusBasi, 0);
  const lvl = facilityLevel(s);
  const next = lvl < FACILITIES.length - 1 ? FACILITIES[lvl + 1] : null;
  const cost = next ? facilityCost(s, lvl + 1) : 0;
  const hype = fanHype(s);
  const rep = reputation(s);
  const q = currentPressQ(s);
  const cevap = pressAnsweredThisWeek(s);
  const o = s.pending.rakip;
  const posts = (s.sosyal ?? []).filter((p) => p.tur !== 'oyuncu').slice(0, 3);
  const rivalPost = (s.sosyal ?? []).find((p) => !!o && p.hedefId === o.id && !p.yanitlandi);
  const [rmsg, setRmsg] = useState('');
  const [smsg, setSmsg] = useState('');
  const [phoneOpen, setPhoneOpen] = useState(false);
  const others = BRANDS.filter((b) => !deals.some((d) => d.marka === b.id) && b.minStage === s.stage).slice(0, 3);

  return (
    <Panel title={L("DÖVÜŞ KAMPI · İŞ VE MEDYA")}>
      <Box title={L("SPONSORLUKLAR VE TESİS")}>
        <Inner title={L("AKTİF SPONSORLAR")}>
          {deals.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {deals.slice(0, 4).map((d, i) => {
                const b = brandById(d.marka);
                if (!b) return null;
                return (
                  <View key={d.id} style={[mb.deal, i === 0 && mb.dealOn]}>
                    <View style={mb.dealCheck}>
                      <Icon name="check-bold" size={13} color={C.green} />
                    </View>
                    <Icon name={b.ikon as IconName} size={34} color={i === 0 ? '#fff' : '#cfc4ae'} />
                    <Text style={mb.dealName} numberOfLines={1}>
                      {b.ad.toLocaleUpperCase(LOC)}
                    </Text>
                    <Text style={mb.dealCat} numberOfLines={1}>
                      {b.kategori.toLocaleUpperCase(LOC)}
                    </Text>
                    <Text style={mb.dealPay}>{L("MAÇ BAŞI: {0}", [money(d.dovusBasi)])}</Text>
                    {missionText(d) ? <Text style={mb.mission}>{missionText(d)}</Text> : null}
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={mb.empty}>{L("Henüz sponsorun yok. Galibiyet ve popülerlik teklif getirir.")}</Text>
          )}
          <Text style={mb.total}>{L("MAÇ BAŞI SPONSOR GELİRİ: {0}", [money(toplam)])}</Text>
          {deals.length && act && s.pending.kamp ? (
            <View style={mb.place}>
              <Text style={mb.placeT}>{placedThisWeek(s) ? L("Bu haftanın sponsorlu karesi paylaşıldı: {0}", [brandById(placedBrand(s) ?? '')?.ad ?? '']) : L("KAMP KARESİ PAYLAŞ · ürünü etiketle")}</Text>
              {placedThisWeek(s) ? null : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {deals.slice(0, 4).map((d) => (
                    <Pressable
                      key={d.id}
                      onPress={() => {
                        let out = '';
                        act((g) => {
                          out = placeSponsor(g, d.id);
                        });
                        setSmsg(out);
                      }}
                      style={mb.placeBtn}
                    >
                      <Icon name="camera" size={14} color="#1a1206" />
                      <Text style={mb.placeBtnT}>{`${brandById(d.marka)?.ad ?? ''} · +${money(placementFee(d))}`}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {smsg ? <Text style={mb.msg}>{smsg}</Text> : null}
            </View>
          ) : null}
          {others.length ? (
            <Text style={mb.others} numberOfLines={1}>
              {L("İLGİLENEN MARKALAR:")} {others.map((b) => b.ad).join(' · ')}
            </Text>
          ) : null}
        </Inner>

        <Inner title={L("ANTRENMAN TESİSİ")}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <View style={mb.fac}>
                <CoverImage source={FAC_ART(FACILITIES[lvl].art)} iw={900} ih={300} />
              </View>
              <Text style={mb.facT}>{FACILITIES[lvl].ad()}</Text>
            </View>
            {next ? (
              <>
                <Icon name="chevron-double-right" size={26} color={GOLD} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <View style={[mb.fac, { borderColor: GOLD, borderWidth: 2 }]}>
                    <CoverImage source={FAC_ART(next.art)} iw={900} ih={300} />
                  </View>
                  <Text style={[mb.facT, { color: GOLD }]}>{next.ad()}</Text>
                </View>
              </>
            ) : null}
          </View>
          {next ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
              <View style={{ flex: 1 }}>
                <Text style={mb.costK}>{L("MALİYET")}</Text>
                <Text style={mb.costV}>{money(cost)}</Text>
                <Text style={mb.facFx}>{L("Kamp gelişimi +%{0} · sakatlık riski -%{1}", [Math.round(next.gelisim * 100), Math.round(next.risk * 100)])}</Text>
              </View>
              {act ? (
                <Pressable
                  disabled={s.para < cost}
                  onPress={() => {
                    let out = '';
                    act((g) => {
                      out = buyFacility(g);
                    });
                    setMsg(out);
                  }}
                  style={[mb.buy, s.para < cost && { opacity: 0.45 }]}
                >
                  <Text style={mb.buyT}>{L("TESİSİ YÜKSELT")}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <Text style={mb.facFx}>{L("En üst seviyedesin.")}</Text>
          )}
          {msg ? <Text style={mb.msg}>{msg}</Text> : null}
        </Inner>
      </Box>

      <Box title={L("SOSYAL MEDYA VE BASIN")}>
        {act ? (
          <>
            <PhoneStrip s={s} onPress={() => setPhoneOpen(true)} />
            <PhoneSheet s={s} act={act} open={phoneOpen} onClose={() => setPhoneOpen(false)} />
          </>
        ) : null}
        {act ? (
          <Pressable
            accessibilityLabel={L("Sosyal medyayı aç")}
            onPress={() =>
              act((g) => {
                g.pending.sosyalGeri = g.phase;
                g.phase = 'sosyal';
              })
            }
            style={mb.openSocial}
          >
            <Icon name="cellphone-message" size={18} color="#1a1206" />
            <Text style={mb.openSocialT}>{L("SOSYAL MEDYAYI AÇ")}</Text>
            <Text style={mb.openSocialS}>{L("Akış · DM · fotoğraf")}</Text>
          </Pressable>
        ) : null}
        <StoryRings s={s} act={act} />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Inner title={L("REKABET AKIŞI")} style={{ flex: 1.5 }}>
            {posts.length ? (
              posts.map((p) => (
                <View key={p.id} style={mb.post}>
                  {p.hedefId && o && p.hedefId === o.id ? (
                    <AvatarHD look={o.gorunum} size={30} ring="transparent" bg="#1b1f24" frame="kare" />
                  ) : (
                    <View style={mb.postIcon}>
                      <Icon name={p.tur === 'medya' ? 'newspaper-variant' : p.tur === 'taraftar' ? 'account-group' : 'account'} size={16} color="#cfc4ae" />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={mb.handle} numberOfLines={1}>
                      {p.kullanici}
                    </Text>
                    <Text style={mb.ptext} numberOfLines={3}>
                      {p.metin}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={mb.empty}>{L("Henüz paylaşım yok.")}</Text>
            )}
          </Inner>
          <Inner title={L("TARAFTAR HEYECANI")} style={{ flex: 1, alignItems: 'center' }}>
            <Ring v={hype} size={96} />
            <Text style={[mb.hypeL, { color: hype >= 75 ? C.green : hype >= 45 ? GOLD : '#f0a030' }]}>{fanHypeLabel(hype)}</Text>
          </Inner>
        </View>
        {rivalPost && act ? (
          <Inner title={L("RAKİBE CEVAP VER")}>
            <Text style={mb.ptext} numberOfLines={2}>
              {rivalPost.kullanici}: “{rivalPost.metin}”
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              {(
                [
                  ['saygi', L("SAYGI"), '#2f7d4a', '#5ccf8a'],
                  ['sert', L("MEYDAN OKU"), '#7a2424', '#ff6b6b'],
                  ['espri', L("HYPE"), '#6b5220', '#f0c060'],
                ] as const
              ).map(([t, ad, bg, br]) => (
                <Pressable
                  key={t}
                  onPress={() => {
                    let out = '';
                    act((g) => {
                      out = replyRival(g, rivalPost.id, t);
                    });
                    setRmsg(out);
                  }}
                  style={[mb.reply, { backgroundColor: bg, borderColor: br }]}
                >
                  <Text style={mb.replyT}>{ad}</Text>
                </Pressable>
              ))}
            </View>
          </Inner>
        ) : rmsg ? (
          <Inner>
            <Text style={mb.msg}>{rmsg}</Text>
          </Inner>
        ) : null}
        <Inner>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={mb.meterK}>{L("İTİBAR")}</Text>
            <View style={{ flex: 1 }}>
              <Meter pct={(rep + 100) / 2} renk={rep >= 0 ? '#5aa8ff' : '#e0393e'} h={12} />
            </View>
            <Text style={[mb.meterV, { color: rep >= 10 ? '#5aa8ff' : rep <= -10 ? '#ff5a5a' : CREAM }]}>{reputationLabel(rep)}</Text>
          </View>
          <Text style={[mb.idT, { color: MEDIA_ID[mediaIdentity(s)].renk }]}>{L("MEDYA KİMLİĞİ: {0}", [MEDIA_ID[mediaIdentity(s)].ad()])}</Text>
          <Text style={mb.idN}>{MEDIA_ID[mediaIdentity(s)].not()}</Text>
        </Inner>
        {q ? (
          <Inner title={L("BASIN RÖPORTAJI")}>
            <View style={mb.legendRow}>
              <Text style={[mb.legend, { color: '#5aa8ff' }]}>{L("A: KAHRAMAN · +İTİBAR")}</Text>
              <Text style={[mb.legend, { color: '#ff6b6b' }]}>{L("B: KÖTÜ ADAM · +HYPE")}</Text>
            </View>
            <Text style={mb.q}>
              <Text style={{ color: GOLD }}>{L("S: ")}</Text>
              {q.soru}
            </Text>
            {(['a', 'b'] as const).map((c) => {
              const sel = s.pending.kamp?.basinCevap?.hafta != null && cevap && s.pending.kamp?.basinCevap?.secim === c;
              return (
                <Pressable
                  key={c}
                  disabled={!act || cevap}
                  onPress={() => {
                    let out = '';
                    act?.((g) => {
                      out = answerCampPress(g, c);
                    });
                    setPmsg(out);
                  }}
                  style={[mb.ans, c === 'a' ? mb.ansA : mb.ansB, sel && mb.ansSel, cevap && !sel && { opacity: 0.45 }]}
                >
                  <Text style={mb.ansL}>{c.toUpperCase()}</Text>
                  <Text style={mb.ansT}>{c === 'a' ? q.a : q.b}</Text>
                  <Icon name={c === 'a' ? 'shield-star' : 'skull'} size={18} color={c === 'a' ? '#5aa8ff' : '#ff6b6b'} />
                </Pressable>
              );
            })}
            {pmsg ? <Text style={mb.msg}>{pmsg}</Text> : cevap ? <Text style={mb.empty}>{L("Bu haftanın röportajı bitti. Gelecek hafta yeni soru gelecek.")}</Text> : null}
          </Inner>
        ) : null}
      </Box>
    </Panel>
  );
}

const mb = StyleSheet.create({
  deal: { width: '48.5%', alignItems: 'center', padding: 9, borderRadius: 5, borderWidth: 1, borderColor: LINE, backgroundColor: '#1b1712', gap: 3 },
  dealOn: { borderColor: '#e8b85a', backgroundColor: '#3a2c14' },
  dealCheck: { position: 'absolute', top: 4, right: 5 },
  dealName: { color: '#fff', fontFamily: F.display, fontSize: 13.5 },
  dealCat: { color: '#cfc4ae', fontFamily: F.semi, fontSize: 9.5 },
  dealPay: { color: CREAM, fontFamily: F.display, fontSize: 12 },
  total: { color: '#8fe08f', fontFamily: F.display, fontSize: 16, textAlign: 'center', marginTop: 6 },
  others: { color: '#8a8478', fontFamily: F.medium, fontSize: 10.5, textAlign: 'center' },
  empty: { color: C.dim, fontFamily: F.medium, fontSize: 12, textAlign: 'center' },
  fac: { width: '100%', height: 78, borderRadius: 4, overflow: 'hidden', borderWidth: 1, borderColor: LINE },
  facT: { color: CREAM, fontFamily: F.semi, fontSize: 11.5, marginTop: 4, textAlign: 'center' },
  costK: { color: CREAM, fontFamily: F.display, fontSize: 13 },
  costV: { color: CREAM, fontFamily: F.display, fontSize: 24 },
  facFx: { color: C.green, fontFamily: F.semi, fontSize: 11 },
  buy: { borderWidth: 2, borderColor: '#e8b85a', backgroundColor: '#5a4321', borderRadius: 5, paddingVertical: 10, paddingHorizontal: 12 },
  buyT: { color: '#f6deaa', fontFamily: F.display, fontSize: 14, textAlign: 'center' },
  msg: { color: C.green, fontFamily: F.semi, fontSize: 12, textAlign: 'center', marginTop: 4 },
  post: { flexDirection: 'row', gap: 7, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#2a241c' },
  postIcon: { width: 30, height: 30, borderRadius: 4, backgroundColor: '#24201a', alignItems: 'center', justifyContent: 'center' },
  handle: { color: '#d8cfbf', fontFamily: F.bold, fontSize: 11 },
  ptext: { color: '#bdb4a2', fontFamily: F.medium, fontSize: 11, lineHeight: 15 },
  reply: { flex: 1, borderWidth: 1.5, borderRadius: 4, paddingVertical: 10, alignItems: 'center' },
  replyT: { color: '#fff', fontFamily: F.display, fontSize: 14, letterSpacing: 0.5 },
  ringT: { color: '#fff', fontFamily: F.display, fontSize: 24 },
  hypeL: { fontFamily: F.display, fontSize: 12.5, marginTop: 6, textAlign: 'center' },
  meterK: { color: CREAM, fontFamily: F.display, fontSize: 14 },
  meterV: { fontFamily: F.display, fontSize: 13, width: 92, textAlign: 'right' },
  legendRow: { flexDirection: 'row', justifyContent: 'space-between' },
  legend: { fontFamily: F.bold, fontSize: 10 },
  q: { color: CREAM, fontFamily: F.semi, fontSize: 14, lineHeight: 20, marginVertical: 4 },
  ans: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 4, paddingVertical: 9, paddingHorizontal: 10, marginTop: 5, backgroundColor: '#1d1914' },
  ansA: { borderColor: '#3c5f86' },
  ansB: { borderColor: '#7a2a2a' },
  ansSel: { backgroundColor: '#5a4321', borderColor: '#e8b85a' },
  ansL: { color: GOLD, fontFamily: F.display, fontSize: 16, width: 16 },
  ansT: { flex: 1, color: '#efe4cd', fontFamily: F.medium, fontSize: 13 },
  mission: { color: '#ffb84d', fontFamily: F.semi, fontSize: 10.5, textAlign: 'center', marginTop: 3 },
  place: { marginTop: 8, gap: 6, padding: 8, borderRadius: 4, borderWidth: 1, borderColor: '#5a4626', backgroundColor: '#17120a' },
  placeT: { color: GOLD, fontFamily: F.display, fontSize: 12.5, letterSpacing: 0.4 },
  placeBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: GOLD, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 3 },
  placeBtnT: { color: '#1a1206', fontFamily: F.display, fontSize: 12 },
  openSocial: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: GOLD, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 4 },
  openSocialT: { color: '#1a1206', fontFamily: F.display, fontSize: 14, letterSpacing: 0.5, flex: 1 },
  openSocialS: { color: '#3a2a0c', fontFamily: F.semi, fontSize: 11 },
  idT: { fontFamily: F.display, fontSize: 13, textAlign: 'center', marginTop: 6, letterSpacing: 0.4 },
  idN: { color: '#a59e90', fontFamily: F.semi, fontSize: 11.5, textAlign: 'center' },
});
