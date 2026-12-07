// Ülke bayrakları (SVG): oyundaki 18 ülke, 150×100 kutuda sade ama tanınır çizimler.
// Emoji bayrak her platformda aynı görünmediği için (Windows'ta harf olarak çıkar) kimlik kartında bunlar kullanılır.
import { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

const W = 150;
const H = 100;

/** n köşeli yıldız (merkez, dış ve iç yarıçap) */
function star(cx: number, cy: number, r: number, ri: number, n = 5, rot = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const rr = i % 2 ? ri : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return pts.join(' ');
}

const hBands = (cols: string[]) => cols.map((c, i) => <Rect key={i} x={0} y={(H / cols.length) * i} width={W} height={H / cols.length + 0.5} fill={c} />);
const vBands = (cols: string[]) => cols.map((c, i) => <Rect key={i} x={(W / cols.length) * i} y={0} width={W / cols.length + 0.5} height={H} fill={c} />);

/** Birleşik Krallık bayrağı (verilen kutuya) */
function Union({ w, h }: { w: number; h: number }) {
  return (
    <G>
      <Rect x={0} y={0} width={w} height={h} fill="#012169" />
      <Path d={`M0 0 L${w} ${h} M${w} 0 L0 ${h}`} stroke="#fff" strokeWidth={h * 0.2} />
      <Path d={`M0 0 L${w} ${h} M${w} 0 L0 ${h}`} stroke="#C8102E" strokeWidth={h * 0.07} />
      <Path d={`M${w / 2} 0 V${h} M0 ${h / 2} H${w}`} stroke="#fff" strokeWidth={h * 0.33} />
      <Path d={`M${w / 2} 0 V${h} M0 ${h / 2} H${w}`} stroke="#C8102E" strokeWidth={h * 0.2} />
    </G>
  );
}

export function FlagArt({ code }: { code: string }) {
  switch (code) {
    case 'tr':
      return (
        <G>
          <Rect width={W} height={H} fill="#E30A17" />
          <Circle cx={56} cy={50} r={25} fill="#fff" />
          <Circle cx={62.5} cy={50} r={20} fill="#E30A17" />
          <Polygon points={star(88, 50, 12.5, 5, 5, 180)} fill="#fff" />
        </G>
      );
    case 'us':
      return (
        <G>
          {Array.from({ length: 13 }, (_, i) => <Rect key={i} x={0} y={(H / 13) * i} width={W} height={H / 13 + 0.3} fill={i % 2 ? '#fff' : '#B22234'} />)}
          <Rect x={0} y={0} width={64} height={(H / 13) * 7} fill="#3C3B6E" />
          {Array.from({ length: 30 }, (_, i) => <Circle key={i} cx={6 + (i % 6) * 10.6 + (Math.floor(i / 6) % 2) * 5} cy={6 + Math.floor(i / 6) * 10.5} r={1.8} fill="#fff" />)}
        </G>
      );
    case 'br':
      return (
        <G>
          <Rect width={W} height={H} fill="#009C3B" />
          <Polygon points={`${W / 2},9 ${W - 12},50 ${W / 2},91 12,50`} fill="#FFDF00" />
          <Circle cx={W / 2} cy={50} r={24} fill="#002776" />
          <Path d={`M${W / 2 - 24} 46 Q${W / 2} 38 ${W / 2 + 24} 54`} stroke="#fff" strokeWidth={4} fill="none" />
        </G>
      );
    case 'ru':
      return <G>{hBands(['#fff', '#0039A6', '#D52B1E'])}</G>;
    case 'gb':
      return <Union w={W} h={H} />;
    case 'ie':
      return <G>{vBands(['#169B62', '#fff', '#FF883E'])}</G>;
    case 'fr':
      return <G>{vBands(['#0055A4', '#fff', '#EF4135'])}</G>;
    case 'de':
      return <G>{hBands(['#000', '#DD0000', '#FFCE00'])}</G>;
    case 'pl':
      return <G>{hBands(['#fff', '#DC143C'])}</G>;
    case 'cz':
      return (
        <G>
          {hBands(['#fff', '#D7141A'])}
          <Polygon points={`0,0 ${W / 2},50 0,${H}`} fill="#11457E" />
        </G>
      );
    case 'ge':
      return (
        <G>
          <Rect width={W} height={H} fill="#fff" />
          <Path d={`M${W / 2} 0 V${H} M0 50 H${W}`} stroke="#FF0000" strokeWidth={20} />
          {[
            [37, 25],
            [113, 25],
            [37, 75],
            [113, 75],
          ].map(([x, y]) => (
            <Path key={`${x}${y}`} d={`M${x} ${y - 9} V${y + 9} M${x - 9} ${y} H${x + 9}`} stroke="#FF0000" strokeWidth={5} />
          ))}
        </G>
      );
    case 'kz':
      return (
        <G>
          <Rect width={W} height={H} fill="#00AFCA" />
          <Polygon points={star(W / 2, 42, 22, 15, 16, 0)} fill="#FEC50C" />
          <Circle cx={W / 2} cy={42} r={13} fill="#FEC50C" />
          <Path d={`M${W / 2 - 26} 72 Q${W / 2} 60 ${W / 2 + 26} 72 Q${W / 2} 66 ${W / 2 - 26} 72 Z`} fill="#FEC50C" />
          <Rect x={8} y={6} width={6} height={88} fill="#FEC50C" opacity={0.9} />
        </G>
      );
    case 'mx':
      return (
        <G>
          {vBands(['#006847', '#fff', '#CE1126'])}
          <Circle cx={W / 2} cy={50} r={12} fill="#8C5A2B" />
          <Path d={`M${W / 2 - 14} 58 Q${W / 2} 68 ${W / 2 + 14} 58`} stroke="#006847" strokeWidth={3} fill="none" />
        </G>
      );
    case 'jp':
      return (
        <G>
          <Rect width={W} height={H} fill="#fff" />
          <Circle cx={W / 2} cy={50} r={30} fill="#BC002D" />
        </G>
      );
    case 'ng':
      return <G>{vBands(['#008751', '#fff', '#008751'])}</G>;
    case 'au':
      return (
        <G>
          <Rect width={W} height={H} fill="#012169" />
          <Union w={W / 2} h={H / 2} />
          <Polygon points={star(37, 76, 13, 6, 7)} fill="#fff" />
          {[
            [112, 20, 6],
            [96, 48, 6],
            [126, 44, 6],
            [112, 82, 6],
            [118, 60, 3.5],
          ].map(([x, y, r]) => (
            <Polygon key={`${x}${y}`} points={star(x, y, r, r * 0.45, 7)} fill="#fff" />
          ))}
        </G>
      );
    case 'az':
      return (
        <G>
          {hBands(['#0092BC', '#E4002B', '#00AF66'])}
          <Circle cx={68} cy={50} r={12} fill="#fff" />
          <Circle cx={71} cy={50} r={10} fill="#E4002B" />
          <Polygon points={star(84, 50, 6.5, 3, 8)} fill="#fff" />
        </G>
      );
    case 'th':
      return (
        <G>
          <Rect width={W} height={H} fill="#A51931" />
          <Rect y={H / 6} width={W} height={(H * 4) / 6} fill="#F4F5F8" />
          <Rect y={H / 3} width={W} height={H / 3} fill="#2D2A4A" />
        </G>
      );
    default:
      return <Rect width={W} height={H} fill="#444" />;
  }
}
