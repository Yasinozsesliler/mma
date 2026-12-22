// An Paketleri arayüzü: kariyerin büyük anlarında bir kez çıkan duyuru, kariyer ekranındaki geri sayımlı kart ve
// satın almadan sonra ödülün verilmesi. Ürün mağazada bulunmazsa (fiyat yoksa) hiç görünmez.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, G } from 'react-native-svg';
import { track } from '../analytics';
import { sfx } from '../audio';
import { money } from '../engine/career';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { buy, buyErrorText, currentDeal, firstBloodEnds, fmtLeft, grantMoment, markMomentGranted, markMomentSeen, maybeStartMoment, momentDef, momentOpen, momentsDue, priceOf, PURCHASES, openShop, startWelcomeAfterPurchase, useMomentState, useNow, useOwned, usePrice } from '../monetization';
import { MOMENT_SKUS, type MomentId, DEAL_SKU, ULTIMATE_SKU } from '../monetization/skus';
import { Icon, type IconName } from './components';
import type { Act } from './GameScreens';
import { DEFAULT_LOOK } from './FighterAvatar';
import { Figure, HIP_H, POSES } from './rig';
import { BigBuy, Items } from './ShopSheet';
import { C, F, R } from './theme';

type Look = {
  /** Kartın zemin geçişi ve vurgu rengi */
  bg: [string, string];
  vurgu: string;
  ikon: IconName;
  kicker: () => string;
  ad: () => string;
  /** Duyurudaki giriş cümlesi */
  giris: () => string;
  /** Kısa kartta tek satır */
  kisa: () => string;
  /** Para dışındaki an ödülü */
  odul: () => string;
  /** Takımın adı */
  takim: () => string;
};

/** İhtiyaç anında açılan paketin başlık ve girişi (kemer maçı öncesi, uzun sakatlık). */
const NEED: Partial<Record<MomentId | 'revans', { kicker: () => string; giris: () => string; kisa: () => string }>> = {
  kemer: { kicker: () => L("🏆 KEMER MAÇI YAKLAŞIYOR"), giris: () => L("Kariyerinin en büyük gecesi geliyor. Şampiyon gibi hazırlan:"), kisa: () => L("Kemer maçına hazırlık: para, efsane Altın Kemer takımı ve popülerlik.") },
  revans: { kicker: () => L("🔥 RÖVANŞ KAMPI"), giris: () => L("Bu yenilgi hikâyenin sonu değil. Rövanşa hazırlan:"), kisa: () => L("Rövanş kampı: para, Küllerinden takımı ve popülerlik.") },
  geriDonus: { kicker: () => L("🩹 SAKATLIKTAN GÜÇLÜ DÖN"), giris: () => L("Sakatlık seni durduramaz. Kafese daha güçlü dön:"), kisa: () => L("Sakatlık dönüşü: para, Küllerinden takımı ve popülerlik.") },
};

const LOOKS: Record<MomentId, Look> = {
  kemer: {
    bg: ['#3a2a05', '#0d0a04'],
    vurgu: '#f2c14e',
    ikon: 'trophy',
    kicker: () => L("🏆 İLK KEMERİN"),
    ad: () => L("İLK KEMER PAKETİ"),
    giris: () => L("Şampiyon oldun! Bu anı kariyerine kazı:"),
    kisa: () => L("Para, efsane Altın Kemer takımı ve popülerlik."),
    odul: () => L("Popülerlik +3: şampiyon olarak herkes seni konuşuyor"),
    takim: () => L("Yalnız bu pakette: İlk Kemer şortu ve eldiveni (efsane)"),
  },
  buyukLig: {
    bg: ['#0b1f4a', '#060a14'],
    vurgu: '#7fb2ff',
    ikon: 'stadium',
    kicker: () => L("🏟️ BÜYÜK SAHNEDESİN"),
    ad: () => L("BÜYÜK LİG PAKETİ"),
    giris: () => L("Büyük organizasyona yükseldin. Sahneye yakışır bir giriş yap:"),
    kisa: () => L("Para, Büyük Sahne takımı ve 20.000 takipçi."),
    odul: () => L("20.000 yeni takipçi"),
    takim: () => L("Yalnız bu pakette: Büyük Sahne şortu ve eldiveni"),
  },
  memleket: {
    bg: ['#4a0a0e', '#120607'],
    vurgu: '#ff5964',
    ikon: 'home-heart',
    kicker: () => L("🏠 MEMLEKET GECESİ"),
    ad: () => L("MEMLEKET PAKETİ"),
    giris: () => L("Sıradaki maçın memleketinde. Tribünler senin için dolacak:"),
    kisa: () => L("Para, Memleket takımı ve popülerlik."),
    odul: () => L("Popülerlik +2: memleketin arkanda"),
    takim: () => L("Yalnız bu pakette: Memleket şortu ve eldiveni"),
  },
  milli: {
    bg: ['#4a0612', '#0f0506'],
    vurgu: '#ff4d6a',
    ikon: 'flag',
    kicker: () => L("🌍 MİLLİ TAKIM"),
    ad: () => L("MİLLİ FORMA PAKETİ"),
    giris: () => L("Ülkeler Kupası'nda bayrağı sen taşıyorsun. Formanı giy:"),
    kisa: () => L("Para, Milli Forma takımı ve 10.000 takipçi."),
    odul: () => L("10.000 yeni takipçi"),
    takim: () => L("Yalnız bu pakette: Milli Forma şortu ve eldiveni"),
  },
  geriDonus: {
    bg: ['#3d1a05', '#0e0805'],
    vurgu: '#ff8a2a',
    ikon: 'fire',
    kicker: () => L("🔥 GERİ DÖNÜŞ ZAMANI"),
    ad: () => L("GERİ DÖNÜŞ PAKETİ"),
    giris: () => L("İki yenilgi seni bitirmez. Küllerinden doğ:"),
    kisa: () => L("Para, Küllerinden takımı ve popülerlik."),
    odul: () => L("Popülerlik +1: taraftar geri dönüş hikâyesini sever"),
    takim: () => L("Yalnız bu pakette: Küllerinden şortu ve eldiveni"),
  },
  podcast: {
    bg: ['#2a0b40', '#0b0610'],
    vurgu: '#c58bff',
    ikon: 'microphone',
    kicker: () => L("🎙️ YAYINDASIN"),
    ad: () => L("STÜDYO PAKETİ"),
    giris: () => L("Podcast'in açıldı. Stüdyonu profesyonelleştir:"),
    kisa: () => L("Para, Stüdyo takımı ve 5.000 dinleyici."),
    odul: () => L("Podcast'ine 5.000 yeni dinleyici"),
    takim: () => L("Yalnız bu pakette: Stüdyo şortu ve eldiveni"),
  },
  yildonumu: {
    bg: ['#063028', '#040c0a'],
    vurgu: '#f2c14e',
    ikon: 'cake-variant',
    kicker: () => L("🎂 KARİYERİNDE 1. YIL"),
    ad: () => L("YILDÖNÜMÜ PAKETİ"),
    giris: () => L("Kafeste bir yılı geride bıraktın. Kutlamaya değer:"),
    kisa: () => L("Para, 1. Yıl takımı ve popülerlik."),
    odul: () => L("Popülerlik +2"),
    takim: () => L("Yalnız bu pakette: 1. Yıl şortu ve eldiveni"),
  },
};

const items = (id: MomentId): [IconName, string][] => [
  ['cash-multiple', L("{0} oyun parası", [money(momentDef(id).para)])],
  ['tshirt-crew', LOOKS[id].takim()],
  [LOOKS[id].ikon, LOOKS[id].odul()],
];

function claim(id: MomentId, act: Act) {
  if (!markMomentGranted(id)) return;
  act((x) => {
    grantMoment(x, id);
    x.haberler.unshift(L("🎁 {0}: {1} hesabına geçti, takımın dolabında.", [LOOKS[id].ad(), money(momentDef(id).para)]));
  });
  sfx('cash');
}

/** Bekleyen ya da başka ekranda tamamlanan alımlar: kariyer ekranında ödül bir kez verilir. */
export function MomentGrant({ act }: { act: Act }) {
  const owned = useOwned();
  useMomentState();
  const due = momentsDue();
  const key = due.join(',');
  useEffect(() => {
    due.forEach((id) => claim(id, act));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, owned, act]);
  return null;
}

function KitFigure({ s, id, size = 96 }: { s: GameState; id: MomentId; size?: number }) {
  const r = momentDef(id).renk;
  return (
    <Svg width={size} height={size * 1.25} viewBox="0 0 100 125">
      <Ellipse cx={50} cy={118} rx={22} ry={4} fill="#000" opacity={0.4} />
      <G transform={`translate(50 ${118 - HIP_H * 1.1}) scale(1.1 1.1)`}>
        <Figure p={POSES.stance} look={s.fighter.gorunum ?? DEFAULT_LOOK} kit={{ shorts: r.sort, trim: r.serit, glove: r.eldiven, gloveTrim: r.sort, desen: r.desen, desenRenk: r.serit }} />
      </G>
    </Svg>
  );
}

/** Web önizlemesi (ekran görüntüsü için): ?anpaket=<id> */
const previewId = (): MomentId | null => {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return null;
  const v = new URLSearchParams(location.search).get('anpaket');
  return v && v in LOOKS ? (v as MomentId) : null;
};

function Card({ s, id, ends, now, price, compact, busy, msg, onBuy, ihtiyac, fullPrice, onUpsell }: { s: GameState; id: MomentId; ends: number; now: number; price: string; compact?: boolean; busy: boolean; msg: string; onBuy: () => void; ihtiyac?: boolean; fullPrice?: string | null; onUpsell?: () => void }) {
  const need = id === 'geriDonus' && !s.sakatliklar.some((i) => i.hafta >= 3) ? NEED.revans : NEED[id];
  const lk = ihtiyac && need ? { ...LOOKS[id], ...need } : LOOKS[id];
  return (
    <LinearGradient colors={lk.bg} style={[mp.card, { borderColor: lk.vurgu }, compact && { padding: 12 }]}>
      <View style={mp.top}>
        <Text style={[mp.kicker, { color: lk.vurgu }]}>{lk.kicker()}</Text>
        <View style={[mp.timer, { backgroundColor: lk.vurgu }]}>
          <Icon name="timer-sand" size={13} color="#111" />
          <Text style={mp.timerT}>{fmtLeft(ends - now)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={mp.title}>{lk.ad()}</Text>
          <Text style={mp.lead}>{compact ? lk.kisa() : lk.giris()}</Text>
        </View>
        <KitFigure s={s} id={id} size={compact ? 64 : 96} />
      </View>
      {!compact ? <Items items={items(id)} /> : null}
      <View style={{ marginTop: 12 }}>
        <BigBuy label={L("{0} · {1}", [lk.ad(), price])} sub={L("Tek seferlik alım · yalnızca 48 saat")} tone={id === 'kemer' || id === 'yildonumu' ? 'gold' : 'red'} busy={busy} onPress={onBuy} />
      </View>
      {msg ? <Text style={mp.msg}>{msg}</Text> : null}
      {!compact && fullPrice ? (
        <Pressable onPress={onUpsell} hitSlop={6} style={({ pressed }) => [mp.upsell, pressed && { opacity: 0.8 }]}>
          <Icon name="crown" size={16} color="#f3cf6b" />
          <Text style={mp.upsellT}>{L("Ya da her şeyi tek seferde al: Tam Paket · {0}", [fullPrice])}</Text>
          <Text style={mp.upsellS}>{L("Bütün modlar, bütün paketler ve bu takım dahil")}</Text>
        </Pressable>
      ) : null}
    </LinearGradient>
  );
}

/** Geri sayımlı teklif kartı. compact: kariyer ekranında kısa hali. */
export function MomentCard({ s, act, compact, onBought, onLeave }: { s: GameState; act: Act; compact?: boolean; onBought?: () => void; onLeave?: () => void }) {
  const now = useNow(1000);
  useMomentState();
  const owned = useOwned();
  const open = momentOpen(now);
  const pv = previewId();
  const id = open?.id ?? pv;
  const realPrice = usePrice(id ? MOMENT_SKUS[id] : '');
  const price = realPrice ?? (pv ? (pv === 'kemer' ? '$2.99' : pv === 'buyukLig' || pv === 'yildonumu' ? '$1.99' : '$0.99') : null);
  const ultPrice = usePrice(ULTIMATE_SKU);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (!id || !price || owned.has(MOMENT_SKUS[id])) return null;
  const ends = open?.ends ?? now + 47 * 3600 * 1000 + 59 * 60 * 1000;
  const go = async () => {
    if (busy || pv) return;
    setBusy(true);
    setMsg('');
    const r = await buy(MOMENT_SKUS[id]);
    setBusy(false);
    if (r === 'ok') {
      claim(id, act);
      // Ödemeye hazır oyuncuya Tam Paket fırsatı hemen açılır (3. maçı beklemeden)
      startWelcomeAfterPurchase(!!priceOf(DEAL_SKU), 'anpaket');
      onBought?.();
    } else if (r === 'hata') setMsg(buyErrorText());
  };
  const full = !!pv && typeof location !== 'undefined' && location.search.includes('tam');
  return <Card s={s} id={id} ends={ends} now={now} price={price} compact={compact && !full} busy={busy} msg={msg} onBuy={go} ihtiyac={open?.ihtiyac} fullPrice={owned.has(ULTIMATE_SKU) ? null : ultPrice} onUpsell={() => {
    onLeave?.();
    track('an_paket_tampaket', { paket: id });
    setTimeout(() => openShop('anpaket'), onLeave ? 350 : 0);
  }} />;
}

/**
 * Kariyer anı geldiyse pencereyi açar ve duyuruyu bir kez gösterir (başka süreli fırsat açıksa açılmaz).
 * Maç sonrası ekranında ve kariyer ekranında durur; ikisi aynı anda açık olmaz.
 */
export function MomentPopup({ s, act }: { s: GameState; act: Act }) {
  useMomentState();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!PURCHASES) return;
    maybeStartMoment(s, (sku) => !!priceOf(sku), !!currentDeal() || !!firstBloodEnds());
    const o = momentOpen();
    if (o && !o.seen) {
      const t = setTimeout(() => {
        markMomentSeen();
        setOpen(true);
      }, 900);
      return () => clearTimeout(t);
    }
    // Kariyer anı değişince yeniden bakılır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.gecmis.length, s.stage, s.kemerler?.length, !!s.uluslar?.aktif, !!s.derin?.podcast, !!s.pending?.rakip?.memleket, !!s.pending?.rakip?.champion, !!s.pending?.secenekler?.some((o) => o?.champion), s.sakatliklar.some((i) => i.hafta >= 3), Math.floor(s.hafta / 4)]);
  if (!open || !momentOpen()) return null;
  const close = () => setOpen(false);
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={mp.wrap}>
        <View>
          <MomentCard s={s} act={act} onBought={close} onLeave={close} />
          <Pressable onPress={close} hitSlop={10} style={{ alignSelf: 'center', marginTop: 12 }}>
            <Text style={mp.later}>{L("Şimdi değil")}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const mp = StyleSheet.create({
  upsell: { marginTop: 10, borderWidth: 1, borderColor: '#f3cf6b55', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center', gap: 2, backgroundColor: '#00000040' },
  upsellT: { color: '#f3cf6b', fontFamily: F.bold, fontSize: 13, textAlign: 'center' },
  upsellS: { color: '#cfc6b0', fontFamily: F.semi, fontSize: 11, textAlign: 'center' },
  wrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', paddingHorizontal: 14 },
  card: { borderRadius: R, borderWidth: 1, padding: 16, marginBottom: 12, gap: 8 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { fontFamily: F.display, fontSize: 12, letterSpacing: 1.5 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  timerT: { color: '#111', fontFamily: F.bold, fontSize: 12 },
  title: { color: '#fff', fontFamily: F.display, fontSize: 26, letterSpacing: 0.5, transform: [{ skewX: '-8deg' }] },
  lead: { color: C.dim, fontFamily: F.body, fontSize: 13, lineHeight: 18 },
  msg: { color: C.red, fontFamily: F.semi, fontSize: 12.5, textAlign: 'center', marginTop: 6 },
  later: { color: C.dim, fontFamily: F.semi, fontSize: 14 },
});
