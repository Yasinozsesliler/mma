// Telefon: dövüşçünün cebindeki akıllı telefon (Refmania'daki telefondan uyarlandı).
// Mevcut sistemlere (Kafesgram, DM, gazete, mağaza, tatil, gece hayatı...) tek ve yakın bir kapıdır;
// kendi içinde Mesajlar (aile, sevgili, hoca, salon arkadaşı), Takvim, Cüzdan ve Ayarlar (telefon modelleri) vardır.
import { L } from '../i18n';
import type { DmKind, DmMsg } from './dm';
import { dmExpired } from './dm';
import { addFollowers, clampPop, fmtDelta } from './fame';
import type { GameState } from './types';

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
