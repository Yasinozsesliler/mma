// Online Arena: dövüşçün sunucuda durur, başka oyuncular ona karşı dövüşür; sen de onların dövüşçüleriyle kapışırsın.
// Puan (Elo) ligini belirler; haftalık sezon puanı sıralamaya yazılır. Her maç bir bilet: günde 5 ücretsiz, reklamla
// +3, istersen bilet paketi. Biletler güç vermez; yalnızca daha çok maç.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../analytics';
import { useSoundScene } from '../audio';
import { arenaFighterKey, arenaSupported, enterArena, findOpponents, leagueOf, reportFight, seasonEnds, weeklyRank, weeklyTop, type ArenaPlayer, type Defense } from '../arena';
import { addAdTicket, AD_PER_DAY, FREE_PER_DAY, refundTicket, spendTicket, useTickets } from '../arenaTickets';
import { finishFight } from '../engine/career';
import { isCoach } from '../engine/coachMode';
import { endDreamFight, heavierClass, studioGame, type DreamFighter } from '../engine/dreamFight';
import type { GameState, PlanKey } from '../engine/types';
import { L } from '../i18n';
import { buy, buyErrorText, maybeArenaInterstitial, MONETIZATION, noteArenaFight, prepareArenaInterstitial, PURCHASES, usePrice } from '../monetization';
import { TICKET_SKUS } from '../monetization/skus';
import { myLegendOf, useMyLegends } from '../myLegends';
import { getPref, setPref } from '../prefs';
import { AdOffer } from './AdOffer';
import { ArenaHero, DefenseRow, leagueName, OpponentCard, Podium, Section, VersusBanner } from './ArenaParts';
import { Compare } from './Compare';
import { Button, Card, Icon, Screen, SLANT, Title, upName } from './components';
import { resultText } from './DailyScreen';
import { FighterAvatar } from './FighterAvatar';
import { FightScreen } from './FightScreen';
import { PlanPicker } from './PlanPicker';
import { C, F } from './theme';

type Sonuc = 'G' | 'M' | 'B';
const fname = (f: DreamFighter) => `${f.ad} ${f.soyad}`;
/** Başlayıp bitmeyen maç: uygulama ortada kapatılırsa bir sonraki girişte mağlubiyet sayılır (kaybederken çıkmak işe yaramasın). */
const OPEN = 'yol_arena_acik';


function left(ms: number) {
  const h = Math.max(0, Math.floor(ms / 3_600_000));
  return h >= 24 ? L("{0} gün {1} sa", [Math.floor(h / 24), h % 24]) : L("{0} sa {1} dk", [h, Math.floor((ms % 3_600_000) / 60_000)]);
}

export function ArenaScreen({ saves, onExit }: { saves: (GameState | null)[]; onExit: () => void }) {
  const legends = useMyLegends();
  const mine: DreamFighter[] = [];
  [...saves.filter((s): s is GameState => !!s && !isCoach(s)).map(myLegendOf), ...legends].forEach((f) => {
    if (!mine.some((x) => x.key === f.key)) mine.push(f);
  });
  const [secili, setSecili] = useState(() => mine.find((f) => f.key === arenaFighterKey())?.key ?? mine[0]?.key ?? null);
  const [me, setMe] = useState<ArenaPlayer | null>(null);
  const [savunmalar, setSavunmalar] = useState<Defense[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [rakipler, setRakipler] = useState<ArenaPlayer[] | null>(null);
  const [rakip, setRakip] = useState<ArenaPlayer | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [son, setSon] = useState<{ sonuc: Sonuc; yontem: string; raunt: number; delta: number | null } | null>(null);
  const [tab, setTab] = useState<'lobi' | 'sira'>('lobi');
  const [rank, setRank] = useState<number | null>(null);
  const gRef = useRef<GameState | null>(null);
  const t = useTickets();
  const [now] = useState(() => Date.now());

  useEffect(() => {
    track('arena_open');
  }, []);
  useEffect(() => {
    if (me) void weeklyRank(me).then(setRank);
  }, [me]);

  if (!arenaSupported())
    return (
      <Screen footer={<Button label={L("Menüye dön")} icon="arrow-left" tone="ghost" onPress={onExit} />}>
        <Title art="tribun" kicker={L("🏟️ ONLINE ARENA")}>{L("Arena")}</Title>
        <Text style={st.hint}>{L("Online Arena yalnızca mobil uygulamada (App Store ve Google Play) oynanabilir.")}</Text>
      </Screen>
    );

  const enter = async (f: DreamFighter) => {
    setBusy(true);
    setMsg('');
    const r = await enterArena(f);
    if (!r) {
      setBusy(false);
      return setMsg(L("Arena'ya bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene."));
    }
    let cur = r.me;
    // Yarım bırakılan maç
    const open = getPref(OPEN);
    if (open) {
      setPref(OPEN, '');
      try {
        const o = JSON.parse(open) as ArenaPlayer;
        const x = await reportFight(cur, o, 'M');
        if (x) {
          cur = x.me;
          setMsg(L("Yarım bırakılan maç mağlubiyet sayıldı ({0} puan).", [x.delta]));
        }
      } catch {}
    }
    setMe(cur);
    setSavunmalar(r.savunmalar);
    setBusy(false);
  };

  const search = async () => {
    if (!me) return;
    setBusy(true);
    setMsg('');
    const list = await findOpponents(me);
    setBusy(false);
    if (!list.length) return setMsg(L("Şu an rakip bulunamadı. Biraz sonra tekrar dene."));
    setRakipler(list);
    track('arena_search', { n: list.length });
  };

  const act = (fn: (s: GameState) => void) => {
    const cur = gRef.current;
    if (!cur) return;
    if (fn === finishFight) {
      const r = cur.pending.dovus!.sonuc!;
      const sonuc: Sonuc = r.kazanan === 'p' ? 'G' : r.kazanan === 'o' ? 'M' : 'B';
      endDreamFight();
      noteArenaFight();
      gRef.current = null;
      setGame(null);
      setSon({ sonuc, yontem: r.yontem, raunt: r.raunt, delta: null });
      if (me && rakip)
        void reportFight(me, rakip, sonuc).then((x) => {
          setPref(OPEN, '');
          if (!x) {
            refundTicket();
            return setMsg(L("Sonuç sunucuya kaydedilemedi; biletin geri verildi."));
          }
          setMe(x.me);
          setSon((s) => (s ? { ...s, delta: x.delta } : s));
        });
      return;
    }
    fn(cur);
    const copy = { ...cur };
    gRef.current = copy;
    setGame(copy);
  };

  /** Sonuç ekranından çıkış: sırası geldiyse önce geçiş reklamı. */
  const leaveResult = async (again: boolean) => {
    await maybeArenaInterstitial();
    setSon(null);
    setRakip(null);
    setRakipler(null);
    if (again) void search();
  };

  const start = (plan: PlanKey) => {
    const ben = mine.find((f) => f.key === secili);
    if (!ben || !rakip) return;
    if (!spendTicket()) return setMsg(L("Biletin kalmadı. Reklam izleyerek ya da bilet paketiyle devam edebilirsin."));
    setPref(OPEN, JSON.stringify(rakip));
    prepareArenaInterstitial();
    track('arena_fight_start', { plan });
    const s = studioGame(ben, rakip.f, heavierClass(ben.siklet, rakip.f.siklet), plan);
    gRef.current = s;
    setSon(null);
    setGame(s);
  };

  if (game) return <ArenaFight s={game} act={act} />;

  const ben = mine.find((f) => f.key === secili) ?? null;

  // Sonuç
  if (son && rakip && ben && me) {
    const lig = leagueOf(me.puan);
    return (
      <Screen
        footer={
          <View style={{ gap: 8 }}>
            <Button label={L("Yeni rakip bul")} icon="sword-cross" tone="red" onPress={() => void leaveResult(true)} />
            <Button label={L("Arena'ya dön")} icon="arrow-left" tone="ghost" onPress={() => void leaveResult(false)} />
          </View>
        }
      >
        <Versus a={ben} b={rakip.f} />
        <View style={st.result}>
          <Text style={st.grade}>{son.sonuc === 'G' ? '🏆' : son.sonuc === 'B' ? '🤝' : '💪'}</Text>
          <Text style={[st.resTitle, SLANT, { color: son.sonuc === 'G' ? C.gold : son.sonuc === 'B' ? C.dim : C.red }]}>
            {resultText({ skor: 0, sonuc: son.sonuc, yontem: son.yontem as never, raunt: son.raunt })}
          </Text>
          {son.delta == null ? (
            <ActivityIndicator color={C.gold} />
          ) : (
            <Text style={[st.delta, { color: son.delta >= 0 ? C.green : C.red }]}>
              {son.delta >= 0 ? '+' : ''}
              {son.delta} {L("puan")} · {me.puan}
            </Text>
          )}
          <Text style={[st.meta, { color: lig.renk }]}>{leagueName(lig)}</Text>
          {msg ? <Text style={st.msg}>{msg}</Text> : null}
        </View>
      </Screen>
    );
  }

  // Plan seçimi
  if (rakip && ben)
    return (
      <Screen footer={<Button label={L("Geri")} icon="arrow-left" tone="ghost" onPress={() => setRakip(null)} />}>
        {me ? <VersusBanner ben={ben} me={me} r={rakip} /> : null}
        <Section>{L("Güç karşılaştırması")}</Section>
        <Compare me={ben.stats} opp={rakip.f.stats} oppLabel={upName(rakip.f.soyad, rakip.f.uyruk)} />
        {msg ? <Text style={st.msg}>{msg}</Text> : null}
        <Section>{L("Oyun planını seç")}</Section>
        <ArenaPlan ben={ben} rakip={rakip.f} onPick={start} />
      </Screen>
    );

  // Dövüşçü seçimi ve giriş
  if (!me)
    return (
      <Screen footer={<Button label={L("Menüye dön")} icon="arrow-left" tone="ghost" onPress={onExit} />}>
        <Title art="tribun" kicker={L("🏟️ ONLINE ARENA")} sub={L("Gerçek oyuncuların dövüşçüleriyle kapış. Sen yokken de dövüşçün Arena'da savunma yapar.")}>
          {L("Arena")}
        </Title>
        {mine.length === 0 ? <Text style={st.hint}>{L("Arena'ya girmek için önce bir kariyer başlat.")}</Text> : null}
        {mine.length ? <Text style={st.pick}>{L("ARENA DÖVÜŞÇÜN")}</Text> : null}
        <View style={st.grid}>
          {mine.map((f) => (
            <Pressable key={f.key} onPress={() => setSecili(f.key)} style={[st.cell, secili === f.key && { borderColor: C.gold }]}>
              <FighterAvatar look={f.gorunum} size={52} />
              <Text style={st.cellName} numberOfLines={1}>
                {upName(f.soyad, f.uyruk)}
              </Text>
              <Text style={st.cellMeta}>
                {f.rekor.g}-{f.rekor.m}-{f.rekor.b}
              </Text>
            </Pressable>
          ))}
        </View>
        {msg ? <Text style={st.msg}>{msg}</Text> : null}
        {ben ? <Button label={busy ? L("Bağlanıyor…") : L("Arena'ya gir")} icon="stadium" tone="gold" disabled={busy} onPress={() => void enter(ben)} /> : null}
        <Text style={st.note}>{L("Dövüşçünün adı, görünümü ve istatistikleri diğer oyunculara görünür.")}</Text>
      </Screen>
    );

  return (
    <Screen footer={<Button label={L("Menüye dön")} icon="arrow-left" tone="ghost" onPress={onExit} />}>
      <ArenaHero me={me} ben={ben} rank={rank} seasonLeft={left(seasonEnds(now) - now)} />

      <View style={st.tabs}>
        {(['lobi', 'sira'] as const).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[st.tab, tab === k && st.tabOn]}>
            <Icon name={k === 'lobi' ? 'sword-cross' : 'trophy'} size={15} color={tab === k ? '#1f1605' : C.dim} />
            <Text style={[st.tabText, tab === k && { color: '#1f1605' }]}>{k === 'lobi' ? L("Dövüş") : L("Haftalık sıralama")}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'sira' ? (
        <Leaderboard me={me} rank={rank} />
      ) : (
        <>
          <Tickets />
          {msg ? <Text style={st.msg}>{msg}</Text> : null}

          {savunmalar.length ? (
            <>
              <Section>{L("Sen yokken")}</Section>
              <View style={st.feed}>
                {savunmalar.slice(0, 8).map((d) => (
                  <DefenseRow key={d.id} rakip={d.rakip} kazandin={d.kazandin} p={d.p} />
                ))}
              </View>
            </>
          ) : null}

          {rakipler ? (
            <>
              <Section>{L("Rakibini seç")}</Section>
              {rakipler.map((r) => (
                <OpponentCard
                  key={r.uid}
                  r={r}
                  me={me}
                  onPress={() => {
                    if (t.total <= 0) return setMsg(L("Biletin kalmadı. Reklam izleyerek ya da bilet paketiyle devam edebilirsin."));
                    setMsg('');
                    setRakip(r);
                  }}
                />
              ))}
              <Button label={L("Başka rakipler")} icon="refresh" tone="ghost" disabled={busy} onPress={() => void search()} />
            </>
          ) : (
            <View style={{ marginTop: 14 }}>
              <Button label={busy ? L("Aranıyor…") : L("Rakip bul")} icon="sword-cross" tone="red" disabled={busy} onPress={() => void search()} />
            </View>
          )}
          <Text style={st.note}>{L("Kazandığın maç puan getirir; yenilirsen puan kaybedersin. Sen yokken dövüşçüne saldıranlar da puanını etkiler.")}</Text>
        </>
      )}
    </Screen>
  );
}

function Tickets() {
  const t = useTickets();
  const [msg, setMsg] = useState('');
  return (
    <View style={st.tk}>
      <View style={st.tkRow}>
        <View style={st.tkIcon}>
          <Icon name="ticket-confirmation" size={22} color="#1f1605" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.tkBig}>
            {t.total} <Text style={st.tkUnit}>{L("BİLET")}</Text>
          </Text>
          <Text style={st.tkSub}>
            {L("Bugün {0} ücretsiz", [t.free])}
            {t.bought ? ` · ${L("{0} paketten", [t.bought])}` : ''}
          </Text>
        </View>
        <View style={st.tkDots}>
          {Array.from({ length: FREE_PER_DAY }, (_, i) => (
            <View key={i} style={[st.tkDot, i < Math.min(t.free, FREE_PER_DAY) && st.tkDotOn]} />
          ))}
        </View>
      </View>
      <Text style={st.tkHint}>{L("Her gün {0} ücretsiz bilet yenilenir.", [FREE_PER_DAY])}</Text>
      {MONETIZATION && t.ads > 0 ? (
        <AdOffer
          icon="ticket"
          yer="arena_bilet"
          title={L("+1 bilet")}
          desc={L("Bugün {0}/{1} hakkın kaldı", [t.ads, AD_PER_DAY])}
          onReward={() => {
            if (addAdTicket()) track('arena_ticket_ad');
          }}
        />
      ) : null}
      {PURCHASES ? (
        <View style={st.packs}>
          {Object.entries(TICKET_SKUS).map(([sku, n], i) => (
            <Pack key={sku} sku={sku} n={n} best={i === 1} onMsg={setMsg} />
          ))}
        </View>
      ) : null}
      {msg ? <Text style={st.msg}>{msg}</Text> : null}
    </View>
  );
}

function Pack({ sku, n, best, onMsg }: { sku: string; n: number; best?: boolean; onMsg: (s: string) => void }) {
  const price = usePrice(sku);
  const [busy, setBusy] = useState(false);
  // Fiyat mağazadan gelmediyse (ürün henüz tanımlı değil ya da bağlantı yok) paket gösterilmez
  if (!price) return null;
  return (
    <Pressable
      disabled={busy}
      onPress={async () => {
        setBusy(true);
        onMsg('');
        const r = await buy(sku);
        setBusy(false);
        if (r === 'ok') onMsg(L("🎟️ {0} bilet eklendi!", [n]));
        else if (r === 'hata') onMsg(buyErrorText());
      }}
      style={({ pressed }) => [st.pack, best && st.packBest, (pressed || busy) && { opacity: 0.7 }]}
    >
      {best ? <Text style={st.packTag}>{L("EN POPÜLER")}</Text> : null}
      <Text style={st.packN}>🎟️ {n}</Text>
      <Text style={st.packP}>{busy ? '…' : price}</Text>
    </Pressable>
  );
}

function Leaderboard({ me, rank }: { me: ArenaPlayer; rank: number | null }) {
  const [list, setList] = useState<ArenaPlayer[] | null>(null);
  useEffect(() => {
    void weeklyTop(50).then(setList);
  }, []);
  return <Podium list={list} me={me} rank={rank} />;
}

function ArenaFight({ s, act }: { s: GameState; act: (fn: (s: GameState) => void) => void }) {
  useSoundScene('fight');
  return <FightScreen s={s} act={act} />;
}

function ArenaPlan({ ben, rakip, onPick }: { ben: DreamFighter; rakip: DreamFighter; onPick: (p: PlanKey) => void }) {
  const [preview] = useState(() => studioGame(ben, rakip, heavierClass(ben.siklet, rakip.siklet), 'ayakta'));
  useEffect(() => endDreamFight(), []);
  return <PlanPicker s={preview} onPick={onPick} />;
}

function Versus({ a, b }: { a: DreamFighter; b: DreamFighter }) {
  return (
    <Card>
      <View style={st.vs}>
        {[a, b].map((f, i) => (
          <View key={f.key} style={st.side}>
            <FighterAvatar look={f.gorunum} size={78} ring={i === 0 ? C.red : C.blue} />
            <Text style={[st.name, SLANT]} numberOfLines={2}>
              {upName(fname(f), f.uyruk)}
            </Text>
            <Text style={st.meta}>
              {f.rekor.g}-{f.rekor.m}-{f.rekor.b}
            </Text>
          </View>
        ))}
      </View>
      <Text style={st.vsText}>VS</Text>
    </Card>
  );
}

const st = StyleSheet.create({
  kicker: { color: C.gold, fontFamily: F.semi, fontSize: 11, letterSpacing: 1.5, marginBottom: 8 },
  msg: { color: C.gold, fontFamily: F.semi, fontSize: 13, lineHeight: 19, marginVertical: 8 },
  hint: { color: C.dim, fontFamily: F.body, fontSize: 12.5, lineHeight: 18, marginBottom: 6 },
  note: { color: C.faint, fontFamily: F.body, fontSize: 11, lineHeight: 16, marginTop: 10 },
  pick: { color: C.gold, fontFamily: F.display, fontSize: 14, letterSpacing: 1, marginTop: 12, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 10, marginBottom: 8 },
  rowName: { color: C.text, fontFamily: F.display, fontSize: 14 },
  win: { fontFamily: F.bold, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6, marginBottom: 12 },
  cell: { width: '31%', flexGrow: 1, alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 8, gap: 3 },
  cellName: { color: C.text, fontFamily: F.display, fontSize: 13, marginTop: 4, maxWidth: '100%' },
  cellMeta: { color: C.dim, fontFamily: F.semi, fontSize: 10 },
  meRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  big: { fontFamily: F.display, fontSize: 30 },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, marginBottom: 12 },
  tab: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'center', borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  tabOn: { backgroundColor: C.gold },
  tabText: { color: C.dim, fontFamily: F.bold, fontSize: 12.5 },
  feed: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 12 },
  tk: { backgroundColor: '#100d06', borderWidth: 1, borderColor: C.goldDeep + '88', borderRadius: 16, padding: 14 },
  tkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tkIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  tkBig: { color: C.gold, fontFamily: F.display, fontSize: 26 },
  tkUnit: { color: C.dim, fontFamily: F.semi, fontSize: 11, letterSpacing: 1.4 },
  tkSub: { color: C.dim, fontFamily: F.medium, fontSize: 11.5 },
  tkDots: { flexDirection: 'row', gap: 4 },
  tkDot: { width: 8, height: 14, borderRadius: 2, backgroundColor: '#ffffff18' },
  tkDotOn: { backgroundColor: C.gold },
  tkHint: { color: C.faint, fontFamily: F.body, fontSize: 11, marginTop: 8 },
  packBest: { borderColor: C.gold, backgroundColor: '#2a2210' },
  packTag: { position: 'absolute', top: -9, backgroundColor: C.gold, color: '#1f1605', fontFamily: F.bold, fontSize: 8.5, letterSpacing: 0.8, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: 'hidden' },
  ticketRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  ticketBig: { color: C.gold, fontFamily: F.display, fontSize: 24 },
  packs: { flexDirection: 'row', gap: 8, marginTop: 12 },
  pack: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: C.goldDeep + '99', borderRadius: 12, paddingVertical: 11, backgroundColor: '#15120a' },
  packN: { color: C.text, fontFamily: F.bold, fontSize: 14 },
  packP: { color: C.gold, fontFamily: F.semi, fontSize: 12, marginTop: 2 },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingHorizontal: 4, borderRadius: 8 },
  lbNo: { width: 24, color: C.dim, fontFamily: F.display, fontSize: 14, textAlign: 'center' },
  lbName: { flex: 1, color: C.text, fontFamily: F.semi, fontSize: 13 },
  lbHp: { color: C.gold, fontFamily: F.bold, fontSize: 13 },
  vs: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  side: { flex: 1, alignItems: 'center', gap: 6 },
  vsText: { position: 'absolute', alignSelf: 'center', top: 40, color: C.gold, fontFamily: F.display, fontSize: 22 },
  name: { color: C.text, fontFamily: F.display, fontSize: 15, textAlign: 'center' },
  meta: { color: C.dim, fontFamily: F.semi, fontSize: 12 },
  result: { alignItems: 'center', paddingVertical: 14, gap: 6 },
  grade: { fontSize: 56 },
  resTitle: { fontFamily: F.display, fontSize: 26, textAlign: 'center' },
  delta: { fontFamily: F.display, fontSize: 22 },
});
