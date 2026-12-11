// Maçın fiziksel yüzü: uzanma farkı, duruş eşleşmesi (solak/orthodox/switch) ve rakibin eski sakatlığı hedeflemesi.
// Uzun kol mesafede ve kontrada, kısa boylu dövüşçü içeride (baskı, clinch, takedown) avantajlı.
// Solak, orthodox rakibe karşı açı avantajıyla başlar; switch dövüşçü kontrada rahattır.
import { L } from '../i18n';
import { BOLGE } from './body';
import type { FightNote } from './fightNotes';
import { DURUS_AD, physique, playerPhysique, type DurusId } from './tale';
import type { GameState, Opponent, StatKey, Tactic } from './types';

export interface Fizik {
  /** Oyuncunun uzanması eksi rakibinki (cm) */
  erim: number;
  pDurus: DurusId;
  oDurus: DurusId;
  /** Rakibin kamptan beri çalıştığı hedef: oyuncunun eski sakatlık bölgesi */
  hedefIz?: StatKey;
}

/** Rakip eski sakatlığı ancak hazırlıklıysa hedefler: zeki, üst sıralarda, şampiyon ya da husumetli. */
const prepared = (o: Opponent) => o.stats.iq >= 62 || (o.rank != null && o.rank <= 10) || o.champion || o.rivalry >= 1;

export function fizikFor(s: GameState, opp: Opponent): Fizik {
  const p = playerPhysique(s.fighter);
  const o = physique(opp.id, s.fighter.siklet);
  const izler = s.izler ?? [];
  const hedefIz = izler.length && prepared(opp) ? izler[opp.id.length % izler.length].bolge : undefined;
  return { erim: p.uzanma - o.uzanma, pDurus: p.durusId, oDurus: o.durusId, hedefIz };
}

function edgeOne(erim: number, me: DurusId, them: DurusId, t: Tactic) {
  const cm = Math.max(-12, Math.min(12, erim));
  let v = t === 'mesafe' || t === 'kontra' ? cm * 0.0016 : -cm * 0.0012;
  if (t !== 'takedown') {
    if (me === 'southpaw' && them === 'orthodox') v += 0.008;
    else if (me === 'orthodox' && them === 'southpaw') v -= 0.005;
    if (me === 'switch' && t === 'kontra') v += 0.008;
  }
  return v;
}

/** Taktiğe fiziksel katkı. side: taktiği kullanan taraf (oyuncu açısından değer döner). */
export function tapeEdge(f: Fizik | undefined, t: Tactic, side: 'p' | 'o' = 'p'): number {
  if (!f) return 0;
  return side === 'p' ? edgeOne(f.erim, f.pDurus, f.oDurus, t) : edgeOne(-f.erim, f.oDurus, f.pDurus, t);
}

/** Maç öncesi notlar: uzanma, duruş ve hedeflenen eski sakatlık. */
export function tapeNotes(s: GameState, opp: Opponent): FightNote[] {
  const f = fizikFor(s, opp);
  const out: FightNote[] = [];
  if (f.erim >= 5) out.push({ ikon: 'arrow-expand-horizontal', metin: L("Uzanma avantajı +{0} cm: mesafe ve kontra güçlü", [f.erim]), yon: 1 });
  else if (f.erim <= -5) out.push({ ikon: 'arrow-collapse-horizontal', metin: L("Rakibin kolu {0} cm uzun: içeri gir, baskı ve clinch", [-f.erim]), yon: -1 });
  if (f.pDurus === 'southpaw' && f.oDurus === 'orthodox') out.push({ ikon: 'hand-back-left', metin: L("Solak açısı: orthodox rakip senin sol eline alışık değil"), yon: 1 });
  else if (f.pDurus === 'orthodox' && f.oDurus === 'southpaw') out.push({ ikon: 'hand-back-left', metin: L("Rakip solak: açısı seni zorlar"), yon: -1 });
  else if (f.pDurus === 'switch') out.push({ ikon: 'swap-horizontal', metin: L("Duruş değiştirebiliyorsun: kontra daha rahat"), yon: 1 });
  if (f.hedefIz) out.push({ ikon: 'target', metin: L("Rakip eski sakatlığını çalışmış: {0} hedefte", [BOLGE[f.hedefIz]()]), yon: -1 });
  return out;
}

/** Oyuncu duruşunu değiştirir (kampta). */
export function setStance(s: GameState, d: DurusId) {
  s.fighter.durus = d;
}
export const STANCES: DurusId[] = ['orthodox', 'southpaw', 'switch'];
export const stanceName = (d: DurusId) => DURUS_AD[d]();
