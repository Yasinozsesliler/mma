// Kariyer sonrası: Onur Listesi töreni (şartlar sağlandıysa) ve emeklilikten sonraki hayat. Oyuncu yolunu seçer,
// kariyerinin rakamlarına göre kısa bir epilog yazılır.
import { L } from '../i18n';
import { hofStatus, legacyScore, legacyTier } from './legacy';
import type { GameState } from './types';

export type AfterPath = 'antrenor' | 'spiker' | 'salon' | 'sessiz';
export const AFTER_PATHS: Record<AfterPath, { ad: () => string; ikon: string }> = {
  antrenor: { ad: () => L("Baş antrenör ol"), ikon: 'whistle' },
  spiker: { ad: () => L("Yorumcu koltuğuna otur"), ikon: 'microphone-variant' },
  salon: { ad: () => L("Kendi salonunu aç"), ikon: 'home-group' },
  sessiz: { ad: () => L("Sessizce çekil"), ikon: 'weather-sunset' },
};

export function hofSpeech(s: GameState): string | null {
  if (!hofStatus(s).hazir) return null;
  const r = s.rekor;
  const kemer = (s.kemerler ?? []).length;
  return L("Salon ayakta. Takdim konuşmasını eski hocan {0} yapıyor: “{1}-{2} bir rekor değil, bir ömür. {3} kemer, sayısız sabah koşusu… Onur Listesi'ne hoş geldin, {4}.” Plaketin, efsanelerin arasına asılıyor.", [s.takim.antrenor, r.g, r.m, kemer, s.fighter.soyad]);
}

export function afterEpilog(s: GameState, p: AfterPath): string {
  const r = s.rekor;
  const tier = legacyTier(legacyScore(s)).ad;
  const ko = r.ko + r.sub;
  switch (p) {
    case 'antrenor':
      return L("Kafesin kenarına geçtin. {0} galibiyetin ve {1} bitirişin, salona gelen gençlerin ezberinde. Beş yıl içinde öğrencilerinden biri seni köşesinde, kemer maçına çıkıyor. Herkes aynı şeyi söylüyor: “{2} gibi dövüşüyor.”", [r.g, ko, s.fighter.soyad]);
    case 'spiker':
      return L("Takım elbiseni giydin, mikrofonu aldın. Kafes kenarındaki yorumların klip oluyor; “Bu diz tam {0} işi!” cümlen meme oldu. Unvanın: {1}.", [s.fighter.soyad, tier]);
    case 'salon':
      return L("Memleketinde, ilk antrenman yaptığın sokağın köşesinde kendi salonunu açtın. Kapıda eldivenlerin asılı. Her sabah 06:00'da ışıklar yanıyor; çocuklar senin {0} maçını izleyerek ısınıyor.", [r.g + r.m + r.b]);
    default:
      return L("Kameraların olmadığı bir hayat seçtin. Sabah yürüyüşleri, ailenle sofralar… Bazen biri sokakta durdurup “Sen {0} değil misin?” diye soruyor. Gülümseyip başını sallıyorsun.", [s.fighter.soyad]);
  }
}
