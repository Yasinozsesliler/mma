// Telefon: dövüşçünün cebindeki akıllı telefon. Ana ekran, uygulama ikonları, Mesajlar (yakın çevre),
// Takvim, Cüzdan, Gazete ve Ayarlar (telefon modelleri, duvar kâğıdı). Diğer ikonlar oyundaki bölümleri açar.
import { type FanArtStyle } from '../engine/extraEvents';
import { FighterAvatar } from './FighterAvatar';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { campWeekIdx } from '../engine/campBiz';
import { readDm, answerDm, dmExpired, type DmMsg } from '../engine/dm';
import { weeklyBusinessIncome } from '../engine/economy';
import { featureOpen, seeFeature, type Feature } from '../engine/onboarding';
import { money, pickOpponent } from '../engine/career';
import { canHaggle, haggle, haggleChance, OFFER_KIND, offerKind, offerPurse, type Haggle } from '../engine/fightOffer';
import { moneyline } from '../engine/fightPrep';
import { simulatePlan } from '../engine/fightSim';
import { fatigueLabel } from '../engine/fatigue';
import { HABITS } from '../engine/habits';
import { awaitingReply, canWatchClip, clipList, clipsWatched, CLIPS, gameYear, konumDue, ownsPhone, personalMsgs, personalUnread, phoneAlerts, PHONE_MODELS, phoneModel, pickPhone, publicMoney, reportLocation, setWallpaper, socialUnread, WALLPAPERS, watchClip, watchStats, weighLimit, weeksToWeighIn, weightCurve, type PhoneModel } from '../engine/phone';
import type { GameState, Phase } from '../engine/types';
import { currentNews } from '../engine/worldNews';
import { L, LOC } from '../i18n';
import { usePremium } from '../monetization';
import { NewsPaper } from './CareerDashboard';
import { PhoneApp } from './PhoneApps';
import { ShopPhoneApp, SHOP_APPS } from './PhoneShop';
import type { ShopTab } from './ShopBody';
import { usePhoneRequest } from './phoneBus';
import { ShopModal } from './ShopSheet';
import { afterDmAnswer } from './OfferTriggers';
import { Icon, type IconName, upName } from './components';
import type { Act } from './GameScreens';
import { IgAvatar } from './SocialDm';
import { F } from './theme';

export type PhoneView = null | `app:${Phase}` | `shop:${ShopTab}` | 'mesaj' | 'takvim' | 'cuzdan' | 'gazete' | 'ayarlar' | 'menajer' | 'tarti' | 'klip' | 'bahis' | 'saat' | 'galeri' | 'konum' | `chat:${string}`;
type View_ = PhoneView;

interface AppDef {
  id: string;
  ad: () => string;
  icon: IconName;
  renk: [string, string];
  /** İç uygulama mı, oyundaki bir bölümü mü açar */
  ic?: View_;
  phase?: Phase;
  feature?: Feature;
  badge?: (s: GameState) => number;
  show?: (s: GameState) => boolean;
  /** Alışveriş uygulaması: kampta ve rakip seçerken gizlenir */
  shop?: boolean;
}

const APPS: AppDef[] = [
  { id: 'mesaj', ad: () => L("Mesajlar"), icon: 'message-text', renk: ['#36d17a', '#12a454'], ic: 'mesaj', badge: personalUnread },
  { id: 'gram', ad: () => L("Kafesgram"), icon: 'instagram', renk: ['#ff7a59', '#a03ad6'], phase: 'sosyal', badge: socialUnread },
  { id: 'gazete', ad: () => L("Gazete"), icon: 'newspaper-variant', renk: ['#3a3226', '#16120c'], ic: 'gazete' },
  { id: 'takvim', ad: () => L("Takvim"), icon: 'calendar-month', renk: ['#ff5a5f', '#b3172c'], ic: 'takvim' },
  { id: 'menajer', ad: () => L("Menajer"), icon: 'briefcase-account', renk: ['#4a5d86', '#1b2438'], ic: 'menajer', show: (s) => !!s.pending.secenekler?.length && s.phase === 'rakipSecimi', badge: (s) => s.pending.secenekler?.length ?? 0 },
  { id: 'tarti', ad: () => L("Tartı"), icon: 'scale-bathroom', renk: ['#30b0c7', '#1a6e80'], ic: 'tarti', show: (s) => !!s.pending.kamp && s.phase === 'kamp' },
  { id: 'klip', ad: () => L("Klipler"), icon: 'play-box-multiple', renk: ['#ff2d55', '#a3133a'], ic: 'klip', show: (s) => !!s.pending.kamp && !!s.pending.rakip && s.phase === 'kamp', badge: (s) => (canWatchClip(s) ? 1 : 0) },
  { id: 'bahis', ad: () => L("Oranlar"), icon: 'cash-multiple', renk: ['#34c759', '#1c7c3a'], ic: 'bahis', show: (s) => !!s.pending.kamp && !!s.pending.rakip && s.phase === 'kamp' },
  { id: 'saat', ad: () => L("Sağlık"), icon: 'watch-variant', renk: ['#5e5ce6', '#2c2a8a'], ic: 'saat' },
  { id: 'konum', ad: () => L("Konum"), icon: 'map-marker-check', renk: ['#ff9f0a', '#b8650a'], ic: 'konum', show: (s) => s.stage !== 'amator', badge: (s) => (konumDue(s) ? 1 : 0) },
  { id: 'galeri', ad: () => L("Galeri"), icon: 'image-multiple', renk: ['#ffd25a', '#ff6a9a'], ic: 'galeri' },
  { id: 'cuzdan', ad: () => L("Cüzdan"), icon: 'wallet', renk: ['#2a2e35', '#0b0c0e'], ic: 'cuzdan' },
  // Mağaza artık telefonda: her bölüm ayrı bir uygulama (Sepet, Ekipman, Yaşam, Emlak, Arabalar, Deneyim, Yatırım, Hayvan, Tatil)
  ...SHOP_APPS.map((a): AppDef => ({ id: `shop_${a.id}`, ad: a.ad, icon: a.icon, renk: a.renk, ic: `shop:${a.id}`, feature: a.feature, shop: true })),
  { id: 'gece', ad: () => L("Gece"), icon: 'glass-cocktail', renk: ['#ff4f9a', '#8e1f63'], phase: 'gece', feature: 'gece' },
  { id: 'evim', ad: () => L("Evim"), icon: 'home-heart', renk: ['#25c2a0', '#0e7f6b'], phase: 'evim', feature: 'evim' },
  { id: 'pasaport', ad: () => L("Pasaport"), icon: 'passport', renk: ['#c2475a', '#6e1827'], phase: 'pasaport', feature: 'harita' },
  { id: 'luks', ad: () => L("Müzayede"), icon: 'diamond-stone', renk: ['#c86bff', '#6b2bb3'], phase: 'luks', feature: 'luks' },
  { id: 'album', ad: () => L("Albüm"), icon: 'cards', renk: ['#ffd25a', '#ff6a9a'], phase: 'album', feature: 'album' },
  { id: 'basarim', ad: () => L("Başarımlar"), icon: 'medal', renk: ['#f7d57a', '#c8902e'], phase: 'basarimlar', feature: 'basarim' },
  { id: 'ayarlar', ad: () => L("Ayarlar"), icon: 'cog', renk: ['#9aa1aa', '#5d636b'], ic: 'ayarlar' },
];
const DOCK = ['mesaj', 'gram', 'gazete', 'takvim'];

const clock = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function PhoneSheet({ s, act, open, onClose, start }: { s: GameState; act: Act; open: boolean; onClose: () => void; start?: View_ }) {
  const premium = usePremium();
  const { width, height } = useWindowDimensions();
  const [view, setView] = useState<View_>(start ?? null);
  const [stack, setStack] = useState<View_[]>([]);
  const [time, setTime] = useState(clock);
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setTime(clock()), 15000);
    return () => clearInterval(t);
  }, [open]);
  const reset = () => {
    setView(start ?? null);
    setStack([]);
    setTime(clock());
  };

  const inCamp = s.phase === 'kamp';
  const model = phoneModel(s, premium);
  const wall = WALLPAPERS[s.telefon?.duvar ?? 0] ?? WALLPAPERS[0];
  const W = Math.min(width - 20, 400);
  const H = Math.min(height - 36, 840);

  const go = (v: View_) => {
    setStack((st) => [...st, view]);
    setView(v);
  };
  const back = () => {
    if (stack.length) {
      setView(stack[stack.length - 1]);
      setStack((st) => st.slice(0, -1));
    } else if (view) setView(null);
    else onClose();
  };
  const home = () => {
    setStack([]);
    setView(null);
  };
  const launch = (a: AppDef) => {
    const f = a.feature;
    if (f) act((x) => seeFeature(x, f));
    if (a.ic) return go(a.ic);
    if (a.phase) go(`app:${a.phase}`);
  };
  // Oyunun başka bir yerinden "telefonda şunu aç" isteği (ör. Evim › Ev bak → Emlak)
  usePhoneRequest((v) => go(v as View_), open);
  const apps = APPS.filter((a) => (!a.show || a.show(s)) && (inCamp || s.phase === 'rakipSecimi' ? (!!a.ic && !a.shop) || a.phase === 'sosyal' : !a.feature || featureOpen(s, a.feature)));
  const shopView = !!view?.startsWith('shop:');
  const darkBg = view === 'mesaj' || view === 'menajer' || view?.startsWith('chat:');
  const light = view === 'gazete' || view === 'takvim' || view === 'ayarlar' || view === 'konum' || view === 'galeri';

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={back} onShow={reset} statusBarTranslucent>
      <View style={ph.backdrop}>
        {/* Arka plana dokununca kapanır; telefonun kendisi Pressable değil ki içindeki listeler kaydırılabilsin */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={L("Telefonu kapat")} />
        <View style={[ph.frame, { width: W, height: H, borderColor: model.cerceve }]}>
          <View style={[ph.screen, { backgroundColor: light ? '#f2f2f6' : darkBg ? WA.bg : shopView ? '#0c0d10' : '#000' }]}>
            {view == null ? <LinearGradient colors={wall.renk} style={StyleSheet.absoluteFill} /> : null}
            <StatusBar s={s} time={time} model={model} dark={light} />
            {view?.startsWith('app:') ? (
              <PhoneApp s={s} act={act} phase={view.slice(4) as Phase} onExit={home} onLeave={onClose} />
            ) : (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
              {view == null ? (
                <Home s={s} apps={apps} onLaunch={launch} time={time} inCamp={inCamp} onAlert={(v) => go(v as View_)} />
              ) : view === 'mesaj' ? (
                <Messages s={s} onOpen={(id) => (act((x) => readDm(x, id)), go(`chat:${id}`))} />
              ) : view.startsWith('shop:') ? (
                <ShopPhoneApp s={s} act={act} id={view.slice(5) as ShopTab} />
              ) : view.startsWith('chat:') ? (
                <Chat s={s} act={act} id={view.slice(5)} />
              ) : view === 'gazete' ? (
                currentNews(s).length ? (
                  <NewsPaper s={s} news={currentNews(s)} />
                ) : (
                  <Text style={[ph.lD, { textAlign: 'center', marginTop: 40 }]}>{L("Yeni sayı hafta sonunda bayilerde.")}</Text>
                )
              ) : view === 'takvim' ? (
                <Calendar s={s} />
              ) : view === 'cuzdan' ? (
                <Wallet s={s} onShop={inCamp || s.phase === 'rakipSecimi' ? undefined : () => go('shop:sepet')} />
              ) : view === 'ayarlar' ? (
                <Settings s={s} act={act} premium={premium} />
              ) : view === 'menajer' ? (
                <Manager s={s} act={act} onPick={onClose} />
              ) : view === 'tarti' ? (
                <Scale s={s} />
              ) : view === 'klip' ? (
                <Clips s={s} act={act} />
              ) : view === 'bahis' ? (
                <Odds s={s} />
              ) : view === 'saat' ? (
                <Watch s={s} />
              ) : view === 'galeri' ? (
                <Gallery s={s} />
              ) : view === 'konum' ? (
                <Location s={s} act={act} />
              ) : null}
              </ScrollView>
            )}
            {view == null ? (
              <View style={ph.dock}>
                {DOCK.map((id) => {
                  const a = APPS.find((x) => x.id === id)!;
                  return <AppIcon key={id} s={s} a={a} onPress={() => launch(a)} label={false} />;
                })}
              </View>
            ) : null}
            {/* iOS pencere içinden ikinci pencere açamaz: paket mağazası telefonun kendi penceresinde çizilir */}
            {open ? <ShopModal nested /> : null}
            <View style={[ph.nav, light && { backgroundColor: '#e4e4ea' }]}>
              <NavBtn icon="chevron-left" label={L("Geri")} onPress={back} dark={light} />
              <NavBtn icon="circle-outline" label={L("Ana ekran")} onPress={home} dark={light} />
              <NavBtn icon="close" label={L("Telefonu kapat")} onPress={onClose} dark={light} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function StatusBar({ s, time, model, dark }: { s: GameState; time: string; model: PhoneModel; dark: boolean }) {
  const c = dark ? '#111' : '#fff';
  const bat = Math.max(5, Math.min(100, s.saglik));
  return (
    <View style={ph.status}>
      <Text style={[ph.time, { color: c }]}>{time}</Text>
      {model.centik === 'ada' ? <View style={ph.island} /> : model.centik === 'damla' ? <View style={ph.drop} /> : <View />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Icon name="signal-cellular-3" size={13} color={c} />
        <Icon name="wifi" size={13} color={c} />
        <View style={[ph.bat, { borderColor: c }]}>
          <View style={{ width: `${bat}%`, height: '100%', borderRadius: 1.5, backgroundColor: bat < 25 ? '#ff453a' : c }} />
        </View>
      </View>
    </View>
  );
}

function NavBtn({ icon, label, onPress, dark }: { icon: IconName; label: string; onPress: () => void; dark: boolean }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} hitSlop={8} style={({ pressed }) => [ph.navBtn, pressed && { opacity: 0.5 }]}>
      <Icon name={icon} size={24} color={dark ? '#333' : '#e8e8ea'} />
    </Pressable>
  );
}

function AppIcon({ s, a, onPress, label = true }: { s: GameState; a: AppDef; onPress: () => void; label?: boolean }) {
  const n = a.badge ? a.badge(s) : 0;
  return (
    <Pressable onPress={onPress} accessibilityLabel={a.ad()} style={({ pressed }) => [ph.app, pressed && { transform: [{ scale: 0.92 }], opacity: 0.8 }]}>
      <LinearGradient colors={a.renk} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={ph.appIc}>
        <Icon name={a.icon} size={28} color="#fff" />
      </LinearGradient>
      {n ? (
        <View style={ph.badge}>
          <Text style={ph.badgeT}>{n > 9 ? '9+' : n}</Text>
        </View>
      ) : null}
      {label ? (
        <Text style={ph.appT} numberOfLines={1}>
          {a.ad()}
        </Text>
      ) : null}
    </Pressable>
  );
}

function Home({ s, apps, onLaunch, time, inCamp, onAlert }: { s: GameState; apps: AppDef[]; onLaunch: (a: AppDef) => void; time: string; inCamp: boolean; onAlert: (app: string) => void }) {
  const r = s.pending.rakip;
  const alerts = phoneAlerts(s);
  return (
    <View>
      <View style={ph.widget}>
        <Text style={ph.wClock}>{time}</Text>
        <Text style={ph.wDate}>{L("{0}. YIL · {1}. HAFTA", [gameYear(s), (s.hafta % 52) + 1])}</Text>
        <View style={ph.wCard}>
          <Icon name={r ? 'sword-cross' : 'calendar-blank'} size={18} color="#fff" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={ph.wT} numberOfLines={1}>
              {r ? `${r.ad} ${r.soyad}` : L("Dövüş ayarlanmadı")}
            </Text>
            <Text style={ph.wS} numberOfLines={1}>
              {r ? (inCamp ? L("Kampın {0}. haftası", [campWeekIdx(s) + 1]) : L("Sıradaki rakibin")) : L("Takvim boş, teklifleri kontrol et")}
            </Text>
          </View>
        </View>
      </View>
      {alerts.map((a, i) => (
        <Pressable key={i} onPress={() => onAlert(a.app)} style={({ pressed }) => [ph.notif, pressed && { opacity: 0.7 }]}>
          <View style={[ph.notifIc, { backgroundColor: a.renk }]}>
            <Icon name={a.ikon as IconName} size={16} color="#fff" />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={ph.notifT}>{a.baslik}</Text>
            <Text style={ph.notifS} numberOfLines={2}>
              {a.metin}
            </Text>
          </View>
        </Pressable>
      ))}
      {inCamp ? <Text style={ph.campNote}>{L("Kamptasın: sadece telefonla yapılabilenler açık.")}</Text> : null}
      <View style={ph.grid}>
        {apps
          .filter((a) => !DOCK.includes(a.id))
          .map((a) => (
            <AppIcon key={a.id} s={s} a={a} onPress={() => onLaunch(a)} />
          ))}
      </View>
    </View>
  );
}

// ---------- Mesajlar ----------
const WA = { bg: '#0b141a', head: '#202c33', them: '#202c33', me: '#005c4b', green: '#25d366', dim: '#8696a0' };

const relLabel = (m: DmMsg) => (m.kind === 'aile' ? L("Aile") : m.kind === 'sevgili' ? L("Sevgilin") : m.kind === 'hoca' ? L("Hocan") : L("Salon arkadaşı"));

function Messages({ s, onOpen }: { s: GameState; onOpen: (id: string) => void }) {
  const list = [...personalMsgs(s)].sort((a, b) => b.hafta - a.hafta);
  return (
    <View style={{ marginHorizontal: -14, marginTop: -14, minHeight: 500, backgroundColor: WA.bg }}>
      <View style={[ph.waHead, { paddingVertical: 14 }]}>
        <Text style={ph.waTitle}>{L("Mesajlar")}</Text>
        <Icon name="camera-outline" size={22} color={WA.dim} />
      </View>
      {list.length ? (
        list.map((m) => {
          const wait = awaitingReply(s, m);
          return (
            <Pressable key={m.id} onPress={() => onOpen(m.id)} style={({ pressed }) => [ph.waRow, pressed && { backgroundColor: '#1a252c' }]}>
              <IgAvatar s={s} m={m} size={46} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
                  <Text style={ph.waName} numberOfLines={1}>
                    {L(m.kimden)}
                  </Text>
                  <Text style={[ph.waAgo, !m.okundu && { color: WA.green }]}>{s.hafta - m.hafta <= 0 ? L("bu hafta") : L("{0} hf", [s.hafta - m.hafta])}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {m.cevapMetin ? <Icon name="check-all" size={15} color="#53bdeb" /> : null}
                  <Text style={ph.waPrev} numberOfLines={1}>
                    {L(m.cevapMetin ?? m.metin)}
                  </Text>
                  {!m.okundu ? <View style={ph.waDot} /> : wait ? <Text style={ph.waWait}>{L("Cevap bekliyor")}</Text> : null}
                </View>
              </View>
            </Pressable>
          );
        })
      ) : (
        <Text style={[ph.waPrev, { textAlign: 'center', padding: 30 }]}>{L("Ailen, sevgilin, hocan ve salon arkadaşların buradan yazar.")}</Text>
      )}
    </View>
  );
}

function Chat({ s, act, id }: { s: GameState; act: Act; id: string }) {
  const m = s.dm?.liste.find((x) => x.id === id);
  if (!m) return null;
  const open = m.cevap == null && !dmExpired(s, m);
  return (
    <View style={{ marginHorizontal: -14, marginTop: -14, minHeight: 520, backgroundColor: WA.bg }}>
      <View style={ph.waHead}>
        <IgAvatar s={s} m={m} size={34} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={ph.waName} numberOfLines={1}>
            {L(m.kimden)}
          </Text>
          <Text style={ph.waSub}>{relLabel(m)}</Text>
        </View>
        <Icon name="video-outline" size={22} color={WA.dim} />
        <Icon name="phone-outline" size={20} color={WA.dim} />
      </View>
      <View style={{ padding: 12, gap: 8 }}>
        <Text style={ph.waDay}>{s.hafta - m.hafta <= 0 ? L("BU HAFTA") : L("{0} HAFTA ÖNCE", [s.hafta - m.hafta])}</Text>
        <View style={[ph.bub, { backgroundColor: WA.them, alignSelf: 'flex-start', borderTopLeftRadius: 2 }]}>
          <Text style={ph.bubT}>{L(m.metin)}</Text>
        </View>
        {m.cevapMetin ? (
          <View style={[ph.bub, { backgroundColor: WA.me, alignSelf: 'flex-end', borderTopRightRadius: 2 }]}>
            <Text style={ph.bubT}>{L(m.cevapMetin)}</Text>
            <Icon name="check-all" size={14} color="#53bdeb" />
          </View>
        ) : null}
        {m.sonuc ? <Text style={ph.waSys}>{m.sonuc}</Text> : null}
        {dmExpired(s, m) ? <Text style={ph.waSys}>{L("Bu mesajın cevap süresi geçti.")}</Text> : null}
        {open
          ? m.secenek.map((o, i) => (
              <Pressable key={o} onPress={() => (act((x) => void answerDm(x, m.id, i)), afterDmAnswer(m, i))} style={({ pressed }) => [ph.waOpt, pressed && { backgroundColor: '#0f3b33' }]}>
                <Icon name="reply" size={16} color={WA.green} />
                <Text style={ph.waOptT}>{L(o)}</Text>
              </Pressable>
            ))
          : null}
      </View>
    </View>
  );
}

// ---------- Takvim ----------
function Calendar({ s }: { s: GameState }) {
  const r = s.pending.rakip;
  const items: { icon: IconName; renk: string; t: string; d: string }[] = [];
  items.push(r ? { icon: 'sword-cross', renk: '#e63946', t: L("Maç: {0} {1}", [r.ad, r.soyad]), d: s.phase === 'kamp' ? L("Kampın {0}. haftası", [campWeekIdx(s) + 1]) : L("Kamp henüz başlamadı") } : { icon: 'calendar-question', renk: '#8a8f98', t: L("Dövüş ayarlanmadı"), d: L("Takvim boş, teklifleri kontrol et") });
  if (s.sakatliklar.length) items.push({ icon: 'bandage', renk: '#ff8a5c', t: L("Sakatlık"), d: L("{0} sakatlık iyileşiyor", [s.sakatliklar.length]) });
  const yas = s.fighter.baslangicYasi + Math.floor(s.hafta / 52);
  items.push({ icon: 'cake-variant', renk: '#c86bff', t: L("Doğum günü"), d: L("{0} hafta sonra {1} yaşına giriyorsun", [52 - (s.hafta % 52), yas + 1]) });
  if (s.dm?.liste.some((m) => awaitingReply(s, m))) items.push({ icon: 'message-reply-text', renk: '#25d366', t: L("Cevapsız mesajlar"), d: L("{0} mesaj cevap bekliyor", [s.dm.liste.filter((m) => awaitingReply(s, m)).length]) });
  return (
    <View>
      <Text style={ph.lTitle}>{L("Takvim")}</Text>
      <Text style={ph.lSub}>{L("{0}. YIL · {1}. HAFTA", [gameYear(s), (s.hafta % 52) + 1])}</Text>
      <View style={ph.lCard}>
        {items.map((it, i) => (
          <View key={i} style={[ph.lRow, i > 0 && ph.lSep]}>
            <View style={[ph.lIc, { backgroundColor: it.renk }]}>
              <Icon name={it.icon} size={17} color="#fff" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={ph.lT}>{it.t}</Text>
              <Text style={ph.lD}>{it.d}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------- Cüzdan ----------
function Wallet({ s, onShop }: { s: GameState; onShop?: () => void }) {
  const yat = (s.yatirimlar ?? []).reduce((a, y) => a + y.deger, 0);
  const biz = weeklyBusinessIncome(s);
  const rows: [string, string][] = [
    [L("Yatırımlar"), yat ? money(yat) : '—'],
    [L("İşletmeler (haftalık)"), biz ? `+${money(biz)}` : '—'],
    [L("Sponsorlar"), String((s.sponsorlar ?? []).length)],
  ];
  return (
    <View>
      <Text style={[ph.lTitle, { color: '#fff' }]}>{L("Cüzdan")}</Text>
      <LinearGradient colors={['#f7d57a', '#c8902e', '#7a5414']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ph.card}>
        <Text style={ph.cardLbl}>{L("BAKİYE")}</Text>
        <Text style={ph.cardBal}>{money(s.para)}</Text>
        <Text style={ph.cardName}>{`${s.fighter.ad} ${s.fighter.soyad}`.toLocaleUpperCase(LOC)}</Text>
        <Icon name="contactless-payment" size={22} color="#1a1206" />
      </LinearGradient>
      <View style={[ph.lCard, { backgroundColor: '#15171b' }]}>
        {rows.map(([k, v], i) => (
          <View key={k} style={[ph.lRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#2a2d33' }]}>
            <Text style={[ph.lT, { flex: 1, color: '#c9ccd3' }]}>{k}</Text>
            <Text style={[ph.lT, { color: '#fff' }]}>{v}</Text>
          </View>
        ))}
      </View>
      {onShop ? (
        <Pressable onPress={onShop} style={({ pressed }) => [ph.btn, pressed && { opacity: 0.7 }]}>
          <Icon name="shopping" size={17} color="#1a1206" />
          <Text style={ph.btnT}>{L("Mağazaya git")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------- Ayarlar ----------
function Settings({ s, act, premium }: { s: GameState; act: Act; premium: boolean }) {
  const [msg, setMsg] = useState('');
  const cur = phoneModel(s, premium);
  const duvar = s.telefon?.duvar ?? 0;
  return (
    <View>
      <Text style={ph.lTitle}>{L("Ayarlar")}</Text>
      <Text style={ph.lH}>{L("TELEFONUN")}</Text>
      <View style={ph.lCard}>
        {PHONE_MODELS.filter((m) => !m.premium || premium).map((m, i) => {
          const own = ownsPhone(s, m.id, premium);
          const using = cur.id === m.id;
          return (
            <View key={m.id} style={[ph.lRow, i > 0 && ph.lSep]}>
              <View style={[ph.mini, { borderColor: m.cerceve }]}>
                <View style={[ph.miniScr, { backgroundColor: m.cerceve }]} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={ph.lT}>
                  {m.marka} {m.model}
                </Text>
                <Text style={ph.lD}>
                  {m.aciklama()} {'📷'.repeat(m.kamera)}
                </Text>
              </View>
              {using ? (
                <Icon name="check-circle" size={22} color="#34c759" />
              ) : (
                <Pressable
                  onPress={() =>
                    act((x) => {
                      setMsg(pickPhone(x, m.id, premium));
                    })
                  }
                  style={({ pressed }) => [ph.buy, own && { backgroundColor: '#e4e4ea' }, pressed && { opacity: 0.6 }]}
                >
                  <Text style={[ph.buyT, own && { color: '#007aff' }]}>{own ? L("Kullan") : money(m.fiyat)}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
      {msg ? <Text style={ph.msg}>{msg}</Text> : null}
      <Text style={ph.lH}>{L("DUVAR KÂĞIDI")}</Text>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        {WALLPAPERS.map((w, i) => (
          <Pressable key={i} accessibilityLabel={w.ad()} onPress={() => act((x) => setWallpaper(x, i))} style={[ph.wall, duvar === i && { borderColor: '#007aff' }]}>
            <LinearGradient colors={w.renk} style={StyleSheet.absoluteFill} />
          </Pressable>
        ))}
      </View>
      {!premium ? <Text style={[ph.lD, { marginTop: 14 }]}>{L("Premium sahiplerine özel YOL Gold altın kasa da var.")}</Text> : null}
    </View>
  );
}


// ---------- Menajer: teklif pazarlığı sohbeti ----------
function Manager({ s, act, onPick }: { s: GameState; act: Act; onPick: () => void }) {
  const list = s.pending.secenekler ?? [];
  const [log, setLog] = useState<Record<string, string>>({});
  const menajer = s.takim.menajer ?? L("Menajerin");
  const ask = (i: number, ne: Haggle) => {
    let out = '';
    act((x) => {
      out = haggle(x, i, ne);
    });
    setLog((l) => ({ ...l, [`${i}:${ne}`]: out }));
  };
  return (
    <View style={{ marginHorizontal: -14, marginTop: -14, minHeight: 560 }}>
      <View style={ph.waHead}>
        <View style={[ph.lIc, { backgroundColor: '#4a5d86', borderRadius: 17 }]}>
          <Icon name="briefcase-account" size={18} color="#fff" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={ph.waName} numberOfLines={1}>
            {menajer}
          </Text>
          <Text style={ph.waSub}>{L("çevrimiçi")}</Text>
        </View>
        <Icon name="phone-outline" size={20} color={WA.dim} />
      </View>
      <View style={{ padding: 12, gap: 8 }}>
        <View style={[ph.bub, { backgroundColor: WA.them, alignSelf: 'flex-start' }]}>
          <Text style={ph.bubT}>{list.length > 1 ? L("Masada {0} teklif var. Hangisi için zorlayayım?", [list.length]) : L("Organizasyon bir teklif gönderdi. Biraz daha zorlayabilirim.")}</Text>
        </View>
        {list.map((o, i) => {
          const kind = OFFER_KIND[offerKind(s, o)];
          const p = o.pazarlik ?? {};
          return (
            <View key={o.id} style={{ gap: 6 }}>
              <View style={[ph.offer, { borderLeftColor: kind.renk }]}>
                <Text style={[ph.offerK, { color: kind.renk }]}>{kind.ad()}</Text>
                <Text style={ph.bubT}>
                  {o.ad} {o.soyad} · {o.rekor.g}-{o.rekor.m}
                </Text>
                {s.contract ? <Text style={ph.offerP}>{money(offerPurse(s, o))}</Text> : null}
              </View>
              {(['ucret', 'ppv'] as Haggle[]).map((ne) => {
                const said = log[`${i}:${ne}`];
                const tried = (p.denendi ?? []).includes(ne);
                if (said)
                  return (
                    <View key={ne} style={{ gap: 6 }}>
                      <View style={[ph.bub, { backgroundColor: WA.me, alignSelf: 'flex-end' }]}>
                        <Text style={ph.bubT}>{ne === 'ucret' ? L("Ücrete zam iste") : L("PPV payını artır")}</Text>
                      </View>
                      <View style={[ph.bub, { backgroundColor: WA.them, alignSelf: 'flex-start' }]}>
                        <Text style={ph.bubT}>{said}</Text>
                      </View>
                    </View>
                  );
                if (tried || !canHaggle(s, o, ne)) return null;
                return (
                  <Pressable key={ne} onPress={() => ask(i, ne)} style={({ pressed }) => [ph.waOpt, pressed && { backgroundColor: '#0f3b33' }]}>
                    <Icon name="reply" size={16} color={WA.green} />
                    <Text style={ph.waOptT}>
                      {ne === 'ucret' ? L("Ücrete zam iste") : L("PPV payını artır")} · %{haggleChance(s, o, ne)}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => {
                  onPick();
                  act((x) => pickOpponent(x, i));
                }}
                style={({ pressed }) => [ph.waOpt, { borderColor: kind.renk }, pressed && { opacity: 0.7 }]}
              >
                <Icon name="handshake" size={16} color={kind.renk} />
                <Text style={ph.waOptT}>{L("Bu teklifi kabul et")}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ---------- Tartı ----------
function Scale({ s }: { s: GameState }) {
  const pts = weightCurve(s);
  const limit = weighLimit(s);
  const w = weeksToWeighIn(s) ?? 0;
  const k = s.pending.kamp;
  const cur = pts[pts.length - 1]?.kg ?? limit;
  const max = Math.max(...pts.map((p) => p.kg), limit + 1) + 0.5;
  const min = limit - 3;
  const H = 130;
  const tip = k?.kilo === 'sert' ? L("Son hafta sert su kesimi planlandı: su yüklemesini kaçırma.") : k?.kilo === 'kademeli' ? L("Kademeli plan: tuzu yavaş azalt, suyu bol tut.") : L("Normal plan: son 48 saatte suyu azalt, tuzu kes.");
  return (
    <View>
      <Text style={[ph.lTitle, { color: '#fff' }]}>{L("Tartı")}</Text>
      <View style={ph.scaleTop}>
        <Text style={ph.scaleKg}>
          {cur.toFixed(1)} <Text style={{ fontSize: 18 }}>kg</Text>
        </Text>
        <Text style={ph.scaleS}>{L("Sınır {0} kg · {1}", [limit, cur - limit > 0 ? L("+{0} kg fazla", [(cur - limit).toFixed(1)]) : L("sınırda")])}</Text>
      </View>
      <View style={[ph.chart, { height: H }]}>
        <View style={[ph.limitLine, { bottom: ((limit - min) / (max - min)) * H }]} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: H }}>
          {pts.map((p) => (
            <View key={p.hafta} style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: '70%', height: Math.max(4, ((p.kg - min) / (max - min)) * H), backgroundColor: p.kg > limit * 1.06 ? '#ff9f0a' : '#30b0c7', borderRadius: 4 }} />
            </View>
          ))}
        </View>
      </View>
      <View style={[ph.lCard, { backgroundColor: '#15171b' }]}>
        <View style={ph.lRow}>
          <Icon name="calendar-clock" size={18} color="#30b0c7" />
          <Text style={[ph.lT, { color: '#fff', flex: 1 }]}>{w ? L("Tartıya {0} hafta", [w]) : L("Tartı bu hafta")}</Text>
        </View>
        <View style={[ph.lRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#2a2d33' }]}>
          <Icon name="water" size={18} color="#30b0c7" />
          <Text style={[ph.lD, { color: '#c9ccd3', flex: 1 }]}>{tip}</Text>
        </View>
        {k?.kesim ? (
          <View style={[ph.lRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#2a2d33' }]}>
            <Icon name="alert" size={18} color="#ff9f0a" />
            <Text style={[ph.lD, { color: '#ffd279', flex: 1 }]}>{L("Tartıya 48 saat: hâlâ {0} kg fazlan var.", [k.kesim.fazla.toFixed(1)])}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ---------- Klipler ----------
function Clips({ s, act }: { s: GameState; act: Act }) {
  const [msg, setMsg] = useState('');
  const o = s.pending.rakip;
  const n = clipsWatched(s);
  const can = canWatchClip(s);
  if (!o) return null;
  return (
    <View>
      <Text style={[ph.lTitle, { color: '#fff' }]}>{L("Klipler")}</Text>
      <Text style={[ph.lSub, { color: '#8e8e93' }]}>{L("Her kamp haftası bir klip izleyebilirsin.")}</Text>
      {clipList(s).map((c, i) => {
        const done = i < n;
        const next = i === n && can;
        return (
          <Pressable
            key={i}
            disabled={!next}
            onPress={() =>
              act((x) => {
                setMsg(watchClip(x));
              })
            }
            style={({ pressed }) => [ph.clip, pressed && { opacity: 0.7 }, !done && !next && { opacity: 0.45 }]}
          >
            <LinearGradient colors={['#2a0d16', '#0b0b0f']} style={ph.clipThumb}>
              <Icon name={done ? 'check-circle' : next ? 'play-circle' : 'lock'} size={30} color={done ? '#34c759' : '#fff'} />
            </LinearGradient>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[ph.lT, { color: '#fff' }]} numberOfLines={1}>
                {c.baslik}
              </Text>
              <Text style={[ph.lD, { color: '#a1a1a6' }]}>{c.alt}</Text>
              <Text style={[ph.lD, { color: done ? '#34c759' : next ? '#ff2d55' : '#8e8e93' }]}>{done ? L("İzlendi") : next ? L("Şimdi izle") : L("Sonraki kamp haftası")}</Text>
            </View>
          </Pressable>
        );
      })}
      {msg ? <Text style={[ph.msg, { color: '#34c759' }]}>{msg}</Text> : null}
      {(o.huyBilinen ?? []).length ? (
        <View style={[ph.lCard, { backgroundColor: '#15171b' }]}>
          {(o.huyBilinen ?? []).map((h) => (
            <View key={h} style={ph.lRow}>
              <Icon name="eye" size={16} color="#ff2d55" />
              <View style={{ flex: 1 }}>
                <Text style={[ph.lT, { color: '#fff' }]}>{HABITS[h].ad()}</Text>
                <Text style={[ph.lD, { color: '#a1a1a6' }]}>{HABITS[h].ipucu()}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={[ph.lD, { color: '#8e8e93', marginTop: 10 }]}>{L("İzlenen klipler: {0}/{1}", [n, CLIPS])}</Text>
    </View>
  );
}

// ---------- Oranlar ----------
function Odds({ s }: { s: GameState }) {
  const o = s.pending.rakip!;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => simulatePlan(s, 24), []);
  const p = sim.galibiyet / 100;
  const pub = publicMoney(s);
  const fav = p >= 0.5;
  return (
    <View>
      <Text style={[ph.lTitle, { color: '#fff' }]}>{L("Oranlar")}</Text>
      <Text style={[ph.lSub, { color: '#8e8e93' }]}>{L("KURGUSAL BAHİS BÜLTENİ")}</Text>
      <View style={ph.oddsRow}>
        <View style={[ph.oddsCell, fav && { borderColor: '#34c759' }]}>
          <Text style={ph.oddsName} numberOfLines={1}>
            {s.fighter.soyad}
          </Text>
          <Text style={ph.oddsVal}>{moneyline(p + 0.02)}</Text>
          {fav ? <Text style={ph.oddsTag}>{L("FAVORİ")}</Text> : null}
        </View>
        <View style={[ph.oddsCell, !fav && { borderColor: '#34c759' }]}>
          <Text style={ph.oddsName} numberOfLines={1}>
            {o.soyad}
          </Text>
          <Text style={ph.oddsVal}>{moneyline(1 - p - 0.04)}</Text>
          {!fav ? <Text style={ph.oddsTag}>{L("FAVORİ")}</Text> : null}
        </View>
      </View>
      <Text style={[ph.lH, { color: '#8e8e93' }]}>{L("BAHİSLERİN DAĞILIMI")}</Text>
      <View style={ph.bar}>
        <View style={{ width: `${pub}%`, backgroundColor: '#34c759' }} />
        <View style={{ flex: 1, backgroundColor: '#ff453a' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={[ph.lD, { color: '#34c759' }]}>%{pub}</Text>
        <Text style={[ph.lD, { color: '#ff453a' }]}>%{100 - pub}</Text>
      </View>
      <Text style={[ph.lD, { color: '#a1a1a6', marginTop: 12 }]}>{fav ? (pub > 60 ? L("Herkes senin üzerine oynuyor. Sürpriz olursa bedeli ağır.") : L("Oranlar senden yana ama halk ikna olmamış.")) : pub > 50 ? L("Bahisçiler seni zayıf görüyor ama taraftar inanıyor.") : L("Underdog'sun. Kazanırsan bu oranlar efsane olur.")}</Text>
      <Text style={[ph.lD, { color: '#636366', marginTop: 8 }]}>{L("Oranlar popülerlik, hype ve kamp durumuna göre değişir.")}</Text>
    </View>
  );
}

// ---------- Akıllı saat ----------
function Watch({ s }: { s: GameState }) {
  const w = watchStats(s);
  const ring = (v: number, c: string, label: string, val: string) => (
    <View style={ph.ringBox}>
      <View style={[ph.ring, { borderColor: v >= 60 ? c : v >= 35 ? c + 'aa' : c + '55' }]}>
        <Text style={ph.ringV}>{val}</Text>
      </View>
      <Text style={ph.ringL}>{label}</Text>
    </View>
  );
  return (
    <View>
      <Text style={[ph.lTitle, { color: '#fff' }]}>{L("Sağlık")}</Text>
      <Text style={[ph.lSub, { color: '#8e8e93' }]}>{L("AKILLI SAAT VERİLERİ")}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
        {ring(w.saglik, '#34c759', L("Sağlık"), String(w.saglik))}
        {ring(w.uyku, '#5e5ce6', L("Uyku skoru"), String(w.uyku))}
        {ring(100 - w.yorgunluk, '#ff9f0a', L("Toparlanma"), String(100 - w.yorgunluk))}
        {ring(Math.min(100, w.nabiz), '#ff375f', L("Dinlenik nabız"), `${w.nabiz}`)}
      </View>
      <View style={[ph.lCard, { backgroundColor: '#15171b' }]}>
        <View style={ph.lRow}>
          <Icon name="battery-heart-variant" size={18} color="#ff9f0a" />
          <Text style={[ph.lT, { color: '#fff', flex: 1 }]}>{fatigueLabel(s)}</Text>
        </View>
        {s.sakatliklar.map((i, n) => (
          <View key={n} style={[ph.lRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#2a2d33' }]}>
            <Icon name="bandage" size={18} color="#ff453a" />
            <Text style={[ph.lD, { color: '#c9ccd3', flex: 1 }]}>{i.ad}</Text>
          </View>
        ))}
        {s.pending.kamp?.gecePartisi ? (
          <View style={[ph.lRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#2a2d33' }]}>
            <Icon name="weather-night" size={18} color="#5e5ce6" />
            <Text style={[ph.lD, { color: '#c9ccd3', flex: 1 }]}>{L("Parti gecesinden beri uyku düzenin bozuk.")}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ---------- Galeri ----------
const MEM_ICON: Record<string, IconName> = { eldiven: 'boxing-glove', sort: 'tshirt-crew', foto: 'camera', poster: 'image-frame', cek: 'cash', bandaj: 'bandage', kemer: 'trophy', kupa: 'trophy-variant', madalya: 'medal', kartpostal: 'email-newsletter', aile: 'home-heart', hediye: 'gift' };
const MEM_COL = { siradan: ['#3a3f4a', '#1c1f25'], ozel: ['#2f6bdc', '#14306a'], efsane: ['#d4a63a', '#6b4f12'] } as const;
function Gallery({ s }: { s: GameState }) {
  const [sel, setSel] = useState<number | null>(null);
  const list = [...(s.hatiralar ?? [])].reverse();
  const it = sel != null ? list[sel] : null;
  return (
    <View>
      <Text style={ph.lTitle}>{L("Galeri")}</Text>
      <Text style={ph.lSub}>{L("{0} FOTOĞRAF", [list.length])}</Text>
      <FanArtStrip s={s} />
      {it ? (
        <View style={[ph.lCard, { padding: 12, marginBottom: 10 }]}>
          <Text style={ph.lT}>{it.ad}</Text>
          <Text style={ph.lD}>{it.metin}</Text>
          <Text style={[ph.lD, { marginTop: 4 }]}>{L("{0} yaşında", [it.yas])}</Text>
        </View>
      ) : null}
      {list.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
          {list.map((h, i) => (
            <Pressable key={h.id + i} onPress={() => setSel(sel === i ? null : i)} style={{ width: '32.4%', aspectRatio: 1 }}>
              <LinearGradient colors={MEM_COL[h.nadir]} style={[ph.photo, sel === i && { borderWidth: 3, borderColor: '#007aff' }]}>
                <Icon name={MEM_ICON[h.tur] ?? 'image'} size={30} color="rgba(255,255,255,0.9)" />
              </LinearGradient>
            </Pressable>
          ))}
        </View>
      ) : (
        <Text style={[ph.lD, { textAlign: 'center', marginTop: 30 }]}>{L("Maçlar, tatiller ve aile anları burada birikecek.")}</Text>
      )}
    </View>
  );
}

// ---------- Hayran çizimleri ----------
const FAN_BG: Record<FanArtStyle, [string, string]> = { pop: ['#ff3b8d', '#ffd23f'], karakalem: ['#f4f1ea', '#cfc8bb'], cizgiroman: ['#2f6bdc', '#ff5a3c'], suluboya: ['#7fd1c7', '#f6b0c8'] };
const FAN_NAME: Record<FanArtStyle, () => string> = { pop: () => L("Pop art"), karakalem: () => L("Kara kalem"), cizgiroman: () => L("Çizgi roman"), suluboya: () => L("Suluboya") };
function FanArtStrip({ s }: { s: GameState }) {
  const list = s.ek?.fanArt ?? [];
  const [sel, setSel] = useState(0);
  if (!list.length) return null;
  const a = list[Math.min(sel, list.length - 1)];
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[ph.lSub, { marginTop: 4 }]}>{L("HAYRAN ÇİZİMLERİ · {0}", [list.length])}</Text>
      <LinearGradient colors={FAN_BG[a.stil]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={ph.fanBig}>
        {a.stil === 'cizgiroman' ? <View style={ph.fanBurst} /> : null}
        <View style={a.stil === 'karakalem' ? { opacity: 0.75 } : undefined}>
          <FighterAvatar look={s.fighter.gorunum} size={150} ring={a.stil === 'karakalem' ? '#3a3a3a' : '#ffffff'} />
        </View>
        <Text style={[ph.fanTitle, { color: a.stil === 'karakalem' ? '#2a2a2a' : '#fff' }]}>{upName(s.fighter.soyad, s.fighter.uyruk)}</Text>
      </LinearGradient>
      <Text style={ph.lD}>{`${a.hayran} · ${FAN_NAME[a.stil]()}`}</Text>
      <Text style={[ph.lD, { fontStyle: 'italic' }]}>“{a.not}”</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
        {list.map((f, i) => (
          <Pressable key={i} onPress={() => setSel(i)}>
            <LinearGradient colors={FAN_BG[f.stil]} style={[ph.fanThumb, i === sel && { borderWidth: 2, borderColor: '#007aff' }]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ---------- Konum bildirimi ----------
function Location({ s, act }: { s: GameState; act: Act }) {
  const [msg, setMsg] = useState('');
  const K = s.telefon?.konum;
  const due = K?.bitis != null;
  return (
    <View>
      <Text style={ph.lTitle}>{L("Konum")}</Text>
      <Text style={ph.lSub}>{L("DOPİNG KONTROL AJANSI")}</Text>
      <View style={[ph.lCard, { padding: 14, alignItems: 'center', gap: 8 }]}>
        <Icon name={due ? 'map-marker-alert' : 'map-marker-check'} size={44} color={due ? '#ff9f0a' : '#34c759'} />
        <Text style={[ph.lT, { textAlign: 'center' }]}>{due ? L("Konum bildirimi bekleniyor") : L("Bildirimin güncel")}</Text>
        <Text style={[ph.lD, { textAlign: 'center' }]}>
          {due ? L("Son {0} hafta. Kontrolörler habersiz test yapabilmek için nerede olduğunu bilmeli.", [Math.max(0, (K?.bitis ?? s.hafta) - s.hafta) + 1]) : L("Yeni bir istek gelince burada bildirim göreceksin.")}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[ph.warn, i < (K?.uyari ?? 0) && { backgroundColor: '#ff453a' }]} />
          ))}
        </View>
        <Text style={ph.lD}>{L("Uyarı: {0}/3 · üçüncüsünde 3 ay men", [K?.uyari ?? 0])}</Text>
        {due ? (
          <Pressable
            onPress={() =>
              act((x) => {
                setMsg(reportLocation(x));
              })
            }
            style={({ pressed }) => [ph.buy, { paddingHorizontal: 20, paddingVertical: 10, marginTop: 6 }, pressed && { opacity: 0.6 }]}
          >
            <Text style={ph.buyT}>{L("Konumumu bildir")}</Text>
          </Pressable>
        ) : null}
        {msg ? <Text style={ph.msg}>{msg}</Text> : null}
      </View>
    </View>
  );
}

/** Rakip seçiminde: menajer sohbetine açılan telefon şeridi. */
export function OfferPhone({ s, act }: { s: GameState; act: Act }) {
  const [open, setOpen] = useState(false);
  if (!s.pending.secenekler?.length) return null;
  return (
    <>
      <PhoneStrip s={s} onPress={() => setOpen(true)} sub={L("Menajerinle teklifleri telefondan pazarlık et")} />
      <PhoneSheet s={s} act={act} open={open} onClose={() => setOpen(false)} start="menajer" />
    </>
  );
}

/** Telefonu açan küçük düğme (rozetli). */
export function PhoneButton({ s, onPress, label }: { s: GameState; onPress: () => void; label?: string }) {
  const n = (s.dm?.liste ?? []).filter((m) => !m.okundu).length;
  return (
    <Pressable onPress={onPress} accessibilityLabel={L("Telefonu aç")} style={({ pressed }) => [ph.pb, pressed && { opacity: 0.75 }]}>
      <Icon name="cellphone" size={20} color="#1a1206" />
      <Text style={ph.pbT}>{label ?? L("TELEFON")}</Text>
      {n ? (
        <View style={[ph.badge, { top: -6, right: -6 }]}>
          <Text style={ph.badgeT}>{n > 9 ? '9+' : n}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Ana sayfadaki telefon şeridi: son okunmamış mesajı gösterir. */
export function PhoneStrip({ s, onPress, sub }: { s: GameState; onPress: () => void; sub?: string }) {
  const unread = (s.dm?.liste ?? []).filter((m) => !m.okundu);
  const last = unread[unread.length - 1];
  const alert = phoneAlerts(s)[0];
  return (
    <Pressable onPress={onPress} accessibilityLabel={L("Telefonu aç")} style={({ pressed }) => [ph.strip, pressed && { borderColor: '#36d17a' }]}>
      <LinearGradient colors={['#36d17a', '#12a454']} style={ph.stripIc}>
        <Icon name="cellphone" size={22} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={ph.stripT}>{L("TELEFONUN")}</Text>
        <Text style={ph.stripS} numberOfLines={1}>
          {sub ?? (alert ? `${alert.baslik}: ${alert.metin}` : last ? `${L(last.kimden)}: ${L(last.metin)}` : L("Mesajlar · Kafesgram · Gazete · Takvim"))}
        </Text>
      </View>
      {unread.length || alert ? (
        <View style={[ph.badge, { position: 'relative', top: 0, right: 0 }]}>
          <Text style={ph.badgeT}>{unread.length + phoneAlerts(s).length > 9 ? '9+' : unread.length + phoneAlerts(s).length}</Text>
        </View>
      ) : (
        <Icon name="chevron-right" size={20} color="#6b7280" />
      )}
    </Pressable>
  );
}

const ph = StyleSheet.create({
  fanBig: { borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingVertical: 16, marginTop: 6, marginBottom: 6, overflow: 'hidden' },
  fanBurst: { position: 'absolute', width: 260, height: 260, borderRadius: 130, borderWidth: 18, borderColor: 'rgba(255,230,60,0.55)', borderStyle: 'dashed' },
  fanTitle: { fontFamily: F.display, fontSize: 22, letterSpacing: 2, marginTop: 6, transform: [{ skewX: '-8deg' }] },
  fanThumb: { width: 34, height: 34, borderRadius: 6 },
  notif: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, padding: 10, borderRadius: 16, backgroundColor: 'rgba(30,30,34,0.82)' },
  notifIc: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  notifT: { color: '#fff', fontFamily: F.semi, fontSize: 13 },
  notifS: { color: 'rgba(255,255,255,0.75)', fontFamily: F.body, fontSize: 12.5 },
  offer: { backgroundColor: '#1d2a30', borderRadius: 10, borderLeftWidth: 4, padding: 10, gap: 2, alignSelf: 'flex-start', maxWidth: '90%' },
  offerK: { fontFamily: F.bold, fontSize: 11, letterSpacing: 1 },
  offerP: { color: '#ffd279', fontFamily: F.display, fontSize: 20 },
  scaleTop: { alignItems: 'center', paddingVertical: 14 },
  scaleKg: { color: '#fff', fontFamily: F.display, fontSize: 54 },
  scaleS: { color: '#a1a1a6', fontFamily: F.semi, fontSize: 13 },
  chart: { backgroundColor: '#15171b', borderRadius: 12, padding: 10, justifyContent: 'flex-end', boxSizing: 'content-box' } as object,
  limitLine: { position: 'absolute', left: 10, right: 10, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: '#ff453a' },
  clip: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#15171b', borderRadius: 12, padding: 8, marginTop: 10 },
  clipThumb: { width: 92, height: 58, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  oddsRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  oddsCell: { flex: 1, alignItems: 'center', backgroundColor: '#15171b', borderWidth: 2, borderColor: '#2a2d33', borderRadius: 14, paddingVertical: 14, gap: 2 },
  oddsName: { color: '#c9ccd3', fontFamily: F.semi, fontSize: 13 },
  oddsVal: { color: '#fff', fontFamily: F.display, fontSize: 30 },
  oddsTag: { color: '#34c759', fontFamily: F.bold, fontSize: 10, letterSpacing: 1.2 },
  bar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden' },
  ringBox: { width: '50%', alignItems: 'center', gap: 6 },
  ring: { width: 96, height: 96, borderRadius: 48, borderWidth: 9, alignItems: 'center', justifyContent: 'center' },
  ringV: { color: '#fff', fontFamily: F.display, fontSize: 24 },
  ringL: { color: '#a1a1a6', fontFamily: F.semi, fontSize: 12 },
  photo: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 2 },
  warn: { width: 26, height: 8, borderRadius: 4, backgroundColor: '#d1d1d6' },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#0c0d10', borderWidth: 1, borderColor: '#1c1f25', borderRadius: 16, padding: 10, marginBottom: 12 },
  stripIc: { width: 42, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stripT: { color: '#f1f2f5', fontFamily: F.display, fontSize: 15, letterSpacing: 0.8 },
  stripS: { color: '#a3a9b5', fontFamily: F.body, fontSize: 12.5, marginTop: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', alignItems: 'center', justifyContent: 'center' },
  frame: { borderWidth: 7, borderRadius: 44, overflow: 'hidden', backgroundColor: '#000', shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 24, elevation: 20 },
  screen: { flex: 1, borderRadius: 37, overflow: 'hidden' },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 10, height: 38 },
  time: { fontFamily: F.semi, fontSize: 14, width: 60 },
  island: { width: 92, height: 26, borderRadius: 13, backgroundColor: '#000' },
  drop: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#000' },
  bat: { width: 22, height: 11, borderWidth: 1, borderRadius: 3, padding: 1 },
  nav: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 8, backgroundColor: 'rgba(0,0,0,0.55)' },
  navBtn: { paddingHorizontal: 22, paddingVertical: 4 },
  dock: { flexDirection: 'row', justifyContent: 'space-around', marginHorizontal: 12, marginBottom: 10, paddingVertical: 10, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.14)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginTop: 18 },
  app: { width: '25%', alignItems: 'center' },
  appIc: { width: 58, height: 58, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  appT: { color: '#fff', fontFamily: F.body, fontSize: 11, marginTop: 5, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  badge: { position: 'absolute', top: -5, right: 8, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#ff3b30', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeT: { color: '#fff', fontFamily: F.bold, fontSize: 11 },
  widget: { borderRadius: 22, padding: 16, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 4 },
  wClock: { color: '#fff', fontFamily: F.display, fontSize: 46, lineHeight: 52 },
  wDate: { color: 'rgba(255,255,255,0.75)', fontFamily: F.semi, fontSize: 12, letterSpacing: 1 },
  wCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, padding: 10, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.3)' },
  wT: { color: '#fff', fontFamily: F.bold, fontSize: 14 },
  wS: { color: 'rgba(255,255,255,0.7)', fontFamily: F.body, fontSize: 12 },
  campNote: { color: 'rgba(255,255,255,0.75)', fontFamily: F.body, fontSize: 12, textAlign: 'center', marginTop: 12 },
  waHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: WA.head },
  waTitle: { flex: 1, color: '#e9edef', fontFamily: F.bold, fontSize: 21 },
  waRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  waName: { color: '#e9edef', fontFamily: F.semi, fontSize: 15, flexShrink: 1 },
  waSub: { color: WA.dim, fontFamily: F.body, fontSize: 12 },
  waAgo: { color: WA.dim, fontFamily: F.body, fontSize: 11.5 },
  waPrev: { color: WA.dim, fontFamily: F.body, fontSize: 13.5, flex: 1 },
  waDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: WA.green },
  waWait: { color: WA.green, fontFamily: F.semi, fontSize: 11 },
  waDay: { alignSelf: 'center', color: WA.dim, fontFamily: F.semi, fontSize: 11, backgroundColor: '#182229', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  bub: { maxWidth: '85%', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  bubT: { color: '#e9edef', fontFamily: F.body, fontSize: 14.5, lineHeight: 20, flexShrink: 1 },
  waSys: { alignSelf: 'center', textAlign: 'center', color: '#ffd279', fontFamily: F.body, fontSize: 12.5, backgroundColor: '#1d2a30', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, maxWidth: '92%' },
  waOpt: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#24443c', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, alignSelf: 'flex-end', maxWidth: '92%' },
  waOptT: { color: '#e9edef', fontFamily: F.semi, fontSize: 14, flexShrink: 1 },
  lTitle: { color: '#111', fontFamily: F.bold, fontSize: 30, marginBottom: 2 },
  lSub: { color: '#8e8e93', fontFamily: F.semi, fontSize: 12, letterSpacing: 1, marginBottom: 12 },
  lH: { color: '#6d6d72', fontFamily: F.semi, fontSize: 12, letterSpacing: 0.6, marginTop: 16, marginBottom: 6, marginLeft: 4 },
  lCard: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, marginTop: 8 },
  lRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  lSep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#d1d1d6' },
  lIc: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  lT: { color: '#111', fontFamily: F.semi, fontSize: 14.5 },
  lD: { color: '#6d6d72', fontFamily: F.body, fontSize: 12.5, marginTop: 1 },
  card: { borderRadius: 18, padding: 18, marginTop: 10, height: 170, justifyContent: 'space-between' },
  cardLbl: { color: '#3a2a08', fontFamily: F.semi, fontSize: 12, letterSpacing: 1.5 },
  cardBal: { color: '#1a1206', fontFamily: F.display, fontSize: 36 },
  cardName: { color: '#3a2a08', fontFamily: F.semi, fontSize: 13, letterSpacing: 1.2 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#f2c14e', borderRadius: 14, paddingVertical: 12, marginTop: 14 },
  btnT: { color: '#1a1206', fontFamily: F.bold, fontSize: 14 },
  mini: { width: 26, height: 44, borderRadius: 6, borderWidth: 2.5, padding: 2, backgroundColor: '#111' },
  miniScr: { flex: 1, borderRadius: 3, opacity: 0.35 },
  buy: { backgroundColor: '#007aff', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  buyT: { color: '#fff', fontFamily: F.bold, fontSize: 13 },
  msg: { color: '#1c7c3a', fontFamily: F.semi, fontSize: 13, marginTop: 10, textAlign: 'center' },
  wall: { width: 54, height: 92, borderRadius: 10, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent' },
  pb: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f2c14e', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  pbT: { color: '#1a1206', fontFamily: F.bold, fontSize: 13, letterSpacing: 0.5 },
});
