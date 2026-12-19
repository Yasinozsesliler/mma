// Haftalık Arena Turnuvası: 8 kişilik eleme ağacı (sen + puanı yakın 7 dövüşçü). Haftada bir kez, giriş 1 bilet.
// Sen çeyrek final, yarı final ve finali oynarsın; diğer eşleşmeler güç ve puana göre hesaplanır.
// Puan ve sezon puanı değişmez. Şampiyon: +5 bilet, "Turnuva Şampiyonu" unvanı ve haftanın şampiyonları listesi; finalist: +2 bilet.
import { isoWeek, markChampion, tournamentField, type ArenaPlayer } from './arena';
import { grantTickets, spendTicket } from './arenaTickets';
import { grantCosmetic } from './cosmetics';
import { getPref, setPref } from './prefs';
import { track } from './analytics';

const KEY = 'yol_arena_turnuva';
export const TOURNEY_PRIZE = 5;
export const TOURNEY_FINALIST = 2;
export type Tourney = {
  hafta: string;
  /** 7 rakip, kura sırasıyla: [0] çeyrek finalde sen; [1]-[2], [3]-[4], [5]-[6] diğer çeyrekler */
  r: ArenaPlayer[];
  /** Oynadığın tur: 0 çeyrek, 1 yarı, 2 final, 3 bitti */
  tur: number;
  durum: 'devam' | 'elendi' | 'sampiyon';
  /** Hesaplanan diğer eşleşmelerin kazananları (r içindeki sıra) */
  q: number[];
  /** Diğer yarı finalin kazananı */
  sf: number | null;
};

const pow = (p: ArenaPlayer) => Object.values(p.f.stats).reduce((a, v) => a + v, 0) / 7 + p.puan / 40;
/** Hafta ve kişiye göre sabit kura zarı (tekrar açınca aynı sonuç). */
function sim(a: number, b: number, t: Tourney, salt: number): number {
  const A = t.r[a], B = t.r[b];
  let x = [...(t.hafta + A.uid + B.uid)].reduce((h, c) => (h * 31 + c.charCodeAt(0) + salt) >>> 0, 7);
  x = (x * 1664525 + 1013904223) >>> 0;
  const r = x / 4294967296;
  const pa = 1 / (1 + Math.exp((pow(B) - pow(A)) / 6));
  return r < pa ? a : b;
}

export function loadTourney(): Tourney | null {
  try {
    const t = JSON.parse(getPref(KEY) || 'null') as Tourney | null;
    return t && t.hafta === isoWeek() && Array.isArray(t.r) && t.r.length === 7 ? t : null;
  } catch {
    return null;
  }
}
const save = (t: Tourney) => setPref(KEY, JSON.stringify(t));
export const tourneyPlayedThisWeek = () => !!loadTourney();

/** Turnuvaya gir: 1 bilet; kura çekilir. */
export async function enterTourney(me: ArenaPlayer): Promise<Tourney | 'bilet' | null> {
  if (loadTourney()) return loadTourney();
  const r = await tournamentField(me);
  if (r.length < 7) return null;
  if (!spendTicket()) return 'bilet';
  const t: Tourney = { hafta: isoWeek(), r, tur: 0, durum: 'devam', q: [], sf: null };
  t.q = [sim(1, 2, t, 1), sim(3, 4, t, 2), sim(5, 6, t, 3)];
  t.sf = sim(t.q[1], t.q[2], t, 4);
  save(t);
  track('arena_tourney', { islem: 'giris' });
  return t;
}

/** Şu anki rakibin (r içindeki sıra). */
export function currentOpp(t: Tourney): number | null {
  if (t.durum !== 'devam') return null;
  return t.tur === 0 ? 0 : t.tur === 1 ? t.q[0] : t.sf;
}

export type TourneyEvent = { tur: number; kazandin: boolean; sampiyon: boolean; odul: number };
/** Maç sonucunu işler; ödülleri verir. */
export function applyTourney(me: ArenaPlayer, sonuc: 'G' | 'M' | 'B'): TourneyEvent | null {
  const t = loadTourney();
  if (!t || t.durum !== 'devam') return null;
  const tur = t.tur;
  const kazandin = sonuc === 'G';
  let odul = 0;
  if (!kazandin) {
    t.durum = 'elendi';
    if (tur === 2) { odul = TOURNEY_FINALIST; grantTickets(odul, `turnuva-final-${t.hafta}`); }
  } else if (tur === 2) {
    t.durum = 'sampiyon';
    t.tur = 3;
    odul = TOURNEY_PRIZE;
    grantTickets(odul, `turnuva-sampiyon-${t.hafta}`);
    grantCosmetic('unv_turnuva');
    void markChampion(me);
  } else t.tur++;
  save(t);
  track('arena_tourney', { islem: kazandin ? 'galibiyet' : 'eleme', tur });
  return { tur, kazandin, sampiyon: t.durum === 'sampiyon', odul };
}
