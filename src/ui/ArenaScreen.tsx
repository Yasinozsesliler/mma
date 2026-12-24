// Online Arena: dövüşçün sunucuda durur, başka oyuncular ona karşı dövüşür; sen de onların dövüşçüleriyle kapışırsın.
// Puan (Elo) ligini belirler; haftalık sezon puanı sıralamaya yazılır. Her maç bir bilet: günde 5 ücretsiz, reklamla
// +3, istersen bilet paketi. Biletler güç vermez; yalnızca daha çok maç.
import { InviteCard } from './InviteCard';
import { claimArenaRewards, type Reward } from '../arenaRewards';
import { ArenaRewardsCard } from './ArenaRewardsCard';
import { askReview } from '../review';
import { kitFromIds } from '../cosmetics';
import { setOppKit } from './oppKit';
import type { Kit } from './rig';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../analytics';
import { useSoundScene } from '../audio';
import { noteArenaWin } from '../arenaCareer';
import { claimComeback, claimKing, claimSeasonBelt, markSeasonReportShown, noteBest, noteSeasonFight, noteSeasonRank, pendingLadder, pendingSeasonReport, prevSeasonId, seasonId, type SeasonCard } from '../arenaSeason';
import { ExtraBoards, LadderBanner, LastChampion, SeasonReport, SeasonRoadCard } from './ArenaSeasonViews';
import { starterFighter } from '../arenaBots';
import { lastSeasonTop, arenaFighterKey, arenaSupported, myCountry, activeTourney, arenaBanned, claimEventBonus, claimGifts, claimInviteRewards, doubleActive, enterArena, liveConfig, liveNotice, tourneyTop, type LiveCfg, type Tourney as SpecialTourney, featureMe, findOpponents, getPlayer, reportFight, seasonEnds, weeklyRank, weeklyTop, type ArenaPlayer, type Defense } from '../arena';
import { addAdTicket, AD_PER_DAY, FREE_PER_DAY, freeDay, PREMIUM_DAILY_TICKETS, refundTicket, spendTicket, useTickets } from '../arenaTickets';
import { finishFight } from '../engine/career';
import { isCoach } from '../engine/coachMode';
import { cosmeticById } from '../engine/cosmetics';
import { endDreamFight, heavierClass, studioGame, type DreamFighter } from '../engine/dreamFight';
import type { GameState, PlanKey, Stats } from '../engine/types';
import { L } from '../i18n';
import { buy, buyErrorText, maybeArenaInterstitial, clubAvailable, maybeOfferClub, MONETIZATION, openClub, useClub, CLUB_DAILY_TICKETS, noteArenaFight, openShop, prepareArenaInterstitial, PURCHASES, usePremium, usePrice } from '../monetization';
import { TICKET_SKUS } from '../monetization/skus';
import { myLegendOf, useMyLegends } from '../myLegends';
import { getPref, setPref } from '../prefs';
import { AdOffer } from './AdOffer';
import { ClubCard } from './ClubScreen';
import { ArenaHero, DefenseRow, OpponentCard, Podium, Section, VersusBanner } from './ArenaParts';
import { Compare } from './Compare';
import { Button, Icon, Screen, Title, upName } from './components';
import { FighterAvatar } from './FighterAvatar';
import { FightScreen } from './FightScreen';
import { PlanPicker } from './PlanPicker';
import { ArenaResult, recordArenaResult, type ArenaStats } from './ArenaResult';
import { ArenaModes, FighterProfile, TourneyBracket } from './ArenaOnline';
import { HofList } from './RetireHub';
import { applyTourney, enterTourney, loadTourney, type Tourney, type TourneyEvent } from '../arenaTourney';
import { C, F } from './theme';

/** Rakibin kozmetiği yoksa ya da eksikse kalan kısım mavi köşe rengi */
const OPP_BASE = { shorts: '#1f4fbf', trim: '#ffffff', glove: '#1740a8' };

type Sonuc = 'G' | 'M' | 'B';
/** Başlayıp bitmeyen maç: uygulama ortada kapatılırsa bir sonraki girişte mağlubiyet sayılır (kaybederken çıkmak işe yaramasın). */
const OPEN = 'yol_arena_acik';
const OPEN_T = 'yol_arena_turnuva_acik';
const STARTER = 'yol_arena_hazir';


function left(ms: number) {
  const h = Math.max(0, Math.floor(ms / 3_600_000));
  return h >= 24 ? L("{0} gün {1} sa", [Math.floor(h / 24), h % 24]) : L("{0} sa {1} dk", [h, Math.floor((ms % 3_600_000) / 60_000)]);
}

export function ArenaScreen({ saves, onExit }: { saves: (GameState | null)[]; onExit: () => void }) {
  const legends = useMyLegends();
  const mine: DreamFighter[] = [];
  [...saves.filter((s): s is GameState => !!s && !isCoach(s) && s.spor !== 'boks').map(myLegendOf), ...legends].forEach((f) => {
    if (!mine.some((x) => x.key === f.key)) mine.push(f);
  });
  // Kariyeri olmayan oyuncu kapıdan dönmesin: hazır dövüşçü (Arena'ya onunla girdiyse kariyer başlatsa da kalır)
  const [starter] = useState(() => {
    let seed = Number(getPref(STARTER)) || 0;
    if (!seed) {
      seed = 1 + Math.floor(Math.random() * 1e9);
      setPref(STARTER, String(seed));
    }
    return starterFighter(seed, myCountry());
  });
  const sadeceHazir = mine.length === 0;
  if (sadeceHazir || arenaFighterKey() === starter.key) mine.push(starter);
  const [secili, setSecili] = useState(() => mine.find((f) => f.key === arenaFighterKey())?.key ?? mine[0]?.key ?? null);
  const [me, setMe] = useState<ArenaPlayer | null>(null);
  const [savunmalar, setSavunmalar] = useState<Defense[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [live, setLive] = useState<LiveCfg | null>(null);
  const [ozel, setOzel] = useState<SpecialTourney | null>(null);
  const [rakipler, setRakipler] = useState<ArenaPlayer[] | null>(null);
  const [rakip, setRakip] = useState<ArenaPlayer | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [son, setSon] = useState<{ sonuc: Sonuc; yontem: string; raunt: number; delta: number | null } | null>(null);
  /** Maç sonu ekranı için: motor istatistikleri, maç öncesi puan ve sıra, aranızdaki geçmiş, seri */
  const [ozet, setOzet] = useState<{ st: ArenaStats | null; eski: number; rankOnce: number | null; h2h: [number, number, number]; seri: number } | null>(null);
  const [tab, setTab] = useState<'lobi' | 'sira'>('lobi');
  const [rank, setRank] = useState<number | null>(null);
  /** mac: normal (bilet + puan) · rovans: reklamla biletsiz, puanlı · deneme: reklamla, puan değişmez */
  const [mode, setMode] = useState<'mac' | 'rovans' | 'deneme' | 'dostluk' | 'turnuva'>('mac');
  /** Puan ve sıralamayı etkilemeyen maçlar */
  const puansiz = mode === 'deneme' || mode === 'dostluk' || mode === 'turnuva';
  const [profil, setProfil] = useState<ArenaPlayer | null>(null);
  const [tourney, setTourney] = useState<Tourney | null>(() => loadTourney());
  const [agac, setAgac] = useState(false);
  const [hofOpen, setHofOpen] = useState(false);
  const [tEv, setTEv] = useState<TourneyEvent | null>(null);
  const gRef = useRef<GameState | null>(null);
  const t = useTickets();
  const [now] = useState(() => Date.now());
  const [rovanslar, setRovanslar] = useState<string[]>([]);
  const [odul, setOdul] = useState<Reward[]>([]);
  const [karne, setKarne] = useState<SeasonCard | null>(null);
  const [lad, setLad] = useState(() => pendingLadder());
  const [yolTick, setYolTick] = useState(0);

  // Arena'dan çıkınca rakip kıyafeti diğer maçlara taşınmasın
  useEffect(() => () => setOppKit(null), []);
  useEffect(() => {
    if (me)
      void weeklyRank(me).then((r) => {
        setRank(r);
        noteSeasonRank(r);
        noteBest(me.puan, r);
        // Haftalık 1 numara: kalıcı "Arena Kralı" unvanı
        if (claimKing(r)) setMsg(L("👑 Haftalık sıralamada 1 numarasın! “Arena Kralı” unvanı Dolap'ta."));
      });
    // Haftalık basamak ve lig ödülleri (bilet + Arena'ya özel kozmetik)
    if (me) {
      const r = claimArenaRewards(me);
      if (r.length) void Promise.resolve().then(() => setOdul((o) => [...o, ...r]));
    }
  }, [me]);


  const enter = async (f: DreamFighter) => {
    setBusy(true);
    setMsg('');
    // Mobil ağda ilk istek sık sık düşer: bir kez daha dene
    const r = (await enterArena(f)) ?? (await new Promise((ok) => setTimeout(ok, 1500)).then(() => enterArena(f)));
    if (!r) {
      setBusy(false);
      if (arenaBanned()) return setMsg(L("Hesabın kural ihlali nedeniyle Arena'dan uzaklaştırıldı. Kariyer modunu oynamaya devam edebilirsin."));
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
    if (getPref(OPEN_T)) {
      setPref(OPEN_T, '');
      applyTourney(cur, 'M');
      setTourney(loadTourney());
      setMsg(L("Yarım bırakılan turnuva maçı mağlubiyet sayıldı."));
    }
    setMe(cur);
    setSavunmalar(r.savunmalar);
    setBusy(false);
    // Uzun aradan dönen oyuncuya bilet paketi; biten sezonun karnesi; geçen sezonun şampiyonuysan sezon kemeri
    const donus = claimComeback();
    if (donus) setMsg(L("🎁 Seni özledik! Geri dönüş paketi: +{0} bilet.", [donus]));
    setKarne(pendingSeasonReport());
    if (prevSeasonId() !== seasonId())
      void lastSeasonTop(1).then((t) => {
        if (t[0]?.p.uid === cur.uid && claimSeasonBelt(prevSeasonId())) setMsg(L("🏆 Geçen sezonu zirvede bitirdin! Sezon Kemeri şortu ve +10 bilet senin."));
      });
    if (cur.g + cur.m === 0) void quick(cur);
    // Davet ettiği arkadaşlar Arena'da oynadıysa biletleri
    void claimInviteRewards().then((n) => {
      if (n > 0) setMsg(L("Davet ettiğin arkadaşların Arena'da oynadı: +{0} bilet!", [n]));
    });
    // Yönetim panelinden gönderilen hediyeler
    void claimGifts().then((gs) => {
      if (!gs.length) return;
      const bilet = gs.reduce((a, g) => a + g.bilet, 0);
      const koz = gs.map((g) => (g.koz ? cosmeticById(g.koz)?.ad : '')).filter(Boolean);
      const mesaj = gs.map((g) => g.mesaj).filter(Boolean).pop();
      const odul = [bilet > 0 ? L("+{0} bilet", [bilet]) : '', ...koz].filter(Boolean).join(' · ');
      setMsg(L("🎁 Hediye geldi! {0}", [odul]) + (mesaj ? `\n“${mesaj}”` : ''));
    });
    // Panel: duyuru, çift puan, bilet bonusu, özel turnuva
    void liveConfig(true).then((c) => {
      setLive(c);
      const n = claimEventBonus(c);
      if (n > 0) setMsg(L("🎉 Etkinlik hediyesi: +{0} bilet!", [n]));
    });
    void activeTourney().then(setOzel);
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

  /** Hemen dövüş: rakip listesini beklemeden puanı en yakın rakiple plan ekranına geç */
  const quick = async (cur: ArenaPlayer | null = me) => {
    if (!cur) return;
    if (t.total <= 0) return setMsg(L("Biletin kalmadı. Reklam izleyerek ya da bilet paketiyle devam edebilirsin."));
    setBusy(true);
    setMsg('');
    // Terfi maçında rakip bir üst ligden gelir
    const terfi = pendingLadder().terfi;
    const list = await findOpponents(terfi ? { ...cur, puan: cur.puan + 120 } : cur);
    setBusy(false);
    if (!list.length) return setMsg(L("Şu an rakip bulunamadı. Biraz sonra tekrar dene."));
    setRakipler(list);
    const best = [...list].sort((a, b) => Math.abs(a.puan - cur.puan) - Math.abs(b.puan - cur.puan))[0];
    setMode('mac');
    setRakip(best);
    track('arena_quick', { ilk: cur.g + cur.m === 0 ? 1 : 0 });
  };

  const act = (fn: (s: GameState) => void) => {
    const cur = gRef.current;
    if (!cur) return;
    if (fn === finishFight) {
      const fs = cur.pending.dovus!;
      const r = fs.sonuc!;
      const sonuc: Sonuc = r.kazanan === 'p' ? 'G' : r.kazanan === 'o' ? 'M' : 'B';
      const st: ArenaStats = {
        pHasar: fs.pHasar, oHasar: fs.oHasar,
        pGovde: fs.pBolge?.govde ?? 0, oGovde: fs.oBolge?.govde ?? 0,
        pBacak: fs.pBolge?.bacak ?? 0, oBacak: fs.oBolge?.bacak ?? 0,
        pKd: fs.pKnockdown, oKd: fs.oKnockdown,
        pKondisyon: fs.pKondisyon, oKondisyon: fs.oKondisyon,
        rauntlar: [...fs.rauntFarklari],
        pTaktik: [...(fs.oyuncuTaktikGecmisi ?? [])], oTaktik: [...fs.rakipTaktikGecmisi],
        anlar: [...(fs.oneCikan ?? [])].sort((a, b) => b.puan - a.puan),
        maxRaunt: fs.maxRaunt,
      };
      const rec = rakip ? recordArenaResult(rakip.uid, sonuc) : { h2h: [0, 0, 0] as [number, number, number], seri: 0 };
      setOzet({ st, eski: me?.puan ?? 0, rankOnce: rank, h2h: rec.h2h, seri: rec.seri });
      // Mutlu an: Arena'da 3 galibiyet serisi → mağaza puanı (pencere kendi sınırlarıyla en çok 3 kez, 45 günde bir)
      if (rec.seri >= 3) void askReview();
      endDreamFight();
      setOppKit(null);
      noteArenaFight();
      gRef.current = null;
      setGame(null);
      setSon({ sonuc, yontem: r.yontem, raunt: r.raunt, delta: puansiz ? 0 : null });
      if (mode === 'turnuva' && me) {
        setPref(OPEN_T, '');
        setTEv(applyTourney(me, sonuc));
        setTourney(loadTourney());
        return;
      }
      if (puansiz) {
        track(mode === 'dostluk' ? 'arena_friend_end' : 'arena_trial_end', { sonuc });
        return;
      }
      const ko = r.yontem === 'KO' || r.yontem === 'TKO';
      if (me && rakip)
        void reportFight(me, rakip, sonuc, ko).then((x) => {
          setPref(OPEN, '');
          if (!x) {
            if (mode === 'mac') refundTicket();
            return setMsg(mode === 'mac' ? L("Sonuç sunucuya kaydedilemedi; biletin geri verildi.") : L("Sonuç sunucuya kaydedilemedi."));
          }
          setMe(x.me);
          setSon((s) => (s ? { ...s, delta: x.delta } : s));
          // Sezon Yolu ve karne
          const yol = noteSeasonFight(sonuc, ko, x.me.puan);
          if (yol.length) setOdul((o) => [...o, ...yol]);
          setYolTick((n) => n + 1);
          setLad(pendingLadder());
          if (x.olay) setMsg(ladderText(x.olay));
          // Puanlı galibiyet kariyere de yazılır (günde 3)
          if (sonuc === 'G' && !sadeceHazir && noteArenaWin()) setMsg(L("🏟️ Bu galibiyet kariyerine de sayıldı: popülerlik ve prim kariyerine işlenecek."));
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
    const m = mode;
    await maybeArenaInterstitial();
    setSon(null);
    setOzet(null);
    setTEv(null);
    if (again && m === 'dostluk') return; // aynı arkadaşa tekrar: plan ekranı
    setRakip(null);
    setRakipler(null);
    setMode('mac');
    if (m === 'turnuva') return setAgac(true);
    if (again) void search();
  };

  const openTourney = async () => {
    if (!me) return;
    if (!tourney) {
      setBusy(true);
      setMsg('');
      const r = await enterTourney(me);
      setBusy(false);
      if (r === 'bilet') {
        maybeOfferClub('arena_bilet_bitti');
        return setMsg(L("Turnuvaya girmek için 1 bilet gerekiyor."));
      }
      if (!r) return setMsg(L("Turnuva şu an kurulamadı. Biraz sonra tekrar dene."));
      setTourney(r);
    }
    setAgac(true);
  };
  const fightTourney = () => {
    const tt = loadTourney();
    const i = tt && tt.durum === 'devam' ? (tt.tur === 0 ? 0 : tt.tur === 1 ? tt.q[0] : tt.sf) : null;
    if (!tt || i == null) return;
    setAgac(false);
    setMsg('');
    setMode('turnuva');
    setRakip(tt.r[i]);
  };
  const friendFight = (p: ArenaPlayer) => {
    if (me && !!p.f.kadin !== !!me.f.kadin) return setMsg(L("Arkadaşınla dövüşmek için aynı kategoride (erkek/kadın) dövüşçüler gerekiyor."));
    setMsg('');
    setMode('dostluk');
    setRakip(p);
    track('arena_friend_start');
  };

  /** Ödüllü reklamla açılan maçlar: rövanş (biletsiz, puanlı) ve haftanın şampiyonuna deneme (puansız). */
  const openSpecial = async (m: 'rovans' | 'deneme', uidOrPlayer: string | ArenaPlayer) => {
    setBusy(true);
    const p = typeof uidOrPlayer === 'string' ? await getPlayer(uidOrPlayer) : uidOrPlayer;
    setBusy(false);
    if (!p) return setMsg(L("Bu dövüşçüye şu an ulaşılamadı. Biraz sonra tekrar dene."));
    setMsg('');
    setMode(m);
    setTab('lobi');
    setRakip(p);
    track(m === 'rovans' ? 'arena_rematch_ad' : 'arena_trial_ad');
  };

  const start = (plan: PlanKey) => {
    const ben = mine.find((f) => f.key === secili);
    if (!ben || !rakip) return;
    if (mode === 'mac' && !spendTicket()) {
      // Bilet bitti: Kulüp (her gün +5 bilet) tam bu anda önerilir
      maybeOfferClub('arena_bilet_bitti');
      return setMsg(L("Biletin kalmadı. Reklam izleyerek ya da bilet paketiyle devam edebilirsin."));
    }
    if (!puansiz) setPref(OPEN, JSON.stringify(rakip));
    if (mode === 'turnuva') setPref(OPEN_T, '1');
    prepareArenaInterstitial();
    track('arena_fight_start', { plan });
    setOppKit(kitFromIds(rakip.kit, OPP_BASE) as Kit | null);
    // İlk Arena maçı: rakip ev sahibi avantajı almaz, biraz geride başlar (ilk maçı kazanan oyuncu kalıyor)
    const ilk = mode === 'mac' && !!me && me.g + me.m === 0;
    const mods = ilk ? firstFightMods() : arenaOppMods(me?.puan ?? rakip.puan, rakip.puan);
    if (ilk) track('arena_first_fight');
    const s = studioGame(ben, rakip.f, heavierClass(ben.siklet, rakip.f.siklet), plan, mods);
    gRef.current = s;
    setSon(null);
    setGame(s);
  };

  useEffect(() => {
    track('arena_open', { ilk: arenaFighterKey() ? 0 : 1, hazir: sadeceHazir ? 1 : 0 });
    // İlk kez gelen ve tek dövüşçüsü olan oyuncu seçim ekranında beklemez: doğrudan girer, ilk maç hazırlanır
    const ben0 = mine.find((f) => f.key === secili);
    if (!arenaFighterKey() && mine.length === 1 && ben0) void Promise.resolve().then(() => enter(ben0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!arenaSupported())
    return (
      <Screen footer={<Button label={L("Menüye dön")} icon="arrow-left" tone="ghost" onPress={onExit} />}>
        <Title art="tribun" kicker={L("🏟️ ONLINE ARENA")}>{L("Arena")}</Title>
        <Text style={st.hint}>{L("Online Arena yalnızca mobil uygulamada (App Store ve Google Play) oynanabilir.")}</Text>
      </Screen>
    );

  if (game) return <ArenaFight s={game} act={act} />;

  const ben = mine.find((f) => f.key === secili) ?? null;

  // Sonuç
  if (son && rakip && ben && me) {
    const r0 = rakip;
    return (
      <ArenaResult
        ben={ben}
        rakip={rakip}
        eskiPuan={ozet?.eski ?? me.puan}
        sonuc={son.sonuc}
        yontem={son.yontem}
        raunt={son.raunt}
        delta={son.delta}
        deneme={puansiz}
        etiket={mode === 'dostluk' ? L("Dostluk maçı · puan değişmedi") : mode === 'turnuva' ? L("Turnuva maçı · Arena puanın değişmez") : undefined}
        againLabel={mode === 'dostluk' ? L("Tekrar dövüş") : mode === 'turnuva' ? L("Turnuva ağacı") : undefined}
        extra={mode === 'turnuva' && tEv ? <TourneyBanner ev={tEv} /> : null}
        st={ozet?.st ?? null}
        rankOnce={ozet?.rankOnce ?? null}
        rankSonra={son.delta == null ? null : rank}
        h2h={ozet?.h2h ?? [0, 0, 0]}
        seri={ozet?.seri ?? 0}
        kalan={t.total}
        msg={msg}
        onAgain={() => void leaveResult(true)}
        onBack={() => void leaveResult(false)}
        onRematch={
          puansiz
            ? undefined
            : () => {
                setSon(null);
                setOzet(null);
                void openSpecial('rovans', r0);
              }
        }
      />
    );
  }

  // Plan seçimi
  if (rakip && ben)
    return (
      <Screen footer={<Button label={L("Geri")} icon="arrow-left" tone="ghost" onPress={() => { const m = mode; setRakip(null); setMode('mac'); if (m === 'turnuva') setAgac(true); }} />}>
        {mode !== 'mac' ? (
          <Text style={st.modeTag}>
            {mode === 'rovans'
              ? L("🔁 RÖVANŞ · BİLETSİZ")
              : mode === 'dostluk'
                ? L("🤝 DOSTLUK MAÇI · BİLETSİZ · PUAN DEĞİŞMEZ")
                : mode === 'turnuva'
                  ? [L("🏆 TURNUVA · ÇEYREK FİNAL"), L("🏆 TURNUVA · YARI FİNAL"), L("🏆 TURNUVA · FİNAL")][tourney?.tur ?? 0] ?? ''
                  : L("🧪 DENEME MAÇI · PUAN DEĞİŞMEZ")}
          </Text>
        ) : null}
        {me ? <Pressable onPress={() => setProfil(rakip)}><VersusBanner ben={ben} me={me} r={rakip} /></Pressable> : null}
        <FighterProfile p={profil} onClose={() => setProfil(null)} />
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
        {sadeceHazir ? <Text style={st.hint}>{L("Henüz kariyerin yok: hazır dövüşçünle hemen gir. Kariyer başlatınca kendi dövüşçünü seçebilirsin.")}</Text> : null}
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

  if (agac && tourney)
    return (
      <Screen footer={<Button label={L("Arena'ya dön")} icon="arrow-left" tone="ghost" onPress={() => setAgac(false)} />}>
        <Title art="tribun" kicker={L("🏆 HAFTALIK TURNUVA")}>{L("Turnuva")}</Title>
        {msg ? <Text style={st.msg}>{msg}</Text> : null}
        <TourneyBracket me={me} t={tourney} onFight={fightTourney} onProfile={setProfil} />
        <FighterProfile p={profil} onClose={() => setProfil(null)} />
      </Screen>
    );

  return (
    <Screen footer={<Button label={L("Menüye dön")} icon="arrow-left" tone="ghost" onPress={onExit} />}>
      <FighterProfile
        p={profil}
        onClose={() => setProfil(null)}
        onFight={
          profil && profil.uid !== me.uid && !!profil.f.kadin === !!me.f.kadin
            ? (p) => {
                setProfil(null);
                if (rakipler?.some((r) => r.uid === p.uid)) {
                  if (t.total <= 0) return setMsg(L("Biletin kalmadı. Reklam izleyerek ya da bilet paketiyle devam edebilirsin."));
                  setMode('mac');
                  setRakip(p);
                } else friendFight(p);
              }
            : undefined
        }
      />
      <SeasonReport
        c={karne}
        onClose={() => {
          markSeasonReportShown();
          setKarne(null);
        }}
      />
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
        <>
          <Leaderboard me={me} rank={rank} onTry={(p) => void openSpecial('deneme', p)} onPick={setProfil} />
          <ExtraBoards me={me} onPick={setProfil} />
        </>
      ) : (
        <>
          {odul.length ? <RewardBanner list={odul} onClose={() => setOdul([])} /> : null}
          <LiveBanner c={live} />
          {ozel ? <SpecialTourneyCard t={ozel} me={me} onPick={setProfil} /> : null}
          <LadderBanner terfi={lad.terfi} dusme={lad.dusme} />
          {t.total > 0 ? <Tickets /> : null}
          <LastChampion />
          <ArenaRewardsCard me={me} />
          <SeasonRoadCard tick={yolTick} />
          <InviteCard onMsg={setMsg} />
          <Feature me={me} onDone={(vit) => setMe({ ...me, vit })} />
          {msg ? <Text style={st.msg}>{msg}</Text> : null}

          {savunmalar.length ? (
            <>
              <Section>{L("Sen yokken")}</Section>
              <View style={st.feed}>
                {savunmalar.slice(0, 8).map((d) => (
                  <DefenseRow key={d.id} rakip={d.rakip} kazandin={d.kazandin} p={d.p} />
                ))}
              </View>
              {(() => {
                const l = savunmalar.find((d) => !d.kazandin && d.uid && !rovanslar.includes(d.id));
                return l ? (
                  <AdOffer
                    yer="arena_rovans"
                    icon="sword-cross"
                    title={L("Rövanş: {0}", [l.rakip])}
                    desc={L("Seni yenen dövüşçüye karşı biletsiz rövanş. Kazanırsan puan senin.")}
                    onReward={() => {
                      setRovanslar((x) => [...x, l.id]);
                      void openSpecial('rovans', l.uid);
                    }}
                  />
                ) : null;
              })()}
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
                  onInfo={() => setProfil(r)}
                  onPress={() => {
                    if (t.total <= 0) return setMsg(L("Biletin kalmadı. Reklam izleyerek ya da bilet paketiyle devam edebilirsin."));
                    setMsg('');
                    setRakip(r);
                  }}
                />
              ))}
              <Button label={L("Başka rakipler")} icon="refresh" tone="ghost" disabled={busy} onPress={() => void search()} />
            </>
          ) : t.total > 0 ? (
            <View style={{ marginTop: 14, gap: 8 }}>
              <Button label={busy ? L("Aranıyor…") : L("⚡ Hemen dövüş")} icon="lightning-bolt" tone="red" disabled={busy} onPress={() => void quick()} />
              <Button label={L("Rakipleri gör")} icon="account-search" tone="ghost" disabled={busy} onPress={() => void search()} />
            </View>
          ) : null}
          {t.total <= 0 ? <Tickets wall /> : null}
          <Section>{L("Online modlar")}</Section>
          <ArenaModes me={me} tourney={tourney} onTourney={() => void openTourney()} onFriend={friendFight} onProfile={setProfil} onHof={() => setHofOpen(true)} />
          <HofList visible={hofOpen} onClose={() => setHofOpen(false)} />
          <Text style={st.note}>{L("Kazandığın maç puan getirir; yenilirsen puan kaybedersin. Sen yokken dövüşçüne saldıranlar da puanını etkiler.")}</Text>
        </>
      )}
    </Screen>
  );
}

/** Savunan dövüşçü bilgisayarla oynar; ona küçük bir ev sahibi avantajı ve puanı yüksekse biraz daha güç verilir
 * (saldıranların kazanma oranı ~%89'du; hedef %60-70). */
function arenaOppMods(myPuan: number, oppPuan: number): Partial<Stats> {
  const b = Math.round(Math.max(-2, Math.min(7, 4 + (oppPuan - myPuan) / 30)));
  return { vurus: b, gures: b, yer: b, kondisyon: b, cene: b, hiz: b, iq: b } as Partial<Stats>;
}

function ladderText(o: NonNullable<Awaited<ReturnType<typeof reportFight>>>['olay']) {
  switch (o) {
    case 'terfi_maci':
      return L("⬆️ Lig sınırına geldin! Sıradaki maç TERFİ MAÇI: kazanırsan bir üst lige çıkarsın.");
    case 'terfi':
      return L("🎉 Terfi maçını kazandın, yeni ligine hoş geldin!");
    case 'terfi_kacti':
      return L("Terfi maçı kaçtı. Bir galibiyetle yeniden terfi maçına çıkarsın.");
    case 'dusme_maci':
      return L("⚠️ Lig sınırındasın. Sıradaki maç KÜME DÜŞME MAÇI: kaybedersen düşersin.");
    case 'kurtuldu':
      return L("💪 Küme düşme maçından kurtuldun, ligde kaldın!");
    case 'dustu':
      return L("📉 Küme düşme maçını kaybettin, bir alt lige düştün.");
    default:
      return '';
  }
}

function firstFightMods(): Partial<Stats> {
  const b = -4;
  return { vurus: b, gures: b, yer: b, kondisyon: b, cene: b, hiz: b, iq: b } as Partial<Stats>;
}

function TourneyBanner({ ev }: { ev: TourneyEvent }) {
  const tur = [L("Çeyrek final"), L("Yarı final"), L("Final")][ev.tur];
  const t = ev.sampiyon
    ? L("🏆 TURNUVA ŞAMPİYONU! +{0} bilet ve “Turnuva Şampiyonu” unvanı", [ev.odul])
    : ev.kazandin
      ? L("✅ {0} kazanıldı · sıradaki tura geçtin", [tur])
      : ev.odul
        ? L("🥈 Finalist · +{0} bilet", [ev.odul])
        : L("{0}: elendin. Yeni turnuva pazartesi.", [tur]);
  return (
    <View style={st.odul}>
      <Text style={st.odulT}>{L("🏆 HAFTALIK TURNUVA")}</Text>
      <Text style={st.odulL}>{t}</Text>
    </View>
  );
}

function RewardBanner({ list, onClose }: { list: Reward[]; onClose: () => void }) {
  const bilet = list.reduce((a, r) => a + r.bilet, 0);
  return (
    <Pressable onPress={onClose} style={st.odul}>
      <Text style={st.odulT}>{L("🎁 ARENA ÖDÜLÜ")}</Text>
      {list.filter((r) => r.ad).map((r, i) => (
        <Text key={i} style={st.odulL}>{L("{0} açıldı · Dolap'ta kuşanabilirsin", [r.ad])}</Text>
      ))}
      {bilet ? <Text style={st.odulL}>{L("+{0} bilet", [bilet])}</Text> : null}
    </Pressable>
  );
}

/** Panelden duyuru ve süren etkinlikler (çift puan). */
function LiveBanner({ c }: { c: LiveCfg | null }) {
  const notice = liveNotice(c);
  const cift = doubleActive(c);
  const [now] = useState(() => Date.now());
  if (!notice && !cift) return null;
  return (
    <View style={st.live}>
      {cift ? (
        <View style={st.liveRow}>
          <Text style={st.liveChip}>{L("2× PUAN")}</Text>
          <Text style={st.liveT}>{L("Etkinlik sürüyor: haftalık ve sezon puanların iki katı! Bitiş: {0}", [left((c?.cift ?? 0) - now)])}</Text>
        </View>
      ) : null}
      {notice ? (
        <View style={st.liveRow}>
          <Icon name="bullhorn" size={18} color={C.gold} />
          <Text style={st.liveT}>{notice}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Panelden açılan özel turnuva: kalan süre, ödüller, ilk 5 ve senin puanın. */
function SpecialTourneyCard({ t, me, onPick }: { t: SpecialTourney; me: ArenaPlayer; onPick: (p: ArenaPlayer) => void }) {
  const [top, setTop] = useState<ArenaPlayer[]>([]);
  const [now] = useState(() => Date.now());
  useEffect(() => {
    void tourneyTop(t.id, 5).then(setTop);
  }, [t.id]);
  const benim = me.tid === t.id ? (me.tp ?? 0) : 0;
  return (
    <View style={st.ozel}>
      <Text style={st.ozelK}>{L("🏆 ÖZEL TURNUVA · {0} KALDI", [left(t.bit - now)])}</Text>
      <Text style={st.ozelT}>{t.ad || L("Özel Turnuva")}</Text>
      <Text style={st.liveT}>{L("Arena maçlarından kazandığın puanlar turnuvaya da yazılır. Ödüller: {0}", [t.odul.map((n, i) => `${i + 1}. ${n} 🎟️`).join(' · ')])}</Text>
      {top.map((p, i) => (
        <Pressable key={p.uid} onPress={() => onPick(p)} style={st.ozelRow}>
          <Text style={[st.ozelN, p.uid === me.uid && { color: C.gold }]}>{`${i + 1}. ${upName(p.f.soyad, p.f.uyruk)}`}</Text>
          <Text style={st.ozelP}>{p.tp ?? 0}</Text>
        </Pressable>
      ))}
      <Text style={st.ozelMe}>{L("Senin turnuva puanın: {0}", [benim])}</Text>
    </View>
  );
}

function Tickets({ wall }: { wall?: boolean }) {
  const t = useTickets();
  const club = useClub();
  const prem = usePremium();
  const [msg, setMsg] = useState('');
  return (
    <View style={[st.tk, wall && st.tkWall]}>
      {wall ? (
        <>
          <Text style={st.wallT}>{L("Bugünkü maçların bitti")}</Text>
          <Text style={st.wallS}>{t.ads > 0 ? L("Durma! Reklam izleyerek {0} maç daha yapabilirsin.", [t.ads]) : L("Yarın {0} ücretsiz bilet yenilenir. Beklemek istemezsen bilet paketi ya da Kulüp.", [freeDay()])}</Text>
        </>
      ) : null}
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
      <Text style={st.tkHint}>{L("Her gün {0} ücretsiz bilet yenilenir.", [freeDay()]) + (prem && !club ? ` ${L("👑 Şampiyon bonusu dahil: +{0}", [PREMIUM_DAILY_TICKETS])}` : '')}</Text>
      {!club && PURCHASES && clubAvailable() ? (
        <Pressable
          onPress={() => {
            track('spot_tap', { yer: 'arena_kulup' });
            openClub('arena_kulup');
          }}
          style={({ pressed }) => [st.clubRow, pressed && { opacity: 0.75 }]}
        >
          <Icon name="crown" size={16} color={C.gold} />
          <Text style={st.clubT}>{L("Kulüp üyelerine her gün +{0} Arena bileti, haftalık sandık ve altın rozet", [CLUB_DAILY_TICKETS])}</Text>
          <Icon name="chevron-right" size={16} color={C.gold} />
        </Pressable>
      ) : null}
      {!prem && !club && PURCHASES ? (
        <Pressable
          onPress={() => {
            track('spot_tap', { yer: 'arena_sampiyon_bilet' });
            openShop('arena_sampiyon_bilet');
          }}
          style={({ pressed }) => [st.clubRow, pressed && { opacity: 0.75 }]}
        >
          <Icon name="crown-outline" size={16} color={C.gold} />
          <Text style={st.clubT}>{L("Şampiyon Paketi sahiplerine her gün +{0} Arena bileti", [PREMIUM_DAILY_TICKETS])}</Text>
          <Icon name="chevron-right" size={16} color={C.gold} />
        </Pressable>
      ) : null}
      {MONETIZATION && t.ads > 0 ? (
        <AdOffer
          icon="ticket"
          yer="arena_bilet"
          title={wall ? L("+1 maç · reklam izle") : L("+1 bilet")}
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
      <View style={{ marginTop: 10 }}>
        <ClubCard kaynak="arena_bilet" compact />
      </View>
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

function Leaderboard({ me, rank, onTry, onPick }: { me: ArenaPlayer; rank: number | null; onTry: (p: ArenaPlayer) => void; onPick: (p: ArenaPlayer) => void }) {
  const [list, setList] = useState<ArenaPlayer[] | null>(null);
  useEffect(() => {
    void weeklyTop(50).then(setList);
  }, []);
  const champ = list?.[0];
  return (
    <>
      {champ && champ.uid !== me.uid && !!champ.f.kadin === !!me.f.kadin ? (
        <AdOffer
          yer="arena_deneme"
          icon="crown"
          title={L("Haftanın şampiyonuna karşı dene")}
          desc={L("{0} ile deneme maçı yap. Puanın değişmez, bilet harcanmaz.", [`${champ.f.ad} ${champ.f.soyad}`])}
          onReward={() => onTry(champ)}
        />
      ) : null}
      <Podium list={list} me={me} rank={rank} onPick={onPick} />
    </>
  );
}

/** Dövüşçünü 24 saat öne çıkar: diğer oyuncuların rakip listesinde daha sık görün (ödüllü reklam). */
function Feature({ me, onDone }: { me: ArenaPlayer; onDone: (vit: number) => void }) {
  const [now] = useState(() => Date.now());
  const [err, setErr] = useState('');
  if (me.vit && me.vit > now) {
    const h = Math.max(1, Math.ceil((me.vit - now) / 3_600_000));
    return <Text style={st.featured}>{L("⭐ Dövüşçün öne çıkarıldı · {0} saat kaldı", [h])}</Text>;
  }
  return (
    <>
      <AdOffer
        yer="arena_vitrin"
        icon="star-shooting"
        title={L("Dövüşçünü öne çıkar")}
        desc={L("24 saat boyunca diğer oyuncuların rakip listesinde daha sık çık. Daha çok savunma, daha çok puan şansı.")}
        onReward={() =>
          void featureMe(me).then((v) => {
            if (v) onDone(v);
            else setErr(L("Şu an kaydedilemedi. Biraz sonra tekrar dene."));
          })
        }
      />
      {err ? <Text style={st.msg}>{err}</Text> : null}
    </>
  );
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
  tkWall: { marginTop: 14, borderWidth: 2, borderColor: C.gold, backgroundColor: '#1a1407' },
  wallT: { color: C.gold, fontFamily: F.display, fontSize: 22, marginBottom: 2 },
  wallS: { color: C.text, fontFamily: F.semi, fontSize: 13, marginBottom: 10 },
  odul: { marginTop: 10, borderRadius: 14, padding: 12, borderWidth: 2, borderColor: C.gold, backgroundColor: '#211a08', gap: 3 },
  odulT: { color: C.gold, fontFamily: F.display, fontSize: 16, letterSpacing: 1 },
  odulL: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  tkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tkIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  tkBig: { color: C.gold, fontFamily: F.display, fontSize: 26 },
  tkUnit: { color: C.dim, fontFamily: F.semi, fontSize: 11, letterSpacing: 1.4 },
  tkSub: { color: C.dim, fontFamily: F.medium, fontSize: 11.5 },
  tkDots: { flexDirection: 'row', gap: 4 },
  tkDot: { width: 8, height: 14, borderRadius: 2, backgroundColor: '#ffffff18' },
  tkDotOn: { backgroundColor: C.gold },
  live: { gap: 6, borderWidth: 1, borderColor: C.gold + '55', backgroundColor: '#17130a', borderRadius: 12, padding: 10, marginBottom: 8 },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveChip: { color: '#1f1605', backgroundColor: C.gold, fontFamily: F.bold, fontSize: 11, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  liveT: { flex: 1, color: C.text, fontFamily: F.semi, fontSize: 12.5, lineHeight: 18 },
  ozel: { gap: 6, borderWidth: 1, borderColor: '#c86bff88', backgroundColor: '#1a1028', borderRadius: 12, padding: 12, marginBottom: 8 },
  ozelK: { color: '#c86bff', fontFamily: F.bold, fontSize: 11, letterSpacing: 1 },
  ozelT: { color: C.text, fontFamily: F.display, fontSize: 18 },
  ozelRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  ozelN: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  ozelP: { color: C.gold, fontFamily: F.bold, fontSize: 13 },
  ozelMe: { color: C.dim, fontFamily: F.semi, fontSize: 12 },
  clubRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.gold + '55', backgroundColor: '#1a1508', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10 },
  clubT: { flex: 1, color: C.gold, fontFamily: F.semi, fontSize: 12 },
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
  modeTag: { color: C.gold, fontFamily: F.bold, fontSize: 12, letterSpacing: 1.2, textAlign: 'center', marginBottom: 8 },
  featured: { color: C.gold, fontFamily: F.semi, fontSize: 12.5, textAlign: 'center', marginTop: 10 },
});
