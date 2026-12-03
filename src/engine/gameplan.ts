// Oyun planı kurucusu: ayakta, klinç/takedown ve yer için birer tarz; biri ana strateji olur.
// Ana tarz oyun planıdır (planBonus tam etki); diğer iki katman kafeste yarı yarıya destek verir.
// Uyum yüzdesi: seçimlerin rakibin zaaflarına ve huylarına ne kadar oturduğu.
import { L } from '../i18n';
import type { HabitId } from './habits';
import { PLANS } from './fight';
import { clamp } from './rng';
import { STAT_KEYS, type GameState, type Opponent, type PlanKey, type StatKey } from './types';

export type Layer = 'ayakta' | 'klinc' | 'yer';
export const LAYERS: Layer[] = ['ayakta', 'klinc', 'yer'];

export const LAYER_INFO: Record<Layer, { ad: () => string; agirlik: () => string; icon: string }> = {
  ayakta: {
    ad: () => L("AYAKTA"),
    agirlik: () => L("VURUŞ AĞIRLIKLI"),
    icon: 'boxing-glove',
  },
  klinc: {
    ad: () => L("KLİNÇ / TAKEDOWN"),
    agirlik: () => L("GÜREŞ AĞIRLIKLI"),
    icon: 'kabaddi',
  },
  yer: { ad: () => L("YER"), agirlik: () => L("YER AĞIRLIKLI"), icon: 'lock' },
};

export const STYLES: Record<Layer, { plan: PlanKey; ad: () => string; icon: string }[]> = {
  ayakta: [
    { plan: 'kontra', ad: () => L("Kontra Vurucu"), icon: 'shield-sword' },
    { plan: 'blitz', ad: () => L("Sert Vurucu"), icon: 'boxing-glove' },
    { plan: 'tempo', ad: () => L("Baskıcı"), icon: 'arrow-collapse-right' },
  ],
  klinc: [
    { plan: 'govde', ad: () => L("Kirli Boks"), icon: 'karate' },
    { plan: 'gures', ad: () => L("Takedown Uzmanı"), icon: 'kabaddi' },
    { plan: 'kafes', ad: () => L("Kafes Kontrolü"), icon: 'fence' },
  ],
  yer: [
    { plan: 'gnp', ad: () => L("Ground & Pound"), icon: 'hammer' },
    { plan: 'yer', ad: () => L("Submission Ustası"), icon: 'lock' },
    {
      plan: 'puan',
      ad: () => L("Pozisyon Kontrolü"),
      icon: 'shield-half-full',
    },
  ],
};

export interface Strategy {
  ana: Layer;
  ayakta: PlanKey;
  klinc: PlanKey;
  yer: PlanKey;
}

const layerOf = (p: PlanKey): Layer | undefined => LAYERS.find((l) => STYLES[l].some((x) => x.plan === p));

export function strategyOf(s: GameState): Strategy {
  const k = s.pending.kamp!;
  if (k.strateji) return k.strateji;
  const p = k.plan ?? 'ayakta';
  const l = layerOf(p) ?? 'ayakta';
  const base: Strategy = {
    ana: l,
    ayakta: 'kontra',
    klinc: 'gures',
    yer: 'gnp',
  };
  base[l] = layerOf(p) ? p : base[l];
  return base;
}

export function setStyle(s: GameState, layer: Layer, plan: PlanKey) {
  const k = s.pending.kamp;
  if (!k) return;
  const st = { ...strategyOf(s), [layer]: plan };
  k.strateji = st;
  k.plan = st[st.ana];
}

export function setPrimary(s: GameState, layer: Layer) {
  const k = s.pending.kamp;
  if (!k) return;
  const st = { ...strategyOf(s), ana: layer };
  k.strateji = st;
  k.plan = st[layer];
}

/** Kafeste yarı etkiyle destek veren diğer iki katmanın planları. */
export function supportPlans(s: GameState): PlanKey[] {
  const st = strategyOf(s);
  return LAYERS.filter((l) => l !== st.ana).map((l) => st[l]);
}

/** Rakip analizi: güçlü ve zayıf yönler (istatistiklerden). */
export function scoutSides(o: Opponent) {
  const sorted = [...STAT_KEYS].sort((a, b) => o.stats[b] - o.stats[a]);
  const lvlHi = (v: number) => (v >= 85 ? L("Elit") : v >= 72 ? L("Yüksek") : L("İyi"));
  const lvlLo = (v: number) => (v < 45 ? L("Savunmasız") : v < 60 ? L("Ortalamanın altı") : L("Orta"));
  return {
    guclu: sorted.slice(0, 3).map((k) => ({ k, seviye: lvlHi(o.stats[k]) })),
    zayif: sorted
      .slice(-3)
      .reverse()
      .map((k) => ({ k, seviye: lvlLo(o.stats[k]) })),
  };
}

const HABIT_FIT: Record<HabitId, PlanKey[]> = {
  gecYorulur: ['tempo', 'govde'],
  hizliBaslar: ['kontra', 'puan'],
  yavasIsinir: ['blitz', 'gures'],
  kontraAcik: ['kontra'],
  kafesPanik: ['kafes', 'govde'],
  yerdeZayif: ['gures', 'gnp', 'yer'],
  bacakZayif: ['tempo'],
  govdeHassas: ['govde', 'tempo'],
};

const LAYER_STAT: Record<Layer, StatKey> = {
  ayakta: 'vurus',
  klinc: 'gures',
  yer: 'yer',
};

/** Oyun planı uyumu (0-99). */
export function gameplanSync(s: GameState): number {
  const o = s.pending.rakip!;
  const st = strategyOf(s);
  const weak = [...STAT_KEYS].sort((a, b) => o.stats[a] - o.stats[b]).slice(0, 2);
  const hit = (p: PlanKey) => PLANS[p].hedef.some((x) => weak.includes(x as StatKey));
  const huylar = o.huylar ?? [];
  let v = 34;
  if (hit(st[st.ana])) v += 22;
  for (const l of LAYERS) if (l !== st.ana && hit(st[l])) v += 8;
  for (const h of huylar) if (LAYERS.some((l) => HABIT_FIT[h].includes(st[l]))) v += 9;
  // Ana katmanda sen ondan iyiysen artı, o çok iyiyse eksi
  const ls = LAYER_STAT[st.ana];
  const fark = s.fighter.stats[ls] - o.stats[ls];
  v += clamp(fark * 0.6, -14, 14);
  if (o.stats[ls] >= 85) v -= 8;
  return Math.round(clamp(v, 5, 99));
}

/** Radar ekseni: oyuncunun alanları ve seçilen tarzların katkısı (%). */
export type Axis = 'vurusAtak' | 'vurusSav' | 'tdAtak' | 'tdSav' | 'yerOyunu';
export const AXES: Axis[] = ['vurusSav', 'tdAtak', 'yerOyunu', 'tdSav', 'vurusAtak'];
export const AXIS_AD: Record<Axis, () => string> = {
  vurusAtak: () => L("Vuruş Atağı"),
  vurusSav: () => L("Vuruş Savunması"),
  tdAtak: () => L("Takedown Atağı"),
  tdSav: () => L("Takedown Savunması"),
  yerOyunu: () => L("Submission"),
};
const BOOST: Record<PlanKey, Partial<Record<Axis, number>>> = {
  kontra: { vurusSav: 25, vurusAtak: 5 },
  blitz: { vurusAtak: 25, vurusSav: -8 },
  tempo: { vurusAtak: 12, tdSav: 8 },
  govde: { vurusAtak: 10, tdSav: 10 },
  gures: { tdAtak: 25, tdSav: 5, vurusAtak: -5 },
  kafes: { tdAtak: 12, tdSav: 12 },
  gnp: { tdAtak: 10, yerOyunu: 12 },
  yer: { yerOyunu: 25, vurusAtak: -5 },
  puan: { vurusSav: 12, tdSav: 12 },
  ayakta: { vurusAtak: 15 },
  bacak: { vurusAtak: 10 },
};

export function radarValues(s: GameState) {
  const f = s.fighter.stats;
  const st = strategyOf(s);
  const base: Record<Axis, number> = {
    vurusAtak: f.vurus,
    vurusSav: (f.iq + f.hiz + f.cene) / 3,
    tdAtak: f.gures,
    tdSav: (f.gures + f.kondisyon) / 2,
    yerOyunu: f.yer,
  };
  const boost: Record<Axis, number> = {
    vurusAtak: 0,
    vurusSav: 0,
    tdAtak: 0,
    tdSav: 0,
    yerOyunu: 0,
  };
  for (const l of LAYERS) {
    const k = l === st.ana ? 1 : 0.4;
    for (const [a, v] of Object.entries(BOOST[st[l]]) as [Axis, number][]) boost[a] += v * k;
  }
  return { base, boost };
}

/** Hocanın plana notu. */
export function gameplanNote(s: GameState): string {
  const o = s.pending.rakip!;
  const v = gameplanSync(s);
  const w = [...STAT_KEYS].sort((a, b) => o.stats[a] - o.stats[b])[0];
  const ad = s.fighter.ad;
  const tip: Record<StatKey, () => string> = {
    gures: () => L("Onu yere indirirsek nefesi kesilir. Single-leg'e odaklan."),
    kondisyon: () => L("Tempoyu yüksek tut, üçüncü raunda kalmaz."),
    yer: () => L("Yere gidersek orası bizim bölgemiz."),
    vurus: () => L("Ayakta elleri tehlikeli değil, dışarıdan döv."),
    cene: () => L("Çenesi sağlam değil, temiz bir vuruş yeter."),
    hiz: () => L("Ağır biri; açı al, ayaklarını kullan."),
    iq: () => L("Plansız dövüşür, fintlere düşer."),
  };
  if (v >= 80) return L("“Harika plan, {0}. {1}”", [ad, tip[w]()]);
  if (v >= 55) return L("“Plan iş görür, {0}. Ama asıl açığı başka: {1}”", [ad, tip[w]()]);
  return L("“Bu plan onun oyununa oynuyor, {0}. {1}”", [ad, tip[w]()]);
}

// ---------- Strateji riski ----------

/** Sakatlığın hangi katmanı zorladığı. */
const INJURY_LAYER: Record<StatKey, Layer[]> = {
  vurus: ['ayakta'],
  hiz: ['ayakta', 'klinc'],
  yer: ['klinc', 'yer'],
  gures: ['klinc', 'yer'],
  kondisyon: ['klinc', 'ayakta'],
  cene: ['ayakta'],
  iq: [],
};

/** Strateji risk göstergesi (0-99): ana katmanın sakatlıklar, yorgunluk ve rakibin o alandaki gücüyle çakışması. */
export function strategyRisk(s: GameState): number {
  const st = strategyOf(s);
  const o = s.pending.rakip!;
  let v = 18;
  for (const i of s.sakatliklar) {
    if (INJURY_LAYER[i.stat].includes(st.ana)) v += 12 + i.ceza * 4;
    else if (LAYERS.some((l) => l !== st.ana && INJURY_LAYER[i.stat].includes(l))) v += 4 + i.ceza;
  }
  v += (s.yorgunluk ?? 0) * 0.35;
  const ls = LAYER_STAT[st.ana];
  v += clamp((o.stats[ls] - s.fighter.stats[ls]) * 0.6, -10, 20);
  if (st.ayakta === 'blitz') v += 6;
  return Math.round(clamp(v, 3, 97));
}
export const riskLabel = (v: number) => (v >= 60 ? L("YÜKSEK RİSK") : v >= 35 ? L("ORTA RİSK") : L("DÜŞÜK RİSK"));

/** Yüksek riskli stratejide sakat bölge maçta daha çok zorlanır: sakatlık cezası +2. */
export function strategyRiskMods(s: GameState): Partial<Record<StatKey, number>> {
  const out: Partial<Record<StatKey, number>> = {};
  if (!s.pending.kamp?.strateji || strategyRisk(s) < 60) return out;
  const ana = strategyOf(s).ana;
  for (const i of s.sakatliklar) if (INJURY_LAYER[i.stat].includes(ana)) out[i.stat] = (out[i.stat] ?? 0) - 2;
  return out;
}
