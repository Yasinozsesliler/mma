// Geniş mağaza kataloğu (Refmania'daki telefon mağazasından uyarlandı): kurgusal markalı yüzlerce ürün,
// emlak, otomobil/tekne/uçak galerisi ve haftalık deneyimler. Katalog deterministik üretilir (kayda girmez);
// kayıtta yalnız satın alınan ürün kimlikleri (envanter) ve küçük bir sayaç durumu tutulur.
// Kademe (0–6) kariyerle açılır: amatör → bölgesel → büyük organizasyon → UCC; kemer bir kademe ekler.
import { L, LOC } from '../i18n';
import { lifestylePost } from './social';
import { addFollowers } from './fame';
import { clamp } from './rng';
import { hashStr, productSvg, seededRng } from './catalogArt';
import { PH_CATS, pc, pk } from './catalogData';
import type { GameState } from './types';
import type { ShopItem } from './shop';

export type Seg = 'eko' | 'orta' | 'luks' | 'super';
export type Dept = 'moda' | 'saat' | 'elek' | 'ev' | 'spor';
export type CatApp = 'sepet' | 'emlak' | 'oto';

export interface CatItem {
  id: string;
  app: CatApp;
  /** Sepet bölümü (yalnız sepet ürünlerinde) */
  dept?: Dept;
  /** Kategori adı (Türkçe anahtar; ekranda L ile) */
  kind: string;
  lvl: number;
  seg: Seg;
  brand: string;
  model: string;
  name: string;
  art: string;
  p: Record<string, unknown>;
  price: number;
  /** Alt satır (ekranda subOf ile, dile göre) */
  sub: string;
  stars: number;
  rev: number;
  /** Satın alınca takipçi ve popülerlik */
  fol: number;
  pop: number;
  /** Yalnız Premium sahiplerine (👑) */
  pex?: boolean;
  /** Emlak ve araçlar: dinlenme bonusu ve grup seviyesi (mağazanın ev/araba grubuyla yarışır) */
  grup?: 'ev' | 'araba' | 'tekne' | 'ucak';
  seviye?: number;
  dinlenme?: number;
  /** Emlak ayrıntısı */
  m2?: number;
  oda?: number;
  yer?: string;
  /** Araç ayrıntısı */
  hp?: number;
  km?: number;
  yakit?: string;
}

export interface Experience {
  id: string;
  lvl: number;
  kind: string;
  c: [string, string];
  name: string;
  price: number;
  /** Motivasyon artışı (en çok +1, motivasyon -2..+2) ve diğer etkiler */
  mot: number;
  saglik?: number;
  fol?: number;
  pop?: number;
}

export const LVL_NAMES = () => [L("Amatör"), L("Bölgesel"), L("Bölgesel şampiyon"), L("Büyük lig"), L("Büyük lig şampiyonu"), L("UCC"), L("UCC şampiyonu")];
const LVLM = [1, 2.3, 5, 11, 24, 52, 110];
const SEGM: Record<Seg, number> = { eko: 1, orta: 2.6, luks: 7.5, super: 12 };
/** Dolar fiyat ölçeği (Refmania liralık fiyatlarından) */
const USD = 0.4;
/** Premium indirimi */
export const PREMIUM_DISCOUNT = 0.9;

export function nicePrice(v: number) {
  if (v < 100) return Math.max(9, Math.round(v / 10) * 10 - 1);
  if (v < 10000) return Math.round(v / 50) * 50 - 1;
  if (v < 100000) return Math.round(v / 500) * 500;
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
}

/** Kariyer kademesi (0–6) */
export function catLevel(s: GameState): number {
  const belt = (s.kemerler ?? []).some((b) => b.aktif) ? 1 : 0;
  const base = s.stage === 'amator' ? 0 : s.stage === 'bolgesel' ? 1 : s.stage === 'buyuk' ? 3 : 5;
  return clamp(base + (s.stage === 'amator' ? 0 : belt), 0, 6);
}

let CAT: CatItem[] | null = null;
let EST: CatItem[] | null = null;
let MAP: Map<string, CatItem> | null = null;

/** Sepet ürünleri: 28 kategori × 7 kademe, kurgusal markalar */
export function catalog(): CatItem[] {
  if (CAT) return CAT;
  const out: CatItem[] = [];
  const segsFor = (L: number): Seg[] => (L <= 1 ? ['eko', 'eko', 'orta'] : L <= 3 ? ['eko', 'orta', 'orta', 'luks'] : L <= 4 ? ['orta', 'luks', 'luks'] : ['orta', 'luks', 'luks', 'luks']);
  for (let lv = 0; lv <= 6; lv++) {
    for (const c of PH_CATS as any[]) {
      if (!c.n || (c.minL || 0) > lv || (c.maxL != null && c.maxL < lv)) continue;
      const r = seededRng(hashStr(c.id + '|' + lv));
      const segs = segsFor(lv).filter((sg) => c.brands[sg] && c.brands[sg].length);
      if (!segs.length) continue;
      const count = c.n * 2 + (lv >= 2 ? 2 : 0) + (lv >= 4 ? 2 : 0);
      for (let i = 0; i < count; i++) {
        const seg = segs[i % segs.length];
        const brand: string = pk(r, c.brands[seg]);
        const model: string = pk(r, c.ser) + (r() < 0.6 ? ' ' + (1 + Math.floor(r() * 9)) + (r() < 0.3 ? '0' : '') : '');
        const p = c.gen(r, seg, { brand, model });
        const price = nicePrice(c.base * LVLM[lv] * SEGM[seg] * (0.75 + r() * 0.6) * USD);
        const id = `k${lv}_${c.id.slice(2)}_${i}`;
        const moda = c.dept === 'moda' || c.dept === 'saat';
        out.push({
          id,
          app: 'sepet',
          dept: c.dept,
          kind: c.name,
          lvl: lv,
          seg,
          brand,
          model,
          name: brand + ' ' + model,
          art: p.art || c.art,
          p,
          price,
          sub: c.id,
          stars: 3.8 + r() * 1.2,
          rev: Math.round(20 + r() * (seg === 'luks' ? 400 : 4000)),
          fol: Math.round((seg === 'luks' ? 60 : seg === 'orta' ? 20 : 5) * (1 + lv * 0.9) * (moda ? 1.4 : 1)),
          pop: seg === 'luks' ? (lv >= 4 ? 2 : 1) : 0,
          pex: seg === 'luks' && lv >= 1 && hashStr(id + 'pex') % 5 === 0,
        });
      }
    }
  }
  CAT = out;
  return out;
}

const HOUSE: Record<string, string> = { daire: 'Daire', kule: 'Rezidans katı', mustakil: 'Müstakil ev', ciftlik: 'Çiftlik evi', sahil: 'Sahil evi', villa: 'Havuzlu villa', yali: 'Deniz kıyısında köşk' };
const PLACES = ['Şehir merkezi', 'Sahil şeridi', 'Orman kenarı', 'Marina', 'Tarihi semt', 'Göl kıyısı', 'Yeni rezidans bölgesi', 'Üniversite civarı', 'Bağ evleri', 'Boğaz hattı'];
const CAR_BRANDS: Record<Seg, string[]> = { eko: ['Tarsa', 'Kivo'], orta: ['Veltra', 'Nordis'], luks: ['Arvento', 'Stellar'], super: ['Vantorre', 'Saetta Motori'] };
export const BODY_NAMES: Record<string, string> = { hatch: 'Hatchback', sedan: 'Sedan', suv: 'SUV', pickup: 'Pikap', van: 'Minivan', coupe: 'Coupé', klasik: 'Klasik otomobil', super: 'Süper spor', boat: 'Tekne', plane: 'Jet' };

/** Emlak ve araç galerisi */
export function estates(): CatItem[] {
  if (EST) return EST;
  const out: CatItem[] = [];
  const HK: [string, number, number][] = [['daire', 0, 3], ['kule', 2, 6], ['mustakil', 1, 4], ['ciftlik', 2, 5], ['sahil', 2, 6], ['villa', 3, 6], ['yali', 5, 6]];
  const HM: Record<string, number> = { daire: 1, kule: 2.2, mustakil: 1.8, ciftlik: 1.9, sahil: 2.4, villa: 4.5, yali: 9 };
  for (let lv = 0; lv <= 6; lv++) {
    const r = seededRng(hashStr('emlak|' + lv));
    for (let i = 0; i < 7; i++) {
      const h = pk(r, HK.filter((x) => x[1] <= lv && x[2] >= lv));
      const k: string = h[0];
      const m2 = Math.round(({ daire: 55, kule: 110, mustakil: 140, ciftlik: 220, sahil: 160, villa: 320, yali: 600 } as Record<string, number>)[k] * (1 + lv * 0.18) * (0.8 + r() * 0.5));
      const price = nicePrice(30000 * LVLM[lv] * HM[k] * (0.8 + r() * 0.45) * 0.25);
      const yer: string = pk(r, PLACES);
      const id = `e${lv}_${i}`;
      out.push({
        id,
        app: 'emlak',
        kind: HOUSE[k],
        lvl: lv,
        seg: lv >= 4 ? 'luks' : lv >= 2 ? 'orta' : 'eko',
        brand: '',
        model: '',
        name: HOUSE[k],
        art: 'house',
        p: { kind: k, c1: pk(r, ['#e8dccb', '#f3efe6', '#d9c3a5', '#e6e1d6', '#cfd8dc', '#f0e0c8']), c2: pk(r, ['#7a3b2a', '#3a3f47', '#5a3a22', '#8a4a2a']), night: r() < 0.25 },
        price,
        sub: '',
        stars: 0,
        rev: 0,
        fol: Math.round(30 * (1 + lv) * (k === 'villa' || k === 'yali' || k === 'kule' ? 2 : 1)),
        pop: lv >= 4 ? 2 : lv >= 2 ? 1 : 0,
        pex: lv >= 2 && hashStr(id + 'pex') % 4 === 0,
        grup: 'ev',
        seviye: 1 + lv + i * 0.01,
        dinlenme: Math.round((0.08 + lv * 0.045 + (k === 'villa' || k === 'yali' ? 0.02 : 0)) * 100) / 100,
        m2,
        oda: Math.max(1, Math.min(9, Math.round(m2 / 45))),
        yer,
      });
    }
  }
  const BT: [string, number, number, Seg][] = [['hatch', 0, 2, 'eko'], ['sedan', 0, 4, 'orta'], ['suv', 1, 6, 'orta'], ['pickup', 1, 4, 'orta'], ['van', 0, 2, 'eko'], ['coupe', 2, 6, 'luks'], ['klasik', 3, 6, 'luks'], ['super', 4, 6, 'super']];
  for (let lv = 0; lv <= 6; lv++) {
    const r = seededRng(hashStr('araba|' + lv));
    for (let i = 0; i < 9; i++) {
      const b = pk(r, BT.filter((x) => x[1] <= lv && x[2] >= lv));
      const seg: Seg = b[3];
      const brand: string = pk(r, CAR_BRANDS[seg]);
      const model: string =
        pk(r, seg === 'super' ? ['Furia', 'Tempesta', 'Saetta GT', 'Lampo', 'Vento R'] : seg === 'luks' ? ['GT', 'Gran Coupé', 'Serie 8', 'Vision', 'Royale'] : seg === 'orta' ? ['Linea', 'Terra', 'Corsa', 'Nova', 'Atlas'] : ['City', 'Mini', 'Go', 'Uno', 'Kombi']) +
        (r() < 0.5 ? ' ' + (1 + Math.floor(r() * 9)) : '');
      const km = lv <= 1 && r() < 0.6 ? Math.round(40 + r() * 160) * 1000 : 0;
      const hp = Math.round(({ super: 520, coupe: 320, klasik: 260, suv: 220, pickup: 200 } as Record<string, number>)[b[0]] ?? 130) * (1 + lv * 0.1) * (0.85 + r() * 0.3);
      const price = nicePrice(9000 * LVLM[lv] * ({ eko: 1, orta: 2, luks: 4.6, super: 9 } as Record<Seg, number>)[seg] * (km ? 0.55 : 1) * (0.8 + r() * 0.4) * 0.25);
      const id = `a${lv}_${i}`;
      out.push({
        id,
        app: 'oto',
        kind: BODY_NAMES[b[0]],
        lvl: lv,
        seg,
        brand,
        model,
        name: brand + ' ' + model,
        art: 'car',
        p: { body: b[0], c1: pc(r).h, rim: pk(r, ['#c9ced6', '#2a2b2e', '#d6a531', '#8d939b']), spokes: pk(r, [5, 5, 6, 10]) },
        price,
        sub: '',
        stars: 0,
        rev: 0,
        fol: Math.round((seg === 'super' ? 300 : seg === 'luks' ? 120 : 20) * (1 + lv * 0.6)),
        pop: seg === 'super' ? 3 : seg === 'luks' ? 1 : 0,
        pex: (seg === 'luks' || seg === 'super') && lv >= 2 && hashStr(id + 'pex') % 4 === 0,
        grup: 'araba',
        seviye: 1 + lv * 1.1 + i * 0.01,
        dinlenme: Math.round((0.03 + lv * 0.006) * 1000) / 1000,
        hp: Math.round(hp),
        km,
        yakit: pk(r, b[0] === 'super' ? ['Benzin', 'Hibrit'] : ['Benzin', 'Dizel', 'Hibrit', 'Elektrik']),
      });
    }
  }
  (
    [
      ['b1', 3, 'boat', { c1: '#ffffff', c2: '#1f3c6b' }, 'Gezi teknesi', 72000, 'tekne'],
      ['b2', 5, 'boat', { big: 1, c1: '#f4f6f8', c2: '#1b2a4a' }, 'Motoryat', 760000, 'tekne'],
      ['b3', 6, 'plane', { c1: '#f3f4f6', c2: '#1b2a4a' }, 'Hafif jet', 3500000, 'ucak'],
    ] as const
  ).forEach(([id, lv, art, p, n, pr, grup]) => {
    out.push({ id: `a_${id}`, app: 'oto', kind: art === 'plane' ? 'Jet' : 'Tekne', lvl: lv, seg: 'luks', brand: art === 'plane' ? 'Aerion' : 'Marea', model: n, name: (art === 'plane' ? 'Aerion ' : 'Marea ') + n, art, p: { ...p }, price: pr, sub: '', stars: 0, rev: 0, fol: art === 'plane' ? 3000 : 900, pop: art === 'plane' ? 5 : 3, grup, seviye: lv, dinlenme: art === 'plane' ? 0.05 : 0.03 });
  });
  EST = out;
  return out;
}

export const EXPERIENCES: Experience[] = [
  { id: 'x_kebap', lvl: 0, kind: 'yemek', c: ['#ff9a5a', '#3b2418'], name: 'Mahalle ocakbaşında akşam yemeği', price: 140, mot: 1, fol: 0 },
  { id: 'x_sinema', lvl: 0, kind: 'konser', c: ['#3c4d8a', '#0b0b12'], name: 'Sinema gecesi (iki kişilik)', price: 170, mot: 1 },
  { id: 'x_halisaha', lvl: 0, kind: 'stad', c: ['#0b1630', '#1b2a4a'], name: 'Arkadaşlarla halı saha', price: 120, mot: 1 },
  { id: 'x_hamam', lvl: 1, kind: 'spa', c: ['#bfe3d6', '#2f5a55'], name: 'Hamam ve masaj', price: 560, mot: 1, saglik: 4 },
  { id: 'x_konser', lvl: 1, kind: 'konser', c: ['#7b2cff', '#120a2a'], name: 'Konser bileti', price: 880, mot: 1, fol: 60 },
  { id: 'x_balik', lvl: 1, kind: 'yemek', c: ['#5ad1ff', '#123a5a'], name: 'Deniz kenarında balık', price: 1040, mot: 1 },
  { id: 'x_tribun', lvl: 2, kind: 'stad', c: ['#1b2433', '#0b1630'], name: 'Ailene locada maç keyfi', price: 2600, mot: 1, fol: 120 },
  { id: 'x_spa', lvl: 2, kind: 'spa', c: ['#e8d9ff', '#3b2b6b'], name: 'Termal otelde spa hafta sonu', price: 3600, mot: 1, saglik: 8 },
  { id: 'x_finedine', lvl: 3, kind: 'yemek', c: ['#d6a531', '#1b1410'], name: 'Ödüllü restoranda tadım menüsü', price: 6400, mot: 1, fol: 200 },
  { id: 'x_golf', lvl: 3, kind: 'golf', c: ['#9fd6ff', '#e8f4ff'], name: 'Golf kulübünde bir gün', price: 8800, mot: 1, saglik: 3 },
  { id: 'x_yoga', lvl: 2, kind: 'kurs', c: ['#ffe7a8', '#5c4632'], name: 'Hafta sonu yoga ve nefes kampı', price: 3200, mot: 1, saglik: 6 },
  { id: 'x_yat', lvl: 4, kind: 'tekne', c: ['#7cc3ff', '#2b8fb3'], name: 'Günlük yat kiralama', price: 26000, mot: 1, fol: 400, pop: 1 },
  { id: 'x_sef', lvl: 4, kind: 'yemek', c: ['#2e2e2e', '#0b0b0e'], name: 'Evde özel şef akşamı', price: 19200, mot: 1, fol: 150 },
  { id: 'x_ozelucus', lvl: 5, kind: 'ucus', c: ['#7cc3ff', '#e9f4ff'], name: 'Özel uçakla hafta sonu kaçamağı', price: 96000, mot: 1, fol: 900, pop: 2 },
  { id: 'x_gala', lvl: 6, kind: 'konser', c: ['#d6a531', '#1b1410'], name: 'Yardım galasında masa', price: 208000, mot: 1, fol: 1500, pop: 3 },
];

export function catById(id: string): CatItem | undefined {
  if (!MAP) MAP = new Map([...catalog(), ...estates()].map((x) => [x.id, x]));
  return MAP.get(id);
}

/** Emlak ve araçları mağazanın ShopItem biçimine çevirir: ev/araba grubunda en iyisinin dinlenmesi geçer */
export function catAsShopItem(id: string): ShopItem | undefined {
  const it = catById(id);
  if (!it || !it.grup) return undefined;
  return {
    id: it.id,
    ad: it.app === 'emlak' ? `${L(it.kind)} · ${L(it.yer ?? '')}` : it.name,
    kategori: 'yasam',
    grup: it.grup,
    seviye: it.seviye,
    fiyat: it.price,
    aciklama: '',
    ikon: it.app === 'emlak' ? 'home-city' : 'car-sports',
    dinlenme: it.dinlenme,
    alt: it.app === 'emlak' ? 'ev' : it.grup === 'araba' ? 'araba' : 'tasit',
  };
}

/** Ürünün alt satırı (seçili dilde) */
export function subOf(it: CatItem): string {
  if (it.app !== 'sepet') return '';
  const c = (PH_CATS as any[]).find((x) => x.id === it.sub);
  return c?.sub ? c.sub(it.p) : '';
}

export const itemImage = (it: CatItem) => productSvg(it.art, it.p, it.id);
export const expImage = (x: Experience) => productSvg('scene', { kind: x.kind, c1: x.c[0], c2: x.c[1] }, x.id);

/* ---------------- satın alma ---------------- */

export interface CatState {
  /** Son keyif (motivasyon) haftası: alışveriş en çok 4 haftada bir motivasyon verir */
  keyif?: number;
  /** Deneyim kimliği → yapıldığı hafta */
  dene?: Record<string, number>;
  /** Hediye kayıtları: kişi → son hafta */
  hediye?: Record<string, number>;
  /** Kaç ürün satın alındı */
  adet?: number;
}
const cstate = (s: GameState): CatState => (s.katalog ??= {});

export const catPrice = (it: { price: number }, premium: boolean) => (premium ? Math.round((it.price * PREMIUM_DISCOUNT) / 10) * 10 : it.price);

export type GiftTo = 'aile' | 'sevgili' | 'kanka';
export function giftTargets(s: GameState): { id: GiftTo; ad: string }[] {
  const out: { id: GiftTo; ad: string }[] = [{ id: 'aile', ad: L("Annen") }];
  if (s.iliski) out.push({ id: 'sevgili', ad: s.iliski.ad });
  if (s.kanka && s.kanka.durum !== 'rakip') out.push({ id: 'kanka', ad: s.kanka.o.ad });
  return out;
}

function keyif(s: GameState, n = 1): boolean {
  const st = cstate(s);
  if (st.keyif != null && s.hafta - st.keyif < 4) return false;
  st.keyif = s.hafta;
  s.motivasyon = clamp(s.motivasyon + n, -2, 2);
  return true;
}

/** Ürün satın al ya da hediye et. Dönen metin ekranda gösterilir. */
export function buyCat(s: GameState, id: string, premium: boolean, gift?: GiftTo): string {
  const it = catById(id);
  if (!it) return L("Ürün bulunamadı.");
  if (it.lvl > catLevel(s)) return L("Bu ürün {0} kademesinde açılır.", [LVL_NAMES()[it.lvl]]);
  if (it.pex && !premium) return L("👑 Bu ürün yalnız Premium sahiplerine.");
  if (!gift && (s.envanter ?? []).includes(id)) return L("Bu ürün zaten sende.");
  const price = catPrice(it, premium);
  if (s.para < price) return L("Paran yetmiyor.");
  s.para -= price;
  const st = cstate(s);
  st.adet = (st.adet ?? 0) + 1;
  const title = it.app === 'emlak' ? `${L(it.kind)} · ${L(it.yer ?? '')}` : it.name;
  if (gift) {
    const who = giftTargets(s).find((g) => g.id === gift)?.ad ?? '';
    st.hediye = { ...(st.hediye ?? {}), [gift]: s.hafta };
    const mot = keyif(s);
    s.haberler.unshift(L("🎁 {0} için {1} aldın. Çok mutlu oldu.{2}", [who, title, mot ? L(" Motivasyon +1.") : '']));
    return L("Hediye gönderildi: {0}", [who]);
  }
  s.envanter = [...(s.envanter ?? []), id];
  const gained = it.fol ? addFollowers(s, it.fol) : 0;
  if (it.pop) s.populerlik = clamp(s.populerlik + it.pop, 0, 100);
  const mot = it.seg !== 'eko' && keyif(s);
  if (price >= 4000) lifestylePost(s, L("yeni {0} ile", [title.toLocaleLowerCase(LOC)]));
  const bits = [gained ? L("+{0} takipçi", [gained]) : '', it.pop ? L("+{0} popülerlik", [it.pop]) : '', mot ? L("motivasyon +1") : ''].filter(Boolean).join(' · ');
  s.haberler.unshift(L("🛍️ {0} satın aldın.{1}", [title, bits ? ` ${bits}.` : '']));
  return L("{0} artık senin!", [title]) + (bits ? ` ${bits}` : '');
}

export const expDoneThisWeek = (s: GameState, id: string) => cstate(s).dene?.[id] === s.hafta;

/** Deneyim: haftada bir, motivasyon ve sağlık */
export function doExperience(s: GameState, id: string, premium: boolean): string {
  const x = EXPERIENCES.find((e) => e.id === id);
  if (!x) return '';
  if (x.lvl > catLevel(s)) return L("Bu deneyim {0} kademesinde açılır.", [LVL_NAMES()[x.lvl]]);
  if (expDoneThisWeek(s, id)) return L("Bunu bu hafta zaten yaptın.");
  const price = catPrice(x, premium);
  if (s.para < price) return L("Paran yetmiyor.");
  s.para -= price;
  const st = cstate(s);
  st.dene = { ...(st.dene ?? {}), [id]: s.hafta };
  s.motivasyon = clamp(s.motivasyon + x.mot, -2, 2);
  if (x.saglik) s.saglik = clamp(s.saglik + x.saglik, 0, 100);
  if (x.fol) addFollowers(s, x.fol);
  if (x.pop) s.populerlik = clamp(s.populerlik + x.pop, 0, 100);
  s.haberler.unshift(L("✨ {0}. Motivasyon +{1}.", [L(x.name), x.mot]));
  return L("Keyfini çıkar! Motivasyon +{0}", [x.mot]);
}

export const catOwnedCount = (s: GameState) => (s.envanter ?? []).filter((id) => !!catById(id)).length;
