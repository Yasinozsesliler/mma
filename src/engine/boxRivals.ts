// Boks: ünlü ring rakipleri. Profesyonele geçince üç rakip doğar (amatör günlerinden rakip, mahallenin
// çocuğu, madalyalı yıldız). Seninle birlikte yükselirler, belli aralıklarla teklif listesine girerler;
// aranızda üç maç olunca (üçleme) ya da biri iki farkla öne geçince rekabet kapanır.
import { L } from '../i18n';
import { boxState } from './boxing';
import { generateOpponent } from './opponents';
import { chance, pick } from './rng';
import { addPost } from './social';
import type { Background, GameState, Opponent } from './types';

export type RivalKind = 'amator' | 'mahalle' | 'madalya';

export type BoxRival = {
  id: string;
  tur: RivalKind;
  ad: string;
  soyad: string;
  lakap: string;
  uyruk: string;
  stil: Background;
  kisilik: string;
  /** Seri oyuncunun gözünden: g = senin galibiyetin, m = onun. */
  g: number;
  m: number;
  b: number;
  /** Son karşılaşmanın (ya da doğuşun) oyuncu dövüş sayısı */
  son: number;
  bitti?: boolean;
};

const ARA = 4;
const MAKS = 3;

export const RIVAL_TAG: Record<RivalKind, () => string> = {
  amator: () => L("Amatör günlerinden rakibin"),
  mahalle: () => L("Aynı mahallenin çocuğu"),
  madalya: () => L("Madalyalı yıldız"),
};

const fights = (s: GameState) => s.gecmis.length;
const fullName = (r: BoxRival) => `${r.ad} “${r.lakap}” ${r.soyad}`;
const handle = (r: BoxRival) => `@${`${r.ad}${r.soyad}`.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'rakip'}`;
export const rivalScore = (r: BoxRival) => `${r.g}-${r.m}${r.b ? `-${r.b}` : ''}`;

export const boxRivals = (s: GameState): BoxRival[] => (s.spor === 'boks' ? (s.ring?.rakipler ?? []) : []);

/** Profesyonel kariyerin başında üç rakibi doğurur (bir kez). */
export function ensureBoxRivals(s: GameState) {
  if (s.spor !== 'boks' || s.stage === 'amator') return;
  const b = boxState(s);
  if (b.rakipler?.length) return;
  const kinds: RivalKind[] = ['amator', 'mahalle', 'madalya'];
  const made: Opponent[] = [];
  b.rakipler = kinds.map((tur, i) => {
    const o = generateOpponent(s, { zorluk: 0 }, made);
    made.push(o);
    // Mahallenin çocuğu oyuncunun ülkesinden olur
    const uyruk = tur === 'mahalle' ? s.fighter.uyruk : o.uyruk;
    return { id: `br-${tur}-${fights(s)}-${i}`, tur, ad: o.ad, soyad: o.soyad, lakap: o.lakap, uyruk, stil: o.stil, kisilik: o.kisilik, g: 0, m: 0, b: 0, son: fights(s) - ARA + 2 + i * 2 };
  });
  s.haberler.unshift(L("🥊 Ring dünyası yeni isimleri konuşuyor: {0}. Yolların kesişecek.", [b.rakipler.map((r) => r.soyad).join(', ')]));
}

const due = (s: GameState) => boxRivals(s).filter((r) => !r.bitti && fights(s) - r.son >= ARA);

function asOpponent(s: GameState, r: BoxRival, title: boolean): Opponent {
  const o = generateOpponent(s, { zorluk: r.m > r.g ? 1 : 0 });
  const n = r.g + r.m + r.b;
  const ucleme = n === 2;
  return {
    ...o,
    id: r.id,
    ad: r.ad,
    soyad: r.soyad,
    lakap: r.lakap,
    uyruk: r.uyruk,
    stil: r.stil,
    kisilik: r.kisilik,
    rivalry: 3 + n,
    karsilasma: n,
    sonSonuc: n ? (r.g > r.m ? 'G' : r.m > r.g ? 'M' : 'B') : undefined,
    etiket: title ? L("🏆 UNVAN · RING RAKİBİ") : ucleme ? L("🥊 ÜÇLEME · RING RAKİBİ") : L("🥊 RING RAKİBİ"),
    riskMetni: n
      ? L("{0}. Aranızdaki seri {1}. Bu maçı herkes bekliyor; kazanırsan kese ve şöhret büyür.", [RIVAL_TAG[r.tur](), rivalScore(r)])
      : L("{0}. Yıllardır bu maçı konuşuyorlar, şimdi ringde.", [RIVAL_TAG[r.tur]()]),
  };
}

/** Zamanı gelen ring rakibi teklif listesine girer (%45). */
export function maybeBoxRivalOffer(s: GameState, title: boolean): Opponent | null {
  ensureBoxRivals(s);
  const list = due(s);
  if (!list.length || !chance(0.45)) return null;
  return asOpponent(s, pick(list), title);
}

/** Maç sonrası seriyi işler; sosyal medyada laf atar, üçleme ya da iki fark rekabeti kapatır. */
export function boxRivalAfterFight(s: GameState, opp: Opponent, won: boolean, draw: boolean): string[] {
  const r = boxRivals(s).find((x) => x.id === opp.id);
  if (!r || r.bitti) return [];
  if (draw) r.b++;
  else if (won) r.g++;
  else r.m++;
  r.son = fights(s);
  const lines: string[] = [];
  const n = r.g + r.m + r.b;
  if (n >= MAKS || Math.abs(r.g - r.m) >= 2) {
    r.bitti = true;
    const kazandin = r.g > r.m;
    lines.push(
      kazandin
        ? L("🏁 {0} ile rekabet bitti: seri {1}, ringin efendisi sensin.", [fullName(r), rivalScore(r)])
        : r.g === r.m
          ? L("🏁 {0} ile rekabet {1} berabere kapandı. İki taraf da saygıyı hak etti.", [fullName(r), rivalScore(r)])
          : L("🏁 {0} ile rekabeti kaybettin: seri {1}. Bu yara uzun süre kapanmaz.", [fullName(r), rivalScore(r)]),
    );
    if (kazandin) s.populerlik = Math.min(100, s.populerlik + 4);
  } else {
    lines.push(L("🥊 {0} ile seri {1}. Rövanş kaçınılmaz.", [fullName(r), rivalScore(r)]));
    if (won) s.populerlik = Math.min(100, s.populerlik + 2);
  }
  const v = [s.fighter.soyad];
  addPost(s, {
    yazar: `${r.ad} ${r.soyad}`,
    kullanici: handle(r),
    tur: 'dovuscu',
    renk: '#ff7b54',
    hedefId: r.id,
    metin: won
      ? pick([L("{0} bu sefer şanslıydı. Bir dahaki sefere ring küçük gelecek.", v), L("Kartlarda kaybettim, ringde değil. {0}, rövanşı ver.", v)])
      : pick([L("Söylemiştim, {0}. Bu ring bana ait.", v), L("{0} iyi boksör ama benden iyi değil. Hiçbir zaman olmayacak.", v)]),
  });
  return lines;
}
