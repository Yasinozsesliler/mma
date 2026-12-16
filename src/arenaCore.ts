// Online Arena'nın saf kuralları (sunucusuz, test edilebilir): sezon haftası, ligler, Elo, ad süzgeci.

export const START_PUAN = 1000;
const K = 32;

/** ISO hafta: '2026-W51' (sezon pazartesi 00:00'da, cihazın saatine göre değil UTC'ye göre döner). */
export function isoWeek(t = Date.now()): string {
  const d = new Date(t);
  const day = (d.getUTCDay() + 6) % 7;
  const th = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 3));
  const y = th.getUTCFullYear();
  // Haftanın perşembesi hangi yıldaysa hafta o yılındır; yılın kaçıncı perşembesi = hafta numarası
  const w = 1 + Math.floor((th.getTime() - Date.UTC(y, 0, 1)) / 604_800_000);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
/** Sezonun (haftanın) bitişi: bir sonraki pazartesi 00:00 UTC. */
export function seasonEnds(t = Date.now()): number {
  const d = new Date(t);
  const day = (d.getUTCDay() + 6) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day + 7);
}

export type League = { id: 'bronz' | 'gumus' | 'altin' | 'elmas' | 'efsane'; min: number; renk: string };
export const LEAGUES: League[] = [
  { id: 'bronz', min: 0, renk: '#c07a45' },
  { id: 'gumus', min: 1100, renk: '#c9ced6' },
  { id: 'altin', min: 1300, renk: '#f2c14e' },
  { id: 'elmas', min: 1500, renk: '#5ad1e8' },
  { id: 'efsane', min: 1700, renk: '#e63946' },
];
export const leagueOf = (puan: number) => [...LEAGUES].reverse().find((l) => puan >= l.min) ?? LEAGUES[0];

/** Elo: beklenen sonuca göre puan değişimi (saldıran açısından). Galibiyet en az +5, en çok +40. */
export function eloDelta(me: number, opp: number, sonuc: 'G' | 'M' | 'B'): number {
  const e = 1 / (1 + 10 ** ((opp - me) / 400));
  const s = sonuc === 'G' ? 1 : sonuc === 'B' ? 0.5 : 0;
  let d = Math.round(K * (s - e));
  if (sonuc === 'G') d = Math.max(5, d);
  if (sonuc === 'M') d = Math.min(-3, d);
  return Math.max(-40, Math.min(40, d));
}
/** Haftalık sezon puanı: galibiyet 3, beraberlik 2, mağlubiyet 1 (oynamak da sayılır). */
export const weekPoints = (sonuc: 'G' | 'M' | 'B') => (sonuc === 'G' ? 3 : sonuc === 'B' ? 2 : 1);

// Ad süzgeci: başkalarına görünen adlarda kaba sözcük kalmasın (adlar kariyer oluştururken serbest yazılıyor).
const BAD = ['amk', 'aq', 'orospu', 'sik', 'yarrak', 'pic', 'piç', 'göt', 'got', 'ibne', 'kahpe', 'fuck', 'shit', 'bitch', 'nigg', 'cunt', 'dick', 'pussy', 'whore', 'fag'];
export function cleanName(s: string): string {
  const low = s.toLocaleLowerCase('tr');
  return BAD.some((w) => (w.length <= 3 ? low.split(/[^a-zçğıöşü]+/).includes(w) : low.includes(w))) ? '***' : s;
}

