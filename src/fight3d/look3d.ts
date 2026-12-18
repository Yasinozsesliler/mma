// Oyundaki dövüşçü görünümü ve kıyafeti → 3D sahnenin dövüşçü seçenekleri (web3d/index.html makeFighter).
// 3D'de karşılığı olmayan seçenek en yakınıyla gösterilir; dövüşçü hiçbir zaman eksik görünmez.
import type { Appearance, Stats } from '../engine/types';
import { EYE_COLORS, HAIR_COLORS, SKIN_TONES } from '../ui/avatarCore';

type Kit = { shorts: string; trim: string; glove: string; gloveTrim?: string; desen?: string; desenRenk?: string };
const hex = (c: string) => parseInt(c.replace('#', ''), 16);

/** Oyundaki 10 saç modelinin hepsi 3D'de var */
const SAC: Record<Appearance['sac'], string> = {
  kazik: 'kazik',
  kisa: 'kisa',
  mohawk: 'mohawk',
  kel: 'kel',
  uzun: 'uzun',
  topuz: 'topuz',
  afro: 'afro',
  orgu: 'orgu',
  atkuyrugu: 'atkuyrugu',
  yanayrik: 'yanayrik',
};
const DESEN = new Set(['alev', 'kaplan', 'simsek', 'yildiz', 'damla']);

export function fighter3D(look: Appearance, kit: Kit) {
  const tat = look.desen || look.dovmeler?.includes('gogus') ? 'gogus' : look.dovmeler?.includes('kol') ? 'kol' : look.dovme ? 'tribal' : 'yok';
  return {
    skin: hex(SKIN_TONES[look.ten] ?? SKIN_TONES[2]),
    hair: hex(HAIR_COLORS[look.sacRenk] ?? HAIR_COLORS[0]),
    iris: EYE_COLORS[look.goz] ?? EYE_COLORS[0],
    style: SAC[look.sac] ?? 'kisa',
    beard: look.kadin || look.sakal === 'yok' ? undefined : look.sakal,
    shorts: kit.shorts,
    stripe: kit.trim,
    glove: hex(kit.glove),
    ...(kit.desen && DESEN.has(kit.desen) ? { desen: kit.desen, desenRenk: kit.desenRenk ?? kit.trim } : {}),
    ...(tat !== 'yok' ? { tattoo: true, tat } : {}),
  };
}

/** Oyun istatistikleri (0-100) → 3D sahnenin aralığı (20-99) */
export function stats3D(st: Stats) {
  const c = (n: number) => Math.max(20, Math.min(99, Math.round(n)));
  return { vurus: c(st.vurus), gures: c(st.gures), yer: c(st.yer), kondisyon: c(st.kondisyon), cene: c(st.cene), hiz: c(st.hiz), iq: c(st.iq) };
}
