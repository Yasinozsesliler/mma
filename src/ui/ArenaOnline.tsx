// Online Arena'nın topluluk katmanı: dövüşçü profili, haftalık turnuva, arkadaşla dövüş, takım ligi ve ülke ligi.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { countryBoard, seasonEnds, createTeam, getTeam, isoWeek, joinTeam, leaveTeam, leagueOf, myInviteCode, playerByCode, teamMembers, teamTable, TEAM_MAX, weekChampions, type ArenaPlayer, type CountryBoard, type GroupRow, type Team } from '../arena';
import { isBot } from '../arenaBots';
import { cosmeticById } from '../engine/cosmetics';
import { STAT_KEYS, STAT_LABELS, type StatKey } from '../engine/types';
import { L, LOC } from '../i18n';
import { currentOpp, TOURNEY_FINALIST, TOURNEY_PRIZE, type Tourney } from '../arenaTourney';
import { LeagueEmblem, leagueName, OppGear, power } from './ArenaParts';
import { LEAGUES } from '../arenaCore';
import { Icon, SLANT, upName } from './components';
import { FighterAvatar } from './FighterAvatar';
import { C, F } from './theme';

const fname = (p: ArenaPlayer) => `${p.f.ad} ${p.f.soyad}`;
export const flagIso = (k?: string) => (k && /^[A-Z]{2}$/.test(k) ? String.fromCodePoint(...[...k].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65)) : '');
const regionName = (k: string) => {
  try {
    return new Intl.DisplayNames([LOC], { type: 'region' }).of(k) ?? k;
  } catch {
    return k;
  }
};

/** Dövüşçü profili: rekor, lig, puan, rozetler ve kuşandığı kozmetikler. */
export function FighterProfile({ p, onClose, onFight }: { p: ArenaPlayer | null; onClose: () => void; onFight?: (p: ArenaPlayer) => void }) {
  const [team, setTeam] = useState<Team | null>(null);
  const tk = p?.tk;
  useEffect(() => {
    if (tk) void getTeam(tk).then(setTeam);
  }, [tk]);
  if (!p) return null;
  const lig = leagueOf(p.puan);
  const unv = p.tc === isoWeek();
  const total = p.g + p.m;
  const oran = total ? Math.round((p.g / total) * 100) : 0;
  const top = [...STAT_KEYS].sort((a, b) => p.f.stats[b] - p.f.stats[a]).slice(0, 3);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={st.back} onPress={onClose}>
        <Pressable style={[st.card, { borderColor: lig.renk + '99' }]} onPress={() => {}}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <FighterAvatar look={p.f.gorunum} size={74} ring={lig.renk} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[st.name, SLANT]} numberOfLines={2}>
                {flagIso(p.ulke)} {upName(fname(p), p.f.uyruk)}
              </Text>
              {p.f.lakap ? <Text style={st.sub}>“{p.f.lakap}”</Text> : null}
              <Text style={st.sub}>{L("Kariyer rekoru")}: {p.f.rekor.g}-{p.f.rekor.m}-{p.f.rekor.b}</Text>
            </View>
            <LeagueEmblem lig={lig} size={52} />
          </View>
          <View style={st.badges}>
            {unv ? <Badge icon="trophy" c={C.gold} t={L("Haftanın turnuva şampiyonu")} /> : null}
            {p.k ? <Badge icon="check-decagram" c={C.gold} t={L("YOL Kulüp")} /> : null}
            {team && team.kod === p.tk ? <Badge icon="account-group" c="#6fa8ff" t={team.ad} /> : null}
            {isBot(p.uid) ? <Badge icon="robot" c={C.dim} t={L("SPARRING")} /> : null}
            {p.el || p.eb ? <Badge icon="medal" c="#5ad1e8" t={L("En iyi: {0}{1}", [leagueName(LEAGUES[Math.min(LEAGUES.length - 1, p.el ?? 0)]), p.eb ? ` · #${p.eb}` : ''])} /> : null}
          </View>
          <View style={st.grid}>
            <Stat k={L("Lig")} v={leagueName(lig).toLocaleUpperCase(LOC)} c={lig.renk} />
            <Stat k={L("Puan")} v={String(p.puan)} />
            <Stat k={L("Arena G-M")} v={`${p.g}-${p.m}`} />
            <Stat k={L("Galibiyet %")} v={total ? `${oran}` : '–'} />
            <Stat k={L("Bu hafta")} v={`${p.hp} ${L("SP")}`} />
            <Stat k={L("GÜÇ")} v={String(power(p.f))} c={C.gold} />
          </View>
          <Text style={st.h}>{L("En güçlü yanları")}</Text>
          <View style={st.badges}>
            {top.map((k) => (
              <View key={k} style={st.pill}>
                <Text style={st.pillT}>{statName(k)} {p.f.stats[k]}</Text>
              </View>
            ))}
          </View>
          {p.kit && (cosmeticById(p.kit.sort ?? '') || cosmeticById(p.kit.eldiven ?? '')) ? (
            <>
              <Text style={st.h}>{L("Kuşandıkları")}</Text>
              <OppGear kit={p.kit} />
            </>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            <Pressable onPress={onClose} style={({ pressed }) => [st.btnGhost, pressed && { opacity: 0.8 }]}>
              <Text style={st.btnGhostT}>{L("Kapat")}</Text>
            </Pressable>
            {onFight ? (
              <Pressable onPress={() => onFight(p)} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}>
                <Icon name="boxing-glove" size={16} color="#1f1605" />
                <Text style={st.btnT}>{L("Dövüş")}</Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const statName = (k: StatKey) => STAT_LABELS[k];

function Badge({ icon, c, t }: { icon: Parameters<typeof Icon>[0]['name']; c: string; t: string }) {
  return (
    <View style={[st.badge, { borderColor: c + '88' }]}>
      <Icon name={icon} size={12} color={c} />
      <Text style={[st.badgeT, { color: c }]} numberOfLines={1}>{t}</Text>
    </View>
  );
}
function Stat({ k, v, c }: { k: string; v: string; c?: string }) {
  return (
    <View style={st.stat}>
      <Text style={[st.statV, c ? { color: c } : null]} numberOfLines={1}>{v}</Text>
      <Text style={st.statK} numberOfLines={1}>{k}</Text>
    </View>
  );
}

/** Lobi'deki "Online modlar" bölümü. */
export function ArenaModes({ me, tourney, onTourney, onFriend, onProfile, onHof }: { me: ArenaPlayer; tourney: Tourney | null; onTourney: () => void; onFriend: (p: ArenaPlayer) => void; onProfile: (p: ArenaPlayer) => void; onHof?: () => void }) {
  const [open, setOpen] = useState<'' | 'dost' | 'takim' | 'ulke'>('');
  const [board, setBoard] = useState<CountryBoard | null>(null);
  useEffect(() => {
    void countryBoard().then(setBoard);
  }, []);
  const ulkeSira = me.ulke && board ? board.rows.findIndex((r) => r.id === me.ulke) + 1 : 0;
  const tog = (k: typeof open) => setOpen((o) => (o === k ? '' : k));
  const t = tourney;
  const tLabel = !t
    ? L("8 dövüşçü · 3 maç · şampiyona {0} bilet + unvan", [TOURNEY_PRIZE])
    : t.durum === 'sampiyon'
      ? L("Bu haftanın şampiyonusun! Yeni turnuva pazartesi.")
      : t.durum === 'elendi'
        ? L("Bu hafta elendin. Yeni turnuva pazartesi.")
        : [L("Sıradaki: çeyrek final"), L("Sıradaki: yarı final"), L("Sıradaki: FİNAL")][t.tur];
  return (
    <View style={{ gap: 8 }}>
      <ModeRow icon="tournament" c={C.gold} title={L("Haftalık Turnuva")} sub={tLabel} cta={!t ? L("Gir · 1 bilet") : t.durum === 'devam' ? L("Devam") : L("Ağaç")} onPress={onTourney} />
      <ModeRow icon="account-multiple" c="#7fd17f" title={L("Arkadaşınla dövüş")} sub={L("Kodla eşleş · bilet harcamaz · puan değişmez")} cta={open === 'dost' ? L("Kapat") : L("Aç")} onPress={() => tog('dost')} />
      {open === 'dost' ? <FriendFight onFound={onFriend} /> : null}
      <ModeRow icon="account-group" c="#6fa8ff" title={L("Takım Ligi")} sub={me.tk ? L("Takımınla haftalık puan topla") : L("Takım kur ya da koda katıl ({0} kişi)", [TEAM_MAX])} cta={open === 'takim' ? L("Kapat") : L("Aç")} onPress={() => tog('takim')} />
      {open === 'takim' ? <TeamPanel me={me} onProfile={onProfile} /> : null}
      <ModeRow icon="earth" c="#e9a1ff" title={L("Ülke Ligi")} sub={me.ulke ? (ulkeSira ? L("{0} {1} bu hafta {2}. sırada", [flagIso(me.ulke), regionName(me.ulke), ulkeSira]) : L("{0} {1} için puan topluyorsun", [flagIso(me.ulke), regionName(me.ulke)])) : L("Ülkeler haftalık puanla yarışır")} cta={open === 'ulke' ? L("Kapat") : L("Tablo")} onPress={() => tog('ulke')} />
      {open === 'ulke' ? <CountryScoreboard me={me} board={board} onRefresh={() => void countryBoard(true).then(setBoard)} onProfile={onProfile} /> : null}
      {onHof ? <ModeRow icon="trophy-variant" c={C.gold} title={L("Onur Listesi")} sub={L("Biten kariyerlerin dünya sıralaması")} cta={L("Aç")} onPress={onHof} /> : null}
    </View>
  );
}

function ModeRow({ icon, c, title, sub, cta, onPress }: { icon: Parameters<typeof Icon>[0]['name']; c: string; title: string; sub: string; cta: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.mode, { borderColor: c + '55' }, pressed && { opacity: 0.9 }]}>
      <View style={[st.modeIc, { backgroundColor: c + '22' }]}>
        <Icon name={icon} size={20} color={c} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.modeT}>{title}</Text>
        <Text style={st.modeS} numberOfLines={2}>{sub}</Text>
      </View>
      <Text style={[st.modeC, { color: c }]}>{cta} ›</Text>
    </Pressable>
  );
}

function FriendFight({ onFound }: { onFound: (p: ArenaPlayer) => void }) {
  const [kod, setKod] = useState<string | null>(null);
  const [giris, setGiris] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    void myInviteCode().then(setKod);
  }, []);
  const go = async () => {
    setBusy(true);
    setMsg('');
    const r = await playerByCode(giris);
    setBusy(false);
    if (r === 'yok') return setMsg(L("Bu koda ait bir Arena dövüşçüsü bulunamadı."));
    if (r === 'kendi') return setMsg(L("Bu senin kodun. Arkadaşının kodunu gir."));
    if (!r) return setMsg(L("Şu an bağlanılamadı. Biraz sonra tekrar dene."));
    onFound(r);
  };
  return (
    <View style={st.panel}>
      <Text style={st.sub}>{L("Senin kodun")}: <Text style={st.code}>{kod ?? '…'}</Text></Text>
      <Text style={st.sub}>{L("Arkadaşın bu kodla seninle dövüşebilir; sen de onun kodunu gir.")}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={giris} onChangeText={(t) => setGiris(t.toUpperCase())} placeholder={L("Arkadaşının kodu")} placeholderTextColor={C.faint} autoCapitalize="characters" maxLength={8} style={st.input} />
        <Pressable onPress={() => void go()} disabled={busy || giris.length < 6} style={({ pressed }) => [st.btn, { flex: 0 }, pressed && { opacity: 0.85 }, (busy || giris.length < 6) && { opacity: 0.5 }]}>
          <Text style={st.btnT}>{busy ? '…' : L("Bul")}</Text>
        </Pressable>
      </View>
      {msg ? <Text style={[st.sub, { color: C.red }]}>{msg}</Text> : null}
    </View>
  );
}

function TeamPanel({ me, onProfile }: { me: ArenaPlayer; onProfile: (p: ArenaPlayer) => void }) {
  const [tk, setTk] = useState(me.tk ?? '');
  const [team, setTeam] = useState<Team | null>(null);
  const [mem, setMem] = useState<ArenaPlayer[] | null>(null);
  const [ad, setAd] = useState('');
  const [kod, setKod] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!tk) return;
    void getTeam(tk).then(setTeam);
    void teamMembers(tk).then(setMem);
  }, [tk]);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg('');
    await fn();
    setBusy(false);
  };
  const fail = L("Şu an bağlanılamadı. Biraz sonra tekrar dene.");
  if (tk)
    return (
      <View style={st.panel}>
        <Text style={st.h}>{team?.ad ?? '…'} · <Text style={st.code}>{tk}</Text></Text>
        <Text style={st.sub}>{L("Takım kodunu arkadaşlarına ver; en fazla {0} kişi.", [TEAM_MAX])}</Text>
        {mem == null ? <ActivityIndicator color={C.gold} /> : mem.map((p) => (
          <Pressable key={p.uid} onPress={() => onProfile(p)} style={st.trow}>
            <Text style={st.trowT} numberOfLines={1}>{upName(fname(p), p.f.uyruk)}</Text>
            <Text style={st.trowV}>{p.hafta === isoWeek() ? p.hp : 0} {L("SP")}</Text>
          </Pressable>
        ))}
        <Text style={st.h}>{L("Takım tablosu")}</Text>
        <GroupTable load={teamTable} mine={tk} label={(r) => r.ad} />
        <Pressable disabled={busy} onPress={() => void run(async () => { if (await leaveTeam(me)) { setTk(''); setTeam(null); setMem(null); } else setMsg(fail); })}>
          <Text style={[st.sub, { color: C.red, textAlign: 'center' }]}>{L("Takımdan ayrıl")}</Text>
        </Pressable>
        {msg ? <Text style={[st.sub, { color: C.red }]}>{msg}</Text> : null}
      </View>
    );
  return (
    <View style={st.panel}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={ad} onChangeText={setAd} placeholder={L("Takım adı")} placeholderTextColor={C.faint} maxLength={20} style={[st.input, { letterSpacing: 0, fontSize: 15 }]} />
        <Pressable disabled={busy || ad.trim().length < 3} onPress={() => void run(async () => { const t = await createTeam(me, ad.trim()); if (t) setTk(t.kod); else setMsg(fail); })} style={({ pressed }) => [st.btn, { flex: 0 }, pressed && { opacity: 0.85 }, (busy || ad.trim().length < 3) && { opacity: 0.5 }]}>
          <Text style={st.btnT}>{L("Kur")}</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={kod} onChangeText={(t) => setKod(t.toUpperCase())} placeholder={L("Takım kodu")} placeholderTextColor={C.faint} autoCapitalize="characters" maxLength={6} style={st.input} />
        <Pressable disabled={busy || kod.length < 6} onPress={() => void run(async () => { const t = await joinTeam(me, kod); if (t === 'yok') setMsg(L("Bu kodla bir takım yok.")); else if (t === 'dolu') setMsg(L("Bu takım dolu.")); else if (t) setTk(t.kod); else setMsg(fail); })} style={({ pressed }) => [st.btn, { flex: 0 }, pressed && { opacity: 0.85 }, (busy || kod.length < 6) && { opacity: 0.5 }]}>
          <Text style={st.btnT}>{L("Katıl")}</Text>
        </Pressable>
      </View>
      {msg ? <Text style={[st.sub, { color: C.red }]}>{msg}</Text> : null}
      <Text style={st.h}>{L("Takım tablosu")}</Text>
      <GroupTable load={teamTable} label={(r) => r.ad} />
    </View>
  );
}

/** Ülke ligi haftalık skor tablosu: ülkenin sırası, üstteki ülkeye fark, senin katkın, ilk 10 ve ülkenin yıldızları. */
function CountryScoreboard({ me, board, onRefresh, onProfile }: { me: ArenaPlayer; board: CountryBoard | null; onRefresh: () => void; onProfile: (p: ArenaPlayer) => void }) {
  const [now] = useState(() => Date.now());
  if (!board) return <ActivityIndicator color={C.gold} />;
  const rows = board.rows;
  const name = (id: string) => `${flagIso(id)} ${regionName(id)}`;
  const i = me.ulke ? rows.findIndex((r) => r.id === me.ulke) : -1;
  const mine = i >= 0 ? rows[i] : null;
  const ust = i > 0 ? rows[i - 1] : null;
  const katki = me.hafta === isoWeek() ? me.hp : 0;
  const pay = mine && mine.hp ? Math.round((katki / mine.hp) * 100) : 0;
  const kalan = Math.max(0, seasonEnds(now) - now);
  const gun = Math.floor(kalan / 86_400_000);
  const saat = Math.floor((kalan % 86_400_000) / 3_600_000);
  const yildiz = me.ulke ? (board.yildiz[me.ulke] ?? []) : [];
  return (
    <View style={st.panel}>
      <Text style={st.h}>{L("BU HAFTANIN SKOR TABLOSU")} · {L("{0} gün {1} sa kaldı", [gun, saat])}</Text>
      {me.ulke ? (
        mine ? (
          <View style={st.cbHero}>
            <Text style={st.cbRank}>{i + 1}.</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.cbName} numberOfLines={1}>{name(mine.id)}</Text>
              <Text style={st.sub}>{L("{0} SP · {1} kişi", [mine.hp.toLocaleString(LOC), mine.n])}</Text>
              {ust ? <Text style={[st.sub, { color: C.gold }]}>{L("{0}. sıraya çıkmak için {1} SP kaldı", [i, (ust.hp - mine.hp + 1).toLocaleString(LOC)])}</Text> : <Text style={[st.sub, { color: C.gold }]}>{L("Zirvedesiniz! Yeri koruyun.")}</Text>}
            </View>
          </View>
        ) : (
          <Text style={st.sub}>{L("{0} bu hafta henüz tabloda yok. İlk galibiyetle ülkeni tabloya sok!", [name(me.ulke)])}</Text>
        )
      ) : (
        <Text style={st.sub}>{L("Cihazının bölgesi bulunamadı; ülke ligine puan yazılmıyor.")}</Text>
      )}
      {mine ? <Text style={st.sub}>{L("Senin katkın: {0} SP (ülke puanının %{1}'i). Her galibiyet ülkene 3 SP.", [katki, pay])}</Text> : null}
      {rows.length ? (
        <View style={{ gap: 4 }}>
          {rows.slice(0, 10).map((r, k) => (
            <View key={r.id} style={[st.trow, r.id === me.ulke && { borderColor: C.gold }]}>
              <Text style={st.trowN}>{k < 3 ? ['🥇', '🥈', '🥉'][k] : k + 1}</Text>
              <Text style={st.trowT} numberOfLines={1}>{name(r.id)}</Text>
              <Text style={st.trowS}>{r.n} {L("kişi")}</Text>
              <Text style={st.trowV}>{r.hp.toLocaleString(LOC)} {L("SP")}</Text>
            </View>
          ))}
          {mine && i >= 10 ? (
            <View style={[st.trow, { borderColor: C.gold }]}>
              <Text style={st.trowN}>{i + 1}</Text>
              <Text style={st.trowT} numberOfLines={1}>{name(mine.id)}</Text>
              <Text style={st.trowS}>{mine.n} {L("kişi")}</Text>
              <Text style={st.trowV}>{mine.hp.toLocaleString(LOC)} {L("SP")}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={st.sub}>{L("Bu hafta henüz puan yok. İlk puanı sen getir!")}</Text>
      )}
      {yildiz.length ? (
        <>
          <Text style={st.h}>{L("Ülkenin yıldızları")}</Text>
          {yildiz.map((p, k) => (
            <Pressable key={p.uid} onPress={() => onProfile(p)} style={[st.trow, p.uid === me.uid && { borderColor: C.gold }]}>
              <Text style={st.trowN}>{k + 1}</Text>
              <Text style={st.trowT} numberOfLines={1}>{upName(fname(p), p.f.uyruk)}</Text>
              <Text style={st.trowV}>{p.hp} {L("SP")}</Text>
            </Pressable>
          ))}
        </>
      ) : null}
      <Pressable onPress={onRefresh} style={({ pressed }) => [st.btnGhost, { flex: 0, paddingVertical: 8 }, pressed && { opacity: 0.8 }]}>
        <Text style={st.btnGhostT}>{L("Yenile")}</Text>
      </Pressable>
    </View>
  );
}

function GroupTable({ load, mine, label }: { load: () => Promise<GroupRow[]>; mine?: string; label: (r: GroupRow) => string }) {
  const [rows, setRows] = useState<GroupRow[] | null>(null);
  useEffect(() => {
    void load().then(setRows);
  }, [load]);
  if (rows == null) return <ActivityIndicator color={C.gold} />;
  if (!rows.length) return <Text style={st.sub}>{L("Bu hafta henüz puan yok. İlk puanı sen getir!")}</Text>;
  return (
    <View style={{ gap: 4 }}>
      {rows.slice(0, 10).map((r, i) => (
        <View key={r.id} style={[st.trow, r.id === mine && { borderColor: C.gold }]}>
          <Text style={st.trowN}>{i + 1}</Text>
          <Text style={st.trowT} numberOfLines={1}>{label(r)}</Text>
          <Text style={st.trowS}>{r.n} {L("kişi")}</Text>
          <Text style={st.trowV}>{r.hp} {L("SP")}</Text>
        </View>
      ))}
    </View>
  );
}

function Match({ a, b, w, mine }: { a: string; b: string; w: 0 | 1 | null; mine?: boolean }) {
  return (
    <View style={[st.match, mine && { borderColor: C.gold + 'aa' }]}>
      <Text style={[st.mT, w === 1 && st.mLose, w === 0 && st.mWin]} numberOfLines={1}>{a}</Text>
      <Text style={[st.mT, w === 0 && st.mLose, w === 1 && st.mWin]} numberOfLines={1}>{b}</Text>
    </View>
  );
}

/** Turnuva ağacı. */
export function TourneyBracket({ me, t, onFight, onProfile }: { me: ArenaPlayer; t: Tourney; onFight: () => void; onProfile: (p: ArenaPlayer) => void }) {
  const [champs, setChamps] = useState<ArenaPlayer[] | null>(null);
  useEffect(() => {
    void weekChampions(5).then(setChamps);
  }, []);
  const opp = currentOpp(t);
  const name = (p: ArenaPlayer) => upName(fname(p), p.f.uyruk);
  const meName = upName(fname(me), me.f.uyruk);
  // Senin yolun: çeyrekte r[0], yarıda q[0], finalde sf
  const youWon = (tur: number) => t.tur > tur || t.durum === 'sampiyon';
  const lostAt = t.durum === 'elendi' ? t.tur : -1;
  const mine = (tur: number, rival: number | null) =>
    rival == null ? null : <Match key={'m' + tur} mine a={meName} b={name(t.r[rival])} w={youWon(tur) ? 0 : lostAt === tur ? 1 : null} />;
  return (
    <View style={{ gap: 10 }}>
      <Text style={st.h}>{L("Çeyrek final")}</Text>
      {mine(0, 0)}
      <Match a={name(t.r[1])} b={name(t.r[2])} w={t.q[0] === 1 ? 0 : 1} />
      <Match a={name(t.r[3])} b={name(t.r[4])} w={t.q[1] === 3 ? 0 : 1} />
      <Match a={name(t.r[5])} b={name(t.r[6])} w={t.q[2] === 5 ? 0 : 1} />
      {t.tur >= 1 || lostAt === 0 ? (
        <>
          <Text style={st.h}>{L("Yarı final")}</Text>
          {t.tur >= 1 ? mine(1, t.q[0]) : null}
          <Match a={name(t.r[t.q[1]])} b={name(t.r[t.q[2]])} w={t.sf === t.q[1] ? 0 : 1} />
        </>
      ) : null}
      {t.tur >= 2 ? (
        <>
          <Text style={st.h}>{L("Final")}</Text>
          {mine(2, t.sf)}
        </>
      ) : null}
      <Text style={st.sub}>{L("Şampiyon: {0} bilet + “Turnuva Şampiyonu” unvanı · Finalist: {1} bilet", [TOURNEY_PRIZE, TOURNEY_FINALIST])}</Text>
      {opp != null ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => onProfile(t.r[opp])} style={({ pressed }) => [st.btnGhost, pressed && { opacity: 0.8 }]}>
            <Text style={st.btnGhostT}>{L("Rakibi incele")}</Text>
          </Pressable>
          <Pressable onPress={onFight} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}>
            <Icon name="boxing-glove" size={16} color="#1f1605" />
            <Text style={st.btnT}>{L("Maça çık")}</Text>
          </Pressable>
        </View>
      ) : null}
      {champs?.length ? (
        <>
          <Text style={st.h}>{L("Bu haftanın şampiyonları")}</Text>
          {champs.map((p) => (
            <Pressable key={p.uid} onPress={() => onProfile(p)} style={st.trow}>
              <Icon name="trophy" size={14} color={C.gold} />
              <Text style={st.trowT} numberOfLines={1}>{flagIso(p.ulke)} {name(p)}</Text>
              <Text style={st.trowV}>{p.puan}</Text>
            </Pressable>
          ))}
        </>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, backgroundColor: '#000000c0', justifyContent: 'center', padding: 18 },
  card: { backgroundColor: '#121318', borderRadius: 18, borderWidth: 1.5, padding: 16, gap: 10 },
  name: { color: C.text, fontFamily: F.display, fontSize: 19 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12, lineHeight: 17 },
  h: { color: C.gold, fontFamily: F.bold, fontSize: 12, letterSpacing: 1.1, marginTop: 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3, maxWidth: '100%' },
  badgeT: { fontFamily: F.bold, fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stat: { width: '31.5%', backgroundColor: '#ffffff0a', borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  statV: { color: C.text, fontFamily: F.display, fontSize: 16 },
  statK: { color: C.faint, fontFamily: F.semi, fontSize: 10, marginTop: 2 },
  pill: { backgroundColor: '#ffffff10', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  pillT: { color: C.text, fontFamily: F.bold, fontSize: 11 },
  btn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, backgroundColor: C.gold, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12 },
  btnT: { color: '#1f1605', fontFamily: F.black, fontSize: 13 },
  btnGhost: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingVertical: 12 },
  btnGhostT: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderWidth: 1, borderRadius: 14, padding: 12 },
  modeIc: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modeT: { color: C.text, fontFamily: F.bold, fontSize: 14 },
  modeS: { color: C.dim, fontFamily: F.semi, fontSize: 11, marginTop: 2 },
  modeC: { fontFamily: F.black, fontSize: 12 },
  panel: { backgroundColor: '#ffffff08', borderRadius: 12, padding: 12, gap: 8, marginTop: -2 },
  code: { color: C.text, fontFamily: F.display, fontSize: 15, letterSpacing: 3 },
  input: { flex: 1, backgroundColor: '#ffffff0d', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, color: C.text, fontFamily: F.display, fontSize: 17, letterSpacing: 3, borderWidth: 1, borderColor: C.border },
  cbHero: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#e9a1ff14', borderRadius: 12, borderWidth: 1, borderColor: '#e9a1ff55', padding: 10 },
  cbRank: { color: '#e9a1ff', fontFamily: F.display, fontSize: 30 },
  cbName: { color: C.text, fontFamily: F.display, fontSize: 17 },
  trow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ffffff08', borderRadius: 8, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 10, paddingVertical: 7 },
  trowN: { color: C.faint, fontFamily: F.black, fontSize: 12, width: 18 },
  trowT: { flex: 1, color: C.text, fontFamily: F.bold, fontSize: 13 },
  trowS: { color: C.faint, fontFamily: F.semi, fontSize: 11 },
  trowV: { color: C.gold, fontFamily: F.black, fontSize: 12 },
  match: { backgroundColor: '#ffffff08', borderRadius: 10, borderWidth: 1, borderColor: C.border, padding: 8, gap: 4 },
  mT: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  mWin: { color: C.green },
  mLose: { color: C.faint, textDecorationLine: 'line-through' },
});
