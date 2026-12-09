// Kamp ve dövüş çevresindeki ödüllü reklam teklifleri (her biri bir kez, kendi anında):
//  1) Fizyoterapist: kampta sakatlanınca iyileşme süresi ve maç cezası yarıya
//  2) Elit sparring: kamp sonunda en zayıf ana istatistiğe o maç için +1
//  3) Nörolog kontrolü: nakavtla (KO/TKO) yenilince beyin hasarı -4
//  4) Basın turu: unvan maçı kampında hype +10 (kese büyür)
//  5) Karara itiraz: ayrık/çoğunluk kararıyla yenilince avukat ücretini reklam öder (appeal.ts)
//  7) Hocanın gizli taktiği: maç öncesi rakibin en zayıf yanı açığa çıkar, rakip o istatistikte -2
// (6) Kemeri geri alma paketi para ile satılır: monetization/deals.ts 'kemergeri'.)
import { L } from '../i18n';
import { addHype } from './hype';
import { clamp } from './rng';
import { STAT_KEYS, STAT_LABELS, type GameState, type StatKey } from './types';

const MAIN: StatKey[] = STAT_KEYS;
const camp = (s: GameState) => s.pending.kamp;
type CampFlags = { fizyo?: boolean; sparElit?: StatKey; basinTuru?: boolean; gizliTaktik?: StatKey };
const flags = (s: GameState) => camp(s) as unknown as CampFlags;

// 1) Fizyoterapist
export const canPhysio = (s: GameState) => !!camp(s)?.sakatlik && camp(s)!.step === 'sakatlik' && !flags(s).fizyo;
export function physio(s: GameState) {
  const k = camp(s);
  if (!k?.sakatlik || !canPhysio(s)) return;
  k.sakatlik.ceza = Math.max(1, Math.ceil(k.sakatlik.ceza / 2));
  k.sakatlik.hafta = Math.max(1, Math.ceil(k.sakatlik.hafta / 2));
  flags(s).fizyo = true;
  k.ozet.push(L("🩺 Fizyoterapist geldi: iyileşme {0} hafta, maç cezası artık yalnız -{1}.", [k.sakatlik.hafta, k.sakatlik.ceza]));
}

// 2) Elit sparring (kamp sonu)
const weakest = (st: Partial<Record<StatKey, number>>) => MAIN.filter((x) => st[x] != null).sort((a, b) => (st[a] ?? 0) - (st[b] ?? 0))[0] ?? 'iq';
export const canEliteSparring = (s: GameState) => camp(s)?.step === 'ozet' && !flags(s).sparElit;
export function eliteSparring(s: GameState) {
  const k = camp(s);
  if (!k || !canEliteSparring(s)) return;
  const stat = weakest(s.fighter.stats as Partial<Record<StatKey, number>>);
  k.mods[stat] = (k.mods[stat] ?? 0) + 1;
  flags(s).sparElit = stat;
  k.ozet.push(L("🥊 Elit sparring: şampiyon bir sparring partneri en zayıf yanını çalıştırdı. Bu maç için {0} +1.", [STAT_LABELS[stat]]));
}

// 4) Basın turu (unvan maçı kampı)
export const isTitleCamp = (s: GameState) => !!s.pending.rakip?.champion || !!s.sampiyon;
export const canPressTour = (s: GameState) => camp(s)?.step === 'ozet' && camp(s)!.hype != null && isTitleCamp(s) && !flags(s).basinTuru && s.stage !== 'amator';
export function pressTour(s: GameState) {
  if (!canPressTour(s)) return;
  flags(s).basinTuru = true;
  addHype(s, 10, L("Basın turu"));
  camp(s)!.ozet.push(L("🎙️ Basın turu: üç şehir, on röportaj. Maçın hype'ı +10, kese büyüyor."));
}

// 7) Hocanın gizli taktiği (maç öncesi)
export const canSecretTactic = (s: GameState) => camp(s)?.step === 'ozet' && !flags(s).gizliTaktik && !!s.pending.rakip;
export function secretTactic(s: GameState): string {
  const k = camp(s);
  const o = s.pending.rakip;
  if (!k || !o || !canSecretTactic(s)) return '';
  const stat = weakest(o.stats as Partial<Record<StatKey, number>>);
  k.oppMods[stat] = (k.oppMods[stat] ?? 0) - 2;
  flags(s).gizliTaktik = stat;
  const m = L("🧠 Hocanın gizli taktiği: {0} {1} konusunda açık veriyor. Planın buna göre ayarlandı (rakip {1} -2).", [o.soyad, STAT_LABELS[stat]]);
  k.ozet.push(m);
  return m;
}
export const secretTacticStat = (s: GameState) => flags(s)?.gizliTaktik;

// 3) Nörolog kontrolü (maç sonu, nakavt yenilgisi)
type Ex = { norolog?: number; itirazReklam?: number };
const ex = (s: GameState) => ((s.ek ??= {}) as unknown as Ex);
export function canNeuroCheck(s: GameState) {
  const ps = s.pending.sonrasi;
  const kod = ps?.ozet?.kod;
  return !!ps && !ps.kazandi && !ps.berabere && (kod === 'KO' || kod === 'TKO') && (s.beyin ?? 0) >= 4 && ex(s).norolog !== s.gecmis.length;
}
export function neuroCheck(s: GameState) {
  if (!canNeuroCheck(s)) return;
  ex(s).norolog = s.gecmis.length;
  s.beyin = clamp((s.beyin ?? 0) - 4, 0, 100);
  s.haberler.unshift(L("🧠 Nörolog kontrolü: erken tedavi işe yaradı. Beyin hasarı -4 ({0}/100).", [s.beyin]));
}

// 5) Karara itiraz: avukat ücretini reklam öder (bir kez, o maç için)
export const canAdAppeal = (s: GameState) => !!s.itiraz && s.itiraz.dovus === s.gecmis.length && ex(s).itirazReklam !== s.gecmis.length;
export const markAdAppeal = (s: GameState) => void (ex(s).itirazReklam = s.gecmis.length);
