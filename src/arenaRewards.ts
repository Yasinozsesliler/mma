// Online Arena ödülleri: haftalık sezon puanı basamakları (her hafta bilet + ilk seferde kalıcı kozmetik)
// ve lig yükselişleri (kalıcı kozmetik). Kozmetikler satılmaz; yalnızca Arena'da kazanılır.
import { isoWeek, leagueOf, LEAGUES, type League } from './arenaCore';
import { grantTickets } from './arenaTickets';
import { grantCosmetic } from './cosmetics';
import { cosmeticById } from './engine/cosmetics';
import { getPref, setPref } from './prefs';
import { track } from './analytics';

export type WeekStep = { hp: number; bilet: number; kozmetik: string };
/** Haftalık basamaklar: günde en çok 8 maç (24 puan) yapılabildiği için 45 puan ~2 dolu gün ister */
export const WEEK_STEPS: WeekStep[] = [
  { hp: 15, bilet: 2, kozmetik: 'unv_arena' },
  { hp: 30, bilet: 3, kozmetik: 'cer_arena' },
  { hp: 45, bilet: 5, kozmetik: 'eld_arena' },
];
/** Lig ödülleri (bir kez) */
export const LEAGUE_REWARDS: Partial<Record<League['id'], string>> = {
  gumus: 'sort_arena_gumus',
  altin: 'sort_arena_altin',
  elmas: 'eld_arena_elmas',
  efsane: 'unv_arena_efsane',
};

const KEY = 'yol_arena_odul';
type St = { hafta: string; basamak: number; ligler: string[] };
function load(): St {
  try {
    const s = JSON.parse(getPref(KEY) || 'null') as St | null;
    if (s && typeof s.basamak === 'number') return { hafta: s.hafta ?? '', basamak: s.basamak, ligler: Array.isArray(s.ligler) ? s.ligler : [] };
  } catch {}
  return { hafta: '', basamak: 0, ligler: [] };
}

export type Reward = { ad: string; bilet: number };
/** Puan ve haftalık sezon puanına göre yeni kazanılan ödülleri verir ve döndürür. */
export function claimArenaRewards(me: { puan: number; hafta: string; hp: number }): Reward[] {
  const s = load();
  const w = isoWeek();
  if (s.hafta !== w) {
    s.hafta = w;
    s.basamak = 0;
  }
  const out: Reward[] = [];
  const hp = me.hafta === w ? me.hp : 0;
  while (s.basamak < WEEK_STEPS.length && hp >= WEEK_STEPS[s.basamak].hp) {
    const st = WEEK_STEPS[s.basamak];
    grantTickets(st.bilet, `arena_odul_${w}_${s.basamak}`);
    grantCosmetic(st.kozmetik);
    out.push({ ad: cosmeticById(st.kozmetik)?.ad ?? '', bilet: st.bilet });
    track('arena_reward', { tur: 'hafta', basamak: s.basamak + 1 });
    s.basamak++;
  }
  const lig = leagueOf(me.puan);
  for (const l of LEAGUES) {
    const id = LEAGUE_REWARDS[l.id];
    if (!id || l.min > lig.min || s.ligler.includes(l.id)) continue;
    s.ligler.push(l.id);
    grantCosmetic(id);
    out.push({ ad: cosmeticById(id)?.ad ?? '', bilet: 0 });
    track('arena_reward', { tur: 'lig', lig: l.id });
  }
  setPref(KEY, JSON.stringify(s));
  return out;
}
/** Bu haftaki basamak durumu (ilerleme kartı için) */
export function weekProgress(me: { hafta: string; hp: number }) {
  const w = isoWeek();
  const s = load();
  return { hp: me.hafta === w ? me.hp : 0, alinan: s.hafta === w ? s.basamak : 0 };
}
