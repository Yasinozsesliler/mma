// Boks: raunt arası köşe konuşması. Hoca duruma göre üç talimat sunar ve birini önerir; öneriye uyarsan etki
// daha güçlü olur. Raunt başına bir talimat. Ödüllü "usta cutman" maçta bir kez baş hasarını siler.
import { L } from '../i18n';
import { clamp } from './rng';
import type { FightState } from './types';

export type CornerOrderId = 'jab' | 'govde' | 'kesik' | 'gard' | 'bitir';
export type CornerOrder = { id: CornerOrderId; ad: string; desc: string; onerilen: boolean };

const isBox = (fs: FightState) => !!fs.mods.boksKariyer;

function recommended(fs: FightState): CornerOrderId {
  if (fs.pKondisyon < 45) return 'jab';
  if (fs.oHasar >= 60) return 'bitir';
  if (fs.oHasar >= 35) return 'kesik';
  if (fs.pHasar >= 45) return 'gard';
  return 'govde';
}

/** Hocanın bu raunt arasındaki ana cümlesi. */
export function cornerSpeech(fs: FightState): string {
  const r = recommended(fs);
  const lost = fs.rauntFarklari.filter((d) => d < 0).length;
  const won = fs.rauntFarklari.filter((d) => d > 0).length;
  const kart = won > lost ? L("Kartlarda öndesin.") : lost > won ? L("Kartlarda gerisin, bir şey yapmalıyız.") : L("Kartlar başa baş.");
  const ana: Record<CornerOrderId, string> = {
    jab: L("Nefesin kesilmiş. Jab'la, mesafeyi koru, bu raundu nefeslenerek geçir."),
    govde: L("Gövdesi açık. Karnına çalış, birkaç raunda kollarını indirir."),
    kesik: L("Kaşı açıldı! Oraya vur, doktor maçı durdurabilir."),
    gard: L("Çok temiz yumruk yiyorsun. Gardını kaldır, kafanı oynat."),
    bitir: L("Sallanıyor! Bu raunt bitir onu, ama kör dövüşme."),
  };
  return `${kart} ${ana[r]}`;
}

export function cornerOrders(fs: FightState): CornerOrder[] {
  if (!isBox(fs) || fs.durum !== 'rauntSonu') return [];
  const r = recommended(fs);
  const all: CornerOrder[] = [
    { id: 'jab', ad: L("Jab ve nefes"), desc: L("Kondisyonun toparlanır"), onerilen: false },
    { id: 'govde', ad: L("Gövdeye çalış"), desc: L("Rakibin kondisyonu düşer"), onerilen: false },
    fs.oHasar >= 60
      ? { id: 'bitir', ad: L("Bitir onu"), desc: L("Rakip daha da sarsılır, sen yorulursun"), onerilen: false }
      : fs.oHasar >= 35
        ? { id: 'kesik', ad: L("Kesiği hedef al"), desc: L("Rakibin baş hasarı artar"), onerilen: false }
        : { id: 'gard', ad: L("Gardı kaldır"), desc: L("Aldığın hasar azalır"), onerilen: false },
  ];
  return all.map((o) => ({ ...o, onerilen: o.id === r }));
}

export const cornerOrderGiven = (fs: FightState) => fs.koseTalimat?.raunt === fs.raunt;

export function applyCornerOrder(prev: FightState, id: CornerOrderId): FightState {
  if (!isBox(prev) || prev.durum !== 'rauntSonu' || cornerOrderGiven(prev)) return prev;
  const fs = JSON.parse(JSON.stringify(prev)) as FightState;
  const k = recommended(fs) === id ? 1.5 : 1;
  const n = (v: number) => Math.round(v * k);
  if (id === 'jab') fs.pKondisyon = clamp(fs.pKondisyon + n(6), 5, 100);
  if (id === 'govde') fs.oKondisyon = clamp(fs.oKondisyon - n(6), 5, 100);
  if (id === 'kesik') fs.oHasar = clamp(fs.oHasar + n(3), 0, 100);
  if (id === 'gard') fs.pHasar = clamp(fs.pHasar - n(3), 0, 100);
  if (id === 'bitir') {
    fs.oHasar = clamp(fs.oHasar + n(4), 0, 100);
    fs.pKondisyon = clamp(fs.pKondisyon - 5, 5, 100);
  }
  fs.koseTalimat = { raunt: fs.raunt, id };
  return fs;
}

/** Ödüllü usta cutman: boks kariyerinde, baş hasarı yüksekken maçta bir kez. */
export const canProCutman = (fs: FightState) => isBox(fs) && fs.durum === 'rauntSonu' && !fs.ustaCutman && fs.pHasar >= 30;
export function proCutman(prev: FightState): FightState {
  if (!canProCutman(prev)) return prev;
  const fs = JSON.parse(JSON.stringify(prev)) as FightState;
  fs.ustaCutman = true;
  fs.pHasar = clamp(fs.pHasar - 10, 0, 100);
  return fs;
}
