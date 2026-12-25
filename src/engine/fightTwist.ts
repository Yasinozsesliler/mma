// Maç gecesi sürprizi: kariyer maçlarının bir kısmında dövüş öncesi beklenmedik bir durum çıkar (rakip kampta güreş
// çalışmış, kaburgası sakat, hocası değişmiş, salon rakipten yana…). Durum maçın istatistiklerini değiştirir; 3D maç
// dahil bütün dövüş görünümlerinde geçerlidir. Her maç aynı plana göre oynanmasın diye.
import { L } from '../i18n';
import { chance, pick } from './rng';
import type { Background, GameState, Opponent, StatKey, Stats } from './types';

export type TwistId = 'gures' | 'agir' | 'kaburga' | 'analiz' | 'deplasman' | 'form' | 'pas' | 'tarz' | 'sagEl' | 'aclik';

export interface Twist {
  id: TwistId;
  ikon: string;
  baslik: string;
  metin: string;
  /** 1: oyuncunun lehine, -1: aleyhine */
  yon: 1 | -1;
  /** "tarz": rakibin yeni tarzı */
  stil?: Background;
}

const STRIKE: Background[] = ['boks', 'muaythai', 'kickboks', 'kyokushin'];
const GRAPPLE: Background[] = ['gures', 'judo', 'bjj', 'sambo'];

type Def = { ikon: string; yon: 1 | -1; baslik: () => string; metin: (o: string) => string; opp?: Partial<Stats>; me?: Partial<Stats> };
const DEFS: Record<Exclude<TwistId, 'tarz'>, Def> = {
  gures: { ikon: 'arm-flex', yon: -1, baslik: () => L("Rakip bu kampta güreş çalıştı"), metin: (o) => L("{0} kampını güreş salonunda geçirdi. İndirmeye gelecek: takedown savunmanı hazırla.", [o]), opp: { gures: 7, yer: 4 } },
  agir: { ikon: 'boxing-glove', yon: -1, baslik: () => L("Rakip nakavt avında"), metin: (o) => L("{0} ağır yumruklarla geliyor ama nefesi kısa. İlk raunt dikkatli ol, sonra bastır.", [o]), opp: { vurus: 7, kondisyon: -6 } },
  kaburga: { ikon: 'bandage', yon: 1, baslik: () => L("Rakibin kaburgası sakat"), metin: (o) => L("Kulisten haber: {0} kampta kaburgasını incitti. Gövdeye çalışırsan nefesi erken kesilir.", [o]), opp: { kondisyon: -9 } },
  analiz: { ikon: 'brain', yon: -1, baslik: () => L("Rakip seni çok iyi çalıştı"), metin: (o) => L("{0} bütün maçlarını izlemiş. Aynı oyunu tekrarlarsan okur: planını karıştır.", [o]), opp: { iq: 8 } },
  deplasman: { ikon: 'account-group', yon: -1, baslik: () => L("Salon rakipten yana"), metin: (o) => L("Bu gece deplasmandasın. Salon {0} için bağırıyor; sakin kalmak zor olacak.", [o]), me: { iq: -2, kondisyon: -2 } },
  form: { ikon: 'trending-up', yon: -1, baslik: () => L("Rakip kariyerinin formunda"), metin: (o) => L("{0} hayatının kampını geçirdi: hızlı ve keskin. Kolay bir gece bekleme.", [o]), opp: { hiz: 5, vurus: 3 } },
  pas: { ikon: 'timer-sand', yon: 1, baslik: () => L("Rakip uzun aradan dönüyor"), metin: (o) => L("{0} bir yıldır kafese girmedi. İlk dakikalarda paslı olacak: erken bastır.", [o]), opp: { hiz: -6, iq: -3 } },
  sagEl: { ikon: 'hand-back-right-off', yon: 1, baslik: () => L("Rakibin sağ eli sakat"), metin: (o) => L("{0} sparda sağ elini incitti. Ayakta onunla takas etmekten korkma.", [o]), opp: { vurus: -7 } },
  aclik: { ikon: 'fire', yon: -1, baslik: () => L("Rakip son şansında"), metin: (o) => L("{0} kaybederse sözleşmesi bitiyor. Her şeyini ortaya koyacak.", [o]), opp: { kondisyon: 5, cene: 4 } },
};

/** Bu maçta sürpriz çıkar mı (yaklaşık üç maçta bir; ilk maçlarda ve özel maçlarda yok). */
export function rollTwist(s: GameState, opp: Opponent): Twist | null {
  if (s.efsane || s.gecmis.length < 3 || opp.champion || s.pending.kamp?.rakipCeza) return null;
  if (!chance(s.stage === 'amator' ? 0.2 : 0.35)) return null;
  const id: TwistId = chance(0.15) ? 'tarz' : pick(Object.keys(DEFS) as Exclude<TwistId, 'tarz'>[]);
  if (id === 'tarz') {
    const yeni = newStyle(opp.stil);
    return { id, ikon: 'swap-horizontal', yon: -1, stil: yeni, baslik: L("Rakibin hocası değişti"), metin: L("{0} yeni bir kampa geçti, tarzı tamamen değişti. Eski maçlarını izlemek bu gece işe yaramaz.", [opp.soyad]) };
  }
  const d = DEFS[id];
  return { id, ikon: d.ikon, yon: d.yon, baslik: d.baslik(), metin: d.metin(opp.soyad) };
}

function newStyle(old: Background): Background {
  const pool = STRIKE.includes(old) ? GRAPPLE : GRAPPLE.includes(old) ? STRIKE : [...STRIKE, ...GRAPPLE];
  return pick(pool.filter((b) => b !== old));
}

const add = (st: Stats, d: Partial<Stats>) => {
  for (const [k, v] of Object.entries(d)) st[k as StatKey] = Math.max(1, Math.min(100, st[k as StatKey] + (v ?? 0)));
};

/** Sürprizi uygular: rakibin bu maçlık kopyasını döner, oyuncu etkisini mods'a ekler. */
export function applyTwist(t: Twist, opp: Opponent, mods: Partial<Stats>): Opponent {
  const o: Opponent = { ...opp, stats: { ...opp.stats } };
  if (t.id === 'tarz') {
    const yeni = t.stil ?? newStyle(opp.stil);
    o.stil = yeni;
    // Yeni tarzın öne çıkardığı yan güçlenir, eski tarzınki biraz söner
    if (GRAPPLE.includes(yeni)) add(o.stats, { gures: 6, yer: 5, vurus: -4 });
    else add(o.stats, { vurus: 6, hiz: 3, gures: -4, yer: -3 });
    o.huyBilinen = [];
    return o;
  }
  const d = DEFS[t.id];
  if (d.opp) add(o.stats, d.opp);
  if (d.me) for (const [k, v] of Object.entries(d.me)) mods[k as StatKey] = (mods[k as StatKey] ?? 0) + (v ?? 0);
  return o;
}
