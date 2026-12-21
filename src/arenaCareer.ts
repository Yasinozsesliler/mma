// Arena → kariyer köprüsü: Arena'da puanlı maç kazanmak kariyerdeki dövüşçüye şöhret ve küçük bir prim olarak döner.
// Kazançlar cihazda birikir; oyuncu bir kariyere "Devam et" dediğinde o kariyere işlenir ve haberlere yazılır.
// Günde en çok 3 galibiyet sayılır (Arena'yı kasmak kariyeri bozmasın).
import { track } from './analytics';
import type { GameState } from './engine/types';
import { L, LOC } from './i18n';
import { getPref, setPref } from './prefs';

const KEY = 'yol_arena_kariyer';
export const ARENA_CAREER_DAILY = 3;
/** Galibiyet başına popülerlik ve prim (kariyer aşamasına göre) */
const POP = 1;
const PRIM: Record<GameState['stage'], number> = { amator: 150, bolgesel: 600, buyuk: 2500, ufc: 8000 };

type St = { gun: string; bugun: number; bekleyen: number };
const today = () => new Date().toISOString().slice(0, 10);
function load(): St {
  try {
    const s = JSON.parse(getPref(KEY) || 'null') as St | null;
    if (s && typeof s.bekleyen === 'number') return { gun: s.gun ?? '', bugun: s.bugun ?? 0, bekleyen: Math.max(0, s.bekleyen) };
  } catch {}
  return { gun: '', bugun: 0, bekleyen: 0 };
}

/** Puanlı Arena galibiyeti: günlük sınır dolmadıysa bir galibiyet kariyere sayılır. Sayıldıysa true. */
export function noteArenaWin(): boolean {
  const s = load();
  const g = today();
  if (s.gun !== g) {
    s.gun = g;
    s.bugun = 0;
  }
  if (s.bugun >= ARENA_CAREER_DAILY) return false;
  s.bugun++;
  s.bekleyen = Math.min(30, s.bekleyen + 1);
  setPref(KEY, JSON.stringify(s));
  return true;
}

export const pendingArenaWins = () => load().bekleyen;

/** Biriken Arena galibiyetlerini kariyere işler (kopya döner). Antrenör/emeklilik kayıtlarına işlenmez. */
export function applyArenaToCareer(s: GameState | null): GameState | null {
  if (!s || s.phase === 'emeklilik' || s.antrenor || s.phase === 'antrenor') return s;
  const st = load();
  if (st.bekleyen <= 0) return s;
  const n = st.bekleyen;
  const pop = n * POP;
  const prim = n * (PRIM[s.stage] ?? 0);
  const next: GameState = { ...s, populerlik: Math.max(0, Math.min(100, s.populerlik + pop)), para: s.para + prim, haberler: [L("🏟️ Arena'daki {0} galibiyetin konuşuluyor: +{1} popülerlik, +${2} prim.", [n, pop, prim.toLocaleString(LOC)]), ...s.haberler] };
  setPref(KEY, JSON.stringify({ ...st, bekleyen: 0 }));
  track('arena_kariyer', { n, pop, prim });
  return next;
}
