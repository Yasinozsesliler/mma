// Online Arena: oyuncuların dövüşçüleri sunucuda (Firestore) durur, başka oyuncular onlara karşı yapay zekâyla dövüşür.
// Herkes yalnızca kendi kaydını yazar (firestore.rules). Saldıran kazanırsa savunanın puanı, savunan oyunu açınca
// kendi cihazında sonuç kayıtlarından düşülür; böylece kimse başkasının kaydına yazamaz ve sunucu kodu gerekmez.
// Bağlantı Firebase'in REST arayüzüyle (fetch) kurulur: yerel modül gerekmez, eski derlemeleri ve Android/iOS
// derleme araçlarını etkilemez. Kimlik: Firebase Anonim Giriş (hesap yok); jeton cihazda saklanır.
import { equippedKitIds, grantCosmetic } from './cosmetics';
import { cosmeticById } from './engine/cosmetics';
import { clubActive } from './monetization/club';
import { isPremium } from './monetization/premium';
import { track } from './analytics';
import type { DreamFighter } from './engine/dreamFight';
import { ghostCode, parseGhost } from './ghostCode';
import { getPref, setPref } from './prefs';
import { grantTickets } from './arenaTickets';
import { cleanName, eloDelta, isoWeek, leagueOf, START_PUAN, weekPoints } from './arenaCore';
import { isBot, sparringBots } from './arenaBots';
import { applyLadder, bestEver, noteBest, prevSeasonId, seasonId, type LadderEvent } from './arenaSeason';
import { getLocales } from 'expo-localization';

export * from './arenaCore';

// Firebase istemci yapılandırması (herkese açık tanımlayıcılar; gizli değildir). google-services.json depoda duruyor.
 
const GS = require('../google-services.json') as { project_info: { project_id: string }; client: { api_key: { current_key: string }[] }[] };
const KEY = GS.client[0].api_key[0].current_key;
const PROJECT = GS.project_info.project_id;
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const API = `https://firestore.googleapis.com/v1/${ROOT}`;
const PLAYERS = 'arena_players';
const RESULTS = 'arena_results';
const PREF = 'yol_arena';
const AUTH = 'yol_arena_auth';
/** Sunucu, aynı oyuncunun iki yazışı arasında en az 15 sn ister (kural); biraz pay bırakılır. */
const GAP = 16_000;
const TIMEOUT = 12_000;

export const arenaSupported = () => true;

// ---------- Ağ ----------

class ArenaError extends Error {
  constructor(public code: string) {
    super(code);
  }
}
async function req(url: string, init: RequestInit & { json?: unknown } = {}): Promise<unknown> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const r = await fetch(url, {
      ...init,
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
      headers: { ...(init.json !== undefined ? { 'content-type': 'application/json' } : {}), ...(init.headers as Record<string, string>) },
      signal: ctl.signal,
    });
    const body = (await r.json().catch(() => null)) as unknown;
    if (!r.ok) throw new ArenaError(r.status === 404 ? 'yok' : String((body as { error?: { status?: string } })?.error?.status ?? r.status));
    return body;
  } catch (e) {
    if (e instanceof ArenaError) throw e;
    // Zaman aşımı (yavaş mobil ağ) ile bağlantı hiç yok ayrı sayılır
    throw new ArenaError(ctl.signal.aborted ? 'zaman' : 'ag');
  } finally {
    clearTimeout(t);
  }
}
const netErr = (e: unknown) => e instanceof ArenaError && (e.code === 'ag' || e.code === 'zaman');
/** Kimlik isteği: yavaş ya da kesik ağda 3 deneme (1,5 sn ve 4 sn arayla); sunucu hatasında yeniden denemez. */
async function reqRetry(url: string, init: RequestInit & { json?: unknown }): Promise<unknown> {
  for (let i = 0; ; i++) {
    try {
      return await req(url, init);
    } catch (e) {
      if (!netErr(e) || i >= 2) throw e;
      await new Promise((ok) => setTimeout(ok, i === 0 ? 1500 : 4000));
    }
  }
}
const errCode = (e: unknown) => (e instanceof ArenaError ? e.code : 'x').slice(0, 30);

// ---------- Kimlik (anonim) ----------

type Tok = { uid: string; id: string; refresh: string; exp: number };
let tok: Tok | null = (() => {
  try {
    return JSON.parse(getPref(AUTH) || 'null') as Tok | null;
  } catch {
    return null;
  }
})();
const saveTok = (t: Tok) => {
  tok = t;
  setPref(AUTH, JSON.stringify(t));
};
let tokP: Promise<Tok | null> | null = null;
async function token(): Promise<Tok | null> {
  if (tok && tok.exp - Date.now() > 120_000) return tok;
  if (!tokP)
    tokP = (async () => {
      try {
        if (tok?.refresh) {
          const r = (await reqRetry(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, {
            method: 'POST',
            headers: { 'content-type': 'application/x-www-form-urlencoded' },
            body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(tok.refresh)}`,
          })) as { id_token: string; refresh_token: string; user_id: string; expires_in: string };
          saveTok({ uid: r.user_id, id: r.id_token, refresh: r.refresh_token, exp: Date.now() + Number(r.expires_in) * 1000 });
        } else {
          const r = (await reqRetry(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, { method: 'POST', json: { returnSecureToken: true } })) as {
            idToken: string;
            refreshToken: string;
            localId: string;
            expiresIn: string;
          };
          saveTok({ uid: r.localId, id: r.idToken, refresh: r.refreshToken, exp: Date.now() + Number(r.expiresIn) * 1000 });
        }
        return tok;
      } catch (e) {
        noteErr(); track('arena_err', { yer: tok?.refresh ? 'kimlik_yenile' : 'kimlik_yeni', kod: errCode(e) });
        return null;
      } finally {
        tokP = null;
      }
    })();
  return tokP;
}
/** Anonim kimlik (hesap gerekmez; uygulama silinirse Arena kaydı da kaybolur). */
export const arenaUid = async () => (await token())?.uid ?? null;
const auth = async () => {
  const t = await token();
  if (!t) throw new ArenaError('kimlik');
  return { authorization: `Bearer ${t.id}` };
};

// ---------- Firestore değer dönüşümü ----------

type V = Record<string, unknown>;
function enc(v: unknown): V {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  return { mapValue: { fields: encFields(v as Record<string, unknown>) } };
}
const encFields = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== undefined).map(([k, x]) => [k, enc(x)]));
function dec(v: V): unknown {
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(String(v.timestampValue));
  if ('arrayValue' in v) return (((v.arrayValue as V).values as V[]) ?? []).map(dec);
  if ('mapValue' in v) return decFields(((v.mapValue as V).fields as Record<string, V>) ?? {});
  return null;
}
const decFields = (f: Record<string, V>) => Object.fromEntries(Object.entries(f).map(([k, x]) => [k, dec(x)]));
type FsDoc = { name: string; fields?: Record<string, V> };
const idOf = (d: FsDoc) => d.name.slice(d.name.lastIndexOf('/') + 1);

async function commit(writes: unknown[]) {
  await req(`${API}:commit`, { method: 'POST', headers: await auth(), json: { writes } });
}
/** Belge yazışı; `upd` alanına sunucu saati konur (kural bunu ister). */
const setW = (col: string, id: string, data: Record<string, unknown>, opts: { create?: boolean; mask?: string[] } = {}) => ({
  update: { name: `${ROOT}/${col}/${id}`, fields: encFields(data) },
  ...(opts.mask ? { updateMask: { fieldPaths: opts.mask } } : {}),
  ...(col === PLAYERS ? { updateTransforms: [{ fieldPath: 'upd', setToServerValue: 'REQUEST_TIME' }] } : {}),
  ...(opts.create ? { currentDocument: { exists: false } } : {}),
});
/** Oyuncu kaydını yazar. Sunucu kuralı kozmetik alanını (kit) henüz tanımıyorsa kit olmadan bir kez daha dener. */
async function writePlayer(uid: string, doc: Record<string, unknown>, opts: { create?: boolean } = {}) {
  try {
    await commit([setW(PLAYERS, uid, doc, opts)]);
  } catch (e) {
    const NEW = ['kit', 'ulke', 'tk', 'tc', ...SEASON_KEYS];
    if (!NEW.some((k) => k in doc) || !(e instanceof ArenaError) || e.code !== 'PERMISSION_DENIED') throw e;
    const rest = { ...doc };
    for (const k of NEW) delete rest[k];
    await commit([setW(PLAYERS, uid, rest, opts)]);
  }
}
/** Sezon alanları (sunucu kuralı henüz tanımıyorsa yazılmadan geçilir) */
const SEASON_KEYS = ['sz', 'szp', 'szo', 'szop', 'ko', 'el', 'eb'];
/** Sezon alanları: sezon değiştiyse eski sezon arşivlenir, hafta değiştiyse nakavt sayısı sıfırlanır. */
function seasonFields(old: Record<string, unknown> | null, hafta: string): Record<string, unknown> {
  const sz = seasonId();
  const b = bestEver();
  const oldSz = typeof old?.sz === 'string' ? old.sz : '';
  const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.round(v)) : 0);
  const yeni = oldSz !== sz;
  return {
    sz,
    szp: yeni ? 0 : num(old?.szp),
    ...(yeni && oldSz ? { szo: oldSz, szop: num(old?.szp) } : typeof old?.szo === 'string' ? { szo: old.szo, szop: num(old?.szop) } : {}),
    ko: old?.hafta === hafta ? num(old?.ko) : 0,
    el: Math.max(b.lig, num(old?.el)),
    eb: b.sira || num(old?.eb),
  };
}

async function getDoc(col: string, id: string): Promise<Record<string, unknown> | null> {
  try {
    const d = (await req(`${API}/${col}/${id}`, { headers: await auth() })) as FsDoc;
    return decFields(d.fields ?? {});
  } catch (e) {
    if (e instanceof ArenaError && e.code === 'yok') return null;
    throw e;
  }
}
type Filter = [string, 'EQUAL' | 'GREATER_THAN_OR_EQUAL' | 'LESS_THAN_OR_EQUAL' | 'GREATER_THAN' | 'IN', unknown];
function structured(col: string, where: Filter[], order?: [string, 'ASCENDING' | 'DESCENDING'], limit?: number) {
  const fs = where.map(([f, op, value]) => ({ fieldFilter: { field: { fieldPath: f }, op, value: enc(value) } }));
  return {
    from: [{ collectionId: col }],
    ...(fs.length ? { where: fs.length === 1 ? fs[0] : { compositeFilter: { op: 'AND', filters: fs } } } : {}),
    ...(order ? { orderBy: [{ field: { fieldPath: order[0] }, direction: order[1] }] } : {}),
    ...(limit ? { limit } : {}),
  };
}
async function query(col: string, where: Filter[], order?: [string, 'ASCENDING' | 'DESCENDING'], limit?: number): Promise<{ id: string; data: Record<string, unknown> }[]> {
  const r = (await req(`${API}:runQuery`, { method: 'POST', headers: await auth(), json: { structuredQuery: structured(col, where, order, limit) } })) as { document?: FsDoc }[];
  return r.filter((x) => x.document).map((x) => ({ id: idOf(x.document!), data: decFields(x.document!.fields ?? {}) }));
}
async function count(col: string, where: Filter[], order?: [string, 'ASCENDING' | 'DESCENDING']): Promise<number> {
  const r = (await req(`${API}:runAggregationQuery`, {
    method: 'POST',
    headers: await auth(),
    json: { structuredAggregationQuery: { structuredQuery: structured(col, where, order), aggregations: [{ alias: 'n', count: {} }] } },
  })) as { result?: { aggregateFields?: { n?: V } } }[];
  return Number(dec(r[0]?.result?.aggregateFields?.n ?? { integerValue: '0' })) || 0;
}
const randomId = () => Array.from({ length: 20 }, () => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 62)]).join('');

// ---------- Kayıtlar ----------

export type ArenaPlayer = { uid: string; f: DreamFighter; puan: number; g: number; m: number; hafta: string; hp: number; /** Ülke kodu (ülke ligi) */ ulke?: string; /** Takım kodu (takım ligi) */ tk?: string; /** Turnuva şampiyonluğu haftası */ tc?: string; /** Öne çıkarma bitişi (ms) */ vit?: number; /** YOL Kulüp üyesi (Onaylı Dövüşçü işareti) */ k?: boolean; /** Kuşandığı şort ve eldiven (kozmetik kimlikleri) */ kit?: { sort?: string; eldiven?: string }; /** 4 haftalık sezon: kimlik ve puan; biten sezonun kimliği ve puanı */ sz?: string; szp?: number; szo?: string; szop?: number; /** Bu haftaki nakavt sayısı */ ko?: number; /** Tüm zamanların en iyi ligi (0-4) ve en iyi haftalık sırası */ el?: number; eb?: number; /** Panelden açılan özel turnuva: kimlik ve turnuva puanı */ tid?: string; tp?: number };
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
    const kr = d.kit && typeof d.kit === 'object' ? (d.kit as Record<string, unknown>) : null;
    const id = (v: unknown) => (typeof v === 'string' && v.length <= 40 ? v : undefined);
    const kit = kr ? { sort: id(kr.sort), eldiven: id(kr.eldiven) } : undefined;
    const sx = (v: unknown, max: number) => (typeof v === 'string' && v.length <= max && v ? v : undefined);
    return { uid, f, puan: n(d.puan), g: n(d.g), m: n(d.m), hafta: typeof d.hafta === 'string' ? d.hafta : '', hp: n(d.hp), ulke: sx(d.ulke, 3), tk: sx(d.tk, 8), tc: sx(d.tc, 10), vit: typeof d.vit === 'number' ? d.vit : undefined, k: d.k === true, ...(kit && (kit.sort || kit.eldiven) ? { kit } : {}), sz: sx(d.sz, 6), szp: n(d.szp), szo: sx(d.szo, 6), szop: n(d.szop), ko: n(d.ko), el: n(d.el), eb: n(d.eb), tid: sx(d.tid, 20), tp: n(d.tp) };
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
  const kit = equippedKitIds();
  if (kit.sort || kit.eldiven) o.kit = kit;
  // Panelden değiştirilen uygunsuz ad ya da lakap
  if (myMod.ad) o.ad = myMod.ad.slice(0, 24);
  if (typeof myMod.lakap === 'string') o.lakap = myMod.lakap.slice(0, 24);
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


export type Defense = { id: string; rakip: string; kazandin: boolean; p: number; /** Saldıranın kimliği (rövanş için) */ uid: string };

/**
 * Arena'ya giriş: kayıt yoksa açılır; seçilen dövüşçünün güncel hâli yazılır; yokken yapılan savunmalar işlenir.
 * Dönen savunmalar oyuncuya "sen yokken" listesi olarak gösterilir.
 */
export async function enterArena(f: DreamFighter): Promise<{ me: ArenaPlayer; savunmalar: Defense[] } | null> {
  const uid = await arenaUid();
  if (!uid) return null;
  try {
    await loadMyMod(uid);
    if (myMod.yasak) {
      track('arena_yasak');
      return null;
    }
    void bumpDaily('giris');
    if (getPref(DAY_PREF) !== dayId()) {
      setPref(DAY_PREF, dayId());
      void bumpDaily('aktif');
    }
    const old = await getDoc(PLAYERS, uid);
    const hafta = isoWeek();
    if (!old) {
      const doc = { ...snapshot(f), ...(myCountry() ? { ulke: myCountry() } : {}), puan: START_PUAN, g: 0, m: 0, hafta, hp: 0, rnd: Math.random() + 1e-9, v: 1, ...(clubActive() || isPremium() ? { k: true } : {}), ...seasonFields(null, hafta) };
      await writePlayer(uid, doc, { create: true });
      saveLocal({ key: f.key, bekleyen: 0, bekleyenM: 0, son: Date.now() });
      track('arena_join');
      const me = toPlayer(uid, doc);
      return me ? { me, savunmalar: [] } : null;
    }
    // Yokken yapılan dövüşler: saldıran kazandıysa puanının yarısı düşer, kaybettiyse yarısı eklenir.
    const savunmalar: Defense[] = [];
    const rs = await query(RESULTS, [['d', 'EQUAL', uid]], undefined, 50);
    let l = local();
    let delta = l.bekleyen;
    let kayip = l.bekleyenM;
    for (const d of rs) {
      const x = d.data;
      const p = Math.max(0, Math.min(40, Math.round(Number(x.p) || 0)));
      const kazandin = x.w === 'd';
      const half = Math.ceil(p / 2);
      delta += kazandin ? half : -half;
      if (!kazandin) kayip++;
      savunmalar.push({ id: d.id, rakip: cleanName(String(x.an ?? '').slice(0, 24)), kazandin, p: half, uid: String(x.a ?? '') });
    }
    const puan0 = Number(old.puan) || START_PUAN;
    // Kural bir yazışta en çok +40'a izin verir; artan kısım sonraki girişe kalır.
    const apply = Math.min(40, delta);
    const yeniHafta = old.hafta !== hafta;
    const next = {
      ...snapshot(f),
      puan: Math.max(0, puan0 + apply),
      g: Number(old.g) || 0,
      m: (Number(old.m) || 0) + kayip,
      hafta,
      hp: yeniHafta ? 0 : Number(old.hp) || 0,
      rnd: typeof old.rnd === 'number' ? old.rnd : Math.random() + 1e-9,
      ...(typeof old.vit === 'number' ? { vit: old.vit } : {}),
      ...(clubActive() || isPremium() ? { k: true } : {}),
      ...(myCountry() ? { ulke: myCountry() } : {}),
      ...(typeof old.tk === 'string' ? { tk: old.tk } : {}),
      ...(typeof old.tc === 'string' ? { tc: old.tc } : {}),
      ...(typeof old.tid === 'string' && typeof old.tp === 'number' ? { tid: old.tid, tp: old.tp } : {}),
      ...seasonFields(old, hafta),
      v: 1,
    };
    await gap();
    await writePlayer(uid, next);
    l = { ...l, key: f.key, bekleyen: delta - apply, bekleyenM: 0, son: Date.now() };
    saveLocal(l);
    // İşlenen sonuç kayıtları silinir (bir daha sayılmasın; veritabanı da şişmesin)
    if (rs.length) await commit(rs.map((d) => ({ delete: `${ROOT}/${RESULTS}/${d.id}` }))).catch(() => undefined);
    if (savunmalar.length) track('arena_defenses', { n: savunmalar.length });
    const me = toPlayer(uid, next);
    return me ? { me, savunmalar } : null;
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'giris', kod: errCode(e) });
    return null;
  }
}

/** Puanı yakın üç rakip (aynı kategori: erkek/kadın). Az oyuncu varsa aralık genişler. */
export async function findOpponents(me: ArenaPlayer, n = 3): Promise<ArenaPlayer[]> {
  const pool = new Map<string, ArenaPlayer>();
  const add = (docs: { id: string; data: Record<string, unknown> }[]) =>
    docs.forEach((d) => {
      if (d.id === me.uid || pool.has(d.id)) return;
      const p = toPlayer(d.id, d.data);
      if (p && !!p.f.kadin === !!me.f.kadin) pool.set(d.id, p);
    });
  try {
    for (const w of [150, 400]) {
      add(await query(PLAYERS, [['puan', 'GREATER_THAN_OR_EQUAL', me.puan - w], ['puan', 'LESS_THAN_OR_EQUAL', me.puan + w]], ['puan', 'ASCENDING'], 25));
      if (pool.size >= n * 2) break;
    }
    if (pool.size < n) add(await query(PLAYERS, [], ['upd', 'DESCENDING'], 30));
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'rakip', kod: errCode(e) });
  }
  // Öne çıkan (vitrindeki) dövüşçüler: varsa biri listeye girer
  let vitrin: ArenaPlayer | null = null;
  try {
    const vs = (await query(PLAYERS, [['vit', 'GREATER_THAN', Date.now()]], ['vit', 'DESCENDING'], 10)).filter((d) => d.id !== me.uid);
    const d = vs[Math.floor(Math.random() * vs.length)];
    const p = d ? toPlayer(d.id, d.data) : null;
    if (p && !!p.f.kadin === !!me.f.kadin) vitrin = p;
  } catch {
    // vitrin isteği başarısızsa listeyi etkilemez
  }
  const list = await visible([...pool.values()].filter((p) => p.uid !== vitrin?.uid));
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const out = [...(vitrin ? [vitrin] : []), ...list].slice(0, n);
  // Gerçek rakip yetmezse boşluk sparring rakipleriyle dolar (açıkça işaretli)
  if (out.length < n) out.push(...sparringBots(me, n - out.length));
  return out.sort((a, b) => b.puan - a.puan);
}

/**
 * Maç sonucu sunucuya: kendi puanın, karnen ve haftalık puanın güncellenir; rakibe sonuç kaydı bırakılır.
 * Ağ yoksa ya da yazılamazsa null (bilet geri verilir).
 */
export async function reportFight(me: ArenaPlayer, opp: ArenaPlayer, sonuc: 'G' | 'M' | 'B', ko = false): Promise<{ me: ArenaPlayer; delta: number; olay?: LadderEvent; lig?: string } | null> {
  const uid = await arenaUid();
  if (!uid || uid !== me.uid) return null;
  const raw = Math.max(0, me.puan + eloDelta(me.puan, opp.puan, sonuc));
  // Terfi ve küme düşme maçları: lig sınırında puan bekletilir
  const lad = applyLadder(me.puan, raw, sonuc);
  const delta = lad.puan - me.puan;
  const hafta = isoWeek();
  const cfg = await liveConfig().catch(() => ({}) as LiveCfg);
  const kat = doubleActive(cfg) ? 2 : 1;
  const wp = weekPoints(sonuc) * kat;
  const hp = (me.hafta === hafta ? me.hp : 0) + wp;
  const sz = seasonId();
  const szp = (me.sz === sz ? (me.szp ?? 0) : 0) + wp;
  const tur = await activeTourney().catch(() => null);
  const turF = tur ? { tid: tur.id, tp: Math.min(2000, (me.tid === tur.id ? (me.tp ?? 0) : 0) + wp) } : {};
  const kos = (me.hafta === hafta ? (me.ko ?? 0) : 0) + (ko && sonuc === 'G' ? 1 : 0);
  const b = noteBest(lad.puan, null);
  const arsiv = me.sz && me.sz !== sz ? { szo: me.sz, szop: me.szp ?? 0 } : {};
  const next: ArenaPlayer = { ...me, puan: lad.puan, g: me.g + (sonuc === 'G' ? 1 : 0), m: me.m + (sonuc === 'M' ? 1 : 0), hafta, hp, sz, szp, ko: kos, el: b.lig, eb: b.sira || me.eb, ...arsiv, ...turF };
  const base = { puan: next.puan, g: next.g, m: next.m, hafta, hp };
  try {
    await gap();
    try {
      const extra = { sz, szp, ko: kos, el: b.lig, ...(b.sira ? { eb: b.sira } : {}), ...arsiv, ...turF };
      await commit([setW(PLAYERS, uid, { ...base, ...extra }, { mask: [...Object.keys(base), ...Object.keys(extra)] })]);
    } catch (e) {
      // Sunucu kuralı sezon alanlarını henüz tanımıyorsa yalnızca temel alanlar yazılır
      if (!(e instanceof ArenaError) || e.code !== 'PERMISSION_DENIED') throw e;
      await commit([setW(PLAYERS, uid, base, { mask: Object.keys(base) })]);
    }
    wrote();
    void bumpDaily('mac');
    // Rakibe bırakılan kayıt: kim, kim kazandı, kaç puan (rakip açınca yarısı onun puanına işlenir). Sparring rakibine kayıt yok.
    if (isBot(opp.uid)) {
      track('arena_fight', { sonuc, delta, lig: leagueOf(next.puan).id, sparring: 1 });
      return { me: next, delta, olay: lad.olay, lig: lad.lig };
    }
    const w = delta > 0 ? 'a' : 'd';
    const an = `${me.f.ad} ${me.f.soyad}`.slice(0, 24);
    await commit([setW(RESULTS, randomId(), { a: uid, d: opp.uid, w, p: Math.abs(delta), an, al: (me.f.lakap ?? '').slice(0, 24), t: Date.now() }, { create: true })]).catch(() => undefined);
    track('arena_fight', { sonuc, delta, lig: leagueOf(next.puan).id, ...(lad.olay ? { merdiven: lad.olay } : {}) });
    return { me: next, delta, olay: lad.olay, lig: lad.lig };
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'sonuc', kod: errCode(e) });
    return null;
  }
}

/** Haftalık sezon sıralaması (ilk n). */
export async function weeklyTop(n = 50): Promise<ArenaPlayer[]> {
  try {
    const docs = await query(PLAYERS, [['hafta', 'EQUAL', isoWeek()]], ['hp', 'DESCENDING'], n);
    return visible(docs.map((d) => toPlayer(d.id, d.data)).filter((x): x is ArenaPlayer => !!x));
  } catch {
    return [];
  }
}

/** Bu haftaki sıran (1'den başlar); haftada hiç dövüşmediysen null. */
export async function weeklyRank(me: ArenaPlayer): Promise<number | null> {
  if (me.hafta !== isoWeek() || me.hp <= 0) return null;
  try {
    return (await count(PLAYERS, [['hafta', 'EQUAL', me.hafta], ['hp', 'GREATER_THAN', me.hp]], ['hp', 'DESCENDING'])) + 1;
  } catch {
    return null;
  }
}

/** Tek oyuncu (rövanş için). */
export async function getPlayer(uid: string): Promise<ArenaPlayer | null> {
  if (!uid) return null;
  try {
    const d = await getDoc(PLAYERS, uid);
    return d ? toPlayer(uid, d) : null;
  } catch {
    return null;
  }
}

/** Dövüşçünü 24 saat öne çıkar: diğer oyuncuların rakip listesine daha sık düşer (ödüllü reklam). */
export const FEATURE_MS = 24 * 3600 * 1000;
export async function featureMe(me: ArenaPlayer): Promise<number | null> {
  const uid = await arenaUid();
  if (!uid || uid !== me.uid) return null;
  const vit = Date.now() + FEATURE_MS;
  try {
    await gap();
    await commit([setW(PLAYERS, uid, { vit }, { mask: ['vit'] })]);
    wrote();
    track('arena_feature');
    return vit;
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'vitrin', kod: errCode(e) });
    return null;
  }
}

// ---------- Arkadaşını davet et ----------
// Her oyuncunun 6 haneli davet kodu `davet/{kod}` belgesindedir (yalnız sahibi açar, değiştirilemez). Kodu kullanan yeni oyuncu
// `davet_kullan/{kendi uid}` belgesini bir kez açar ve hemen bilet alır. Davet eden, arkadaşı Arena'da 3 maç oynayınca
// (sahte hesapla bilet toplanmasın) kendi cihazında bileti alır ve belgeyi siler.
const INV = 'davet';
const INV_USE = 'davet_kullan';
const INV_PREF = 'yol_davet';
/** Davet eden ve davet edilen başına bilet */
export const INVITE_TICKETS = 10;
/** Davet edenin ödül alacağı en çok arkadaş */
export const INVITE_MAX = 20;
/** Arkadaşın davet edene ödül kazandırması için oynaması gereken Arena maçı */
export const INVITE_MIN_FIGHTS = 3;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

type InvLocal = { kod?: string; kullandi?: boolean; odul?: number };
function invLocal(): InvLocal {
  try {
    return (JSON.parse(getPref(INV_PREF) || '{}') as InvLocal) ?? {};
  } catch {
    return {};
  }
}
const saveInv = (v: InvLocal) => setPref(INV_PREF, JSON.stringify(v));
export const inviteUsed = () => !!invLocal().kullandi;

/** Oyuncunun davet kodu (yoksa açılır). */
export async function myInviteCode(): Promise<string | null> {
  const l = invLocal();
  if (l.kod) return l.kod;
  const uid = await arenaUid();
  if (!uid) return null;
  for (let i = 0; i < 4; i++) {
    const kod = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
    try {
      await commit([{ update: { name: `${ROOT}/${INV}/${kod}`, fields: encFields({ uid }) }, currentDocument: { exists: false } }]);
      saveInv({ ...invLocal(), kod });
      track('invite_code');
      return kod;
    } catch (e) {
      if (!(e instanceof ArenaError)) return null;
    }
  }
  return null;
}

/** Arkadaşının kodunu kullan: 'ok' (bilet verildi), 'yok' (kod bulunamadı), 'kendi', 'kullandin', 'hata'. */
export async function redeemInvite(raw: string): Promise<'ok' | 'yok' | 'kendi' | 'kullandin' | 'hata'> {
  const kod = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (invLocal().kullandi) return 'kullandin';
  if (kod.length !== 6) return 'yok';
  const uid = await arenaUid();
  if (!uid) return 'hata';
  try {
    const d = await getDoc(INV, kod);
    if (!d || typeof d.uid !== 'string') return 'yok';
    if (d.uid === uid) return 'kendi';
    if (await getDoc(INV_USE, uid)) {
      saveInv({ ...invLocal(), kullandi: true });
      return 'kullandin';
    }
    await commit([{ update: { name: `${ROOT}/${INV_USE}/${uid}`, fields: encFields({ o: d.uid, t: Date.now() }) }, currentDocument: { exists: false } }]);
    saveInv({ ...invLocal(), kullandi: true });
    grantTickets(INVITE_TICKETS, `davet-al-${uid}`);
    track('invite_redeem');
    return 'ok';
  } catch {
    return 'hata';
  }
}

// ---------- Canlı ayarlar (yönetim panelinden): duyuru, etkinlikler, turnuva, moderasyon, günlük sayaçlar ----------
// ayar/canli: { duyuru?: { m, bit, ulke? }, cift?: bitiş(ms), bonus?: { id, n, bit } }. Yalnızca yönetici yazar.
export type LiveCfg = { duyuru?: { m: string; bit: number; ulke?: string }; cift?: number; bonus?: { id: string; n: number; bit: number } };
export type Tourney = { id: string; ad: string; bas: number; bit: number; odul: number[] };
type ModInfo = { yasak?: boolean; gz?: boolean; ad?: string; lakap?: string };
let myMod: ModInfo = {};
let banned = false;
/** Oyuncu panelden Arena'dan uzaklaştırıldıysa true (enterArena null döner). */
export const arenaBanned = () => banned;
async function loadMyMod(uid: string) {
  try {
    const d = await getDoc('arena_mod', uid);
    myMod = d ? { yasak: d.yasak === true, gz: d.gz === true, ...(typeof d.ad === 'string' ? { ad: d.ad } : {}), ...(typeof d.lakap === 'string' ? { lakap: d.lakap } : {}) } : {};
  } catch {
    // okunamazsa önceki bilgi kalır
  }
  banned = !!myMod.yasak;
}
/** Sıralamalardan gizlenen oyuncular (10 dk önbellek). */
function hiddenSet(): Promise<Set<string>> {
  return cached('gizli', 600_000, async () => new Set((await query('arena_mod', [['gz', 'EQUAL', true]], undefined, 300)).map((d) => d.id))).catch(() => new Set<string>());
}
async function visible<T extends { uid: string }>(list: T[]): Promise<T[]> {
  const h = await hiddenSet();
  return h.size ? list.filter((p) => !h.has(p.uid)) : list;
}
const numOf = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0);
/** Panel ayarları (10 dk önbellek; force ile yeniden okunur). */
export function liveConfig(force = false): Promise<LiveCfg> {
  if (force) memo.delete('canli');
  return cached('canli', 600_000, async () => {
    const d = (await getDoc('ayar', 'canli')) ?? {};
    const c: LiveCfg = {};
    const du = d.duyuru as Record<string, unknown> | undefined;
    if (du && typeof du.m === 'string' && du.m.trim()) c.duyuru = { m: du.m.slice(0, 200), bit: numOf(du.bit), ...(typeof du.ulke === 'string' && du.ulke ? { ulke: du.ulke } : {}) };
    if (numOf(d.cift)) c.cift = numOf(d.cift);
    const bo = d.bonus as Record<string, unknown> | undefined;
    if (bo && typeof bo.id === 'string') c.bonus = { id: bo.id, n: Math.max(0, Math.min(50, Math.round(numOf(bo.n)))), bit: numOf(bo.bit) };
    return c;
  });
}
export const doubleActive = (c: LiveCfg | null | undefined) => !!c?.cift && c.cift > Date.now();
/** Bu oyuncuya gösterilecek duyuru (süresi dolmamış, ülke hedefi tutuyorsa). */
export function liveNotice(c: LiveCfg | null | undefined): string | null {
  const d = c?.duyuru;
  if (!d || (d.bit && d.bit < Date.now())) return null;
  if (d.ulke && d.ulke !== myCountry()) return null;
  return d.m;
}
/** Panelden açılan bilet bonusunu (etkinlik başına bir kez) verir; verilen bilet sayısı. */
export function claimEventBonus(c: LiveCfg | null | undefined): number {
  const b = c?.bonus;
  if (!b || !b.n || (b.bit && b.bit < Date.now())) return 0;
  const key = `yol_etkinlik_${b.id}`;
  if (getPref(key)) return 0;
  setPref(key, '1');
  grantTickets(b.n, `etkinlik-${b.id}`);
  track('etkinlik_bonus', { n: b.n });
  return b.n;
}
/** Şu an süren özel turnuva (10 dk önbellek). */
export function activeTourney(): Promise<Tourney | null> {
  return cached('turnuva', 600_000, async () => {
    const now = Date.now();
    const docs = await query('turnuva', [['bit', 'GREATER_THAN', now]], ['bit', 'ASCENDING'], 5);
    for (const d of docs) {
      const bas = numOf(d.data.bas);
      if (bas > now) continue;
      const odul = Array.isArray(d.data.odul) ? (d.data.odul as unknown[]).map((x) => Math.max(0, Math.round(numOf(x)))).slice(0, 10) : [];
      return { id: d.id, ad: typeof d.data.ad === 'string' ? d.data.ad.slice(0, 40) : '', bas, bit: numOf(d.data.bit), odul };
    }
    return null;
  });
}
/** Turnuva sıralaması (ilk n). */
export async function tourneyTop(id: string, n = 10): Promise<ArenaPlayer[]> {
  try {
    const docs = await cached(`turnuva:${id}`, 120_000, () => query(PLAYERS, [['tid', 'EQUAL', id]], undefined, 300));
    const list = docs.map((d) => toPlayer(d.id, d.data)).filter((x): x is ArenaPlayer => !!x && (x.tp ?? 0) > 0);
    return (await visible(list)).sort((a, b) => (b.tp ?? 0) - (a.tp ?? 0)).slice(0, n);
  } catch {
    return [];
  }
}

// Günlük sayaçlar (panel grafikleri): gunluk/{YYYY-MM-DD} alanları birer birer artar.
const DAY_PREF = 'yol_gunluk_aktif';
const dayId = () => new Date().toISOString().slice(0, 10);
async function bumpDaily(field: 'aktif' | 'mac' | 'hata' | 'giris') {
  try {
    await commit([{ update: { name: `${ROOT}/gunluk/${dayId()}`, fields: {} }, updateMask: { fieldPaths: [] }, updateTransforms: [{ fieldPath: field, increment: { integerValue: '1' } }] }]);
  } catch {
    // sayaç tutulamazsa oyun etkilenmez
  }
}
let errDay = '';
let errN = 0;
/** Arena hatası: cihaz başına günde en çok 3 kez sayılır (hata göstergesi). */
function noteErr() {
  const d = dayId();
  if (errDay !== d) {
    errDay = d;
    errN = 0;
  }
  if (errN++ < 3) void bumpDaily('hata');
}

// ---------- Hediyeler (yönetim panelinden) ----------
// hediye/{id}: { to: uid | '*' | 'ulke:TR', bilet, koz?, mesaj, t, son }. Yalnızca yönetici yazar.
// Oyuncu hediyeyi alırken hediye_al/{id}_{uid} belgesini bir kez açar; belge zaten varsa hediye ikinci kez verilmez.
const GIFTS = 'hediye';
const GIFTS_TAKEN = 'hediye_al';
const GIFT_PREF = 'yol_hediye_alinan';
export type Gift = { id: string; bilet: number; koz?: string; mesaj: string };
const takenLocal = (): string[] => {
  try {
    const a = JSON.parse(getPref(GIFT_PREF) || '[]') as unknown;
    return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};
const markTaken = (id: string) => setPref(GIFT_PREF, JSON.stringify([...takenLocal().filter((x) => x !== id), id].slice(-100)));

/** Bekleyen hediyeleri alır ve verir (Arena'ya girişte). Verilen hediyeler. */
export async function claimGifts(): Promise<Gift[]> {
  try {
    const uid = await arenaUid();
    if (!uid) return [];
    const ulke = myCountry();
    const hedef = [uid, '*', ...(ulke ? [`ulke:${ulke}`] : [])];
    const docs = await query(GIFTS, [['to', 'IN', hedef]], undefined, 30);
    const now = Date.now();
    const done = new Set(takenLocal());
    const out: Gift[] = [];
    for (const d of docs) {
      if (done.has(d.id)) continue;
      const son = typeof d.data.son === 'number' ? d.data.son : 0;
      if (son && son < now) continue;
      const bilet = Math.max(0, Math.min(500, Math.round(Number(d.data.bilet) || 0)));
      const koz = typeof d.data.koz === 'string' && cosmeticById(d.data.koz) ? d.data.koz : undefined;
      const mesaj = typeof d.data.mesaj === 'string' ? d.data.mesaj.slice(0, 140) : '';
      try {
        await commit([
          {
            update: { name: `${ROOT}/${GIFTS_TAKEN}/${d.id}_${uid}`, fields: encFields({ h: d.id, u: uid }) },
            updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }],
            currentDocument: { exists: false },
          },
        ]);
      } catch (e) {
        // Zaten alınmış (başka bir oturumda) ya da kural reddetti: bir daha denenmez
        if (e instanceof ArenaError && !netErr(e)) markTaken(d.id);
        continue;
      }
      markTaken(d.id);
      if (bilet > 0) grantTickets(bilet, `hediye-${d.id}`);
      if (koz) grantCosmetic(koz);
      out.push({ id: d.id, bilet, koz, mesaj });
    }
    if (out.length) track('hediye_al', { n: out.length, bilet: out.reduce((a, g) => a + g.bilet, 0) });
    return out;
  } catch {
    return [];
  }
}

/** Davet edilen arkadaşlardan Arena'da yeterince oynayanlar için bilet (Arena'ya girişte çağrılır). Verilen bilet sayısı. */
export async function claimInviteRewards(): Promise<number> {
  const uid = await arenaUid();
  if (!uid) return 0;
  try {
    const l = invLocal();
    let odul = l.odul ?? 0;
    if (odul >= INVITE_MAX) return 0;
    const rs = await query(INV_USE, [['o', 'EQUAL', uid]], undefined, 30);
    let n = 0;
    const done: string[] = [];
    for (const d of rs) {
      if (odul >= INVITE_MAX) break;
      const p = await getDoc(PLAYERS, d.id).catch(() => null);
      const fights = p ? (Number(p.g) || 0) + (Number(p.m) || 0) : 0;
      if (fights < INVITE_MIN_FIGHTS) continue;
      if (grantTickets(INVITE_TICKETS, `davet-ver-${d.id}`)) {
        n += INVITE_TICKETS;
        odul++;
      }
      done.push(d.id);
    }
    if (done.length) await commit(done.map((id) => ({ delete: `${ROOT}/${INV_USE}/${id}` }))).catch(() => undefined);
    saveInv({ ...invLocal(), odul });
    if (n) track('invite_reward', { n });
    return n;
  } catch {
    return 0;
  }
}

/** Davet ettiğin ve kodunu kullanan (ödülü henüz gelmemiş) arkadaş sayısı. */
export async function pendingInvites(): Promise<number> {
  const uid = await arenaUid();
  if (!uid) return 0;
  try {
    return (await query(INV_USE, [['o', 'EQUAL', uid]], undefined, 30)).length;
  } catch {
    return 0;
  }
}

// ---------- NakavTok: oyuncuların nakavt klipleri ----------
// Klip video değil, nakavtın oyun verisi (isimler, görünüm, kıyafet, son vuruş satırı): cihazda kafes sahnesiyle yeniden
// oynatılır. Bu yüzden depolama gerekmez ve kimse oyun dışı içerik (video, müzik, yazı) yükleyemez.
// Beğeni ve tepki sayaçları yalnızca kişi başı tek beğeni/tepki belgesiyle birlikte artar (firestore.rules).
const KLIP = 'klip';
const BEGENI = 'klip_begeni';
const TEPKI = 'klip_tepki';
const TAKIP = 'takip';
const SIKAYET = 'klip_sikayet';
const KLIP_SON = 'klip_son';

export type KlipKit = { shorts: string; trim: string; glove: string; gloveTrim?: string; desen?: string; desenRenk?: string };
export type Klip = {
  id: string;
  u: string;
  ad: string;
  rk: string;
  y: 'KO' | 'TKO';
  r: number;
  s: string;
  l: string;
  pl: Record<string, unknown>;
  ol: Record<string, unknown>;
  pk: KlipKit;
  ok: KlipKit;
  ar: number;
  pb: number;
  ob: number;
  c: number;
  b: number;
  x: number;
  t: number;
  kl?: boolean;
};
const toKlip = (id: string, d: Record<string, unknown>): Klip | null => {
  if (typeof d.u !== 'string' || typeof d.ad !== 'string') return null;
  return {
    id,
    u: d.u,
    ad: cleanName(String(d.ad)),
    rk: cleanName(String(d.rk ?? '')),
    y: d.y === 'TKO' ? 'TKO' : 'KO',
    r: Number(d.r) || 1,
    s: String(d.s ?? ''),
    l: String(d.l ?? ''),
    pl: (d.pl as Record<string, unknown>) ?? {},
    ol: (d.ol as Record<string, unknown>) ?? {},
    pk: (d.pk as KlipKit) ?? { shorts: '#c1121f', trim: '#fff', glove: '#b8121f' },
    ok: (d.ok as KlipKit) ?? { shorts: '#1f4fbf', trim: '#fff', glove: '#1740a8' },
    ar: Number(d.ar) || 0,
    pb: Number(d.pb) || 0,
    ob: Number(d.ob) || 0,
    c: Number(d.c) || 0,
    b: Math.max(0, Number(d.b) || 0),
    x: Math.max(0, Number(d.x) || 0),
    t: Number(d.t) || 0,
    kl: !!d.kl,
  };
};
const docName = (col: string, id: string) => `${ROOT}/${col}/${id}`;
const incW = (col: string, id: string, field: string, by: number) => ({
  transform: { document: docName(col, id), fieldTransforms: [{ fieldPath: field, increment: { integerValue: String(by) } }] },
});

/** Klibi paylaşır; kimliğini döndürür. Sunucu aynı oyuncudan 2 dakikada bir klip kabul eder. */
export async function postKlip(k: Omit<Klip, 'id' | 'u' | 'b' | 'x' | 't'>): Promise<string | 'sik' | null> {
  try {
    const t = await token();
    if (!t) return null;
    const id = randomId();
    const now = Date.now();
    await commit([
      { update: { name: docName(KLIP_SON, t.uid), fields: {} }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] },
      setW(KLIP, id, { ...k, u: t.uid, b: 0, x: 0, t: now, kl: clubActive() }, { create: true }),
    ]);
    track('nakavtok_post', { y: k.y });
    return id;
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'klip', kod: errCode(e) });
    return e instanceof ArenaError && e.code === 'PERMISSION_DENIED' ? 'sik' : null;
  }
}

export type FeedKind = 'yeni' | 'populer' | 'takip' | 'benim';
export async function klipFeed(kind: FeedKind, n = 30): Promise<Klip[]> {
  try {
    let rows: { id: string; data: Record<string, unknown> }[] = [];
    if (kind === 'yeni') rows = await query(KLIP, [], ['t', 'DESCENDING'], n);
    else if (kind === 'populer') rows = await query(KLIP, [], ['b', 'DESCENDING'], n);
    else {
      const me = await arenaUid();
      if (!me) return [];
      if (kind === 'benim') rows = await query(KLIP, [['u', 'EQUAL', me]], undefined, n);
      else {
        const ids = (await query(TAKIP, [['u', 'EQUAL', me]], undefined, 30)).map((x) => String(x.data.h)).filter(Boolean);
        if (!ids.length) return [];
        rows = await query(KLIP, [['u', 'IN', ids]], undefined, 60);
      }
    }
    const out = rows.map((r) => toKlip(r.id, r.data)).filter((x): x is Klip => !!x);
    if (kind !== 'populer') out.sort((a, b) => b.t - a.t);
    return out.slice(0, n);
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'akis', kod: errCode(e) });
    return [];
  }
}

/** Bu klibi beğendim mi, hangi tepkiyi verdim */
export async function myKlipState(id: string): Promise<{ begendim: boolean; tepki: number | null }> {
  try {
    const me = await arenaUid();
    if (!me) return { begendim: false, tepki: null };
    const [b, x] = await Promise.all([getDoc(BEGENI, `${id}_${me}`), getDoc(TEPKI, `${id}_${me}`)]);
    return { begendim: !!b, tepki: x ? Number(x.x) : null };
  } catch {
    return { begendim: false, tepki: null };
  }
}

export async function likeKlip(id: string, on: boolean): Promise<boolean> {
  try {
    const me = await arenaUid();
    if (!me) return false;
    const lid = `${id}_${me}`;
    await commit(
      on
        ? [setW(BEGENI, lid, { k: id, u: me }, { create: true }), incW(KLIP, id, 'b', 1)]
        : [{ delete: docName(BEGENI, lid), currentDocument: { exists: true } }, incW(KLIP, id, 'b', -1)],
    );
    return true;
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'begeni', kod: errCode(e) });
    return false;
  }
}

/** Hazır tepki (kişi başı bir tane, değiştirilemez) */
export async function reactKlip(id: string, x: number, ad: string): Promise<boolean> {
  try {
    const me = await arenaUid();
    if (!me) return false;
    await commit([setW(TEPKI, `${id}_${me}`, { k: id, u: me, x, ad: ad.slice(0, 24), t: Date.now() }, { create: true }), incW(KLIP, id, 'x', 1)]);
    return true;
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'tepki', kod: errCode(e) });
    return false;
  }
}
export async function klipReactions(id: string): Promise<{ x: number; ad: string; t: number }[]> {
  try {
    const r = await query(TEPKI, [['k', 'EQUAL', id]], undefined, 40);
    return r.map((d) => ({ x: Number(d.data.x) || 0, ad: cleanName(String(d.data.ad ?? '')), t: Number(d.data.t) || 0 })).sort((a, b) => b.t - a.t);
  } catch {
    return [];
  }
}

export async function following(): Promise<string[]> {
  try {
    const me = await arenaUid();
    if (!me) return [];
    return (await query(TAKIP, [['u', 'EQUAL', me]], undefined, 30)).map((x) => String(x.data.h));
  } catch {
    return [];
  }
}
export async function followUser(h: string, on: boolean): Promise<boolean> {
  try {
    const me = await arenaUid();
    if (!me || me === h) return false;
    const id = `${me}_${h}`;
    await commit(on ? [setW(TAKIP, id, { u: me, h }, { create: true })] : [{ delete: docName(TAKIP, id) }]);
    return true;
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'takip', kod: errCode(e) });
    return false;
  }
}
export async function followerCount(h: string): Promise<number> {
  try {
    return await count(TAKIP, [['h', 'EQUAL', h]]);
  } catch {
    return 0;
  }
}
export async function reportKlip(id: string): Promise<void> {
  try {
    const me = await arenaUid();
    if (!me) return;
    await commit([setW(SIKAYET, `${id}_${me}`, { k: id, u: me, t: Date.now() })]);
  } catch {}
}
export async function deleteKlip(id: string): Promise<boolean> {
  try {
    await commit([{ delete: docName(KLIP, id) }]);
    return true;
  } catch {
    return false;
  }
}


// ---------- Online modlar: aktif oyuncu, arkadaşla dövüş, ülke ligi, takım ligi, haftalık turnuva ----------

/** Cihazın bölgesi (ülke ligi için, ör. TR). */
export function myCountry(): string | undefined {
  try {
    const r = getLocales()[0]?.regionCode;
    return r && /^[A-Z]{2}$/.test(r) ? r : undefined;
  } catch {
    return undefined;
  }
}

let activeCache: { t: number; n: number } | null = null;
/** Bu hafta Arena'da dövüşen oyuncu sayısı (10 dk önbellek). */
export async function activeThisWeek(): Promise<number | null> {
  if (activeCache && Date.now() - activeCache.t < 600_000) return activeCache.n;
  try {
    const n = await count(PLAYERS, [['hafta', 'EQUAL', isoWeek()]]);
    activeCache = { t: Date.now(), n };
    return n;
  } catch {
    return activeCache?.n ?? null;
  }
}

/** Arkadaşla dövüş: arkadaşının 6 haneli davet koduyla onun Arena dövüşçüsü. */
export async function playerByCode(raw: string): Promise<ArenaPlayer | 'yok' | 'kendi' | null> {
  const kod = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (kod.length !== 6) return 'yok';
  try {
    const me = await arenaUid();
    const d = await getDoc(INV, kod);
    const uid = d && typeof d.uid === 'string' ? d.uid : '';
    if (!uid) return 'yok';
    if (uid === me) return 'kendi';
    return (await getPlayer(uid)) ?? 'yok';
  } catch {
    return null;
  }
}

// Büyük tablo sorguları (yüzlerce belge okur): oturum içinde önbellek + aynı anda tek istek.
// Arena her açıldığında yeniden okumak Firestore okumalarının çoğunu oluşturuyordu.
const memo = new Map<string, { t: number; v: Promise<unknown> }>();
function cached<T>(key: string, ttl: number, fn: () => Promise<T>): Promise<T> {
  const m = memo.get(key);
  if (m && Date.now() - m.t < ttl) return m.v as Promise<T>;
  const v = fn().catch((e) => {
    memo.delete(key);
    throw e;
  });
  memo.set(key, { t: Date.now(), v });
  return v;
}

/** Bu haftanın aktif oyuncuları (lig tabloları için, en çok 500; 10 dk önbellek). */
function weekPlayers(): Promise<ArenaPlayer[]> {
  const w = isoWeek();
  return cached(`hafta:${w}`, 600_000, async () => {
    const docs = await query(PLAYERS, [['hafta', 'EQUAL', w]], ['hp', 'DESCENDING'], 500);
    return visible(docs.map((d) => toPlayer(d.id, d.data)).filter((x): x is ArenaPlayer => !!x));
  });
}

export type GroupRow = { id: string; ad: string; hp: number; n: number };
/** Ülke ligi: bu haftaki sezon puanları ülkelere göre toplanır. */
export async function countryTable(): Promise<GroupRow[]> {
  try {
    const m = new Map<string, GroupRow>();
    for (const p of await weekPlayers()) {
      if (!p.ulke) continue;
      const r = m.get(p.ulke) ?? { id: p.ulke, ad: p.ulke, hp: 0, n: 0 };
      r.hp += p.hp;
      r.n++;
      m.set(p.ulke, r);
    }
    return [...m.values()].sort((a, b) => b.hp - a.hp);
  } catch {
    return [];
  }
}

export type CountryBoard = { rows: GroupRow[]; yildiz: Record<string, ArenaPlayer[]> };
let boardCache: { t: number; w: string; b: CountryBoard } | null = null;
/** Ülke ligi skor tablosu: ülke sıralaması ve her ülkenin bu haftaki en çok puan getiren 3 oyuncusu (5 dk önbellek). */
export async function countryBoard(force = false): Promise<CountryBoard | null> {
  const w = isoWeek();
  if (!force && boardCache && boardCache.w === w && Date.now() - boardCache.t < 300_000) return boardCache.b;
  try {
    const m = new Map<string, GroupRow>();
    const yildiz: Record<string, ArenaPlayer[]> = {};
    for (const p of await weekPlayers()) {
      if (!p.ulke || p.hp <= 0) continue;
      const r = m.get(p.ulke) ?? { id: p.ulke, ad: p.ulke, hp: 0, n: 0 };
      r.hp += p.hp;
      r.n++;
      m.set(p.ulke, r);
      const y = (yildiz[p.ulke] ??= []);
      if (y.length < 3) y.push(p); // liste zaten haftalık puana göre sıralı
    }
    const b = { rows: [...m.values()].sort((a, c) => c.hp - a.hp), yildiz };
    boardCache = { t: Date.now(), w, b };
    return b;
  } catch {
    return boardCache?.w === w ? boardCache.b : null;
  }
}

// ---------- Sezon tablosu, sıklet / şehir / nakavt tabloları ----------

/** Bu sezonun sıralaması (sezon puanına göre; 4 hafta). */
export async function seasonTop(n = 50): Promise<ArenaPlayer[]> {
  try {
    const sz = seasonId();
    const all = await cached(`sezon:${sz}`, 600_000, async () => {
      const docs = await query(PLAYERS, [['sz', 'EQUAL', sz]], undefined, 500);
      return (await visible(docs.map((d) => toPlayer(d.id, d.data)).filter((x): x is ArenaPlayer => !!x && (x.szp ?? 0) > 0))).sort((a, b) => (b.szp ?? 0) - (a.szp ?? 0));
    });
    return all.slice(0, n);
  } catch {
    return [];
  }
}
/** Biten sezonun ilk n'i: hâlâ o sezonda kalanlar ve yeni sezona geçip eski puanını arşivleyenler birlikte. */
export async function lastSeasonTop(n = 3): Promise<{ p: ArenaPlayer; puan: number }[]> {
  const sz = prevSeasonId();
  if (sz === seasonId()) return [];
  // Biten sezonun sonucu değişmez: cihazda saklanır, sezon başına bir kez okunur (her Arena girişinde 600 okuma yerine)
  const key = `yol_gecen_sezon_${sz}`;
  try {
    const saved = JSON.parse(getPref(key) || 'null') as { p: ArenaPlayer; puan: number }[] | null;
    if (Array.isArray(saved) && saved.length >= Math.min(n, 3)) return saved.slice(0, n);
  } catch {
    // bozuk kayıt: yeniden okunur
  }
  try {
    const top = await cached(`gecen:${sz}`, 3_600_000, () => fetchLastSeason(sz));
    if (top.length) setPref(key, JSON.stringify(top.slice(0, 3)));
    return top.slice(0, n);
  } catch {
    return [];
  }
}
async function fetchLastSeason(sz: string): Promise<{ p: ArenaPlayer; puan: number }[]> {
  {
    const [a, b] = await Promise.all([query(PLAYERS, [['sz', 'EQUAL', sz]], undefined, 300), query(PLAYERS, [['szo', 'EQUAL', sz]], undefined, 300)]);
    const m = new Map<string, { p: ArenaPlayer; puan: number }>();
    for (const d of a) {
      const p = toPlayer(d.id, d.data);
      if (p && (p.szp ?? 0) > 0) m.set(p.uid, { p, puan: p.szp ?? 0 });
    }
    for (const d of b) {
      const p = toPlayer(d.id, d.data);
      if (p && (p.szop ?? 0) > 0) m.set(p.uid, { p, puan: p.szop ?? 0 });
    }
    return [...m.values()].sort((x, y) => y.puan - x.puan).slice(0, 10);
  }
}

export type WeekBoards = { siklet: Record<string, ArenaPlayer[]>; sehir: GroupRow[]; ko: ArenaPlayer[] };
let wbCache: { t: number; w: string; b: WeekBoards } | null = null;
const cityKey = (s: string) => s.trim().toLocaleUpperCase('tr-TR').replace(/\s+/g, ' ').slice(0, 24);
/** Haftanın sıklet sıralamaları, şehir ligi ve nakavt krallığı (5 dk önbellek). */
export async function weekBoards(): Promise<WeekBoards | null> {
  const w = isoWeek();
  if (wbCache && wbCache.w === w && Date.now() - wbCache.t < 300_000) return wbCache.b;
  try {
    const ps = (await weekPlayers()).filter((p) => p.hp > 0);
    const siklet: Record<string, ArenaPlayer[]> = {};
    const sm = new Map<string, GroupRow>();
    for (const p of ps) {
      (siklet[p.f.siklet] ??= []).push(p);
      const c = p.f.memleket ? cityKey(p.f.memleket) : '';
      if (!c) continue;
      const r = sm.get(c) ?? { id: c, ad: p.f.memleket.trim().slice(0, 24), hp: 0, n: 0 };
      r.hp += p.hp;
      r.n++;
      sm.set(c, r);
    }
    const ko = ps.filter((p) => (p.ko ?? 0) > 0 && p.hafta === w).sort((a, b) => (b.ko ?? 0) - (a.ko ?? 0)).slice(0, 10);
    const b = { siklet, sehir: [...sm.values()].sort((a, c) => c.hp - a.hp), ko };
    wbCache = { t: Date.now(), w, b };
    return b;
  } catch {
    return wbCache?.w === w ? wbCache.b : null;
  }
}
export const myCityKey = (memleket?: string) => (memleket ? cityKey(memleket) : '');

// Takım ligi: takım kodu `arena_takim/{kod}` (ad, kurucu); üyelik oyuncu kaydındaki `tk` alanı. En çok 5 üye.
const TEAM = 'arena_takim';
export const TEAM_MAX = 5;
export type Team = { kod: string; ad: string; u: string };
export async function getTeam(kod: string): Promise<Team | null> {
  try {
    const d = await getDoc(TEAM, kod);
    return d && typeof d.ad === 'string' ? { kod, ad: cleanName(d.ad.slice(0, 24)), u: String(d.u ?? '') } : null;
  } catch {
    return null;
  }
}
export async function teamMembers(kod: string): Promise<ArenaPlayer[]> {
  try {
    const docs = await query(PLAYERS, [['tk', 'EQUAL', kod]], undefined, 20);
    return docs.map((d) => toPlayer(d.id, d.data)).filter((x): x is ArenaPlayer => !!x);
  } catch {
    return [];
  }
}
/** Takım tablosu: takımların bu haftaki sezon puanı toplamı. */
export async function teamTable(): Promise<GroupRow[]> {
  try {
    const m = new Map<string, GroupRow>();
    for (const p of await weekPlayers()) {
      if (!p.tk) continue;
      const r = m.get(p.tk) ?? { id: p.tk, ad: p.tk, hp: 0, n: 0 };
      r.hp += p.hp;
      r.n++;
      m.set(p.tk, r);
    }
    const rows = [...m.values()].sort((a, b) => b.hp - a.hp).slice(0, 20);
    await Promise.all(rows.map(async (r) => { const t = await getTeam(r.id); if (t) r.ad = t.ad; }));
    return rows;
  } catch {
    return [];
  }
}
async function setMyField(me: ArenaPlayer, field: 'tk' | 'tc', value: string | null): Promise<boolean> {
  const uid = await arenaUid();
  if (!uid || uid !== me.uid) return false;
  try {
    await gap();
    await commit([setW(PLAYERS, uid, value ? { [field]: value } : {}, { mask: [field] })]);
    wrote();
    return true;
  } catch (e) {
    noteErr(); track('arena_err', { yer: field, kod: errCode(e) });
    return false;
  }
}
/** Takım kur: 6 haneli kod üretir, takımı açar ve seni üye yapar. */
export async function createTeam(me: ArenaPlayer, ad: string): Promise<Team | null> {
  const uid = await arenaUid();
  if (!uid) return null;
  const name = cleanName(ad.trim().slice(0, 24));
  if (name.length < 3) return null;
  for (let i = 0; i < 4; i++) {
    const kod = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
    try {
      await commit([setW(TEAM, kod, { ad: name, u: uid }, { create: true })]);
      if (!(await setMyField(me, 'tk', kod))) return null;
      track('arena_team', { islem: 'kur' });
      return { kod, ad: name, u: uid };
    } catch (e) {
      if (!(e instanceof ArenaError) || e.code === 'PERMISSION_DENIED') return null;
    }
  }
  return null;
}
/** Takıma katıl (kodla). */
export async function joinTeam(me: ArenaPlayer, raw: string): Promise<Team | 'yok' | 'dolu' | null> {
  const kod = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const t = kod.length === 6 ? await getTeam(kod) : null;
  if (!t) return 'yok';
  if ((await teamMembers(kod)).filter((p) => p.uid !== me.uid).length >= TEAM_MAX) return 'dolu';
  if (!(await setMyField(me, 'tk', kod))) return null;
  track('arena_team', { islem: 'katil' });
  return t;
}
export const leaveTeam = (me: ArenaPlayer) => setMyField(me, 'tk', null);
/** Turnuva şampiyonluğunu kaydına yazar (haftanın şampiyonları listesi). */
export const markChampion = (me: ArenaPlayer) => setMyField(me, 'tc', isoWeek());
/** Bu haftanın turnuva şampiyonları. */
export async function weekChampions(n = 10): Promise<ArenaPlayer[]> {
  try {
    const docs = await query(PLAYERS, [['tc', 'EQUAL', isoWeek()]], undefined, n);
    return docs.map((d) => toPlayer(d.id, d.data)).filter((x): x is ArenaPlayer => !!x);
  } catch {
    return [];
  }
}
/** Turnuva kurası: puanı yakın 7 rakip (az oyuncu varsa sparring dövüşçüleriyle tamamlanır). */
export async function tournamentField(me: ArenaPlayer): Promise<ArenaPlayer[]> {
  const pool = new Map<string, ArenaPlayer>();
  try {
    for (const op of ['GREATER_THAN_OR_EQUAL', 'LESS_THAN_OR_EQUAL'] as const) {
      const docs = await query(PLAYERS, [['puan', op, me.puan]], ['puan', op === 'GREATER_THAN_OR_EQUAL' ? 'ASCENDING' : 'DESCENDING'], 12);
      for (const d of docs) {
        if (d.id === me.uid) continue;
        const p = toPlayer(d.id, d.data);
        if (p && !!p.f.kadin === !!me.f.kadin) pool.set(p.uid, p);
      }
    }
  } catch {}
  const list = [...pool.values()].sort(() => Math.random() - 0.5).slice(0, 7);
  if (list.length < 7) for (const b of sparringBots(me, 7 - list.length)) list.push(b);
  return list.slice(0, 7);
}

// ---------- Online Onur Listesi: biten kariyerler kariyer puanıyla dünya sıralamasına girer ----------
const ONUR = 'onur';
export type HofRow = {
  id: string;
  u: string;
  ad: string;
  lk: string;
  ulke: string;
  p: number;
  g: number;
  m: number;
  b: number;
  kemer: number;
  yas: number;
  /** Prestij yıldızı (0-5) */
  pr: number;
  t: number;
};
const toHof = (id: string, d: Record<string, unknown>): HofRow | null =>
  typeof d.u === 'string' && typeof d.ad === 'string'
    ? { id, u: d.u, ad: cleanName(d.ad), lk: cleanName(String(d.lk ?? '')), ulke: String(d.ulke ?? ''), p: Number(d.p) || 0, g: Number(d.g) || 0, m: Number(d.m) || 0, b: Number(d.b) || 0, kemer: Number(d.kemer) || 0, yas: Number(d.yas) || 0, pr: Number(d.pr) || 0, t: Number(d.t) || 0 }
    : null;

/** Kariyeri listeye yazar (aynı kariyer için tekrar yazılırsa günceller). Belge kimliği: uid_kariyerAnahtarı. */
export async function submitHof(key: string, row: Omit<HofRow, 'id' | 'u' | 't'>): Promise<string | null> {
  try {
    const t = await token();
    if (!t) return null;
    const id = `${t.uid}_${key}`;
    const data = { ...row, ad: cleanName(row.ad), lk: cleanName(row.lk), p: Math.max(0, Math.min(20000, Math.round(row.p))), u: t.uid };
    await commit([{ update: { name: docName(ONUR, id), fields: encFields(data) }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] }]);
    track('hof_submit', { p: data.p });
    return id;
  } catch (e) {
    noteErr(); track('arena_err', { yer: 'onur', kod: errCode(e) });
    return null;
  }
}
export async function hofTop(n = 100): Promise<HofRow[] | null> {
  try {
    const rows = await query(ONUR, [], ['p', 'DESCENDING'], n);
    return rows.map((r) => toHof(r.id, r.data)).filter((x): x is HofRow => !!x);
  } catch {
    return null;
  }
}
/** Bu puanın dünya sırası (1'den başlar). */
export async function hofRank(p: number): Promise<number | null> {
  try {
    return (await count(ONUR, [['p', 'GREATER_THAN', p]])) + 1;
  } catch {
    return null;
  }
}
export async function hofTotal(): Promise<number | null> {
  try {
    return await count(ONUR, []);
  } catch {
    return null;
  }
}
