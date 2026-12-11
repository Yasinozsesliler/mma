// Yeni görünümün yandan baş çizimi ve MMA eldiveni. Klasik Head ile aynı merkez ve ölçek (kafatası ≈ 8.2×9.6):
// saç biçimleri, hasar izleri ve göz yeri aynı noktalarda kalır, ama yüz gerçek bir profil olarak çizilir
// (alın, kaş kemiği, burun, dudak, çene, çene açısı), boyun kalın ve kaslıdır, ışık önden ve yukarıdan gelir.
import { useId } from 'react';
import { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import type { Appearance } from '../engine/types';
import { HAIR_COLORS } from './FighterAvatar';
import { add, down, shade } from './rigMath';

type V = { x: number; y: number };
const f = (n: number) => n.toFixed(2);

/** Profil yüz ve kafatası (merkez c, sağa bakar) */
function profile(c: V): string {
  const p = (x: number, y: number) => `${f(c.x + x)} ${f(c.y + y)}`;
  return [
    `M${p(-7.2, -5.6)}`,
    `Q${p(-3.6, -10.9)} ${p(1.6, -9.8)}`,
    `Q${p(6.8, -8.4)} ${p(7.7, -3.8)}`,
    `L${p(8.5, -2.3)}`,
    `Q${p(7.7, -1.3)} ${p(8.1, 0.2)}`,
    `L${p(10.5, 2.7)}`,
    `Q${p(10.5, 3.7)} ${p(9.1, 3.7)}`,
    `L${p(8.8, 4.3)}`,
    `Q${p(9.4, 4.7)} ${p(9.0, 5.2)}`,
    `L${p(8.5, 5.6)}`,
    `Q${p(9.0, 6.0)} ${p(8.7, 6.5)}`,
    `Q${p(9.0, 8.2)} ${p(7.0, 8.9)}`,
    `Q${p(3.2, 9.8)} ${p(0.6, 7.6)}`,
    `Q${p(-2.8, 5.2)} ${p(-6.4, 4.2)}`,
    `Q${p(-9.2, 0.2)} ${p(-7.2, -5.6)}`,
    'Z',
  ].join(' ');
}

export function HeadHD({ c, ang, look, skin, hasar = 0 }: { c: V; ang: number; look: Appearance; skin: string; hasar?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const hair = HAIR_COLORS[look.sacRenk] ?? HAIR_COLORS[0];
  const s = look.sac;
  const dark = shade(skin, -38);
  const deep = shade(skin, -70);
  const lite = shade(skin, 30);
  const X = (x: number) => c.x + x;
  const Y = (y: number) => c.y + y;
  const kisa = s === 'kisa' || s === 'yanayrik' || s === 'topuz' || s === 'uzun' || s === 'orgu' || s === 'atkuyrugu';
  const erkek = !look.kadin;
  return (
    <G transform={`rotate(${f(ang)} ${f(c.x)} ${f(c.y)}) translate(0 2.2)`}>
      <Defs>
        <LinearGradient id={`hs${uid}`} gradientUnits="userSpaceOnUse" x1={f(X(8))} y1={f(Y(-8))} x2={f(X(-8))} y2={f(Y(6))}>
          <Stop offset="0" stopColor={shade(skin, 26)} />
          <Stop offset="0.45" stopColor={skin} />
          <Stop offset="1" stopColor={shade(skin, -45)} />
        </LinearGradient>
        <LinearGradient id={`hn${uid}`} gradientUnits="userSpaceOnUse" x1={f(X(5))} y1={f(Y(8))} x2={f(X(-7))} y2={f(Y(8))}>
          <Stop offset="0" stopColor={shade(skin, -8)} />
          <Stop offset="1" stopColor={shade(skin, -55)} />
        </LinearGradient>
        <RadialGradient id={`hh${uid}`} cx={f(X(1))} cy={f(Y(-7))} r="11" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={shade(hair, 28)} />
          <Stop offset="1" stopColor={shade(hair, -20)} />
        </RadialGradient>
      </Defs>

      {/* Arkada kalan saç */}
      {s === 'afro' ? <Circle cx={X(-1)} cy={Y(-3)} r={12.5} fill={`url(#hh${uid})`} /> : null}
      {s === 'topuz' ? <Circle cx={X(-8)} cy={Y(-7)} r={4} fill={`url(#hh${uid})`} /> : null}
      {s === 'uzun' || s === 'orgu' ? <Path d={`M${X(-7)} ${Y(-6)} q-5 10 -2 18 l4 0 q-2 -8 2 -16 z`} fill={hair} /> : null}
      {s === 'atkuyrugu' ? <Path d={`M${X(-6)} ${Y(-7)} q-9 1 -9 10 q0 5 -3 9 q7 -2 8 -9 q1 -5 5 -6 z`} fill={hair} /> : null}

      {/* Boyun: kaslı ama kafadan belirgin ince; arkada trapeze, önde gırtlak ve boyun kası */}
      <Path d={`M${X(3)} ${Y(7)} L${X(4)} ${Y(14.5)} L${X(-5.4)} ${Y(15)} Q${X(-5.6)} ${Y(8.6)} ${X(-4.6)} ${Y(4.2)} Z`} fill={`url(#hn${uid})`} />
      <Path d={`M${X(-1.6)} ${Y(4.4)} Q${X(0.8)} ${Y(9)} ${X(3.2)} ${Y(13.6)}`} stroke={deep} strokeWidth={0.7} fill="none" opacity={0.45} />
      <Path d={`M${X(2.8)} ${Y(8.8)} q0.8 1.2 0.5 2.4`} stroke={lite} strokeWidth={0.7} fill="none" opacity={0.35} />
      <Path d={`M${X(-4.8)} ${Y(5.4)} Q${X(-5.5)} ${Y(9.4)} ${X(-5.2)} ${Y(14)}`} stroke="#ff5a3c" strokeWidth={0.9} fill="none" opacity={0.35} />

      {/* Kafa: profil, gölge payı, ışık */}
      <Path d={profile({ x: c.x + 0.5, y: c.y + 0.5 })} fill={deep} opacity={0.45} />
      <Path d={profile(c)} fill={`url(#hs${uid})`} />
      <Path d={profile(c)} fill="none" stroke={shade(skin, -78)} strokeWidth={0.45} opacity={0.55} />
      {/* Şakak, göz çukuru ve çene altı gölgeleri; alın, elmacık ve burun ışığı */}
      <Ellipse cx={X(2.2)} cy={Y(-2.6)} rx={2.6} ry={2} fill={dark} opacity={0.22} />
      <Ellipse cx={X(6.2)} cy={Y(-0.6)} rx={2.4} ry={1.7} fill={deep} opacity={0.28} />
      <Path d={`M${X(1)} ${Y(7.8)} Q${X(4)} ${Y(9.6)} ${X(7)} ${Y(8.8)}`} stroke={deep} strokeWidth={1.4} fill="none" opacity={0.3} />
      <Ellipse cx={X(4.6)} cy={Y(-6.4)} rx={3.2} ry={1.8} fill="#ffffff" opacity={0.16} />
      <Ellipse cx={X(5.4)} cy={Y(2.6)} rx={2} ry={1.2} fill={lite} opacity={0.35} />
      <Path d={`M${X(8.6)} ${Y(0.8)} L${X(10)} ${Y(2.6)}`} stroke="#ffffff" strokeWidth={0.6} opacity={0.35} strokeLinecap="round" />
      {/* Burun kanadı, burun-dudak çizgisi, ağız */}
      <Path d={`M${X(8.6)} ${Y(3.4)} q-1.2 -0.2 -1.4 -1.2`} stroke={deep} strokeWidth={0.55} fill="none" opacity={0.7} />
      <Path d={`M${X(7.1)} ${Y(2.8)} Q${X(6.6)} ${Y(4.6)} ${X(7.4)} ${Y(6.2)}`} stroke={deep} strokeWidth={0.45} fill="none" opacity={0.45} />
      <Line x1={X(7.6)} y1={Y(5.3)} x2={X(8.9)} y2={Y(5.3)} stroke={shade(skin, -85)} strokeWidth={0.55} strokeLinecap="round" />
      {/* Kulak */}
      <Path d={`M${X(-2.2)} ${Y(-1.6)} q-2.4 -0.6 -2.6 2.2 q-0.1 2.6 2 3.4 q0.9 0.2 1.2 -0.8 z`} fill={dark} />
      <Path d={`M${X(-2.6)} ${Y(-0.6)} q-1.3 0.4 -1.2 1.9 q0.2 1.2 1.1 1.5`} stroke={deep} strokeWidth={0.5} fill="none" opacity={0.8} />
      {/* Göz: göz akı, iris, parıltı, üst kapak; kaş kemiği altında */}
      <Path d={`M${X(4.5)} ${Y(-0.9)} Q${X(5.8)} ${Y(-1.9)} ${X(7.3)} ${Y(-0.8)} Q${X(6)} ${Y(-0.1)} ${X(4.5)} ${Y(-0.9)} Z`} fill="#efe8dc" />
      <Circle cx={X(6.4)} cy={Y(-0.95)} r={0.62} fill="#2a1c14" />
      <Circle cx={X(6.5)} cy={Y(-0.95)} r={0.3} fill="#050505" />
      <Circle cx={X(6.25)} cy={Y(-1.15)} r={0.18} fill="#ffffff" />
      <Path d={`M${X(4.4)} ${Y(-1)} Q${X(5.8)} ${Y(-2.1)} ${X(7.4)} ${Y(-0.9)}`} stroke={shade(skin, -90)} strokeWidth={0.6} fill="none" />
      {/* Kaş: kalın, tüylü */}
      <Path d={`M${X(3.4)} ${Y(-2.7)} Q${X(5.6)} ${Y(-4.1)} ${X(8.2)} ${Y(-2.6)} L${X(8)} ${Y(-2.1)} Q${X(5.8)} ${Y(-3.1)} ${X(3.6)} ${Y(-2.1)} Z`} fill={look.kadin ? shade(hair, 10) : shade(hair, -10)} />

      {/* Saç */}
      {kisa ? (
        <>
          <Path d={`M${X(-8.4)} ${Y(-1)} q1 -11 10 -10.5 q6 1 7 6 q-7 -3 -13 1 q-1 1 -4 3.5 z`} fill={`url(#hh${uid})`} />
          <Path d={`M${X(-6.5)} ${Y(-4)} q3 -5 8 -6 M${X(-5)} ${Y(-2.5)} q3 -5.5 9 -6.5 M${X(-7.4)} ${Y(-1.8)} q2 -5 6 -7 M${X(-2)} ${Y(-8.6)} q4 -1.6 7.5 0.6`} stroke={shade(hair, 50)} strokeWidth={0.45} fill="none" opacity={0.6} />
          {s === 'yanayrik' ? <Path d={`M${X(-1)} ${Y(-9.6)} q4 0.4 7 3.4`} stroke={shade(hair, -40)} strokeWidth={0.6} fill="none" opacity={0.7} /> : null}
          {/* Favori */}
          {erkek && look.sakal !== 'tam' ? <Path d={`M${X(-0.2)} ${Y(-3.2)} L${X(0)} ${Y(0.4)} L${X(0.8)} ${Y(0.2)} L${X(0.9)} ${Y(-3.4)} Z`} fill={hair} opacity={0.6} /> : null}
        </>
      ) : null}
      {s === 'kazik' ? (
        <>
          <Path d={`M${X(-8.2)} ${Y(-2)} q1 -9 9.5 -9.3 q6 0.5 7 5 q-8 -2 -16.5 4.3 z`} fill={hair} opacity={0.6} />
          <Path d={`M${X(-6)} ${Y(-4)} l0.3 -0.6 M${X(-3.5)} ${Y(-6.5)} l0.3 -0.6 M${X(-0.5)} ${Y(-8)} l0.3 -0.6 M${X(2.5)} ${Y(-8.2)} l0.3 -0.6 M${X(-6.8)} ${Y(-1)} l0.3 -0.6 M${X(-4.5)} ${Y(-3.6)} l0.3 -0.6 M${X(-1.5)} ${Y(-5.6)} l0.3 -0.6 M${X(4.6)} ${Y(-7.4)} l0.3 -0.6`} stroke={shade(hair, -25)} strokeWidth={0.5} strokeLinecap="round" opacity={0.75} />
        </>
      ) : null}
      {s === 'mohawk' ? <Path d={`M${X(-6)} ${Y(-6)} q5 -9 12 -4 l-2 3 q-5 -3 -10 1 z`} fill={`url(#hh${uid})`} /> : null}
      {s === 'kel' ? <Ellipse cx={X(1)} cy={Y(-7.6)} rx={4} ry={1.6} fill="#ffffff" opacity={0.18} /> : null}

      {/* Sakal: çene hattını izler */}
      {erkek && (look.sakal === 'tam' || look.sakal === 'kirli') ? (
        <Path
          d={`M${X(0.2)} ${Y(-1.5)} L${X(0.6)} ${Y(7.4)} Q${X(3.2)} ${Y(10.1)} ${X(7.2)} ${Y(9.4)} Q${X(9.6)} ${Y(8.4)} ${X(8.9)} ${Y(6.1)} L${X(8.2)} ${Y(5.7)} Q${X(8.4)} ${Y(4.6)} ${X(8.9)} ${Y(4.2)} L${X(7.6)} ${Y(3.6)} Q${X(5.6)} ${Y(4.6)} ${X(4.4)} ${Y(3)} Q${X(2.4)} ${Y(1.6)} ${X(1)} ${Y(-0.6)} Z`}
          fill={hair}
          opacity={look.sakal === 'tam' ? 0.95 : 0.32}
        />
      ) : null}
      {erkek && look.sakal === 'tam' ? <Path d={`M${X(1)} ${Y(5)} l0.6 2.2 M${X(3)} ${Y(6.2)} l0.5 2.4 M${X(5.2)} ${Y(6.8)} l0.3 2.2 M${X(7.4)} ${Y(6.6)} l-0.2 2`} stroke={shade(hair, 45)} strokeWidth={0.4} fill="none" opacity={0.5} /> : null}
      {erkek && look.sakal === 'keci' ? <Path d={`M${X(6.4)} ${Y(5.9)} Q${X(9.2)} ${Y(6.2)} ${X(8.8)} ${Y(8.2)} Q${X(7.6)} ${Y(9.6)} ${X(6.2)} ${Y(8.6)} Z M${X(7.6)} ${Y(3.7)} L${X(9)} ${Y(4.1)} L${X(8.6)} ${Y(4.7)} L${X(7.3)} ${Y(4.5)} Z`} fill={hair} /> : null}
      {erkek && look.sakal === 'biyik' ? <Path d={`M${X(7.1)} ${Y(3.8)} L${X(9.1)} ${Y(4.1)} L${X(8.8)} ${Y(4.8)} L${X(6.9)} ${Y(4.6)} Z`} fill={hair} /> : null}

      {look.yara ? <Line x1={X(2)} y1={Y(-5)} x2={X(4)} y2={Y(-1)} stroke="#b04a4a" strokeWidth={0.8} /> : null}
      {/* Hasar: göz altı morluğu, kaşta şişlik, kaştan süzülen kan */}
      {hasar > 25 ? <Ellipse cx={X(5.8)} cy={Y(0.8)} rx={2.4} ry={1.5} fill="#5b2a6e" opacity={Math.min(0.55, (hasar - 25) / 90)} /> : null}
      {hasar > 45 ? <Ellipse cx={X(6)} cy={Y(-3)} rx={2.6} ry={1.5} fill={shade(skin, -18)} opacity={0.9} /> : null}
      {hasar > 45 ? <Ellipse cx={X(6)} cy={Y(-3.2)} rx={1.7} ry={0.85} fill="#b0353a" opacity={Math.min(0.7, (hasar - 45) / 60)} /> : null}
      {hasar > 60 ? <Path d={`M${X(7)} ${Y(-2.6)} q0.6 3 -0.4 6 q-0.4 2 0.2 4`} stroke="#a3121b" strokeWidth={1.1} fill="none" opacity={Math.min(0.85, (hasar - 60) / 40)} strokeLinecap="round" /> : null}
      {hasar > 75 ? <Ellipse cx={X(9.4)} cy={Y(3.9)} rx={1.2} ry={0.8} fill="#a3121b" opacity={0.7} /> : null}
    </G>
  );
}

/** Açık parmaklı MMA eldiveni: bilek bandı, dolgulu boğum, kıvrık parmaklar ve başparmak */
export function GloveHD({ at, dir, color, skin, trim }: { at: V; dir: number; color: string; skin: string; trim?: string }) {
  const d = down(dir);
  const n = { x: -d.y, y: d.x };
  const ang = (Math.atan2(d.y, d.x) * 180) / Math.PI;
  const cuff = add(at, d, 0.6);
  const pad = add(at, d, 3.4);
  const fing = add(add(at, d, 3.6), n, -2.6);
  const thumb = add(add(at, d, 2.2), n, 3.2);
  const rot = (p: V) => `rotate(${f(ang)} ${f(p.x)} ${f(p.y)})`;
  return (
    <G>
      {/* Bilek bandı */}
      <Ellipse cx={cuff.x} cy={cuff.y} rx={2.4} ry={3.4} fill={shade(trim ?? color, -45)} transform={rot(cuff)} />
      <Ellipse cx={cuff.x - 0.2} cy={cuff.y - 0.2} rx={2.1} ry={3.1} fill={trim ?? shade(color, -10)} transform={rot(cuff)} />
      <Line x1={add(cuff, n, 2.6).x} y1={add(cuff, n, 2.6).y} x2={add(cuff, n, -2.6).x} y2={add(cuff, n, -2.6).y} stroke="#f2f2f2" strokeWidth={0.9} opacity={0.5} />
      {/* Parmaklar (dolgunun altında, ten renginde) */}
      <Ellipse cx={fing.x} cy={fing.y} rx={2.6} ry={1.7} fill={shade(skin, -30)} transform={rot(fing)} />
      <Path d={`M${f(add(fing, d, -2).x)} ${f(add(fing, d, -2).y)} L${f(add(fing, d, 2).x)} ${f(add(fing, d, 2).y)}`} stroke={shade(skin, -60)} strokeWidth={0.4} opacity={0.6} />
      {/* Dolgulu boğum kısmı */}
      <Ellipse cx={pad.x + 0.4} cy={pad.y + 0.4} rx={4.2} ry={3.6} fill={shade(color, -60)} opacity={0.6} transform={rot(pad)} />
      <Ellipse cx={pad.x} cy={pad.y} rx={4.1} ry={3.5} fill={shade(color, -8)} transform={rot(pad)} />
      <Ellipse cx={add(pad, n, 1).x} cy={add(pad, n, 1).y} rx={3} ry={2.1} fill={shade(color, 16)} transform={rot(pad)} />
      <Path d={`M${f(add(add(pad, d, 1.6), n, 2.6).x)} ${f(add(add(pad, d, 1.6), n, 2.6).y)} L${f(add(add(pad, d, 1.6), n, -2.4).x)} ${f(add(add(pad, d, 1.6), n, -2.4).y)}`} stroke={shade(color, -45)} strokeWidth={0.45} opacity={0.6} />
      <Circle cx={add(pad, n, 1.8).x} cy={add(pad, n, 1.8).y} r={0.9} fill="#ffffff" opacity={0.5} />
      {/* Başparmak */}
      <Ellipse cx={thumb.x} cy={thumb.y} rx={1.4} ry={2} fill={shade(color, -18)} transform={rot(thumb)} />
    </G>
  );
}
