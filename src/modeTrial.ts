// Mod denemesi: ücretli modları (Hakem, Patron, Menajer, Antrenör) belirli bir süre ücretsiz açar.
// Sezon Kemeri ödüllerinden gelir; süre cihazda saklanır ve gerçek saate göre biter (oyun kapalıyken de akar).
import { useEffect, useState, useSyncExternalStore } from 'react';
import { L } from './i18n';
import { getPref, setPref } from './prefs';

export type TrialMode = 'hakem' | 'patron' | 'menajer' | 'antrenor';

const KEY = 'yol_mod_deneme';
type TrialState = Partial<Record<TrialMode, number>>;

function load(): TrialState {
  try {
    return (JSON.parse(getPref(KEY) || '{}') as TrialState) ?? {};
  } catch {
    return {};
  }
}
let st = load();
const subs = new Set<() => void>();

/** Denemeyi başlatır ya da süresi bitmemişse üstüne ekler. */
export function grantTrial(mode: TrialMode, hours: number) {
  const now = Date.now();
  const from = Math.max(now, st[mode] ?? 0);
  st = { ...st, [mode]: from + hours * 3_600_000 };
  setPref(KEY, JSON.stringify(st));
  subs.forEach((f) => f());
}

export const trialEndsAt = (mode: TrialMode) => st[mode] ?? 0;
export const trialActive = (mode: TrialMode) => trialEndsAt(mode) > Date.now();

/** Deneme açık mı; süre bitince ekran kendiliğinden kapanır (dakikada bir kontrol). */
export function useTrial(mode: TrialMode): { active: boolean; endsAt: number } {
  const endsAt = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => st[mode] ?? 0,
    () => st[mode] ?? 0,
  );
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endsAt <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [endsAt]);
  return { active: endsAt > now, endsAt };
}

/** "1 sa 25 dk" gibi kalan süre. */
export function trialLeftText(endsAt: number, now = Date.now()) {
  const m = Math.max(0, Math.round((endsAt - now) / 60_000));
  const h = Math.floor(m / 60);
  return h ? L("{0} sa {1} dk", [h, m % 60]) : L("{0} dk", [m]);
}
