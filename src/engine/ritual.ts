// Kişisel ritüeller: dövüşçünün maç öncesi küçük takıntısı. Kampta ritüel bozulabilir; korunursa maçta güven
// (+1 zekâ), bozulursa odak kaybı (-1 zekâ). Ritüel seçmemek nötrdür.
import { L } from '../i18n';
import type { GameState, Stats } from './types';

export type RitualId = 'sort' | 'anne' | 'sarki' | 'yemek' | 'sessiz';
export const RITUALS: Record<RitualId, { ad: () => string; ikon: string; bozul: () => string }> = {
  sort: { ad: () => L("Şanslı şortla tartıya çık"), ikon: 'tshirt-crew', bozul: () => L("Şanslı şortun çamaşırhanede kayboldu.") },
  anne: { ad: () => L("Maç sabahı annenle telefon"), ikon: 'phone-in-talk', bozul: () => L("Annenin telefonu bozuldu; maç sabahı ulaşamayabilirsin.") },
  sarki: { ad: () => L("Soyunma odasında hep aynı şarkı"), ikon: 'music', bozul: () => L("Organizasyon soyunma odasında müzik çalmayı yasakladı.") },
  yemek: { ad: () => L("Tartıdan sonra aynı yemek"), ikon: 'food', bozul: () => L("Her tartıdan sonra yemek yediğin lokanta kapanmış.") },
  sessiz: { ad: () => L("Maç günü kimseyle konuşmamak"), ikon: 'volume-off', bozul: () => L("Maç günü sabahı organizasyon zorunlu bir röportaj ayarladı.") },
};

export function setRitual(s: GameState, id: RitualId | null) {
  s.rituel = id ?? undefined;
}

export function ritualMods(s: GameState, mods: Partial<Stats>): string | null {
  if (!s.rituel) return null;
  const bozuk = s.pending.kamp?.rituelBozuk;
  mods.iq = (mods.iq ?? 0) + (bozuk ? -1 : 1);
  return bozuk ? L("Ritüel bozuldu: odak dağınık (IQ -1)") : L("Ritüel tamam: güven yerinde (IQ +1)");
}
