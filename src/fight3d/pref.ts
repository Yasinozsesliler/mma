// 3D dövüş görünümü tercihi (yalnızca MMA maçları). Varsayılan kapalı: 2D kalır, oyuncu ayarlardan açar.
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { track } from '../analytics';
import { getPref, setPref } from '../prefs';

const KEY = 'yol_3d';
const SEEN = 'yol_3d_duyuru';
const subs = new Set<() => void>();
let on = getPref(KEY) === '1';
/** 3D bu platformda var mı (web sürümünde yok) */
export const supports3D = () => Platform.OS === 'ios' || Platform.OS === 'android';
export const is3D = () => on && supports3D();
export function set3D(v: boolean) {
  on = v;
  setPref(KEY, v ? '1' : '0');
  track('gorunum_3d', { acik: v ? 1 : 0 });
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const use3D = () => useSyncExternalStore(subscribe, is3D, is3D);
/** Bir kerelik "3D geldi" duyurusu gösterildi mi */
export const announceSeen = () => getPref(SEEN) === '1';
export const markAnnounced = () => setPref(SEEN, '1');

/** 3D grafik kalitesi: oto (telefona göre ölçülür), dusuk, orta, yuksek */
export type Kalite3D = 'oto' | 'dusuk' | 'orta' | 'yuksek';
const QKEY = 'yol_3d_kalite';
const QS: Kalite3D[] = ['oto', 'dusuk', 'orta', 'yuksek'];
let q: Kalite3D = (QS as string[]).includes(getPref(QKEY) ?? '') ? (getPref(QKEY) as Kalite3D) : 'oto';
export const kalite3D = () => q;
export function nextKalite3D() {
  q = QS[(QS.indexOf(q) + 1) % QS.length];
  setPref(QKEY, q);
  track('kalite_3d', { k: q });
  subs.forEach((f) => f());
}
export const useKalite3D = () => useSyncExternalStore(subscribe, kalite3D, kalite3D);

/** Android'de 3D bazı cihazlarda zorlayabilir: açarken gösterilen uyarı metni */
export const ANDROID_3D_WARN = "Android'de 3D, cihazın gücüne göre kasma, donma, takılma ve ısınmaya yol açabilir. Sorun olursa 3D grafik kalitesini Düşük yap ya da 3D'yi kapatıp 2D'ye dön.";
