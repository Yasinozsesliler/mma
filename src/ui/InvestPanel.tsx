import { L } from '../i18n';
import { AdOffer } from './AdOffer';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { BIZ_PHOTO, INV_PHOTO } from './shopPhotos';
import Svg, { Polyline } from 'react-native-svg';
import { track } from '../analytics';
import { MONETIZATION, openOffer, PURCHASES, usePremium } from '../monetization';
import { money } from '../engine/career';
import {
  BUSINESSES,
  businessIncome,
  buyBusiness,
  INVESTMENTS,
  invest,
  MAX_LEVEL,
  analystNote,
  pctChange,
  portfolioValue,
  priceHistory,
  weeklyChange,
  upgradeBusiness,
  upgradeCost,
  weeklyBusinessIncome,
  bizBoost,
  bizBoostActive,
  canBizBoost,
  withdraw,
} from '../engine/economy';
import type { GameState } from '../engine/types';
import { OctIcon, Pill, Section, SLANT, type IconName } from './components';
import type { Act } from './GameScreens';
import { C, F, R } from './theme';

const AMOUNTS = [1000, 10000, 100000, 1000000];

/** Son 26 haftanın fiyat çizgisi */
function Spark({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return <View style={{ width: 90, height: 30 }} />;
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  const pts = data.map((v, i) => `${((i / (data.length - 1)) * 88 + 1).toFixed(1)},${(29 - ((v - lo) / Math.max(0.0001, hi - lo)) * 28).toFixed(1)}`).join(' ');
  return (
    <Svg width={90} height={30}>
      <Polyline points={pts} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

/** Piyasa haberi ve analist notu (analist notu Şampiyon Paketi ayrıcalığı) */
function MarketNews({ s }: { s: GameState }) {
  const premium = usePremium();
  const haber = s.piyasa?.haber && s.hafta - s.piyasa.haber.hafta <= 3 ? s.piyasa.haber : null;
  const not = analystNote(s);
  return (
    <View style={iv.news}>
      <Text style={iv.label}>{L("PİYASA GÜNDEMİ")}</Text>
      <Text style={iv.newsText}>{haber ? `📰 ${haber.metin}` : L("Piyasalar sakin. Büyük bir haber yok.")}</Text>
      {premium ? (
        <Text style={[iv.newsText, { color: C.gold }]}>{`👑 ${L("Analist notu")}: ${not ?? L("Gelecek hafta için olağan dışı bir hareket beklenmiyor.")}`}</Text>
      ) : MONETIZATION && PURCHASES ? (
        <Pressable
          onPress={() => {
            track('spot_tap', { yer: 'analist' });
            openOffer('analist', true);
          }}
        >
          <Text style={[iv.newsText, { color: C.gold }]}>{L("🔒 Analist notu: gelecek haftanın büyük hareketini önceden gör · Şampiyon Paketi ›")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function InvestPanel({ s, act, onMsg }: { s: GameState; act: Act; onMsg: (m: string) => void }) {
  const owned = new Map((s.isletmeler ?? []).map((x) => [x.id, x.seviye]));
  return (
    <>
      <View style={iv.summary}>
        <View>
          <Text style={iv.label}>{L("HAFTALIK İŞLETME GELİRİ")}</Text>
          <Text style={[iv.big, SLANT, { color: C.green }]}>{money(weeklyBusinessIncome(s))}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={iv.label}>{L("PORTFÖY")}</Text>
          <Text style={[iv.big, SLANT]}>{money(portfolioValue(s))}</Text>
        </View>
      </View>

      <Section>{L("İŞLETMELER")}</Section>
      {canBizBoost(s) ? (
        <AdOffer yer="isletme_kar" icon="cash-multiple" title={L("İşletme kârını katla")} desc={L("Reklam izle, 2 hafta boyunca bütün işletmelerinin geliri ikiye katlansın (+{0}/hafta).", [money(weeklyBusinessIncome(s))])} onReward={() => act(bizBoost)} />
      ) : bizBoostActive(s) ? (
        <Text style={iv.hint}>{L("🔥 Kâr kampanyası sürüyor: işletme gelirin {0} hafta daha ×2.", [Math.max(1, (s.isKatla?.bitis ?? 0) - s.hafta)])}</Text>
      ) : null}
      {BUSINESSES.map((b) => {
        const lvl = owned.get(b.id) ?? 0;
        const cost = lvl ? upgradeCost(b, lvl) : b.fiyat;
        const maxed = lvl >= MAX_LEVEL;
        const afford = s.para >= cost;
        return (
          <View key={b.id} style={[iv.card, lvl > 0 && { borderColor: C.green + '88' }]}>
            {BIZ_PHOTO[b.id] ? <Image source={BIZ_PHOTO[b.id]} style={iv.banner} resizeMode="cover" /> : null}
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              {BIZ_PHOTO[b.id] ? null : <OctIcon name={b.ikon as IconName} color={lvl ? C.green : C.gold} size={48} />}
              <View style={{ flex: 1 }}>
                <Text style={iv.name}>{b.ad}</Text>
                <Text style={iv.desc}>{lvl ? L("{0} · Seviye {1}/{2}", [b.seviyeAdlari[lvl - 1], lvl, MAX_LEVEL]) : b.aciklama}</Text>
              </View>
            </View>
            <View style={iv.levels}>
              {Array.from({ length: MAX_LEVEL }, (_, i) => (
                <View key={i} style={[iv.level, { backgroundColor: i < lvl ? C.green : C.border }]} />
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {lvl ? <Pill text={L("Şu an {0}/hafta", [money(businessIncome(s, b, lvl))])} icon="cash" color={C.green} /> : null}
              {!maxed ? <Pill text={L("{0}: {1}/hafta", [lvl ? L("Sonraki") : L("Başlangıç"), money(businessIncome(s, b, lvl + 1))])} icon="trending-up" color={C.gold} /> : null}
              {b.populerlikEtkisi ? <Pill text={L("Popülerlikle artar")} icon="star-four-points" color={C.dim} /> : null}
            </View>
            <View style={iv.footer}>
              <Text style={[iv.price, SLANT, !afford && !maxed && { color: C.faint }]}>{maxed ? L("EN ÜST SEVİYE") : money(cost)}</Text>
              {!maxed ? (
                <Pressable
                  disabled={!afford}
                  onPress={() => act((x) => onMsg(lvl ? upgradeBusiness(x, b.id) : buyBusiness(x, b.id)))}
                  style={({ pressed }) => [iv.btn, { opacity: !afford ? 0.35 : pressed ? 0.7 : 1 }]}
                >
                  <Text style={iv.btnText}>{!afford ? L("PARA YETMİYOR") : lvl ? L("YÜKSELT") : L("SATIN AL")}</Text>
                </Pressable>
              ) : (
                <Pill text={L("MAKSİMUM")} icon="crown" color={C.gold} />
              )}
            </View>
          </View>
        );
      })}

      <Section>{L("YATIRIMLAR")}</Section>
      <MarketNews s={s} />
      {INVESTMENTS.map((d) => {
        const y = (s.yatirimlar ?? []).find((x) => x.id === d.id);
        const pct = y ? pctChange(y.deger, y.anapara) : 0;
        const riskColor = d.risk === L("Düşük") ? C.green : d.risk === L("Orta") ? C.gold : C.red;
        return (
          <View key={d.id} style={iv.card}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              {INV_PHOTO[d.id] ? <Image source={INV_PHOTO[d.id]} style={iv.thumb} resizeMode="cover" /> : <OctIcon name={d.ikon as IconName} color={C.blue} size={46} />}
              <View style={{ flex: 1 }}>
                <Text style={iv.name}>{d.ad}</Text>
                <Text style={iv.desc}>{d.aciklama}</Text>
              </View>
              <Pill text={`Risk: ${d.risk}`} color={riskColor} />
            </View>
            <View style={iv.chartRow}>
              <Spark data={priceHistory(s, d.id)} color={weeklyChange(s, d.id) >= 0 ? C.green : C.red} />
              <Text style={[iv.posSmall, { color: weeklyChange(s, d.id) >= 0 ? C.green : C.red }]}>
                {weeklyChange(s, d.id) >= 0 ? '▲' : '▼'} {Math.abs(weeklyChange(s, d.id)).toFixed(1)}% {L("bu hafta")}
              </Text>
            </View>
            {y ? (
              <View style={iv.pos}>
                <View>
                  <Text style={iv.label}>{L("DEĞER")}</Text>
                  <Text style={[iv.posVal, SLANT]}>{money(y.deger)}</Text>
                </View>
                <View>
                  <Text style={iv.label}>{L("ANA PARA")}</Text>
                  <Text style={iv.posSmall}>{money(y.anapara)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={iv.label}>{L("GETİRİ")}</Text>
                  <Text style={[iv.posSmall, { color: pct >= 0 ? C.green : C.red }]}>
                    {pct >= 0 ? '+' : ''}
                    {pct.toFixed(1)}%
                  </Text>
                </View>
              </View>
            ) : null}
            <View style={iv.amounts}>
              {AMOUNTS.map((a) => (
                <Pressable key={a} disabled={s.para < a} onPress={() => act((x) => onMsg(invest(x, d.id, a)))} style={[iv.amt, s.para < a && { opacity: 0.3 }]}>
                  <Text style={iv.amtText}>+{a >= 1000000 ? `${a / 1000000}M` : `${a / 1000}K`}</Text>
                </Pressable>
              ))}
              {y ? (
                <>
                  <Pressable onPress={() => act((x) => onMsg(withdraw(x, d.id, 0.5)))} style={[iv.amt, { borderColor: C.red }]}>
                    <Text style={[iv.amtText, { color: C.red }]}>{L("YARISINI ÇEK")}</Text>
                  </Pressable>
                  <Pressable onPress={() => act((x) => onMsg(withdraw(x, d.id)))} style={[iv.amt, { borderColor: C.red }]}>
                    <Text style={[iv.amtText, { color: C.red }]}>{L("TAMAMINI ÇEK")}</Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
        );
      })}
    </>
  );
}

const iv = StyleSheet.create({
  banner: { width: '100%', aspectRatio: 1.15, borderRadius: 8, marginBottom: 10, backgroundColor: '#0b0f16' },
  thumb: { width: 64, height: 64, borderRadius: 8, backgroundColor: '#0b0f16' },
  news: { backgroundColor: C.card, borderRadius: R, borderWidth: 1, borderColor: C.border, padding: 12, marginBottom: 10, gap: 6 },
  newsText: { color: C.text, fontFamily: F.body, fontSize: 12.5, lineHeight: 18 },
  chartRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  hint: { color: C.gold, fontFamily: F.semi, fontSize: 12.5, marginVertical: 6 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: R, padding: 14, marginBottom: 4 },
  label: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 1.5 },
  big: { color: C.text, fontFamily: F.display, fontSize: 24 },
  card: { backgroundColor: C.card, borderRadius: R, borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 10 },
  name: { color: C.text, fontFamily: F.display, fontSize: 17, textTransform: 'uppercase' },
  desc: { color: C.dim, fontFamily: F.body, fontSize: 12, lineHeight: 17, marginTop: 2 },
  levels: { flexDirection: 'row', gap: 4, marginVertical: 10 },
  level: { flex: 1, height: 6, borderRadius: 1, transform: [{ skewX: '-15deg' }] },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border },
  price: { color: C.gold, fontFamily: F.display, fontSize: 20 },
  btn: { backgroundColor: C.green, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 3, transform: [{ skewX: '-10deg' }] },
  btnText: { color: '#04140a', fontFamily: F.display, fontSize: 14, letterSpacing: 1 },
  pos: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, padding: 10, backgroundColor: '#060607', borderRadius: 6 },
  posVal: { color: C.text, fontFamily: F.display, fontSize: 18 },
  posSmall: { color: C.text, fontFamily: F.display, fontSize: 15, marginTop: 3 },
  amounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  amt: { borderWidth: 1, borderColor: C.blue, borderRadius: 3, paddingHorizontal: 10, paddingVertical: 6, transform: [{ skewX: '-8deg' }] },
  amtText: { color: C.blue, fontFamily: F.display, fontSize: 13, letterSpacing: 0.5 },
});
