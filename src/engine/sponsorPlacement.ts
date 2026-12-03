// Sponsor yerleştirme: kampta haftada bir, aktif sponsorlardan birinin ürünü kamp karesinde etiketlenir.
// Paylaşım anında yerleştirme ücreti öder, maç hype'ını biraz artırır ve bazen markadan özel bir görev gelir
// (maçı bitirerek kazan / kazan). Görev maç sonunda sponsor ödemesiyle birlikte değerlendirilir.
import { L, LOC } from '../i18n';
import { campWeekIdx } from './campBiz';
import { addHype } from './hype';
import { chance, pick } from './rng';
import { addPost, playerHandle } from './social';
import { brandById, type SponsorDeal } from './sponsors';
import type { GameState } from './types';

const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

export const placementFee = (d: SponsorDeal) => Math.round((d.dovusBasi * 0.15) / 50) * 50;
export const placedThisWeek = (s: GameState) => s.pending.kamp?.sponsorPaylasim?.hafta === campWeekIdx(s);
export const placedBrand = (s: GameState) => s.pending.kamp?.sponsorPaylasim?.marka;

export const missionText = (d: SponsorDeal) =>
  d.gorev ? (d.gorev.tur === 'bitiris' ? L("Görev: maçı nakavt ya da submission ile kazan · +{0}", [$(d.gorev.odul)]) : L("Görev: maçı kazan · +{0}", [$(d.gorev.odul)])) : null;

export function placeSponsor(s: GameState, id: string): string {
  const k = s.pending.kamp;
  const d = (s.sponsorlar ?? []).find((x) => x.id === id);
  const b = d && brandById(d.marka);
  if (!k || !d || !b || placedThisWeek(s)) return '';
  const fee = placementFee(d);
  s.para += fee;
  k.sponsorPaylasim = { hafta: campWeekIdx(s), marka: d.marka };
  addHype(s, 2, L("Sponsorlu paylaşım"));
  addPost(s, { yazar: `${s.fighter.ad} ${s.fighter.soyad}`, kullanici: playerHandle(s), tur: 'oyuncu', metin: pick([L("Kamp devam ediyor. Yakıtım hazır: {0} #ortaklık", [b.ad]), L("Bugünkü antrenmandan bir kare. {0} her zaman yanımda. #sponsor", [b.ad]), L("Ter, disiplin ve {0}. Maç gecesine az kaldı. #ortaklık", [b.ad])]) });
  let out = L("{0} paylaşımı yayında: +{1}, hype +2.", [b.ad, $(fee)]);
  if (!d.gorev && chance(0.4)) {
    d.gorev = chance(0.5) ? { tur: 'bitiris', odul: Math.round((d.dovusBasi * 0.6) / 100) * 100 } : { tur: 'galibiyet', odul: Math.round((d.dovusBasi * 0.35) / 100) * 100 };
    out += ' ' + L("{0} özel bir görev gönderdi!", [b.ad]);
  }
  return out;
}
