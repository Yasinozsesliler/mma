// Zorluk kartları: kariyer başında birlikte seçilen ek kurallar. Her kart oyunu zorlaştırır ve efsane puanını
// (legacy) çarpar. "Tek can" her meydan okuma ve zorluk seviyesiyle birleşir: ilk yenilgi kariyeri bitirir.
import { L } from '../i18n';
import { clamp } from './rng';
import type { GameState, Stats } from './types';

export type CardId = 'tekcan' | 'yasli' | 'besparasiz' | 'camcene' | 'kotusohret' | 'kilo' | 'teksilah';

export const MOD_CARDS: Record<CardId, { ad: () => string; aciklama: () => string; carpan: number; icon: string; renk: string }> = {
  tekcan: { ad: () => L("Tek can"), aciklama: () => L("İlk yenilgide kariyerin biter. Amatör maçlar dahil, geri dönüş yok."), carpan: 1.6, icon: 'heart-broken', renk: '#e63946' },
  yasli: { ad: () => L("Geç başlangıç"), aciklama: () => L("34 yaşında başlarsın. Vücut zamana karşı yarışıyor."), carpan: 1.3, icon: 'timer-sand', renk: '#f59e3b' },
  besparasiz: { ad: () => L("Beş parasız"), aciklama: () => L("Cebinde tek kuruş olmadan başlarsın; salon ücretleri iki katı."), carpan: 1.2, icon: 'cash-remove', renk: '#3ecf7a' },
  camcene: { ad: () => L("Cam çene"), aciklama: () => L("Çene istatistiğin 12 puan düşük başlar."), carpan: 1.25, icon: 'emoticon-dead-outline', renk: '#5ec8ff' },
  kotusohret: { ad: () => L("Kötü şöhret"), aciklama: () => L("Popülerliğin ve takipçin yarıdan başlar. Basın seni sevmiyor."), carpan: 1.15, icon: 'account-cancel', renk: '#b57bff' },
  kilo: { ad: () => L("Kilo derdi"), aciklama: () => L("Her kilo kesimi 1,5 kilo daha fazla başlar."), carpan: 1.15, icon: 'scale-bathroom', renk: '#30b0c7' },
  teksilah: { ad: () => L("Tek silah"), aciklama: () => L("Yer ve güreş istatistiklerin 15 puan düşük başlar."), carpan: 1.2, icon: 'hand-back-right-off', renk: '#f2c14e' },
};
export const CARD_IDS = Object.keys(MOD_CARDS) as CardId[];

export const hasCard = (s: GameState, id: CardId) => !!s.zorKart?.includes(id);

/** Seçili kartların toplam puan çarpanı */
export const cardMult = (ids: readonly CardId[] | undefined) => Math.round((ids ?? []).reduce((a, id) => a * MOD_CARDS[id].carpan, 1) * 100) / 100;

/** Kariyer oluşturulurken kartları uygular (yaş, para, istatistik, şöhret). */
export function applyCards(s: GameState, ids: readonly CardId[] | undefined) {
  if (!ids?.length) return;
  s.zorKart = [...ids];
  const st: Stats = s.fighter.stats;
  if (ids.includes('yasli')) {
    s.fighter.yas = Math.max(34, s.fighter.yas);
    s.fighter.baslangicYasi = s.fighter.yas;
  }
  if (ids.includes('besparasiz')) s.para = 0;
  if (ids.includes('camcene')) st.cene = clamp(st.cene - 12, 10, 99);
  if (ids.includes('teksilah')) {
    st.yer = clamp(st.yer - 15, 10, 99);
    st.gures = clamp(st.gures - 15, 10, 99);
  }
  if (ids.includes('kotusohret')) {
    s.populerlik = Math.round(s.populerlik / 2);
    if (s.takipci) s.takipci = Math.max(50, Math.round(s.takipci / 2));
  }
}

/** Salon ücreti çarpanı */
export const cardFeeMult = (s: GameState) => (hasCard(s, 'besparasiz') ? 2 : 1);
/** Kilo kesimi başlangıç fazlası eki */
export const cardCutExtra = (s: GameState) => (hasCard(s, 'kilo') ? 1.5 : 0);

/** Dövüş sonrası: tek can kartında yenilgi kariyeri bitirir. */
export function cardsAfterFight(s: GameState, lost: boolean): string[] {
  if (!lost || !hasCard(s, 'tekcan')) return [];
  s.meydanBitti = true;
  s.haberler.unshift(L("💔 Tek can: ilk yenilgi geldi, kariyer burada bitiyor."));
  return [L("💔 TEK CAN: İlk yenilgi kariyerini bitirdi. Efsane puanın ×{0} sayılır.", [cardMult(s.zorKart)])];
}
