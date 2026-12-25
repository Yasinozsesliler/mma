// Günlük teklif bütçesi: maç sonu teklif kartı bir günde en fazla 3 kez çıkar.
// Doruk anları (ünvan maçı, nakavtla yenilgi) bütçe kaldıkça her zaman çıkar; sıradan maçlarda (açık fırsat olsa bile)
// günde en fazla 2 kez ve son tekliften sonra en az 3 maç geçince. Oyuncu teklife alışıp görmezden gelmesin diye.
import { getPref, setPref } from '../prefs';

const KEY = 'yol_teklif_butce';
export const OFFER_DAY_CAP = 3;
const NORMAL_CAP = 2;
const GAP = 3;

type B = { d: string; n: number; normal: number; son: number };
const today = () => new Date().toDateString();

function load(): B {
  try {
    const x = JSON.parse(getPref(KEY) || '{}') as Partial<B>;
    if (x && x.d === today()) return { d: x.d, n: x.n ?? 0, normal: x.normal ?? 0, son: x.son ?? -99 };
    return { d: today(), n: 0, normal: 0, son: typeof x?.son === 'number' ? x.son : -99 };
  } catch {
    return { d: today(), n: 0, normal: 0, son: -99 };
  }
}

/** Bu maçın sonunda teklif kartı çıkabilir mi */
export function offerAllowed(fights: number, peak: boolean): boolean {
  const b = load();
  if (b.n >= OFFER_DAY_CAP) return false;
  if (peak) return true;
  return b.normal < NORMAL_CAP && fights - b.son >= GAP;
}

/** Teklif kartı gösterildi */
export function noteOfferShown(fights: number, peak: boolean) {
  const b = load();
  b.n += 1;
  if (!peak) b.normal += 1;
  b.son = fights;
  setPref(KEY, JSON.stringify(b));
}
