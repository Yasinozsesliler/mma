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
/** 3D ışığında 2D tonları soluk (açık tenler bembeyaz) görünüyordu: aynı sıra, ışığa göre ayarlanmış tonlar */
const SKIN_3D = ['#e8b996', '#dba27c', '#c98b62', '#b5774e', '#985d37', '#7c4829', '#5e341c', '#412314'];
/** Siklete göre gövde ölçeği; oyuncunun boyu (cm) varsa ona göre ince ayar */
const SIKLET_K: Record<string, number> = { sinek: 0.93, horoz: 0.95, tuy: 0.96, hafif: 0.98, welter: 1, orta: 1.02, yariagir: 1.04, agir: 1.06 };
export function bodyScale3D(siklet?: string, boy?: number) {
  const k = SIKLET_K[siklet ?? ''] ?? 1;
  const b = boy ? (boy - 178) / 178 * 0.6 : 0;
  return Math.round(Math.max(0.9, Math.min(1.1, k + b)) * 1000) / 1000;
}
/** Çok koyu saç 3D'de düz siyah bir leke gibi görünüyordu: biraz açılır */
const liftHair = (c: string) => {
  const n = hex(c), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r + g + b < 120 ? 0x2a2019 : n;
};

export function fighter3D(look: Appearance, kit: Kit, boyK = 1) {
  const tat = look.desen || look.dovmeler?.includes('gogus') ? 'gogus' : look.dovmeler?.includes('kol') ? 'kol' : look.dovme ? 'tribal' : 'yok';
  return {
    skin: hex(SKIN_3D[look.ten] ?? SKIN_TONES[look.ten] ?? SKIN_3D[2]),
    hair: liftHair(HAIR_COLORS[look.sacRenk] ?? HAIR_COLORS[0]),
    boyK,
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
