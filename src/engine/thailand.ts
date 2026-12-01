// Tayland: Muay Thai kökenli dövüşçü. Kariyerin başında para için stadyum maçları, maç öncesi Wai Kru ritüeli.
// (Başlangıç bonusu data.ts'teki ülke modlarında, kamp ise gyms.ts'teki Tayland kampında.)
import { L, LOC } from '../i18n';
import { addStat } from './character';
import { chance, clamp, randInt } from './rng';
import type { GameState, Stats } from './types';

export interface ThaiState {
  /** Son stadyum maçının dövüş sayısı */
  stadyumSon?: number;
  /** Stadyum maçı karnesi */
  g?: number;
  m?: number;
}

type Params = Record<string, string | number>;
interface ThaiEvent {
  kosul: (s: GameState) => boolean;
  agirlik: number;
  kur: (s: GameState) => { baslik: string; metin: string; secenekler: string[]; params: Params };
  uygula: (s: GameState, secim: number, p: Params) => string;
}

export const isThai = (s: GameState) => s.fighter.uyruk === 'th';
const thOf = (s: GameState): ThaiState => (s.tayland ??= {});
const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
const STADIUMS = () => [L("Rajadamnern Arena"), L("Lumpini Park Stadyumu"), L("Omnoi Stadyumu"), L("Patong Boks Stadyumu")];

export const THAI_EVENTS: Record<string, ThaiEvent> = {
  'tay:stadyum': {
    kosul: (s) => isThai(s) && (s.stage === 'amator' || s.stage === 'bolgesel') && s.gecmis.length - (thOf(s).stadyumSon ?? -9) >= 4 && s.saglik >= 40,
    agirlik: 8,
    kur: (s) => {
      const st = STADIUMS()[randInt(0, STADIUMS().length - 1)];
      const ucret = s.stage === 'amator' ? randInt(12, 20) * 100 : randInt(25, 40) * 100;
      return {
        baslik: L("🇹🇭 Stadyumda Muay Thai Gecesi"),
        metin: L("{0} hafta sonu için seni Muay Thai kartına çağırıyor. Beş raunt, dirsekler serbest, bahisçiler köşede. Kazanırsan {1}.", [st, $(ucret)]),
        secenekler: [L("Dövüş: para ve tecrübe, sağlık riski"), L("Geç: MMA kampına odaklan")],
        params: { st, ucret },
      };
    },
    uygula: (s, i, p) => {
      const t = thOf(s);
      if (i !== 0) return L("Teklifi geçtin. Kru: “Doğru karar, kafes bekliyor.”");
      t.stadyumSon = s.gecmis.length;
      const p0 = clamp(0.35 + (s.fighter.stats.vurus - 40) / 60, 0.2, 0.85);
      const ucret = Number(p.ucret);
      if (chance(p0)) {
        t.g = (t.g ?? 0) + 1;
        s.para += ucret;
        addStat(s.fighter.stats, 'vurus', 1);
        s.saglik = clamp(s.saglik - 6, 0, 100);
        s.populerlik = clamp(s.populerlik + 1, 0, 100);
        return L("Üçüncü rauntta dirsekle kestin, hakem maçı durdurdu! +{0}, vuruş +1, sağlık -6. Stadyum karnen: {1}-{2}.", [$(ucret), t.g, t.m ?? 0]);
      }
      t.m = (t.m ?? 0) + 1;
      s.para += Math.round(ucret * 0.3);
      s.saglik = clamp(s.saglik - 12, 0, 100);
      return L("Rakip clinch’te seni dizle yıprattı, puanla kaybettin. Teselli ücreti +{0}, sağlık -12. Stadyum karnen: {1}-{2}.", [$(ucret * 0.3), t.g ?? 0, t.m]);
    },
  },
};

/** Maç öncesi Wai Kru: hocana ve köklerine selam. Odak ve bazen ekstra nefes. */
export function waiKru(s: GameState, mods: Partial<Stats>) {
  if (!isThai(s)) return;
  mods.iq = (mods.iq ?? 0) + 1;
  if (chance(0.5)) {
    mods.kondisyon = (mods.kondisyon ?? 0) + 1;
    s.haberler.unshift(L("🙏 Wai Kru’yu kusursuz yaptın. Seyirci sessizleşti, sen sakinleştin (IQ +1, kondisyon +1)."));
  } else {
    s.haberler.unshift(L("🙏 Kafeste kısa bir Wai Kru. Hocana selam, zihnin berrak (IQ +1)."));
  }
}
