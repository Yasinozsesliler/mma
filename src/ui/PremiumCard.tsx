// Ana menüde Tam Sürüm (Şampiyon Paketi, tek seferlik satın alma) ve maç sonundaki nazik teklif. Yalnızca mağaza sürümünde görünür.
import { PayNote } from './BuyHelp';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sfx } from '../audio';
import { track } from '../analytics';
import { L } from '../i18n';
import { buy, buyErrorText, buyPremium, closeExit, closeNudge, closeOffer, exitEnds, fmtLeft, maybeShowExit, noteOfferDismissed, useExitOpen, useNow, COACH_STORE, dismissUpsell, dismissWeekly, useWeeklyDue, weekSummary, LEGENDS_STORE, maybeStartBeltDeal, openOffer, openShop, REF_STORE, rewardedCount, useDeal, useNudge, MONETIZATION, PURCHASES, useOffer, useOwned, usePremium, usePremiumPrice, usePrice, useUpsellDue, type OfferReason } from '../monetization';
import { adsWatchedToday } from '../monetization/offers';
import { noteOfferShown, offerAllowed } from '../monetization/offerBudget';
import { CORE_LEGEND_IDS } from '../engine/legendRun';
import { getPref, setPref } from '../prefs';
import { DEAL_SKU, EXIT_SKU, PREMIUM_SKU, ULTIMATE_SKU } from '../monetization/skus';
import { DealCard, FullPackLink, PackStrip, ShopModal } from './ShopSheet';
import { Button, Icon } from './components';
import { C, F } from './theme';

export function PremiumCard() {
  const owned = useOwned();
  const premium = owned.has(PREMIUM_SKU);
  const all = owned.has(ULTIMATE_SKU);
  const deal = useDeal();
  const dealPrice = usePrice(DEAL_SKU);
  const fullPrice = usePrice(ULTIMATE_SKU);
  if (!MONETIZATION || !PURCHASES) return null;

  if (all || (premium && !REF_STORE && !COACH_STORE))
    return (
      <View style={[st.box, st.owned]}>
        <Icon name="crown" size={20} color={C.gold} />
        <Text style={st.ownedText}>{all ? L("Tam Paket aktif · Teşekkürler!") : L("Şampiyon Paketi aktif · Teşekkürler!")}</Text>
      </View>
    );

  // Şampiyon sahibi: yalnızca eksikleri tamamlama kısayolu
  if (premium)
    return (
      <Pressable onPress={() => openShop('menu_tamamla')} style={({ pressed }) => [st.box, st.owned, pressed && { borderColor: C.gold }]}>
        <Icon name="crown" size={20} color={C.gold} />
        <View style={{ flex: 1 }}>
          <Text style={st.ownedText}>{L("Şampiyon Paketi aktif · Teşekkürler!")}</Text>
          <Text style={st.nudgeSub}>{L("Patron, Menajer, Antrenör ve Hakem Modu ile Tam Paket'i tamamla")}</Text>
        </View>
        <Icon name="chevron-right" size={18} color={C.gold} />
      </Pressable>
    );

  if (deal && dealPrice)
    return (
      <View style={{ marginTop: 12, marginBottom: 4, gap: 8 }}>
        <DealCard deal={deal} compact />
        <Pressable onPress={() => openShop('menu_firsat')} hitSlop={8}>
          <Text style={st.restore}>{L("Bütün paketleri gör")}</Text>
        </Pressable>
      </View>
    );

  return (
    <Pressable onPress={() => openShop('menu')} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
      <LinearGradient colors={['#2e2206', '#0c0d10']} style={st.box}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="crown" size={24} color={C.gold} />
          <View style={{ flex: 1 }}>
            <Text style={st.kicker}>{L("PAKETLER")}</Text>
            <Text style={st.title}>{L("TAM PAKET")}</Text>
          </View>
          <Text style={st.popular}>{L("EN İYİ DEĞER")}</Text>
        </View>
        <Text style={st.lead}>{L("Patron, Menajer, Antrenör ve Hakem Modu, bütün efsaneler, reklamsız oyun ve 6 kozmetik paket.")}</Text>
        <View pointerEvents="none">
          <Button label={fullPrice ? L("Tam Paket · {0}", [fullPrice]) : L("Paketleri gör")} icon="crown" tone="gold" onPress={() => undefined} />
        </View>
        <Text style={st.restore}>{L("Reklamsız oyun iki pakete de dahil · Şampiyon Paketi de burada")}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const st = StyleSheet.create({
  week: { backgroundColor: '#15120a', borderWidth: 1, borderColor: C.goldDeep, borderRadius: 14, padding: 12, gap: 8, marginBottom: 12 },
  weekK: { color: C.gold, fontFamily: F.display, fontSize: 11, letterSpacing: 1.5 },
  weekT: { color: C.text, fontFamily: F.body, fontSize: 14, lineHeight: 20 },
  weekP: { color: C.gold, fontFamily: F.semi, fontSize: 13, lineHeight: 19 },
  weekBtn: { backgroundColor: C.gold, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  weekBtnT: { color: '#1f1605', fontFamily: F.bold, fontSize: 14 },
  missed: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#2a1214', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, marginBottom: 8 },
  missedT: { flex: 1, color: '#ffb3b8', fontFamily: F.semi, fontSize: 12.5, lineHeight: 17 },
  once: { color: C.dim, fontFamily: F.semi, fontSize: 11.5, textAlign: 'center', marginTop: 4 },
  box: { borderWidth: 1, borderColor: C.goldDeep, borderRadius: 14, padding: 14, gap: 8, marginTop: 12, marginBottom: 4 },
  owned: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#1a1405' },
  ownedText: { color: C.gold, fontFamily: F.semi, fontSize: 13 },
  title: { color: C.gold, fontFamily: F.display, fontSize: 18, letterSpacing: 1 },
  kicker: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 2 },
  lead: { color: C.dim, fontFamily: F.body, fontSize: 12, lineHeight: 17 },
  nudgeWrap: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  nudgeBar: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%', maxWidth: 520, borderRadius: 14, borderWidth: 1, borderColor: '#5a4310', paddingHorizontal: 12, paddingVertical: 10 },
  nudgeBarT: { color: C.gold, fontFamily: F.bold, fontSize: 13 },
  nudgeBarS: { color: C.dim, fontFamily: F.body, fontSize: 11 },
  nudge: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.goldDeep, borderRadius: 12, padding: 12, marginBottom: 12 },
  nudgeTitle: { color: C.text, fontFamily: F.display, fontSize: 14, letterSpacing: 0.5 },
  nudgeSub: { color: C.dim, fontFamily: F.body, fontSize: 12, lineHeight: 16 },
  later: { color: C.faint, fontFamily: F.semi, fontSize: 12, textDecorationLine: 'underline' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  item: { color: C.text, fontFamily: F.body, fontSize: 13 },
  adBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: C.border, borderRadius: 8, paddingVertical: 10 },
  adText: { color: C.dim, fontFamily: F.semi, fontSize: 13 },
  adFree: { color: C.green, fontFamily: F.semi, fontSize: 12, textAlign: 'center' },
  restore: { color: C.faint, fontFamily: F.semi, fontSize: 12, textAlign: 'center', textDecorationLine: 'underline', marginTop: 2 },
  msg: { color: C.dim, fontFamily: F.semi, fontSize: 12, textAlign: 'center' },
  popular: { alignSelf: 'center', color: '#111', backgroundColor: C.gold, fontFamily: F.bold, fontSize: 10, letterSpacing: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden', marginBottom: -4 },
  ult: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#c86bff88', backgroundColor: '#1a1028', borderRadius: 12, padding: 12 },
  ultKicker: { color: '#c86bff', fontFamily: F.bold, fontSize: 10, letterSpacing: 1 },
  ultTitle: { color: C.text, fontFamily: F.display, fontSize: 15, marginTop: 1 },
  ultSub: { color: C.dim, fontFamily: F.body, fontSize: 11.5, marginTop: 1 },
  ultPrice: { color: '#e0aaff', fontFamily: F.display, fontSize: 16 },
  table: { borderWidth: 1, borderColor: C.border, borderRadius: 10, overflow: 'hidden' },
  tRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.border, paddingVertical: 7, paddingHorizontal: 8 },
  tHead: { borderTopWidth: 0, backgroundColor: '#00000055' },
  tHeadText: { color: C.dim, fontFamily: F.display, fontSize: 11, letterSpacing: 1, textAlign: 'center' },
  tCell: { flex: 1 },
  tLabel: { flex: 1.5, color: C.text, fontFamily: F.semi, fontSize: 12 },
  tFree: { color: C.dim, fontFamily: F.body, fontSize: 12, textAlign: 'center' },
  tPro: { color: C.gold, fontFamily: F.bold, fontSize: 12, textAlign: 'center' },
  mWrap: { flex: 1, backgroundColor: '#000000cc', justifyContent: 'center', paddingHorizontal: 16 },
  mBox: { borderWidth: 1, borderColor: C.gold + '66', borderRadius: 16, padding: 16, gap: 10 },
});

/** Maç sonunda nazik tam sürüm teklifi: birkaç reklamdan sonra bir kez; "Şimdi değil" uzun süre gizler. */
export function FullVersionNudge() {
  const premium = usePremium();
  const due = useUpsellDue();
  const price = usePremiumPrice();
  const [busy, setBusy] = useState(false);
  if (!MONETIZATION || !PURCHASES || premium || !due) return null;
  return (
    <LinearGradient colors={['#1d1606', '#0c0d10']} style={st.nudge}>
      <Icon name="crown" size={22} color={C.gold} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={st.nudgeTitle}>{L("Reklamsız oynamak ister misin?")}</Text>
        <Text style={st.nudgeSub}>{L("Tam Sürüm tek seferlik: reklamlar kalkar, ödüller anında gelir, 5 kariyer yuvası ve Altın Seri.")}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 }}>
          <Pressable
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              const r = await buyPremium();
              setBusy(false);
              if (r === 'ok') sfx('fanfare');
            }}
            style={({ pressed }) => [st.adBtn, { flex: 1, borderColor: C.gold, paddingVertical: 8 }, pressed && { opacity: 0.8 }, busy && { opacity: 0.5 }]}
          >
            <Text style={[st.adText, { color: C.gold }]}>{price ? L("Tam Sürüm · {0}", [price]) : L("Tam Sürüm")}</Text>
          </Pressable>
          <Pressable onPress={dismissUpsell} hitSlop={8}>
            <Text style={st.later}>{L("Şimdi değil")}</Text>
          </Pressable>
        </View>
      </View>
    </LinearGradient>
  );
}

/** Maç sonunda her maç çıkan teklif kartı (2. maçtan itibaren): sonuca göre metin; açık fırsat varsa sayaçlı fırsat kartı.
 *  "Şimdi değil" bir sonraki maçta gizler. Şampiyon Paketi olana Tam Paket şeridi çıkar. Pencere açmaz, devam etmeyi engellemez. */
export function PostFightPitch({ fights, win, peak = false, belt = false }: { fights: number; win: boolean; peak?: boolean; belt?: boolean }) {
  const owned = useOwned();
  const deal = useDeal();
  const dealPrice = usePrice(deal?.sku ?? DEAL_SKU);
  // Günlük teklif bütçesi (offerBudget.ts): günde en fazla 3; doruk anları (ünvan maçı, nakavtla yenilgi) önce gelir
  const [hidden, setHidden] = useState(() => {
    if (fights < 2 || fights < Number(getPref('yol_mac_sonu_gizle') || 0)) return true;
    return !offerAllowed(fights, peak);
  });
  useEffect(() => {
    if (hidden || !MONETIZATION || !PURCHASES || owned.has(ULTIMATE_SKU)) return;
    noteOfferShown(fights, peak);
    track('pitch_view', { sonuc: win ? 'G' : 'M', firsat: deal ? 1 : 0, doruk: peak ? 1 : 0, kemer: belt ? 1 : 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!MONETIZATION || !PURCHASES || hidden || owned.has(ULTIMATE_SKU)) return null;
  // Şampiyon Paketi olan oyuncuya kalan her şey için tek satırlık Tam Paket şeridi
  if (owned.has(PREMIUM_SKU)) return <View style={{ marginBottom: 12 }}><PackStrip /></View>;
  const later = () => {
    setPref('yol_mac_sonu_gizle', String(fights + 2));
    track('pitch_later');
    setHidden(true);
  };
  if (deal && dealPrice)
    return (
      <View style={{ gap: 6, marginBottom: 12 }}>
        <MissedLine />
        <DealCard deal={deal} compact />
        <Pressable onPress={later} hitSlop={8} style={{ alignSelf: 'center' }}>
          <Text style={st.later}>{L("Şimdi değil")}</Text>
        </Pressable>
      </View>
    );
  return (
    <LinearGradient colors={['#2a1d05', '#0c0d10']} style={[st.box, { marginTop: 0, marginBottom: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="crown" size={20} color={C.gold} />
        <Text style={[st.title, { fontSize: 15, flex: 1 }]}>{belt && win ? L("KEMERİNİ ŞAMPİYON GİBİ TAŞI") : win ? L("ZAFERİ ŞAMPİYON GİBİ YAŞA") : L("BİR SONRAKİ MAÇA GÜÇLÜ DÖN")}</Text>
      </View>
      <MissedLine />
      <Text style={st.lead}>
        {win
          ? L("Şampiyon Paketi: reklamsız oyun, bütün ödüller anında, 5 kariyer yuvası ve bütün efsaneler. Tek seferlik alım.")
          : L("Şampiyon Paketi ile ödüller reklam izlemeden anında gelir, kampa hızlı dönersin. Reklamsız oyun ve 5 kariyer yuvası da içinde.")}
      </Text>
      <BuyPremium />
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
        <FullPackLink kaynak={win ? 'mac_sonu_g' : 'mac_sonu_m'} />
        <Pressable onPress={later} hitSlop={8}>
          <Text style={st.later}>{L("Şimdi değil")}</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

/** Kaçırılanı gösteren satır: bugün izlenen ödüllü reklamlar Şampiyon Paketi'yle izlenmeden gelirdi. */
function MissedLine() {
  const n = adsWatchedToday();
  if (n < 1) return null;
  return (
    <View style={st.missed}>
      <Icon name="timer-sand" size={15} color="#ff8a91" />
      <Text style={st.missedT}>
        {L("Bugün {0} reklam izledin. Şampiyon Paketi'yle hiçbirini izlemeden bütün ödüller anında gelirdi.", [n])}
      </Text>
    </View>
  );
}

/** Haftalık özet (haftada bir, Şampiyon olmayana): bu hafta izlediği reklamlar ve kaçırdığı Arena biletleri. */
export function WeeklyChampSummary() {
  const due = useWeeklyDue();
  const prem = usePremium();
  if (!due || prem || !PURCHASES) return null;
  const w = weekSummary();
  return (
    <View style={st.week}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="calendar-week" size={16} color={C.gold} />
        <Text style={st.weekK}>{L("BU HAFTANIN ÖZETİ")}</Text>
        <View style={{ flex: 1 }} />
        <Pressable hitSlop={10} onPress={() => (track('haftalik_ozet', { sonuc: 'kapat' }), dismissWeekly())}>
          <Icon name="close" size={16} color={C.faint} />
        </Pressable>
      </View>
      <Text style={st.weekT}>
        {L("Son 7 günde {0} geçiş reklamı izledin ve {1} ödülü reklamla aldın.", [w.gecis, w.odullu])}
      </Text>
      <Text style={st.weekP}>{L("👑 Şampiyon olsaydın: hiç reklam yok, bütün ödüller anında, her gün +{0} Arena bileti (haftada {1}).", [2, 14])}</Text>
      <Pressable
        onPress={() => {
          track('haftalik_ozet', { sonuc: 'ac' });
          dismissWeekly();
          openShop('haftalik_ozet');
        }}
        style={({ pressed }) => [st.weekBtn, pressed && { opacity: 0.85 }]}
      >
        <Text style={st.weekBtnT}>{L("Şampiyon Paketi'ne bak")}</Text>
      </Pressable>
    </View>
  );
}

/** Ücretsiz ve Şampiyon karşılaştırması: oyunun tamamı ücretsiz kalır, paket rahatlık ve ekstralar getirir. */
export function PremiumCompare() {
  const rows: [string, string, string][] = [
    [L("Bütün oyun modları"), '✓', '✓'],
    [L("Geçiş reklamları"), L("Var"), L("Yok")],
    [L("Ödüllü teklifler"), L("Reklamla"), L("Anında")],
    [L("Kariyer yuvası"), '3', '5'],
    [L("Efsane Yolları"), LEGENDS_STORE ? L("Conor + ilk 2 bölümler") : L("Conor"), L("{0} efsanenin tamamı", [CORE_LEGEND_IDS.length])],
    [L("Sezon Kemeri ödülleri"), L("4 / ay"), L("10 / ay")],
    [L("Hayalî Maç Stüdyosu"), '—', '✓'],
    [L("Efsanelerim"), '1', '10'],
    [L("Tasarım: şort, kemer, saç rengi, dövme, afiş"), '—', '✓'],
    [L("Altın Seri ve Şampiyon çerçevesi"), '—', '✓'],
    [L("Günlük Arena bileti"), '5', '7'],
    [L("Oto kamp (kararlar kendiliğinden)"), '—', '✓'],
    [L("Şampiyon girişi (efekt ve 👑 bant)"), '—', '✓'],
    [L("Arena'da altın isim ve onay rozeti"), '—', '✓'],
    [L("Kafesgram onaylı hesap"), '—', '✓'],
    [L("Kayıptan sonra rövanş"), L("Reklamla"), L("Anında")],
  ];
  return (
    <View style={st.table}>
      <View style={[st.tRow, st.tHead]}>
        <Text style={[st.tCell, st.tLabel]} />
        <Text style={[st.tCell, st.tHeadText]}>{L("ÜCRETSİZ")}</Text>
        <Text style={[st.tCell, st.tHeadText, { color: C.gold }]}>👑 {L("ŞAMPİYON")}</Text>
      </View>
      {rows.map(([k, a, b]) => (
        <View key={k} style={st.tRow}>
          <Text style={[st.tCell, st.tLabel]}>{k}</Text>
          <Text style={[st.tCell, st.tFree]}>{a}</Text>
          <Text style={[st.tCell, st.tPro]}>{b}</Text>
        </View>
      ))}
    </View>
  );
}

/** Satın alma düğmesi + kısa sonuç mesajı (teklif kartları ve pencere için). */
export function BuyPremium() {
  const price = usePremiumPrice();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  return (
    <>
      <Button
        label={price ? L("Şampiyon ol · {0}", [price]) : L("Şampiyon ol")}
        icon="crown"
        tone="gold"
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          setMsg('');
          const r = await buyPremium();
          setBusy(false);
          if (r === 'ok') {
            sfx('fanfare');
            closeOffer();
          } else if (r === 'hata') setMsg(buyErrorText());
        }}
      />
      {price ? <Text style={st.once}>{L("Tek seferlik alım · abonelik yok · sonsuza dek senin")}</Text> : null}
      <PayNote />
      {msg ? <Text style={st.msg}>{msg}</Text> : null}
    </>
  );
}

const OFFER_TEXT: Record<OfferReason, () => [string, string]> = {
  reklam: () => [L("BUGÜN 3 REKLAM İZLEDİN"), L("Şampiyon Paketi ile bütün ödüller reklamsız ve anında gelir. Tek seferlik alım, abonelik yok.")],
  yuva: () => [L("BÜTÜN YUVALAR DOLU"), L("Şampiyon Paketi ile 5 kariyer yuvası: yeni bir hikâyeye başlamak için eskisini silmen gerekmez.")],
  kemer: () => [L("BİR ŞAMPİYONA YAKIŞIR PAKET"), L("Kemeri kazandın. Şampiyon Paketi ile oyunun bütün ekstralarını aç.")],
  yuva5: () => [L("5 KARİYER YUVASI"), L("Şampiyon Paketi ile aynı anda 5 kariyer: bir efsane yolu, bir antrenör kariyeri ve üç kendi hikâyen yan yana.")],
  reklam10: () => [L("{0} ÖDÜLLÜ REKLAM İZLEDİN", [rewardedCount()]), L("Şampiyon Paketi ile bundan sonra bütün ödüller anında gelir, tek bir reklam bile izlemeden. Tek seferlik alım.")],
  galibiyet10: () => [L("10 GALİBİYET!"), L("Kariyerin yükselişte. Şampiyon Paketi ile 5 kariyer yuvası, bütün efsaneler ve reklamsız oyun.")],
  ucc: () => [L("UCC'YE HOŞ GELDİN"), L("En büyük sahnedesin. Şampiyon Paketi ile bu yolculuğu reklamsız ve bütün ekstralarla yaşa.")],
  emeklilik: () => [L("BİR EFSANE DOĞDU"), L("Kariyerin bitti ama hikâyen bitmek zorunda değil: Şampiyon Paketi ile 10 Efsanem yuvası, Hayalî Maç Stüdyosu ve 5 kariyer yuvası.")],
  ligKemer: () => [L("İKİ SPORDA ŞAMPİYON"), L("Başka bir ringde de kemer senin. Şampiyon Paketi ile 5 kariyer yuvası, bütün efsaneler ve reklamsız oyun.")],
  genclik: () => [L("GENÇLİKTEN KAFESE"), L("Bir efsanenin ilk yılları geride kaldı. Şampiyon Paketi ile bu kariyeri reklamsız yaşa; 5 yuvayla başka hikâyeler de başlat.")],
  seri7: () => [L("7 GÜNLÜK SERİ!"), L("Her gün buradasın. Şampiyon Paketi ile sandık ve bütün ödüller reklam izlemeden, anında ikiye katlanır.")],
  ilkKO: () => [L("İLK NAKAVTIN!"), L("Kafesi salladın. Şampiyon Paketi ile bu kariyeri reklamsız yaşa, ödüller anında gelsin, 5 yuvada yeni hikâyeler başlat.")],
  seri3: () => [L("3 MAÇLIK GALİBİYET SERİSİ"), L("Durdurulamıyorsun. Şampiyon Paketi ile seriyi reklam arası vermeden sürdür.")],
  galibiyet5: () => [L("5 PROFESYONEL GALİBİYET"), L("Artık adın konuşuluyor. Şampiyon Paketi ile reklamsız oyun, anında ödüller ve 5 kariyer yuvası.")],
  efsane: () => [L("BÜTÜN EFSANE YOLLARI"), L("Şampiyon Paketi ile {0} efsanenin kariyerinin tamamı açılır: her birinin büyük maçlarını yeniden yaz.", [CORE_LEGEND_IDS.length])],
  studyo: () => [L("HAYALÎ MAÇ STÜDYOSU"), L("İstediğin iki dövüşçüyü kafese koy, maçı izle. Şampiyon Paketi ile açılır, 10 Efsanem yuvasıyla birlikte.")],
  tasarim: () => [L("DÖVÜŞÇÜNÜ TASARLA"), L("Şort, kemer, saç rengi, dövme ve maç afişi: Şampiyon Paketi ile dövüşçün tamamen senin olur.")],
  analiz: () => [L("MAÇ ANALİZİ"), L("Her Arena maçından sonra raunt raunt analiz: rakibin hangi taktiği seçtiği, hangi hamlenin onu yeneceği ve maçın kilit anları. Bütün Şampiyon Paketi ayrıcalıklarıyla birlikte, tek seferlik alım.")],
  analist: () => [L("PİYASA ANALİSTİ"), L("Gelecek haftanın büyük piyasa hareketlerini önceden gör, yatırımlarını ona göre yap. Bütün Şampiyon Paketi ayrıcalıklarıyla birlikte, tek seferlik alım.")],
  onayli: () => [L("ŞAMPİYON ROZETİ"), L("Sosyal medyada isminin yanında altın Şampiyon rozeti, premium fotoğraf filtreleri ve bütün Şampiyon Paketi ayrıcalıkları. Tek seferlik alım.")],
  reklamsiz: () => [L("REKLAMSIZ OYUN"), L("Geçiş reklamları kalkar, bütün ödüller reklam izlemeden anında gelir. Tek seferlik alım, abonelik yok.")],
  sezon: () => [L("SEZON BİTMEK ÜZERE"), L("Şampiyon sırasındaki ödüller sezonla birlikte kaybolacak. Şampiyon Paketi ile hepsini şimdi al.")],
};

/** Geçiş reklamı kapanınca: ekranın altında küçük, kapatılabilir not (günde en fazla bir kez). */
export function PremiumNudge() {
  const show = useNudge();
  const premium = usePremium();
  const ins = useSafeAreaInsets();
  if (!show || premium || !MONETIZATION || !PURCHASES) return null;
  return (
    <View pointerEvents="box-none" style={[st.nudgeWrap, { bottom: 86 + ins.bottom }]}>
      <LinearGradient colors={['#2a1d05', '#14100a']} style={st.nudgeBar}>
        <Icon name="crown" size={18} color={C.gold} />
        <Pressable onPress={() => openOffer('reklam', true)} style={{ flex: 1 }}>
          <Text style={st.nudgeBarT}>{L("Reklamsız oyna · Şampiyon Paketi")}</Text>
          <Text style={st.nudgeBarS}>{L("Geçiş reklamı yok, ödüller anında")}</Text>
        </Pressable>
        <Pressable onPress={closeNudge} hitSlop={10}>
          <Icon name="close" size={18} color={C.faint} />
        </Pressable>
      </LinearGradient>
    </View>
  );
}

/** Uygulama kökünde: teklif penceresi (reklam yorgunluğu anı). */
export function PremiumOfferModal() {
  const reason = useOffer();
  const premium = usePremium();
  if (!reason || premium || !MONETIZATION || !PURCHASES) return null;
  const [title, text] = OFFER_TEXT[reason]();
  // Satın almadan kapatma: bir sonraki oturumda tek seferlik indirim hakkı (exitOffer.ts)
  const dismiss = () => {
    noteOfferDismissed();
    closeOffer();
  };
  return (
    <Modal transparent animationType="fade" onRequestClose={dismiss}>
      <View style={st.mWrap}>
        <LinearGradient colors={['#2a1d05', '#0c0d10']} style={st.mBox}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="crown" size={22} color={C.gold} />
            <Text style={[st.title, { flex: 1 }]}>{title}</Text>
            <Pressable onPress={dismiss} hitSlop={10}>
              <Icon name="close" size={20} color={C.faint} />
            </Pressable>
          </View>
          <Text style={st.lead}>{text}</Text>
          <PremiumCompare />
          <BuyPremium />
          <FullPackLink kaynak={`teklif_${reason}`} />
          <Pressable onPress={dismiss} hitSlop={8} style={{ alignSelf: 'center' }}>
            <Text style={st.later}>{L("Şimdi değil")}</Text>
          </Pressable>
        </LinearGradient>
      </View>
      <ShopModal nested />
    </Modal>
  );
}

/** Çıkış teklifi: teklif penceresini kapatan oyuncuya sonraki oturumda 24 saatlik %30 indirim (ömür boyu bir kez). */
export function ExitOfferModal() {
  const open = useExitOpen();
  const premium = usePremium();
  const price = usePrice(EXIT_SKU);
  useEffect(() => {
    if (MONETIZATION && PURCHASES) maybeShowExit(!!price);
  }, [price]);
  if (!open || premium || !price || !exitEnds() || !MONETIZATION || !PURCHASES) return null;
  return <ExitOfferBox price={price} />;
}

function ExitOfferBox({ price }: { price: string }) {
  const full = usePremiumPrice();
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const ends = exitEnds(now) ?? now;
  return (
    <Modal transparent animationType="fade" onRequestClose={closeExit}>
      <View style={st.mWrap}>
        <LinearGradient colors={['#3a0d12', '#0c0d10']} style={st.mBox}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="tag" size={22} color={C.gold} />
            <Text style={[st.title, { flex: 1 }]}>{L("SANA ÖZEL %30 İNDİRİM")}</Text>
            <Pressable onPress={closeExit} hitSlop={10}>
              <Icon name="close" size={20} color={C.faint} />
            </Pressable>
          </View>
          <Text style={st.lead}>{L("Şampiyon Paketi yalnızca bir kez, 24 saatliğine indirimli. Süre bitince bu fiyat bir daha gelmez.")}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 10 }}>
            {full ? <Text style={[st.lead, { textDecorationLine: 'line-through', color: C.faint }]}>{full}</Text> : null}
            <Text style={[st.title, { fontSize: 26, color: C.gold }]}>{price}</Text>
          </View>
          <Text style={[st.later, { textAlign: 'center' }]}>{L("Kalan süre: {0}", [fmtLeft(ends - now)])}</Text>
          <PremiumCompare />
          <Button
            label={L("İndirimle al · {0}", [price])}
            icon="crown"
            tone="gold"
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              setMsg('');
              const r = await buy(EXIT_SKU);
              setBusy(false);
              if (r === 'ok') {
                sfx('fanfare');
                closeExit();
              } else if (r === 'hata') setMsg(buyErrorText());
            }}
          />
          {msg ? <Text style={st.msg}>{msg}</Text> : null}
          <Pressable onPress={closeExit} hitSlop={8} style={{ alignSelf: 'center' }}>
            <Text style={st.later}>{L("Şimdi değil")}</Text>
          </Pressable>
        </LinearGradient>
      </View>
    </Modal>
  );
}

/** Menüde: bütün yuvalar doluyken 5 yuva teklifi (kapatılırsa 2 hafta görünmez). */
export function SlotsFullOffer() {
  const premium = usePremium();
  const [gone, setGone] = useState(() => Date.now() - Number(getPref('yol_teklif_yuva') || 0) < 14 * 24 * 3600 * 1000);
  if (premium || gone || !MONETIZATION || !PURCHASES) return null;
  const [title, text] = OFFER_TEXT.yuva();
  return (
    <LinearGradient colors={['#1d1606', '#0c0d10']} style={[st.nudge, { flexDirection: 'column', alignItems: 'stretch' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="crown" size={20} color={C.gold} />
        <Text style={[st.nudgeTitle, { flex: 1 }]}>{title}</Text>
        <Pressable
          onPress={() => {
            setPref('yol_teklif_yuva', String(Date.now()));
            setGone(true);
          }}
          hitSlop={10}
        >
          <Icon name="close" size={18} color={C.faint} />
        </Pressable>
      </View>
      <Text style={st.nudgeSub}>{text}</Text>
      <BuyPremium />
    </LinearGradient>
  );
}

/** İlk UCC kemeri kutlamasında bir kez: şampiyonun en mutlu anında, ısrarsız. */
export function BeltOffer() {
  const premium = usePremium();
  const [show] = useState(() => getPref('yol_teklif_kemer') !== '1');
  const dealReady = !!usePrice(DEAL_SKU);
  useEffect(() => {
    if (show) setPref('yol_teklif_kemer', '1');
  }, [show]);
  // İlk kemerden sonra 24 saatlik Şampiyon Fırsatı (Hoş Geldin bittiyse; fırsat ürünü mağazada varsa)
  useEffect(() => {
    if (show) maybeStartBeltDeal(dealReady);
  }, [show, dealReady]);
  if (premium || !show || !MONETIZATION || !PURCHASES) return null;
  const [title, text] = OFFER_TEXT.kemer();
  return (
    <LinearGradient colors={['#2a1d05', '#0c0d10']} style={[st.box, { marginTop: 4 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="crown" size={20} color={C.gold} />
        <Text style={[st.title, { fontSize: 15 }]}>{title}</Text>
      </View>
      <Text style={st.lead}>{text}</Text>
      <PremiumCompare />
      <BuyPremium />
      <FullPackLink kaynak="kemer" />
    </LinearGradient>
  );
}
