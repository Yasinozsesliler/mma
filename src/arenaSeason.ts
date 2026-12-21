// Online Arena sezonları ve yerel ilerleme: 4 haftalık sezonlar (sezon kemeri), terfi ve küme düşme maçları,
// sezon karnesi, sezon yolu (Elo'dan bağımsız ödüller), en iyi derece ve geri dönen oyuncu paketi.
// Saf mantık + cihazda saklanan durum; sunucu yazışı arena.ts'de.
import { leagueOf, LEAGUES, type League } from './arenaCore';
import { grantTickets } from './arenaTickets';
import { grantCosmetic } from './cosmetics';
import { cosmeticById } from './engine/cosmetics';
import { getPref, setPref } from './prefs';
import { track } from './analytics';

// ---------- Sezon (4 hafta) ----------

/** İlk sezonun başladığı pazartesi (UTC). Sezonlar 4 haftalıktır. */
const EPOCH = Date.UTC(2026, 11, 21);
const WEEK = 604_800_000;
export const SEASON_WEEKS = 4;
const idx = (t: number) => Math.floor((t - EPOCH) / (WEEK * SEASON_WEEKS));
/** Sezon kimliği: 'S1', 'S2'… */
export const seasonId = (t = Date.now()) => `S${Math.max(1, idx(t) + 1)}`;
export const prevSeasonId = (t = Date.now()) => `S${Math.max(1, idx(t))}`;
export const seasonNo = (id: string) => Number(id.slice(1)) || 1;
/** Uzun sezonun bitişi */
export const longSeasonEnds = (t = Date.now()) => EPOCH + (Math.max(0, idx(t)) + 1) * WEEK * SEASON_WEEKS;

// ---------- Terfi ve küme düşme maçları ----------

type Ladder = { terfi?: League['id']; dusme?: League['id'] };
const LAD = 'yol_arena_merdiven';
const ladder = (): Ladder => {
  try {
    return (JSON.parse(getPref(LAD) || 'null') as Ladder | null) ?? {};
  } catch {
    return {};
  }
};
const saveLadder = (l: Ladder) => setPref(LAD, JSON.stringify(l));
export const pendingLadder = () => ladder();

export type LadderEvent = 'terfi_maci' | 'terfi' | 'terfi_kacti' | 'dusme_maci' | 'kurtuldu' | 'dustu';
const nextLeague = (l: League) => LEAGUES[LEAGUES.findIndex((x) => x.id === l.id) + 1];

/**
 * Maç sonrası puan: lig sınırını geçen oyuncu doğrudan yükselmez, önce terfi maçına çıkar; lig altına düşecek oyuncu
 * önce küme düşme maçına çıkar. Sunucu kuralı (yazış başına en çok +40) bozulmaz.
 */
export function applyLadder(old: number, raw: number, sonuc: 'G' | 'M' | 'B'): { puan: number; olay?: LadderEvent; lig?: League['id'] } {
  const l = ladder();
  if (l.terfi) {
    const hedef = LEAGUES.find((x) => x.id === l.terfi)!;
    saveLadder({});
    if (sonuc === 'G') return { puan: Math.min(old + 40, Math.max(raw, hedef.min + 15)), olay: 'terfi', lig: hedef.id };
    return { puan: Math.min(raw, hedef.min - 1), olay: 'terfi_kacti', lig: hedef.id };
  }
  if (l.dusme) {
    saveLadder({});
    return sonuc === 'M' ? { puan: raw, olay: 'dustu', lig: l.dusme } : { puan: Math.max(raw, old), olay: 'kurtuldu', lig: l.dusme };
  }
  const cur = leagueOf(old);
  const nl = nextLeague(cur);
  if (nl && old < nl.min && raw >= nl.min) {
    saveLadder({ terfi: nl.id });
    return { puan: nl.min - 1, olay: 'terfi_maci', lig: nl.id };
  }
  if (cur.min > 0 && raw < cur.min && old >= cur.min) {
    saveLadder({ dusme: cur.id });
    return { puan: cur.min, olay: 'dusme_maci', lig: cur.id };
  }
  return { puan: raw };
}

// ---------- Yerel sezon karnesi ve sezon yolu ----------

export type SeasonCard = { sz: string; g: number; m: number; ko: number; szp: number; enIyiLig: number; enIyiSira: number; xp: number; alinan: number };
const CARD = 'yol_arena_sezon';
const empty = (sz: string): SeasonCard => ({ sz, g: 0, m: 0, ko: 0, szp: 0, enIyiLig: 0, enIyiSira: 0, xp: 0, alinan: 0 });
function loadCard(): { cur: SeasonCard; eski?: SeasonCard; gosterildi?: string } {
  try {
    const v = JSON.parse(getPref(CARD) || 'null') as { cur: SeasonCard; eski?: SeasonCard; gosterildi?: string } | null;
    if (v?.cur) return v;
  } catch {}
  return { cur: empty(seasonId()) };
}
const saveCard = (v: ReturnType<typeof loadCard>) => setPref(CARD, JSON.stringify(v));
/** Sezon değiştiyse kartı arşivler */
function rolled() {
  const v = loadCard();
  const sz = seasonId();
  if (v.cur.sz !== sz) {
    const eski = v.cur.g + v.cur.m > 0 ? v.cur : v.eski;
    const n = { cur: empty(sz), eski, gosterildi: v.gosterildi };
    saveCard(n);
    return n;
  }
  return v;
}
export const seasonCard = () => rolled().cur;
/** Biten sezonun karnesi (bir kez gösterilir) */
export function pendingSeasonReport(): SeasonCard | null {
  const v = rolled();
  return v.eski && v.gosterildi !== v.eski.sz ? v.eski : null;
}
export function markSeasonReportShown() {
  const v = rolled();
  if (v.eski) saveCard({ ...v, gosterildi: v.eski.sz });
}

/** Sezon yolu: Elo'dan bağımsız; galibiyet 3, mağlubiyet 1, nakavt +1 XP. */
export const ROAD: { xp: number; bilet: number; kozmetik?: string }[] = [
  { xp: 10, bilet: 2 },
  { xp: 25, bilet: 3 },
  { xp: 45, bilet: 3, kozmetik: 'unv_sezon' },
  { xp: 70, bilet: 4 },
  { xp: 100, bilet: 6, kozmetik: 'eld_sezon' },
];

/** Maç sonrası yerel karne + sezon yolu ödülleri. Açılan ödüller döner. */
export function noteSeasonFight(sonuc: 'G' | 'M' | 'B', ko: boolean, puan: number): { bilet: number; ad: string }[] {
  const v = rolled();
  const c = { ...v.cur };
  if (sonuc === 'G') c.g++;
  else if (sonuc === 'M') c.m++;
  if (ko) c.ko++;
  c.szp += sonuc === 'G' ? 3 : sonuc === 'B' ? 2 : 1;
  c.xp += (sonuc === 'G' ? 3 : 1) + (ko ? 1 : 0);
  c.enIyiLig = Math.max(c.enIyiLig, LEAGUES.findIndex((l) => l.id === leagueOf(puan).id));
  const out: { bilet: number; ad: string }[] = [];
  while (c.alinan < ROAD.length && c.xp >= ROAD[c.alinan].xp) {
    const r = ROAD[c.alinan];
    grantTickets(r.bilet, `arena_yol_${c.sz}_${c.alinan}`);
    if (r.kozmetik) grantCosmetic(r.kozmetik);
    out.push({ bilet: r.bilet, ad: r.kozmetik ? (cosmeticById(r.kozmetik)?.ad ?? '') : '' });
    track('arena_reward', { tur: 'sezon_yolu', basamak: c.alinan + 1 });
    c.alinan++;
  }
  saveCard({ ...v, cur: c });
  return out;
}
/** Haftalık sıra görüldükçe sezonun en iyi sırası */
export function noteSeasonRank(r: number | null) {
  if (!r) return;
  const v = rolled();
  if (!v.cur.enIyiSira || r < v.cur.enIyiSira) saveCard({ ...v, cur: { ...v.cur, enIyiSira: r } });
}

// ---------- Tüm zamanların en iyi derecesi (rozet) ----------

const BEST = 'yol_arena_eniyi';
export type Best = { lig: number; sira: number };
export function bestEver(): Best {
  try {
    const b = JSON.parse(getPref(BEST) || 'null') as Best | null;
    if (b) return { lig: b.lig ?? 0, sira: b.sira ?? 0 };
  } catch {}
  return { lig: 0, sira: 0 };
}
export function noteBest(puan: number, sira: number | null): Best {
  const b = bestEver();
  const lig = Math.max(b.lig, LEAGUES.findIndex((l) => l.id === leagueOf(puan).id));
  const s = sira && (!b.sira || sira < b.sira) ? sira : b.sira;
  const n = { lig, sira: s };
  if (n.lig !== b.lig || n.sira !== b.sira) setPref(BEST, JSON.stringify(n));
  return n;
}

// ---------- Geri dönen oyuncu paketi ----------

const SEEN = 'yol_arena_son_giris';
export const COMEBACK_DAYS = 4;
export const COMEBACK_TICKETS = 5;
/** Arena'ya en az 4 gün uğramayan oyuncuya bir kerelik bilet paketi. Verilen bilet sayısı döner. */
export function claimComeback(): number {
  const now = Date.now();
  const last = Number(getPref(SEEN)) || 0;
  setPref(SEEN, String(now));
  if (!last || now - last < COMEBACK_DAYS * 86_400_000) return 0;
  const ok = grantTickets(COMEBACK_TICKETS, `arena_donus_${Math.floor(now / 86_400_000)}`);
  if (ok) track('arena_comeback', { gun: Math.floor((now - last) / 86_400_000) });
  return ok ? COMEBACK_TICKETS : 0;
}

// ---------- Arena Kralı ve sezon kemeri ----------

/** Haftalık 1 numara olunca kalıcı unvan (bir kez) */
export function claimKing(sira: number | null): boolean {
  if (sira !== 1 || getPref('yol_arena_kral') === '1') return false;
  setPref('yol_arena_kral', '1');
  grantCosmetic('unv_arena_kral');
  track('arena_reward', { tur: 'kral' });
  return true;
}
/** Biten sezonun şampiyonuna sezon kemeri (sezon başına bir kez) */
export function claimSeasonBelt(sz: string): boolean {
  const k = `yol_arena_kemer_${sz}`;
  if (getPref(k) === '1') return false;
  setPref(k, '1');
  grantCosmetic('sort_sezon_kemer');
  grantTickets(10, `arena_kemer_${sz}`);
  track('arena_reward', { tur: 'sezon_kemeri', sz });
  return true;
}
