// Yeni görünümün anatomik dövüşçü çizimi. İskelet ve pozlar rigMath.ts ile aynı (bütün animasyonlar çalışır);
// yalnızca vücudun şekli değişir: kalçadan dize incelen uyluk ve ön bacak kası, baldır, ayak bileği ve ayak;
// trapez, deltoid, biceps, triceps ve ön kol; göğüs ve kanat kasıyla V gövde; diz ve dirsek eklemleri.
// Uzuvlar kapsül çizgi değil, iki yanı ayrı şişen kapalı şekiller. Hafif modda ışık ve kas çizgileri çizilmez.
import { useId } from 'react';
import { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import type { Appearance } from '../engine/types';
import { lowPerf } from '../perfPref';
import { SKIN_TONES } from './FighterAvatar';
import { Glove, Head, Pattern, type Kit } from './rig';
import { GloveHD, HeadHD } from './rigHeadHD';
import { TattooGlyph } from './tattooArt';
import { add, down, joints, LEN, shade, type Pose } from './rigMath';

type V = { x: number; y: number };
const f1 = (n: number) => n.toFixed(1);
const pt = (v: V) => `${f1(v.x)} ${f1(v.y)}`;
const lerp = (a: V, b: V, t: number): V => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const unit = (a: V, b: V): V => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
};

/**
 * Uzuv parçası a→b: a'da w1, b'de w2 genişlik. Bölüm boyunca `at` noktasında iki yan ayrı şişer:
 * arka = sol normal (+n) tarafı, ön = (−n) tarafı. Yandan bakan (sağa dönük) figürde dikey uzuvda +n arka, −n öndür.
 */
function seg(a: V, b: V, w1: number, w2: number, arka: number, on: number, at = 0.4): string {
  const d = unit(a, b);
  const n = { x: -d.y, y: d.x };
  const m = lerp(a, b, at);
  const wm = w1 + (w2 - w1) * at;
  const P1 = add(a, n, w1 / 2);
  const P2 = add(b, n, w2 / 2);
  const C1 = add(m, n, wm / 2 + arka);
  const P3 = add(b, n, -w2 / 2);
  const P4 = add(a, n, -w1 / 2);
  const C2 = add(m, n, -(wm / 2 + on));
  // Uçlar yuvarlak: eklemlerde boşluk kalmaz
  const E1 = add(b, d, w2 * 0.42);
  const E2 = add(a, d, -w1 * 0.42);
  return `M${pt(P1)} Q${pt(C1)} ${pt(P2)} Q${pt(E1)} ${pt(P3)} Q${pt(C2)} ${pt(P4)} Q${pt(E2)} ${pt(P1)} Z`;
}

/** Parçanın bir yanında ince ışık ya da gölge şeridi (kas hacmi) */
function rim(a: V, b: V, w1: number, w2: number, yan: 1 | -1, t0 = 0.15, t1 = 0.75, ic = 0.32): string {
  const d = unit(a, b);
  const n = { x: -d.y * yan, y: d.x * yan };
  const q0 = add(lerp(a, b, t0), n, (w1 + (w2 - w1) * t0) * ic);
  const q1 = add(lerp(a, b, t1), n, (w1 + (w2 - w1) * t1) * ic);
  const qm = add(lerp(a, b, (t0 + t1) / 2), n, (w1 + (w2 - w1) * ((t0 + t1) / 2)) * (ic + 0.1));
  return `M${pt(q0)} Q${pt(qm)} ${pt(q1)}`;
}

/** Işık yönü (ekran koordinatı): önden ve yukarıdan gelen ana ışık */
const LIGHT = { x: 0.55, y: -0.83 };
type Grad = { id: string; x1: number; y1: number; x2: number; y2: number; c: string; k: number };
/** Uzuv boyunca, uzva dik yönde ışıktan gölgeye giden degrade (userSpace): kol bükülse de ışık doğru tarafta kalır */
function volGrad(id: string, a: V, b: V, w: number, c: string, k = 1): Grad {
  const d = unit(a, b);
  let n = { x: -d.y, y: d.x };
  if (n.x * LIGHT.x + n.y * LIGHT.y < 0) n = { x: -n.x, y: -n.y };
  const m = lerp(a, b, 0.5);
  return { id, x1: m.x + n.x * w * 0.55, y1: m.y + n.y * w * 0.55, x2: m.x - n.x * w * 0.55, y2: m.y - n.y * w * 0.55, c, k };
}
function GradDef({ g }: { g: Grad }) {
  return (
    <LinearGradient id={g.id} gradientUnits="userSpaceOnUse" x1={f1(g.x1)} y1={f1(g.y1)} x2={f1(g.x2)} y2={f1(g.y2)}>
      <Stop offset="0" stopColor={shade(g.c, 40 * g.k)} />
      <Stop offset="0.2" stopColor={shade(g.c, 18 * g.k)} />
      <Stop offset="0.5" stopColor={g.c} />
      <Stop offset="0.78" stopColor={shade(g.c, -34 * g.k)} />
      <Stop offset="1" stopColor={shade(g.c, -62 * g.k)} />
    </LinearGradient>
  );
}
/** Uzvun ışık almayan arka kenarı: kırmızı arka ışık (sahne ışığı) */
function backRim(a: V, b: V, w1: number, w2: number): string {
  const d = unit(a, b);
  let side: 1 | -1 = 1;
  if (-d.y * LIGHT.x + d.x * LIGHT.y > 0) side = -1;
  return rim(a, b, w1, w2, side, 0.1, 0.85, 0.46);
}

/** Ayak: topuk, taban ve parmak ucu; bilekten ileri bakar */
function footPath(an: V, shin: V, k = 1): string {
  const d = shin;
  const f = { x: d.y, y: -d.x };
  const heel = add(add(an, f, -2.6 * k), d, 2.4 * k);
  const toe = add(add(an, f, 7.6 * k), d, 2.9 * k);
  const ball = add(add(an, f, 5.2 * k), d, 3.4 * k);
  const instep = add(add(an, f, 3.6 * k), d, -0.2 * k);
  const top = add(add(an, f, -1.2 * k), d, -1.4 * k);
  return `M${pt(top)} Q${pt(add(an, f, 1.6 * k))} ${pt(instep)} Q${pt(add(toe, d, -2 * k))} ${pt(toe)} Q${pt(ball)} ${pt(add(ball, f, -2 * k))} L${pt(heel)} Q${pt(add(heel, f, -1.4 * k))} ${pt(top)} Z`;
}

/** Çıplak yumruk (grappling, güreş, hakem): parmak boğumları ve başparmak */
function Fist({ at, dir, skin }: { at: V; dir: number; skin: string }) {
  const d = down(dir);
  const c = add(at, d, 2.4);
  const ang = (Math.atan2(d.y, d.x) * 180) / Math.PI;
  return (
    <G>
      <Ellipse cx={c.x} cy={c.y} rx={3.6} ry={3} fill={shade(skin, -40)} transform={`rotate(${f1(ang)} ${f1(c.x)} ${f1(c.y)})`} />
      <Ellipse cx={c.x - 0.2} cy={c.y - 0.2} rx={3.2} ry={2.6} fill={skin} transform={`rotate(${f1(ang)} ${f1(c.x)} ${f1(c.y)})`} />
      <Ellipse cx={add(c, { x: -d.y, y: d.x }, 2).x} cy={add(c, { x: -d.y, y: d.x }, 2).y} rx={1.3} ry={1.7} fill={shade(skin, -14)} />
    </G>
  );
}

export function FigureHD({ p, look, kit, hasar = 0, build = 0 }: { p: Pose; look: Appearance; kit: Kit; hasar?: number; build?: number }) {
  const j = joints(p);
  const lite = lowPerf();
  const kadin = !!look.kadin;
  const bw = (1 + build * 0.16) * (kadin ? 0.92 : 1);
  const lw = (1 + build * 0.12) * (kadin ? 0.94 : 1);
  const skin = SKIN_TONES[look.ten] ?? SKIN_TONES[2];
  const skinD = shade(skin, -28);
  const skinL = shade(skin, 22);
  const ref = !!kit.ref;
  // Hakemde pantolon (koyu, kassız), dövüşçüde çıplak bacak
  const legF = ref ? '#2b2d33' : skin;
  const legB = ref ? '#1c1d21' : skinD;
  const kas = ref ? 0.25 : 1;
  const rash = kit.ust === 'rash';
  const uaF = ref ? kit.shorts : rash ? kit.shorts : skin;
  const uaB = ref ? shade(kit.shorts, -30) : rash ? shade(kit.shorts, -30) : skinD;

  // Gövde ekseni: perp (+) = ön, td = yukarı
  const P = (b: V, k: number) => add(b, j.perp, k);
  const sC = add(j.neck, j.td, -3);
  const chest = add(j.neck, j.td, -9);
  const waist = add(j.pelvis, j.td, 10);
  const hip = add(j.pelvis, j.td, 2);
  const torso = `M${pt(P(sC, 11.5 * bw))} Q${pt(P(chest, 13.4 * bw))} ${pt(P(add(chest, j.td, -5), 11 * bw))} Q${pt(P(waist, 8.6 * bw))} ${pt(P(hip, 9.4 * bw))} L${pt(P(hip, -9.4 * bw))} Q${pt(P(waist, -9.6 * bw))} ${pt(P(add(chest, j.td, -3), -12.2 * bw))} Q${pt(P(chest, -13 * bw))} ${pt(P(sC, -10.5 * bw))} Q${pt(add(j.neck, j.td, 1.5))} ${pt(P(sC, 11.5 * bw))} Z`;
  // Sırt ve kanat kası gölgesi
  const back = `M${pt(P(sC, -10.5 * bw))} Q${pt(P(chest, -13 * bw))} ${pt(P(add(chest, j.td, -3), -12.2 * bw))} Q${pt(P(waist, -9.6 * bw))} ${pt(P(hip, -9.4 * bw))} L${pt(P(hip, -4 * bw))} Q${pt(P(waist, -5 * bw))} ${pt(P(chest, -6 * bw))} Z`;
  // Trapez: boyundan omuzlara inen eğim
  const trap = `M${pt(add(j.neck, j.perp, 2.4))} Q${pt(add(add(j.neck, j.td, -1.5), j.perp, 6 * bw))} ${pt(P(sC, 11 * bw))} L${pt(P(sC, -10 * bw))} Q${pt(add(add(j.neck, j.td, -1.5), j.perp, -5.2 * bw))} ${pt(add(j.neck, j.perp, -2.4))} Z`;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gT = `bt${uid}`;
  const gS = `bs${uid}`;
  // Uzuv degradeleri (hafif modda düz renk)
  const grads: Grad[] = [];
  const vol = (key: string, a: V, b: V, w: number, c: string, k = 1) => {
    if (lite) return c;
    const g = volGrad(`v${key}${uid}`, a, b, w, c, k);
    grads.push(g);
    return `url(#${g.id})`;
  };
  const RIM = '#ff5a3c';
  const fill = {
    thL: vol('thL', j.hipL, j.knL, 13 * lw, legF), shL: vol('shL', j.knL, j.anL, 8 * lw, legF),
    thR: vol('thR', j.hipR, j.knR, 13 * lw, legB, 0.7), shR: vol('shR', j.knR, j.anR, 8 * lw, legB, 0.7),
    uaL: vol('uaL', j.shL, j.elL, 8 * lw, uaF), faL: vol('faL', j.elL, j.wrL, 6 * lw, skin),
    uaR: vol('uaR', j.shR, j.elR, 8 * lw, uaB, 0.7), faR: vol('faR', j.elR, j.wrR, 6 * lw, skinD, 0.7),
  };

  // Bacak: uyluk kalçada kalın, dizde ince; ön bacak kası önde, hamstring arkada. Baldır arkada şişer.
  const leg = (hipJ: V, kn: V, an: V, near: boolean, fTh: string, fSh: string) => {
    const c = near ? legF : legB;
    const thW = 13.6 * lw;
    const knW = 8.4 * lw;
    const anW = 4.8 * lw;
    const shin = unit(kn, an);
    const thD = unit(hipJ, kn);
    // Ön bacak kası (iç kısım, dizin üstünde damla şekli) ve baldırın en geniş yeri
    const vmo = add(lerp(hipJ, kn, 0.8), { x: -thD.y, y: thD.x }, -thW * 0.18);
    const calf = add(lerp(kn, an, 0.3), { x: -shin.y, y: shin.x }, knW * 0.3);
    return (
      <G>
        <Path d={seg(hipJ, kn, thW, knW, 1.1 * kas, 2.4 * kas, 0.36)} fill={shade(c, -55)} opacity={0.5} transform="translate(0.5 0.5)" />
        <Path d={seg(hipJ, kn, thW, knW, 1.1 * kas, 2.4 * kas, 0.36)} fill={fTh} />
        <Path d={seg(kn, an, knW, anW, 3.6 * kas, 0.6 * kas, 0.3)} fill={fSh} />
        <Circle cx={kn.x} cy={kn.y} r={knW * 0.5} fill={c} />
        {!ref ? <Path d={footPath(an, shin, lw)} fill={near ? skin : skinD} /> : <Path d={footPath(an, shin, lw)} fill="#111" />}
        {!lite && !ref ? (
          <>
            {/* Kas ayrımları: ön bacak kası, yan uyluk, baldır */}
            <Path d={rim(hipJ, kn, thW, knW, -1, 0.12, 0.78, 0.3)} stroke={skinL} strokeOpacity={near ? 0.4 : 0.18} strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <Path d={rim(hipJ, kn, thW, knW, 1, 0.3, 0.88, 0.14)} stroke={shade(c, -50)} strokeOpacity={0.35} strokeWidth={0.9} fill="none" strokeLinecap="round" />
            <Path d={rim(hipJ, kn, thW, knW, -1, 0.45, 0.92, 0.05)} stroke={shade(c, -45)} strokeOpacity={0.28} strokeWidth={0.8} fill="none" strokeLinecap="round" />
            <Ellipse cx={vmo.x} cy={vmo.y} rx={2.6 * lw} ry={3.4 * lw} fill={skinL} opacity={near ? 0.2 : 0.08} />
            <Path d={rim(kn, an, knW, anW, 1, 0.08, 0.55, 0.22)} stroke={shade(c, -45)} strokeOpacity={0.4} strokeWidth={1.1} fill="none" strokeLinecap="round" />
            <Ellipse cx={calf.x} cy={calf.y} rx={1.8} ry={3.2} fill={skinL} opacity={near ? 0.16 : 0.06} transform={`rotate(${f1((Math.atan2(shin.y, shin.x) * 180) / Math.PI - 90)} ${f1(calf.x)} ${f1(calf.y)})`} />
            <Ellipse cx={add(kn, j.perp, 1.2).x} cy={kn.y} rx={2} ry={1.6} fill={skinL} opacity={near ? 0.26 : 0.1} />
            {/* Arka ışık ve ter parlaması */}
            <Path d={backRim(hipJ, kn, thW, knW)} stroke={RIM} strokeOpacity={near ? 0.32 : 0.18} strokeWidth={1.1} fill="none" strokeLinecap="round" />
            <Path d={backRim(kn, an, knW, anW)} stroke={RIM} strokeOpacity={near ? 0.3 : 0.16} strokeWidth={0.9} fill="none" strokeLinecap="round" />
            {near ? <Path d={rim(kn, an, knW, anW, -1, 0.15, 0.5, 0.2)} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={0.7} fill="none" strokeLinecap="round" /> : null}
          </>
        ) : null}
      </G>
    );
  };

  // Kol: deltoid omuzda, biceps önde, triceps arkada; ön kol dirsek yanında kalın, bileğe incelir.
  const arm = (sh: V, el: V, wr: V, a1: number, a2: number, near: boolean, fUa: string, fFa: string) => {
    const fc = near ? skin : skinD;
    const shW = 8.8 * lw;
    const elW = 6 * lw;
    const wrW = 4.4 * lw;
    const delt = add(sh, down(a1), 2.6);
    const bic = lerp(sh, el, 0.55);
    const fore = lerp(el, wr, 0.28);
    const bare = !rash && !ref;
    return (
      <G>
        <Path d={seg(sh, el, shW, elW, 1.3 * kas, 1.8 * kas, 0.45)} fill={fUa} />
        <Path d={seg(el, wr, elW + 0.8, wrW, 1.4 * kas, 0.9 * kas, 0.25)} fill={fFa} />
        <Circle cx={el.x} cy={el.y} r={elW * 0.5} fill={fc} />
        {/* Deltoid: omuz başında yuvarlak kas */}
        <Ellipse cx={delt.x} cy={delt.y} rx={5.8 * bw} ry={5.2 * bw} fill={near ? (rash || ref ? uaF : skin) : uaB} />
        {!lite && !ref ? (
          <>
            <Path d={rim(sh, el, shW, elW, -1, 0.2, 0.8, 0.26)} stroke={near ? skinL : skin} strokeOpacity={near ? 0.36 : 0.15} strokeWidth={1.2} fill="none" strokeLinecap="round" />
            <Path d={rim(el, wr, elW, wrW, 1, 0.1, 0.6, 0.22)} stroke={shade(fc, -45)} strokeOpacity={0.35} strokeWidth={1} fill="none" strokeLinecap="round" />
            {bare ? (
              <>
                {/* Biceps ve ön kol kası tepe ışığı, deltoid alt çizgisi */}
                <Ellipse cx={bic.x} cy={bic.y} rx={2.2} ry={3.2} fill={skinL} opacity={near ? 0.12 : 0.05} transform={`rotate(${f1(a1)} ${f1(bic.x)} ${f1(bic.y)})`} />
                <Ellipse cx={fore.x} cy={fore.y} rx={1.7} ry={2.6} fill={skinL} opacity={near ? 0.18 : 0.06} transform={`rotate(${f1(a1 + a2)} ${f1(fore.x)} ${f1(fore.y)})`} />
                <Path d={rim(sh, el, shW, elW, 1, 0.22, 0.42, 0.1)} stroke={shade(skin, -55)} strokeOpacity={0.3} strokeWidth={0.8} fill="none" strokeLinecap="round" />
              </>
            ) : null}
            <Path d={backRim(sh, el, shW, elW)} stroke={RIM} strokeOpacity={near ? 0.3 : 0.16} strokeWidth={1} fill="none" strokeLinecap="round" />
            <Path d={backRim(el, wr, elW, wrW)} stroke={RIM} strokeOpacity={near ? 0.28 : 0.14} strokeWidth={0.8} fill="none" strokeLinecap="round" />
            {near ? (
              <>
                <Ellipse cx={delt.x - 1} cy={delt.y - 1.8} rx={2.8} ry={1.7} fill="#ffffff" opacity={0.12} />
                <Circle cx={delt.x - 1.8} cy={delt.y - 2.2} r={0.7} fill="#ffffff" opacity={0.55} />
              </>
            ) : null}
          </>
        ) : null}
        {kit.bare || ref ? <Fist at={wr} dir={a1 + a2} skin={near ? skin : skinD} /> : lite ? <Glove at={wr} dir={a1 + a2} color={near ? kit.glove : shade(kit.glove, -25)} skin={skin} trim={kit.gloveTrim && (near ? kit.gloveTrim : shade(kit.gloveTrim, -25))} /> : <GloveHD at={wr} dir={a1 + a2} color={near ? kit.glove : shade(kit.glove, -25)} skin={near ? skin : skinD} trim={kit.gloveTrim && (near ? kit.gloveTrim : shade(kit.gloveTrim, -25))} />}
      </G>
    );
  };

  const thighMidL = add(j.hipL, down(p.lL1), LEN.th * 0.56);
  const thighMidR = add(j.hipR, down(p.lR1), LEN.th * 0.56);
  const shortsTop = add(j.pelvis, j.td, 4);
  const abs = add(j.pelvis, j.td, 12);

  return (
    <G>
      <Defs>
        <LinearGradient id={gT} gradientUnits="userSpaceOnUse" x1={f1(P(add(chest, j.td, 4), 13 * bw).x)} y1={f1(P(add(chest, j.td, 4), 13 * bw).y)} x2={f1(P(waist, -11 * bw).x)} y2={f1(P(waist, -11 * bw).y)}>
          <Stop offset="0" stopColor={shade(skin, 34)} />
          <Stop offset="0.28" stopColor={shade(skin, 12)} />
          <Stop offset="0.6" stopColor={shade(skin, -6)} />
          <Stop offset="1" stopColor={shade(skin, -55)} />
        </LinearGradient>
        {grads.map((g) => <GradDef key={g.id} g={g} />)}
        <LinearGradient id={gS} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(kit.shorts, 24)} />
          <Stop offset="1" stopColor={shade(kit.shorts, -30)} />
        </LinearGradient>
      </Defs>

      {/* Arka bacak ve arka kol */}
      {leg(j.hipR, j.knR, j.anR, false, fill.thR, fill.shR)}
      {arm(j.shR, j.elR, j.wrR, p.aR1, p.aR2, false, fill.uaR, fill.faR)}

      {/* Gövde: V şekli, göğüs ve kanat kası */}
      <Path d={torso} fill={shade(ref ? kit.shorts : skin, -70)} opacity={0.45} transform="translate(0.6 0.6)" />
      <Path d={torso} fill={ref ? kit.shorts : `url(#${gT})`} />
      <Path d={back} fill={ref ? '#000' : skinD} opacity={ref ? 0.35 : 0.5} />
      <Path d={trap} fill={ref ? kit.shorts : skin} />
      {!ref && !lite ? (
        <>
          {/* Göğüs kası: alttaki gölge kıvrımı ve üstte ışık */}
          <Path d={`M${pt(P(add(chest, j.td, 0.5), 1 * bw))} Q${pt(P(add(chest, j.td, -4.5), 7 * bw))} ${pt(P(add(chest, j.td, -1), 12.6 * bw))}`} stroke={shade(skin, -60)} strokeWidth={2.2} fill="none" opacity={0.35} strokeLinecap="round" />
          <Path d={`M${pt(P(chest, 12 * bw))} Q${pt(P(add(chest, j.td, -4), 8 * bw))} ${pt(P(add(chest, j.td, -2), 1 * bw))}`} stroke={shade(skin, -50)} strokeWidth={1.1} fill="none" opacity={0.6} />
          <Ellipse cx={P(add(chest, j.td, 3), 7 * bw).x} cy={P(add(chest, j.td, 3), 7 * bw).y} rx={4.6 * bw} ry={3} fill={skinL} opacity={0.22} />
          {/* Karın: üç sıra kas bloğu, her birinin üstü ışıklı, altı gölgeli */}
          {[0, 3.6, 7.2].map((k) => (
            <G key={k}>
              <Path d={`M${pt(P(add(abs, j.td, k), 2.5 * bw))} Q${pt(P(add(abs, j.td, k - 0.6), 5.5 * bw))} ${pt(P(add(abs, j.td, k), 8 * bw))}`} stroke={shade(skin, -55)} strokeWidth={1} fill="none" opacity={0.5} strokeLinecap="round" />
              <Ellipse cx={P(add(abs, j.td, k - 1.9), 3.6 * bw).x} cy={P(add(abs, j.td, k - 1.9), 3.6 * bw).y} rx={1.5 * bw} ry={1.1} fill={skinL} opacity={0.26} />
              <Ellipse cx={P(add(abs, j.td, k - 1.9), 7 * bw).x} cy={P(add(abs, j.td, k - 1.9), 7 * bw).y} rx={1.5 * bw} ry={1.1} fill={skinL} opacity={0.18} />
            </G>
          ))}
          <Line x1={P(add(abs, j.td, -2), 5.2 * bw).x} y1={P(add(abs, j.td, -2), 5.2 * bw).y} x2={P(add(abs, j.td, 10), 5.4 * bw).x} y2={P(add(abs, j.td, 10), 5.4 * bw).y} stroke={shade(skin, -55)} strokeWidth={0.8} opacity={0.45} />
          {/* Yan karın ve testere kası (kaburga yanında üç kısa kas) */}
          <Path d={`M${pt(P(waist, 8.6 * bw))} Q${pt(P(add(waist, j.td, 4), 6.4 * bw))} ${pt(P(add(chest, j.td, -6), 9.5 * bw))}`} stroke={shade(skin, -45)} strokeWidth={0.9} fill="none" opacity={0.45} />
          {[0, 2.6, 5.2].map((k) => (
            <Path key={`s${k}`} d={`M${pt(P(add(chest, j.td, -4 - k), 11.4 * bw))} L${pt(P(add(chest, j.td, -5.6 - k), 9.4 * bw))}`} stroke={shade(skin, -50)} strokeWidth={0.8} opacity={0.35} strokeLinecap="round" />
          ))}
          {/* Kalça kemiğinden şorta inen V çizgisi */}
          <Path d={`M${pt(P(add(waist, j.td, 2), 8 * bw))} Q${pt(P(add(shortsTop, j.td, 3), 6 * bw))} ${pt(P(add(shortsTop, j.td, 1.5), 3 * bw))}`} stroke={shade(skin, -50)} strokeWidth={0.9} fill="none" opacity={0.4} />
          {/* Boyun altı gölge, arka ışık, ter parlamaları */}
          <Ellipse cx={add(j.neck, j.td, -2).x} cy={add(j.neck, j.td, -2).y} rx={5} ry={2} fill={shade(skin, -60)} opacity={0.25} />
          <Path d={`M${pt(P(sC, -10.5 * bw))} Q${pt(P(chest, -13.2 * bw))} ${pt(P(add(chest, j.td, -3), -12.4 * bw))} Q${pt(P(waist, -9.8 * bw))} ${pt(P(hip, -9.6 * bw))}`} stroke={RIM} strokeWidth={1.3} fill="none" opacity={0.35} strokeLinecap="round" />
          <Ellipse cx={P(chest, 7 * bw).x} cy={P(chest, 7 * bw).y} rx={3.6} ry={2.2} fill="#ffffff" opacity={0.14} />
          <Circle cx={P(add(chest, j.td, 1), 8.6 * bw).x} cy={P(add(chest, j.td, 1), 8.6 * bw).y} r={0.7} fill="#ffffff" opacity={0.6} />
          <Circle cx={P(add(abs, j.td, -1.5), 4 * bw).x} cy={P(add(abs, j.td, -1.5), 4 * bw).y} r={0.5} fill="#ffffff" opacity={0.5} />
          <Circle cx={P(add(abs, j.td, 5.5), 6.8 * bw).x} cy={P(add(abs, j.td, 5.5), 6.8 * bw).y} r={0.45} fill="#ffffff" opacity={0.45} />
          {look.dovme ? <Path d={`M${pt(P(chest, -6))} q3 5 -1 9`} stroke="#1d1d1d" strokeWidth={1.3} fill="none" opacity={0.55} /> : null}
          {look.desen ? <TattooGlyph id={look.desen} x={P(chest, 3).x} y={P(chest, 3).y} size={7} opacity={0.6} /> : null}
          {look.dovmeler?.includes('gogus') && !look.desen ? <Path d={`M${pt(P(chest, 5))} q3 -3 6 0 q-3 2 -6 0`} stroke="#1d1d1d" strokeWidth={1.2} fill="none" opacity={0.6} /> : null}
          {look.dovmeler?.includes('boyun') ? <Circle cx={P(j.neck, 2.5).x} cy={P(j.neck, 2.5).y} r={1.1} fill="#1d1d1d" opacity={0.6} /> : null}
        </>
      ) : null}
      {ref ? <Line x1={P(sC, 3).x} y1={P(sC, 3).y} x2={P(j.pelvis, 3).x} y2={P(j.pelvis, 3).y} stroke="#ffffff" strokeWidth={0.8} opacity={0.35} /> : null}
      {kadin && !ref && !kit.ust ? (
        <>
          {/* Spor sütyeni: göğsü saran bant, önde hafif yuvarlak */}
          <Path d={`M${pt(P(add(chest, j.td, 5), 12.4 * bw))} Q${pt(P(add(chest, j.td, 1), 14.2 * bw))} ${pt(P(add(chest, j.td, -4.5), 12.2 * bw))} L${pt(P(add(chest, j.td, -4.5), -12.4 * bw))} L${pt(P(add(chest, j.td, 5), -12.6 * bw))} Z`} fill={`url(#${gS})`} />
          <Line x1={P(add(chest, j.td, 4.4), 12.2 * bw).x} y1={P(add(chest, j.td, 4.4), 12.2 * bw).y} x2={P(add(chest, j.td, 4.4), -12.4 * bw).x} y2={P(add(chest, j.td, 4.4), -12.4 * bw).y} stroke={kit.trim} strokeWidth={0.9} opacity={0.7} />
          <Line x1={P(sC, 4).x} y1={P(sC, 4).y} x2={P(add(chest, j.td, -4), 6).x} y2={P(add(chest, j.td, -4), 6).y} stroke={kit.shorts} strokeWidth={1.6} />
        </>
      ) : null}
      {/* Güreş mayosu / rashguard */}
      {!ref && kit.ust ? (
        <G>
          <Path d={torso} fill={`url(#${gS})`} />
          <Path d={back} fill="#000" opacity={0.22} />
          {kit.ust === 'singlet' ? (
            <>
              <Path d={trap} fill={skin} />
              <Ellipse cx={P(sC, 1).x} cy={P(sC, 1).y + 2} rx={6.8} ry={3.4} fill={skin} />
              <Line x1={P(sC, 7).x} y1={P(sC, 7).y} x2={P(chest, 7).x} y2={P(chest, 7).y + 3} stroke={kit.trim} strokeWidth={1.1} opacity={0.7} />
            </>
          ) : (
            <>
              <Path d={trap} fill={kit.shorts} />
              <Line x1={P(sC, 3).x} y1={P(sC, 3).y} x2={P(j.pelvis, 3).x} y2={P(j.pelvis, 3).y} stroke={kit.trim} strokeWidth={1.4} opacity={0.6} />
            </>
          )}
        </G>
      ) : null}

      {/* Şort: arka bacak payı ve bel */}
      {!ref ? (
        <G>
          <Path d={seg(j.hipR, thighMidR, 14 * lw, 12.6 * lw, 0.4, 0.4, 0.5)} fill={shade(kit.shorts, -32)} />
          {kit.desen ? <Pattern a={j.hipR} b={thighMidR} kind={kit.desen} color={shade(kit.desenRenk ?? kit.trim, -25)} op={0.7} /> : null}
          {/* Bel: kalçayı saran şort gövdesi, üstte lastik bant */}
          <Path d={`M${pt(P(add(shortsTop, j.td, 2.5), 9.6 * bw))} L${pt(P(add(shortsTop, j.td, 2.5), -9.8 * bw))} Q${pt(P(add(j.pelvis, j.td, -2), -11 * bw))} ${pt(P(add(j.pelvis, j.td, -4), -8 * bw))} L${pt(P(add(j.pelvis, j.td, -4), 8 * bw))} Q${pt(P(add(j.pelvis, j.td, -2), 11 * bw))} ${pt(P(add(shortsTop, j.td, 2.5), 9.6 * bw))} Z`} fill={`url(#${gS})`} />
          <Path d={`M${pt(P(add(shortsTop, j.td, 2.5), 9.6 * bw))} L${pt(P(add(shortsTop, j.td, 2.5), -9.8 * bw))} L${pt(P(add(shortsTop, j.td, 0.2), -9.9 * bw))} L${pt(P(add(shortsTop, j.td, 0.2), 9.7 * bw))} Z`} fill={shade(kit.shorts, -40)} />
        </G>
      ) : null}

      {lite || ref ? <Head c={j.head} ang={p.torso + p.head} look={look} skin={skin} ref={ref} hasar={ref ? 0 : hasar} /> : <HeadHD c={j.head} ang={p.torso + p.head} look={look} skin={skin} hasar={hasar} />}

      {/* Ön bacak ve şortun ön paçası */}
      {leg(j.hipL, j.knL, j.anL, true, fill.thL, fill.shL)}
      {!ref ? (
        <G>
          <Path d={seg(j.hipL, thighMidL, 14.6 * lw, 13.4 * lw, 0.6, 0.6, 0.5)} fill={shade(kit.shorts, -55)} opacity={0.55} transform="translate(0.5 0.6)" />
          <Path d={seg(j.hipL, thighMidL, 14.4 * lw, 13.2 * lw, 0.6, 0.6, 0.5)} fill={`url(#${gS})`} />
          {!lite ? <Path d={seg(lerp(j.hipL, thighMidL, 0.7), lerp(j.hipL, j.knL, 0.66), 13.4 * lw, 12.4 * lw, 0, 0, 0.5)} fill="#000" opacity={0.18} /> : null}
          {kit.desen ? <Pattern a={j.hipL} b={thighMidL} kind={kit.desen} color={kit.desenRenk ?? kit.trim} /> : null}
          <Path d={rim(j.hipL, thighMidL, 14.4, 13.2, -1, 0.1, 0.9, 0.3)} stroke="#ffffff" strokeOpacity={0.14} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <Line x1={P(add(shortsTop, j.td, 0.2), 9.6 * bw).x} y1={P(add(shortsTop, j.td, 0.2), 9.6 * bw).y} x2={P(add(shortsTop, j.td, 0.2), -9.8 * bw).x} y2={P(add(shortsTop, j.td, 0.2), -9.8 * bw).y} stroke={kit.trim} strokeWidth={1.1} opacity={0.75} />
          {!lite ? (
            <>
              {/* Kumaş kıvrımları ve bel lastiği ışığı */}
              <Path d={rim(j.hipL, thighMidL, 14.4, 13.2, 1, 0.25, 0.85, 0.05)} stroke={shade(kit.shorts, -60)} strokeOpacity={0.4} strokeWidth={0.9} fill="none" strokeLinecap="round" />
              <Path d={rim(j.hipL, thighMidL, 14.4, 13.2, -1, 0.35, 0.8, 0.12)} stroke={shade(kit.shorts, -55)} strokeOpacity={0.3} strokeWidth={0.7} fill="none" strokeLinecap="round" />
              <Line x1={P(add(shortsTop, j.td, 1.8), 9 * bw).x} y1={P(add(shortsTop, j.td, 1.8), 9 * bw).y} x2={P(add(shortsTop, j.td, 1.8), -2 * bw).x} y2={P(add(shortsTop, j.td, 1.8), -2 * bw).y} stroke="#ffffff" strokeWidth={0.8} opacity={0.2} />
            </>
          ) : null}
          <Line x1={lerp(j.hipL, thighMidL, 0.55).x} y1={lerp(j.hipL, thighMidL, 0.55).y} x2={lerp(j.hipL, thighMidL, 0.82).x} y2={lerp(j.hipL, thighMidL, 0.82).y} stroke={kit.trim} strokeWidth={4.5} strokeLinecap="round" opacity={0.5} />
        </G>
      ) : null}

      {/* Ön kol en üstte */}
      {arm(j.shL, j.elL, j.wrL, p.aL1, p.aL2, true, fill.uaL, fill.faL)}
      {!ref && look.dovmeler?.includes('kol') ? (
        <Line x1={lerp(j.shL, j.elL, 0.25).x} y1={lerp(j.shL, j.elL, 0.25).y} x2={lerp(j.shL, j.elL, 0.85).x} y2={lerp(j.shL, j.elL, 0.85).y} stroke="#1d1d1d" strokeWidth={2.6} strokeDasharray="2 1.5" opacity={0.5} />
      ) : null}
    </G>
  );
}
