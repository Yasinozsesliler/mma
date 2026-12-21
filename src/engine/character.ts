import { applyCards } from './modifiers';
import { sendBirthdayDm } from './dm';
import { newLig } from './amateurLeague';
import { beltCrisisTick } from './beltCrisis';
import { newsTick } from './worldNews';
import { phoneTick } from './phone';
import { L } from '../i18n';
import { fatigueTick } from './fatigue';
import { scarOnHeal } from './body';
import { BACKGROUNDS, COUNTRIES, WEIGHT_CLASSES, WEIGHT_MODS, baseStatsFor } from './data';
import { clamp, fill, noise, pick } from './rng';
import { economyTick } from './economy';
import { gymById, gymsFor } from './gyms';
import { START_POINTS } from './progression';
import { initialFollowers } from './fame';
import { startingTechniques } from './techniques';
import { BASE_BOY, heightMods, reachFor } from './tale';
import type { Appearance, Background, Fighter, GameState, OrgId, Stats, StatKey, WeightClass } from './types';
import { STAT_KEYS } from './types';

export interface NewFighterInput {
  ad: string;
  soyad: string;
  lakap: string;
  uyruk: string;
  memleket: string;
  yas: number;
  siklet: WeightClass;
  gecmis: Background;
  hikaye: string;
  salonId?: string;
  gorunum?: Appearance;
  boy?: number;
  kadin?: boolean;
  /** Zorluk ve meydan okuma (challenges.ts) */
  zorluk?: import('./challenges').Difficulty;
  meydan?: import('./challenges').ChallengeId;
  /** Gençlik Yolu: 12 yaşında bir spora başla, sonra MMA'ya geç (youth.ts) */
  genclik?: boolean;
  /** Zorluk kartları (modifiers.ts) */
  kartlar?: import('./modifiers').CardId[];
  /** Kariyerin sporu: Boks Modu (boxing.ts) */
  spor?: import('./boxing').Spor;
}

/** noise=false: zar atmadan beklenen değerler (seçim ekranındaki önizleme için). */
export function rollStartingStats(input: Pick<NewFighterInput, 'uyruk' | 'yas' | 'siklet' | 'gecmis' | 'boy'>, withNoise = true): Stats {
  const country = COUNTRIES[input.uyruk];
  const level = 33 + country.egitim * 0.6 + (input.yas - 18) * 0.45;
  const stats = baseStatsFor(input.gecmis, level);
  const wm = WEIGHT_MODS[input.siklet];
  const hm: Partial<Stats> = input.boy ? heightMods(input.boy, input.siklet) : {};
  STAT_KEYS.forEach((k) => {
    stats[k] = Math.round(clamp(stats[k] + (wm[k] ?? 0) + (hm[k] ?? 0) + (country.mods?.[k] ?? 0) + (withNoise ? noise(3) : 0), 10, 68));
  });
  return stats;
}

export function createGame(input: NewFighterInput, stats: Stats): GameState {
  const country = COUNTRIES[input.uyruk];
  const gym = (input.salonId && gymById(input.salonId)) || gymsFor(input.uyruk)[0];
  const fighter: Fighter = {
    ad: input.ad.trim(),
    soyad: input.soyad.trim(),
    lakap: input.lakap.trim(),
    uyruk: input.uyruk,
    memleket: input.memleket.trim() || country.ad,
    baslangicYasi: input.yas,
    yas: input.yas,
    siklet: input.siklet,
    dogalSiklet: input.siklet,
    gecmis: input.gecmis,
    hikaye: input.hikaye.trim(),
    gorunum: input.gorunum ? { ...input.gorunum, kadin: input.kadin || undefined, sakal: input.kadin ? 'yok' : input.gorunum.sakal } : input.gorunum,
    kadin: input.kadin || undefined,
    boy: input.boy ?? BASE_BOY[input.siklet],
    uzanma: reachFor(input.boy ?? BASE_BOY[input.siklet], input.ad.trim() + input.soyad.trim()),
    stats,
  };
  const g: GameState = {
    v: 1,
    phase: 'hub',
    fighter,
    rekor: { g: 0, m: 0, b: 0, ko: 0, sub: 0, karar: 0 },
    amator: { g: 0, m: 0, b: 0, ko: 0, sub: 0, karar: 0 },
    amLig: newLig(),
    gecmis: [],
    stage: 'amator',
    contract: null,
    para: 1500,
    puan: START_POINTS,
    envanter: [],
    bolum: null,
    cagri: null,
    populerlik: Math.round(country.taraftar * 1.2),
    takipci: initialFollowers(Math.round(country.taraftar * 1.2)),
    teknik: startingTechniques(input.gecmis),
    rank: null,
    sampiyon: false,
    savunma: 0,
    unvanlar: [],
    ipuclari: [],
    saglik: 100,
    sakatliklar: [],
    takim: {
      salon: gym.salon,
      antrenor: gym.antrenor,
      antrenorKalite: gym.kalite,
      salonId: gym.id,
      uzmanlik: gym.uzmanlik,
      menajer: null,
      menajerKalite: 0,
      menajerPay: 0,
    },
    rakipler: [],
    hafta: 0,
    seri: 0,
    orgMaglubiyet: 0,
    reddedilen: 0,
    motivasyon: 0,
    trashTalk: false,
    kisaHaber: false,
    haberler: [
      L("⭐ {0} gelişim puanın var. “GELİŞİM” sekmesinden istatistiklerine harca.", [START_POINTS]),
      L("{0} {1}, {2} sokaklarından çıkıp {3} kapısını çaldı. Yol burada başlıyor.", [fighter.ad, fighter.soyad, fighter.memleket, country.salon]),
    ],
    pending: {},
  };
  if (input.spor === 'boks') {
    g.spor = 'boks';
    g.ring = { kemerler: [], zorunluSayac: 0, birlestirme: 0 };
    g.haberler = [
      L("🥊 BOKS MODU: yalnızca yumruk, ring ve 10 puan sistemi. Amatör turnuvalarla başla, profesyonel ol, dört kemeri birleştir."),
      L("⭐ {0} gelişim puanın var. “GELİŞİM” sekmesinden istatistiklerine harca.", [START_POINTS]),
      L("{0} {1}, {2} sokaklarından çıkıp bir boks salonunun kapısını çaldı. Yol burada başlıyor.", [fighter.ad, fighter.soyad, fighter.memleket]),
    ];
  }
  applyCards(g, input.kartlar);
  return g;
}

export function currentOrg(s: GameState): OrgId {
  return s.contract?.org ?? 'amator';
}

export function fullName(f: Fighter) {
  return f.lakap ? `${f.ad} "${f.lakap}" ${f.soyad}` : `${f.ad} ${f.soyad}`;
}

export function statAverage(st: Stats) {
  return STAT_KEYS.reduce((s, k) => s + st[k], 0) / STAT_KEYS.length;
}

/** Yaşa göre gelişim çarpanı: gençler hızlı gelişir, 33 sonrası zor. */
/** Yaşın getirdiği tavan: 33'ten sonra hız/çene/kondisyon, 35'ten sonra vuruş/güreş/yer her yıl biraz daha aşağıda. IQ yaşlanmaz. */
export function ageCap(yas: number, k: StatKey) {
  if (k === 'iq') return 99;
  if (k === 'hiz' || k === 'cene' || k === 'kondisyon') return yas <= 33 ? 99 : Math.max(40, 99 - 4 * (yas - 33));
  return yas <= 35 ? 99 : Math.max(45, 99 - 2 * (yas - 35));
}

export function growthMultiplier(yas: number) {
  if (yas <= 22) return 1.3;
  if (yas <= 26) return 1.15;
  if (yas <= 30) return 1;
  if (yas <= 33) return 0.8;
  if (yas <= 36) return 0.55;
  return 0.35;
}

/** Yüksek seviyede gelişim yavaşlar. */
/** 70'in üstünde gelişim yavaşlar. `min` verilirse artış bundan aşağı düşmez (ör. kamp en az +2). */
export function addStat(stats: Stats, k: StatKey, amount: number, min = 0): number {
  const before = stats[k];
  let gain = amount;
  if (amount > 0 && before > 70) gain = Math.max(min, amount * ((100 - before) / 30));
  stats[k] = Math.round(clamp(before + gain, 1, 99));
  return stats[k] - before;
}

/** Haftalar ilerler, yaş güncellenir, 32 yaş sonrası fiziksel düşüş başlar. */
export function advanceWeeks(s: GameState, weeks: number): string[] {
  const notes: string[] = [];
  s.hafta += weeks;
  // Haber akışı sınırsız büyümesin (kayıt her dokunuşta kopyalanıp yazılıyor): ekran en fazla 12 gösterir, 60 yeter.
  if (s.haberler.length > 60) s.haberler.length = 60;
  // Haftalık tik (gelir, giderler, tedavi süresi) hafta ilerledikten sonra çalışır.
  const econ = economyTick(s, weeks);
  fatigueTick(s, weeks);
  beltCrisisTick(s);
  newsTick(s);
  phoneTick(s);
  const yeniYas = s.fighter.baslangicYasi + Math.floor(s.hafta / 52);
  while (s.fighter.yas < yeniYas) {
    s.fighter.yas++;
    notes.push(L("🎂 {0} yaşına girdin.", [s.fighter.yas]));
    sendBirthdayDm(s);
    if (s.fighter.yas >= 34) {
      // Yaş: 34-35 hafif, 36-38 belirgin, 39+ sert düşüş. Rakipler zirve gücüne göre seçildiği için hissedilir.
      const st = s.fighter.stats;
      const once = { ...st };
      const y = s.fighter.yas;
      const d = y >= 39 ? 3 : y >= 36 ? 2 : 1;
      addStat(st, 'hiz', -d);
      addStat(st, 'cene', -d);
      addStat(st, 'kondisyon', -d);
      if (y >= 36) addStat(st, 'vurus', -(d - 1));
      if (y >= 39) addStat(st, 'gures', -1);
      addStat(st, 'iq', 1);
      const kayip: Partial<Stats> = {};
      STAT_KEYS.forEach((k) => {
        if (st[k] < once[k]) kayip[k] = once[k] - st[k];
      });
      s.yasKaybi = { yas: y, d: kayip };
      notes.push(
        y >= 39
          ? L("Yıllar ağır basıyor: hız, çene ve kondisyon belirgin şekilde düştü. Veda maçını düşünme zamanı olabilir.")
          : y >= 36
            ? L("Vücut eskisi gibi toparlanmıyor: hız, çene, kondisyon ve vuruş düştü, ama tecrübe arttı.")
            : L("Yıllar hissettiriyor: hız ve çene biraz düştü, ama tecrübe arttı."),
      );
    }
  }
  // Kamp ve olaylar istatistiği yaş tavanının üstüne çıkaramaz.
  STAT_KEYS.forEach((k) => (s.fighter.stats[k] = Math.min(s.fighter.stats[k], ageCap(s.fighter.yas, k))));
  s.sakatliklar = s.sakatliklar
    .map((i) => ({ ...i, hafta: i.hafta - weeks }))
    .filter((i) => {
      if (i.hafta <= 0) notes.push(scarOnHeal(s, i) ?? L("🩹 {0} iyileşti.", [i.ad]));
      return i.hafta > 0;
    });
  notes.push(...econ);
  return notes;
}

const STORY_TEMPLATES = [
  L("{memleket}’in arka sokaklarında büyüdün. Babanın tamirhanesinde çalışırken bir gün mahalledeki {gecmis} salonunun camından içeri baktın ve bir daha o camın önünden ayrılamadın. Paran yoktu, salonu temizleyerek antrenman parası ödedin. Şimdi {yas} yaşındasın ve herkesin sana \"hayal\" dediği şeyi gerçeğe çevirmek istiyorsun."),
  L("Ailende herkes sana üniversite okumanı söyledi. Sen ise gece gizlice {gecmis} antrenmanlarına gittin. {memleket}’te yerel turnuvalarda adını duyurdun, ama bu kafes başka bir dünya. {yas} yaşında, cebinde birkaç yüz dolar ve kafanda tek bir hedefle geldin: kemer."),
  L("Kardeşin bir zamanlar umut vadeden bir dövüşçüydü, ama sakatlık onun kariyerini bitirdi. Onun eldivenleri artık sende. {memleket}’ten çıktın, {gecmis} altyapınla bu sporda iz bırakmak ve onun yarım kalan hikâyesini tamamlamak istiyorsun."),
  L("{memleket}’te bir fabrikada vardiyalı çalışıyordun. Bir gece internette izlediğin bir UCC maçı her şeyi değiştirdi. Zaten yıllardır {gecmis} yapıyordun; şimdi {yas} yaşında, işinden istifa edip her şeyi bu yola koydun. Geri dönüş yok."),
];

export function generateBackstory(input: Pick<NewFighterInput, 'memleket' | 'gecmis' | 'yas' | 'uyruk'>) {
  return fill(pick(STORY_TEMPLATES), {
    memleket: input.memleket || COUNTRIES[input.uyruk]?.ad || 'memleketin',
    gecmis: BACKGROUNDS[input.gecmis].ad,
    yas: input.yas,
  });
}

export function weightLabel(w: WeightClass) {
  const c = WEIGHT_CLASSES[w];
  return L("{0} ({1} kg)", [c.ad, c.kg]);
}

/** "Bir sezon daha zirvede" (ödüllü reklam): son doğum gününün götürdüğü istatistikler geri gelir. Kariyerde en fazla 2 kez. */
export const AGE_RESCUE_MAX = 2;
export function canAgeRescue(s: GameState) {
  const k = s.yasKaybi;
  return !!k && !k.geriAlindi && k.yas === s.fighter.yas && (s.yasKurtarma ?? 0) < AGE_RESCUE_MAX && Object.keys(k.d).length > 0;
}
export function ageRescue(s: GameState) {
  if (!canAgeRescue(s)) return;
  const k = s.yasKaybi!;
  (Object.keys(k.d) as StatKey[]).forEach((key) => (s.fighter.stats[key] = Math.min(99, s.fighter.stats[key] + (k.d[key] ?? 0))));
  s.yasKaybi = { ...k, geriAlindi: true };
  s.yasKurtarma = (s.yasKurtarma ?? 0) + 1;
}
