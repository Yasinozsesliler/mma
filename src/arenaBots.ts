// Arena sparring rakipleri: gerçek rakip sayısı azken (yeni mod, gece saatleri) liste boş kalmasın diye yapay zekâ
// rakipleri. Açıkça "SPARRING" olarak işaretlenir; sunucuda kaydı yoktur, onlara sonuç bırakılmaz. Puan normal işler
// ama gerçek oyuncular geldikçe listede yerlerini onlar alır.
import { NAME_POOLS, NICKNAMES } from './engine/data';
import type { DreamFighter } from './engine/dreamFight';
import { lookFor } from './engine/tale';
import { STAT_KEYS, type Stats } from './engine/types';

export const BOT_PREFIX = 'bot-';
export const isBot = (uid: string) => uid.startsWith(BOT_PREFIX);

const CODE: Record<string, string> = { ABD: 'us', Brezilya: 'br', Rusya: 'ru', Polonya: 'pl', Meksika: 'mx', Japonya: 'jp', Nijerya: 'ng', 'Birleşik Krallık': 'gb', İrlanda: 'ie', Gürcistan: 'ge', Kazakistan: 'kz', Fransa: 'fr', Türkiye: 'tr', Azerbaycan: 'az', Avustralya: 'au', Tayland: 'th' };

type Bot = { uid: string; f: DreamFighter; puan: number; g: number; m: number; hafta: string; hp: number };

/** Oyuncunun puanına ve gücüne yakın n sparring rakibi (aynı kategori). Gün içinde aynı tohumla aynı rakipler. */
export function sparringBots(me: { uid: string; f: DreamFighter; puan: number; hafta: string }, n: number, seed = Date.now()): Bot[] {
  let x = (Math.floor(seed / 3_600_000) * 2654435761) >>> 0;
  const rnd = () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const pools = NAME_POOLS.filter((p) => CODE[p.ulke]);
  const out: Bot[] = [];
  for (let i = 0; i < n; i++) {
    const p = pick(pools);
    const kadin = !!me.f.kadin;
    const ad = kadin ? pick(p.kadin) : pick(p.ad);
    let soyad = pick(p.soyad);
    if (kadin && p.slav) soyad = soyad.replace(/(ov|ev|in)$/, '$1a');
    const uyruk = CODE[p.ulke];
    const id = `${BOT_PREFIX}${Math.floor(rnd() * 1e9).toString(36)}`;
    const stats = {} as Stats;
    STAT_KEYS.forEach((k) => (stats[k] = Math.max(25, Math.min(97, Math.round(me.f.stats[k] + (rnd() * 18 - 9))))));
    const g = 6 + Math.floor(rnd() * 20);
    const f: DreamFighter = {
      key: `arena-${id}`,
      ad,
      soyad,
      lakap: rnd() < 0.6 ? pick(NICKNAMES) : '',
      uyruk,
      memleket: '',
      gecmis: me.f.gecmis,
      siklet: me.f.siklet,
      kadin: kadin || undefined,
      stats,
      rekor: { g, m: Math.floor(rnd() * 8), b: rnd() < 0.2 ? 1 : 0 },
      gorunum: lookFor({ id, uyruk, kadin }),
    };
    out.push({ uid: id, f, puan: Math.max(0, me.puan + Math.round(rnd() * 160 - 80)), g: 0, m: 0, hafta: me.hafta, hp: 0 });
  }
  return out;
}

/**
 * Hazır Arena dövüşçüsü: henüz kariyeri olmayan oyuncu Arena'yı açınca kapıdan dönmesin diye. Orta seviye, cihaza
 * kayıtlı (her açılışta aynı dövüşçü); oyuncu kariyer başlatınca kendi dövüşçüsünü seçebilir.
 */
export function starterFighter(seed: number, cc?: string): DreamFighter {
  let x = (seed * 2654435761) >>> 0;
  const rnd = () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const pools = NAME_POOLS.filter((q) => CODE[q.ulke]);
  const p = pools.find((q) => CODE[q.ulke] === cc?.toLowerCase()) ?? pick(pools);
  const uyruk = CODE[p.ulke];
  const stats = {} as Stats;
  STAT_KEYS.forEach((k) => (stats[k] = 50 + Math.floor(rnd() * 8)));
  const id = `starter-${seed}`;
  return {
    key: `arena-${id}`,
    ad: pick(p.ad),
    soyad: pick(p.soyad),
    lakap: '',
    uyruk,
    memleket: '',
    gecmis: 'kickboks',
    siklet: 'hafif',
    stats,
    rekor: { g: 0, m: 0, b: 0 },
    gorunum: lookFor({ id, uyruk }),
  };
}
