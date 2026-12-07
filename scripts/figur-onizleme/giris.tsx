// Dövüşçü çiziminin geliştirme önizlemesi: birkaç poz, ten ve kıyafetle FigureHD'yi yan yana çizer.
// @ts-expect-error react-dom türleri projede yok; yalnızca geliştirme önizlemesi
import { createRoot } from 'react-dom/client';
import Svg, { G } from 'react-native-svg';
import { FigureHD as Figure } from '../../src/ui/rigBody';
import { POSES } from '../../src/ui/rigMath';
import { DEFAULT_LOOK } from '../../src/ui/avatarCore';

const kit = { shorts: '#b3121f', trim: '#f4c04e', glove: '#c1121f' } as any;
const poses: string[] = ((window as any).POZLAR ?? 'stance,jab,cross,headKick').split(',');
const tenler: number[] = (window as any).TENLER ?? [2];
function App() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', background: '#1a0c0e' }}>
      {poses.flatMap((pz) => tenler.map((ten) => (
        <div key={pz + ten} style={{ width: 440, height: 640 }}>
          <Svg width={440} height={640} viewBox="-42 -72 84 122">
            <G><Figure p={(POSES as any)[pz] ?? (POSES as any).stance} look={{ ...DEFAULT_LOOK, ten, sac: 'kisa', sakal: 'tam', sacRenk: 0 } as any} kit={kit} build={0.4} /></G>
          </Svg>
        </div>
      )))}
    </div>
  );
}
createRoot(document.getElementById('k')!).render(<App />);
