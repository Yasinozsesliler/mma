// Tartı ve face-off sonrası hype'ın maça etkisi: yüksek heyecan adrenalin ve kalabalık desteği verir, deneyimsiz
// dövüşçüde sahne korkusu yaratabilir (psikolog önler). Face-off'u kazanan taraf ilk raunda özgüvenle başlar.
import { L } from '../i18n';
import { fanHype, mediaIdentity } from './campBiz';
import { staffLevel } from './staff';
import type { GameState, StatKey, Stats } from './types';

export interface HypeFx {
  ad: string;
  stat: StatKey;
  v: number;
  rakip?: boolean;
}

export function hypeEffects(s: GameState): HypeFx[] {
  const k = s.pending.kamp;
  if (!k) return [];
  const h = fanHype(s);
  const pro = s.rekor.g + s.rekor.m + s.rekor.b;
  const out: HypeFx[] = [];
  if (h >= 70) out.push({ ad: L("Adrenalin: kalabalık seni taşıyor"), stat: 'kondisyon', v: 1 });
  if (h >= 85) out.push({ ad: L("Arena ayakta: darbelere daha dayanıklısın"), stat: 'cene', v: 1 });
  const id = mediaIdentity(s);
  if (id === 'face' && h >= 40) out.push({ ad: L("Kahraman: kalabalık her vuruşunda ayağa kalkıyor"), stat: 'kondisyon', v: 1 });
  if (id === 'heel' && h >= 40) out.push({ ad: L("Kötü adam: salon rakibi destekliyor"), stat: 'kondisyon', v: 1, rakip: true });
  if (id === 'soguk' && h >= 40) out.push({ ad: L("Soğukkanlı: gürültü seni etkilemiyor"), stat: 'iq', v: 1 });
  if (h >= 70 && pro < 8 && id !== 'soguk' && !staffLevel(s, 'psikolog')) out.push({ ad: L("Sahne korkusu: büyük kalabalık seni geriyor"), stat: 'iq', v: -1 });
  const win = k.yuzyuzeSonuc?.kazanan;
  if (win === 'p') out.push({ ad: L("Face-off'u kazandın: rakip ilk raundu temkinli açacak"), stat: 'iq', v: -1, rakip: true });
  else if (win === 'o') out.push({ ad: L("Face-off'ta geri adım attın: rakip özgüvenli"), stat: 'iq', v: 1, rakip: true });
  return out;
}

export function hypeFightMods(s: GameState, mods: Partial<Stats>, oppMods: Partial<Stats>) {
  for (const f of hypeEffects(s)) {
    const m = f.rakip ? oppMods : mods;
    m[f.stat] = (m[f.stat] ?? 0) + f.v;
  }
}
