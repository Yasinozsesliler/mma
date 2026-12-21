import { tapeEdge } from './tape';
import { L, LOC } from '../i18n';
import { groundAllowed, legalTactic, SPORT_TACTICS, strikesAllowed } from './sportRules';
import { SUBMISSIONS } from './data';
import type { LiveRoundResult } from './liveFight';
import { exploited, habitEdge, HABITS, hasHabit, revealInFight } from './habits';
import { bestLevel, bestSpecial, pickTech, TECHNIQUES, techById, type TechDef } from './techniques';
import { CRITICAL_INTRO, evenLine, grappleGroundLine, groundLine, handFightLine, sportStrikeLine, TACTICS, tacticText, tdLine, tdLineGrapple } from './narration';
import { chance, clamp, fill, noise, pick, rand, randInt, weighted } from './rng';
import type {
  Background,
  CriticalKind,
  FightMods,
  FightResult,
  FightState,
  Method,
  Opponent,
  PlanKey,
  Stats,
  Tactic, Bolge } from './types';
import { STAT_KEYS, STAT_LABELS } from './types';

type Side = 'p' | 'o';
const other = (s: Side): Side => (s === 'p' ? 'o' : 'p');

/** Taktik üstünlük tablosu: ADV[benim][rakibin]. Antisimetrik. */
const ADV: Record<Tactic, Record<Tactic, number>> = {
  baski: { baski: 0, kontra: -0.11, takedown: -0.05, clinch: 0.02, mesafe: 0.11 },
  kontra: { baski: 0.11, kontra: 0, takedown: -0.09, clinch: -0.04, mesafe: -0.05 },
  takedown: { baski: 0.05, kontra: 0.09, takedown: 0, clinch: 0.02, mesafe: -0.11 },
  clinch: { baski: -0.02, kontra: 0.04, takedown: -0.02, clinch: 0, mesafe: -0.07 },
  mesafe: { baski: -0.11, kontra: 0.05, takedown: 0.11, clinch: 0.07, mesafe: 0 },
};

/** Rakibin taktiğine karşı en etkili taktik (maç sonu analizi). */
export function bestCounter(opp: Tactic): Tactic {
  return (Object.keys(ADV) as Tactic[]).reduce((a, b) => (ADV[b][opp] > ADV[a][opp] ? b : a));
}

/** Canlı akış: her raunt BEATS anda oynanır; anların etkisi BEAT_SCALE ile ölçeklenir. */
export const BEATS = 5;
const BEAT_SCALE = 3 / BEATS;
let SC = 1;

const DRAIN: Record<Tactic, number> = { baski: 12, kontra: 6, takedown: 11, clinch: 10, mesafe: 7 };

export const STYLE_TACTICS: Record<Background, [Tactic, number][]> = {
  boks: [['baski', 3], ['kontra', 3], ['mesafe', 2], ['clinch', 0.5], ['takedown', 0.2]],
  muaythai: [['baski', 3], ['kontra', 2], ['mesafe', 1.5], ['clinch', 2.5], ['takedown', 0.3]],
  kickboks: [['baski', 2], ['kontra', 2], ['mesafe', 3.5], ['clinch', 0.5], ['takedown', 0.2]],
  gures: [['takedown', 4], ['baski', 2], ['clinch', 2], ['mesafe', 0.3], ['kontra', 0.3]],
  judo: [['clinch', 3.5], ['takedown', 2.5], ['baski', 1], ['kontra', 1], ['mesafe', 0.5]],
  bjj: [['takedown', 3], ['clinch', 2], ['kontra', 1.5], ['mesafe', 1], ['baski', 0.5]],
  sambo: [['takedown', 3], ['clinch', 2.5], ['baski', 1.5], ['kontra', 0.5], ['mesafe', 0.5]],
  kyokushin: [['baski', 4], ['kontra', 1], ['mesafe', 1.5], ['clinch', 1], ['takedown', 0.2]],
  sokak: [['baski', 5], ['kontra', 0.5], ['clinch', 1], ['mesafe', 0.3], ['takedown', 0.5]],
};

export type PlanGroup = 'ayakta' | 'yer' | 'strateji';

export interface PlanDef {
  ad: string;
  kisa: string;
  aciklama: string;
  avantaj: string;
  risk: string;
  ikon: string;
  grup: PlanGroup;
  /** Rakibin zayıf yönü bunlardan biriyse plan "zaafa uygun" olur ve etkisi ikiye katlanır. */
  hedef: string[];
}

export const PLANS: Record<PlanKey, PlanDef> = {
  ayakta: { ad: L("Ayakta kal, vuruşla boz"), kisa: L("Striking"), aciklama: L("Ayakta kal, kombinasyonlarla puan ve hasar topla."), avantaj: L("Baskı ve mesafe güçlenir"), risk: L("Güreşçi rakip seni indirirse plan çöker"), ikon: 'boxing-glove', grup: 'ayakta', hedef: ['vurus', 'cene', 'hiz'] },
  kontra: { ad: L("Sabırlı ol, kontra dövüş"), kisa: L("Kontra"), aciklama: L("Onun gelmesini bekle, açığını yakala."), avantaj: L("Kontra taktiği çok güçlenir"), risk: L("Rakip beklerse puan kaybedersin"), ikon: 'shield-sword', grup: 'ayakta', hedef: ['iq', 'hiz'] },
  bacak: { ad: L("Bacak tekmeleriyle kes"), kisa: L("Low kick"), aciklama: L("Ön bacağını sök, hareketini raunt raunt öldür."), avantaj: L("Rakibin hızı her raunt düşer"), risk: L("Etkisi geç gelir, ilk raunt zayıf"), ikon: 'shoe-sneaker', grup: 'ayakta', hedef: ['hiz'] },
  govde: { ad: L("Gövdeye çalış, sonra kafa"), kisa: L("Gövde"), aciklama: L("Karaciğere ve kaburgaya yüklen; eller düşünce kafaya çık."), avantaj: L("Rakip daha çok yorulur, geç rauntlarda sarsma şansı artar"), risk: L("Erken bitiriş beklenmez"), ikon: 'target', grup: 'ayakta', hedef: ['kondisyon', 'cene'] },
  blitz: { ad: L("İlk raunt blitz"), kisa: L("Blitz"), aciklama: L("Zil çalar çalmaz üstüne yürü, ilk rauntta bitir."), avantaj: L("1. rauntta baskı çok güçlü"), risk: L("Bitiremezsen nefesin erken tükenir"), ikon: 'flash', grup: 'ayakta', hedef: ['cene'] },
  gures: { ad: L("Güreşle indir, kontrol et"), kisa: L("Güreş"), aciklama: L("Takedown, kafes kenarı, üstte kontrol."), avantaj: L("Takedown ve clinch güçlenir"), risk: L("İyi sprawl yapan rakipte yorulursun"), ikon: 'arm-flex', grup: 'yer', hedef: ['gures'] },
  gnp: { ad: L("İndir ve ez (ground & pound)"), kisa: 'GnP', aciklama: L("Yere indir, üstten yumruk ve dirsek yağdır."), avantaj: L("Takedown güçlenir, yerde vuruş hasarı artar"), risk: L("Alttan submission riski"), ikon: 'hammer', grup: 'yer', hedef: ['yer', 'cene'] },
  yer: { ad: L("Yere götür, submission ara"), kisa: L("Submission"), aciklama: L("Pozisyon al, boyna ve kollara git."), avantaj: L("Yerde submission şansı artar"), risk: L("Ayakta kalırsa elin boş"), ikon: 'lock', grup: 'yer', hedef: ['yer'] },
  kafes: { ad: L("Kafese sıkıştır"), kisa: L("Kafes"), aciklama: L("Onu kafese daya, clinch’te yıprat, nefes aldırma."), avantaj: L("Clinch güçlenir, hareketli rakip kapana kısılır"), risk: L("Güçlü clinch’çiye karşı riskli"), ikon: 'fence', grup: 'strateji', hedef: ['hiz', 'kondisyon'] },
  tempo: { ad: L("Tempoyu yükselt"), kisa: L("Tempo"), aciklama: L("Durmadan bas, kondisyonuyla boğ."), avantaj: L("Rakip çok daha hızlı yorulur"), risk: L("Senin de kondisyonun iyi olmalı"), ikon: 'lungs', grup: 'strateji', hedef: ['kondisyon'] },
  puan: { ad: L("Puanla kazan, riske girme"), kisa: L("Puan"), aciklama: L("Temiz vuruş, iyi savunma, hakemlere oyna."), avantaj: L("Daha az hasar alırsın, mesafe ve kontra güçlenir"), risk: L("Bitiriş şansı düşer"), ikon: 'clipboard-check', grup: 'strateji', hedef: ['iq', 'vurus'] },
};

function planBonus(mods: FightMods, t: Tactic, raunt = 1): number {
  return planBonusOne(mods.plan, mods.planUyum, t, raunt) + (mods.plan2 ?? []).reduce((a, p) => a + planBonusOne(p, false, t, raunt) * 0.4, 0);
}

function planBonusOne(plan: PlanKey, uyum: boolean, t: Tactic, raunt: number): number {
  const m = uyum ? 2 : 1;
  switch (plan) {
    case 'ayakta':
      return t === 'baski' || t === 'mesafe' ? 0.03 * m : 0;
    case 'kontra':
      return t === 'kontra' ? 0.045 * m : 0;
    case 'gures':
      return t === 'takedown' ? 0.05 * m : t === 'clinch' ? 0.025 * m : 0;
    case 'yer':
      return t === 'takedown' ? 0.025 * m : 0;
    case 'tempo':
      return t === 'baski' ? 0.02 * m : 0;
    case 'bacak':
      return t === 'mesafe' ? 0.02 * m : t === 'baski' ? 0.01 * m : 0;
    case 'govde':
      return t === 'baski' ? 0.02 * m : 0;
    case 'blitz':
      return t === 'baski' ? (raunt === 1 ? 0.09 * m : 0) : t === 'clinch' && raunt === 1 ? 0.03 * m : 0;
    case 'gnp':
      return t === 'takedown' ? 0.04 * m : 0;
    case 'kafes':
      return t === 'clinch' ? 0.028 * m : 0;
    case 'puan':
      return t === 'mesafe' || t === 'kontra' ? 0.025 * m : 0;
  }
  return 0;
}

function withMods(base: Stats, mods: Partial<Stats>): Stats {
  const out = { ...base };
  STAT_KEYS.forEach((k) => (out[k] = clamp(base[k] + (mods[k] ?? 0), 1, 110)));
  return out;
}

function domains(st: Stats, sta: number, dmg: number) {
  const f = (0.72 + (0.28 * sta) / 100) * (1 - dmg / 320);
  return {
    striking: (st.vurus * 0.6 + st.hiz * 0.25 + st.iq * 0.15) * f,
    wrestling: (st.gures * 0.7 + st.kondisyon * 0.1 + st.iq * 0.2) * f,
    grappling: (st.yer * 0.75 + st.iq * 0.25) * f,
    power: st.vurus * f,
    cene: st.cene,
    kondisyon: st.kondisyon,
  };
}

// ---------- Kurulum ----------

export function startFight(opts: {
  pStats: Stats;
  pAd: string;
  koseAdi: string;
  opp: Opponent;
  mods: FightMods;
  maxRaunt: number;
  unvanMaci: boolean;
  anaMac: boolean;
}): FightState {
  return {
    opp: opts.opp,
    pStats: withMods(opts.pStats, opts.mods.stats),
    pAd: opts.pAd,
    oAd: opts.opp.soyad,
    koseAdi: opts.koseAdi,
    maxRaunt: opts.maxRaunt,
    raunt: 1,
    vurusSira: 0,
    pHasar: 0,
    oHasar: 0,
    pKondisyon: 100,
    oKondisyon: 100,
    pPuan: 0,
    oPuan: 0,
    rauntFarklari: [],
    pKnockdown: 0,
    oKnockdown: 0,
    taktik: null,
    rakipTaktik: null,
    rakipTaktikGecmisi: [],
    taktikBasari: {},
    log: [],
    kritik: null,
    kritikMetni: '',
    subAdi: '',
    kose: null,
    durum: 'taktik',
    kesik: false,
    salon: clamp(45 + (opts.opp.memleket ? 20 : 0) + (opts.anaMac ? 10 : 0) + (opts.unvanMaci ? 10 : 0), 0, 90),
    mods: opts.mods,
    unvanMaci: opts.unvanMaci,
    anaMac: opts.anaMac,
  };
}

/** Maçın hakemi: erken durduran, bırakan ya da yer oyununu çabuk ayağa kaldıran (refProfile.ts). */
const REF_FX = { erken: { koEsik: -8, stop: 1.3 }, birak: { koEsik: 8, stop: 0.7 }, kaldir: { koEsik: 0, stop: 1 } } as const;
const refFx = (fs: FightState) => (fs.mods.hakem ? REF_FX[fs.mods.hakem] : { koEsik: 0, stop: 1 });

/** Bölgesel hasarın etkisi: sakat bacak hızı ve takedown savunmasını, gövde kondisyonu düşürür (en fazla -10). */
function bolgeCeza(st: Stats, b?: Bolge) {
  if (!b) return st;
  const leg = Math.min(10, Math.max(0, b.bacak - 25) * 0.18);
  const gut = Math.min(10, Math.max(0, b.govde - 25) * 0.18);
  if (leg) {
    st.hiz = Math.max(1, st.hiz - leg);
    st.gures = Math.max(1, st.gures - leg * 0.6);
  }
  if (gut) st.kondisyon = Math.max(1, st.kondisyon - gut);
  return st;
}

const oStats = (fs: FightState) => {
  const st = withMods(fs.opp.stats, fs.mods.oppStats);
  // Bacak tekmesi planı: rakibin hızı raunt raunt düşer.
  if (fs.mods.plan === 'bacak') st.hiz = Math.max(1, st.hiz - (fs.raunt - 1) * (fs.mods.planUyum ? 5 : 3));
  return bolgeCeza(st, fs.oBolge);
};
/** Oyuncunun o anki istatistikleri (bölgesel hasar dahil). */
export const pStatsOf = (fs: FightState) => bolgeCeza({ ...fs.pStats }, fs.pBolge);

/** Vuruşun gövde ve bacağa düşen payı: plan, taktik ve huya göre. Eşikte öne çıkan an yazar. */
function addRegion(fs: FightState, victim: Side, dmg: number, t: Tactic) {
  const planli = victim === 'o' ? fs.mods.plan : null;
  const bacakPay = planli === 'bacak' ? 0.65 : t === 'mesafe' ? 0.3 : 0.12;
  const govdePay = planli === 'govde' ? 0.65 : t === 'clinch' ? 0.45 : t === 'baski' ? 0.2 : 0.1;
  const b: Bolge = (victim === 'o' ? fs.oBolge : fs.pBolge) ?? { govde: 0, bacak: 0 };
  const once = { ...b };
  const h = (x: 'bacakZayif' | 'govdeHassas') => (victim === 'o' && hasHabit(fs, x) ? 1.5 : 1);
  // Rakip oyuncunun eski sakatlığını hedefliyorsa o bölgeye daha çok iner (tape.ts).
  const iz = victim === 'p' ? fs.mods.fizik?.hedefIz : undefined;
  const izB = iz === 'hiz' || iz === 'gures' ? 1.4 : 1;
  const izG = iz === 'kondisyon' ? 1.4 : 1;
  if (iz && !fs.izHedef && dmg > 4) {
    fs.izHedef = true;
    fs.log.push(L("🎯 {0} hep aynı yere vuruyor: eski sakatlığını biliyor!", [fs.oAd]));
  }
  b.bacak = clamp(b.bacak + dmg * bacakPay * 1.6 * SC * h('bacakZayif') * izB, 0, 100);
  b.govde = clamp(b.govde + dmg * govdePay * 1.6 * SC * h('govdeHassas') * izG, 0, 100);
  if (victim === 'o') fs.oBolge = b;
  else fs.pBolge = b;
  noteRegion(fs, victim, once, b);
}

function noteRegion(fs: FightState, victim: Side, once: Bolge, b: Bolge) {
  if (once.bacak < 35 && b.bacak >= 35) {
    if (victim === 'o') {
      fs.log.push(L("🦵 {0} topallamaya başladı! Ön bacağı artık taşımıyor.", [fs.oAd]));
      moment(fs, '🦵', L("{0} rakibinin bacağını söktün, maçın gidişatı değişti.", [fs.oAd]), 5, true);
    } else fs.log.push(L("🦵 Ön bacağın sızlıyor, ağırlığını veremiyorsun."));
  }
  if (once.govde < 35 && b.govde >= 35) {
    if (victim === 'o') {
      fs.log.push(L("🫁 {0} gövdesini tutuyor, nefesi kesildi!", [fs.oAd]));
      moment(fs, '🫁', L("Gövde vuruşlarıyla {0} rakibinin nefesini kestin.", [fs.oAd]), 4, true);
    } else fs.log.push(L("🫁 Gövdene inenler nefesini kesiyor."));
  }
}
const names = (fs: FightState): Record<Side, string> => ({ p: fs.pAd, o: fs.oAd });
const clone = (fs: FightState): FightState => JSON.parse(JSON.stringify(fs));

function sideDom(fs: FightState, s: Side) {
  return s === 'p'
    ? domains(pStatsOf(fs), fs.pKondisyon, fs.pHasar)
    : domains(oStats(fs), fs.oKondisyon, fs.oHasar);
}

function addDmg(fs: FightState, victim: Side, d0: number) {
  // Puan planı: savunmaya öncelik, daha az hasar.
  const iz = victim === 'p' ? fs.mods.fizik?.hedefIz : undefined;
  const ciplak = fs.mods.kural === 'ciplak';
  // Boks Modu: uzun maçlarda (4-12 raunt) raunt başı hasar azalır; hasar maç boyunca birikir, karar maçları gerçekçi oranda kalır
  const uzun = fs.mods.boksKariyer && fs.maxRaunt > 3 ? 3 / fs.maxRaunt : 1;
  const d = d0 * SC * uzun * (victim === 'p' && fs.mods.plan === 'puan' ? (fs.mods.planUyum ? 0.85 : 0.92) : 1) * (iz === 'cene' || iz === 'iq' ? 1.08 : 1) * (ciplak ? 1.2 : 1);
  if (victim === 'p') fs.pHasar = clamp(fs.pHasar + d, 0, 100);
  else fs.oHasar = clamp(fs.oHasar + d, 0, 100);
  // Darbe almak nefesi de keser (özellikle gövdeye).
  if (victim === 'p') fs.pKondisyon = clamp(fs.pKondisyon - d * 0.4, 5, 100);
  else fs.oKondisyon = clamp(fs.oKondisyon - d * 0.4, 5, 100);
  if (victim === 'p' && !fs.kesik && fs.pHasar > (ciplak ? 20 : 35) && chance(0.06 * (ciplak ? 2.5 : 1) * (1 + (fs.mods.kesikRisk ?? 0)) * (1 - (fs.mods.cutman ?? 0) * 0.2))) {
    fs.kesik = true;
    fs.log.push(L("🩸 Kaşının üstünde kesik açıldı! Kan gözüne akıyor."));
    moment(fs, '🩸', L("Kaşın açıldı, gözüne akan kanla dövüşmeye devam ettin."), 3, false);
  }
  if (victim === 'o' && !fs.oKesik && fs.oHasar > (ciplak ? 20 : 35) && chance(ciplak ? 0.13 : 0.05)) {
    fs.oKesik = true;
    fs.log.push(L("🩸 {0} kaşından kan akıyor! Doktor gözünü ayırmıyor.", [fs.oAd]));
    moment(fs, '🩸', L("{0} rakibinin kaşını açtın.", [fs.oAd]), 3, true);
  }
}

/** Maç sonu özeti için öne çıkan an. */
function moment(fs: FightState, ikon: string, metin: string, puan: number, biz: boolean) {
  fs.oneCikan = [...(fs.oneCikan ?? []), { r: fs.raunt, ikon, metin, puan, biz }].slice(-24);
}

/** En önemli 3 an, maçtaki sırasıyla. */
export function topMoments(fs: FightState) {
  const all = fs.oneCikan ?? [];
  const best = all.map((m, i) => ({ m, i })).sort((a, b) => b.m.puan - a.m.puan || a.i - b.i).slice(0, 3);
  return best.sort((a, b) => a.i - b.i).map((x) => x.m);
}

/** Salonun sesi: aksiyon coşturur, kaçış ve bekleyiş ıslıklatır. Eşik geçişleri bir kez anlatılır. */
function crowd(fs: FightState, d: number) {
  if (fs.salon == null) return;
  fs.salon = clamp(fs.salon + d, 0, 100);
  const durum: -1 | 0 | 1 = fs.salon >= 75 ? 1 : fs.salon <= 25 ? -1 : 0;
  if (durum !== (fs.salonDurum ?? 0) && durum !== 0) {
    fs.log.push(durum === 1 ? L("🏟️ Salon ayağa kalktı! Baskı yapan taraf coşkuyla besleniyor.") : L("📢 Salon ıslıklıyor! Jüri kaçan tarafı cezalandırabilir."));
  }
  fs.salonDurum = durum;
}
/** Ayakta salon baskı yapanı besler. */
const crowdEdge = (fs: FightState, t: Tactic) => ((fs.salon ?? 50) >= 75 && t === 'baski' ? 0.02 : 0);

function addPts(fs: FightState, s: Side, v0: number) {
  const v = v0 * SC;
  if (s === 'p') fs.pPuan += v;
  else fs.oPuan += v;
}

function drain(fs: FightState, s: Side, t: Tactic, extra = 0) {
  const st = s === 'p' ? pStatsOf(fs) : oStats(fs);
  let d = (DRAIN[t] + extra) * (1.45 - st.kondisyon / 100) * SC;
  // Geç yorulan rakip: 2. rauntla birlikte nefesi daha çabuk biter.
  if (s === 'o' && fs.raunt >= 2 && hasHabit(fs, 'gecYorulur')) d *= 1.1;
  if (s === 'o' && fs.raunt === 1 && hasHabit(fs, 'gecYorulur')) d *= 0.95;
  if (s === 'o' && fs.raunt >= 2 && hasHabit(fs, 'hizliBaslar')) d *= 1.06;
  if (s === 'o' && fs.raunt === 1 && hasHabit(fs, 'hizliBaslar')) d *= 0.95;
  if (s === 'o' && fs.mods.plan === 'tempo') d *= fs.mods.planUyum ? 1.3 : 1.15;
  if (s === 'o' && fs.mods.plan === 'govde') d *= fs.mods.planUyum ? 1.18 : 1.08;
  if (s === 'o' && fs.mods.plan === 'kafes' && t === 'clinch') d *= 1.1;
  if (s === 'p' && fs.mods.plan === 'blitz' && fs.raunt === 1) d *= 1.15;
  if (s === 'p') fs.pKondisyon = clamp(fs.pKondisyon - d, 5, 100);
  else fs.oKondisyon = clamp(fs.oKondisyon - d, 5, 100);
}

function sure(beat: number) {
  const seg = 300 / BEATS;
  const b = Math.min(beat, BEATS - 1);
  const s = clamp(randInt(Math.round(b * seg), Math.round((b + 1) * seg) - 1), 8, 299);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Metinde adı geçen submission tekniğini bulur. */
const subFromText = (t: string) => TECHNIQUES.find((x) => x.tur === 'sub' && t.toLocaleLowerCase(LOC).includes(x.ad.toLocaleLowerCase(LOC)));
const techLv = (fs: FightState, id?: string) => (id ? fs.mods.teknik?.[id] ?? 0 : 0);

function finish(fs: FightState, kazanan: Side, yontem: Method, aciklama: string, beat: number, sakatlik = false) {
  // Boks Modu, uzun maç: yere giden boksör zorunlu 8 sayımında çoğu zaman kalkar (doktor ve köşe durdurmaları hariç)
  if (fs.mods.boksKariyer && fs.maxRaunt >= 6 && (yontem === 'KO' || yontem === 'TKO') && !sakatlik && !/^(🩺|🏳️)/u.test(aciklama)) {
    const kaybeden: Side = kazanan === 'p' ? 'o' : 'p';
    const kd = kaybeden === 'p' ? fs.pKnockdown : fs.oKnockdown;
    const hasar = kaybeden === 'p' ? fs.pHasar : fs.oHasar;
    const kalk = clamp(0.62 - hasar / 260 - kd * 0.12, 0.12, 0.62) * (fs.maxRaunt >= 10 ? 1 : 0.75);
    if (chance(kalk)) {
      if (kaybeden === 'p') fs.pKnockdown++;
      else fs.oKnockdown++;
      addDmg(fs, kaybeden, 5);
      addPts(fs, kazanan, 3);
      fs.kritik = null;
      if (fs.durum === 'kritik') fs.durum = 'taktik';
      fs.log.push(kaybeden === 'p' ? L("⬇️ Yerdesin! Hakem sayıyor… 6, 7, 8. Ayağa kalktın, gözlerine bakıyor: devam!") : L("⬇️ {0} yerde! Hakem sayıyor… 6, 7, 8. Ayağa kalktı, hakem devam dedi!", [fs.oAd]));
      moment(fs, '⬇️', kaybeden === 'p' ? L("Yere gittin ama 8 sayımında kalktın.") : L("{0} yere gitti, 8 sayımında kalktı.", [fs.oAd]), 6, kazanan === 'p');
      return;
    }
  }
  fs.karar = null;
  fs.sonuc = { kazanan, yontem, raunt: fs.raunt, sure: sure(beat), aciklama, sakatlik };
  fs.durum = 'bitti';
  fs.kritik = null;
  fs.log.push(aciklama);
  moment(fs, kazanan === 'p' ? '🏆' : '💔', aciklama, 10, kazanan === 'p');
  // Oyuncunun bitirişi: hangi hareketle bitirdiğini kaydet (o hareket ustalık kazanır).
  if (kazanan === 'p' && (yontem === 'KO' || yontem === 'TKO' || yontem === 'SUB')) {
    const t =
      (fs.pTeknik ? techById(fs.pTeknik) : undefined) ??
      (yontem === 'SUB' ? subFromText(aciklama) ?? pickTech(fs.mods.teknik, 'sub') : pickTech(fs.mods.teknik, 'vurus'));
    if (t) {
      fs.sonuc.teknik = t.id;
      fs.log.push(fs.mods.imza?.id === t.id ? L("🔥 İMZA HAREKETİ: “{0}”!", [fs.mods.imza.ad]) : L("🎯 Bitiren hareket: {0}", [t.ad]));
    }
  }
}

function setCritical(fs: FightState, kind: CriticalKind) {
  fs.kritik = kind;
  fs.durum = 'kritik';
  // Oyuncunun fırsatında bildiği (ve iyi olduğu) teknikler öne çıkar.
  if (kind === 'subFirsat') fs.subAdi = pickTech(fs.mods.teknik, 'sub').ad;
  else if (kind === 'subTehlike') fs.subAdi = pick(SUBMISSIONS);
  const introKey =
    fs.yerde && kind === 'rakipSersem' ? 'rakipSersemYerde' : fs.yerde && kind === 'sarsildin' ? 'sarsildinYerde' : kind;
  fs.kritikMetni = fill(pick(CRITICAL_INTRO[introKey]), { o: fs.oAd, sub: fs.subAdi });
}

/** Hasar sonrası sarsılma kontrolü. true dönerse kritik an oluştu ya da maç bitti. */
function rockCheck(fs: FightState, victim: Side, dmg: number, beat: number): boolean {
  const vHasar = victim === 'p' ? fs.pHasar : fs.oHasar;
  const cene = victim === 'p' ? fs.pStats.cene : oStats(fs).cene;
  let p = (dmg * SC * (1.5 - cene / 100) * (0.4 + vHasar / 80)) / 38;
  // Gövde planı: geç rauntlarda düşen eller, sarsılan rakip.
  if (victim === 'o' && fs.mods.plan === 'govde' && fs.raunt >= 2) p *= fs.mods.planUyum ? 1.25 : 1.12;
  if (victim === 'o' && fs.mods.plan === 'puan') p *= 0.85;
  if (victim === 'o' && fs.mods.kimlik === 'nakavtci') p *= 1.05;
  // Boks Modu, uzun maç: sarsılma raunt başına seyrek (12 raunt boyunca birikir)
  if (fs.mods.boksKariyer && fs.maxRaunt > 3) p *= 3 / fs.maxRaunt;
  if (!chance(p)) return false;
  crowd(fs, 18);
  const att = other(victim);
  const kd = chance(0.5);
  if (kd) {
    if (att === 'p') fs.oKnockdown++;
    else fs.pKnockdown++;
    if (att === 'p') moment(fs, '💥', L("{0} yediği yumrukla yere gitti!", [fs.oAd]), 6, true);
    else moment(fs, '😵', L("{0} seni yere gönderdi.", [fs.oAd]), 5, false);
    addPts(fs, att, 2);
  }
  // Ani nakavt: çok hasar almış dövüşçü bazen hiç kalkamaz.
  if (vHasar > 70 + refFx(fs).koEsik && chance(0.22 * refFx(fs).stop)) {
    finish(
      fs,
      att,
      'KO',
      att === 'p'
        ? L("💥💥 {0} temiz bir yumrukla {1} dövüşçüsünü uyuttu! Hakem hemen araya giriyor. NAKAVT!", [fs.pAd, fs.oAd])
        : L("💥💥 Işıklar söndü… {0} seni temiz yakaladı. Gözlerini açtığında doktor başındaydı.", [fs.oAd]),
      beat,
    );
    return true;
  }
  setCritical(fs, victim === 'o' ? 'rakipSersem' : 'sarsildin');
  fs.gongYakin = victim === 'p' && fs.vurusSira >= BEATS - 1 && !fs.sonuc;
  if (fs.gongYakin) fs.kritikMetni += ' ' + L("⏱️ Rauntun bitmesine saniyeler var: dayan, gong seni kurtarsın!");
  return true;
}

function successRate(fs: FightState, t: Tactic, delta: number) {
  fs.taktikBasari[t] = (fs.taktikBasari[t] ?? 0) + delta;
}

// ---------- Raunt içi anlar ----------

/** Vuruşsuz sporlarda yer anı: pozisyon puanı ve yıpratma; grappling'de kilit, güreşte köprü ve tuş. */
function groundGrapple(fs: FightState, top: Side, beat: number): boolean {
  const kural = fs.mods.kural as 'grappling' | 'gures';
  const T = sideDom(fs, top);
  const B = sideDom(fs, other(top));
  fs.log.push(grappleGroundLine(kural, top, names(fs)));
  fs.yerde = true;
  addPts(fs, top, 1.6);
  drain(fs, other(top), 'clinch', 3);
  if (kural === 'gures') {
    const tus = clamp(0.05 + (T.wrestling - B.wrestling) / 160, 0.02, 0.2) * SC;
    if (chance(tus)) {
      finish(fs, top, 'SUB', top === 'p' ? L("🤼 TUŞ! {0} sırtı mindere yapıştı, hakem mindere vurdu!", [fs.oAd]) : L("🤼 Tuş oldun… sırtın mindere yapıştı."), beat);
      return true;
    }
    if (chance(clamp(0.25 + (B.wrestling - T.wrestling) / 120, 0.08, 0.6))) {
      fs.log.push(L("{0} köprü kurup döndü, tehlikeden çıktı!", [names(fs)[other(top)]]));
      addPts(fs, other(top), 0.8);
    }
    return false;
  }
  let subP = clamp(0.1 + (T.grappling - B.grappling) / 110, 0.03, 0.4);
  if (top === 'p') subP += bestLevel(fs.mods.teknik, 'sub') * 0.006;
  if (chance(subP * SC)) {
    setCritical(fs, top === 'p' ? 'subFirsat' : 'subTehlike');
    return true;
  }
  if (B.grappling > T.grappling + 8 && chance(0.15 * SC)) {
    fs.log.push(L("{0} alttan bacaklarını kilitledi, tehlikeli bir guard!", [names(fs)[other(top)]]));
    setCritical(fs, top === 'p' ? 'subTehlike' : 'subFirsat');
    return true;
  }
  return false;
}

function groundPhase(fs: FightState, top: Side, beat: number): boolean {
  if (!strikesAllowed(fs.mods.kural)) return groundGrapple(fs, top, beat);
  const T = sideDom(fs, top);
  const B = sideDom(fs, other(top));
  fs.log.push(groundLine(top, names(fs)));
  fs.yerde = true;
  addPts(fs, top, 1);
  if (fs.mods.hakem === 'kaldir' && chance(0.35)) {
    fs.yerde = false;
    fs.log.push(L("🧍 Hakem yerde hareket görmedi ve dövüşçüleri ayağa kaldırdı."));
    return false;
  }
  const gnp = (3 + T.power / 20) * (0.6 + rand() * 0.8) * (top === 'p' && fs.mods.plan === 'gnp' ? (fs.mods.planUyum ? 1.45 : 1.25) : 1);
  addDmg(fs, other(top), gnp);
  let subP = clamp(0.1 + (T.grappling - B.grappling) / 110, 0.03, 0.4);
  if (top === 'p' && fs.mods.plan === 'yer') subP += fs.mods.planUyum ? 0.14 : 0.08;
  if (top === 'p') subP += bestLevel(fs.mods.teknik, 'sub') * 0.006;
  if (top === 'p' && hasHabit(fs, 'yerdeZayif')) subP += 0.05;
  if (top === 'p' && fs.mods.kimlik === 'bogucu') subP += 0.015;
  if (chance(subP * SC)) {
    setCritical(fs, top === 'p' ? 'subFirsat' : 'subTehlike');
    return true;
  }
  // Alttaki usta bir BJJ'ci guard'dan submission arar.
  if (B.grappling > T.grappling + 8 && chance(0.15 * SC)) {
    fs.log.push(L("{0} alttan bacaklarını kilitledi, tehlikeli bir guard!", [names(fs)[other(top)]]));
    setCritical(fs, top === 'p' ? 'subTehlike' : 'subFirsat');
    return true;
  }
  return rockCheck(fs, other(top), gnp * 0.6, beat);
}

function takedownBeat(fs: FightState, shooter: Side, beat: number): boolean {
  const A = sideDom(fs, shooter);
  const D = sideDom(fs, other(shooter));
  const tA = shooter === 'p' ? fs.taktik! : fs.rakipTaktik!;
  const tD = shooter === 'p' ? fs.rakipTaktik! : fs.taktik!;
  let p = 0.38 + (A.wrestling - D.wrestling) / 66 + ADV[tA][tD] * 1.5;
  if (shooter === 'p') {
    // Aynı maçta dalışlar arttıkça rakip zamanlamayı çözer, sprawl'a hazır bekler.
    const n = (fs.tdDeneme = (fs.tdDeneme ?? 0) + 1);
    p += planBonus(fs.mods, 'takedown', fs.raunt) - (fs.okunma ?? 0) * 1.5 + anlik(fs) * 1.5 - Math.min(0.2, Math.max(0, n - 3) * 0.022) + habitEdge(fs, 'takedown') * 1.5;
    if (n === 6) fs.log.push(L("🧠 {0} dalışlarını çözmeye başladı; kalçası hep geride, sprawl’a hazır.", [fs.oAd]));
  }
  p += tapeEdge(fs.mods.fizik, 'takedown', shooter) * (shooter === 'p' ? 1.5 : -1.5);
  p = clamp(p, 0.08, 0.78);
  const ok = chance(p);
  const grapple = !strikesAllowed(fs.mods.kural);
  fs.log.push(grapple ? tdLineGrapple(shooter, ok, names(fs)) : tdLine(shooter, ok, names(fs)));
  drain(fs, shooter, 'takedown', ok ? 0 : 6);
  if (shooter === 'p') successRate(fs, 'takedown', ok ? 2 : -1);
  if (!ok) {
    addPts(fs, other(shooter), 0.9);
    // Vuruşsuz sporlarda boşa dalış hasar değil yorgunluk getirir
    if (!grapple) addDmg(fs, shooter, tD === 'kontra' || tD === 'mesafe' ? 4 : 2);
    return false;
  }
  crowd(fs, 4);
  // Güreş ve grappling'de indirme ayrıca puan
  if (grapple) addPts(fs, shooter, 1.2);
  addPts(fs, shooter, 1);
  return groundPhase(fs, shooter, beat);
}

function clinchBeat(fs: FightState, beat: number): boolean {
  const P = sideDom(fs, 'p');
  const O = sideDom(fs, 'o');
  const pc = P.striking * 0.5 + P.wrestling * 0.5;
  const oc = O.striking * 0.5 + O.wrestling * 0.5;
  let r = pc / (pc + oc) + ADV[fs.taktik!][fs.rakipTaktik!] - (fs.okunma ?? 0) + anlik(fs) + habitEdge(fs, fs.taktik!) + tapeEdge(fs.mods.fizik, fs.taktik!) - tapeEdge(fs.mods.fizik, fs.rakipTaktik!, 'o') + noise(0.09);
  if (fs.taktik === 'clinch') r += planBonus(fs.mods, 'clinch', fs.raunt);
  const w: Side = r >= 0.5 ? 'p' : 'o';
  drain(fs, 'p', 'clinch');
  drain(fs, 'o', 'clinch');
  if (fs.taktik === 'clinch') successRate(fs, 'clinch', w === 'p' ? 1 : -1);
  const W = w === 'p' ? P : O;
  const kural = fs.mods.kural;
  // Vuruşsuz sporlar: klinçte fırlatma ya da el kavgası
  if (!strikesAllowed(kural)) {
    if (chance(0.38)) {
      fs.log.push(L("{0} belden kavrayıp rakibini mindere fırlattı!", [names(fs)[w]]));
      addPts(fs, w, 2);
      return groundPhase(fs, w, beat);
    }
    fs.log.push(handFightLine(w, names(fs)));
    addPts(fs, w, 0.7);
    drain(fs, other(w), 'clinch', 2);
    return false;
  }
  if (kural !== 'ciplak' && chance(0.2) && W.wrestling > 35) {
    // Muay Thai: yere indirme yok; süpürme puan getirir
    if (!groundAllowed(kural)) {
      fs.log.push(L("{0} klinçte rakibini süpürüp mindere düşürdü! Puan.", [names(fs)[w]]));
      addPts(fs, w, 1.5);
      return false;
    }
    fs.log.push(L("{0} clinch’ten ayak çelmesiyle rakibini yere indirdi!", [names(fs)[w]]));
    addPts(fs, w, 1.5);
    return groundPhase(fs, w, beat);
  }
  fs.log.push(sportStrikeLine(kural, w, 'clinch', names(fs)));
  const dmg = (4 + W.power / 25) * (0.7 + Math.abs(r - 0.5) * 3);
  addDmg(fs, other(w), dmg);
  addRegion(fs, other(w), dmg, 'clinch');
  addPts(fs, w, 1 + dmg / 14);
  return rockCheck(fs, other(w), dmg, beat);
}

function strikeBeat(fs: FightState, beat: number): boolean {
  const P = sideDom(fs, 'p');
  const O = sideDom(fs, 'o');
  const pt = fs.taktik!;
  const ot = fs.rakipTaktik!;
  let r = P.striking / (P.striking + O.striking) + ADV[pt][ot] + planBonus(fs.mods, pt, fs.raunt) - (fs.okunma ?? 0) + anlik(fs) + habitEdge(fs, pt) + tapeEdge(fs.mods.fizik, pt) - tapeEdge(fs.mods.fizik, ot, 'o') + crowdEdge(fs, pt) - crowdEdge(fs, ot) + noise(0.1);
  if (pt === 'mesafe' && ot === 'mesafe') crowd(fs, -6);
  else if (pt === 'baski' || ot === 'baski') crowd(fs, 3);
  drain(fs, 'p', pt);
  drain(fs, 'o', ot);
  // Hakemler kafesi kontrol eden, ileri yürüyen tarafı ödüllendirir.
  if (pt === 'baski') addPts(fs, 'p', 0.25);
  if (ot === 'baski') addPts(fs, 'o', 0.25);
  const margin = Math.abs(r - 0.5);
  if (margin < 0.025) {
    crowd(fs, -4);
    fs.log.push(evenLine());
    addPts(fs, 'p', 0.4);
    addPts(fs, 'o', 0.4);
    return false;
  }
  const w: Side = r > 0.5 ? 'p' : 'o';
  const wt = w === 'p' ? pt : ot;
  const W = w === 'p' ? P : O;
  const L = w === 'p' ? O : P;
  const base = { baski: 9, kontra: 8.5, mesafe: 5, clinch: 6, takedown: 6 }[wt];
  const war = pt === 'baski' && ot === 'baski' ? 1.3 : 1;
  const dmg = base * war * (0.6 + (W.power / 100) * 0.8) * (0.7 + margin * 3);
  addDmg(fs, other(w), dmg);
  addRegion(fs, other(w), dmg, wt);
  addDmg(fs, w, base * 0.3 * war * (0.6 + (L.power / 100) * 0.8));
  addPts(fs, w, 1 + dmg / 12);
  addPts(fs, other(w), 0.3);
  successRate(fs, pt, w === 'p' ? 1 : -1);
  fs.log.push(sportStrikeLine(fs.mods.kural, w, wt, names(fs)));
  return rockCheck(fs, other(w), dmg, beat);
}

function beat(fs: FightState, i: number): boolean {
  fs.yerde = false;
  const pt = fs.taktik!;
  const ot = fs.rakipTaktik!;
  const kural = fs.mods.kural;
  // Boks: yalnızca ayakta vuruş; Muay Thai: vuruş ve klinç (indirme yok)
  if (kural === 'boks') return strikeBeat(fs, i);
  if (kural === 'muaythai' || kural === 'ciplak') return pt === 'clinch' || ot === 'clinch' ? clinchBeat(fs, i) : strikeBeat(fs, i);
  // Grappling ve güreş: dalış, klinç ya da el kavgası (vuruş yok)
  if (kural) {
    if (pt === 'takedown' || ot === 'takedown') {
      const shooter: Side = pt === 'takedown' && ot === 'takedown' ? (sideDom(fs, 'p').wrestling + noise(8) > sideDom(fs, 'o').wrestling ? 'p' : 'o') : pt === 'takedown' ? 'p' : 'o';
      return takedownBeat(fs, shooter, i);
    }
    return clinchBeat(fs, i);
  }
  if (pt === 'takedown' || ot === 'takedown') {
    let shooter: Side;
    if (pt === 'takedown' && ot === 'takedown')
      shooter = sideDom(fs, 'p').wrestling + noise(8) > sideDom(fs, 'o').wrestling ? 'p' : 'o';
    else shooter = pt === 'takedown' ? 'p' : 'o';
    // Rakip takedown'ı her an denemez; bazen ayakta kalınır.
    if (shooter === 'o' && pt !== 'takedown' && chance(0.35)) return strikeBeat(fs, i);
    return takedownBeat(fs, shooter, i);
  }
  if (pt === 'clinch' || ot === 'clinch') return clinchBeat(fs, i);
  return strikeBeat(fs, i);
}

// ---------- Rakip yapay zekâsı ----------

/** Listenin sonundan itibaren t taktiği art arda kaç kez kullanılmış. */
function streak(hist: Tactic[], t: Tactic) {
  let n = 0;
  for (let i = hist.length - 1; i >= 0 && hist[i] === t; i--) n++;
  return n;
}

/** Kart arayüzü için: a taktiğinin b'ye karşı üstünlüğü (-0.11 … +0.11). */
export const tacticEdge = (a: Tactic, b: Tactic) => ADV[a][b];
/** Taktiğin raunt başı kondisyon maliyeti. */
export const tacticDrain = (t: Tactic) => DRAIN[t];

/** Rakip okuma: tarzına ve durumuna göre taktik eğilimleri (uyum sağlamadan önceki temel dağılım, yüzde). */
export function oppTendency(fs: FightState): [Tactic, number][] {
  const w = new Map<Tactic, number>(STYLE_TACTICS[fs.opp.stil]);
  const mul = (t: Tactic, m: number) => w.set(t, (w.get(t) ?? 0) * m);
  if (fs.oKondisyon < 45) {
    mul('mesafe', 2);
    mul('kontra', 1.8);
    mul('baski', 0.5);
  }
  if (fs.raunt === fs.maxRaunt && fs.rauntFarklari.reduce((a, b) => a + b, 0) > 0) mul('baski', 2.2);
  const total = [...w.values()].reduce((a, b) => a + b, 0) || 1;
  return [...w.entries()].map(([t, v]) => [t, Math.round((v / total) * 100)] as [Tactic, number]).sort((a, b) => b[1] - a[1]);
}

export const counterOf = (t: Tactic) => (Object.keys(ADV) as Tactic[]).reduce((a, b) => (ADV[b][t] > ADV[a][t] ? b : a));

function oppTactic(fs: FightState): Tactic {
  const o = oStats(fs);
  const w = new Map<Tactic, number>(STYLE_TACTICS[fs.opp.stil]);
  const mul = (t: Tactic, m: number) => w.set(t, (w.get(t) ?? 0) * m);
  if (fs.oKondisyon < 45) {
    mul('mesafe', 2);
    mul('kontra', 1.8);
    mul('baski', 0.5);
  }
  const behind = fs.rauntFarklari.reduce((a, b) => a + b, 0) > 0;
  if (fs.raunt === fs.maxRaunt && behind) mul('baski', 2.2);
  // Akıllı rakip senin güçlü yanından kaçar, zayıf yanına gider: üstün güreşçiyle boğuşmaz, zayıf vurucuyu indirmeye çalışır.
  const P = sideDom(fs, 'p');
  const O = sideDom(fs, 'o');
  const zeka = 0.5 + o.iq / 200;
  const wGap = P.wrestling - O.wrestling;
  const sGap = P.striking - O.striking;
  if (wGap > 8) {
    mul('takedown', 1 - Math.min(0.7, (wGap / 40) * zeka));
    mul('clinch', 1 - Math.min(0.5, (wGap / 60) * zeka));
    mul('mesafe', 1 + Math.min(1.2, (wGap / 25) * zeka));
  }
  if (sGap > 8) {
    mul('takedown', 1 + Math.min(1.5, (sGap / 20) * zeka));
    mul('clinch', 1 + Math.min(0.8, (sGap / 30) * zeka));
  }
  // Takedown'ı hiç önemsemeyen bir rakip bile, tarzında hiç yoksa biraz dalış dener.
  if (sGap > 8 && !w.get('takedown')) w.set('takedown', 0.5);
  // Rakip, oyuncunun önceki rauntlarını izler: aynı taktik tekrarlandıkça ve rakip zekileştikçe karşı taktiğe geçer.
  const hist = fs.oyuncuTaktikGecmisi ?? [];
  const last = hist[hist.length - 1];
  if (last) {
    const rep = streak(hist, last);
    const worked = (fs.taktikBasari[last] ?? 0) > 0 ? 0.1 : 0;
    if (chance(clamp(0.12 + 0.22 * rep + worked + o.iq / 300, 0, 0.85))) mul(counterOf(last), 6);
  }
  // Dövüş sporları ligi: kurala aykırı taktikler (boksta indirme ve klinç) seçilmez
  const kural = fs.mods.kural;
  if (kural) {
    for (const t of [...w.keys()]) if (legalTactic(kural, t) !== t) w.delete(t);
    if (![...w.values()].some((v) => v > 0)) return legalTactic(kural, 'mesafe');
  }
  return weighted([...w.entries()].filter(([, v]) => v > 0));
}

// ---------- Akış ----------

/** Akış ekranı için durum fotoğrafı. */
function snap(fs: FightState) {
  fs.anlar = fs.anlar ?? [];
  fs.anlar.push({ i: fs.log.length, pP: fs.pPuan, oP: fs.oPuan, pH: fs.pHasar, oH: fs.oHasar, pK: fs.pKondisyon, oK: fs.oKondisyon, dk: fs.vurusSira, sl: fs.salon });
}

const anlik = (fs: FightState) => (fs.anlik && fs.anlik.kalan > 0 ? fs.anlik.v : 0);

function runBeats(fs: FightState) {
  while (fs.vurusSira < BEATS) {
    const i = fs.vurusSira;
    fs.vurusSira++;
    SC = BEAT_SCALE;
    let stop: boolean;
    try {
      stop = beat(fs, i);
    } finally {
      SC = 1;
    }
    if (fs.anlik && fs.anlik.kalan > 0) fs.anlik.kalan--;
    fs.kararSayac = (fs.kararSayac ?? 0) + 1;
    snap(fs);
    if (stop) return;
    // Rakip de raunt içinde uyum sağlar: zeki rakip oyuncunun o anki taktiğine karşılık verir.
    if (i < BEATS - 1 && chance(0.18)) {
      const o = oStats(fs);
      const yeni = legalTactic(fs.mods.kural, chance(0.25 + o.iq / 200) ? counterOf(fs.taktik!) : oppTactic(fs));
      if (yeni !== fs.rakipTaktik) {
        fs.rakipTaktik = yeni;
        fs.log.push(L("🔄 {0} oyununu değiştirdi: {1}.", [fs.oAd, tacticText(fs.mods.kural, yeni).ad.toLocaleLowerCase(LOC)]));
      }
    }
    if (i === BEATS - 2 && lastSeconds(fs)) return;
    if (i < BEATS - 1 && maybeDecision(fs)) return;
  }
  endRound(fs);
}

// ---------- Karar anları (maç akarken) ----------

interface DecOpt {
  ad: string;
  aciklama: string;
  apply: (fs: FightState) => string;
}
interface DecDef {
  tip: string;
  agirlik: (fs: FightState) => number;
  metin: (fs: FightState) => string;
  secenekler: (fs: FightState) => DecOpt[];
}

const setTac = (fs: FightState, t: Tactic) => {
  fs.taktik = legalTactic(fs.mods.kural, t);
};
const boost = (fs: FightState, v: number, kalan: number) => {
  fs.anlik = { v, kalan };
};
const TRASHY = [L("Trash talk ustası"), L("Kibirli"), L("Öfkeli"), L("Şovmen")];

const pressing = (fs: FightState) => fs.rakipTaktik === 'baski' || fs.rakipTaktik === 'takedown';
const outWrestle = (fs: FightState) => sideDom(fs, 'p').wrestling + noise(6) > sideDom(fs, 'o').wrestling;
const tired = (fs: FightState, d: number) => (fs.pKondisyon = clamp(fs.pKondisyon + d, 5, 100));

/**
 * Karar anları. Seçenekler bedava değildir: bağlama uyan doğru seçim üstünlük verir,
 * yanlış okuma ceza getirir. Rastgele seçen oyuncu ortalamada kazanamaz.
 */
/** Oyuncunun bildiği teknikler: seviyeye göre sıralı, en fazla n tane (seçenek listesi sabit kalsın). */
const knownOf = (fs: FightState, tur: TechDef['tur'], n = 3) =>
  TECHNIQUES.filter((t) => t.tur === tur && techLv(fs, t.id) > 0)
    .sort((a, b) => techLv(fs, b.id) - techLv(fs, a.id) || a.id.localeCompare(b.id))
    .slice(0, n);

/** Ayakta açık yakalandı: seçilen vuruş tekniği denenir. */
function strikeMove(fs: FightState, t: TechDef): string {
  const lv = techLv(fs, t.id);
  const o = oStats(fs);
  const p = clamp(0.3 + lv * 0.055 + (fs.pStats.vurus - o.hiz) / 220, 0.18, 0.68);
  if (!chance(p)) {
    addDmg(fs, 'p', 4);
    addPts(fs, 'o', 1.5);
    return pick([L("{0} savuşturuldu, kontrayı sen yedin.", [t.ad]), L("{0} {1} hareketini gördü, geri çekildi ve cevap verdi.", [fs.oAd, t.ad.toLocaleLowerCase(LOC)])]);
  }
  addDmg(fs, 'o', 8 + lv * 2.5);
  addPts(fs, 'p', 2);
  if (chance(0.07 + lv * 0.03 + fs.oHasar / 350)) {
    fs.pTeknik = t.id;
    finish(fs, 'p', t.id === 'karaciger' ? 'TKO' : 'KO', L("💥 {0}! {1} yıkıldı, hakem hemen araya girdi!", [t.ad.toUpperCase(), fs.oAd]), fs.vurusSira);
    return L("{0} tam yerine oturdu!", [t.ad]);
  }
  if (fs.oHasar > 45 && chance(0.4)) setCritical(fs, 'rakipSersem');
  return pick([L("🎯 {0} temiz isabet! {1} sarsıldı.", [t.ad, fs.oAd]), L("🎯 {0}! Salon ayağa kalktı, {1} geri adım attı.", [t.ad, fs.oAd])]);
}

/** Yerde üstte: seçilen submission denenir. */
function subMove(fs: FightState, t: TechDef): string {
  const lv = techLv(fs, t.id);
  const P = sideDom(fs, 'p');
  const O = sideDom(fs, 'o');
  const p = clamp(0.12 + lv * 0.055 + (P.grappling - O.grappling) / 120 + (100 - fs.oKondisyon) / 500, 0.06, 0.6);
  drain(fs, 'p', 'clinch', 2);
  if (chance(p)) {
    fs.pTeknik = t.id;
    finish(fs, 'p', 'SUB', L("🔒 {0} {1} kilidini kurdu ve sıktı… {2} TAP ATTI!", [fs.pAd, t.ad, fs.oAd]), fs.vurusSira);
    return L("{0} tam oturdu!", [t.ad]);
  }
  addPts(fs, 'p', 1);
  if (chance(0.35)) {
    fs.yerde = false;
    addPts(fs, 'o', 1);
    return L("{0} {1} kilidinden sıyrılıp ayağa kalktı.", [fs.oAd, t.ad.toLocaleLowerCase(LOC)]);
  }
  return L("{0} denemesi savunuldu ama üstteki pozisyonu korudun.", [t.ad]);
}

/** Özel hareket denemesi: seviye ve hız farkı isabeti belirler. Iskalarsan ağır bedel. */
function specialMove(fs: FightState, t: TechDef): string {
  fs.ozelKullanildi = true;
  const lv = techLv(fs, t.id);
  const o = oStats(fs);
  const p = clamp(0.2 + lv * 0.06 + (fs.pStats[t.stat] - o.hiz) / 220, 0.12, 0.6);
  if (!chance(p)) {
    addDmg(fs, 'p', 5);
    addPts(fs, 'o', 2);
    tired(fs, -6);
    boost(fs, -0.04, 2);
    return pick([L("{0} boşa gitti! Dengeni kaybettin, {1} üstüne çullandı.", [t.ad, fs.oAd]), L("{0} {1} hareketini okudu, kontra yedin!", [fs.oAd, t.ad.toLocaleLowerCase(LOC)])]);
  }
  addPts(fs, 'p', 3);
  if (t.id === 'imanari') {
    setCritical(fs, 'subFirsat');
    fs.subAdi = L("Heel hook");
    return L("🌀 {0}! Yuvarlanıp bacağı yakaladın, heel hook kuruluyor!", [t.ad]);
  }
  if (t.id === 'suplex') {
    addDmg(fs, 'o', 14 + lv * 2);
    fs.yerde = true;
    boost(fs, 0.08, 2);
    return L("💥 {0}! {1} kafesin zeminine çakıldı, salon ayağa kalktı!", [t.ad, fs.oAd]);
  }
  addDmg(fs, 'o', 12 + lv * 3);
  if (chance(0.15 + lv * 0.04 + fs.oHasar / 300)) {
    fs.pTeknik = t.id;
    finish(fs, 'p', 'KO', L("⚡⚡ {0}! {1} bilinçsiz yere yığıldı! Bu gece haftanın, belki yılın nakavtı!", [t.ad.toUpperCase(), fs.oAd]), fs.vurusSira);
    return L("{0} tam isabet!", [t.ad]);
  }
  boost(fs, 0.08, 2);
  if (fs.oHasar > 40) setCritical(fs, 'rakipSersem');
  return L("⚡ {0} tam isabet! {1} sarsıldı, bacakları titriyor!", [t.ad, fs.oAd]);
}

const DECISIONS: DecDef[] = [
  {
    tip: 'son30',
    // Yalnızca lastSeconds() açar (rastgele havuzda yok)
    agirlik: () => 0,
    metin: (fs) => L("⏱️ SON 30 SANİYE! Raunt başa baş. Köşen bağırıyor: \"Jüriye son sözü sen söyle!\" ({0})", [fs.pPuan >= fs.oPuan ? L("hafif öndesin") : L("hafif geridesin")]),
    secenekler: () => [
      {
        ad: L("Patla!"),
        aciklama: L("Son saniyelerde her şeyini ver: jüri son izlenimi hatırlar. Nefesin gider, karşı atağa açılırsın."),
        apply: (fs) => {
          fs.pKondisyon = clamp(fs.pKondisyon - 10, 5, 100);
          crowd(fs, 12);
          if (chance(0.72 + (fs.pKondisyon - 50) / 250)) {
            fs.pPuan += 1.6;
            moment(fs, '⏱️', L("{0}. rauntun son saniyelerinde patladın, raundu çaldın.", [fs.raunt]), 3, true);
            return strikesAllowed(fs.mods.kural) ? L("Son 30 saniyede kombinasyon üstüne kombinasyon! Salon ayakta, jüri not alıyor.") : L("Son 30 saniyede dalış üstüne dalış, pozisyon üstüne pozisyon! Salon ayakta, hakemler not alıyor.");
          }
          addDmg(fs, 'p', 6);
          fs.oPuan += 0.8;
          return strikesAllowed(fs.mods.kural) ? L("Patladın ama {0} kontrayla karşıladı. Son izlenim onun oldu.", [fs.oAd]) : L("Patladın ama {0} dalışını savunup seni çevirdi. Son izlenim onun oldu.", [fs.oAd]);
        },
      },
      { ad: L("Sakin bitir"), aciklama: L("Gardını koru, nefesini topla. Raundu jüriye bırakırsın."), apply: (fs) => ((fs.pKondisyon = clamp(fs.pKondisyon + 4, 5, 100)), L("Rauntu temiz kapattın, nefesini topladın.")) },
    ],
  },
  {
    tip: 'durus',
    // Ayakta kaybediyorsan ve duruşunu henüz değiştirmediysen: köşe "duruş değiştir" diye bağırır.
    agirlik: (fs) => (!fs.durusDegisti && fs.mods.fizik && fs.raunt >= 2 && strikesAllowed(fs.mods.kural) && (fs.taktikBasari.baski ?? 0) + (fs.taktikBasari.kontra ?? 0) + (fs.taktikBasari.mesafe ?? 0) <= -2 ? 3 : 0),
    metin: (fs) => L("🔄 {0} sağ elini hep aynı açıdan sokuyor. Köşen bağırıyor: \"Duruşunu değiştir!\"", [fs.oAd]),
    secenekler: (fs) => [
      {
        ad: fs.mods.fizik?.pDurus === 'southpaw' ? L("Orthodox'a geç") : L("Solak duruşa geç"),
        aciklama: L("Açıyı bozar. Alışık değilsen ilk anlar sakar geçer."),
        apply: (f) => {
          const z = f.mods.fizik!;
          const usta = z.pDurus === 'switch' || pStatsOf(f).iq >= 65;
          z.pDurus = z.pDurus === 'southpaw' ? 'orthodox' : 'southpaw';
          f.durusDegisti = true;
          boost(f, usta ? 0.07 : -0.02, 2);
          return usta ? L("Duruş değiştirdin, {0} açıyı kaybetti!", [f.oAd]) : L("Duruş değiştirdin ama ayakların karıştı. Bir iki an sürer.");
        },
      },
      { ad: L("Duruşunu koru"), aciklama: L("Bildiğin yerde kal, savunmayı sıkılaştır."), apply: (f) => ((f.durusDegisti = true), boost(f, 0.02, 1), L("Gardını yükselttin, aynı açıdan devam.")) },
    ],
  },
  {
    tip: 'ozel',
    agirlik: (fs) => (knownOf(fs, 'ozel').length && !fs.ozelKullanildi ? 1.4 + techLv(fs, bestSpecial(fs.mods.teknik)!.id) * 0.3 : 0),
    metin: (fs) =>
      pick([
        L("⚡ {0} başını düşürerek dalıyor… Özel bir hareket için tam zamanı!", [fs.oAd]),
        L("⚡ Mesafe tam, {0} dikkatini kaybetti. Gösteri zamanı!", [fs.oAd]),
        L("⚡ {0} ağırlığını öne verdi. Kusursuz bir an!", [fs.oAd]),
      ]),
    secenekler: (fs) => [
      ...knownOf(fs, 'ozel').map((t) => ({ ad: `${t.ad}!`, aciklama: L("Özel hareket · seviye {0}. Yüksek risk, yüksek ödül.", [techLv(fs, t.id)]), apply: (x: FightState) => specialMove(x, t) })),
      { ad: L("Riske girme"), aciklama: L("Temel tekniklere sadık kal."), apply: () => L("Sabırlı davranıyorsun, fırsatı geçtin.") },
    ],
  },
  {
    tip: 'vurus_firsat',
    agirlik: (fs) => (!fs.yerde && knownOf(fs, 'vurus').length ? 0.8 : 0),
    metin: (fs) =>
      pick([
        L("🎯 {0} gardını düşürdü, çenesi açıkta!", [fs.oAd]),
        L("🎯 {0} yorgun bir jab attı ve geri çekilmeyi unuttu.", [fs.oAd]),
        L("🎯 {0} kafesin kenarında sıkıştı, açık bir hedef var.", [fs.oAd]),
      ]),
    secenekler: (fs) => [
      ...knownOf(fs, 'vurus').map((t) => ({ ad: t.ad, aciklama: L("Seviye {0} · {1}", [techLv(fs, t.id), t.aciklama]), apply: (x: FightState) => strikeMove(x, t) })),
      { ad: L("Jab ile puan topla"), aciklama: L("Güvenli, küçük üstünlük."), apply: (x: FightState) => (addPts(x, 'p', 1), L("Jab’lerle puan topluyorsun.")) },
    ],
  },
  {
    tip: 'sub_karar',
    agirlik: (fs) => (fs.yerde && knownOf(fs, 'sub').length ? 1.0 : 0),
    metin: (fs) =>
      pick([
        L("🔒 Üstteyken {0} kolunu açıkta bıraktı. Hangi kilide gideceksin?", [fs.oAd]),
        L("🔒 {0} sırtını dönmek üzere, bir kilit fırsatı var!", [fs.oAd]),
        L("🔒 Yerde kontrol sende. {0} panikte, bitirme şansı!", [fs.oAd]),
      ]),
    secenekler: (fs) => [
      ...knownOf(fs, 'sub').map((t) => ({ ad: t.ad, aciklama: L("Seviye {0} · {1}", [techLv(fs, t.id), t.aciklama]), apply: (x: FightState) => subMove(x, t) })),
      { ad: L("Ground & pound"), aciklama: L("Kilide gitme, üstten vur."), apply: (x: FightState) => (addDmg(x, 'o', 6), addPts(x, 'p', 1.5), L("Üstten sert vuruşlar indiriyorsun.")) },
    ],
  },
  {
    tip: 'kontra_firsat',
    agirlik: (fs) => (pressing(fs) ? 3 : 0.8),
    metin: (fs) => pick([L("👀 {0} her girişinde sağ elini düşürüyor gibi…", [fs.oAd]), L("👀 {0} fazla hevesli görünüyor, açık bırakıyor olabilir.", [fs.oAd])]),
    secenekler: () => [
      { ad: L("Kontraya geç"), aciklama: L("O gelirken yakala. Gelmiyorsa boşa beklersin."), apply: (fs) => (setTac(fs, 'kontra'), pressing(fs) ? (boost(fs, 0.08, 2), L("Doğru okudun! Her girişinde kontrayı hazırladın.")) : (boost(fs, -0.05, 2), L("Beklediğin atak gelmiyor, puan kaybediyorsun."))) },
      { ad: L("Baskıyı sürdür"), aciklama: L("Planını bozma."), apply: () => L("Planına sadık kalıyorsun.") },
      { ad: L("Takedown ile şaşırt"), aciklama: L("Onun girişine bacaktan dal."), apply: (fs) => (setTac(fs, 'takedown'), fs.rakipTaktik === 'baski' ? (boost(fs, 0.05, 1), L("Tam girişinde seviye değiştirdin!")) : (boost(fs, -0.03, 1), L("Dalışın okundu."))) },
    ],
  },
  {
    tip: 'nefes',
    agirlik: (fs) => (fs.pKondisyon < 50 ? 4 : 0),
    metin: () => pick([L("🫁 Ciğerlerin yanıyor, kolların ağırlaştı."), L("🫁 Nefesin kesiliyor. Tribünler bile fark etti.")]),
    secenekler: () => [
      { ad: L("Tempoyu düşür"), aciklama: L("Nefeslenirsin ama kontrolü bırakırsın."), apply: (fs) => (setTac(fs, 'mesafe'), tired(fs, 10), boost(fs, -0.02, 2), L("Ayaklarını kullanıp nefesini topluyorsun.")) },
      { ad: L("Dişini sık!"), aciklama: L("Kısa süreli güç, bedeli ağır."), apply: (fs) => (boost(fs, 0.05, 2), tired(fs, -8), L("İradenle devam ediyorsun!")) },
      { ad: L("Clinch’te dinlen"), aciklama: L("Rakibe yaslan, saniye kazan."), apply: (fs) => (setTac(fs, 'clinch'), tired(fs, 5), L("Rakibe yaslanıp nefes alıyorsun.")) },
    ],
  },
  {
    tip: 'bacak_sok',
    agirlik: (fs) => ((fs.oBolge?.bacak ?? 0) >= 25 ? 3 : 0),
    metin: (fs) => pick([L("🦵 {0} ön bacağına basamıyor, her low kick'te yüzü buruşuyor.", [fs.oAd]), L("🦵 {0} topallıyor. Köşen bağırıyor: \"Bacak, bacak!\"", [fs.oAd])]),
    secenekler: () => [
      { ad: L("Bacağa devam"), aciklama: L("Sök gitsin. Yavaş ama sağlam."), apply: (fs) => (setTac(fs, 'mesafe'), (fs.oBolge = { govde: fs.oBolge?.govde ?? 0, bacak: clamp((fs.oBolge?.bacak ?? 0) + 14, 0, 100) }), L("Aynı noktaya bir tekme daha. Bacağı titriyor.")) },
      { ad: L("Yere indir"), aciklama: L("Sakat bacak takedown savunamaz."), apply: (fs) => (setTac(fs, 'takedown'), boost(fs, 0.05, 2), L("Zayıf bacağa daldın.")) },
      { ad: L("Kafaya sür"), aciklama: L("Yavaşladı, bitirmeye git. Açık da verirsin."), apply: (fs) => (setTac(fs, 'baski'), boost(fs, 0.05, 2), tired(fs, -5), L("Üstüne yürüdün, yumruklar kafaya.")) },
    ],
  },
  {
    tip: 'kes_zorla',
    agirlik: (fs) => (fs.oKesik ? 2.5 : 0),
    metin: (fs) => L("🩸 {0} kaşından kan akıyor, gözünü kırpıştırıyor.", [fs.oAd]),
    secenekler: () => [
      { ad: L("Kesiği hedefle"), aciklama: L("Dirsek ve jab: doktor durdurabilir, ama gardın açılır."), apply: (fs) => ((fs.oHasar = clamp(fs.oHasar + 7, 0, 100)), (fs.pHasar = clamp(fs.pHasar + 3, 0, 100)), L("Kaşa üst üste vurdun. Sen de bir tane yedin.")) },
      { ad: L("Planına devam"), aciklama: L("Kan kendi işini görsün."), apply: (fs) => (boost(fs, 0.02, 2), L("Sakin kaldın.")) },
    ],
  },
  {
    tip: 'rakip_yorgun',
    agirlik: (fs) => (fs.oKondisyon < 50 ? 4 : 0),
    metin: (fs) => pick([L("😮‍💨 {0} ağzı açık nefes alıyor, elleri düştü!", [fs.oAd]), L("😮‍💨 {0} yavaşladı. Tank boşalıyor!", [fs.oAd])]),
    secenekler: () => [
      { ad: L("Bas! Şimdi!"), aciklama: L("Yorgun rakibi boğ. Sen de yorulursun."), apply: (fs) => (setTac(fs, 'baski'), boost(fs, 0.07, 2), tired(fs, -5), L("Üstüne yürüyorsun!")) },
      { ad: L("Yere indir"), aciklama: L("Güreşin iyiyse yorgun bacaklar dayanmaz."), apply: (fs) => (setTac(fs, 'takedown'), outWrestle(fs) ? (boost(fs, 0.07, 2), L("Bacaklarını kilitledin!")) : (boost(fs, -0.03, 1), L("Yorgun ama hâlâ güçlü, sprawl ile savundu."))) },
      { ad: L("Sabırla puan topla"), aciklama: L("Risk yok, küçük kazanç."), apply: (fs) => (setTac(fs, 'mesafe'), boost(fs, 0.02, 2), L("Jablarla puan topluyorsun.")) },
    ],
  },
  {
    tip: 'kose',
    agirlik: () => 1.5,
    metin: (fs) => L("📣 Köşenden {0} bağırıyor: “{1}!”", [fs.koseAdi, TACTICS[counterOf(fs.rakipTaktik!)].ad.toLocaleUpperCase(LOC)]),
    secenekler: (fs) => [
      { ad: L("Hocanı dinle"), aciklama: L("{0} taktiğine geç.", [TACTICS[counterOf(fs.rakipTaktik!)].ad]), apply: (fs2) => (setTac(fs2, counterOf(fs2.rakipTaktik!)), boost(fs2, 0.03, 2), L("Köşenin talimatını uyguluyorsun.")) },
      { ad: L("Kendi planına sadık kal"), aciklama: L("Hissine güven."), apply: () => L("Kendi oyununu oynamaya devam ediyorsun.") },
    ],
  },
  {
    tip: 'kafes',
    agirlik: (fs) => (fs.pPuan > fs.oPuan ? 2 : 0.3),
    metin: (fs) => pick([L("🔒 {0} sırtını kafese verdi, kaçacak yeri yok!", [fs.oAd]), L("🔒 {0} kafese sıkıştı!", [fs.oAd])]),
    secenekler: () => [
      { ad: L("Dirsek ve diz yağdır"), aciklama: L("Kısa mesafede acımasız ol. Çok yorar."), apply: (fs) => (setTac(fs, 'clinch'), boost(fs, 0.07, 1), tired(fs, -6), L("Clinch’te kısa mesafeden vuruyorsun!")) },
      { ad: L("Takedown’a dal"), aciklama: L("Güreşin iyiyse kafese yaslayıp indir."), apply: (fs) => (setTac(fs, 'takedown'), outWrestle(fs) ? (boost(fs, 0.07, 1), L("Kafese yaslayıp bacaklara indin!")) : (boost(fs, -0.04, 1), L("Kafeste döndü, sen açıkta kaldın."))) },
      { ad: L("Ortaya dön"), aciklama: L("Kontrolü koru."), apply: (fs) => (setTac(fs, 'mesafe'), boost(fs, 0.01, 2), L("Hexagonun ortasını alıyorsun.")) },
    ],
  },
  {
    tip: 'kesik',
    agirlik: (fs) => (fs.kesik ? 2.5 : 0),
    metin: () => L("🩸 Kan gözüne akıyor, görüşün bulanıklaşıyor!"),
    secenekler: () => [
      { ad: L("Savunmaya çekil"), aciklama: L("Kesik büyümesin. Puan kaybedersin."), apply: (fs) => (setTac(fs, 'mesafe'), boost(fs, -0.02, 2), L("Gardını yükseltip mesafe açıyorsun.")) },
      { ad: L("Kan seni coşturdu: saldır!"), aciklama: L("Doktor gelmeden bitir. Daha çok darbe alırsın."), apply: (fs) => (setTac(fs, 'baski'), boost(fs, 0.05, 1), (fs.pHasar = clamp(fs.pHasar + 4, 0, 100)), L("Kanlar içinde ileri yürüyorsun!")) },
      { ad: L("Clinch’e gir"), aciklama: L("Zaman kazan."), apply: (fs) => (setTac(fs, 'clinch'), L("Rakibe sarılıp zamanı öldürüyorsun.")) },
    ],
  },
  {
    tip: 'acik',
    agirlik: () => 1,
    metin: (fs) => pick([L("🎯 {0} vuruştan önce omzunu düşürüyor. Bir açık gördün… ya da bu bir yem.", [fs.oAd]), L("🎯 {0} sol tekmeden sonra hep aynı yere dönüyor.", [fs.oAd])]),
    secenekler: () => [
      { ad: L("Zamanla ve vur"), aciklama: L("Dövüş zekân yüksekse tuzağı çözersin."), apply: (fs) => (chance(0.45 + (fs.pStats.iq - oStats(fs).iq) / 150) ? (boost(fs, 0.1, 1), L("Tam zamanında! Açığı yakaladın.")) : (boost(fs, -0.07, 1), L("Yemdi! Kontraya yakalandın."))) },
      { ad: L("Riske girme"), aciklama: L("Belki de bir yem."), apply: () => L("Temkinli kalıyorsun.") },
    ],
  },
  {
    tip: 'seyirci',
    agirlik: (fs) => (fs.raunt >= 2 ? 0.8 : 0.2),
    metin: () => L("🏟️ Salon ayakta, adını bağırıyor!"),
    secenekler: () => [
      { ad: L("Şov yap"), aciklama: L("Ellerini indir, rakibi davet et. Popülerlik getirir, risklidir."), apply: (fs) => ((fs.sov = (fs.sov ?? 0) + 1), boost(fs, -0.05, 1), L("Ellerini indirip rakibini çağırdın! Salon yıkılıyor!")) },
      { ad: L("Odağını koru"), aciklama: L("Gürültüyü duyma."), apply: (fs) => (boost(fs, 0.01, 2), L("Sadece rakibine bakıyorsun.")) },
    ],
  },
  {
    tip: 'provokasyon',
    agirlik: (fs) => (TRASHY.includes(fs.opp.kisilik) ? 1.6 : 0),
    metin: (fs) => pick([L("😤 {0} kafeste sana laf atıyor, gülüyor!", [fs.oAd]), L("😤 {0} ellerini indirip seni çağırıyor!", [fs.oAd])]),
    secenekler: () => [
      { ad: L("Soğukkanlı kal"), aciklama: L("Onun oyununa gelme."), apply: (fs) => (boost(fs, 0.03, 2), L("Duygularını kontrol ettin, zekânla dövüşüyorsun.")) },
      { ad: L("Kapışmaya gir!"), aciklama: L("Göster ona. İki taraf da hasar alır."), apply: (fs) => (setTac(fs, 'baski'), (fs.pHasar = clamp(fs.pHasar + 3, 0, 100)), (fs.oHasar = clamp(fs.oHasar + 4, 0, 100)), L("Ortada kapışma başladı!")) },
    ],
  },
  {
    tip: 'rakipKose',
    agirlik: (fs) => (fs.raunt >= 1 ? 0.9 : 0),
    metin: (fs) => {
      const t = pick(['baski', 'takedown', 'kontra', 'clinch'] as Tactic[]);
      fs.duyulan = t;
      return L("🔊 Rakibin köşesinden bağırıyorlar: “{0}!” Ne yapacağını duydun.", [TACTICS[t].ad.toLocaleUpperCase(LOC)]);
    },
    secenekler: () => [
      { ad: L("Hazırlıklı ol"), aciklama: L("Duyduğuna karşı taktiğe geç."), apply: (fs) => { const t = fs.duyulan ?? 'baski'; fs.rakipTaktik = t; setTac(fs, counterOf(t)); boost(fs, 0.06, 2); return L("Tam beklediğin gibi geldi, hazırdın!"); } },
      { ad: L("Blöf olabilir, planına devam"), aciklama: L("Köşeler bazen kasten bağırır."), apply: () => L("Kendi planına sadık kaldın.") },
    ],
  },
  {
    tip: 'ekipman',
    agirlik: () => 0.35,
    metin: (fs) => pick([L("🦷 {0} dişliğini düşürdü! Hakem maçı birkaç saniye durdurdu.", [fs.oAd]), L("🧤 {0} eldiven bandı açıldı, hakem araya girdi.", [fs.oAd]), L("🧤 Senin eldiven bandın sökülüyor! Hakem maçı durdurdu.")]),
    secenekler: () => [
      { ad: L("Nefeslen, toparlan"), aciklama: L("Kısa arayı dinlenmek için kullan."), apply: (fs) => (tired(fs, 6), L("Derin nefesler aldın, bacakların geri geldi.")) },
      { ad: L("Köşene bak, plan sor"), aciklama: L("Hocandan hızlı bir taktik al."), apply: (fs) => (setTac(fs, counterOf(fs.rakipTaktik!)), boost(fs, 0.03, 2), L("Hocan tek kelime söyledi; tam yerinde.")) },
    ],
  },
];

/**
 * Dövüş sporları liginde karar anları: o sporda anlamlı olanlar ve kurala aykırı seçenekleri çıkarılmış hâli.
 * Değer: çıkarılan seçeneklerin sırası (boş = hepsi kalır). Listede olmayan karar anı o sporda çıkmaz.
 */
const DEC_RULES: Record<import('./sportRules').Sport, Partial<Record<string, number[]>>> = {
  boks: { kontra_firsat: [2], nefes: [2], kes_zorla: [], rakip_yorgun: [1], acik: [], seyirci: [], provokasyon: [], kesik: [2] },
  muaythai: { kontra_firsat: [2], nefes: [], bacak_sok: [1], kes_zorla: [], rakip_yorgun: [1], acik: [], seyirci: [], provokasyon: [], kesik: [] },
  grappling: { nefes: [0], rakip_yorgun: [0, 2], seyirci: [], sub_karar: [] },
  gures: { nefes: [0], rakip_yorgun: [0, 2], seyirci: [] },
  ciplak: { kontra_firsat: [2], nefes: [2], kes_zorla: [], rakip_yorgun: [1], acik: [], seyirci: [], provokasyon: [], kesik: [2] },
};
/** Karar anının bu maçtaki seçenekleri (lig kuralına göre süzülmüş; gösterim ve uygulama aynı listeyi kullanır) */
function decOptions(fs: FightState, d: DecDef): DecOpt[] {
  const all = d.secenekler(fs);
  const k = fs.mods.kural;
  if (!k) return all;
  const out = DEC_RULES[k][d.tip] ?? [];
  // Grappling'de yerdeki karar anında ground & pound seçeneği çıkar
  const extra = k === 'grappling' && d.tip === 'sub_karar' ? all.map((o, i) => (/ground|pound/i.test(o.ad) ? i : -1)).filter((i) => i >= 0) : [];
  return all.filter((_, i) => !out.includes(i) && !extra.includes(i));
}

/** Anlar arasında, bekleme süresi dolduysa ~%30 ihtimalle bağlama uygun bir karar anı çıkar. */
/** Raunt çalma: başa baş giden rauntun son 30 saniyesinde köşe "patla mı, sakin mi?" diye sorar. */
function lastSeconds(fs: FightState): boolean {
  if (fs.sonSaniye === fs.raunt || fs.durum !== 'taktik') return false;
  if (Math.abs(fs.pPuan - fs.oPuan) > 1.4 || !chance(0.5)) return false;
  const d = DECISIONS.find((x) => x.tip === 'son30')!;
  fs.sonSaniye = fs.raunt;
  fs.karar = { tip: d.tip, metin: d.metin(fs), secenekler: decOptions(fs, d).map(({ ad, aciklama }) => ({ ad, aciklama })) };
  fs.durum = 'karar';
  fs.kararSayac = 0;
  return true;
}

function maybeDecision(fs: FightState): boolean {
  if ((fs.kararSayac ?? 0) < 2 || !chance(0.3)) return false;
  const k = fs.mods.kural;
  const pool = DECISIONS.filter((d) => !k || DEC_RULES[k][d.tip] !== undefined)
    .map((d) => [d, d.agirlik(fs)] as [DecDef, number])
    .filter(([d, w]) => w > 0 && decOptions(fs, d).length >= 2);
  if (!pool.length) return false;
  const d = weighted(pool);
  fs.karar = { tip: d.tip, metin: d.metin(fs), secenekler: decOptions(fs, d).map(({ ad, aciklama }) => ({ ad, aciklama })) };
  fs.durum = 'karar';
  fs.kararSayac = 0;
  return true;
}

export function resolveDecision(prev: FightState, idx: number): FightState {
  const fs = clone(prev);
  const d = DECISIONS.find((x) => x.tip === fs.karar?.tip);
  const opt = d ? decOptions(fs, d)[idx] : undefined;
  fs.karar = null;
  fs.durum = 'taktik';
  if (opt) fs.log.push(`➤ ${opt.apply(fs)}`);
  // Özel hareket maçı bitirmiş ya da kritik an açmış olabilir.
  if (fs.durum === 'taktik') runBeats(fs);
  return fs;
}

export function chooseTactic(prev: FightState, t: Tactic): FightState {
  const fs = clone(prev);
  t = legalTactic(fs.mods.kural, t);
  // Rakip, oyuncunun bu raunt ne seçtiğini bilmeden (yalnızca geçmişe bakarak) kararını verir.
  fs.rakipTaktik = oppTactic(fs);
  const hist = fs.oyuncuTaktikGecmisi ?? [];
  const rep = streak(hist, t);
  fs.okunma = rep * 0.045 * (fs.mods.kimlik === 'taktisyen' ? 0.7 : 1) * (fs.mods.okunma ?? 1);
  hist.push(t);
  fs.oyuncuTaktikGecmisi = hist;
  fs.taktik = t;
  fs.rakipTaktikGecmisi.push(fs.rakipTaktik);
  fs.log = [L("— {0}. RAUNT — Sen: {1}", [fs.raunt, tacticText(fs.mods.kural, t).ad])];
  fs.anlar = [{ i: 1, pP: 0, oP: 0, pH: fs.pHasar, oH: fs.oHasar, pK: fs.pKondisyon, oK: fs.oKondisyon, dk: 0 }];
  if (rep > 0) fs.log.push(L("🧠 {0} bu hamleyi bekliyordu. Aynı oyunu {1}. kez oynamak seni öngörülebilir yapıyor.", [fs.oAd, rep + 1]));
  runBeats(fs);
  return fs;
}

/** Canlı raunt: rakip taktiğini seçer, raunt gerçek zamanlı oynanmak üzere bekler (beats koşulmaz). */
export function startLiveRound(prev: FightState, t: Tactic): FightState {
  const fs = clone(prev);
  t = legalTactic(fs.mods.kural, t);
  fs.rakipTaktik = oppTactic(fs);
  const hist = fs.oyuncuTaktikGecmisi ?? [];
  hist.push(t);
  fs.oyuncuTaktikGecmisi = hist;
  fs.taktik = t;
  fs.rakipTaktikGecmisi.push(fs.rakipTaktik);
  fs.log = [L("— {0}. RAUNT — Sen: {1}", [fs.raunt, tacticText(fs.mods.kural, t).ad])];
  fs.anlar = undefined;
  fs.durum = 'canli';
  return fs;
}

/** Rakibin bu dövüşteki istatistikleri (planlar dahil); canlı motor için. */
export const oppStatsOf = (fs: FightState) => oStats(fs);

/** Canlı raundun sonucunu dövüşe işler: hasar, kondisyon, puan; nakavt ya da raunt sonu/hakem kararı. */
export function applyLiveRound(prev: FightState, r: LiveRoundResult): FightState {
  const fs = clone(prev);
  if (fs.durum !== 'canli') return fs;
  fs.pHasar = clamp(100 - r.pHp, 0, 100);
  fs.oHasar = clamp(100 - r.oHp, 0, 100);
  fs.pKondisyon = clamp(r.pSta, 5, 100);
  fs.oKondisyon = clamp(r.oSta, 5, 100);
  fs.pSubFail = r.subFails;
  // Raunt raunt knockdown kaydı (boks ve Muay Thai'de knockdown rauntu 10-8 yapar)
  fs.rauntKd = [...(fs.rauntKd ?? []), [r.pKd, r.oKd]];
  // Bölgesel hasar: canlı rauntta biriken gövde ve bacak
  for (const [v, govde, bacak] of [['p', r.pGovde, r.pBacak], ['o', r.oGovde, r.oBacak]] as [Side, number, number][]) {
    const once: Bolge = (v === 'o' ? fs.oBolge : fs.pBolge) ?? { govde: 0, bacak: 0 };
    const b: Bolge = { govde: clamp(once.govde + govde, 0, 100), bacak: clamp(once.bacak + bacak, 0, 100) };
    if (v === 'o') fs.oBolge = b;
    else fs.pBolge = b;
    noteRegion(fs, v, once, b);
  }
  if (!fs.oKesik && fs.oHasar > 35 && r.oDealt > 8 && chance(0.2)) {
    fs.oKesik = true;
    fs.log.push(L("🩸 {0} kaşından kan akıyor! Doktor gözünü ayırmıyor.", [fs.oAd]));
    moment(fs, '🩸', L("{0} rakibinin kaşını açtın.", [fs.oAd]), 3, true);
  }
  fs.pPuan = r.pLanded * 0.25 + r.pDealt * 0.18 + r.oKd * 3 + r.pCtrl * 0.12;
  fs.oPuan = r.oLanded * 0.25 + r.oDealt * 0.18 + r.pKd * 3 + r.oCtrl * 0.12;
  // Grappling ve güreş: indirme ve kontrol süresi puanı belirler
  if (fs.mods.kural === 'grappling' || fs.mods.kural === 'gures') {
    fs.pPuan += (r.pTd ?? 0) * 2.5 + r.pCtrl * 0.1;
    fs.oPuan += (r.oTd ?? 0) * 2.5 + r.oCtrl * 0.1;
    if (r.pTd || r.oTd) fs.log.push(L("🤼 İndirme: {0} – {1}", [r.pTd ?? 0, r.oTd ?? 0]));
  }
  fs.vurusSira = BEATS;
  fs.log.push(L("📊 İsabet: {0} – {1} · Verilen hasar: {2} – {3}", [r.pLanded, r.oLanded, Math.round(r.pDealt), Math.round(r.oDealt)]));
  if (r.oKd) fs.log.push(L("💥 {0} {1} kez yere gitti!", [fs.oAd, r.oKd]));
  if (r.pKd) fs.log.push(L("😵 {0} kez sarsıldın.", [r.pKd]));
  if (r.oKd) moment(fs, '💥', r.oKd > 1 ? L("{0} bu raunt {1} kez yere gitti!", [fs.oAd, r.oKd]) : L("{0} yediği yumrukla yere gitti!", [fs.oAd]), 5 + r.oKd, true);
  if (r.pKd && !r.bitis) moment(fs, '💪', L("Sarsıldın ama ayakta kalıp raundu bitirdin."), 4, true);
  if (r.pLanded >= 18 && r.pLanded >= r.oLanded * 2) moment(fs, '🎯', L("{0} isabetli vuruşla raundu domine ettin.", [r.pLanded]), 3, true);
  if (r.pCtrl + r.oCtrl >= 3) fs.log.push(L("🤼 Yerde kontrol: {0} sn – {1} sn", [Math.round(r.pCtrl), Math.round(r.oCtrl)]));
  if (r.bitis) {
    const beat = Math.min(BEATS - 1, Math.floor(r.oran * BEATS));
    const kazanan = r.bitis.kazanan;
    const aciklama =
      r.bitis.yontem === 'SUB' && fs.mods.kural === 'gures'
        ? kazanan === 'p'
          ? L("🤼 TUŞ! {0} sırtı mindere yapıştı, hakem mindere vurdu!", [fs.oAd])
          : L("🤼 Tuş oldun… sırtın mindere yapıştı.")
        : r.bitis.yontem === 'SUB'
        ? kazanan === 'p'
          ? L("🔒 TAP! {0} kilidin içinde tap attı. Submission!", [fs.oAd])
          : L("🔒 Kilitten çıkamadın… tap attın.")
        : kazanan === 'p'
        ? r.bitis.yontem === 'KO'
          ? L("💥 NAKAVT! {0} yere serildi, hakem saymaya bile gerek görmedi!", [fs.oAd])
          : L("🛑 Hakem araya girdi! {0} kendini savunamıyor. TKO!", [fs.oAd])
        : r.bitis.yontem === 'KO'
          ? L("💥 Işıklar söndü… {0} seni nakavt etti.", [fs.oAd])
          : L("🛑 Hakem maçı durdurdu. {0} TKO ile kazandı.", [fs.oAd]);
    finish(fs, kazanan, r.bitis.yontem, aciklama, beat);
    return fs;
  }
  endRound(fs);
  return fs;
}

/**
 * Kritik anı çözer. q: oyuncunun elle oynanan andaki performansı (0–1; 0.5 = nötr/otomatik).
 * İyi performans bitirme, kurtulma ve kaçma şansını yaklaşık ±%30 değiştirir.
 */
export function resolveCritical(prev: FightState, choice: number, q = 0.5): FightState {
  const fs = clone(prev);
  const qq = clamp(q, 0, 1);
  const up = 0.7 + 0.6 * qq; // iyi oynayınca 1.3'e, kötüde 0.7'ye
  const down = 1.3 - 0.6 * qq;
  const add = (qq - 0.5) * 0.45;
  const kind = fs.kritik!;
  const b = fs.vurusSira - 1;
  const P = sideDom(fs, 'p');
  const O = sideDom(fs, 'o');
  const o = oStats(fs);
  fs.kritik = null;
  fs.durum = 'taktik';

  if (kind === 'rakipSersem') {
    const fp = clamp((0.4 + (fs.pStats.vurus - o.cene) / 140 + fs.oHasar / 200 + bestLevel(fs.mods.teknik, 'vurus') * 0.012) * up, 0.1, 0.92);
    if (choice === 0) {
      drain(fs, 'p', 'baski', 6);
      if (chance(fp)) {
        const ko = chance(0.4);
        finish(fs, 'p', ko ? 'KO' : 'TKO',
          ko
            ? L("🔥 {0} üstüne çullanıyor, son yumruk {1} dövüşçüsünü kafesin zeminine gömüyor! NAKAVT!", [fs.pAd, fs.oAd])
            : L("🔥 {0} yağmur gibi yumruk indiriyor, {1} karşılık veremiyor, hakem araya giriyor! TKO!", [fs.pAd, fs.oAd]),
          b);
        return fs;
      }
      if (chance((0.25 + O.power / 400) * down)) {
        fs.log.push(L("😱 {0} umutsuz bir kontra savurdu ve TAM İSABET! Durum tersine döndü!", [fs.oAd]));
        moment(fs, '😱', L("Bitirmek üzereyken {0} umutsuz bir kontrayla seni yakaladı.", [fs.oAd]), 5, false);
        addDmg(fs, 'p', 12);
        if (rockCheck(fs, 'p', 14, b)) return fs;
      } else {
        fs.log.push(L("{0} bir şekilde ayakta kaldı, zili bekliyor. Sen de çok yoruldun.", [fs.oAd]));
        addDmg(fs, 'o', 8);
        addPts(fs, 'p', 2);
      }
    } else if (choice === 1) {
      drain(fs, 'p', 'baski');
      if (chance(fp * 0.45)) {
        finish(fs, 'p', 'TKO', L("🎯 {0} hedef seçerek vuruyor, sağ-sol-sağ… hakem yeter diyor! TKO!", [fs.pAd]), b);
        return fs;
      }
      fs.log.push(L("{0} kontrollü vuruşlarla puan topluyor, rakip toparlanmaya çalışıyor.", [fs.pAd]));
      addDmg(fs, 'o', 10);
      addPts(fs, 'p', 2.5);
    } else {
      // Zaten yerdeyse takedown'a gerek yok, doğrudan ground & pound.
      const tdOk = fs.yerde || chance(clamp(0.55 + (P.wrestling - O.wrestling) / 80, 0.3, 0.92));
      if (!tdOk) {
        fs.log.push(L("{0} yere indirmek için daldı ama rakip son gücüyle savundu. Fırsat kaçtı.", [fs.pAd]));
        addPts(fs, 'p', 1);
      } else if (chance(fp * 0.85 * refFx(fs).stop)) {
        finish(fs, 'p', 'TKO', L("🔨 {0} yerde mount aldı, ground and pound yağdırıyor, hakem durdurdu! TKO!", [fs.pAd]), b);
        return fs;
      } else if (chance(clamp(0.25 + (P.grappling - O.grappling) / 90, 0.08, 0.6))) {
        const sub = pickTech(fs.mods.teknik, 'sub').ad;
        finish(fs, 'p', 'SUB', L("🔒 {0} sersem rakibin sırtını aldı ve {1} ile tap attırdı!", [fs.pAd, sub]), b);
        return fs;
      } else {
        fs.log.push(L("{0} yerde ağır vuruyor ama {1} bir şekilde hayatta kalıyor.", [fs.pAd, fs.oAd]));
        addDmg(fs, 'o', 9);
        addPts(fs, 'p', 2.5);
      }
    }
  } else if (kind === 'sarsildin') {
    const fp = clamp((0.42 + (o.vurus - fs.pStats.cene) / 140 + fs.pHasar / 200) * down, 0.1, 0.9);
    let survive: number;
    if (choice === 0) survive = 0.62 + (P.wrestling - O.striking) / 180 + fs.pStats.cene / 400;
    else if (choice === 1) survive = 0.55 + (fs.pStats.hiz - o.hiz) / 150 + fs.pKondisyon / 500;
    else survive = 0.4;
    // Gong yakın: hayatta kalmak için yalnızca birkaç saniye dayanmak yeter
    const gong = !!fs.gongYakin;
    fs.gongYakin = false;
    if (gong && choice !== 2) survive += 0.25;
    if (choice === 2 && chance(0.3 + (P.power - O.power) / 250 + add * 0.7)) {
      fs.log.push(L("🔥 İnanılmaz! Sarsılmışken savurduğun sağ el {0} dövüşçüsünü de sarstı!", [fs.oAd]));
      moment(fs, '🔥', L("Sarsılmışken savurduğun sağ el {0} dövüşçüsünü de sarstı!", [fs.oAd]), 7, true);
      addDmg(fs, 'o', 13);
      if (rockCheck(fs, 'o', 16, b)) return fs;
    } else if (chance(clamp(survive + add, 0.12, 0.93))) {
      if (gong) {
        fs.log.push(L("🔔 GONG! Son saniyelere tutundun, gong seni kurtardı. Köşene yürürken bacakların titriyor."));
        moment(fs, '🔔', L("{0}. rauntta yıkılmak üzereydin, gong seni kurtardı.", [fs.raunt]), 5, true);
      } else moment(fs, '💪', L("Ağır sarsıldın ama dişini sıkıp raundu kurtardın."), 4, true);
      fs.log.push(
        choice === 0
          ? L("Rakibine sarıldın, kafanı yasladın. Saniyeler geçiyor… toparlanıyorsun.")
          : choice === 1
            ? L("Ayakların seni taşıdı. Kafes boyunca dönüp mesafe açtın, kafan netleşiyor.")
            : L("Karşılık vermeye çalıştın, isabet etmedi ama o da bitiremedi. Hayattasın!"),
      );
      addPts(fs, 'o', 1.5);
      drain(fs, 'p', 'clinch');
    } else if (chance(fp)) {
      const ko = chance(0.45);
      finish(fs, 'o', ko ? 'KO' : 'TKO',
        ko
          ? L("💀 {0} son darbeyi indirdi. Bilinçsiz yere yığıldın. NAKAVT.", [fs.oAd])
          : L("💀 {0} yumruk yağdırıyor, kendini savunamıyorsun. Hakem durdurdu. TKO.", [fs.oAd]),
        b);
      return fs;
    } else {
      fs.log.push(L("Ağır darbeler aldın ama ayaktasın. Zil seni kurtarmak zorunda."));
      addDmg(fs, 'p', 10);
      addPts(fs, 'o', 2.5);
    }
  } else if (kind === 'subFirsat') {
    if (choice === 0) {
      // Hasarsız ve taze rakip kolay tap atmaz: hasar ve yorgunluk belirleyici; basma oyunu ±%14
      const sp = clamp(0.22 + (P.grappling - O.grappling) / 90 + (100 - fs.oKondisyon) / 330 + fs.oHasar / 260 + techLv(fs, subFromText(fs.subAdi)?.id) * 0.03 + add * 0.6, 0.06, 0.9);
      drain(fs, 'p', 'clinch', 3);
      if (chance(sp)) {
        finish(fs, 'p', 'SUB', L("🔒 {0} {1} kilidini sonuna kadar sıktı… {2} TAP ATTI!", [fs.pAd, fs.subAdi, fs.oAd]), b);
        return fs;
      }
      fs.log.push(L("{0} son anda {1} kilidinden sıyrıldı ve ayağa kalktı!", [fs.oAd, fs.subAdi]));
      moment(fs, '🔓', L("{0} kilidini sonuna kadar sıktın, {1} son anda kurtuldu.", [fs.subAdi, fs.oAd]), 3, true);
      addPts(fs, 'p', 1);
    } else {
      if (strikesAllowed(fs.mods.kural)) {
        fs.log.push(L("{0} riske girmiyor, üstte kalıp dirsek ve yumrukla puan topluyor.", [fs.pAd]));
        addPts(fs, 'p', 2);
        addDmg(fs, 'o', 5);
      } else {
        fs.log.push(L("{0} riske girmiyor, üstte ağırlığını verip pozisyon puanı topluyor.", [fs.pAd]));
        addPts(fs, 'p', 2);
        drain(fs, 'o', 'clinch', 4);
      }
    }
  } else if (kind === 'subTehlike') {
    if (choice === 2) {
      finish(fs, 'o', 'SUB', L("Tap attın. {0} {1} ile kazandı. Acı ama sağlıklısın.", [fs.oAd, fs.subAdi]), b);
      return fs;
    }
    const ep =
      choice === 0
        ? 0.55 + (P.grappling - O.grappling) / 90 + fs.pStats.iq / 500
        : 0.48 + (P.wrestling - O.grappling) / 90 + fs.pKondisyon / 400;
    if (choice === 1) drain(fs, 'p', 'baski', 8);
    if (chance(clamp(ep + add, 0.1, 0.93))) {
      fs.log.push(
        choice === 0
          ? L("Elleri kontrol ettin, açıyı kırdın ve {0} kilidinden çıktın!", [fs.subAdi])
          : L("Patlayıcı bir köprüyle sıyrıldın ve üste geçtin! Seyirci çıldırıyor!"),
      );
      if (choice === 1) addPts(fs, 'p', 1.5);
    } else {
      const kirik = chance(0.4);
      finish(fs, 'o', 'SUB',
        kirik
          ? L("🦴 Tap atmayı reddettin… bir çıtırtı. Hakem durdurdu. {0} {1} ile kazandı.", [fs.oAd, fs.subAdi])
          : L("Kilidi açamadın. {0} {1} ile seni tap attırdı.", [fs.oAd, fs.subAdi]),
        b, kirik);
      return fs;
    }
  }
  runBeats(fs);
  return fs;
}

function endRound(fs: FightState) {
  // Islıklayan salon: jüri kaçan, bekleyen tarafı cezalandırır.
  if ((fs.salon ?? 50) <= 25 && fs.taktik !== fs.rakipTaktik && (fs.taktik === 'mesafe' || fs.rakipTaktik === 'mesafe')) {
    const kacan: Side = fs.taktik === 'mesafe' ? 'p' : 'o';
    if (kacan === 'p') fs.pPuan -= 0.8;
    else fs.oPuan -= 0.8;
    fs.log.push(kacan === 'p' ? L("📢 Islıklar sana: jüri geri çekilen tarafı cezalandırdı.") : L("📢 Islıklar {0} için: jüri geri çekilen tarafı cezalandırdı.", [fs.oAd]));
  }
  if (fs.salon != null) fs.salon = Math.round(fs.salon + (50 - fs.salon) * 0.3);
  const diff = fs.pPuan - fs.oPuan;
  fs.rauntFarklari.push(Math.round(diff * 10) / 10);
  // Taktik izlemede raunt raunt knockdown (canlı maçta applyLiveRound yazar): 10-8 için
  if ((fs.rauntKd?.length ?? 0) < fs.rauntFarklari.length) {
    const prevP = (fs.rauntKd ?? []).reduce((a, k) => a + k[0], 0);
    const prevO = (fs.rauntKd ?? []).reduce((a, k) => a + k[1], 0);
    fs.rauntKd = [...(fs.rauntKd ?? []), [Math.max(0, fs.pKnockdown - prevP), Math.max(0, fs.oKnockdown - prevO)]];
  }
  fs.pPuan = 0;
  fs.oPuan = 0;
  fs.log.push(L("🔔 {0}. raunt bitti.", [fs.raunt]));
  if (fs.raunt >= fs.maxRaunt) {
    decision(fs);
    return;
  }
  // Köşe durdurmaları
  const bakim = fs.kesikBakim ? 0.5 : 1;
  fs.kesikBakim = false;
  if (fs.kesik && fs.pHasar > 70 && chance(0.2 * (1 - (fs.mods.cutman ?? 0) * 0.3) * bakim)) {
    finish(fs, 'o', 'TKO', L("🩺 Ringside doktoru kesiğe bakıp başını salladı. Maç durduruldu. Doktor kararıyla TKO."), 2);
    return;
  }
  if (fs.oHasar > 78 && chance(0.15 * refFx(fs).stop)) {
    finish(fs, 'p', 'TKO', L("🏳️ {0} köşesi havlu attı! Rakip raunda çıkamıyor. TKO!", [fs.oAd]), 2);
    return;
  }
  // Bölgesel durdurmalar: açılan kaş ve taşımayan bacak
  if (fs.oKesik && fs.oHasar > 70 && chance(0.15)) {
    finish(fs, 'p', 'TKO', L("🩺 Doktor {0} kaşına baktı ve başını salladı. Maç durduruldu, TKO!", [fs.oAd]), 2);
    return;
  }
  if ((fs.oBolge?.bacak ?? 0) >= 75 && chance(0.15)) {
    finish(fs, 'p', 'TKO', L("🦵 {0} ayağa kalkamıyor, bacağı taşımıyor. Hakem maçı bitirdi, TKO!", [fs.oAd]), 2);
    return;
  }
  if ((fs.pBolge?.bacak ?? 0) >= 75 && chance(0.15)) {
    finish(fs, 'o', 'TKO', L("🦵 Bacağın artık taşımıyor. Köşen doktorla konuştu, maç durduruldu."), 2);
    return;
  }
  const hileli = exploited(fs);
  if (hileli && (fs.taktikBasari[fs.taktik!] ?? 0) > 0 && !fs.opp.huyBilinen?.includes(hileli)) moment(fs, '🎯', L("{0} zaafını buldun: {1}.", [fs.oAd, HABITS[hileli].ad().toLocaleLowerCase(LOC)]), 4, true);
  // Raunt arası dinlenme: kısmi toparlanma. Yorgunluk birikir, her rauntta tavan düşer.
  const tavan = (k: number) => 100 - fs.raunt * (9 - k / 20);
  fs.pKondisyon = clamp(Math.min(fs.pKondisyon + 3 + fs.pStats.kondisyon * 0.08, tavan(fs.pStats.kondisyon)), 5, 100);
  fs.oKondisyon = clamp(Math.min(fs.oKondisyon + 3 + oStats(fs).kondisyon * 0.08, tavan(oStats(fs).kondisyon)), 5, 100);
  fs.kose = cornerAdvice(fs, diff);
  // Köşe rakibi izler: işe yarayan huy önce fark edilir.
  const fark = (hileli ? 0.7 : 0.3) + (fs.mods.kimlik === 'taktisyen' ? 0.2 : 0);
  if (chance(fark)) {
    const not = revealInFight(fs, hileli);
    if (not) fs.kose += `\n${fs.koseAdi}: ${not}`;
  }
  fs.durum = 'rauntSonu';
}

/** Sonraki raunda geç. Taktik verilirse raunt hemen o taktikle akmaya başlar. */
/** Raunt arası nefes: zamanlama kalitesine göre kondisyon +1..+3 (raunt başına bir kez). */
export function cornerBreath(prev: FightState, q: number): FightState {
  if (prev.nefesRaunt === prev.raunt) return prev;
  const fs = clone(prev);
  fs.nefesRaunt = fs.raunt;
  fs.nefesQ = q;
  fs.pKondisyon = clamp(fs.pKondisyon + Math.round(1 + 2 * clamp(q, 0, 1)), 5, 100);
  return fs;
}

/** Köşe molası: son raunttan önce geride ya da yorgunsan reklamla bir kez teklif edilir. */
export function canCornerBoost(fs: FightState) {
  if (fs.durum !== 'rauntSonu' || fs.koseMolasi || fs.raunt + 1 !== fs.maxRaunt) return false;
  const lost = fs.rauntFarklari.filter((d) => d < 0).length;
  const won = fs.rauntFarklari.filter((d) => d > 0).length;
  return lost > won || fs.pKondisyon < 50;
}
/** Köşe molası ödülü: kondisyon +25 (en fazla 100). */
export function cornerBoost(prev: FightState): FightState {
  if (!canCornerBoost(prev)) return prev;
  const fs = clone(prev);
  fs.koseMolasi = true;
  fs.pKondisyon = clamp(fs.pKondisyon + 25, 5, 100);
  return fs;
}

/** Cutman'e yardım: başarılıysa bir sonraki doktor kontrolünde durdurma riski yarıya iner. */
export function cornerCut(prev: FightState, ok: boolean): FightState {
  if (prev.kesikRaunt === prev.raunt) return prev;
  const fs = clone(prev);
  fs.kesikRaunt = fs.raunt;
  fs.kesikBakim = ok;
  return fs;
}

export function nextRound(prev: FightState, t?: Tactic): FightState {
  const fs = clone(prev);
  fs.raunt++;
  fs.vurusSira = 0;
  fs.kose = null;
  fs.log = [];
  fs.durum = 'taktik';
  fs.anlik = undefined;
  return t ? chooseTactic(fs, t) : fs;
}

/** Bu farkın altındaki rauntlar başa baş sayılır: ekranda gri görünür, hakemler bölünebilir. */
export const YAKIN_RAUNT = 0.5;

function decision(fs: FightState) {
  // Boks ve Muay Thai: her knockdown o raundu bir puan daha düşürür (10-8, 10-7)
  const kdRule = fs.mods.kural === 'boks' || fs.mods.kural === 'muaythai' || fs.mods.kural === 'ciplak';
  const judges = [0, 1, 2].map(() => {
    let p = 0;
    let o = 0;
    fs.rauntFarklari.forEach((d, i) => {
      // Net rauntlarda hakemler ekranda gösterilen kazananı verir; yalnızca başa baş rauntlarda yorum farkı olur.
      const seen = Math.abs(d) >= YAKIN_RAUNT ? d : d + noise(YAKIN_RAUNT);
      let rp: number;
      let ro: number;
      if (Math.abs(seen) < 0.05) {
        rp = 10;
        ro = 10;
      } else if (seen > 0) {
        rp = 10;
        ro = seen > 9 ? 8 : 9;
      } else {
        ro = 10;
        rp = seen < -9 ? 8 : 9;
      }
      const kd = kdRule ? fs.rauntKd?.[i] : undefined;
      if (kd) {
        rp = Math.max(7, rp - kd[0]);
        ro = Math.max(7, ro - kd[1]);
        // Knockdown'a rağmen raundu alan taraf 10'u korur
        if (rp > ro) rp = 10;
        else if (ro > rp) ro = 10;
      }
      p += rp;
      o += ro;
    });
    return { p, o };
  });
  const pw = judges.filter((j) => j.p > j.o).length;
  const ow = judges.filter((j) => j.o > j.p).length;
  const kartlar = judges.map((j) => `${j.p}-${j.o}`).join(', ');
  let kazanan: FightResult['kazanan'];
  let yontem: Method;
  if (pw === 3 || ow === 3) {
    kazanan = pw === 3 ? 'p' : 'o';
    yontem = 'UD';
  } else if (pw === 2 || ow === 2) {
    kazanan = pw === 2 ? 'p' : 'o';
    yontem = pw + ow === 3 ? 'SD' : 'MD';
  } else {
    kazanan = 'berabere';
    yontem = 'DRAW';
  }
  const yontemAd = { UD: L("oybirliğiyle"), SD: L("ayrık kararla"), MD: L("çoğunluk kararıyla") } as Record<string, string>;
  const aciklama =
    kazanan === 'berabere'
      ? L("⚖️ Hakem kartları: {0}. BERABERE!", [kartlar])
      : kazanan === 'p'
        ? L("🏁 Hakem kartları: {0}. {1} {2} kazandı!", [kartlar, fs.pAd, yontemAd[yontem]])
        : L("🏁 Hakem kartları: {0}. {1} {2} kazandı.", [kartlar, fs.oAd, yontemAd[yontem]]);
  fs.sonuc = { kazanan, yontem, raunt: fs.maxRaunt, sure: '5:00', aciklama, kartlar };
  fs.durum = 'bitti';
  fs.log.push(aciklama);
}

// ---------- Köşe ----------

/** Ligde köşe zaafı söylerken bakılan istatistikler */
const SPORT_STAT_KEYS: Record<import('./sportRules').Sport, import('./types').StatKey[]> = { boks: ['vurus', 'hiz', 'cene', 'kondisyon', 'iq'], muaythai: ['vurus', 'hiz', 'cene', 'kondisyon', 'iq'], grappling: ['gures', 'yer', 'kondisyon', 'iq'], gures: ['gures', 'kondisyon', 'iq', 'yer'], ciplak: ['vurus', 'cene', 'hiz', 'kondisyon', 'iq'] };
/** Spora özel köşe cümleleri */
const SPORT_CORNER: Record<import('./sportRules').Sport, () => string[]> = {
  boks: () => [L("Jabı unutma, her şey jabla başlar."), L("Çeneni göğsüne göm, ellerini yukarıda tut."), L("Gövdeye vur, kafa kendiliğinden gelir."), L("İplere yaslanma, ringin ortasında kal."), L("Vur ve çık; orada durma.")],
  muaythai: () => [L("Tekmesini yakala, süpür!"), L("Klinçte ensesini bırakma, dizle!"), L("Ön bacağına low kick, o bacağı öldür."), L("Dirsek mesafesi açıldığında gönder."), L("Teep ile mesafeyi sen belirle.")],
  grappling: () => [L("Önce pozisyon, sonra kilit!"), L("Sırtını mindere verme, kalçanı kaçır!"), L("Kolunu dışarıda bırakıyor, kimura'ya bak."), L("Ağırlığını ver, nefes aldırma."), L("Ayağa kalkmasına izin verme.")],
  ciplak: () => [L("Kaşına vur, kan gözüne aksın!"), L("Yumruğunu sık, bileğini düz tut. Eldiven yok, el kırılır."), L("Klinçte serbest kolunla kısa vur!"), L("Çeneni sakla, burada tek temiz yumruk maçı bitirir."), L("Kesiklerini sil, gözünü açık tut.")],
  gures: () => [L("Bacaklarına dal, puan orada!"), L("Köprü kur, sırtını yere değdirme!"), L("Kafa pozisyonunu kaybetme."), L("Kolunu bağla, belinden kavra!"), L("Çevir onu! Tuşa bir adım kaldı.")],
};

function cornerAdvice(fs: FightState, diff: number): string {
  const lines: string[] = [];
  const c = fs.koseAdi;
  const open =
    diff > 2
      ? [L("Bu raunt bizim, net! Aynen devam."), L("Harika gidiyorsun, bozma sakın!"), L("Onu kırdın, gözlerinden okunuyor!"), L("Temiz raunt. Nefesini topla, aynısı.")]
      : diff > 0
        ? [L("Raundu aldık gibi ama yakındı. Hakemlere bırakma."), L("Önündeyiz ama fark az, uyuma!"), L("İyi ama yeterli değil. Biraz daha bastır."), L("Kartlarda öndeyiz sanırım. Riske girme ama geri de durma.")]
        : diff > -2
          ? [L("Başa baş gidiyor. Bir şeyi değiştirmemiz lazım."), L("Çok yakın bir raunttu, kimin aldığı belli değil."), L("Ortada kaldık. Bu raunt farkı açmalısın."), L("Denk gidiyor, fark yaratacak olan sensin.")]
          : [L("Bu raundu kaybettik, dinle beni! Planı değiştiriyoruz."), L("Uyan! Bu gidişle kartlar onun!"), L("Kötü raunt. Unut onu, sıfırdan başla."), L("Onun oyununu oynuyoruz. Hemen değiştir!")];
  lines.push(`${c}: "${pick(open)}"`);

  const counts = new Map<Tactic, number>();
  fs.rakipTaktikGecmisi.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
  const fav = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (fav) {
    const legal = fs.mods.kural ? SPORT_TACTICS[fs.mods.kural] : (Object.keys(ADV) as Tactic[]);
    const counter = legal.reduce((a, b) => (ADV[b][fav] > ADV[a][fav] ? b : a));
    const favText: Record<Tactic, string> = {
      baski: L("sürekli üstüne yürüyor"),
      kontra: L("geri durup kontra bekliyor"),
      takedown: L("bacaklarına dalıyor"),
      clinch: L("clinch’e girmeye çalışıyor"),
      mesafe: L("dışarıda dans ediyor"),
    };
    const cAd = tacticText(fs.mods.kural, counter).ad;
    lines.push(pick([L("\"Adam {0}. {1} ile cezalandır.\"", [favText[fav], cAd]), L("\"Gördün mü? {0}. Cevabı {1}.\"", [favText[fav], cAd.toLocaleLowerCase(LOC)]), L("\"Hep aynısını yapıyor, {0}. {1}!\"", [favText[fav], cAd])]));
  }
  const o = oStats(fs);
  // Ligde yalnızca o sporda işe yarayan istatistiklerden zaaf söylenir
  const keys = fs.mods.kural ? SPORT_STAT_KEYS[fs.mods.kural] : STAT_KEYS;
  const weak = keys.reduce((a, b) => (o[b] < o[a] ? b : a));
  const sportLine = fs.mods.kural ? SPORT_CORNER[fs.mods.kural] : null;
  if (sportLine && chance(0.6)) lines.push(`"${pick(sportLine())}"`);
  if (chance(0.5)) lines.push(pick([L("\"Unutma, {0} konusunda zayıf. Oraya yüklen.\"", [STAT_LABELS[weak].toLocaleLowerCase(LOC)]), L("\"Zayıf noktası {0}. Oraya git!\"", [STAT_LABELS[weak].toLocaleLowerCase(LOC)]), L("\"{0} tarafını zorla, orada çöküyor.\"", [STAT_LABELS[weak]])]));
  const ph = fs.oyuncuTaktikGecmisi ?? [];
  const cur = ph[ph.length - 1];
  if (cur && streak(ph, cur) >= 2) lines.push(pick([L("\"Hep {0} yapıyorsun, adam seni okudu! Bu raunt başka bir şey dene.\"", [tacticText(fs.mods.kural, cur).ad.toLocaleLowerCase(LOC)]), L("\"Seni çözdü! Ritmi değiştir, başka bir şey göster.\""), L("\"Aynı kaseti çalıyorsun. Onu şaşırt!\"")]));
  else if (cur && streak(ph, cur) === 1 && chance(0.5)) lines.push(pick([L("\"Aynı şeyi tekrar yaparsan seni okur. Onu şaşırt.\""), L("\"Tahmin edilebilir olma. Karıştır.\"")]));
  if (fs.pKondisyon < 45) lines.push(pick([L("\"Nefesin gitmiş! Tempoyu düşür, akıllı dövüş.\""), L("\"Ağzın açık nefes alıyorsun, sakin! Ayaklarını kullan.\""), L("\"Gazın bitiyor, enerjini doğru yerde harca.\"")]));
  if (fs.oKondisyon < 45) lines.push(pick([L("\"O yoruldu! Şimdi bas, şimdi!\""), L("\"Elleri düştü, gördün mü? Şimdi zamanı!\""), L("\"Adam bitmek üzere. Tempoyu artır!\"")]));
  if (fs.pHasar > 55) lines.push(L("\"Çok darbe alıyorsun, ellerini kaldır. Çenen sonsuz değil.\""));
  if (fs.kesik) lines.push(L("Cutman kaşına vazelin sürüyor, kanamayı durdurmaya çalışıyor."));
  return lines.join('\n');
}

export function methodLabel(m: Method) {
  return { KO: 'KO', TKO: 'TKO', SUB: L("Submission"), UD: L("Oybirliği"), SD: L("Ayrık karar"), MD: L("Çoğunluk kararı"), DRAW: L("Beraberlik") }[m];
}

/** 3D MMA maçının sonucu (web3d sahnesi): maç durumu bitmiş olarak işlenir, dövüş sonrası akışı aynı kalır.
 *  3D raundu 60 sn; süre 5 dakikalık rauntlara ölçeklenir. Karar: kalan sağlık farkı azsa bölünmüş karar. */
export function finish3D(prev: FightState, r: { kazanan: 'p' | 'o'; yontem: 'KO' | 'TKO' | 'SUB' | 'KARAR'; raunt: number; sure: number; finishAd?: string; pHp: number; oHp: number }): FightState {
  const fs = clone(prev);
  fs.raunt = Math.max(1, Math.min(fs.maxRaunt, r.raunt || 1));
  fs.pHasar = clamp(100 - (r.pHp ?? 100), 0, 100);
  fs.oHasar = clamp(100 - (r.oHp ?? 100), 0, 100);
  const yon: Method = r.yontem === 'KARAR' ? (Math.abs((r.pHp ?? 0) - (r.oHp ?? 0)) < 12 ? 'SD' : 'UD') : r.yontem;
  const w = r.kazanan === 'p';
  const aciklama =
    yon === 'SUB'
      ? w
        ? L("🔒 {0} ile {1} tıklattı! Submission galibiyeti.", [r.finishAd || L("Kilit"), fs.oAd])
        : L("🔒 {0} ile yakalandın, tıklatmak zorunda kaldın.", [r.finishAd || L("Kilit")])
      : yon === 'KO' || yon === 'TKO'
        ? w
          ? L("💥 {0} yere yığıldı! {1} galibiyeti.", [fs.oAd, yon])
          : L("💥 {0} seni yakaladı. {1} ile kaybettin.", [fs.oAd, yon])
        : w
          ? L("📋 Hakemler seni kazanan ilan etti.")
          : L("📋 Hakemler {0} dedi.", [fs.oAd]);
  if (yon === 'UD' || yon === 'SD') fs.raunt = fs.maxRaunt;
  fs.log.push(L("🎮 Maç 3D kafeste oynandı."));
  finish(fs, r.kazanan, yon, aciklama, 0);
  const s = clamp(Math.round((r.sure || 30) * 5), 8, 299);
  if (fs.sonuc) fs.sonuc.sure = yon === 'UD' || yon === 'SD' ? '5:00' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return fs;
}
