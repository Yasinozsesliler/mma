// Ekonomi: yükseltilebilir işletmeler (haftalık gelir) ve dalgalanan yatırımlar.
// Bilinçli olarak character.ts'i içe aktarmaz; advanceWeeks buradan beslenir.
import { L, LOC } from '../i18n';
import { gymTick } from './academy';
import { chance, clamp, noise, pick } from './rng';
import { nightTick } from './nightlifeCore';
import { petTick, weeklyPetCost } from './pets';
import { weeklyStaffCost } from './staff';
import type { GameState } from './types';

const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

export interface BusinessDef {
  id: string;
  ad: string;
  aciklama: string;
  ikon: string;
  fiyat: number;
  haftalik: number; // 1. seviyede haftalık net gelir
  populerlikEtkisi: boolean; // true: gelir popülerlikle artar
  seviyeAdlari: string[];
}

export const BUSINESSES: BusinessDef[] = [
  { id: 'doner', ad: L("Döner Dükkânı"), aciklama: L("Memleketinde küçük bir dükkân. Adın tabelada."), ikon: 'food-drumstick', fiyat: 8000, haftalik: 180, populerlikEtkisi: false, seviyeAdlari: ['Tezgâh', L("Dükkân"), L("Salonlu dükkân"), L("Şube"), L("Zincir")] },
  { id: 'kafe', ad: L("Dövüşçü Kafesi"), aciklama: L("Duvarlarda eldivenlerin, ekranda maçlar."), ikon: 'coffee', fiyat: 35000, haftalik: 650, populerlikEtkisi: true, seviyeAdlari: [L("Köşe kafe"), L("Kafe"), L("Kafe & bar"), L("Konsept mekân"), L("Franchise")] },
  { id: 'supplement', ad: L("Supplement Markası"), aciklama: L("Protein tozu ve enerji içeceği. Yüzün kutularda."), ikon: 'bottle-tonic-plus', fiyat: 90000, haftalik: 1500, populerlikEtkisi: true, seviyeAdlari: [L("Online satış"), L("Market rafları"), L("Ulusal dağıtım"), L("İhracat"), L("Global marka")] },
  { id: 'akademi', ad: L("Dövüş Akademisi"), aciklama: L("Senin adını taşıyan salon. Öğrenciler ve prestij."), ikon: 'domain', fiyat: 150000, haftalik: 2200, populerlikEtkisi: true, seviyeAdlari: [L("Tek salon"), L("İki şube"), L("Şehir zinciri"), L("Ulusal ağ"), L("Dünya akademisi")] },
  { id: 'giyim', ad: L("Giyim Markası"), aciklama: L("Tişört, şort, eşofman. Taraftarlar senin logonu giyer."), ikon: 'tshirt-crew', fiyat: 60000, haftalik: 900, populerlikEtkisi: true, seviyeAdlari: [L("Online mağaza"), L("Butik"), L("AVM mağazası"), L("Ülke çapı"), L("Uluslararası")] },
  { id: 'galeri', ad: L("Oto Galeri"), aciklama: L("Lüks ikinci el araçlar. Ünlüler senden alır."), ikon: 'car-estate', fiyat: 250000, haftalik: 3000, populerlikEtkisi: false, seviyeAdlari: [L("Küçük galeri"), L("Galeri"), L("Plaza"), L("Bayilik"), L("Otomotiv grubu")] },
  { id: 'restoran', ad: L("Steakhouse Restoran"), aciklama: L("Dövüş gecelerinde dolup taşan bir et restoranı."), ikon: 'silverware-fork-knife', fiyat: 400000, haftalik: 4800, populerlikEtkisi: true, seviyeAdlari: [L("Tek restoran"), L("İkinci şube"), L("Şehir zinciri"), L("Ülke zinciri"), L("Uluslararası zincir")] },
  { id: 'podcast', ad: L("Podcast Stüdyosu"), aciklama: L("Haftada bir yayın, konuk dövüşçüler. Sponsorlar sıraya girer."), ikon: 'microphone-variant', fiyat: 120000, haftalik: 1700, populerlikEtkisi: true, seviyeAdlari: [L("Ev stüdyosu"), L("Profesyonel stüdyo"), L("Canlı yayın seti"), L("Medya şirketi"), L("Yayın ağı")] },
  { id: 'espor', ad: L("E-spor Takımı"), aciklama: L("Dövüş oyunlarında yarışan bir takım. Gençler seni oradan tanır."), ikon: 'controller-classic', fiyat: 320000, haftalik: 3800, populerlikEtkisi: true, seviyeAdlari: [L("Amatör kadro"), L("Profesyonel kadro"), L("Lig takımı"), L("Şampiyon kadro"), L("Global organizasyon")] },
  { id: 'otel', ad: L("Butik Otel"), aciklama: L("Sahilde bir otel. Yaz sezonunda para basar."), ikon: 'bed-king', fiyat: 1500000, haftalik: 16000, populerlikEtkisi: false, seviyeAdlari: [L("Butik otel"), L("Resort"), L("Otel zinciri"), L("Tatil köyü"), L("Otel imparatorluğu")] },
  { id: 'organizasyon', ad: L("Dövüş Organizasyonu"), aciklama: L("Kendi dövüş gecelerini düzenle. Bilet, yayın hakkı, sponsor: hepsi senin."), ikon: 'trophy', fiyat: 4000000, haftalik: 38000, populerlikEtkisi: true, seviyeAdlari: [L("Yerel gece"), L("Bölgesel lig"), L("Ulusal organizasyon"), L("Kıta organizasyonu"), L("Dünya organizasyonu")] },
];

export const MAX_LEVEL = 5;
const LEVEL_MULT = [1, 1.9, 2.9, 4.1, 5.5];

export const businessDef = (id: string) => BUSINESSES.find((b) => b.id === id);
export const upgradeCost = (b: BusinessDef, seviye: number) => Math.round((b.fiyat * (0.7 + seviye * 0.45)) / 100) * 100;

export function businessIncome(s: GameState, b: BusinessDef, seviye: number) {
  const popBoost = b.populerlikEtkisi ? 0.6 + s.populerlik / 60 : 1;
  return Math.round(b.haftalik * LEVEL_MULT[seviye - 1] * popBoost);
}

export function weeklyBusinessIncome(s: GameState) {
  return (s.isletmeler ?? []).reduce((a, x) => {
    const b = businessDef(x.id);
    return b ? a + businessIncome(s, b, x.seviye) : a;
  }, 0);
}

export function buyBusiness(s: GameState, id: string): string {
  const b = businessDef(id);
  if (!b) return L("İşletme bulunamadı.");
  if ((s.isletmeler ?? []).some((x) => x.id === id)) return L("Bu işletmeye zaten sahipsin.");
  if (s.para < b.fiyat) return L("Paran yetmiyor.");
  s.para -= b.fiyat;
  s.isletmeler = [...(s.isletmeler ?? []), { id, seviye: 1 }];
  s.haberler.unshift(L("🛍️ Yatırım: {0}, {1} açtı.", [s.fighter.soyad, b.ad]));
  return L("{0} artık senin! Haftalık yaklaşık {1} gelir.", [b.ad, $(businessIncome(s, b, 1))]);
}

export function upgradeBusiness(s: GameState, id: string): string {
  const b = businessDef(id);
  const own = (s.isletmeler ?? []).find((x) => x.id === id);
  if (!b || !own) return L("Önce işletmeyi satın almalısın.");
  if (own.seviye >= MAX_LEVEL) return L("Zaten en üst seviyede.");
  const cost = upgradeCost(b, own.seviye);
  if (s.para < cost) return L("Yükseltme {0}. Paran yetmiyor.", [$(cost)]);
  s.para -= cost;
  own.seviye++;
  s.haberler.unshift(L("🛍️ {0} büyüdü: {1}.", [b.ad, b.seviyeAdlari[own.seviye - 1]]));
  return L("{0} → {1}! Haftalık gelir {2}.", [b.ad, b.seviyeAdlari[own.seviye - 1], $(businessIncome(s, b, own.seviye))]);
}

// ---------- Yatırımlar ----------

export interface InvestDef {
  id: string;
  ad: string;
  aciklama: string;
  ikon: string;
  ortalama: number; // haftalık ortalama getiri
  oynaklik: number; // haftalık standart sapma
  risk: string;
}

export const INVESTMENTS: InvestDef[] = [
  { id: 'tahvil', ad: L("Devlet Tahvili"), aciklama: L("Sıkıcı ama güvenli. Kaybetmezsin, çok da kazanmazsın."), ikon: 'bank', ortalama: 0.0012, oynaklik: 0, risk: L("Düşük") },
  { id: 'doviz', ad: L("Döviz Hesabı"), aciklama: L("Paranı dolarda tut. Yavaş ama istikrarlı."), ikon: 'currency-usd', ortalama: 0.0016, oynaklik: 0.008, risk: L("Düşük") },
  { id: 'altin', ad: L("Altın"), aciklama: L("Kriz anlarında güvenli liman. Borsa düşerken çoğu zaman yükselir."), ikon: 'gold', ortalama: 0.0019, oynaklik: 0.014, risk: L("Düşük") },
  { id: 'gayrimenkul', ad: L("Gayrimenkul Fonu"), aciklama: L("Kira gelirleri ve yavaş değer artışı."), ikon: 'home-city', ortalama: 0.0022, oynaklik: 0.006, risk: L("Düşük") },
  { id: 'borsa', ad: L("Borsa Endeksi"), aciklama: L("Uzun vadede büyür, kısa vadede sallanır."), ikon: 'chart-line', ortalama: 0.0028, oynaklik: 0.025, risk: L("Orta") },
  { id: 'kulup', ad: L("Spor Kulübü Hissesi"), aciklama: L("Taraftarı bol bir kulübün hissesi. Kupa haftalarında uçar, kötü sezonda düşer."), ikon: 'soccer', ortalama: 0.003, oynaklik: 0.04, risk: L("Orta") },
  { id: 'teknoloji', ad: L("Teknoloji Hisseleri"), aciklama: L("Büyük kazanç potansiyeli, sert düşüşler."), ikon: 'chip', ortalama: 0.004, oynaklik: 0.05, risk: L("Yüksek") },
  { id: 'girisim', ad: L("Girişim Fonu"), aciklama: L("Yeni kurulan şirketlere ortak ol. Çoğu batar, biri her şeyi kurtarır."), ikon: 'rocket-launch', ortalama: 0.005, oynaklik: 0.07, risk: L("Yüksek") },
  { id: 'kripto', ad: L("Kripto Para"), aciklama: L("Bir gecede ikiye katlanır… ya da yarıya iner."), ikon: 'bitcoin', ortalama: 0.004, oynaklik: 0.12, risk: L("Çok yüksek") },
];

/** Piyasa olayları: haftada küçük bir olasılıkla bir araçta sert hareket. etki: o haftaki ek getiri. */
const MARKET_EVENTS: { id: string; etki: number; metin: string }[] = [
  { id: 'kripto', etki: 0.35, metin: L("Kripto paralarda çılgın yükseliş: büyük bir şirket ödeme olarak kabul etmeye başladı.") },
  { id: 'kripto', etki: -0.4, metin: L("Kripto piyasası çöktü: büyük bir borsa iflas etti.") },
  { id: 'teknoloji', etki: 0.18, metin: L("Teknoloji hisseleri rekor kırdı: yapay zekâ çılgınlığı sürüyor.") },
  { id: 'teknoloji', etki: -0.2, metin: L("Teknoloji hisselerinde sert düşüş: faiz artışı korkusu.") },
  { id: 'borsa', etki: 0.08, metin: L("Borsa güne coşkuyla başladı: ekonomik büyüme beklentinin üstünde.") },
  { id: 'borsa', etki: -0.12, metin: L("Borsada kara hafta: küresel resesyon endişesi.") },
  { id: 'altin', etki: 0.09, metin: L("Altın fiyatları zirvede: yatırımcılar güvenli limana kaçıyor.") },
  { id: 'altin', etki: -0.06, metin: L("Altında kâr satışı: fiyatlar geriledi.") },
  { id: 'doviz', etki: 0.07, metin: L("Dolar sert yükseldi: kur rekor seviyede.") },
  { id: 'gayrimenkul', etki: 0.05, metin: L("Konut fiyatları yükselişte: kira gelirleri arttı.") },
  { id: 'gayrimenkul', etki: -0.05, metin: L("Konut piyasası soğudu: satışlar yavaşladı.") },
  { id: 'kulup', etki: 0.22, metin: L("Kulüp kupayı kazandı: hisseler tavan yaptı.") },
  { id: 'kulup', etki: -0.18, metin: L("Kulüp küme düşme hattında: hisseler eridi.") },
  { id: 'girisim', etki: 0.6, metin: L("Fondaki bir girişim dev bir şirkete satıldı: fon değeri uçtu!") },
  { id: 'girisim', etki: -0.3, metin: L("Fondaki iki girişim battı: fon değer kaybetti.") },
];
const HISTORY = 26;

export const investDef = (id: string) => INVESTMENTS.find((i) => i.id === id);
export const investValue = (s: GameState, id: string) => (s.yatirimlar ?? []).find((x) => x.id === id)?.deger ?? 0;
export const portfolioValue = (s: GameState) => (s.yatirimlar ?? []).reduce((a, x) => a + x.deger, 0);

export function invest(s: GameState, id: string, tutar: number): string {
  const d = investDef(id);
  if (!d) return L("Yatırım bulunamadı.");
  if (tutar <= 0 || s.para < tutar) return L("Bakiye yetersiz.");
  s.para -= tutar;
  s.yatirimlar = s.yatirimlar ?? [];
  const cur = s.yatirimlar.find((x) => x.id === id);
  if (cur) {
    cur.deger += tutar;
    cur.anapara += tutar;
  } else s.yatirimlar.push({ id, deger: tutar, anapara: tutar });
  return L("{0} için {1} yatırdın.", [d.ad, $(tutar)]);
}

/** oran: çekilecek pay (0.5 = yarısı, 1 = tamamı) */
export function withdraw(s: GameState, id: string, oran = 1): string {
  const cur = (s.yatirimlar ?? []).find((x) => x.id === id);
  if (!cur) return L("Bu yatırımda paran yok.");
  const o = oran >= 1 || cur.deger * oran < 100 ? 1 : oran;
  const tutar = Math.round(cur.deger * o);
  const kar = Math.round((cur.deger - cur.anapara) * o);
  s.para += tutar;
  if (o >= 1) s.yatirimlar = s.yatirimlar!.filter((x) => x.id !== id);
  else {
    cur.deger -= tutar;
    cur.anapara = Math.round(cur.anapara * (1 - o));
  }
  return L("{0} çektin. {1}.", [$(tutar), kar >= 0 ? L("Kâr: +{0}", [$(kar)]) : L("Zarar: -{0}", [$(-kar)])]);
}

/** Bir aracın fiyat geçmişi (son 26 hafta). Hiç yoksa düz bir başlangıç çizgisi. */
export function priceHistory(s: GameState, id: string): number[] {
  return s.piyasa?.fiyat[id] ?? [100];
}
/** Son haftalık değişim (%) */
export function weeklyChange(s: GameState, id: string) {
  const h = priceHistory(s, id);
  if (h.length < 2) return 0;
  return ((h[h.length - 1] - h[h.length - 2]) / h[h.length - 2]) * 100;
}
/** Analist notu: gelecek hafta beklenen hareket (Şampiyon Paketi ayrıcalığı) */
export function analystNote(s: GameState): string | null {
  const n = s.piyasa?.sonraki;
  if (!n) return null;
  const d = investDef(n.id);
  if (!d) return null;
  return n.etki > 0 ? L("{0} için gelecek hafta güçlü yükseliş bekleniyor.", [d.ad]) : L("{0} için gelecek hafta sert düşüş riski var.", [d.ad]);
}

/** Piyasayı bir hafta ilerletir: her aracın fiyatı hareket eder, bazen bir haber patlar. Araç başına haftalık çarpanı döndürür. */
function marketWeek(s: GameState, notes: string[]): Record<string, number> {
  const p = (s.piyasa = s.piyasa ?? { fiyat: {} });
  const ev = p.sonraki;
  p.sonraki = undefined;
  let olay: (typeof MARKET_EVENTS)[number] | undefined;
  if (ev) olay = MARKET_EVENTS.find((e) => e.id === ev.id && e.etki === ev.etki);
  const borsaSok = olay?.id === 'borsa' || olay?.id === 'teknoloji' ? olay.etki : 0;
  const carpan: Record<string, number> = {};
  INVESTMENTS.forEach((d) => {
    let r = d.ortalama + noise(d.oynaklik);
    if (olay?.id === d.id) r += olay.etki;
    // altın, hisse düşüşlerinde güvenli liman olarak yükselir
    if (d.id === 'altin' && borsaSok < 0) r += -borsaSok * 0.3;
    r = Math.max(-0.9, r);
    carpan[d.id] = 1 + r;
    const h = p.fiyat[d.id] ?? [100];
    h.push(Math.max(1, Math.round(h[h.length - 1] * (1 + r) * 100) / 100));
    p.fiyat[d.id] = h.slice(-HISTORY);
  });
  if (olay) {
    p.haber = { id: olay.id, metin: olay.metin, hafta: s.hafta };
    if ((s.yatirimlar ?? []).some((y) => y.id === olay!.id)) notes.push(`📰 ${olay.metin}`);
  }
  // gelecek haftanın olayı önceden belirlenir (analist notu bunu görür)
  if (chance(0.14)) {
    const e = pick(MARKET_EVENTS);
    p.sonraki = { id: e.id, etki: e.etki };
  }
  return carpan;
}

/** Haftalar geçerken işletme geliri toplanır, yatırımlar dalgalanır. */
/** İşletme kârını katla (ödüllü reklam): 2 hafta boyunca işletme geliri ×2. 6 haftada bir. */
export const BIZ_BOOST_WEEKS = 2;
export const bizBoostActive = (s: GameState) => !!s.isKatla && s.hafta < s.isKatla.bitis;
export const canBizBoost = (s: GameState) => (s.isletmeler ?? []).length > 0 && !bizBoostActive(s) && (!s.isKatla || s.hafta - s.isKatla.son >= 6);
export function bizBoost(s: GameState) {
  if (!canBizBoost(s)) return;
  s.isKatla = { bitis: s.hafta + BIZ_BOOST_WEEKS, son: s.hafta };
}

export function economyTick(s: GameState, weeks: number): string[] {
  const notes: string[] = [];
  // advanceWeeks haftayı önce ilerletir: kampanya haftaları (bitis'ten önceki haftalar) ×2 sayılır
  const once = s.hafta - weeks;
  const katli = s.isKatla ? Math.max(0, Math.min(s.hafta, s.isKatla.bitis) - Math.max(once, s.isKatla.son)) : 0;
  const gelir = weeklyBusinessIncome(s) * (weeks + katli);
  if (gelir > 0) {
    s.para += gelir;
    notes.push(katli ? L("🏪 İşletme gelirleri (kâr kampanyası ×2): +{0}", [$(gelir)]) : L("🏪 İşletme gelirleri: +{0}", [$(gelir)]));
  }
  const kadro = weeklyStaffCost(s) * weeks;
  if (kadro > 0) {
    s.para -= kadro;
    notes.push(L("🧑‍⚕️ Kadro maaşları: -{0}", [$(kadro)]));
  }
  const bakim = weeklyPetCost(s) * weeks;
  if (bakim > 0) {
    s.para -= bakim;
    notes.push(L("🐾 Hayvan bakımı: -{0}", [$(bakim)]));
  }
  notes.push(...petTick(s, weeks, s.para < 0), ...nightTick(s, weeks));
  notes.push(...gymTick(s, weeks));
  for (let w = 0; w < Math.min(weeks, HISTORY); w++) {
    const c = marketWeek(s, notes);
    (s.yatirimlar ?? []).forEach((y) => {
      if (c[y.id]) y.deger = Math.max(0, y.deger * c[y.id]);
    });
  }
  (s.yatirimlar ?? []).forEach((y) => {
    y.deger = Math.round(y.deger);
  });
  // spor kulübü hissesi: 4 haftada bir temettü
  const kulup = (s.yatirimlar ?? []).find((y) => y.id === 'kulup');
  if (kulup && weeks > 0 && Math.floor(s.hafta / 4) !== Math.floor((s.hafta - weeks) / 4)) {
    const tem = Math.round(kulup.deger * 0.006);
    if (tem > 0) {
      s.para += tem;
      notes.push(L("⚽ Kulüp hissesi temettüsü: +{0}", [$(tem)]));
    }
  }
  if (weeks >= 4 && (s.yatirimlar ?? []).length) {
    const t = portfolioValue(s);
    const a = (s.yatirimlar ?? []).reduce((x, y) => x + y.anapara, 0);
    notes.push(L("📈 Portföy: {0} ({1}{2}%)", [$(t), t >= a ? '+' : '', (((t - a) / Math.max(1, a)) * 100).toFixed(1)]));
  }
  return notes;
}

export const pctChange = (deger: number, anapara: number) => clamp(((deger - anapara) / Math.max(1, anapara)) * 100, -100, 10000);
