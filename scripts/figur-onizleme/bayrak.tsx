// Bayrak rozetlerinin önizlemesi (geliştirme): 18 ülkeyi yan yana çizer.
// @ts-expect-error react-dom türleri projede yok; yalnızca geliştirme önizlemesi
import { createRoot } from 'react-dom/client';
import { OctFlag } from '../../src/ui/metalUi';

const KODLAR = ['tr', 'us', 'br', 'ru', 'gb', 'ie', 'fr', 'de', 'pl', 'cz', 'ge', 'kz', 'mx', 'jp', 'ng', 'au', 'az', 'th'];
createRoot(document.getElementById('k')!).render(
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 10, background: '#141416', width: 860 }}>
    {KODLAR.map((k) => <OctFlag key={k} code={k} size={130} />)}
  </div>,
);
