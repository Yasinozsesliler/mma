// Kamp ekranındaki iki yönetim alanı:
// 1) Toparlanma ve sağlık merkezi: her kamp haftası bir yöntem (dinlenme, fizyoterapi, buz banyosu, masaj).
// 2) Kilo düşme yöntemi: kamp boyunca nasıl kilo verileceği; tartı yükünü, enerjiyi ve kafes etkilerini belirler.
import { L } from '../i18n';
import { INTENSITY } from './camp';
import { facilityGrowth, facilityRisk } from './campBiz';
import { siteById } from './gyms';
import { clamp } from './rng';
import { injuryMultiplier } from './shop';
import { STAT_LABELS, type GameState, type Injury, type StatKey, type WeightCut } from './types';
import { planEffect, weekPlan } from './weekPlan';

// ---------- Toparlanma ----------

export type CareId = 'dinlenme' | 'fizyo' | 'buz' | 'masaj';

export const CARE: Record<CareId, { ad: () => string; maddeler: () => string[]; icon: string; fiyat: number; yorgunluk: number; saglik: number; sure: () => string }> = {
  dinlenme: { ad: () => L("TAM DİNLENME GÜNÜ"), maddeler: () => [L("Yüksek toparlanma"), L("Sıfır risk"), L("Antrenman cezası"), L("Ücretsiz")], icon: 'bed', fiyat: 0, yorgunluk: 22, saglik: 5, sure: () => L("1 gün") },
  fizyo: { ad: () => L("FİZYOTERAPİ"), maddeler: () => [L("Sakatlığa odaklı"), L("Orta toparlanma"), L("Sakatlığı hafifletir")], icon: 'medical-bag', fiyat: 2, yorgunluk: 6, saglik: 3, sure: () => L("4 saat") },
  buz: { ad: () => L("BUZ BANYOSU VE KRİYOTERAPİ"), maddeler: () => [L("Genel yorgunluğa odaklı"), L("Hızlı toparlanma"), L("Geçici kondisyon düşüşü")], icon: 'snowflake-thermometer', fiyat: 1.5, yorgunluk: 18, saglik: 2, sure: () => L("2 saat") },
  masaj: { ad: () => L("SPOR MASAJI"), maddeler: () => [L("Kas gevşetme"), L("Düşük toparlanma"), L("Ucuz")], icon: 'hand-heart', fiyat: 0.8, yorgunluk: 10, saglik: 1, sure: () => L("1 saat") },
};
export const CARE_IDS = Object.keys(CARE) as CareId[];

const BASE: Record<GameState['stage'], number> = { amator: 150, bolgesel: 400, buyuk: 1500, ufc: 5000 };
export const careCost = (s: GameState, id: CareId) => Math.round((BASE[s.stage] * CARE[id].fiyat) / 50) * 50;

/** İçinde bulunulan kamp haftası (takvim + kamp). */
export const campWeek = (s: GameState) => {
  const k = s.pending.kamp!;
  return (k.takvimIdx ?? 0) + (k.kampIdx ?? 0);
};
export const careUsedThisWeek = (s: GameState) => s.pending.kamp?.bakim?.hafta === campWeek(s);

/** Fizyoterapinin hedefi: en ağır sakatlık. */
export const worstInjury = (s: GameState): Injury | undefined => [...s.sakatliklar].sort((a, b) => b.ceza - a.ceza)[0];
export const injuryPct = (i: Injury) => Math.min(95, i.ceza * 5);

/** Toparlanma uygular; sonuç cümlesi döner. */
export function doCare(s: GameState, id: CareId): string {
  const k = s.pending.kamp;
  if (!k) return '';
  if (careUsedThisWeek(s)) return L("Bu hafta zaten bir toparlanma yaptın.");
  const c = careCost(s, id);
  if (s.para < c) return L("Paran yetmiyor.");
  s.para -= c;
  const d = CARE[id];
  s.yorgunluk = clamp((s.yorgunluk ?? 0) - d.yorgunluk, 0, 100);
  s.saglik = clamp(s.saglik + d.saglik, 0, 100);
  const b = k.bakim ?? { hafta: -1, dinlenme: 0, fizyo: 0, buz: 0, masaj: 0 };
  b.hafta = campWeek(s);
  b[id] = (b[id] ?? 0) + 1;
  k.bakim = b;
  if (id === 'fizyo') {
    const w = worstInjury(s);
    if (w) {
      const once = injuryPct(w);
      w.ceza = Math.max(1, w.ceza - 2);
      w.hafta = Math.max(1, w.hafta - 1);
      return L("Fizyoterapi: {0} %{1} → %{2}.", [w.ad, once, injuryPct(w)]);
    }
    return L("Fizyoterapi: sakatlık riski azaldı.");
  }
  return L("{0}: yorgunluk -{1}, sağlık +{2}.", [d.ad(), d.yorgunluk, d.saglik]);
}

/** Dinlenme günleri kamp gelişimini biraz düşürür (gün başına %5). */
export const careGrowth = (s: GameState) => (1 - (s.pending.kamp?.bakim?.dinlenme ?? 0) * 0.05) * facilityGrowth(s);
/** Fizyoterapi ve masaj kamp sonu sakatlık riskini düşürür. */
export const careRisk = (s: GameState) => {
  const b = s.pending.kamp?.bakim;
  return Math.max(0.45, (1 - (b?.fizyo ?? 0) * 0.12 - (b?.masaj ?? 0) * 0.05 - (b?.dinlenme ?? 0) * 0.08) * facilityRisk(s));
};

/** Kamp sonu sakatlık zarının yaklaşık olasılığı (ekranda gösterilen genel risk). */
export function generalInjuryRisk(s: GameState): number {
  const k = s.pending.kamp!;
  const yog = INTENSITY[k.intensity ?? 'orta'];
  const site = siteById(k.yer ?? 'salon');
  const r = yog.risk * (1.3 - s.saglik / 200) * injuryMultiplier(s) * site.risk * planEffect(weekPlan(k)).risk * careRisk(s) * (1 + (s.yorgunluk ?? 0) / 150) * (s.sakatliklar.length ? 1.25 : 1);
  return Math.round(clamp(r * 220, 3, 95));
}

/** Sakatlığın kafesteki etkisi (ekranda: “Rotator kaf zorlanması · Vuruş gücü -5”). */
export const injuryEffect = (i: Injury) => `${STAT_LABELS[i.stat]} -${i.ceza}`;

export function careNote(s: GameState): string {
  const w = worstInjury(s);
  const y = s.yorgunluk ?? 0;
  const risk = generalInjuryRisk(s);
  if (w && w.ceza >= 4) return L("“{0} kötü görünüyor. Bu hafta idmanı hafifletmezsek maçta o bölgeyi kullanamazsın. Fizyoterapiyi seçmelisin.”", [w.ad]);
  if (y >= 45) return L("“Vücudun bitik. Buz banyosu ya da tam dinlenme, yoksa kampın kalanı çöpe gider.”");
  if (risk >= 50) return L("“Bu tempoda sakatlık kapıda. Bir masaj seansı ve hafif bir gün iyi gelir.”");
  return L("“Vücudun iyi durumda. Küçük bir masajla kasları açık tut, gerisi idman.”");
}

// ---------- Kilo düşme yöntemi ----------

export const CUT_METHODS: Record<WeightCut, { ad: () => string; alt: () => string; icon: string; renk: string; risk: () => string; riskRenk: string; tartiYuku: number; enerji: number; saglik: number; mods: Partial<Record<StatKey, number>>; hidrasyon: number }> = {
  kademeli: { ad: () => L("DENGELİ DİYET VE EGZERSİZ"), alt: () => L("Aktif, orta tempo"), icon: 'food-apple', renk: '#5ccf8a', risk: () => L("DÜŞÜK"), riskRenk: '#5ccf8a', tartiYuku: -0.8, enerji: 100, saglik: 0, mods: { kondisyon: 1 }, hidrasyon: 92 },
  normal: { ad: () => L("AGRESİF KALORİ AÇIĞI"), alt: () => L("Daha riskli, daha hızlı kesim"), icon: 'fire', renk: '#f08a4b', risk: () => L("ORTA"), riskRenk: '#f0b44b', tartiYuku: -1.2, enerji: 94, saglik: -2, mods: { hiz: 1, kondisyon: -1 }, hidrasyon: 80 },
  sert: { ad: () => L("SAUNA VE DEHİDRASYON"), alt: () => L("Kritik evre, çok yüksek risk"), icon: 'hot-tub', renk: '#ff5a5a', risk: () => L("AŞIRI SUSUZLUK"), riskRenk: '#ff5a5a', tartiYuku: -1.8, enerji: 78, saglik: -4, mods: { vurus: 2, gures: 1, kondisyon: -3, cene: -2 }, hidrasyon: 64 },
};
export const CUT_IDS: WeightCut[] = ['kademeli', 'normal', 'sert'];

export function setCutMethod(s: GameState, m: WeightCut) {
  const k = s.pending.kamp;
  if (k && !k.kesim) k.kilo = m;
}

/** Kilo eğrisi: kamp başı yürüyüş kilosu, haftalık ideal ve gerçek değer. */
export function weightTrack(s: GameState, limit: number) {
  const k = s.pending.kamp!;
  const total = k.macHafta ?? k.hafta;
  const cur = campWeek(s);
  const start = Math.round(limit * 1.09 * 10) / 10;
  const target = limit * 1.02;
  const m = k.kilo ?? 'normal';
  // Yöntem ne kadar sertse kamp boyunca o kadar az, son haftada o kadar çok verilir
  const hiz = m === 'kademeli' ? 1 : m === 'normal' ? 1.15 : 0.6;
  const ideal = (w: number) => start - (start - target) * Math.min(1, w / Math.max(1, total));
  const actual = (w: number) => start - (start - target) * Math.min(1, (w / Math.max(1, total)) * hiz);
  return { total, cur, start, target, ideal, actual, now: Math.round(actual(cur) * 10) / 10 };
}

export function hydration(s: GameState) {
  const k = s.pending.kamp!;
  const m = CUT_METHODS[k.kilo ?? 'normal'];
  const left = (k.macHafta ?? k.hafta) - campWeek(s);
  return Math.round(clamp(m.hidrasyon - (left <= 1 && k.kilo === 'sert' ? 12 : 0) - (s.yorgunluk ?? 0) * 0.1, 30, 99));
}

export function cutNote(s: GameState): string {
  const m = s.pending.kamp?.kilo ?? 'normal';
  if (m === 'sert') return L("“Kafeste iri olursun ama suyu fazla kesersen tartıda bayılırsın. Saunayı abartma.”");
  if (m === 'normal') return L("“İyi gidiyorsun. Disiplini bırakma, ama suyu takip et. Tartıdan önce saunaya fazla yüklenme.”");
  return L("“Böyle devam. Yavaş ama sağlam; tartıya taze çıkarsın.”");
}
