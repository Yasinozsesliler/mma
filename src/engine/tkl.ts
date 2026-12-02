// Türkiye Kafes Ligi (TKL): patronla tanışma ve yerli yıldız maddesi, ligin ezeli Türk rakibi, şehirler arası derbi
// geceleri ve TKL şampiyonuna "Türkiye vs Avrupa" süper maçı. Olaylar events.ts'e, maç kancaları kariyer akışına bağlanır.
import { L, LOC } from '../i18n';
import { currentOrg, fullName } from './character';
import { addFollowers, fmtDelta, followers } from './fame';
import { generateOpponent } from './opponents';
import { NAME_POOLS } from './data';
import { chance, clamp, pick } from './rng';
import type { Background, GameState, Opponent, Stats } from './types';

export interface TklState {
  /** Patronla tanışma sahnesi görüldü */
  tanisma?: boolean;
  /** Yerli yıldız maddesi: bu dövüş sayısına kadar ligde kalma sözü */
  madde?: number;
  /** Ligin ezeli rakibi (genel ezeli rakipten bağımsız, yalnızca TKL'de karşına çıkar) */
  rakip?: TklRival;
  /** Son derbinin dövüş sayısı */
  derbiSon?: number;
  /** Türkiye vs Avrupa süper maçı */
  superMac?: 'bekliyor' | 'bitti';
  superKazandi?: boolean;
}

export interface TklRival {
  id: string;
  ad: string;
  soyad: string;
  lakap: string;
  stil: Background;
  kisilik: string;
  sehir: string;
  /** Oyuncunun gözünden: m = senin galibiyetin, g = onun */
  m: number;
  g: number;
  son: number;
  bitti?: boolean;
}

type Params = Record<string, string | number>;
interface TklEvent {
  kosul: (s: GameState) => boolean;
  agirlik: number;
  kur: (s: GameState) => { baslik: string; metin: string; secenekler: string[]; params: Params };
  uygula: (s: GameState, secim: number, p: Params) => string;
}

const TR_CITIES = () => [L("İstanbul"), L("Ankara"), L("İzmir"), L("Bursa"), L("Trabzon"), L("Erzurum"), L("Adana"), L("Diyarbakır"), L("Konya"), L("Samsun")];
const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
const pop = (s: GameState, d: number) => (s.populerlik = clamp(s.populerlik + d, 0, 100));

export const tklOf = (s: GameState): TklState => (s.tkl ??= {});
export const inTkl = (s: GameState) => currentOrg(s) === 'tkl';
const tklFights = (s: GameState) => s.gecmis.filter((h) => h.org === 'tkl').length;

/** Rakibe yerli bir isim verir (derbi ve ligin ezeli rakibi her zaman Türk). */
function turkify(o: Opponent, kadin: boolean) {
  const p = NAME_POOLS.find((x) => x.ulke === L("Türkiye"));
  if (!p) return;
  o.ad = pick(kadin ? p.kadin : p.ad);
  o.soyad = pick(p.soyad);
  o.uyruk = L("Türkiye");
}

export const TKL_EVENTS: Record<string, TklEvent> = {
  'tkl:tanisma': {
    kosul: (s) => inTkl(s) && !tklOf(s).tanisma,
    agirlik: 40,
    kur: () => ({
      baslik: L("🇹🇷 Selim Karahan’ın Ofisi"),
      metin: L("Türkiye Kafes Ligi’nin patronu Selim Karahan seni ofisine çağırdı. Duvarda eski kemerler, masada demli çay. “Bu ülkenin kendi yıldızına ihtiyacı var,” diyor. “Yerli yıldız maddesini imzalarsan imza primi senin. Ama en az 6 maç burada kalacaksın.”"),
      secenekler: [L("Maddeyi imzala: +$3.000 imza primi"), L("Kibarca reddet: elim serbest kalsın")],
      params: {},
    }),
    uygula: (s, i) => {
      const t = tklOf(s);
      t.tanisma = true;
      if (i === 0) {
        t.madde = s.gecmis.length + 6;
        s.para += 3000;
        pop(s, 2);
        return L("Selim Bey elini sıktı: “Artık ligin yüzü sensin.” +$3.000, popülerlik +2. 6 maç dolmadan ayrılırsan medya affetmez.");
      }
      return L("Selim Bey gülümsedi ama bir not aldı. “Kapımız açık, evlat.”");
    },
  },
  'tkl:ezeli': {
    kosul: (s) => inTkl(s) && !!tklOf(s).tanisma && !tklOf(s).rakip && tklFights(s) >= 2,
    agirlik: 60,
    kur: (s) => {
      const o = generateOpponent(s, { zorluk: 1, org: 'tkl' });
      turkify(o, !!s.fighter.kadin);
      const sehir = pick(TR_CITIES().filter((c) => c !== s.fighter.memleket));
      return {
        baslik: L("🗡️ Ligin Yeni Kötü Adamı"),
        metin: L("{0}’lı {1} basın toplantısında mikrofonu kaptı: “{2} bu ligin yıldızı falan değil. Kafeste bunu herkese göstereceğim.” Salon karıştı, video bir gecede yayıldı.", [sehir, `${o.ad} ${o.soyad}`, fullName(s.fighter)]),
        secenekler: [L("Kameralara cevap ver: “Kafeste görüşürüz.”"), L("Sessiz kal, salona dön")],
        params: { id: o.id, ad: o.ad, soyad: o.soyad, lakap: o.lakap, stil: o.stil, kisilik: o.kisilik, sehir },
      };
    },
    uygula: (s, i, p) => {
      const o = { ad: String(p.ad), soyad: String(p.soyad) };
      tklOf(s).rakip = { id: String(p.id), ad: o.ad, soyad: o.soyad, lakap: String(p.lakap), stil: p.stil as Background, kisilik: String(p.kisilik), sehir: String(p.sehir), m: 0, g: 0, son: s.gecmis.length };
      if (i === 0) {
        pop(s, 3);
        return L("Cevabın viral oldu. Artık ligin ezeli bir rekabeti var: {0} {1}. Popülerlik +3.", [o.ad, o.soyad]);
      }
      s.puan += 1;
      return L("Konuşmadın, çalıştın. +1 gelişim puanı. Ama {0} peşini bırakmayacak.", [o.soyad]);
    },
  },
  'tkl:superTeklif': {
    kosul: (s) => inTkl(s) && !!s.sampiyon && !tklOf(s).superMac,
    agirlik: 50,
    kur: () => ({
      baslik: L("🇹🇷 Türkiye vs Avrupa"),
      metin: L("Hexagon MMA ile Türkiye Kafes Ligi anlaştı: iki ligin şampiyonları tek gecede karşılaşacak. Selim Karahan telefonda: “Bütün ülke izleyecek. Kazanırsan Avrupa kapısı ardına kadar açılır.”"),
      secenekler: [L("Kabul et: sıradaki maç süper maç olsun"), L("Reddet: kemerime odaklanacağım")],
      params: {},
    }),
    uygula: (s, i) => {
      const t = tklOf(s);
      if (i === 0) {
        t.superMac = 'bekliyor';
        pop(s, 2);
        return L("Basın toplantısı İstanbul’da yapılacak. Sıradaki maçın Hexagon şampiyonuna karşı. Popülerlik +2.");
      }
      t.superMac = 'bitti';
      return L("Teklifi geri çevirdin. Bazı taraftarlar hayal kırıklığında.");
    },
  },
};

/** TKL'ye imza atınca patronla tanışma sahnesi hemen açılır. */
export function tklWelcome(s: GameState) {
  if (!inTkl(s) || tklOf(s).tanisma) return;
  s.pending.olay = { id: 'tkl:tanisma', ...TKL_EVENTS['tkl:tanisma'].kur(s) };
  s.phase = 'event';
}

/** Rakip listesi: süper maç zamanı geldiyse ilk seçenek odur; ara sıra bir seçenek derbiye dönüşür. */
export function maybeTklSpecial(s: GameState, opts: Opponent[]) {
  if (!inTkl(s) || !opts.length) return;
  const t = tklOf(s);
  if (t.superMac === 'bekliyor') {
    const o = generateOpponent(s, { zorluk: 1, org: 'oktagon' }, opts);
    o.ozelMac = 'super';
    o.etiket = L("🇹🇷 TÜRKİYE vs AVRUPA · SÜPER MAÇ");
    o.riskMetni = L("Karşında Hexagon şampiyonu var. Bütün ülke izliyor: kazanırsan ulusal kahramansın, ödül $15.000.");
    opts[0] = o;
    return;
  }
  const r = t.rakip;
  if (r && !r.bitti && s.gecmis.length - r.son >= 4 && chance(0.5)) {
    const i = opts.length > 1 ? 1 : 0;
    if (!opts[i].champion && !opts[i].memleket) {
      const o = generateOpponent(s, { zorluk: 1, org: 'tkl' }, opts);
      Object.assign(o, { id: r.id, ad: r.ad, soyad: r.soyad, lakap: r.lakap, stil: r.stil, kisilik: r.kisilik, uyruk: L("Türkiye"), rivalry: 3 + r.m + r.g });
      o.ozelMac = 'rakip';
      o.etiket = L("🗡️ LİGİN EZELİ RAKİBİ · {0}", [r.soyad.toLocaleUpperCase(LOC)]);
      o.riskMetni = r.m + r.g === 0 ? L("Basın toplantısında sana meydan okudu. Bütün lig bu maçı bekliyor.") : L("Aranızdaki seri: {0}-{1}. Bu maç kişisel.", [r.m, r.g]);
      opts[i] = o;
      return;
    }
  }
  if (s.gecmis.length - (t.derbiSon ?? -99) < 5 || !chance(0.3)) return;
  const i = opts.length > 1 ? opts.length - 1 : 0;
  const o = opts[i];
  if (o.memleket || o.champion) return;
  turkify(o, !!s.fighter.kadin);
  const ev = s.fighter.memleket || L("İstanbul");
  const sehir = pick(TR_CITIES().filter((c) => c !== ev));
  o.ozelMac = 'derbi';
  o.derbiSehir = sehir;
  o.etiket = L("⚔️ DERBİ GECESİ · {0} – {1}", [ev.toLocaleUpperCase(LOC), sehir.toLocaleUpperCase(LOC)]);
  o.riskMetni = L("Salon ikiye bölünecek. Kazanırsan şehrin kahramanısın, kaybedersen {0} tribünü yüzüne güler. Ücret %30 fazla.", [sehir]);
}

/** Kafes etkisi: derbinin adrenalini, süper maçın baskısı. */
export function tklMods(s: GameState, opp: Opponent, mods: Partial<Stats>) {
  if (opp.ozelMac === 'derbi') {
    mods.kondisyon = (mods.kondisyon ?? 0) + 1;
    s.haberler.unshift(L("⚔️ Salon ikiye bölündü: bir yanda {0}, bir yanda {1} tribünü. Tezahüratlar kafesi titretiyor!", [s.fighter.memleket || L("İstanbul"), opp.derbiSehir ?? '']));
  } else if (opp.ozelMac === 'super') {
    mods.iq = (mods.iq ?? 0) + 1;
    s.haberler.unshift(L("🇹🇷 Ay yıldızlı bayraklar tribünleri kapladı. Spiker bağırıyor: “Bu gece Türkiye ile Avrupa karşı karşıya!”"));
  }
}

/** Dövüş sonrası: derbi ve süper maç sonuçları. */
export function tklAfter(s: GameState, opp: Opponent, won: boolean, draw: boolean, purse: number): string[] {
  const t = tklOf(s);
  const lines: string[] = [];
  if (opp.ozelMac === 'rakip' && t.rakip && !draw) {
    const r = t.rakip;
    if (won) r.m++;
    else r.g++;
    r.son = s.gecmis.length;
    pop(s, won ? 3 : -2);
    if (r.m - r.g >= 2 || r.m + r.g >= 3) {
      r.bitti = true;
      const m = r.m > r.g
        ? L("🏁 {0} {1} sonunda kabul etti: “Bu ligin yıldızı sensin.” Seriyi {2}-{3} kazandın.", [r.ad, r.soyad, r.m, r.g])
        : L("🏁 {0} {1} ile rekabet bitti. Seri onun: {2}-{3}. Bu yenilgiyi unutmayacaksın.", [r.ad, r.soyad, r.m, r.g]);
      lines.push(m);
      s.haberler.unshift(m);
    } else {
      lines.push(won ? L("🗡️ Ligin ezeli rakibini yendin! Seri: {0}-{1}. Popülerlik +3.", [r.m, r.g]) : L("🗡️ {0} yine kazandı. Seri: {1}-{2}. Popülerlik -2.", [r.soyad, r.m, r.g]));
    }
  } else if (opp.ozelMac === 'derbi') {
    t.derbiSon = s.gecmis.length;
    if (purse > 0) {
      s.para += Math.round(purse * 0.3);
      lines.push(L("⚔️ Derbi primi: +{0}", [$(purse * 0.3)]));
    }
    if (won) {
      pop(s, 5);
      const d = addFollowers(s, followers(s) * 0.06);
      lines.push(L("⚔️ Derbiyi kazandın! {0} sokaklarında konvoy var. Popülerlik +5, {1} takipçi.", [s.fighter.memleket || L("Şehrin"), fmtDelta(d)]));
    } else if (!draw) {
      pop(s, -3);
      lines.push(L("⚔️ Derbiyi kaybettin. {0} taraftarı sosyal medyada seninle dalga geçiyor. Popülerlik -3.", [opp.derbiSehir ?? '']));
    }
  } else if (opp.ozelMac === 'super') {
    t.superMac = 'bitti';
    if (won) {
      t.superKazandi = true;
      s.para += 15000;
      pop(s, 8);
      const d = addFollowers(s, followers(s) * 0.12);
      const m = L("🇹🇷 TÜRKİYE AYAKTA! Hexagon şampiyonunu yendin. Ödül +$15.000, popülerlik +8, {0} takipçi. Avrupa adını öğrendi.", [fmtDelta(d)]);
      lines.push(m);
      s.haberler.unshift(m);
    } else if (!draw) {
      pop(s, -2);
      lines.push(L("🇹🇷 Süper maçı kaybettin. Taraftar yine de ayakta alkışladı: “Başımızın üstünde yerin var.” Popülerlik -2."));
    }
  }
  return lines;
}

/** TKL'den yerli yıldız maddesi dolmadan ayrılmak: “hain” manşetleri. */
export function tklLeave(s: GameState): string | null {
  const t = s.tkl;
  if (!t?.madde || s.gecmis.length >= t.madde) return null;
  t.madde = undefined;
  pop(s, -6);
  const m = L("🗞️ “Yerli yıldız maddesini çiğnedi!” TKL’den erken ayrıldın, manşetler sert. Popülerlik -6.");
  s.haberler.unshift(m);
  return m;
}
