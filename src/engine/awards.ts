// Yıl sonu ödül töreni: biten yılın dövüşlerine göre adaylıklar ve kazananlar (Yılın Dövüşçüsü, Yılın Nakavtı,
// Yılın Dövüşü, Yükselen Yıldız). Oyuncu her kategoride rakip adaylarla yarışır; ödüller vitrine ve yolculuğa girer.
import { L, LOC } from '../i18n';
import { currentOrg } from './character';
import { ORGS } from './data';
import { activeSport } from './boxing';
import { chance, clamp, pick, shuffle } from './rng';
import type { GameState } from './types';

export type AwardCat = 'dovuscu' | 'nakavt' | 'dovus' | 'yildiz' | 'raunt';

export interface AwardResult {
  kat: AwardCat;
  adaylar: string[];
  kazanan: string;
  oyuncu: boolean;
  /** Oyuncunun aday olduğu maç ya da gerekçe */
  not?: string;
}

export interface AwardShow {
  yil: number;
  yas: number;
  sonuclar: AwardResult[];
  acilan: number;
  /** Ödüllü tören sonrası sponsor bonusu alındı mı */
  sponsor?: boolean;
}

const boks = () => activeSport() === 'boks';
export const AWARD_NAMES: Record<AwardCat, () => string> = {
  dovuscu: () => (boks() ? L("Yılın Boksörü") : L("Yılın Dövüşçüsü")),
  nakavt: () => L("Yılın Nakavtı"),
  dovus: () => (boks() ? L("Yılın Maçı") : L("Yılın Dövüşü")),
  yildiz: () => L("Yükselen Yıldız"),
  raunt: () => L("Yılın Raundu"),
};

const yearOf = (s: GameState) => Math.floor(s.hafta / 52);

/** Yeni yıla girildiyse tören hazırlanır (amatörde ya da yılda 2'den az profesyonel maçta tören yok). */
export function awardsDue(s: GameState) {
  if (s.phase === 'emeklilik') return false;
  if (s.odulYil == null) {
    s.odulYil = yearOf(s);
    return false;
  }
  return yearOf(s) > s.odulYil;
}

export function prepareAwards(s: GameState): boolean {
  const yil = s.odulYil ?? 0;
  s.odulYil = yearOf(s);
  const yas = s.fighter.baslangicYasi + yil;
  const fights = s.gecmis.filter((h) => h.yas === yas && h.org !== 'amator');
  if (fights.length < 2) return false;
  const FALLBACK = ['Rafael Costa', 'Ivan Petrov', 'Lucas Moreau', 'Max Weber', 'Darragh Keane', 'Tomasz Nowak', 'Kenji Mori', 'Omar Haddad'];
  const npcs = [...new Set(shuffle([...(s.bolum?.liste ?? []).map((o) => `${o.ad} ${o.soyad}`), ...(s.p4p?.liste ?? []).map((o) => `${o.ad} ${o.soyad}`)]))];
  shuffle(FALLBACK).forEach((n) => npcs.length < 12 && !npcs.includes(n) && npcs.push(n));
  const me = `${s.fighter.ad} ${s.fighter.soyad}`;
  let ni = 0;
  const others = (n: number) => {
    const out: string[] = [];
    while (out.length < n) out.push(npcs[ni++ % Math.max(1, npcs.length)] ?? L("Bilinmeyen dövüşçü"));
    return [...new Set(out)];
  };
  const wins = fights.filter((h) => h.sonuc === 'G');
  const losses = fights.filter((h) => h.sonuc === 'M').length;
  const kos = wins.filter((h) => h.yontem === 'KO' || h.yontem === 'TKO');
  const big = ['buyuk', 'ufc'].includes(ORGS[currentOrg(s)].stage) ? 1 : 0.6;
  const res: AwardResult[] = [];
  const cat = (kat: AwardCat, aday: boolean, p: number, not?: string) => {
    const pool = others(3);
    const kazanirMi = aday && chance(clamp(p, 0, 0.9));
    const adaylar = shuffle(aday ? [me, ...pool.slice(0, 3)] : pool.slice(0, 3));
    res.push({ kat, adaylar, kazanan: kazanirMi ? me : pick(adaylar.filter((x) => x !== me)), oyuncu: kazanirMi, not: aday ? not : undefined });
  };
  const skor = wins.length * 10 + kos.length * 4 - losses * 12 + (s.sampiyon ? 15 : 0);
  cat('dovuscu', wins.length >= 3 && losses === 0, (skor / 120) * big, L("{0} galibiyet, {1} mağlubiyet", [wins.length, losses]));
  const ko = kos.find((h) => h.raunt === 1) ?? kos[0];
  cat('nakavt', !!ko, (0.1 + kos.length * 0.05) * big, ko ? L("{0} karşısında, {1}. raunt", [ko.rakip, ko.raunt]) : undefined);
  const war = fights.find((h) => h.sonuc === 'G' && h.raunt >= 3 && !(h.yontem === 'KO' || h.yontem === 'TKO')) ?? fights.find((h) => h.raunt >= 3);
  cat('dovus', !!war, 0.1 * big, war ? L("{0} ile savaş", [war.rakip]) : undefined);
  // Boks gecesine özel: Yılın Raundu (geç rauntta gelen nakavt ya da uzun bir savaşın en sert raundu)
  if (s.spor === 'boks') {
    const r = kos.find((h) => h.raunt >= 5) ?? fights.find((h) => h.raunt >= 8);
    cat('raunt', !!r, 0.18 * big, r ? L("{0} maçı, {1}. raunt", [r.rakip, r.raunt]) : undefined);
  }
  cat('yildiz', yas <= 27 && wins.length >= 2 && s.gecmis.filter((h) => h.org !== 'amator').length <= 12, 0.45, L("{0} yaşında yükselen isim", [yas]));
  s.odulToren = { yil: yil + 1, yas, sonuclar: res, acilan: 0 };
  return true;
}

/** Sıradaki zarfı aç. Oyuncu kazandıysa ödül anında verilir. */
export function openEnvelope(s: GameState) {
  const t = s.odulToren;
  if (!t || t.acilan >= t.sonuclar.length) return;
  const r = t.sonuclar[t.acilan];
  t.acilan++;
  if (r.oyuncu) {
    const para = { amator: 500, bolgesel: 5_000, buyuk: 25_000, ufc: 75_000 }[s.stage] * (r.kat === 'dovuscu' ? 2 : 1);
    s.para += para;
    s.populerlik = clamp(s.populerlik + (r.kat === 'dovuscu' ? 4 : 2), 0, 100);
    s.oduller = [...(s.oduller ?? []), { kat: r.kat, yas: t.yas, yil: t.yil, not: r.not, para }];
    s.haberler.unshift(L("🏅 {0} ödülünü {1} kazandı! Ödül: ${2}", [AWARD_NAMES[r.kat](), s.fighter.soyad, para.toLocaleString(LOC)]));
  }
}

/** Bu törende kazanılan toplam ödül parası. */
export const ceremonyPrize = (s: GameState) => {
  const t = s.odulToren;
  if (!t) return 0;
  return (s.oduller ?? []).filter((o) => o.yil === t.yil && o.yas === t.yas).reduce((a, o) => a + (o.para ?? 0), 0);
};
/** Ödüllü: tören sonrası sponsor sahneye çıkar, bu gecenin ödül parası bir kez daha (tören başına bir kez). */
export const canAfterParty = (s: GameState) => !!s.odulToren && !s.odulToren.sponsor && s.odulToren.acilan >= s.odulToren.sonuclar.length && ceremonyPrize(s) > 0;
export function claimAfterParty(s: GameState) {
  if (!canAfterParty(s)) return 0;
  const n = ceremonyPrize(s);
  s.para += n;
  s.odulToren!.sponsor = true;
  s.haberler.unshift(L("🥂 Ödül gecesi sonrası sponsor sahneye çıktı: +${0}", [n.toLocaleString(LOC)]));
  return n;
}

export function closeAwards(s: GameState) {
  s.odulToren = undefined;
  s.phase = 'hub';
}

export const awardCount = (s: GameState) => (s.oduller ?? []).length;

// ---------- Sezon sonu özeti ----------

/** Biten sezonun (yaşın) profesyonel karnesi. */
export function seasonRecord(s: GameState, yas: number) {
  const f = s.gecmis.filter((h) => h.yas === yas && h.org !== 'amator');
  return { g: f.filter((h) => h.sonuc === 'G').length, m: f.filter((h) => h.sonuc === 'M').length, b: f.filter((h) => h.sonuc === 'B').length, ko: f.filter((h) => h.sonuc === 'G' && (h.yontem === 'KO' || h.yontem === 'TKO' || h.yontem === 'SUB')).length };
}

export type SeasonPlan = 'koru' | 'tirman' | 'siklet' | 'super';

/** Gelecek sezon hedefi: kemeri koru / sıralamada tırman motivasyon verir, süper maç popülerlik getirir. */
export function chooseSeasonPlan(s: GameState, p: SeasonPlan): string {
  if (s.sezonHedefi?.yil === s.odulYil) return L("Bu sezonun hedefi zaten belirlendi.");
  s.sezonHedefi = { yil: s.odulYil ?? 0, plan: p };
  if (p === 'koru' || p === 'tirman') {
    s.motivasyon = clamp(s.motivasyon + 1, -2, 2);
    return p === 'koru' ? L("Hedef: kemeri korumak. Motivasyon +1, bir sonraki kamp daha verimli.") : L("Hedef: zirveye tırmanmak. Motivasyon +1, bir sonraki kamp daha verimli.");
  }
  if (p === 'super') {
    s.populerlik = clamp(s.populerlik + 3, 0, 100);
    return L("Süper maç çağrın gündem oldu. Popülerlik +3.");
  }
  return L("Hedef: üst sıklet. Sıklet değişimini Antrenman bölümünden yapabilirsin.");
}

export function seasonCoachNote(s: GameState, r: { g: number; m: number }) {
  if (s.sampiyon && r.m === 0) return L("“Harika bir sezondu. Ama şampiyon olmak kolay, şampiyon kalmak zordur. Şimdi dinlenme zamanı, sonra yeni hedefler.”");
  if (r.g > r.m) return L("“İyi bir sezon geçirdik. Doğru yoldayız; gelecek yıl daha büyük maçlar istiyorum.”");
  if (r.g === r.m) return L("“İnişli çıkışlı bir yıl. Kampları ciddiye alırsak gelecek sezon farklı olur.”");
  return L("“Zor bir sezondu. Ama her büyük dövüşçü dipten döndü. Baştan başlıyoruz.”");
}
