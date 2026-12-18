// NakavTok: oyuncuların nakavtlarını paylaştığı dikey klip akışı (oyunun kendi sosyal medyası).
// Klip = nakavtın oyun verisi; kafes sahnesi cihazda yeniden oynatır (video yüklenmez, dışarıdan içerik yok).
// Yorumlar yalnızca hazır tepkiler (serbest yazı yok). Akış boşken resmî "YOL TV" kanalı haftanın nakavtlarını gösterir
// (açıkça oyunun kanalı olarak işaretli; beğeni sayısı gösterilmez).
import { useSyncExternalStore } from 'react';
import { track } from './analytics';
import { grantTickets } from './arenaTickets';
import type { Klip, KlipKit } from './arena';
import { NAME_POOLS } from './engine/data';
import { lookFor } from './engine/tale';
import type { Appearance, FightState } from './engine/types';
import { L } from './i18n';
import { getPref, setPref } from './prefs';
import type { Arena } from './ui/arena';

/** Paylaşanın seçtiği hazır başlıklar */
export const CAPTIONS: (() => string)[] = [
  () => L("Işıkları söndürdüm 💥"),
  () => L("Tek vuruş, gece bitti 🥊"),
  () => L("Bunu kimse beklemiyordu 😤"),
  () => L("Kemere bir adım daha 🏆"),
  () => L("Antrenmanın karşılığı 💪"),
  () => L("Sıradaki kim? 👀"),
];
/** Hazır tepkiler (yorum yerine) */
export const REACTIONS: { e: string; t: () => string }[] = [
  { e: '🔥', t: () => L("Temiz nakavt!") },
  { e: '💥', t: () => L("Işıklar söndü!") },
  { e: '👏', t: () => L("Saygı!") },
  { e: '😱', t: () => L("Bu neydi?!") },
  { e: '🐐', t: () => L("Efsane!") },
  { e: '🥶', t: () => L("Buz gibi soğukkanlı") },
];

/** Günde ilk paylaşıma Arena bileti */
/** NakavTok açık mı: sunucu kuralları yayınlanınca true yapılır (o zamana kadar menüde ve tekrar ekranında görünmez) */
export const NAKAVTOK_ON = false;
export const SHARE_TICKETS = 2;
export const YOLTV = 'yoltv';

/** Paylaşılacak klibin verisi (kimlik ve sayaçlar sunucuda) */
export type KlipDraft = Omit<Klip, 'id' | 'u' | 'b' | 'x' | 't'>;

export function clipFromFight(a: {
  fs: FightState;
  pLook?: Appearance;
  oLook: Appearance;
  pKit: KlipKit;
  oKit: KlipKit;
  arena?: Arena;
  pBuild?: number;
  oBuild?: number;
}): KlipDraft {
  const fs = a.fs;
  const koLine = [...fs.log].reverse().find((l) => /nakavt|yere|KO|ışık|devril|yığıl|durdur/i.test(l)) ?? fs.log[fs.log.length - 1] ?? '';
  return {
    ad: fs.pAd.slice(0, 24),
    rk: fs.oAd.slice(0, 24),
    y: fs.sonuc?.yontem === 'TKO' ? 'TKO' : 'KO',
    r: fs.sonuc?.raunt ?? fs.raunt,
    s: (fs.sonuc?.sure ?? '').slice(0, 6),
    l: koLine.slice(0, 160),
    pl: { ...(a.pLook ?? {}) } as Record<string, unknown>,
    ol: { ...a.oLook } as Record<string, unknown>,
    pk: kitClean(a.pKit),
    ok: kitClean(a.oKit),
    ar: a.arena?.tier ?? 2,
    pb: Math.round((a.pBuild ?? 0) * 100) / 100,
    ob: Math.round((a.oBuild ?? 0) * 100) / 100,
    c: 0,
  };
}
const kitClean = (k: KlipKit): KlipKit => {
  const o: KlipKit = { shorts: k.shorts, trim: k.trim, glove: k.glove };
  if (k.gloveTrim) o.gloveTrim = k.gloveTrim;
  if (k.desen) o.desen = k.desen;
  if (k.desenRenk) o.desenRenk = k.desenRenk;
  return o;
};

/** Klipten kafes sahnesinin istediği maç durumu (yalnızca tekrarın kullandığı alanlar) */
export function fightOfClip(k: Klip): FightState {
  return {
    pAd: k.ad,
    oAd: k.rk,
    log: [k.l],
    raunt: k.r,
    durum: 'bitti',
    kritik: null,
    subAdi: '',
    pHasar: 0,
    oHasar: 100,
    sonuc: { kazanan: 'p', yontem: k.y, raunt: k.r, sure: k.s, aciklama: '' },
  } as unknown as FightState;
}

// ---------- Ekran durumu ----------

type St = { open: boolean; draft: KlipDraft | null; tab: 'yeni' | 'populer' | 'takip' | 'benim' };
let st: St = { open: false, draft: null, tab: 'yeni' };
const subs = new Set<() => void>();
const set = (n: Partial<St>) => {
  st = { ...st, ...n };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const snap = () => st;
export const useNakavTok = () => useSyncExternalStore(subscribe, snap, snap);
export function openNakavTok(tab: St['tab'] = 'yeni', kaynak = 'menu') {
  track('nakavtok_open', { kaynak });
  set({ open: true, tab, draft: null });
}
export function openNakavTokShare(d: KlipDraft) {
  track('nakavtok_share_open');
  set({ open: true, draft: d });
}
export const closeNakavTok = () => set({ open: false, draft: null });
export const clearDraft = () => set({ draft: null });

// ---------- Yerel: gizlenen klipler, günlük paylaşım ödülü ----------

const PREF = 'yol_nakavtok';
type Local = { gizli: string[]; odul: string; ad?: string };
const local = (): Local => {
  try {
    return { gizli: [], odul: '', ...(JSON.parse(getPref(PREF) || '{}') as Partial<Local>) };
  } catch {
    return { gizli: [], odul: '' };
  }
};
export const hiddenKlips = () => new Set(local().gizli);
export function hideKlip(id: string) {
  const l = local();
  setPref(PREF, JSON.stringify({ ...l, gizli: [...l.gizli, id].slice(-200) }));
}
/** Tepkilerde görünen ad: son paylaştığı klipteki dövüşçü adı */
export const myNakavName = () => local().ad ?? '';
export function setMyNakavName(ad: string) {
  setPref(PREF, JSON.stringify({ ...local(), ad: ad.slice(0, 24) }));
}
const today = () => new Date().toISOString().slice(0, 10);
/** Bugünkü ilk paylaşımsa bilet verir; verilen bilet sayısı */
export function shareReward(): number {
  const l = local();
  if (l.odul === today()) return 0;
  setPref(PREF, JSON.stringify({ ...l, odul: today() }));
  return grantTickets(SHARE_TICKETS, `nakavtok-${today()}`) ? SHARE_TICKETS : 0;
}

// ---------- YOL TV: resmî kanalın haftanın nakavtları (akış boşken) ----------

const KITS: KlipKit[] = [
  { shorts: '#c1121f', trim: '#ffffff', glove: '#b8121f' },
  { shorts: '#15161a', trim: '#e63946', glove: '#1b1e24' },
  { shorts: '#0b3a75', trim: '#e8f4ff', glove: '#1d5fd1', desen: 'simsek', desenRenk: '#7fd3ff' },
  { shorts: '#d4a017', trim: '#15161a', glove: '#f2c14e' },
  { shorts: '#4b5320', trim: '#c2b280', glove: '#39ff14' },
  { shorts: '#140404', trim: '#ff4500', glove: '#ff4500', desen: 'alev', desenRenk: '#ff7b00' },
];
const KO_LINES = [
  () => L("Sağ kroşe çeneye oturdu, rakip yere yığıldı!"),
  () => L("Yüksek tekme kafaya! Hakem hemen durdurdu!"),
  () => L("Diz darbesi ve ardından seri yumruklar: maç bitti!"),
  () => L("Sol aparkat! Işıklar söndü!"),
];
/** Haftaya göre değişen 6 resmî klip (kurgusal dövüşçüler) */
export function yolTvClips(now = Date.now()): Klip[] {
  const w = Math.floor(now / (7 * 86_400_000));
  let x = (w * 2654435761) >>> 0;
  const rnd = () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const name = () => {
    const p = pick(NAME_POOLS);
    return { ad: `${pick(p.ad)} ${pick(p.soyad)}`, uyruk: p.ulke };
  };
  return Array.from({ length: 6 }, (_, i) => {
    const a = name();
    const b = name();
    const id = `${YOLTV}-${w}-${i}`;
    return {
      id,
      u: YOLTV,
      ad: a.ad,
      rk: b.ad,
      y: rnd() < 0.7 ? 'KO' : 'TKO',
      r: 1 + Math.floor(rnd() * 3),
      s: `${Math.floor(rnd() * 5)}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`,
      l: pick(KO_LINES)(),
      pl: lookFor({ id: `${id}a`, uyruk: a.uyruk }) as unknown as Record<string, unknown>,
      ol: lookFor({ id: `${id}b`, uyruk: b.uyruk }) as unknown as Record<string, unknown>,
      pk: pick(KITS),
      ok: { shorts: '#1f4fbf', trim: '#ffffff', glove: '#1740a8' },
      ar: 2 + Math.floor(rnd() * 2),
      pb: Math.round((rnd() * 1.2 - 0.4) * 100) / 100,
      ob: Math.round((rnd() * 1.2 - 0.4) * 100) / 100,
      c: Math.floor(rnd() * CAPTIONS.length),
      b: 0,
      x: 0,
      t: now - i * 3_600_000,
    };
  });
}
