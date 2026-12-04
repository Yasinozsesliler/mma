// Telefon: dövüşçünün cebindeki akıllı telefon (Refmania'daki telefondan uyarlandı).
// Mevcut sistemlere (Kafesgram, DM, gazete, mağaza, tatil, gece hayatı...) tek ve yakın bir kapıdır;
// kendi içinde Mesajlar (aile, sevgili, hoca, salon arkadaşı), Takvim, Cüzdan ve Ayarlar (telefon modelleri) vardır.
import { L } from '../i18n';
import type { DmKind, DmMsg } from './dm';
import { dmExpired } from './dm';
import { addFollowers, clampPop, fmtDelta } from './fame';
import { WEIGHT_CLASSES } from './data';
import { HABITS } from './habits';
import type { GameState, StatKey, Stats } from './types';

export interface PhoneModel {
  id: string;
  marka: string;
  model: string;
  fiyat: number;
  /** Çerçeve ve ekran kenarı rengi */
  cerceve: string;
  /** Çentik tipi: düz kenar, damla, ada */
  centik: 'yok' | 'damla' | 'ada';
  /** Kamera puanı (1-5): satın alınca bir kerelik takipçi ve popülerlik */
  kamera: number;
  /** Yalnız Premium sahiplerine */
  premium?: boolean;
  aciklama: () => string;
}

// Kurgusal markalar
export const PHONE_MODELS: PhoneModel[] = [
  { id: 'p_tusla', marka: 'Tuşla', model: 'S2', fiyat: 0, cerceve: '#2b2e35', centik: 'damla', kamera: 1, aciklama: () => L("Amatörlükten kalma, ekranı çizik ama sağlam.") },
  { id: 'p_lumo', marka: 'Lumo', model: 'X5', fiyat: 600, cerceve: '#3d6fd8', centik: 'damla', kamera: 2, aciklama: () => L("Hızlı, renkli, idman videoları için yeter.") },
  { id: 'p_orbit', marka: 'Orbit', model: '15 Pro', fiyat: 3500, cerceve: '#8d8f94', centik: 'ada', kamera: 3, aciklama: () => L("Üçlü kamera: kamp paylaşımları daha çok ilgi görür.") },
  { id: 'p_vanta', marka: 'Vanta', model: 'Fold Ultra', fiyat: 12000, cerceve: '#1a1a1d', centik: 'ada', kamera: 4, aciklama: () => L("Katlanır ekran, stüdyo kalitesinde fotoğraf.") },
  { id: 'p_titan', marka: 'Kafes', model: 'Titan Edition', fiyat: 40000, cerceve: '#b8732f', centik: 'ada', kamera: 5, aciklama: () => L("Kemer altınından çerçeve. Şampiyonlara yakışır.") },
  { id: 'p_gold', marka: 'YOL', model: 'Gold', fiyat: 0, cerceve: '#d4a63a', centik: 'ada', kamera: 5, premium: true, aciklama: () => L("Premium sahiplerine özel altın kasa.") },
];

/** Duvar kâğıtları: gradyan renkleri */
export const WALLPAPERS: { ad: () => string; renk: [string, string, string] }[] = [
  { ad: () => L("Gece kafesi"), renk: ['#2a0a10', '#140b1c', '#050507'] },
  { ad: () => L("Okyanus"), renk: ['#0b3d63', '#0a1f3d', '#04070f'] },
  { ad: () => L("Gün batımı"), renk: ['#f08a3c', '#9b2c5e', '#1c0b2a'] },
  { ad: () => L("Orman"), renk: ['#1d5c3a', '#0e2a20', '#040a07'] },
  { ad: () => L("Altın"), renk: ['#6b4f12', '#2a1d08', '#0a0703'] },
];

export interface PhoneState {
  model: string;
  sahip: string[];
  duvar: number;
  /** Konum bildirimi (doping kontrolü) */
  konum?: KonumState;
}

export function phoneState(s: GameState): PhoneState {
  if (!s.telefon) s.telefon = { model: 'p_tusla', sahip: ['p_tusla'], duvar: 0 };
  return s.telefon;
}

export const phoneModel = (s: GameState, premium = false): PhoneModel => {
  const id = s.telefon?.model ?? 'p_tusla';
  const m = PHONE_MODELS.find((x) => x.id === id) ?? PHONE_MODELS[0];
  // Premium bittiyse altın kasa yerine eski telefona dönülür
  return m.premium && !premium ? PHONE_MODELS[0] : m;
};

export const ownsPhone = (s: GameState, id: string, premium = false) => {
  const m = PHONE_MODELS.find((x) => x.id === id);
  if (m?.premium) return premium;
  return (s.telefon?.sahip ?? ['p_tusla']).includes(id);
};

/** Telefon satın al ya da sahip olunanı kullan. Sonuç mesajını döndürür. */
export function pickPhone(s: GameState, id: string, premium = false): string {
  const P = phoneState(s);
  const m = PHONE_MODELS.find((x) => x.id === id);
  if (!m) return '';
  if (m.premium && !premium) return L("Bu kasa Premium sahiplerine özel.");
  if (!ownsPhone(s, id, premium)) {
    if (s.para < m.fiyat) return L("Bunun için kasanda yeterli para yok.");
    // Daha iyi kamera, daha çok ilgi: tek seferlik takipçi ve popülerlik
    const best = Math.max(0, ...P.sahip.map((x) => PHONE_MODELS.find((p) => p.id === x)?.kamera ?? 0));
    s.para -= m.fiyat;
    P.sahip.push(id);
    const gain = m.kamera > best ? m.kamera - best : 0;
    P.model = id;
    if (gain) {
      const f = fmtDelta(addFollowers(s, 60 * gain * gain));
      s.populerlik = clampPop(s.populerlik + gain);
      return L("{0} artık senin. Yeni kamerayla ilk paylaşımın patladı: {1} takipçi.", [`${m.marka} ${m.model}`, f]);
    }
    return L("{0} artık senin.", [`${m.marka} ${m.model}`]);
  }
  P.model = id;
  return L("{0} kullanılıyor.", [`${m.marka} ${m.model}`]);
}

export function setWallpaper(s: GameState, i: number) {
  phoneState(s).duvar = Math.max(0, Math.min(WALLPAPERS.length - 1, i));
}

// ---------- Mesajlar: yakın çevreden gelen DM'ler ----------
export const PERSONAL: DmKind[] = ['aile', 'sevgili', 'hoca', 'kanka'];
export const isPersonal = (m: DmMsg) => PERSONAL.includes(m.kind);
export const personalMsgs = (s: GameState) => (s.dm?.liste ?? []).filter(isPersonal);
export const personalUnread = (s: GameState) => personalMsgs(s).filter((m) => !m.okundu).length;
export const socialUnread = (s: GameState) => (s.dm?.liste ?? []).filter((m) => !isPersonal(m) && !m.okundu).length;
export const phoneUnread = (s: GameState) => (s.dm?.liste ?? []).filter((m) => !m.okundu).length;
export const awaitingReply = (s: GameState, m: DmMsg) => m.cevap == null && !dmExpired(s, m);

/** Oyun içi yıl (1'den başlar) */
export const gameYear = (s: GameState) => Math.floor(s.hafta / 52) + 1;

// =========================================================
//   Oyuna özgü telefon sistemleri
// =========================================================

// ---------- Konum bildirimi (doping kontrol ajansı) ----------
export const KONUM_SURE = 3;
export interface KonumState {
  /** Bildirimin son haftası (varsa bildirim bekleniyor) */
  bitis?: number;
  son?: number;
  uyari: number;
}
const konumState = (s: GameState): KonumState => (phoneState(s).konum ??= { uyari: 0 });
export const konumDue = (s: GameState) => s.telefon?.konum?.bitis != null;

/** Haftalık telefon tiki: konum bildirimi ister, süresi geçerse uyarı yazar; üç uyarı men cezası. */
export function phoneTick(s: GameState) {
  if (s.stage === 'amator' || (s.ceza && s.hafta < s.ceza.bitis) || s.phase === 'emeklilik') return;
  const K = konumState(s);
  // Kampta yeni istek gelmez, bekleyen bildirimin süresi işlemez
  if (s.pending.kamp) {
    if (K.bitis != null) K.bitis = Math.max(K.bitis, s.hafta + 1);
    return;
  }
  // Bir yıl temiz geçerse uyarılar silinir
  if (K.uyari && K.bitis == null && s.hafta - (K.son ?? 0) >= 52) K.uyari = 0;
  if (K.bitis != null) {
    if (s.hafta <= K.bitis) return;
    K.bitis = undefined;
    K.son = s.hafta;
    K.uyari++;
    if (K.uyari >= 3) {
      K.uyari = 0;
      s.ceza = { bitis: s.hafta + 13, sebep: L("Üç kez konum bildirimi yapılmadı") };
      s.populerlik = clampPop(s.populerlik - 3);
      s.haberler.unshift(L("🚫 Üçüncü konum uyarısı: doping kontrol ajansı seni 3 ay men etti."));
    } else s.haberler.unshift(L("⚠️ Konum bildirimini kaçırdın. Uyarı {0}/3: üçüncüsünde men cezası var.", [K.uyari]));
    return;
  }
  if (s.hafta - (K.son ?? 0) >= 8 && Math.random() < 0.3) K.bitis = s.hafta + KONUM_SURE;
}

export function reportLocation(s: GameState): string {
  const K = konumState(s);
  if (K.bitis == null) return '';
  K.bitis = undefined;
  K.son = s.hafta;
  return L("Konumun bildirildi. Kontrolörler seni nerede bulacaklarını biliyor.");
}

// ---------- Tartı ----------
/** Kamp boyunca haftalık kilo eğrisi (kg): yürüyüş kilosundan tartı öncesine. */
export function weightCurve(s: GameState): { hafta: number; kg: number }[] {
  const k = s.pending.kamp;
  const limit = WEIGHT_CLASSES[s.fighter.siklet].kg;
  if (!k) return [];
  const n = Math.max(1, k.hafta);
  const start = limit * 1.085;
  const end = limit + (k.kesim ? k.kesim.fazla : limit * 0.03);
  const done = Math.min(n, k.kampIdx ?? 0);
  const out: { hafta: number; kg: number }[] = [];
  for (let i = 0; i <= done; i++) out.push({ hafta: i, kg: Math.round((start - ((start - end) * i) / n) * 10) / 10 });
  return out;
}
export const weighLimit = (s: GameState) => WEIGHT_CLASSES[s.fighter.siklet].kg;
export const weeksToWeighIn = (s: GameState) => {
  const k = s.pending.kamp;
  return k ? Math.max(0, k.hafta - (k.kampIdx ?? 0)) : null;
};

// ---------- Rakip klipleri ----------
export const CLIPS = 3;
export function clipList(s: GameState): { baslik: string; alt: string }[] {
  const o = s.pending.rakip;
  if (!o) return [];
  const seed = [...o.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const isim = ['Vargas', 'Kowalski', 'Okafor', 'Dumitru', 'Haddad', 'Lindqvist', 'Mendes', 'Sato', 'Petrov', 'Brennan'];
  const yon = [L("Nakavt"), L("Teknik nakavt"), L("Submission"), L("Hakem kararı")];
  return [0, 1, 2].map((i) => ({
    baslik: L("{0} vs {1}", [o.soyad, isim[(seed + i * 3) % isim.length]]),
    alt: [L("Tam maç · {0}, {1}. raunt", [yon[(seed + i) % 4], 1 + ((seed + i) % 3)]), L("Köşe sesleriyle analiz"), L("Kafes kenarından çekim")][i],
  }));
}
export const clipsWatched = (s: GameState) => s.pending.kamp?.klip ?? 0;
export const canWatchClip = (s: GameState) => {
  const k = s.pending.kamp;
  if (!k || !s.pending.rakip) return false;
  const n = k.klip ?? 0;
  return n < CLIPS && (n === 0 || (k.kampIdx ?? 0) > (k.klipHafta ?? -1));
};
/** Klip izle: ilki bir huy açar (maç videosu), sonrakiler maç gecesi IQ verir. Her kamp haftası bir klip. */
export function watchClip(s: GameState): string {
  const k = s.pending.kamp;
  const o = s.pending.rakip;
  if (!k || !o || !canWatchClip(s)) return '';
  const n = k.klip ?? 0;
  k.klip = n + 1;
  k.klipHafta = k.kampIdx ?? 0;
  if (n === 0) {
    const gizli = (o.huylar ?? []).filter((h) => !(o.huyBilinen ?? []).includes(h));
    if (gizli.length && !o.videoIzlendi) {
      o.videoIzlendi = true;
      const h = gizli[0];
      o.huyBilinen = [...(o.huyBilinen ?? []), h];
      return L("Bir alışkanlığını yakaladın: {0}.", [HABITS[h].ad()]);
    }
  }
  return L("Notlar alındı. Maç gecesi onu daha iyi okuyacaksın (IQ +1).");
}

// ---------- Bahis oranları ----------
/** Halkın bahis payı (%): popülerlik ve hype'a göre. */
export function publicMoney(s: GameState) {
  const o = s.pending.rakip;
  if (!o) return 50;
  const hype = s.pending.kamp?.hype ?? 0;
  const v = 50 + (s.populerlik - 45) * 0.3 + ((o.rank ?? 16) - (s.rank ?? 16)) * 1.2 + hype * 0.15 + (s.sampiyon ? 6 : 0) - (o.champion ? 8 : 0);
  return Math.round(Math.max(8, Math.min(92, v)));
}

// ---------- Akıllı saat ----------
export function watchStats(s: GameState) {
  const yorg = s.yorgunluk ?? 0;
  const k = s.pending.kamp;
  const nabiz = Math.round(72 - s.fighter.stats.kondisyon * 0.3 + yorg * 0.08);
  const uyku = Math.round(Math.max(20, Math.min(98, 92 - yorg * 0.5 - (k?.gecePartisi ? 22 : 0) - (k?.anEtki?.uyku ? 15 : 0))));
  return { nabiz, uyku, saglik: s.saglik, yorgunluk: yorg };
}

// ---------- Maç gecesi kilit ekranı ----------
export function lockMessages(s: GameState): { kimden: string; metin: string; ikon: string }[] {
  const out: { kimden: string; metin: string; ikon: string }[] = [];
  const kid = s.cocuklar?.[s.cocuklar.length - 1];
  if (kid) out.push({ kimden: kid.ad, metin: s.fighter.kadin ? L("Anneciğim seni televizyonda izleyeceğim! Kemeri getir 🥇") : L("Babacığım seni televizyonda izleyeceğim! Kemeri getir 🥇"), ikon: 'teddy-bear' });
  out.push({ kimden: s.fighter.kadin ? L("Babam") : L("Annem"), metin: L("Dua ediyorum. Ne olursa olsun seninle gurur duyuyoruz ❤️"), ikon: 'home-heart' });
  if (s.iliski) out.push({ kimden: s.iliski.ad, metin: L("Tribündeyim. Nefesini kontrol et, gerisi gelir 💪"), ikon: 'heart' });
  out.push({ kimden: s.takim.antrenor, metin: L("Telefonu kapat. Plan belli, sen hazırsın. Kafeste görüşürüz."), ikon: 'whistle' });
  return out.slice(0, 3);
}
export function readLockScreen(s: GameState) {
  const k = s.pending.kamp;
  if (k) k.kilitOkundu = true;
}

/** Telefonun maça etkileri: klipler, parti gecesi, kilit ekranı. */
export function phoneMods(s: GameState, mods: Partial<Stats>) {
  const k = s.pending.kamp;
  if (!k) return;
  const add = (key: StatKey, d: number) => (mods[key] = (mods[key] ?? 0) + d);
  const iq = Math.min(2, Math.max(0, (k.klip ?? 0) - 1));
  if (iq) add('iq', iq);
  if (k.gecePartisi) add('kondisyon', -2);
  if (k.kilitOkundu) add('cene', 1);
}

// ---------- Bildirimler ----------
export interface PhoneAlert {
  ikon: string;
  renk: string;
  baslik: string;
  metin: string;
  app: string;
}
export function phoneAlerts(s: GameState): PhoneAlert[] {
  const out: PhoneAlert[] = [];
  const K = s.telefon?.konum;
  if (K?.bitis != null) out.push({ ikon: 'map-marker-alert', renk: '#ff9f0a', baslik: L("Kontrol Ajansı"), metin: L("Konumunu bildir. Son {0} hafta. Uyarı: {1}/3", [Math.max(0, K.bitis - s.hafta) + 1, K.uyari]), app: 'konum' });
  const h = s.pending.kamp?.rakipHaber;
  if (h?.arama === 'kacirildi' && !h.kapandi) out.push({ ikon: 'phone-missed', renk: '#ff3b30', baslik: L("Cevapsız arama"), metin: h.id === 'degisim' ? L("Matchmaker") : L("Bilinmeyen numara"), app: 'takvim' });
  const w = weeksToWeighIn(s);
  if (w != null && w <= 1) {
    const k = s.pending.kamp!;
    out.push({ ikon: 'scale-bathroom', renk: '#30b0c7', baslik: L("Tartı"), metin: k.kesim ? L("Tartıya 48 saat: hâlâ {0} kg fazlan var.", [k.kesim.fazla.toFixed(1)]) : L("Tartı haftası: su ve tuzu hocanın planına göre ayarla."), app: 'tarti' });
  }
  if (canWatchClip(s)) out.push({ ikon: 'play-box-multiple', renk: '#ff2d55', baslik: L("Klipler"), metin: L("{0} hakkında yeni bir klip var.", [s.pending.rakip!.soyad]), app: 'klip' });
  return out;
}
