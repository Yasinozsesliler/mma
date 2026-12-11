// Kariyer derinliği: neden dövüştüğün, menajer, kontrat maddeleri, branş hocaları, sparring havuzu, kamp bütçesi,
// sadakat ekseni, hayran kitlesinin yapısı, gazetecilerle ilişki, maç sonu analizi ve süper maç (şampiyon vs şampiyon).
// Kararlar kariyer masasından (KariyerMasasi.tsx) verilir; etkiler kamp başında, kontrat tekliflerinde ve maç sonunda işler.
import { L, LOC } from '../i18n';
import { addFollowers } from './fame';
import type { FightNote } from './fightNotes';
import { chance, clamp, pick } from './rng';
import type { FightState, GameState, Offer, Opponent, StatKey, Tactic } from './types';

export type Neden = 'para' | 'intikam' | 'aile' | 'sohret';
export type AjanId = 'yok' | 'yerel' | 'buyuk' | 'kurnaz';
export type MaddeId = 'rovans' | 'cikis' | 'ppv' | 'kazanBonus';
export type HocaId = 'gures' | 'boks' | 'jitsu' | 'thai';
export type SparId = 'yok' | 'vurucu' | 'guresci' | 'grappler' | 'ikiz';
export type ButceId = 'koc' | 'beslenme' | 'toparlanma';

export interface Analiz {
  iyi?: Tactic;
  kotu?: Tactic;
  odak: StatKey;
  satirlar: string[];
}
export interface DerinState {
  neden?: Neden;
  ajan?: AjanId;
  hocalar?: HocaId[];
  spar?: SparId;
  /** Kamp bütçesinin dağılımı: 4 puan üç kaleme */
  butce?: Record<ButceId, number>;
  /** Sadık (+) … paralı asker (-), -100..100 */
  sadakat?: number;
  /** Hayran kitlesi payları (toplam 100) */
  hayran?: { yerel: number; dunya: number; sert: number };
  /** Gazetecilerle ilişki, -3..3 */
  basin?: Record<string, number>;
  analiz?: Analiz;
  /** Rövanş maddesiyle kaybedilen maçtan sonra sıradaki ücret +%20 */
  rovansBonus?: boolean;
  /** Süper maç: kabul edildi (sıradaki rakip), kazanılan sayısı, son teklif haftası */
  superMac?: boolean;
  superKazanilan?: number;
  superSon?: number;
  /** Menajerin gizlice kestiği toplam (kurnaz menajer) */
  ajanKesinti?: number;
  ajanFark?: boolean;
  /** Kendi podcast'in: bölüm sayısı, dinleyici, son bölüm haftası */
  podcast?: { bolum: number; dinleyici: number; son: number };
}

export const derin = (s: GameState): DerinState => (s.derin ??= {});
const STAGE_COST: Record<GameState['stage'], number> = { amator: 80, bolgesel: 500, buyuk: 2000, ufc: 7000 };
const money = (n: number) => '$' + Math.round(n).toLocaleString(LOC);

// ---------- Neden dövüşüyorsun ----------
export const NEDEN: Record<Neden, { ad: () => string; ikon: string; aciklama: () => string }> = {
  para: { ad: () => L("Para"), ikon: 'cash', aciklama: () => L("Ailen borç içinde. Her maç ücreti %8 fazla, ama kötü tekliflere de kolay kanarsın.") },
  intikam: { ad: () => L("İntikam"), ikon: 'sword-cross', aciklama: () => L("Seni yenen ve husumetli olduğun rakiplere karşı vuruş ve çene +1.") },
  aile: { ad: () => L("Aile"), ikon: 'home-heart', aciklama: () => L("Onlar için dövüşüyorsun: yenilgiler motivasyonunu kırmaz, her maçtan sonra sağlık +2.") },
  sohret: { ad: () => L("Şöhret"), ikon: 'star-shooting', aciklama: () => L("Ekranlar senin. Galibiyetlerde takipçi ve popülerlik daha hızlı artar.") },
};

// ---------- Menajer ----------
export const AJAN: Record<AjanId, { ad: () => string; komisyon: number; teklif: number; aciklama: () => string }> = {
  yok: { ad: () => L("Menajersiz"), komisyon: 0, teklif: 1, aciklama: () => L("Komisyon yok, ama teklifler de sıradan.") },
  yerel: { ad: () => L("Mahalle menajeri"), komisyon: 0.08, teklif: 1.07, aciklama: () => L("%8 komisyon, teklifler %7 daha iyi. Dürüst adam.") },
  buyuk: { ad: () => L("Büyük ajans"), komisyon: 0.15, teklif: 1.18, aciklama: () => L("%15 komisyon, teklifler %18 daha iyi ve unvan maçına daha hızlı yol.") },
  kurnaz: { ad: () => L("Parlak takımlı menajer"), komisyon: 0.06, teklif: 1.15, aciklama: () => L("%6 komisyon, teklifler %15 daha iyi. Fazla iyi görünüyor.") },
};
/** Kontrat tekliflerine menajer ve sadakat çarpanı. */
export function offerMultiplier(s: GameState, org: string, curOrg: string) {
  const d = s.derin;
  let m = AJAN[d?.ajan ?? 'yok'].teklif;
  const sad = d?.sadakat ?? 0;
  m *= org === curOrg ? 1 + Math.max(0, sad) / 1000 : 1 + Math.max(0, -sad) / 1000;
  return m;
}

// ---------- Kontrat maddeleri ----------
export const MADDE: Record<MaddeId, { ad: () => string; ucret: number; aciklama: () => string }> = {
  rovans: { ad: () => L("Rövanş hakkı"), ucret: -0.05, aciklama: () => L("Kaybedersen sıradaki maçın ücreti %20 fazla. Ücret -%5.") },
  cikis: { ad: () => L("Çıkış maddesi"), ucret: -0.05, aciklama: () => L("Başka organizasyona geçerken fesih cezası ödemezsin. Ücret -%5.") },
  ppv: { ad: () => L("PPV payı"), ucret: -0.1, aciklama: () => L("Ana maçlarda satıştan pay. Hype yüksekse çok kazandırır. Ücret -%10.") },
  kazanBonus: { ad: () => L("Galibiyet ağırlıklı"), ucret: -0.15, aciklama: () => L("Galibiyet bonusu iki katı, sabit ücret -%15.") },
};
export const MADDELER: MaddeId[] = ['rovans', 'cikis', 'ppv', 'kazanBonus'];

export function toggleClause(s: GameState, offerId: string, m: MaddeId) {
  const o = s.pending.teklifler?.find((x) => x.id === offerId);
  if (!o) return;
  const cur = o.maddeler ?? [];
  o.maddeler = cur.includes(m) ? cur.filter((x) => x !== m) : cur.length >= 2 ? cur : [...cur, m];
}
/** Seçili maddelerle ücret ve bonus (kabul ekranında gösterilir, kabulde uygulanır). */
export function clausedPay(o: Pick<Offer, 'ucret' | 'bonus' | 'maddeler'>) {
  const ms = o.maddeler ?? [];
  const f = 1 + ms.reduce((a, m) => a + MADDE[m].ucret, 0);
  return { ucret: Math.round((o.ucret * f) / 100) * 100, bonus: ms.includes('kazanBonus') ? o.bonus * 2 : o.bonus };
}
export const hasClause = (s: GameState, m: MaddeId) => !!s.contract?.maddeler?.includes(m);

// ---------- Branş hocaları, sparring havuzu, kamp bütçesi ----------
export const HOCA: Record<HocaId, { ad: () => string; stat: StatKey; ikon: string; stil: string[] }> = {
  gures: { ad: () => L("Güreş hocası"), stat: 'gures', ikon: 'arm-flex', stil: ['gures', 'sambo'] },
  boks: { ad: () => L("Boks hocası"), stat: 'vurus', ikon: 'boxing-glove', stil: ['boks', 'kickboks'] },
  jitsu: { ad: () => L("Jiu-jitsu hocası"), stat: 'yer', ikon: 'yoga', stil: ['bjj', 'judo'] },
  thai: { ad: () => L("Muay Thai hocası"), stat: 'hiz', ikon: 'karate', stil: ['muaythai', 'kickboks'] },
};
export const HOCALAR: HocaId[] = ['gures', 'boks', 'jitsu', 'thai'];
export const hocaUcret = (s: GameState) => STAGE_COST[s.stage];

export const SPAR: Record<SparId, { ad: () => string; aciklama: () => string; carpan: number }> = {
  yok: { ad: () => L("Salondakiler"), aciklama: () => L("Ücretsiz, sıradan sparring."), carpan: 0 },
  vurucu: { ad: () => L("Vurucu partner"), aciklama: () => L("Ayakta oyuna hazırlar: rakibin vuruşu -1."), carpan: 0.6 },
  guresci: { ad: () => L("Güreşçi partner"), aciklama: () => L("Dalışlara hazırlar: rakibin güreşi -1."), carpan: 0.6 },
  grappler: { ad: () => L("Grappler partner"), aciklama: () => L("Yerde boğulmazsın: rakibin yer oyunu -1."), carpan: 0.6 },
  ikiz: { ad: () => L("Rakibin ikizi"), aciklama: () => L("Rakibin stilini birebir taklit eden partner: rakibin en iyi özelliği -2."), carpan: 1.5 },
};
export const SPARLAR: SparId[] = ['yok', 'vurucu', 'guresci', 'grappler', 'ikiz'];
export const sparUcret = (s: GameState, id: SparId) => Math.round(STAGE_COST[s.stage] * SPAR[id].carpan);

export const BUTCE_AD: Record<ButceId, () => string> = { koc: () => L("Antrenman"), beslenme: () => L("Beslenme"), toparlanma: () => L("Toparlanma") };
export const BUTCELER: ButceId[] = ['koc', 'beslenme', 'toparlanma'];
const DEF_BUTCE: Record<ButceId, number> = { koc: 2, beslenme: 1, toparlanma: 1 };
export const butceOf = (s: GameState) => s.derin?.butce ?? DEF_BUTCE;
/** Bütçe kalemi +1 (toplam 4; en büyük diğer kalemden alır). */
export function shiftBudget(s: GameState, k: ButceId) {
  const b = { ...butceOf(s) };
  if (b[k] >= 4) return;
  const from = BUTCELER.filter((x) => x !== k && b[x] > 0).sort((a, c) => b[c] - b[a])[0];
  if (!from) return;
  b[from]--;
  b[k]++;
  derin(s).butce = b;
}

/** Bütçe kalemini n paya ayarlar (0-4); toplam 4 kalır: artarken en büyük kalemden alır, azalırken en küçüğe verir. */
export function setBudgetLevel(s: GameState, k: ButceId, n: number) {
  const b = { ...butceOf(s) };
  n = Math.max(0, Math.min(4, n));
  let guard = 0;
  while (b[k] !== n && guard++ < 8) {
    const others = BUTCELER.filter((x) => x !== k);
    if (b[k] < n) {
      const from = others.filter((x) => b[x] > 0).sort((a, c) => b[c] - b[a])[0];
      if (!from) break;
      b[from]--;
      b[k]++;
    } else {
      const to = others.sort((a, c) => b[a] - b[c])[0];
      b[to]++;
      b[k]--;
    }
  }
  derin(s).butce = b;
}
/** Bütçe kaleminin o anki etkisi (kartta gösterilir). */
export function budgetEffect(k: ButceId, n: number): { metin: string; yon: 1 | 0 | -1 } {
  if (k === 'koc') return n === 0 ? { metin: L("IQ -1"), yon: -1 } : n >= 3 ? { metin: L("IQ +1"), yon: 1 } : { metin: L("Standart"), yon: 0 };
  if (k === 'beslenme') return n === 0 ? { metin: L("Kondisyon -1"), yon: -1 } : n >= 2 ? { metin: L("Kondisyon +{0}", [n - 1]), yon: 1 } : { metin: L("Standart"), yon: 0 };
  return n >= 2 ? { metin: L("Sağlık +{0}", [(n - 1) * 3]), yon: 1 } : { metin: L("Standart"), yon: 0 };
}
export const BUTCE_IKON: Record<ButceId, string> = { koc: 'whistle', beslenme: 'food-apple', toparlanma: 'spa' };

export function toggleCoach(s: GameState, h: HocaId) {
  const d = derin(s);
  const cur = d.hocalar ?? [];
  d.hocalar = cur.includes(h) ? cur.filter((x) => x !== h) : cur.length >= 2 ? [cur[1], h] : [...cur, h];
}

const bestStat = (o: Opponent): StatKey => (['vurus', 'gures', 'yer', 'hiz', 'kondisyon'] as StatKey[]).sort((a, b) => o.stats[b] - o.stats[a])[0];
const beatBy = (s: GameState, o: Opponent) => s.gecmis.some((h) => h.rakipId === o.id && h.sonuc === 'M');

/** Kamp başında: hoca, sparring, bütçe, neden ve maç analizi etkileri; ücretler kesilir. */
export function depthCampMods(s: GameState, mods: Partial<Record<StatKey, number>>, oppMods: Partial<Record<StatKey, number>>) {
  const d = s.derin;
  if (!d) return;
  const add = (m: Partial<Record<StatKey, number>>, k: StatKey, v: number) => (m[k] = (m[k] ?? 0) + v);
  const opp = s.pending.rakip;
  let cost = 0;
  const hs = d.hocalar ?? [];
  hs.forEach((h) => add(mods, HOCA[h].stat, 2));
  // Sinerji: iki hoca birbirini tamamlıyorsa (ayakta + yerde) IQ +1
  if (hs.length === 2 && hs.some((h) => h === 'gures' || h === 'jitsu') && hs.some((h) => h === 'boks' || h === 'thai')) add(mods, 'iq', 1);
  cost += hs.length * hocaUcret(s);
  const sp = d.spar ?? 'yok';
  if (sp !== 'yok' && opp) {
    const key: StatKey = sp === 'vurucu' ? 'vurus' : sp === 'guresci' ? 'gures' : sp === 'grappler' ? 'yer' : bestStat(opp);
    add(oppMods, key, sp === 'ikiz' ? -2 : -1);
    cost += sparUcret(s, sp);
  }
  const b = butceOf(s);
  if (b.koc >= 3) add(mods, 'iq', 1);
  if (b.beslenme >= 2) add(mods, 'kondisyon', b.beslenme - 1);
  if (b.toparlanma >= 2) s.saglik = Math.min(100, s.saglik + (b.toparlanma - 1) * 3);
  if (b.koc === 0) add(mods, 'iq', -1);
  if (b.beslenme === 0) add(mods, 'kondisyon', -1);
  if (opp && d.neden === 'intikam' && (beatBy(s, opp) || opp.rivalry >= 1)) {
    add(mods, 'vurus', 1);
    add(mods, 'cene', 1);
  }
  if (cost > 0) {
    const paid = Math.min(cost, Math.max(0, s.para));
    s.para -= paid;
    if (paid < cost) {
      // Para yetmediyse hocalar ve partner bu kamp gelmez
      d.hocalar = [];
      d.spar = 'yok';
      s.haberler.unshift(L("💸 Kamp ekibinin ücretini ödeyemedin; hocalar ve sparring partneri bu kampa gelmedi."));
    } else s.haberler.unshift(L("🧾 Kamp ekibi: {0}", [money(cost)]));
  }
}

/** Maç günü: kampta geçen maçın analizine göre çalışıldıysa o özellik +1. */
export function analysisMod(s: GameState, mods: Partial<Record<StatKey, number>>) {
  const a = s.derin?.analiz;
  if (a && s.pending.kamp?.focus === a.odak) mods[a.odak] = (mods[a.odak] ?? 0) + 1;
}

export function depthNotes(s: GameState): FightNote[] {
  const d = s.derin;
  const out: FightNote[] = [];
  if (!d) return out;
  (d.hocalar ?? []).forEach((h) => out.push({ ikon: HOCA[h].ikon, metin: L("{0} kampta: +2", [HOCA[h].ad()]), yon: 1 }));
  if (d.spar && d.spar !== 'yok') out.push({ ikon: 'account-multiple', metin: SPAR[d.spar].aciklama(), yon: 1 });
  const opp = s.pending.rakip;
  if (opp && d.neden === 'intikam' && (beatBy(s, opp) || opp.rivalry >= 1)) out.push({ ikon: 'sword-cross', metin: L("İntikam maçı: vuruş ve çene +1"), yon: 1 });
  if (d.analiz && s.pending.kamp?.focus === d.analiz.odak) out.push({ ikon: 'chart-line', metin: L("Geçen maçın analizine göre çalıştın"), yon: 1 });
  return out;
}

// ---------- Sadakat ----------
export function depthOnSign(s: GameState, sameOrg: boolean, devam: boolean) {
  const d = derin(s);
  if (devam) return;
  d.sadakat = clamp((d.sadakat ?? 0) + (sameOrg ? 15 : -20), -100, 100);
  const h = hayranOf(s);
  if (sameOrg) h.yerel += 3;
  else h.dunya += 3;
  norm(h);
}
export function loyaltyLabel(v: number) {
  return v >= 40 ? L("Sadık savaşçı") : v >= 10 ? L("Kurumun adamı") : v <= -40 ? L("Paralı asker") : v <= -10 ? L("Fırsatçı") : L("Tarafsız");
}

// ---------- Hayran kitlesi ----------
function norm(h: { yerel: number; dunya: number; sert: number }) {
  const t = h.yerel + h.dunya + h.sert || 1;
  h.yerel = Math.round((h.yerel / t) * 100);
  h.dunya = Math.round((h.dunya / t) * 100);
  h.sert = 100 - h.yerel - h.dunya;
}
export const hayranOf = (s: GameState) => (derin(s).hayran ??= { yerel: 60, dunya: 20, sert: 20 });

// ---------- Basın ----------
export const GAZETECI: { id: string; ad: string; yayin: string }[] = [
  { id: 'arda', ad: 'Selim Arda', yayin: 'Kafes Gazetesi' },
  { id: 'nora', ad: 'Nora Vance', yayin: 'Cage Weekly' },
  { id: 'diego', ad: 'Diego Ramos', yayin: 'Lucha Press' },
];
export const basinOf = (s: GameState) => (derin(s).basin ??= { arda: 0, nora: 0, diego: 0 });

function headline(s: GameState, won: boolean, draw: boolean, opp: Opponent): string {
  const g = pick(GAZETECI);
  const r = basinOf(s)[g.id] ?? 0;
  const ad = s.fighter.lakap || s.fighter.soyad;
  let t: string;
  if (draw) t = r >= 0 ? L("\"{0} ve {1} birbirini çözemedi, rövanş şart.\"", [ad, opp.soyad]) : L("\"{0} kazanmak için gelmemişti sanki.\"", [ad]);
  else if (won) t = r >= 1 ? L("\"{0} yeni bir seviyede. Bu sıklette onu kim durduracak?\"", [ad]) : r <= -1 ? L("\"{0} kazandı ama {1} sakatlıkla girmişti zaten.\"", [ad, opp.soyad]) : L("\"{0} işini yaptı.\"", [ad]);
  else t = r >= 1 ? L("\"{0} kötü bir gece geçirdi, ama geri döner.\"", [ad]) : r <= -1 ? L("\"{0} balonu patladı.\"", [ad]) : L("\"{0} için zor gece.\"", [ad]);
  return L("📰 {0} ({1}): {2}", [g.ad, g.yayin, t]);
}
/** Gazetecilerle ilişkinin popülerliğe etkisi: ortalama ilişki. */
const basinAvg = (s: GameState) => {
  const b = basinOf(s);
  return (b.arda + b.nora + b.diego) / 3;
};

// ---------- Ücret ve maç sonu ----------
/** Maç ücretine menajer, neden, madde ve hayran etkileri. pro maçta ücret yazıldıktan sonra çağrılır. */
export function depthPurse(s: GameState, opp: Opponent, purse: number, won: boolean, anaMac: boolean, hype: number): string[] {
  const d = s.derin;
  if (!d) return [];
  const out: string[] = [];
  let ek = 0;
  if (d.neden === 'para') ek += purse * 0.08;
  if (d.rovansBonus) {
    ek += purse * 0.2;
    d.rovansBonus = false;
    out.push(L("🔁 Rövanş maddesi: ücret +%20"));
  }
  if (hasClause(s, 'ppv') && anaMac) {
    const pay = purse * 0.15 * Math.max(0.4, hype / 50) * (1 + hayranOf(s).sert / 100);
    ek += pay;
    out.push(L("📺 PPV maddesi: satıştan payın {0}", [money(pay)]));
  }
  if (opp.superMac) {
    ek += purse;
    out.push(L("⚔️ Süper maç ücreti: {0}", [money(purse)]));
  }
  const ajan = AJAN[d.ajan ?? 'yok'];
  const kom = (purse + ek) * ajan.komisyon;
  s.para += ek - kom;
  if (ek > 0 && d.neden === 'para') out.push(L("💰 Para için dövüşüyorsun: ücret +%8"));
  if (kom > 0) out.push(L("🤝 {0} komisyonu: -{1}", [ajan.ad(), money(kom)]));
  // Parlak takımlı menajer bazen gizlice keser; birikince ortaya çıkar.
  if (d.ajan === 'kurnaz' && chance(0.3)) {
    const cut = (purse + ek) * 0.1;
    s.para -= cut;
    d.ajanKesinti = (d.ajanKesinti ?? 0) + cut;
    if (d.ajanKesinti > purse * 1.2 && !d.ajanFark) {
      d.ajanFark = true;
      out.push(L("🕵️ Muhasebecin hesapları inceledi: menajerin bugüne kadar {0} çalmış! Kariyer masasından onu kovabilirsin.", [money(d.ajanKesinti)]));
    }
  }
  if (won && hayranOf(s).sert >= 35 && anaMac) out.push(L("🔥 Sert çekirdek hayranların salonu doldurdu."));
  return out;
}

/** Maç sonu: kas hafızası dışındaki bütün derinlik etkileri ve analiz. */
export function depthAfterFight(s: GameState, fs: FightState | undefined, opp: Opponent, won: boolean, draw: boolean, finish: boolean): string[] {
  const d = derin(s);
  const out: string[] = [];
  const pro = s.stage !== 'amator';
  // Neden
  if (d.neden === 'aile') {
    s.saglik = Math.min(100, s.saglik + 2);
    if (!won && !draw) s.motivasyon = Math.max(0, s.motivasyon);
  }
  if (d.neden === 'sohret' && won) {
    s.populerlik = Math.min(100, s.populerlik + 1);
    addFollowers(s, Math.round(200 + s.populerlik * 30));
  }
  // Rövanş maddesi
  if (!won && !draw && hasClause(s, 'rovans')) d.rovansBonus = true;
  // Süper maç
  if (opp.superMac) {
    d.superMac = false;
    if (won) {
      d.superKazanilan = (d.superKazanilan ?? 0) + 1;
      s.populerlik = Math.min(100, s.populerlik + 6);
      out.push(L("⚔️ İki organizasyonun en iyisi sensin! Süper maç zaferi kariyer sayfana altın harflerle yazıldı."));
    } else out.push(L("⚔️ Süper maçı kaybettin. Kemerin yerinde ama tartışma bitmedi."));
  }
  // Hayran kitlesi
  const h = hayranOf(s);
  if (opp.memleket) h.yerel += 6;
  else if (opp.sehir) h.dunya += 4;
  else h.yerel += 1;
  if (finish && won) h.sert += 4;
  else if (fs && fs.pHasar > 30 && fs.oHasar > 30) h.sert += 5;
  else if (!finish) h.sert = Math.max(5, h.sert - 1);
  norm(h);
  if (won && h.dunya >= 30) addFollowers(s, Math.round(h.dunya * 15));
  // Basın: manşet ve ilişkiye göre popülerlik
  if (pro) {
    out.push(headline(s, won, draw, opp));
    const a = basinAvg(s);
    if (a >= 1) s.populerlik = Math.min(100, s.populerlik + 1);
    else if (a <= -1 && !won) s.populerlik = Math.max(0, s.populerlik - 1);
  }
  // Maç sonu analizi
  if (fs) d.analiz = analyze(s, fs, won);
  return out;
}

const TAC_AD: Record<Tactic, () => string> = { baski: () => L("Baskı"), kontra: () => L("Kontra"), takedown: () => L("Takedown"), clinch: () => L("Clinch"), mesafe: () => L("Mesafe") };
const STAT_AD: Record<StatKey, () => string> = { vurus: () => L("Vuruş"), gures: () => L("Güreş"), yer: () => L("Yer"), kondisyon: () => L("Kondisyon"), cene: () => L("Çene"), hiz: () => L("Hız"), iq: () => L("IQ") };

/** Ne işe yaradı, ne yaramadı; bir sonraki kamp için odak önerisi. */
export function analyze(s: GameState, fs: FightState, won: boolean): Analiz {
  const tb = Object.entries(fs.taktikBasari ?? {}) as [Tactic, number][];
  tb.sort((a, b) => b[1] - a[1]);
  const iyi = tb.length && tb[0][1] > 0 ? tb[0][0] : undefined;
  const kotu = tb.length && tb[tb.length - 1][1] < 0 ? tb[tb.length - 1][0] : undefined;
  const satirlar: string[] = [];
  if (iyi) satirlar.push(L("✅ İşe yarayan: {0} ({1} başarılı an)", [TAC_AD[iyi](), tb[0][1]]));
  if (kotu) satirlar.push(L("❌ İşe yaramayan: {0} ({1})", [TAC_AD[kotu](), tb[tb.length - 1][1]]));
  if (fs.pKondisyon < 35) satirlar.push(L("🫁 Son rauntlarda nefesin bitti ({0}).", [Math.round(fs.pKondisyon)]));
  if ((fs.pBolge?.bacak ?? 0) >= 35) satirlar.push(L("🦵 Bacağına çok tekme yedin."));
  if (fs.pHasar >= 50) satirlar.push(L("🤕 Kafaya çok darbe aldın ({0} hasar).", [Math.round(fs.pHasar)]));
  if ((fs.okunma ?? 0) > 0.05) satirlar.push(L("🧠 Rakip tekrar eden taktiğini okudu. Daha çok karıştır."));
  if (fs.izHedef) satirlar.push(L("🎯 Rakip eski sakatlığını hedefledi."));
  // Öneri: en büyük zaaf
  let odak: StatKey;
  if (fs.pKondisyon < 35) odak = 'kondisyon';
  else if (kotu === 'takedown' || (fs.taktikBasari?.takedown ?? 0) < -1) odak = 'gures';
  else if (fs.pHasar >= 50) odak = 'cene';
  else if (kotu === 'baski' || kotu === 'kontra' || kotu === 'mesafe') odak = 'vurus';
  else if (kotu === 'clinch') odak = 'gures';
  else odak = won ? 'iq' : 'vurus';
  satirlar.push(L("📋 Köşenin önerisi: sıradaki kampta {0} odaklı çalış (odaklanırsan +1).", [STAT_AD[odak]()]));
  return { iyi, kotu, odak, satirlar };
}

// ---------- Olaylar ----------
type Params = Record<string, string | number>;
interface DepthEvent {
  kosul: (s: GameState) => boolean;
  agirlik: number;
  kur: (s: GameState) => { baslik: string; metin: string; secenekler: string[]; params: Params };
  uygula: (s: GameState, secim: number, p: Params) => string;
}
const NEDEN_SIRA: Neden[] = ['para', 'intikam', 'aile', 'sohret'];

const POD_KONUK = ['rakip', 'efsane', 'gazeteci', 'yalniz'] as const;
type PodKonuk = (typeof POD_KONUK)[number];
const podcastReady = (s: GameState) => !!s.derin?.podcast && s.hafta - (s.derin.podcast.son ?? -99) >= 6;

export const DEPTH_EVENTS: Record<string, DepthEvent> = {
  'dr:podcastAc': {
    kosul: (s) => s.stage !== 'amator' && !s.derin?.podcast && s.populerlik >= 30 && s.para >= STAGE_COST[s.stage] * 2,
    agirlik: 3,
    kur: (s) => ({
      baslik: L("🎙️ Kendi podcast'in"),
      metin: L("Bir yapımcı kapını çaldı: \"Herkes senin sesini dinlemek istiyor. Stüdyo, kamera, mikrofon hazır. Kurulum {0}, sonra her bölüm reklam geliri getirir.\"", [money(STAGE_COST[s.stage] * 2)]),
      secenekler: [L("Kayıt düğmesine bas"), L("Mikrofon bana göre değil")],
      params: { ucret: STAGE_COST[s.stage] * 2 },
    }),
    uygula: (s, i, p) => {
      if (i === 1) return L("Şimdilik kafeste konuşmayı tercih ettin.");
      s.para -= Number(p.ucret);
      derin(s).podcast = { bolum: 0, dinleyici: Math.round(500 + s.populerlik * 40), son: s.hafta - 6 };
      return L("Podcast'in yayında! İlk bölüm için konuk seçme zamanı yakında gelecek.");
    },
  },
  'dr:podcastBolum': {
    kosul: podcastReady,
    agirlik: 5,
    kur: (s) => {
      const pod = s.derin?.podcast ?? { bolum: 0, dinleyici: 0 };
      const rakip = s.rakipler?.[0];
      return {
        baslik: L("🎙️ Podcast · {0}. bölüm", [pod.bolum + 1]),
        metin: L("{0} dinleyici bekliyor. Bu bölümün konuğu kim olacak?", [pod.dinleyici.toLocaleString(LOC)]),
        secenekler: [
          rakip ? L("Ezeli rakibim {0}: canlı yayında yüzleşme", [rakip.soyad]) : L("Sıradaki rakibimi çağır: canlı yayında yüzleşme"),
          L("Emekli bir efsane: hikâyeler ve tavsiyeler"),
          L("Bir gazeteci: dürüst sohbet"),
          L("Tek başıma: herkese laf sokacağım"),
        ],
        params: { rakip: rakip?.soyad ?? '' },
      };
    },
    uygula: (s, i, p) => {
      const d = derin(s);
      const pod = (d.podcast ??= { bolum: 0, dinleyici: 500, son: s.hafta });
      pod.bolum++;
      pod.son = s.hafta;
      const k: PodKonuk = POD_KONUK[i] ?? 'yalniz';
      let buyume = 0.06;
      let metin = '';
      if (k === 'rakip') {
        buyume = chance(0.45) ? 0.35 : 0.12;
        s.populerlik = Math.min(100, s.populerlik + 2);
        if (s.rakipler?.[0]) s.rakipler[0].rivalry = Math.min(5, (s.rakipler[0].rivalry ?? 0) + 1);
        metin = buyume > 0.3 ? L("Yayın kontrolden çıktı, masalar devrildi! Bölüm her yerde: dinleyici patladı, husumet büyüdü.") : L("Gergin ama kontrollü bir yüzleşme. Husumet büyüdü.");
      } else if (k === 'efsane') {
        buyume = 0.1;
        s.motivasyon = Math.min(2, s.motivasyon + 1);
        metin = L("Efsane kariyerinin sırlarını anlattı. Dinleyiciler saygıyla dinledi, sen de motivasyon doldun (+1).");
      } else if (k === 'gazeteci') {
        buyume = 0.08;
        const g = pick(GAZETECI);
        const b = basinOf(s);
        b[g.id] = clamp((b[g.id] ?? 0) + 1, -3, 3);
        metin = L("{0} ile dürüst bir sohbet. Basınla ilişkin ısındı.", [g.ad]);
      } else {
        buyume = chance(0.55) ? 0.3 : -0.05;
        const h = hayranOf(s);
        h.sert += 4;
        norm(h);
        if (buyume > 0) s.populerlik = Math.min(100, s.populerlik + 1);
        else s.populerlik = Math.max(0, s.populerlik - 2);
        metin = buyume > 0 ? L("Herkese laf soktun, klipler viral oldu. Sert hayranların bayıldı.") : L("Laf sokarken çizgiyi aştın; sponsorlar ve basın rahatsız oldu.");
      }
      pod.dinleyici = Math.max(200, Math.round(pod.dinleyici * (1 + buyume)));
      const gelir = Math.round((pod.dinleyici * 0.6) / 50) * 50;
      s.para += gelir;
      addFollowers(s, Math.round(pod.dinleyici * 0.15));
      return L("{0} Bölüm geliri {1}, dinleyici {2}.", [metin, money(gelir), pod.dinleyici.toLocaleString(LOC)]);
    },
  },
  'dr:neden': {
    kosul: (s) => !s.derin?.neden && s.gecmis.length >= 1,
    agirlik: 50,
    kur: () => ({
      baslik: L("🔥 Neden dövüşüyorsun?"),
      metin: L("Gece yarısı, boş salonda tek başınasın. Bir gazeteci yarın aynı soruyu soracak: neden? Cevabın kariyerini şekillendirecek."),
      secenekler: NEDEN_SIRA.map((n) => `${NEDEN[n].ad()}: ${NEDEN[n].aciklama()}`),
      params: {},
    }),
    uygula: (s, i) => {
      const n = NEDEN_SIRA[i] ?? 'aile';
      derin(s).neden = n;
      return L("Cevabın belli: {0}. Bundan sonra her maç bunun için.", [NEDEN[n].ad()]);
    },
  },
  'dr:menajer': {
    kosul: (s) => s.stage !== 'amator' && (s.derin?.ajan ?? 'yok') === 'yok' && s.gecmis.length >= 3,
    agirlik: 6,
    kur: () => ({
      baslik: L("🤝 Menajerler kapıda"),
      metin: L("Profesyonel oldun ve telefonun susmuyor. Üç menajer seni temsil etmek istiyor."),
      secenekler: (['yerel', 'buyuk', 'kurnaz'] as AjanId[]).map((a) => `${AJAN[a].ad()}: ${AJAN[a].aciklama()}`).concat(L("Kendi işimi kendim hallederim")),
      params: {},
    }),
    uygula: (s, i) => {
      const a = (['yerel', 'buyuk', 'kurnaz', 'yok'] as AjanId[])[i] ?? 'yok';
      const d = derin(s);
      d.ajan = a;
      d.ajanKesinti = 0;
      d.ajanFark = false;
      return a === 'yok' ? L("Menajersiz devam. Komisyon yok, pazarlık senin.") : L("{0} ile anlaştın. Kariyer masasından değiştirebilirsin.", [AJAN[a].ad()]);
    },
  },
  'dr:gazeteci': {
    kosul: (s) => s.stage !== 'amator' && s.populerlik >= 15,
    agirlik: 3,
    kur: (s) => {
      const g = pick(GAZETECI);
      const r = basinOf(s)[g.id] ?? 0;
      return {
        baslik: L("🎙️ {0} röportaj istiyor", [g.ad]),
        metin: r < 0 ? L("{0} ({1}) geçen sefer seni yerden yere vurmuştu. Şimdi özel röportaj istiyor.", [g.ad, g.yayin]) : L("{0} ({1}) seninle özel bir röportaj yapmak istiyor. Bir saatini alır.", [g.ad, g.yayin]),
        secenekler: [L("Özel röportaj ver"), L("Kibarca reddet"), L("Kapıyı yüzüne kapat")],
        params: { g: g.id },
      };
    },
    uygula: (s, i, p) => {
      const b = basinOf(s);
      const id = String(p.g);
      const g = GAZETECI.find((x) => x.id === id) ?? GAZETECI[0];
      if (i === 0) {
        b[id] = clamp((b[id] ?? 0) + 1, -3, 3);
        s.populerlik = Math.min(100, s.populerlik + 1);
        return L("{0} ile güzel bir röportaj. Bundan sonra seni daha olumlu yazacak.", [g.ad]);
      }
      if (i === 1) return L("Reddettin. {0} biraz bozuldu ama anlayışla karşıladı.", [g.ad]);
      b[id] = clamp((b[id] ?? 0) - 2, -3, 3);
      const h = hayranOf(s);
      h.sert += 4;
      norm(h);
      return L("Kapıyı kapattın. {0} artık senin düşmanın, ama sert hayranların bayıldı.", [g.ad]);
    },
  },
  'dr:superMac': {
    kosul: (s) => !!s.sampiyon && (s.savunma ?? 0) >= 1 && (s.stage === 'ufc' || s.stage === 'buyuk') && !s.derin?.superMac && s.hafta - (s.derin?.superSon ?? -99) >= 40,
    agirlik: 4,
    kur: () => ({
      baslik: L("⚔️ Süper maç teklifi"),
      metin: L("Rakip organizasyonun şampiyonu meydan okudu: \"Gerçek şampiyon kim?\" İki promosyon ortak gece yapmaya hazır. Ücret iki katı, ama kaybedersen itibarın sarsılır."),
      secenekler: [L("Kabul et: şampiyon vs şampiyon"), L("Kemerimi savunmaya odaklanıyorum")],
      params: {},
    }),
    uygula: (s, i) => {
      const d = derin(s);
      d.superSon = s.hafta;
      if (i === 1) return L("Reddettin. Sosyal medyada \"korktu\" diyenler var.");
      d.superMac = true;
      return L("Anlaşma imzalandı! Sıradaki maçın süper maç: iki organizasyonun şampiyonu aynı kafeste.");
    },
  },
};

/** Süper maç kabul edildiyse sıradaki rakip öteki organizasyonun şampiyonu olur. */
export function superFightOpponent(s: GameState, base: Opponent): Opponent | null {
  if (!s.derin?.superMac) return null;
  const o = base;
  o.champion = true;
  o.superMac = true;
  o.rank = null;
  (['vurus', 'gures', 'yer', 'kondisyon', 'cene', 'hiz', 'iq'] as StatKey[]).forEach((k) => (o.stats[k] = Math.min(110, o.stats[k] + 4)));
  o.rekor = { g: Math.max(o.rekor.g, 18), m: Math.min(o.rekor.m, 2), b: 0 };
  o.etiket = L("⚔️ SÜPER MAÇ");
  o.riskMetni = L("Öteki organizasyonun şampiyonu. Ücret iki katı; kaybedersen kemerin gitmez ama tartışma büyür.");
  return o;
}

export function fireAgent(s: GameState) {
  const d = derin(s);
  d.ajan = 'yok';
  d.ajanKesinti = 0;
  d.ajanFark = false;
}
export function setAgent(s: GameState, a: AjanId) {
  const d = derin(s);
  d.ajan = a;
  d.ajanKesinti = 0;
  d.ajanFark = false;
}
export function setSpar(s: GameState, sp: SparId) {
  derin(s).spar = sp;
}
