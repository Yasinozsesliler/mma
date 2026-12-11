// Arena teması: maçın şehrine göre tavandan sarkan dev ekranda şehrin simgesi (silüet) ve şehir adı, iki yanda
// organizasyonun renginde sarkan pankartlar. SVG içinde çizilir; kafes sahnesinin üst kısmına oturur.
import { memo } from 'react';
import { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { CITIES } from '../engine/worldMap';

/** 100 × 30'luk kutuda şehir silüetleri */
const SILUET: Record<string, string> = {
  istanbul: 'M9 30V13h2v17zM89 30V13h2v17zM9 13l1-6 1 6zM89 13l1-6 1 6zM24 30Q24 11 50 9Q76 11 76 30zM37 30Q37 19 50 18Q63 19 63 30zM49 9V5h2v4z',
  paris: 'M50 1L52.5 12L57 30H53.5Q50 23 46.5 30H43L47.5 12zM46 12h8v1.6h-8zM44.5 20h11v1.6h-11z',
  londra: 'M18 30V9h9v21zM18 9l4.5-7 4.5 7zM20 13h5v4h-5zM60 30l6-16 6 16z',
  newyork: 'M6 30V16h9v14zM17 30V10h8v20zM27 30V4h4V1h2v3h4v26zM40 30V13h9v17zM52 30V19h7v11zM62 30V8h8v22zM73 30V15h9v15zM85 30V20h9v10z',
  vegas: 'M8 30L25 11L42 30zM62 30V7h3v23zM58 10h11v3H58zM74 30V17h8v13zM86 30V21h7v9z',
  tokyo: 'M50 1L57 30H43zM46 16h8v1.6h-8zM44 23h12v1.6H44zM16 30V22h12v8zM14 22h16l-3-4H17zM16 18h12l-2-3h-8z',
  dubai: 'M50 0L53.5 30H46.5zM34 30V14h6v16zM60 30V11h6v19zM24 30V20h7v10zM72 30V18h6v12z',
  abudabi: 'M30 30Q30 14 50 12Q70 14 70 30zM44 30Q44 22 50 21Q56 22 56 30zM20 30V12h3v18zM77 30V12h3v18z',
  moskova: 'M22 30V18h10v12zM27 18q-7-5 0-12q7 7 0 12zM45 30V14h12v16zM51 14q-9-6 0-13q9 7 0 13zM70 30V19h9v11zM74.5 19q-6-4 0-9q6 5 0 9z',
  rio: 'M0 30Q28 8 56 30zM28 15V8M23 10.5h10M28 8v-2M60 30Q78 18 100 30z',
  bangkok: 'M50 1L54 13L60 30H40L46 13zM30 30L34 19L38 30zM62 30L66 19L70 30z',
  sidney: 'M20 30Q30 12 40 30zM34 30Q46 8 58 30zM52 30Q62 14 72 30zM10 30h80v-1H10z',
};
const SILUET_ALIAS: Record<string, string> = { orlando: 'newyork', miami: 'newyork', riyad: 'abudabi', manchester: 'londra', saopaulo: 'rio', mexico: 'rio', sanghay: 'tokyo', singapur: 'dubai' };
const GENEL = 'M4 30V18h8v12zM14 30V12h7v18zM23 30V20h6v10zM31 30V8h7v22zM40 30V16h9v14zM51 30V11h6v19zM59 30V19h8v11zM69 30V14h7v16zM78 30V21h8v9zM88 30V16h8v14z';

export const cityName = (id?: string) => CITIES.find((c) => c.id === id)?.ad ?? '';

/**
 * x, y: ekranın sol üst köşesi; w: ekran genişliği (yükseklik w * 0.32).
 * banners: sahnenin iki yanına sarkan organizasyon pankartları (W: sahne genişliği).
 */
export const ArenaTheme = memo(function ArenaTheme({ x, y, w, sehir, renk, logo, W, bannerTop, bannerH }: { x: number; y: number; w: number; sehir?: string; renk: string; logo?: string; W?: number; bannerTop?: number; bannerH?: number }) {
  const h = w * 0.32;
  const d = (sehir && (SILUET[sehir] ?? SILUET[SILUET_ALIAS[sehir] ?? ''])) || GENEL;
  const s = (w * 0.84) / 100;
  const ad = cityName(sehir).toLocaleUpperCase('tr');
  return (
    <G>
      {/* Tavan askıları */}
      <Line x1={x + w * 0.2} y1={0} x2={x + w * 0.2} y2={y} stroke="#2a2d35" strokeWidth={0.6} />
      <Line x1={x + w * 0.8} y1={0} x2={x + w * 0.8} y2={y} stroke="#2a2d35" strokeWidth={0.6} />
      {/* Dev ekran */}
      <Rect x={x} y={y} width={w} height={h} rx={1.5} fill="#05060a" stroke={renk} strokeWidth={0.7} strokeOpacity={0.8} />
      <Rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={1} fill={renk} opacity={0.08} />
      <G transform={`translate(${x + w * 0.08} ${y + h * 0.06}) scale(${s} ${(h * 0.66) / 30})`}>
        <Path d={d} fill={renk} opacity={0.75} />
      </G>
      {ad ? (
        <SvgText x={x + w / 2} y={y + h - 2} fill="#ffffff" opacity={0.9} fontSize={Math.max(3.2, w * 0.07)} fontWeight="bold" textAnchor="middle" letterSpacing={1}>
          {ad}
        </SvgText>
      ) : null}
      {/* Organizasyon pankartları */}
      {W && logo
        ? [W * 0.04, W * 0.96 - W * 0.06].map((bx, i) => (
            <G key={i}>
              <Rect x={bx} y={bannerTop ?? y} width={W * 0.06} height={bannerH ?? h * 1.6} fill={renk} opacity={0.82} />
              <Path d={`M${bx} ${(bannerTop ?? y) + (bannerH ?? h * 1.6)} l${W * 0.03} ${W * 0.02} l${W * 0.03} ${-W * 0.02}z`} fill={renk} opacity={0.82} />
              <SvgText x={bx + W * 0.03} y={(bannerTop ?? y) + (bannerH ?? h * 1.6) * 0.55} fill="#0b0b0d" fontSize={Math.max(3, W * 0.018)} fontWeight="bold" textAnchor="middle" transform={`rotate(-90 ${bx + W * 0.03} ${(bannerTop ?? y) + (bannerH ?? h * 1.6) * 0.55})`}>
                {logo.slice(0, 6)}
              </SvgText>
            </G>
          ))
        : null}
    </G>
  );
});
