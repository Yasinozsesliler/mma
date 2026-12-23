// Haftalık antrenman planı: 7 gün × 3 seans (sabah, öğle, akşam). Oyuncu seanslara modül yerleştirir;
// kamp bitince (runCamp) plan ek gelişim, sağlık, yorgunluk ve sakatlık riski olarak yansır.
import { L } from '../i18n';
import { boxingActive } from './boxing';
import { addStat } from './character';
import { clamp } from './rng';
import { STAT_LABELS, type CampState, type GameState, type StatKey } from './types';

export type ModuleId = 'vurus' | 'gures' | 'guc' | 'sparring' | 'toparlanma' | 'kardiyo';
export const PLAN_SLOTS = 21;

const MODULES_BASE: Record<ModuleId, { ad: () => string; alt: () => string; icon: string; stat?: StatKey; stat2?: StatKey; yuk: number }> = {
  vurus: { ad: () => L("VURUŞ"), alt: () => L("(HIIT)"), icon: 'boxing-glove', stat: 'vurus', stat2: 'hiz', yuk: 1 },
  gures: { ad: () => L("GÜREŞ"), alt: () => L("(TAKEDOWN)"), icon: 'kabaddi', stat: 'gures', stat2: 'yer', yuk: 1 },
  guc: { ad: () => L("GÜÇ VE"), alt: () => L("KONDİSYON"), icon: 'weight-lifter', stat: 'kondisyon', stat2: 'cene', yuk: 1 },
  sparring: { ad: () => L("SPARRING"), alt: () => L("(TEKNİK)"), icon: 'karate', stat: 'iq', stat2: 'cene', yuk: 1.4 },
  toparlanma: { ad: () => L("TOPARLANMA"), alt: () => L("SEANSI"), icon: 'spa', yuk: -1 },
  kardiyo: { ad: () => L("KARDİYO"), alt: () => '', icon: 'run-fast', stat: 'kondisyon', stat2: 'hiz', yuk: 0.8 },
};
/** Boks Modu'nda güreş seansı yerine savunma seansı (kafa hareketi, blok, ayak oyunu) gelir. */
const BOX_GURES = { ad: () => L("SAVUNMA"), alt: () => L("(KAFA HAREKETİ)"), icon: 'shield-half-full', stat: 'hiz' as StatKey, stat2: 'cene' as StatKey, yuk: 1 };
export const MODULES = new Proxy(MODULES_BASE, { get: (o, k) => (k === 'gures' && boxingActive() ? BOX_GURES : o[k as ModuleId]) }) as typeof MODULES_BASE;
export const MODULE_IDS = Object.keys(MODULES_BASE) as ModuleId[];

/** Odak alanına göre hazır plan (oyuncu dokunmazsa bu uygulanır). */
export function defaultWeekPlan(focus?: StatKey): (ModuleId | null)[] {
  const main: ModuleId = focus === 'gures' || focus === 'yer' ? 'gures' : focus === 'kondisyon' ? 'guc' : focus === 'iq' || focus === 'cene' ? 'sparring' : 'vurus';
  const day = (m: ModuleId | null, o: ModuleId | null, a: ModuleId | null) => [m, o, a];
  return [
    ...day(main, 'kardiyo', null),
    ...day(main, 'guc', null),
    ...day('sparring', null, 'toparlanma'),
    ...day(main, 'gures', null),
    ...day(main, 'guc', null),
    ...day('sparring', 'kardiyo', null),
    ...day('toparlanma', null, null),
  ];
}

export function weekPlan(k: CampState): (ModuleId | null)[] {
  return k.haftaPlan ?? defaultWeekPlan(k.focus);
}

export function setPlanSlot(s: GameState, i: number, m: ModuleId | null) {
  const k = s.pending.kamp;
  if (!k || i < 0 || i >= PLAN_SLOTS) return;
  const p = [...weekPlan(k)];
  p[i] = p[i] === m ? null : m;
  k.haftaPlan = p;
}

export function clearPlan(s: GameState) {
  const k = s.pending.kamp;
  if (k) k.haftaPlan = Array(PLAN_SLOTS).fill(null);
}

/** Planın etkisi: istatistik artışları, sağlık, yorgunluk ve sakatlık riski çarpanı. */
export function planEffect(plan: (ModuleId | null)[]) {
  const count = (m: ModuleId) => plan.filter((x) => x === m).length;
  const gain: Partial<Record<StatKey, number>> = {};
  for (const id of MODULE_IDS) {
    const d = MODULES[id];
    const n = count(id);
    if (d.stat) gain[d.stat] = (gain[d.stat] ?? 0) + n / 4;
    if (d.stat2) gain[d.stat2] = (gain[d.stat2] ?? 0) + n / 9;
  }
  const out: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(gain) as [StatKey, number][]) if (Math.floor(v) > 0) out[k] = Math.min(2, Math.floor(v));
  const yuk = plan.reduce((t, x) => t + (x && MODULES[x].yuk > 0 ? MODULES[x].yuk : 0), 0);
  const dinlen = count('toparlanma');
  const asiri = Math.max(0, yuk - 13);
  return {
    gain: out,
    yuk: Math.round(yuk),
    dinlen,
    saglik: Math.round(dinlen * 2 - asiri * 1.5),
    yorgunluk: Math.round(asiri * 1.2 - dinlen * 2),
    risk: clamp(1 + asiri * 0.05 - dinlen * 0.06 + count('sparring') * 0.03, 0.6, 1.8),
  };
}

/** Bir modülün tek seans etkisi (önizleme kartı). */
export function modulePreview(plan: (ModuleId | null)[], m: ModuleId) {
  const before = planEffect(plan);
  const i = plan.indexOf(null);
  const next = [...plan];
  if (i >= 0) next[i] = m;
  const after = planEffect(next);
  const d = MODULES[m];
  return {
    stats: [d.stat, d.stat2].filter(Boolean) as StatKey[],
    riskDelta: Math.round((after.risk - before.risk) * 100),
    yorgunlukDelta: after.yorgunluk - before.yorgunluk,
    full: i < 0,
  };
}

/** Hocanın plana yorumu. */
export function coachFeedback(s: GameState): string[] {
  const k = s.pending.kamp!;
  const plan = weekPlan(k);
  const e = planEffect(plan);
  const out: string[] = [];
  const bos = plan.filter((x) => !x).length;
  if (e.yuk >= 17) out.push(L("“Çok yükleniyorsun. Bu tempoyla kampın yarısında sakatlanırsın.”"));
  else if (e.yuk <= 7) out.push(L("“Bu planla gelişemezsin. Biraz daha ter dökmen lazım.”"));
  else out.push(L("“Yük dengeli, böyle devam.”"));
  if (!e.dinlen) out.push(L("“Haftada en az bir toparlanma seansı koy. Kas dinlenmeden büyümez.”"));
  if (k.focus && !Object.keys(e.gain).includes(k.focus)) out.push(L("“Kampın odağı başka, ama plan ona yeterince zaman ayırmıyor.”"));
  if (s.sakatliklar.length && plan.filter((x) => x === 'sparring').length >= 3) out.push(L("“Sakatlığın varken bu kadar sparring riskli.”"));
  if (bos >= 12) out.push(L("“Takvimde çok boşluk var.”"));
  return out;
}

/** Kamp sonunda planı uygula; özet satırlarını döndürür. */
export function applyWeekPlan(s: GameState): { risk: number; lines: string[] } {
  const k = s.pending.kamp!;
  const e = planEffect(weekPlan(k));
  const lines: string[] = [];
  const parts: string[] = [];
  for (const [st, v] of Object.entries(e.gain) as [StatKey, number][]) {
    const d = addStat(s.fighter.stats, st, v, 1);
    if (d > 0) parts.push(`${STAT_LABELS[st]} +${d}`);
  }
  if (parts.length) lines.push(L("🗓️ Haftalık plan: {0}", [parts.join(', ')]));
  if (e.saglik) s.saglik = clamp(s.saglik + e.saglik, 0, 100);
  if (e.yorgunluk) s.yorgunluk = clamp((s.yorgunluk ?? 0) + e.yorgunluk, 0, 100);
  if (e.saglik < 0) lines.push(L("🥵 Plan çok yüklüydü: sağlık {0}.", [e.saglik]));
  else if (e.dinlen) lines.push(L("🧊 Toparlanma seansları: sağlık +{0}.", [Math.max(0, e.saglik)]));
  return { risk: e.risk, lines };
}
