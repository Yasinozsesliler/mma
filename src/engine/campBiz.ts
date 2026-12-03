// Kampın iş tarafı: antrenman tesisi kademesi (kalıcı yatırım), basın röportajı (kahraman / kötü adam itibarı)
// ve taraftar heyecanı.
import { L } from '../i18n';
import { addHype } from './hype';
import { clamp, pick } from './rng';
import { replyToPost } from './social';
import type { GameState, Stage } from './types';

// ---------- Antrenman tesisi ----------

export const FACILITIES = [
  { ad: () => L("Eski Usul Salon"), art: 'ev', gelisim: 0, risk: 0 },
  { ad: () => L("Modern Dövüş Salonu"), art: 'salon', gelisim: 0.04, risk: 0.05 },
  { ad: () => L("Performans Merkezi"), art: 'gym', gelisim: 0.08, risk: 0.1 },
  { ad: () => L("YOL Performans Enstitüsü"), art: 'elit', gelisim: 0.12, risk: 0.16 },
] as const;

const BASE_COST = [0, 20_000, 60_000, 150_000];
const STAGE_MULT: Record<Stage, number> = { amator: 0.2, bolgesel: 0.5, buyuk: 1, ufc: 1.5 };

export const facilityLevel = (s: GameState) => s.tesis ?? 0;
export const facilityCost = (s: GameState, lvl: number) => Math.round((BASE_COST[lvl] * STAGE_MULT[s.stage]) / 500) * 500;
export const facilityGrowth = (s: GameState) => 1 + FACILITIES[facilityLevel(s)].gelisim;
export const facilityRisk = (s: GameState) => 1 - FACILITIES[facilityLevel(s)].risk;

export function buyFacility(s: GameState): string {
  const lvl = facilityLevel(s);
  if (lvl >= FACILITIES.length - 1) return L("Tesisin zaten en üst seviyede.");
  const c = facilityCost(s, lvl + 1);
  if (s.para < c) return L("Paran yetmiyor.");
  s.para -= c;
  s.tesis = lvl + 1;
  const t = FACILITIES[lvl + 1];
  s.haberler.unshift(L("🏗️ Yeni tesis: {0}. Kamp gelişimi +%{1}, sakatlık riski -%{2}.", [t.ad(), Math.round(t.gelisim * 100), Math.round(t.risk * 100)]));
  return L("{0} açıldı!", [t.ad()]);
}

// ---------- İtibar ve basın ----------

/** İtibar: -100 (kötü adam) … +100 (kahraman). */
export const reputation = (s: GameState) => s.itibar ?? 0;

export type MediaId = 'face' | 'heel' | 'soguk';
/** Medya kimliği: basın ve sosyal medyadaki tepkilerden doğar. Kalabalığı ve PPV çarpanını değiştirir. */
export const mediaIdentity = (s: GameState): MediaId => (reputation(s) >= 25 ? 'face' : reputation(s) <= -25 ? 'heel' : 'soguk');
export const MEDIA_ID: Record<MediaId, { ad: () => string; not: () => string; ppv: number; renk: string }> = {
  face: { ad: () => L("KAHRAMAN (FACE)"), not: () => L("Kalabalık seninle. PPV çarpanı ×1,1"), ppv: 1.1, renk: '#4fc37a' },
  heel: { ad: () => L("KÖTÜ ADAM (HEEL)"), not: () => L("Salon seni yuhalıyor ama herkes izliyor. PPV çarpanı ×1,3"), ppv: 1.3, renk: '#ff5a5f' },
  soguk: { ad: () => L("SOĞUKKANLI"), not: () => L("Kalabalık seni etkilemiyor. PPV çarpanı ×1,0"), ppv: 1, renk: '#7fb8ff' },
};
export const reputationLabel = (v: number) => (v >= 40 ? L("KAHRAMAN") : v >= 10 ? L("SEVİLEN") : v <= -40 ? L("KÖTÜ ADAM") : v <= -10 ? L("SİVRİ DİLLİ") : L("NÖTR"));

export interface CampPressQ {
  soru: string;
  a: string;
  b: string;
}

function questions(s: GameState): CampPressQ[] {
  const o = s.pending.rakip!;
  const on = o.soyad;
  return [
    { soru: L("{0} seni yere indirmeye çalışacak. Nasıl başa çıkacaksın?", [on]), a: L("Oyununa saygım var, ama ben daha iyiyim."), b: L("İlk rauntta nakavt olacak.") },
    { soru: L("{0} seni 'kâğıttan kaplan' diye tanımladı. Cevabın?", [on]), a: L("Herkes konuşabilir. Cevabımı kafeste veririm."), b: L("Maçtan sonra o kâğıdı ona yediririm.") },
    { soru: L("Bu maç kariyerinin en büyüğü mü?"), a: L("Her maç önemli, ekibime ve taraftarıma teşekkür ederim."), b: L("Benim için ısınma turu. Asıl hedef kemer.") },
    { soru: L("Rakibinin kampından sakatlık haberleri geliyor. Ne düşünüyorsun?"), a: L("Umarım sağlıklıdır, en iyi haliyle yenmek istiyorum."), b: L("Bahane hazırlıyor. Korkuyor.") },
    { soru: L("Taraftarlarına ne söylemek istersin?"), a: L("Destekleriniz için sağ olun, gurur duyacaksınız."), b: L("Bilet alamayanlar üzülsün, tarih yazılacak.") },
  ];
}

export const campWeekIdx = (s: GameState) => (s.pending.kamp?.takvimIdx ?? 0) + (s.pending.kamp?.kampIdx ?? 0);

/** Bu haftanın basın sorusu (her hafta bir tane). */
export function currentPressQ(s: GameState): CampPressQ | null {
  const k = s.pending.kamp;
  if (!k || !s.pending.rakip) return null;
  const qs = questions(s);
  return qs[(campWeekIdx(s) + (s.gecmis.length % qs.length)) % qs.length];
}
export const pressAnsweredThisWeek = (s: GameState) => s.pending.kamp?.basinCevap?.hafta === campWeekIdx(s);

/** Cevap: A kahraman (+itibar, +popülerlik), B kötü adam (-itibar, daha çok hype ve takipçi ilgisi). */
export function answerCampPress(s: GameState, c: 'a' | 'b'): string {
  const k = s.pending.kamp;
  if (!k || pressAnsweredThisWeek(s)) return '';
  k.basinCevap = { hafta: campWeekIdx(s), secim: c };
  if (c === 'a') {
    s.itibar = clamp(reputation(s) + 6, -100, 100);
    s.populerlik = clamp(s.populerlik + 1, 0, 100);
    addHype(s, 2, L("Röportaj"));
    return pick([L("Saygılı cevabın beğenildi. İtibar +6, popülerlik +1."), L("Taraftarlar duruşunu sevdi. İtibar +6, popülerlik +1.")]);
  }
  s.itibar = clamp(reputation(s) - 6, -100, 100);
  addHype(s, 6, L("Röportaj"));
  const o = s.pending.rakip;
  if (o) o.rivalry = Math.min(3, o.rivalry + (o.rivalry < 1 ? 1 : 0));
  return pick([L("Sözlerin manşet oldu! Hype arttı, itibar -6."), L("Video viral oldu ama herkes seni sevmedi. Hype arttı, itibar -6.")]);
}

/** Taraftar heyecanı (0-100): büyük maçta hype, değilse popülerlik ve rekabetten. */
export function fanHype(s: GameState) {
  const k = s.pending.kamp;
  const o = s.pending.rakip;
  if (k?.hype != null) return Math.round(k.hype);
  return Math.round(clamp(15 + s.populerlik * 0.5 + (o?.rivalry ?? 0) * 8 + Math.abs(reputation(s)) * 0.15, 5, 95));
}
export const fanHypeLabel = (h: number) => (h >= 75 ? L("YÜKSEK HEYECAN") : h >= 45 ? L("ORTA HEYECAN") : L("DÜŞÜK HEYECAN"));

/** Rakibin paylaşımına cevap: saygı (+itibar), meydan okuma (-itibar, +hype), hype (+hype). */
export function replyRival(s: GameState, postId: string, tone: 'saygi' | 'sert' | 'espri'): string {
  const out = replyToPost(s, postId, tone);
  if (!out) return '';
  if (tone === 'saygi') s.itibar = clamp(reputation(s) + 3, -100, 100);
  if (tone === 'sert') {
    s.itibar = clamp(reputation(s) - 3, -100, 100);
    addHype(s, 4, L("Sosyal medya"));
  }
  if (tone === 'espri') addHype(s, 2, L("Sosyal medya"));
  return out;
}
