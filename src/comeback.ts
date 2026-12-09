// Geri dönüş hediyesi: oyuncu 13 günden uzun ara verip döndüğünde, aktif kariyere bir kez para (bildirim 14. günde haber verir).
import { getPref, setPref } from './prefs';

const KEY = 'yol_son_acilis';
const DAY = 24 * 3600 * 1000;
let away: number | null = null;

/** Uygulama açılışında bir kez: son açılıştan bu yana geçen gün (ilk kez açılıyorsa 0). */
export function awayDays(): number {
  if (away != null) return away;
  const last = Number(getPref(KEY) || 0);
  away = last ? Math.floor((Date.now() - last) / DAY) : 0;
  setPref(KEY, String(Date.now()));
  return away;
}
let claimed = false;
/** Bu oturumda hediye hakkı var mı (bir kez)? */
export function takeComebackGift(): boolean {
  if (claimed || awayDays() < 13) return false;
  claimed = true;
  return true;
}
