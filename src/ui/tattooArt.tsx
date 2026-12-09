// 👑 Premium dövme desenleri (yalnız Premium sahipleri dövmeciden oyun parasıyla yaptırabilir). Göğse büyük desen;
// portre (avatarHD) ve dövüş çizimlerinde (rig, rigBody) aynı çizim ölçeklenir. Çizimler 20x20 kutuda, çizgi sanatı.
import { G, Path } from 'react-native-svg';
import type { TattooArt } from '../engine/style';
import { L } from '../i18n';

export const TATTOO_ART: { id: TattooArt; ad: () => string; d: string }[] = [
  { id: 'bozkurt', ad: () => L("Bozkurt"), d: 'M4 7 L6 2 L9 6 L11 6 L14 2 L16 7 L15 12 L10 18 L5 12 Z M7 9.5 L9 10.5 M13 9.5 L11 10.5 M9 14 L10 15 L11 14' },
  { id: 'kartal', ad: () => L("Kartal"), d: 'M10 7 C7 3.5 3 3.5 1 6.5 C4 6.5 6 8 7 10 C5 10 3 12 2 14 C5 13 8 12.5 10 14.5 C12 12.5 15 13 18 14 C17 12 15 10 13 10 C14 8 16 6.5 19 6.5 C17 3.5 13 3.5 10 7 Z M10 7 L10 18' },
  { id: 'ejderha', ad: () => L("Ejderha"), d: 'M3 17 C6 19 9.5 15 7.5 11.5 C5.5 8 8 4 12 4.5 C15.5 5 16.5 9 14 11 C12 12.5 12.5 15 15 15.5 M12 4.5 L13.5 1.5 L15 4.8 M14.5 6.5 L17.5 6 M15 15.5 L17.5 13.8 M15 15.5 L17 17.5' },
  { id: 'kaplan', ad: () => L("Kaplan"), d: 'M5 4 Q10 2 15 4 Q18 9 15 15 Q10 19 5 15 Q2 9 5 4 Z M6.5 7 L8.5 8.5 M13.5 7 L11.5 8.5 M4 10 L7 10.5 M16 10 L13 10.5 M8.5 13 Q10 14.5 11.5 13 M10 11 L10 12.5' },
  { id: 'gul', ad: () => L("Gül ve hançer"), d: 'M10 6.5 C7 6.5 6 9.5 8 11.5 C10 13.5 13 11.5 12 8.5 C11 6.5 9 7.5 10 9.5 M3 3 L17 17 M15 15 L17 13 M5 5 L3.5 6.5 M8.5 13 C7 15 5 15 4.5 14' },
  { id: 'oni', ad: () => L("Oni maskesi"), d: 'M3 4 L6 8 M17 4 L14 8 M4 8 Q10 4 16 8 L15 15 Q10 19 5 15 Z M6.5 10 L9 11.2 M13.5 10 L11 11.2 M7 14 L8 15 L9 14 L10 15 L11 14 L12 15 L13 14' },
];
export const tattooArt = (id?: string) => TATTOO_ART.find((t) => t.id === id);

/** (x, y): desenin merkezi; size: genişlik (birim). */
export function TattooGlyph({ id, x, y, size, color = '#141418', opacity = 0.75, rotate = 0 }: { id?: string; x: number; y: number; size: number; color?: string; opacity?: number; rotate?: number }) {
  const t = tattooArt(id);
  if (!t) return null;
  const k = size / 20;
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate}) scale(${k}) translate(-10 -10)`} opacity={opacity}>
      <Path d={t.d} stroke={color} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </G>
  );
}
