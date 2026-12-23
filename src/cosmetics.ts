// Kozmetik durumu: kuşanılanlar ve oynayarak açılanlar (cihazda, tüm kariyerler için ortak).
import { useSyncExternalStore } from 'react';
import { cosmeticById, COSMETICS, DEFAULT_EQUIP, earnedNow, isPaidCosmetic, isUnlocked, type Cosmetic, type CosSlot, type UnlockCtx } from './engine/cosmetics';
import { owns, ownsForever, useOwned } from './monetization/premium';
import { ALL_SKUS } from './monetization/skus';
import { getPref, setPref } from './prefs';
import { spendBalance } from './arenaTickets';
import './customKit';

const KEY = 'yol_kozmetik';
type CosState = { equip: Record<CosSlot, string>; acik: string[]; yeni: string[] };

function load(): CosState {
  try {
    const raw = JSON.parse(getPref(KEY) || '{}') as Partial<CosState>;
    return { equip: { ...DEFAULT_EQUIP, ...(raw.equip ?? {}) }, acik: raw.acik ?? [], yeni: raw.yeni ?? [] };
  } catch {
    return { equip: { ...DEFAULT_EQUIP }, acik: [], yeni: [] };
  }
}

let state = load();
const subs = new Set<() => void>();
function commit(next: CosState) {
  state = next;
  setPref(KEY, JSON.stringify(state));
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const snap = () => state;

export function useCosmetics() {
  return useSyncExternalStore(subscribe, snap, snap);
}

const ownedSet = () => new Set(ALL_SKUS.filter(owns));

/** Açılma koşullarını yeniden değerlendirir; yeni açılanlar "yeni" rozetine eklenir. */
export function refreshUnlocks(c: UnlockCtx) {
  const fresh = earnedNow(c).filter((id) => !state.acik.includes(id));
  if (fresh.length) commit({ ...state, acik: [...state.acik, ...fresh], yeni: [...state.yeni, ...fresh] });
}

/** Doğrudan açılan eşya (Sezon Kemeri ödülü). */
export function grantCosmetic(id: string) {
  if (state.acik.includes(id)) return;
  commit({ ...state, acik: [...state.acik, id], yeni: [...state.yeni, id] });
}

/** Bilet Mağazası eşyasını bilet bakiyesiyle satın alır. */
export function buyWithTickets(x: Cosmetic): 'ok' | 'yetersiz' | 'yok' {
  if (x.kaynak.tur !== 'bilet') return 'yok';
  if (state.acik.includes(x.id)) return 'ok';
  if (!spendBalance(x.kaynak.fiyat)) return 'yetersiz';
  grantCosmetic(x.id);
  return 'ok';
}

export function clearNew() {
  if (state.yeni.length) commit({ ...state, yeni: [] });
}

export function equip(x: Cosmetic) {
  if (!isUnlocked(x, new Set(state.acik), ownedSet())) return;
  commit({ ...state, equip: { ...state.equip, [x.slot]: x.id } });
}

/** Kuşanılan eşya; artık sahip olunmuyorsa (ör. iade) varsayılan. */
function equipped(slot: CosSlot, owned: ReadonlySet<string>): Cosmetic {
  const x = cosmeticById(state.equip[slot]);
  if (x && isUnlocked(x, new Set(state.acik), owned)) return x;
  return cosmeticById(DEFAULT_EQUIP[slot])!;
}

export function useUnlocked() {
  const st = useCosmetics();
  const owned = useOwned();
  const earned = new Set(st.acik);
  return (x: Cosmetic) => isUnlocked(x, earned, owned);
}

/** Arena'ya yazılan kuşanılmış şort ve eldiven (varsayılanlar yazılmaz; rakipler bunları maçta görür). */
export function equippedKitIds(): { sort?: string; eldiven?: string } {
  const o = ownedSet();
  const s = equipped('sort', o).id;
  const e = equipped('eldiven', o).id;
  return { ...(s !== DEFAULT_EQUIP.sort ? { sort: s } : {}), ...(e !== DEFAULT_EQUIP.eldiven ? { eldiven: e } : {}) };
}

/** Başka oyuncunun kayıtlı şort/eldiveninden kafes kıyafeti. Hiçbiri yoksa null (rakip mavi köşede kalır). */
export function kitFromIds(k: { sort?: string; eldiven?: string } | undefined, base: { shorts: string; trim: string; glove: string }) {
  if (!k) return null;
  const s = k.sort ? cosmeticById(k.sort) : undefined;
  const e = k.eldiven ? cosmeticById(k.eldiven) : undefined;
  const sOk = s && s.slot === 'sort' ? s : undefined;
  const eOk = e && e.slot === 'eldiven' ? e : undefined;
  if (!sOk && !eOk) return null;
  return {
    shorts: sOk?.renk[0] ?? base.shorts,
    trim: sOk?.renk[1] ?? base.trim,
    glove: eOk?.renk[0] ?? base.glove,
    ...(eOk?.renk[1] ? { gloveTrim: eOk.renk[1] } : {}),
    ...(sOk?.desen ? { desen: sOk.desen, desenRenk: sOk.desenRenk } : {}),
  };
}

/** Kafesteki dövüşçünün kıyafeti. */
export function playerKit() {
  const o = ownedSet();
  const s = equipped('sort', o);
  return { shorts: s.renk[0], trim: s.renk[1], glove: equipped('eldiven', o).renk[0], gloveTrim: equipped('eldiven', o).renk[1], desen: s.desen, desenRenk: s.desenRenk };
}

/** Kafese giriş efekti (yoksa null). */
export function walkoutFxNow() {
  return equipped('efekt', ownedSet()).fx ?? null;
}

/** Oyuncunun avatar çerçevesi (klasik için null: ekran kendi rengini kullanır). */
export function useFrame(): string | null {
  useCosmetics();
  const x = equipped('cerceve', useOwned());
  return x.renk[0] ?? null;
}

/** Oyuncunun kemer kaplaması: [metal açık, metal koyu, kayış, taş] ya da null. */
export function useBeltSkin(): string[] | null {
  useCosmetics();
  const x = equipped('kemer', useOwned());
  return x.renk.length ? x.renk : null;
}

/** Kuşanılan sezon unvanı (yoksa null). */
export function titleNow(): string | null {
  const x = equipped('unvan', ownedSet());
  return x.renk.length ? x.ad : null;
}
/** Kafes rengi: [vurgu, tel] ya da null. */
export function cageTintNow(): string[] | null {
  const x = equipped('kafes', ownedSet());
  return x.renk.length ? x.renk : null;
}
/** Paylaşım kartı sezon şablonu: [zemin, şerit, vurgu] ya da null. */
export function seasonCardNow(): string[] | null {
  const x = equipped('kart', ownedSet());
  return x.renk.length ? x.renk : null;
}

export function walkoutNow() {
  return equipped('giris', ownedSet()).giris ?? null;
}

export const newCount = () => state.yeni.length;
export const ALL_COSMETICS = COSMETICS;

/** Kulüp aylık hediyesi için seçilebilecekler: kalıcı olarak sahip olunmayan ücretli eldiven, şort, çerçeve ve giriş efektleri. */
export function giftPool(): Cosmetic[] {
  const forever = new Set(ALL_SKUS.filter(ownsForever));
  const acik = new Set(state.acik);
  return COSMETICS.filter((x) => ['eldiven', 'sort', 'cerceve', 'efekt'].includes(x.slot) && isPaidCosmetic(x) && !x.bolge && !isUnlocked(x, acik, forever));
}
