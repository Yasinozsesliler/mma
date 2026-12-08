// Salonlar Ligi: antrenman yaptığın salonun takımı, aynı ülkedeki diğer salonların takımlarına karşı sezon boyu yarışır.
// Her takım maçı beş dövüştür: biri senin profesyonel MMA maçın, dördü takım arkadaşlarının (salon kalitesine göre).
// Her profesyonel maçından sonra bir tur oynanır; 6 takım, 5 tur. Sezon sonunda şampiyon salona kupa ve prim.
import { L, LOC } from '../i18n';
import { GYMS, gymsFor } from './gyms';
import { addDouble } from './extraEvents';
import { addMemento } from './memories';
import { addPost, playerHandle } from './social';
import { chance, clamp, pick } from './rng';
import type { GameState } from './types';

export interface LigTakim {
  ad: string;
  kalite: number;
  biz?: boolean;
  p: number;
  g: number;
  b: number;
  m: number;
  /** Dövüş averajı: kazanılan - kaybedilen dövüş */
  av: number;
}
export interface LigTur {
  tur: number;
  /** Reklamla bir dövüş yeniden oynandı */
  tekrar?: boolean;
  /** Yeniden oynanan dövüşün sonucu */
  not?: string;
  /** Bu turun oynandığı sezon */
  sezon?: number;
  rakip: string;
  skor: [number, number];
  /** Takım arkadaşlarının maçları: sıklet ve sonuç */
  detay: { sik: string; g: boolean | null; sen?: boolean }[];
}
export interface SalonLig {
  sezon: number;
  tur: number;
  takimlar: LigTakim[];
  son?: LigTur;
  kupa?: number;
  /** Geçen sezonun sonucu (bilgi satırı için) */
  gecen?: { sira: number; sezon: number };
}

export const LIG_TUR = 5;
const SIKLET = [() => L("Sinek"), () => L("Tüy"), () => L("Orta"), () => L("Yarı ağır"), () => L("Ağır")];
const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

/** Çember yöntemiyle 6 takımın 5 turluk fikstürü: tur t'de i'nin rakibinin indeksi. */
function eslesme(t: number, i: number): number {
  const n = 6;
  const rot = (k: number) => (k === 0 ? 0 : ((k - 1 + t) % (n - 1)) + 1);
  const slot = [0, 1, 2, 3, 4, 5].map(rot);
  const pos = slot.indexOf(i);
  return slot[n - 1 - pos];
}

export function ligOf(s: GameState): SalonLig | undefined {
  return s.salonLig;
}

function yeniSezon(s: GameState, sezon: number, gecen?: SalonLig['gecen'], kupa = 0): SalonLig {
  const bizAd = s.takim.salon;
  const ulke = s.fighter.uyruk;
  const havuz = gymsFor(ulke).filter((g) => g.salon !== bizAd);
  const diger = GYMS.filter((g) => g.ulke !== ulke && g.salon !== bizAd);
  const secim: { ad: string; kalite: number }[] = [];
  for (const g of havuz) if (secim.length < 5) secim.push({ ad: g.salon, kalite: g.kalite });
  while (secim.length < 5) {
    const g = pick(diger.filter((x) => !secim.some((y) => y.ad === x.salon)));
    secim.push({ ad: g.salon, kalite: g.kalite });
  }
  const bos = { p: 0, g: 0, b: 0, m: 0, av: 0 };
  return {
    sezon,
    tur: 0,
    kupa,
    gecen,
    takimlar: [{ ad: bizAd, kalite: s.takim.antrenorKalite, biz: true, ...bos }, ...secim.map((x) => ({ ...x, ...bos }))],
  };
}

/** Bir dövüşün sonucu: kaliteler arasındaki fark kazanma şansını değiştirir. */
const dovus = (a: number, b: number) => chance(clamp(0.5 + (a - b) * 0.05, 0.2, 0.8));

function oyna(a: LigTakim, b: LigTakim, sen?: boolean | null): { skor: [number, number]; detay: LigTur['detay'] } {
  let x = 0;
  let y = 0;
  const detay: LigTur['detay'] = [];
  SIKLET.forEach((sik, i) => {
    // Bizim takımda ortadaki dövüş senin maçın
    const r = sen !== undefined && i === 2 ? sen : dovus(a.kalite, b.kalite);
    if (r === true) x++;
    else if (r === false) y++;
    detay.push({ sik: sik(), g: r, sen: sen !== undefined && i === 2 });
  });
  return { skor: [x, y], detay };
}

function isle(t: LigTakim, ben: number, o: number) {
  t.av += ben - o;
  if (ben > o) {
    t.g++;
    t.p += 3;
  } else if (ben === o) {
    t.b++;
    t.p += 1;
  } else t.m++;
}

export const sirala = (l: SalonLig) => [...l.takimlar].sort((a, b) => b.p - a.p || b.av - a.av || b.kalite - a.kalite);

/** finishFight'tan: profesyonel MMA maçından sonra ligin bir turu oynanır. */
export function gymLeagueAfterFight(s: GameState, won: boolean, draw: boolean): string[] {
  if (s.stage === 'amator') return [];
  s.salonLig ??= yeniSezon(s, 1);
  const l = s.salonLig;
  const biz = l.takimlar.find((t) => t.biz)!;
  // Salon değiştiysen takımın da değişir (sezon ortasında puanlar korunur)
  if (biz.ad !== s.takim.salon) {
    biz.ad = s.takim.salon;
    biz.kalite = s.takim.antrenorKalite;
  }
  const out: string[] = [];
  const t = l.tur;
  const bi = l.takimlar.indexOf(biz);
  const oynadi = new Set<number>();
  for (let i = 0; i < 6; i++) {
    if (oynadi.has(i)) continue;
    const j = eslesme(t, i);
    oynadi.add(i).add(j);
    const A = l.takimlar[i];
    const B = l.takimlar[j];
    const benimMac = i === bi || j === bi;
    const sen = draw ? null : won;
    const r = benimMac ? (i === bi ? oyna(A, B, sen) : oyna(B, A, sen)) : oyna(A, B);
    const [x, y] = r.skor;
    if (benimMac) {
      const rakip = i === bi ? B : A;
      isle(biz, x, y);
      isle(rakip, y, x);
      l.son = { tur: t + 1, sezon: l.sezon, rakip: rakip.ad, skor: [x, y], detay: r.detay };
      out.push(
        x > y
          ? L("🏟️ Salonlar Ligi {0}. tur: {1}, {2} karşısında {3}-{4} kazandı!", [t + 1, biz.ad, rakip.ad, x, y])
          : x === y
            ? L("🏟️ Salonlar Ligi {0}. tur: {1} ile {2} {3}-{4} berabere.", [t + 1, biz.ad, rakip.ad, x, y])
            : L("🏟️ Salonlar Ligi {0}. tur: {1}, {2} karşısında {3}-{4} kaybetti.", [t + 1, biz.ad, rakip.ad, x, y]),
      );
    } else {
      isle(A, x, y);
      isle(B, y, x);
    }
  }
  l.tur++;
  if (l.tur < LIG_TUR) return out;

  // Sezon sonu
  const tablo = sirala(l);
  const sira = tablo.indexOf(biz) + 1;
  const purse = s.contract?.ucret ?? 3000;
  if (sira === 1) {
    const prim = Math.round(purse * 0.8);
    s.para += prim;
    addDouble(s, 'lig', prim);
    s.populerlik = clamp(s.populerlik + 3, 0, 100);
    s.motivasyon = clamp(s.motivasyon + 1, -2, 2);
    l.kupa = (l.kupa ?? 0) + 1;
    const m = addMemento(s, { id: `salon_lig_${l.sezon}`, tur: 'kupa', ad: L("Salonlar Ligi şampiyonluğu · Sezon {0}", [l.sezon]), metin: biz.ad, nadir: 'ozel', kat: 'muze' });
    s.haberler.unshift(L("🏆 {0}, Salonlar Ligi'nin {1}. sezonunda şampiyon oldu!", [biz.ad, l.sezon]));
    addPost(s, { yazar: `${s.fighter.ad} ${s.fighter.soyad}`, kullanici: playerHandle(s), tur: 'oyuncu', metin: L("Bu kupa salondaki herkesin. Sabah 6 antrenmanlarına, kesilen kilolara, akan kana. 🏆 #{0}", [biz.ad.replace(/\s+/g, '')]) });
    out.push(L("🏆 SALONLAR LİGİ ŞAMPİYONU! {0} sezonu zirvede bitirdi. Takım primi {1}, popülerlik +3, motivasyon +1.", [biz.ad, $(prim)]));
    if (m) out.push(m);
  } else if (sira <= 3) {
    const prim = Math.round(purse * 0.25);
    s.para += prim;
    addDouble(s, 'lig', prim);
    out.push(L("🏟️ Salonlar Ligi sezonu bitti: {0} {1}. sırada. Takım primi {2}.", [biz.ad, sira, $(prim)]));
  } else {
    out.push(L("🏟️ Salonlar Ligi sezonu bitti: {0} {1}. sırada. Gelecek sezon daha güçlü dönecekler.", [biz.ad, sira]));
  }
  s.salonLig = yeniSezon(s, l.sezon + 1, { sira, sezon: l.sezon }, l.kupa ?? 0);
  return out;
}

function geri(t: LigTakim, ben: number, o: number) {
  t.av -= ben - o;
  if (ben > o) {
    t.g--;
    t.p -= 3;
  } else if (ben === o) {
    t.b--;
    t.p -= 1;
  } else t.m--;
}

/** Kaybedilen ya da berabere biten tur: reklamla, takım arkadaşının kaybettiği bir dövüş yeniden oynanır (turda bir kez). */
export function canRerunBout(s: GameState) {
  const son = s.salonLig?.son;
  if (!son || son.tekrar || son.sezon !== s.salonLig!.sezon || s.salonLig!.tur === 0) return false;
  return son.skor[0] <= son.skor[1] && son.detay.some((d) => !d.sen && d.g === false);
}
export function rerunBout(s: GameState): string {
  if (!canRerunBout(s)) return '';
  const l = s.salonLig!;
  const son = l.son!;
  son.tekrar = true;
  const biz = l.takimlar.find((t) => t.biz)!;
  const rakip = l.takimlar.find((t) => t.ad === son.rakip);
  const d = son.detay.find((x) => !x.sen && x.g === false)!;
  // Yeniden oynanan dövüşte takım arkadaşın biraz daha hazırlıklı: %15 avantaj
  if (!chance(clamp(0.5 + (biz.kalite - (rakip?.kalite ?? biz.kalite)) * 0.05 + 0.15, 0.3, 0.9))) {
    son.not = L("🔁 {0} sıkletinde dövüş yeniden oynandı ama sonuç değişmedi.", [d.sik]);
    return son.not;
  }
  const [x, y] = son.skor;
  geri(biz, x, y);
  if (rakip) geri(rakip, y, x);
  d.g = true;
  son.skor = [x + 1, y - 1];
  isle(biz, x + 1, y - 1);
  if (rakip) isle(rakip, y - 1, x + 1);
  son.not = x + 1 > y - 1
    ? L("🔁 {0} sıkletinde dövüş yeniden oynandı ve kazanıldı! Tur {1}-{2} sizin.", [d.sik, x + 1, y - 1])
    : L("🔁 {0} sıkletinde dövüş yeniden oynandı ve kazanıldı! Skor {1}-{2}.", [d.sik, x + 1, y - 1]);
  return son.not;
}
