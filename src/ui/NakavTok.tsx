// NakavTok ekranı: tam ekran dikey klip akışı (kaydırınca sıradaki nakavt), sağda beğeni / tepki / paylaş / takip,
// altta dövüşçü ve başlık. Paylaşım penceresi: tekrarın önizlemesi + hazır başlık seçimi.
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, Share, StyleSheet, Text, useWindowDimensions, View, type ViewToken } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { track } from '../analytics';
import { arenaSupported, arenaUid, deleteKlip, followerCount, following, followUser, klipFeed, klipReactions, likeKlip, myKlipState, postKlip, reactKlip, reportKlip, type FeedKind, type Klip } from '../arena';
import { buzz } from '../haptics';
import { L } from '../i18n';
import { CAPTIONS, clearDraft, myNakavName, setMyNakavName, closeNakavTok, fightOfClip, hiddenKlips, hideKlip, REACTIONS, SHARE_TICKETS, shareReward, useNakavTok, YOLTV, yolTvClips, type KlipDraft } from '../nakavtok';
import type { Appearance } from '../engine/types';
import { CageView } from './CageView';
import { Icon, SLANT } from './components';
import { FighterAvatar } from './FighterAvatar';
import { C, F } from './theme';
import type { Kit } from './rig';

const TABS: { k: FeedKind; t: () => string }[] = [
  { k: 'takip', t: () => L("Takip") },
  { k: 'yeni', t: () => L("Senin İçin") },
  { k: 'populer', t: () => L("Popüler") },
  { k: 'benim', t: () => L("Benim") },
];
const SITE = 'https://ozsstudio.dev';
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}B` : String(n));

export function NakavTokModal() {
  const s = useNakavTok();
  if (!s.open) return null;
  return (
    <Modal animationType="slide" onRequestClose={closeNakavTok} statusBarTranslucent>
      <Feed initial={s.tab} />
      {s.draft ? <Composer draft={s.draft} /> : null}
    </Modal>
  );
}

function Feed({ initial }: { initial: FeedKind }) {
  const { height: H } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const [tab, setTab] = useState<FeedKind>(initial);
  const [items, setItems] = useState<Klip[] | null>(null);
  const [active, setActive] = useState(0);
  const [me, setMe] = useState<string | null>(null);
  const [follows, setFollows] = useState<Set<string>>(new Set());
  const [reload, setReload] = useState(0);
  const draft = useNakavTok().draft;

  useEffect(() => {
    void arenaUid().then(setMe);
    void following().then((f) => setFollows(new Set(f)));
  }, []);
  // Paylaşım yapılınca "Benim" sekmesi yenilenir
  const lastDraft = useRef(draft);
  useEffect(() => {
    if (lastDraft.current && !draft) {
      setItems(null);
      setReload((r) => r + 1);
    }
    lastDraft.current = draft;
  }, [draft]);

  useEffect(() => {
    let alive = true;
    void klipFeed(tab).then((r) => {
      if (!alive) return;
      const gizli = hiddenKlips();
      const list = r.filter((k) => !gizli.has(k.id));
      // Akış seyrekken resmî YOL TV kanalı arayı doldurur (yalnızca "Senin İçin" ve "Popüler")
      const tv = tab === 'yeni' || tab === 'populer' ? yolTvClips().filter((k) => !gizli.has(k.id)) : [];
      setItems(list.length >= 8 ? list : [...list, ...tv.slice(0, Math.max(3, 8 - list.length))]);
    });
    track('nakavtok_tab', { tab });
    return () => {
      alive = false;
    };
  }, [tab, reload]);

  const [onView] = useState(() => ({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const v = viewableItems.find((x) => x.isViewable);
    if (v?.index != null) setActive(v.index);
  });
  const pickTab = (t: FeedKind) => {
    if (t === tab) return;
    setItems(null);
    setActive(0);
    setTab(t);
  };

  const toggleFollow = useCallback(async (u: string) => {
    const on = !follows.has(u);
    setFollows((f) => {
      const n = new Set(f);
      if (on) n.add(u);
      else n.delete(u);
      return n;
    });
    if (!(await followUser(u, on))) setFollows((f) => {
      const n = new Set(f);
      if (on) n.delete(u);
      else n.add(u);
      return n;
    });
  }, [follows]);

  const remove = (id: string) => setItems((l) => (l ? l.filter((k) => k.id !== id) : l));

  return (
    <View style={[st.root, { height: H }]}>
      {items === null ? (
        <View style={st.center}>
          <ActivityIndicator color={C.gold} />
        </View>
      ) : items.length === 0 ? (
        <Empty tab={tab} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(k) => k.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={H}
          getItemLayout={(_, i) => ({ length: H, offset: H * i, index: i })}
          onViewableItemsChanged={onView}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={3}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          renderItem={({ item, index }) => (
            <Page k={item} h={H} active={index === active} me={me} followed={follows.has(item.u)} onFollow={() => void toggleFollow(item.u)} onRemove={() => remove(item.id)} bottom={ins.bottom} />
          )}
        />
      )}
      {/* Üst: sekmeler ve kapat */}
      <LinearGradient colors={['#000000cc', '#00000000']} style={[st.top, { paddingTop: ins.top + 6 }]} pointerEvents="box-none">
        <Pressable onPress={closeNakavTok} hitSlop={10} style={st.close}>
          <Icon name="chevron-down" size={30} color="#fff" />
        </Pressable>
        <View style={st.tabs}>
          {TABS.map((t) => (
            <Pressable key={t.k} onPress={() => pickTab(t.k)} hitSlop={6}>
              <Text style={[st.tab, tab === t.k && st.tabOn]}>{t.t()}</Text>
              {tab === t.k ? <View style={st.tabBar} /> : null}
            </Pressable>
          ))}
        </View>
        <Text style={[st.logo, SLANT]} numberOfLines={1}>NAKAV<Text style={{ color: C.gold }}>TOK</Text></Text>
      </LinearGradient>
    </View>
  );
}

function Empty({ tab }: { tab: FeedKind }) {
  return (
    <View style={st.center}>
      <Icon name="play-box-multiple-outline" size={54} color={C.faint} />
      <Text style={st.emptyT}>{tab === 'takip' ? L("Henüz kimseyi takip etmiyorsun") : tab === 'benim' ? L("Henüz klip paylaşmadın") : L("Akış şimdilik boş")}</Text>
      <Text style={st.emptyD}>
        {tab === 'takip'
          ? L("Beğendiğin dövüşçünün profil resmindeki + ile takip et; nakavtları burada görünür.")
          : L("Bir maçı nakavtla kazan, tekrarın altındaki \"NakavTok'ta paylaş\"a dokun. Günün ilk paylaşımına {0} Arena bileti!", [SHARE_TICKETS])}
      </Text>
      {!arenaSupported() ? <Text style={st.emptyD}>{L("NakavTok mobil uygulamada.")}</Text> : null}
    </View>
  );
}

function Page({ k, h, active, me, followed, onFollow, onRemove, bottom }: { k: Klip; h: number; active: boolean; me: string | null; followed: boolean; onFollow: () => void; onRemove: () => void; bottom: number }) {
  const tv = k.u === YOLTV;
  const mine = !!me && k.u === me;
  const [loop, setLoop] = useState(0);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(k.b);
  const [reacted, setReacted] = useState<number | null>(null);
  const [rx, setRx] = useState(k.x);
  const [sheet, setSheet] = useState<'tepki' | 'menu' | null>(null);
  const [burst, setBurst] = useState(0);
  const [fans, setFans] = useState<number | null>(null);
  const lastTap = useRef(0);
  const [fs] = useState(() => fightOfClip(k));

  useEffect(() => {
    if (!active || tv) return;
    track('nakavtok_view', { tv: 0 });
    void myKlipState(k.id).then((s) => {
      setLiked(s.begendim);
      setReacted(s.tepki);
    });
    void followerCount(k.u).then(setFans);
  }, [active, k.id, k.u, tv]);
  // Tekrar bitince kısa bir aradan sonra başa sarar (döngü)
  const again = useCallback(() => {
    setTimeout(() => setLoop((n) => n + 1), 700);
  }, []);

  const like = async (on: boolean) => {
    if (tv) return;
    if (on === liked) return;
    setLiked(on);
    setLikes((n) => Math.max(0, n + (on ? 1 : -1)));
    if (on) buzz('hafif');
    if (!(await likeKlip(k.id, on))) {
      setLiked(!on);
      setLikes((n) => Math.max(0, n + (on ? -1 : 1)));
    }
  };
  const tap = () => {
    const t = Date.now();
    if (t - lastTap.current < 300) {
      setBurst((b) => b + 1);
      void like(true);
    }
    lastTap.current = t;
  };
  const share = () => {
    track('nakavtok_share_out');
    void Share.share({ message: L("{0}, {1} rakibini {2}. rauntta {3} ile devirdi! 🥊 YOL'daki NakavTok'ta izle: {4}", [k.ad, k.rk, k.r, k.y, SITE]) }).catch(() => undefined);
  };

  return (
    <View style={{ height: h, justifyContent: 'center' }}>
      <LinearGradient colors={['#1a0508', '#040405', '#000']} style={StyleSheet.absoluteFill} />
      <Pressable onPress={tap} style={{ width: '100%' }}>
        {active ? (
          <CageView
            key={`${k.id}-${loop}`}
            fs={fs}
            shown={1}
            pLook={k.pl as unknown as Appearance}
            oLook={k.ol as unknown as Appearance}
            pKitOverride={k.pk as Kit}
            oKitOverride={k.ok as Kit}
            arena={{ tier: (Math.max(0, Math.min(3, k.ar)) as 0 | 1 | 2 | 3) }}
            pBuild={k.pb}
            oBuild={k.ob}
            replayOnly
            noShare
            onReplayEnd={again}
          />
        ) : (
          <View style={st.poster}>
            <FighterAvatar look={k.pl as unknown as Appearance} size={120} ring={C.gold} />
          </View>
        )}
        {burst ? <Text key={burst} style={st.burst}>❤️</Text> : null}
      </Pressable>

      {/* Sağ sütun */}
      <View style={[st.side, { bottom: bottom + 110 }]}>
        <View style={{ alignItems: 'center' }}>
          <View style={st.avatarRing}>
            {tv ? (
              <View style={st.tvAvatar}>
                <Icon name="television-classic" size={26} color="#1f1605" />
              </View>
            ) : (
              <FighterAvatar look={k.pl as unknown as Appearance} size={48} ring={k.kl ? C.gold : '#fff'} />
            )}
          </View>
          {!tv && !mine ? (
            <Pressable onPress={onFollow} hitSlop={8} style={[st.follow, followed && { backgroundColor: '#333' }]}>
              <Icon name={followed ? 'check' : 'plus'} size={14} color="#fff" />
            </Pressable>
          ) : null}
        </View>
        {!tv ? (
          <>
            <SideBtn icon={liked ? 'heart' : 'heart-outline'} color={liked ? C.red : '#fff'} label={fmt(likes)} onPress={() => void like(!liked)} />
            <SideBtn icon="message-reply-text" label={fmt(rx)} onPress={() => setSheet('tepki')} />
          </>
        ) : null}
        <SideBtn icon="share" label={L("Paylaş")} onPress={share} />
        <SideBtn icon="dots-horizontal" label="" onPress={() => setSheet('menu')} />
      </View>

      {/* Alt bilgi */}
      <LinearGradient colors={['#00000000', '#000000dd']} style={[st.info, { paddingBottom: bottom + 22 }]} pointerEvents="none">
        <Text style={st.handle} numberOfLines={1}>
          {tv ? 'YOL TV' : `@${k.ad}`}
          {tv ? <Text style={st.official}>  {L("RESMÎ KANAL")}</Text> : k.kl ? <Text style={st.official}>  ✔</Text> : null}
          {fans != null && !tv ? <Text style={st.fans}>  · {L("{0} takipçi", [fmt(fans)])}</Text> : null}
        </Text>
        <Text style={st.cap} numberOfLines={2}>
          {tv ? L("Haftanın nakavtları: {0}", [k.ad]) : (CAPTIONS[k.c] ?? CAPTIONS[0])()}
        </Text>
        <Text style={st.meta} numberOfLines={1}>
          🥊 {k.y} · {L("{0}. raunt", [k.r])}
          {k.s ? ` ${k.s}` : ''} · {L("Rakip: {0}", [k.rk])}
        </Text>
        <Text style={st.line} numberOfLines={2}>“{k.l}”</Text>
      </LinearGradient>

      {sheet === 'tepki' ? (
        <ReactSheet
          k={k}
          mine={reacted}
          onClose={() => setSheet(null)}
          onReact={async (x) => {
            if (reacted != null || mine) return;
            setReacted(x);
            setRx((n) => n + 1);
            if (!(await reactKlip(k.id, x, myNakavName()))) {
              setReacted(null);
              setRx((n) => n - 1);
            }
          }}
          canReact={!mine}
        />
      ) : null}
      {sheet === 'menu' ? (
        <MenuSheet
          mine={mine}
          tv={tv}
          onClose={() => setSheet(null)}
          onHide={() => {
            hideKlip(k.id);
            setSheet(null);
            onRemove();
          }}
          onReport={() => {
            void reportKlip(k.id);
            hideKlip(k.id);
            track('nakavtok_report');
            setSheet(null);
            onRemove();
          }}
          onDelete={async () => {
            setSheet(null);
            if (await deleteKlip(k.id)) onRemove();
          }}
        />
      ) : null}
    </View>
  );
}

function SideBtn({ icon, label, color = '#fff', onPress }: { icon: Parameters<typeof Icon>[0]['name']; label: string; color?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={({ pressed }) => [st.sideBtn, pressed && { transform: [{ scale: 0.9 }] }]}>
      <Icon name={icon} size={34} color={color} />
      {label ? <Text style={st.sideT}>{label}</Text> : null}
    </Pressable>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <Pressable style={st.dim} onPress={onClose}>
      <Pressable style={[st.sheet, { paddingBottom: ins.bottom + 16 }]} onPress={() => undefined}>
        <View style={st.grab} />
        <Text style={st.sheetT}>{title}</Text>
        {children}
      </Pressable>
    </Pressable>
  );
}

function ReactSheet({ k, mine, canReact, onReact, onClose }: { k: Klip; mine: number | null; canReact: boolean; onReact: (x: number) => void; onClose: () => void }) {
  const [list, setList] = useState<{ x: number; ad: string; t: number }[] | null>(null);
  useEffect(() => {
    void klipReactions(k.id).then(setList);
  }, [k.id, mine]);
  return (
    <Sheet title={L("Tepkiler")} onClose={onClose}>
      {canReact ? (
        <View style={st.chips}>
          {REACTIONS.map((r, i) => (
            <Pressable key={r.e} disabled={mine != null} onPress={() => onReact(i)} style={[st.chip, mine === i && st.chipOn, mine != null && mine !== i && { opacity: 0.4 }]}>
              <Text style={st.chipT}>
                {r.e} {r.t()}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {mine != null ? <Text style={st.note}>{L("Tepkin gönderildi. Her klibe bir tepki verebilirsin.")}</Text> : null}
      <View style={{ maxHeight: 260 }}>
        {list === null ? (
          <ActivityIndicator color={C.gold} style={{ marginTop: 12 }} />
        ) : list.length === 0 ? (
          <Text style={st.note}>{L("İlk tepkiyi sen ver!")}</Text>
        ) : (
          <FlatList
            data={list}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
              <View style={st.row}>
                <Text style={st.rowE}>{REACTIONS[item.x]?.e ?? '🔥'}</Text>
                <Text style={st.rowAd} numberOfLines={1}>
                  {item.ad || L("Dövüşçü")}
                </Text>
                <Text style={st.rowT} numberOfLines={1}>
                  {REACTIONS[item.x]?.t() ?? ''}
                </Text>
              </View>
            )}
          />
        )}
      </View>
    </Sheet>
  );
}

function MenuSheet({ mine, tv, onHide, onReport, onDelete, onClose }: { mine: boolean; tv: boolean; onHide: () => void; onReport: () => void; onDelete: () => void; onClose: () => void }) {
  return (
    <Sheet title={L("Seçenekler")} onClose={onClose}>
      {mine ? (
        <MenuRow icon="delete-outline" t={L("Klibimi sil")} color={C.red} onPress={onDelete} />
      ) : (
        <>
          <MenuRow icon="eye-off-outline" t={L("İlgilenmiyorum (gizle)")} onPress={onHide} />
          {!tv ? <MenuRow icon="flag-outline" t={L("Şikâyet et (uygunsuz isim)")} color={C.red} onPress={onReport} /> : null}
        </>
      )}
    </Sheet>
  );
}
function MenuRow({ icon, t, color = C.text, onPress }: { icon: Parameters<typeof Icon>[0]['name']; t: string; color?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.menuRow, pressed && { backgroundColor: '#ffffff0d' }]}>
      <Icon name={icon} size={22} color={color} />
      <Text style={[st.menuT, { color }]}>{t}</Text>
    </Pressable>
  );
}

/** Paylaşım penceresi: tekrarın önizlemesi ve hazır başlık */
function Composer({ draft }: { draft: KlipDraft }) {
  const ins = useSafeAreaInsets();
  const [c, setC] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [loop, setLoop] = useState(0);
  const [preview] = useState(() => fightOfClip({ ...draft, id: 'onizleme', u: '', b: 0, x: 0, t: 0 }));
  const go = async () => {
    setBusy(true);
    setMsg('');
    const r = await postKlip({ ...draft, c });
    setBusy(false);
    if (r === 'sik') return setMsg(L("Çok sık paylaşıyorsun; biraz sonra tekrar dene."));
    if (!r) return setMsg(L("Bağlantı sorunu. Biraz sonra tekrar dene."));
    setMyNakavName(draft.ad);
    const n = shareReward();
    buzz('basari');
    setMsg(n ? L("Paylaşıldı! Günün ilk paylaşımı: +{0} Arena bileti", [n]) : L("Paylaşıldı!"));
    setTimeout(clearDraft, 1200);
  };
  return (
    <View style={[StyleSheet.absoluteFill, st.compose, { paddingTop: ins.top + 10, paddingBottom: ins.bottom + 16 }]}>
      <View style={st.composeHead}>
        <Pressable onPress={clearDraft} hitSlop={10}>
          <Icon name="close" size={26} color="#fff" />
        </Pressable>
        <Text style={st.composeT}>{L("Nakavtını paylaş")}</Text>
        <View style={{ width: 26 }} />
      </View>
      <View style={{ marginTop: 6 }}>
        <CageView
          key={loop}
          fs={preview}
          shown={1}
          pLook={draft.pl as unknown as Appearance}
          oLook={draft.ol as unknown as Appearance}
          pKitOverride={draft.pk as Kit}
          oKitOverride={draft.ok as Kit}
          arena={{ tier: (Math.max(0, Math.min(3, draft.ar)) as 0 | 1 | 2 | 3) }}
          pBuild={draft.pb}
          oBuild={draft.ob}
          replayOnly
          noShare
          onReplayEnd={() => setTimeout(() => setLoop((n) => n + 1), 700)}
        />
      </View>
      <Text style={st.meta}>
        🥊 {draft.ad} · {draft.y} · {L("{0}. raunt", [draft.r])} · {L("Rakip: {0}", [draft.rk])}
      </Text>
      <Text style={st.pickT}>{L("Başlık seç")}</Text>
      <View style={st.chips}>
        {CAPTIONS.map((t, i) => (
          <Pressable key={i} onPress={() => setC(i)} style={[st.chip, c === i && st.chipOn]}>
            <Text style={st.chipT}>{t()}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      {msg ? <Text style={[st.note, { textAlign: 'center' }]}>{msg}</Text> : null}
      <Pressable disabled={busy} onPress={() => void go()} style={({ pressed }) => [st.post, (pressed || busy) && { opacity: 0.8 }]}>
        <LinearGradient colors={['#f7d57a', '#c8902e']} style={st.postIn}>
          {busy ? <ActivityIndicator color="#1f1605" /> : <Text style={st.postT}>{L("PAYLAŞ")}</Text>}
        </LinearGradient>
      </Pressable>
      <Text style={st.small}>{L("Klipte yalnızca dövüşçü adın, görünümün ve nakavt anı görünür. Herkes izleyebilir.")}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  root: { backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 10 },
  emptyT: { color: C.text, fontFamily: F.display, fontSize: 20, textAlign: 'center' },
  emptyD: { color: C.dim, fontFamily: F.body, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 12, paddingBottom: 18, flexDirection: 'row', alignItems: 'center' },
  close: { width: 36 },
  tabs: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 16 },
  tab: { color: '#ffffffaa', fontFamily: F.bold, fontSize: 15 },
  tabOn: { color: '#fff' },
  tabBar: { height: 3, borderRadius: 2, backgroundColor: C.gold, marginTop: 4, alignSelf: 'center', width: 22 },
  logo: { color: '#fff', fontFamily: F.display, fontSize: 13, letterSpacing: 1, width: 84, textAlign: 'right' },
  poster: { height: 250, alignItems: 'center', justifyContent: 'center' },
  burst: { position: 'absolute', alignSelf: 'center', top: 80, fontSize: 84 },
  side: { position: 'absolute', right: 10, alignItems: 'center', gap: 18 },
  avatarRing: { borderRadius: 30, borderWidth: 2, borderColor: '#fff', overflow: 'hidden' },
  tvAvatar: { width: 48, height: 48, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  follow: { marginTop: -10, width: 22, height: 22, borderRadius: 11, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  sideBtn: { alignItems: 'center' },
  sideT: { color: '#fff', fontFamily: F.semi, fontSize: 12, marginTop: 2, textShadowColor: '#000', textShadowRadius: 4 },
  info: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingLeft: 14, paddingRight: 80, paddingTop: 40, gap: 4 },
  handle: { color: '#fff', fontFamily: F.bold, fontSize: 16 },
  official: { color: C.gold, fontFamily: F.display, fontSize: 11, letterSpacing: 1 },
  fans: { color: '#ffffffaa', fontFamily: F.body, fontSize: 12 },
  cap: { color: '#fff', fontFamily: F.medium, fontSize: 15 },
  meta: { color: '#ffffffcc', fontFamily: F.semi, fontSize: 13, marginTop: 2, textAlign: 'left' },
  line: { color: '#ffffff99', fontFamily: F.body, fontSize: 12, fontStyle: 'italic' },
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#00000088', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#121317', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, gap: 10 },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#ffffff33' },
  sheetT: { color: C.text, fontFamily: F.display, fontSize: 17, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: C.border, backgroundColor: '#ffffff0a', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  chipOn: { borderColor: C.gold, backgroundColor: '#f2c14e22' },
  chipT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  note: { color: C.dim, fontFamily: F.body, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#ffffff0d' },
  rowE: { fontSize: 20 },
  rowAd: { color: C.text, fontFamily: F.semi, fontSize: 13, maxWidth: 130 },
  rowT: { color: C.dim, fontFamily: F.body, fontSize: 13, flex: 1 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 6, borderRadius: 10 },
  menuT: { fontFamily: F.semi, fontSize: 15 },
  compose: { backgroundColor: '#07070a', paddingHorizontal: 16, gap: 10 },
  composeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  composeT: { color: C.text, fontFamily: F.display, fontSize: 18 },
  pickT: { color: C.dim, fontFamily: F.display, fontSize: 12, letterSpacing: 1.5, marginTop: 6 },
  post: { borderRadius: 14, overflow: 'hidden' },
  postIn: { paddingVertical: 15, alignItems: 'center' },
  postT: { color: '#1f1605', fontFamily: F.display, fontSize: 18, letterSpacing: 1 },
  small: { color: C.faint, fontFamily: F.body, fontSize: 11, textAlign: 'center' },
});
