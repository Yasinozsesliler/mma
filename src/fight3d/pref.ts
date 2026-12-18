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
