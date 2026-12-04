// Telefon: dövüşçünün cebindeki akıllı telefon. Ana ekran, uygulama ikonları, Mesajlar (yakın çevre),
// Takvim, Cüzdan, Gazete ve Ayarlar (telefon modelleri, duvar kâğıdı). Diğer ikonlar oyundaki bölümleri açar.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { campWeekIdx } from '../engine/campBiz';
import { money } from '../engine/career';
import { readDm, answerDm, dmExpired, type DmMsg } from '../engine/dm';
import { weeklyBusinessIncome } from '../engine/economy';
import { featureOpen, seeFeature, type Feature } from '../engine/onboarding';
import { awaitingReply, gameYear, ownsPhone, personalMsgs, personalUnread, PHONE_MODELS, phoneModel, setWallpaper, socialUnread, pickPhone, WALLPAPERS, type PhoneModel } from '../engine/phone';
import type { GameState, Phase } from '../engine/types';
import { currentNews } from '../engine/worldNews';
import { L, LOC } from '../i18n';
import { usePremium } from '../monetization';
import { NewsPaper } from './CareerDashboard';
import { Icon, type IconName } from './components';
import type { Act } from './GameScreens';
import { IgAvatar } from './SocialDm';
import { F } from './theme';

type View_ = null | 'mesaj' | 'takvim' | 'cuzdan' | 'gazete' | 'ayarlar' | `chat:${string}`;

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
}

const APPS: AppDef[] = [
  { id: 'mesaj', ad: () => L("Mesajlar"), icon: 'message-text', renk: ['#36d17a', '#12a454'], ic: 'mesaj', badge: personalUnread },
  { id: 'gram', ad: () => L("Kafesgram"), icon: 'instagram', renk: ['#ff7a59', '#a03ad6'], phase: 'sosyal', badge: socialUnread },
  { id: 'gazete', ad: () => L("Gazete"), icon: 'newspaper-variant', renk: ['#3a3226', '#16120c'], ic: 'gazete' },
  { id: 'takvim', ad: () => L("Takvim"), icon: 'calendar-month', renk: ['#ff5a5f', '#b3172c'], ic: 'takvim' },
  { id: 'cuzdan', ad: () => L("Cüzdan"), icon: 'wallet', renk: ['#2a2e35', '#0b0c0e'], ic: 'cuzdan' },
  { id: 'magaza', ad: () => L("Mağaza"), icon: 'shopping', renk: ['#ffb547', '#f07a2a'], phase: 'magaza' },
  { id: 'teklif', ad: () => L("Teklifler"), icon: 'briefcase', renk: ['#5aa9ff', '#2f6bdc'], phase: 'teklifler' },
  { id: 'tatil', ad: () => L("Tatil"), icon: 'beach', renk: ['#4fd1ff', '#1f7fd6'], phase: 'tatil', feature: 'tatil' },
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
    if (a.ic) return go(a.ic);
    if (!a.phase) return;
    const phase = a.phase;
    onClose();
    act((x) => {
      if (a.feature) seeFeature(x, a.feature);
      if (phase === 'sosyal') x.pending.sosyalGeri = x.phase;
      x.phase = phase;
    });
  };
  const apps = APPS.filter((a) => (inCamp ? !!a.ic || a.phase === 'sosyal' : !a.feature || featureOpen(s, a.feature)));
  const light = view === 'gazete' || view === 'takvim' || view === 'ayarlar';

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={back} onShow={reset} statusBarTranslucent>
      <Pressable style={ph.backdrop} onPress={onClose}>
        <Pressable onPress={() => {}} style={[ph.frame, { width: W, height: H, borderColor: model.cerceve }]}>
          <View style={[ph.screen, { backgroundColor: light ? '#f2f2f6' : view === 'mesaj' || view?.startsWith('chat:') ? WA.bg : '#000' }]}>
            {view == null ? <LinearGradient colors={wall.renk} style={StyleSheet.absoluteFill} /> : null}
            <StatusBar s={s} time={time} model={model} dark={light} />
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
              {view == null ? (
                <Home s={s} apps={apps} onLaunch={launch} time={time} inCamp={inCamp} />
              ) : view === 'mesaj' ? (
                <Messages s={s} onOpen={(id) => (act((x) => readDm(x, id)), go(`chat:${id}`))} />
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
                <Wallet s={s} onShop={inCamp ? undefined : () => launch(APPS.find((a) => a.id === 'magaza')!)} />
              ) : view === 'ayarlar' ? (
                <Settings s={s} act={act} premium={premium} />
              ) : null}
            </ScrollView>
            {view == null ? (
              <View style={ph.dock}>
                {DOCK.map((id) => {
                  const a = APPS.find((x) => x.id === id)!;
                  return <AppIcon key={id} s={s} a={a} onPress={() => launch(a)} label={false} />;
                })}
              </View>
            ) : null}
            <View style={[ph.nav, light && { backgroundColor: '#e4e4ea' }]}>
              <NavBtn icon="chevron-left" label={L("Geri")} onPress={back} dark={light} />
              <NavBtn icon="circle-outline" label={L("Ana ekran")} onPress={home} dark={light} />
              <NavBtn icon="close" label={L("Telefonu kapat")} onPress={onClose} dark={light} />
            </View>
          </View>
        </Pressable>
      </Pressable>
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

function Home({ s, apps, onLaunch, time, inCamp }: { s: GameState; apps: AppDef[]; onLaunch: (a: AppDef) => void; time: string; inCamp: boolean }) {
  const r = s.pending.rakip;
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
              <Pressable key={o} onPress={() => act((x) => void answerDm(x, m.id, i))} style={({ pressed }) => [ph.waOpt, pressed && { backgroundColor: '#0f3b33' }]}>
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
export function PhoneStrip({ s, onPress }: { s: GameState; onPress: () => void }) {
  const unread = (s.dm?.liste ?? []).filter((m) => !m.okundu);
  const last = unread[unread.length - 1];
  return (
    <Pressable onPress={onPress} accessibilityLabel={L("Telefonu aç")} style={({ pressed }) => [ph.strip, pressed && { borderColor: '#36d17a' }]}>
      <LinearGradient colors={['#36d17a', '#12a454']} style={ph.stripIc}>
        <Icon name="cellphone" size={22} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={ph.stripT}>{L("TELEFONUN")}</Text>
        <Text style={ph.stripS} numberOfLines={1}>
          {last ? `${L(last.kimden)}: ${L(last.metin)}` : L("Mesajlar · Kafesgram · Gazete · Takvim")}
        </Text>
      </View>
      {unread.length ? (
        <View style={[ph.badge, { position: 'relative', top: 0, right: 0 }]}>
          <Text style={ph.badgeT}>{unread.length > 9 ? '9+' : unread.length}</Text>
        </View>
      ) : (
        <Icon name="chevron-right" size={20} color="#6b7280" />
      )}
    </Pressable>
  );
}

const ph = StyleSheet.create({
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
