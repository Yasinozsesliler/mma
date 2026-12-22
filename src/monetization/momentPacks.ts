// An Paketleri: kariyerin büyük anlarında bir kez açılan, 48 saatlik tek seferlik paketler (İlk Kan'ın devamı).
// Her paket: oyun parası + yalnızca o pakette olan şort ve eldiven + küçük bir an ödülü. Aynı anda tek pencere açık olur,
// başka süreli fırsat (İlk Kan, kemer/karacuma fırsatları) açıkken açılmaz; iki pencere arasında en az 3 gün olur.
// Ürün mağazada bulunmazsa (fiyat yoksa) pencere açılmaz, hak boşa yanmaz.
import { useSyncExternalStore } from 'react';
import { track } from '../analytics';
import { addFollowers } from '../engine/fame';
import type { Pattern } from '../engine/cosmetics';
import type { GameState } from '../engine/types';
import { getPref, setPref } from '../prefs';
import { owns } from './premium';
import { MOMENT_SKUS, type MomentId } from './skus';

export type { MomentId };

export { MOMENT_SKUS };

export type MomentDef = {
  id: MomentId;
  /** Oyun parası */
  para: number;
  /** Paketin şort ve eldiveni (cosmetics.ts kaynak: an) */
  renk: { sort: string; serit: string; eldiven: string; desen?: Pattern };
  /** Pencereyi açan an */
  kosul: (s: GameState) => boolean;
  /** Para dışındaki ödül */
  odul: (s: GameState) => void;
  /** İhtiyaç anı: paketin işe yarayacağı an, asıl andan önce (kemer maçı yaklaşırken, uzun sakatlıkta). Aynı paket, bir kez. */
  ihtiyac?: (s: GameState) => boolean;
};

const titleFightAhead = (s: GameState) => !(s.kemerler?.length) && (!!s.pending?.rakip?.champion || !!s.pending?.secenekler?.some((o) => o?.champion));
const longInjury = (s: GameState) => s.sakatliklar.some((i) => i.hafta >= 3);
/** Son maç yenilgi: rövanş kampı anı */
const lastLost = (s: GameState) => s.gecmis[0]?.sonuc === 'M' && s.gecmis.length >= 3;

const last2Lost = (s: GameState) => {
  const g = s.gecmis;
  return s.rekor.g + s.rekor.m + s.rekor.b >= 3 && g.length >= 2 && g[g.length - 1].sonuc === 'M' && g[g.length - 2].sonuc === 'M';
};

export const MOMENTS: MomentDef[] = [
  { id: 'kemer', para: 60000, renk: { sort: '#1a1408', serit: '#f2c14e', eldiven: '#d9a520', desen: 'yildiz' }, kosul: (s) => (s.kemerler?.length ?? 0) > 0, ihtiyac: titleFightAhead, odul: (s) => void (s.populerlik = Math.min(100, s.populerlik + 3)) },
  { id: 'buyukLig', para: 40000, renk: { sort: '#0d1b3d', serit: '#e8eef9', eldiven: '#1f3f8f', desen: 'simsek' }, kosul: (s) => s.stage === 'buyuk' || s.stage === 'ufc', odul: (s) => addFollowers(s, 20000) },
  { id: 'memleket', para: 15000, renk: { sort: '#b3121b', serit: '#ffffff', eldiven: '#d01c26' }, kosul: (s) => !!s.pending?.rakip?.memleket, odul: (s) => void (s.populerlik = Math.min(100, s.populerlik + 2)) },
  { id: 'milli', para: 20000, renk: { sort: '#ffffff', serit: '#c8102e', eldiven: '#c8102e', desen: 'yildiz' }, kosul: (s) => !!s.uluslar?.aktif, odul: (s) => addFollowers(s, 10000) },
  { id: 'geriDonus', para: 20000, renk: { sort: '#151515', serit: '#ff7a1a', eldiven: '#ff7a1a', desen: 'alev' }, kosul: last2Lost, ihtiyac: (s) => longInjury(s) || lastLost(s), odul: (s) => void (s.populerlik = Math.min(100, s.populerlik + 1)) },
  {
    id: 'podcast',
    para: 15000,
    renk: { sort: '#2b0f3d', serit: '#c58bff', eldiven: '#6a2a9a' },
    kosul: (s) => !!s.derin?.podcast,
    odul: (s) => {
      if (s.derin?.podcast) s.derin.podcast.dinleyici += 5000;
    },
  },
  { id: 'yildonumu', para: 30000, renk: { sort: '#0a2a24', serit: '#f2c14e', eldiven: '#0f5b4d', desen: 'kaplan' }, kosul: (s) => s.hafta >= 52 && s.gecmis.length >= 5, odul: (s) => void (s.populerlik = Math.min(100, s.populerlik + 2)) },
];
export const momentDef = (id: MomentId) => MOMENTS.find((m) => m.id === id)!;

const KEY = 'yol_anpaket';
const H = 3600 * 1000;
export const MOMENT_H = 48;
/** İki pencere arasında en az bu kadar saat */
const GAP_H = 36;

type St = {
  /** Açık pencere */
  acik?: { id: MomentId; bas: number; goruldu?: boolean; /** İhtiyaç anında açıldı (kemer maçı öncesi, uzun sakatlık) */ ihtiyac?: boolean };
  /** Penceresi açılmış (bir kez) paketler */
  acilan?: MomentId[];
  /** Ödülü verilen paketler */
  verilen?: MomentId[];
  /** Son pencerenin kapandığı an */
  son?: number;
};

function load(): St {
  try {
    return JSON.parse(getPref(KEY) || '{}') as St;
  } catch {
    return {};
  }
}
let st = load();
const subs = new Set<() => void>();
const commit = (next: St) => {
  st = next;
  setPref(KEY, JSON.stringify(st));
  subs.forEach((f) => f());
};

/** Açık pencere ve bitişi (paket alındıysa ya da süre dolduysa null). */
export function momentOpen(now = Date.now()): { id: MomentId; ends: number; seen: boolean; ihtiyac?: boolean } | null {
  const a = st.acik;
  if (!a || owns(MOMENT_SKUS[a.id])) return null;
  const ends = a.bas + MOMENT_H * H;
  return now < ends ? { id: a.id, ends, seen: !!a.goruldu, ihtiyac: a.ihtiyac } : null;
}

/**
 * Kariyer anı geldiyse pencereyi açar. price: ürün fiyatı biliniyor mu (id'ye göre). blocked: başka süreli fırsat açık.
 * Açılan paketin id'sini döner (yoksa null).
 */
export function maybeStartMoment(s: GameState, priced: (sku: string) => boolean, blocked: boolean, now = Date.now()): MomentId | null {
  let cur = st;
  const a = cur.acik;
  if (a) {
    const ends = a.bas + MOMENT_H * H;
    if (now < ends && !owns(MOMENT_SKUS[a.id])) return null;
    // Pencere kapandı (süre doldu ya da paket alındı): kapanış anını kaydet
    cur = { ...cur, acik: undefined, son: Math.min(now, ends) };
    commit(cur);
  }
  if (blocked || s.efsane || s.meydan) return null;
  if (cur.son && now - cur.son < GAP_H * H) return null;
  const done = new Set(cur.acilan ?? []);
  const ok = (x: MomentDef) => !done.has(x.id) && !owns(MOMENT_SKUS[x.id]) && priced(MOMENT_SKUS[x.id]);
  const m = MOMENTS.find((x) => ok(x) && x.kosul(s)) ?? MOMENTS.find((x) => ok(x) && !!x.ihtiyac?.(s));
  if (!m) return null;
  const ihtiyac = !m.kosul(s);
  commit({ ...cur, acik: { id: m.id, bas: now, ihtiyac }, acilan: [...done, m.id] });
  track('an_paket_acildi', { paket: m.id, ihtiyac: ihtiyac ? 1 : 0 });
  return m.id;
}

export const markMomentSeen = () => st.acik && commit({ ...st, acik: { ...st.acik, goruldu: true } });

/** Satın alınmış ama ödülü verilmemiş paketler (bekleyen ya da geri yüklenen alım dahil). */
export const momentsDue = (): MomentId[] => MOMENTS.filter((m) => owns(MOMENT_SKUS[m.id]) && !(st.verilen ?? []).includes(m.id)).map((m) => m.id);

/** Ödülü bir kez işaretler; true dönerse ödül şimdi verilmeli. */
export function markMomentGranted(id: MomentId): boolean {
  if ((st.verilen ?? []).includes(id)) return false;
  commit({ ...st, verilen: [...(st.verilen ?? []), id] });
  track('an_paket_verildi', { paket: id });
  return true;
}

/** Ödül: para ve an ödülü (şort ve eldiven dolapta ürünle açılır). */
export function grantMoment(s: GameState, id: MomentId) {
  const d = momentDef(id);
  s.para += d.para;
  d.odul(s);
}

export function useMomentState() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => st,
    () => st,
  );
}
