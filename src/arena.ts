// Online Arena: oyuncuların dövüşçüleri sunucuda (Firestore) durur, başka oyuncular onlara karşı yapay zekâyla dövüşür.
// Herkes yalnızca kendi kaydını yazar (firestore.rules). Saldıran kazanırsa savunanın puanı, savunan oyunu açınca
// kendi cihazında sonuç kayıtlarından düşülür; böylece kimse başkasının kaydına yazamaz ve sunucu kodu gerekmez.
// Firebase yerel modülü bağlı değilse (web, eski derleme) Arena kapalıdır: her çağrı null/boş döner, oyun etkilenmez.
import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';
import { track } from './analytics';
import type { DreamFighter } from './engine/dreamFight';
import { ghostCode, parseGhost } from './ghostCode';
import { getPref, setPref } from './prefs';
import { cleanName, eloDelta, isoWeek, leagueOf, START_PUAN, weekPoints } from './arenaCore';

export * from './arenaCore';

type Auth = typeof import('@react-native-firebase/auth');
type Fs = typeof import('@react-native-firebase/firestore');

const PLAYERS = 'arena_players';
const RESULTS = 'arena_results';
const PREF = 'yol_arena';
/** Sunucu, aynı oyuncunun iki yazışı arasında en az 15 sn ister (kural); biraz pay bırakılır. */
const GAP = 16_000;

// ---------- Yerel modül ----------

let mods: { a: Auth; f: Fs } | null = null;
let tried = false;
function fb() {
  if (tried) return mods;
  tried = true;
  if (Platform.OS === 'web') return null;
  try {
    const linked = !!(NativeModules?.RNFBAppModule || TurboModuleRegistry?.get?.('RNFBAppModule'));
    if (!linked && Platform.OS !== 'android') return null;
    mods = { a: require('@react-native-firebase/auth') as Auth, f: require('@react-native-firebase/firestore') as Fs };
  } catch {
    mods = null;
  }
  return mods;
}
export const arenaSupported = () => !!fb();

let uidP: Promise<string | null> | null = null;
/** Anonim oturum (hesap gerekmez; uygulama silinirse Arena kaydı da kaybolur). */
export function arenaUid(): Promise<string | null> {
  const m = fb();
  if (!m) return Promise.resolve(null);
  if (!uidP)
    uidP = (async () => {
      try {
        const auth = m.a.getAuth();
        if (auth.currentUser) return auth.currentUser.uid;
        const r = await m.a.signInAnonymously(auth);
        return r.user.uid;
      } catch {
        uidP = null;
        return null;
      }
    })();
  return uidP;
}
const db = () => fb()!.f.getFirestore();

// ---------- Kayıtlar ----------

export type ArenaPlayer = { uid: string; f: DreamFighter; puan: number; g: number; m: number; hafta: string; hp: number };
type Doc = Record<string, unknown>;

/** Sunucudaki kayıt → doğrulanmış dövüşçü (Hayalet kodunun süzgecinden geçer; bozuk kayıt oyunu bozamaz). */
function toPlayer(uid: string, d: Doc): ArenaPlayer | null {
  try {
    const raw = { ...d, rekor: d.rekor ?? { g: 0, m: 0, b: 0 }, stats: d.stats ?? {} } as unknown as DreamFighter;
    const f = parseGhost(ghostCode(raw));
    if (!f) return null;
    f.key = `arena-${uid}`;
    f.ad = cleanName(f.ad);
    f.soyad = cleanName(f.soyad);
    f.lakap = cleanName(f.lakap);
    const n = (v: unknown) => (typeof v === 'number' && isFinite(v) ? Math.round(v) : 0);
    return { uid, f, puan: n(d.puan), g: n(d.g), m: n(d.m), hafta: typeof d.hafta === 'string' ? d.hafta : '', hp: n(d.hp) };
  } catch {
    return null;
  }
}

/** Dövüşçünün sunucuya yazılan alanları (kural yalnız bunlara izin verir). */
function snapshot(f: DreamFighter): Doc {
  const o: Doc = {
    ad: f.ad.slice(0, 24),
    soyad: f.soyad.slice(0, 24),
    lakap: (f.lakap ?? '').slice(0, 24),
    uyruk: f.uyruk,
    memleket: (f.memleket ?? '').slice(0, 40),
    gecmis: f.gecmis,
    siklet: f.siklet,
    kadin: !!f.kadin,
    boy: f.boy ?? 0,
    gorunum: JSON.parse(JSON.stringify(f.gorunum)) as Doc,
    stats: Object.fromEntries(Object.entries(f.stats).map(([k, v]) => [k, Math.max(0, Math.min(100, Math.round(v)))])),
    rekor: { g: f.rekor.g, m: f.rekor.m, b: f.rekor.b },
  };
  return o;
}

// Yerel durum: hangi dövüşçüyle Arena'dasın, henüz sunucuya işlenmemiş savunma puanı, son yazış zamanı.
type Local = { key: string; bekleyen: number; bekleyenM: number; son: number };
function local(): Local {
  try {
    const v = JSON.parse(getPref(PREF) || 'null') as Local | null;
    if (v && typeof v.bekleyen === 'number') return { key: v.key ?? '', bekleyen: v.bekleyen, bekleyenM: v.bekleyenM ?? 0, son: v.son ?? 0 };
  } catch {}
  return { key: '', bekleyen: 0, bekleyenM: 0, son: 0 };
}
const saveLocal = (v: Local) => setPref(PREF, JSON.stringify(v));
export const arenaFighterKey = () => local().key;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Kural iki yazış arasında 15 sn ister: gerekiyorsa bekler. */
async function gap() {
  const l = local();
  const left = l.son + GAP - Date.now();
  if (left > 0) await wait(Math.min(left, GAP));
}
const wrote = () => saveLocal({ ...local(), son: Date.now() });

export type Defense = { id: string; rakip: string; kazandin: boolean; p: number };

/**
 * Arena'ya giriş: kayıt yoksa açılır; seçilen dövüşçünün güncel hâli yazılır; yokken yapılan savunmalar işlenir.
 * Dönen savunmalar oyuncuya "sen yokken" listesi olarak gösterilir.
 */
export async function enterArena(f: DreamFighter): Promise<{ me: ArenaPlayer; savunmalar: Defense[] } | null> {
  const uid = await arenaUid();
  const m = fb();
  if (!uid || !m) return null;
  const F = m.f;
  try {
    const ref = F.doc(db(), PLAYERS, uid);
    const snap = await F.getDoc(ref);
    const hafta = isoWeek();
    if (!snap.exists()) {
      await F.setDoc(ref, { ...snapshot(f), puan: START_PUAN, g: 0, m: 0, hafta, hp: 0, rnd: Math.random(), upd: F.serverTimestamp(), v: 1 });
      saveLocal({ key: f.key, bekleyen: 0, bekleyenM: 0, son: Date.now() });
      track('arena_join');
      const me = toPlayer(uid, { ...snapshot(f), puan: START_PUAN, g: 0, m: 0, hafta, hp: 0 });
      return me ? { me, savunmalar: [] } : null;
    }
    // Yokken yapılan dövüşler: saldıran kazandıysa puanının yarısı düşer, kaybettiyse yarısı eklenir.
    const savunmalar: Defense[] = [];
    const rs = await F.getDocs(F.query(F.collection(db(), RESULTS), F.where('d', '==', uid), F.limit(50)));
    let l = local();
    let delta = l.bekleyen;
    let kayip = l.bekleyenM;
    for (const d of rs.docs) {
      const x = d.data() as Doc;
      const p = Math.max(0, Math.min(40, Math.round(Number(x.p) || 0)));
      const kazandin = x.w === 'd';
      const half = Math.ceil(p / 2);
      delta += kazandin ? half : -half;
      if (!kazandin) kayip++;
      savunmalar.push({ id: d.id, rakip: cleanName(String(x.an ?? '').slice(0, 24)), kazandin, p: half });
    }
    const old = snap.data() as Doc;
    const puan0 = Number(old.puan) || START_PUAN;
    // Kural bir yazışta en çok +40'a izin verir; artan kısım sonraki girişe kalır.
    const apply = Math.min(40, delta);
    const yeniHafta = old.hafta !== hafta;
    await gap();
    await F.updateDoc(ref, {
      ...snapshot(f),
      puan: Math.max(0, puan0 + apply),
      m: (Number(old.m) || 0) + kayip,
      hafta,
      hp: yeniHafta ? 0 : Number(old.hp) || 0,
      upd: F.serverTimestamp(),
    });
    l = { ...l, key: f.key, bekleyen: delta - apply, bekleyenM: 0, son: Date.now() };
    saveLocal(l);
    // İşlenen sonuç kayıtları silinir (bir daha sayılmasın; veritabanı da şişmesin)
    await Promise.all(rs.docs.map((d) => F.deleteDoc(d.ref).catch(() => undefined)));
    if (savunmalar.length) track('arena_defenses', { n: savunmalar.length });
    const me = toPlayer(uid, { ...old, ...snapshot(f), puan: Math.max(0, puan0 + apply), m: (Number(old.m) || 0) + kayip, hafta, hp: yeniHafta ? 0 : Number(old.hp) || 0 });
    return me ? { me, savunmalar } : null;
  } catch (e) {
    track('arena_err', { yer: 'giris', kod: String((e as { code?: unknown })?.code ?? 'x').slice(0, 30) });
    return null;
  }
}

/** Puanı yakın üç rakip (aynı kategori: erkek/kadın). Az oyuncu varsa aralık genişler. */
export async function findOpponents(me: ArenaPlayer, n = 3): Promise<ArenaPlayer[]> {
  const m = fb();
  if (!m) return [];
  const F = m.f;
  const col = F.collection(db(), PLAYERS);
  const pool = new Map<string, ArenaPlayer>();
  const add = (docs: { id: string; data: () => unknown }[]) =>
    docs.forEach((d) => {
      if (d.id === me.uid || pool.has(d.id)) return;
      const p = toPlayer(d.id, d.data() as Doc);
      if (p && !!p.f.kadin === !!me.f.kadin) pool.set(d.id, p);
    });
  try {
    for (const w of [150, 400]) {
      const q = F.query(col, F.where('puan', '>=', me.puan - w), F.where('puan', '<=', me.puan + w), F.orderBy('puan'), F.limit(25));
      add((await F.getDocs(q)).docs);
      if (pool.size >= n * 2) break;
    }
    if (pool.size < n) add((await F.getDocs(F.query(col, F.orderBy('upd', 'desc'), F.limit(30)))).docs);
  } catch (e) {
    track('arena_err', { yer: 'rakip', kod: String((e as { code?: unknown })?.code ?? 'x').slice(0, 30) });
  }
  const list = [...pool.values()];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, n).sort((a, b) => b.puan - a.puan);
}

/**
 * Maç sonucu sunucuya: kendi puanın, karnen ve haftalık puanın güncellenir; rakibe sonuç kaydı bırakılır.
 * Ağ yoksa ya da yazılamazsa null (bilet geri verilir).
 */
export async function reportFight(me: ArenaPlayer, opp: ArenaPlayer, sonuc: 'G' | 'M' | 'B'): Promise<{ me: ArenaPlayer; delta: number } | null> {
  const uid = await arenaUid();
  const m = fb();
  if (!uid || !m || uid !== me.uid) return null;
  const F = m.f;
  const delta = eloDelta(me.puan, opp.puan, sonuc);
  const hafta = isoWeek();
  const hp = (me.hafta === hafta ? me.hp : 0) + weekPoints(sonuc);
  const next: ArenaPlayer = { ...me, puan: Math.max(0, me.puan + delta), g: me.g + (sonuc === 'G' ? 1 : 0), m: me.m + (sonuc === 'M' ? 1 : 0), hafta, hp };
  try {
    await gap();
    await F.updateDoc(F.doc(db(), PLAYERS, uid), { puan: next.puan, g: next.g, m: next.m, hafta, hp, upd: F.serverTimestamp() });
    wrote();
    // Rakibe bırakılan kayıt: kim, kim kazandı, kaç puan (rakip açınca yarısı onun puanına işlenir)
    const w = delta > 0 ? 'a' : 'd';
    const an = `${me.f.ad} ${me.f.soyad}`.slice(0, 24);
    await F.addDoc(F.collection(db(), RESULTS), { a: uid, d: opp.uid, w, p: Math.abs(delta), an, al: (me.f.lakap ?? '').slice(0, 24), t: Date.now() }).catch(() => undefined);
    track('arena_fight', { sonuc, delta, lig: leagueOf(next.puan).id });
    return { me: next, delta };
  } catch (e) {
    track('arena_err', { yer: 'sonuc', kod: String((e as { code?: unknown })?.code ?? 'x').slice(0, 30) });
    return null;
  }
}

/** Haftalık sezon sıralaması (ilk n). */
export async function weeklyTop(n = 50): Promise<ArenaPlayer[]> {
  const m = fb();
  if (!m) return [];
  const F = m.f;
  try {
    const q = F.query(F.collection(db(), PLAYERS), F.where('hafta', '==', isoWeek()), F.orderBy('hp', 'desc'), F.limit(n));
    return (await F.getDocs(q)).docs.map((d) => toPlayer(d.id, d.data() as Doc)).filter((x): x is ArenaPlayer => !!x);
  } catch {
    return [];
  }
}

/** Bu haftaki sıran (1'den başlar); haftada hiç dövüşmediysen null. */
export async function weeklyRank(me: ArenaPlayer): Promise<number | null> {
  const m = fb();
  if (!m || me.hafta !== isoWeek() || me.hp <= 0) return null;
  const F = m.f;
  try {
    const q = F.query(F.collection(db(), PLAYERS), F.where('hafta', '==', me.hafta), F.where('hp', '>', me.hp), F.orderBy('hp', 'desc'));
    return (await F.getCountFromServer(q)).data().count + 1;
  } catch {
    return null;
  }
}
