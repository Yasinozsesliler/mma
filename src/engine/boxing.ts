// BOKS MODU: YOL kariyerinin boks sürümü. Aynı yaşam, kamp, para, sosyal ve hikâye sistemleri; maçlar boks kurallarıyla
// (yalnızca yumruk, ring, zorunlu 8 sayımı, 10 puan sistemi, 3 hakem), kurgusal organizatörler ve dört kurgusal
// dünya kemeri kuruluşu (birleştirme maçları, zorunlu savunma, tartışmasız şampiyonluk).
// Kurallar: profesyonel maçlar 4, 6, 8, 10 ya da 12 raunt; dünya kemeri maçları 12 raunt; amatör maçlar 3 raunt.
import { L, LANG, setTextFilter } from '../i18n';
import { STAT_KEYS, type GameState, type OrgId, type Opponent, type Stage, type StatKey } from './types';

export type Spor = 'mma' | 'boks';

// ---------- Etkin spor (kayıt yüklenince ayarlanır; organizasyon adları ve etiketler buna göre gelir) ----------

let aktif: Spor = 'mma';
/** Boks Modu metin süzgeci: en üst organizasyon UCC → YBC; Türkçe ve İngilizcede kafes → ring. */
const TR_RING: [RegExp, string][] = [
  [/kafest/g, 'ringd'],
  [/Kafest/g, 'Ringd'],
  [/kafes/g, 'ring'],
  [/Kafes/g, 'Ring'],
  [/KAFES/g, 'RİNG'],
  [/MMA Saati/g, 'Boks Saati'],
  [/KO ya da submission/g, 'KO ya da TKO'],
];
const EN_RING: [RegExp, string][] = [
  [/\bcage\b/g, 'ring'],
  [/\bCage\b/g, 'Ring'],
  [/\bCAGE\b/g, 'RING'],
];
const boxText = (t: string) => {
  let x = t.includes('UCC') ? t.replace(/\bUCC\b/g, 'YBC') : t;
  const rules = LANG === 'tr' ? TR_RING : LANG === 'en' ? EN_RING : null;
  if (rules && /kafes|cage/i.test(x)) for (const [re, r] of rules) x = x.replace(re, r);
  else if (rules && x.includes('MMA Saati')) x = x.replace(/MMA Saati/g, 'Boks Saati');
  if (LANG === 'tr' && x.includes('KO ya da submission')) x = x.replace(/KO ya da submission/g, 'KO ya da TKO');
  return x;
};
export const setActiveSport = (s?: Spor) => {
  aktif = s ?? 'mma';
  // Boks Modu'nda en üst organizasyonun adı (UCC) metinlerde YBC olur
  setTextFilter(aktif === 'boks' ? boxText : null);
};
export const activeSport = () => aktif;
export const boxingActive = () => aktif === 'boks';
export const isBox = (s: Pick<GameState, 'spor'> | null | undefined) => s?.spor === 'boks';

// ---------- Kurgusal organizatörler (MMA organizasyonlarının boks karşılıkları) ----------

export type BoxOrg = { ad: string; kisa: string; not: string };
export const BOX_ORGS: Record<OrgId, () => BoxOrg> = {
  amator: () => ({ ad: L("Ulusal Amatör Boks Federasyonu"), kisa: L("AMATÖR"), not: L("3 raunt, puanla kazanılan turnuvalar. Para yok; madalya, milli takım ve tecrübe var.") }),
  cfc: () => ({ ad: L("Liman Ring Promosyon"), kisa: 'LRP', not: L("Kulüp şovları ve 4-6 rauntluk maçlar. Rekorunu burada kurarsın.") }),
  oktagon: () => ({ ad: L("Kıta Boks Gecesi"), kisa: 'KBG', not: L("Avrupa'nın dolu salonları. Kıta kemerine giden yol buradan geçer.") }),
  tkl: () => ({ ad: L("Anadolu Ring Promosyon"), kisa: 'ARP', not: L("Türkiye'nin profesyonel boks gecesi. Ulusal kemer ve ateşli taraftar.") }),
  pfl: () => ({ ad: L("Titan Promotions"), kisa: 'TITAN', not: L("Büyük organizatör. Rakibi o seçer, televizyon gecesi ve 10 rauntluk ana maçlar.") }),
  one: () => ({ ad: L("Doğu Ejderi Boks"), kisa: L("EJDER"), not: L("Asya'nın devi. Maç sabahı ikinci tartı var: fazla kilo kesen maçı kaybedebilir.") }),
  mvp: () => ({ ad: L("Gece Yarısı PPV"), kisa: 'PPV', not: L("Az maç, dev kese. Şov önce gelir.") }),
  dwcs: () => ({ ad: L("Eleme Turnuvası"), kisa: L("ELEME"), not: L("Tek gece, tek şans: dünya sıralamasına girmenin kısa yolu.") }),
  ufc: () => ({ ad: L("YBC Dünya Şampiyonası"), kisa: 'YBC', not: L("Dört kuruluşun kemerleri burada. Zorunlu rakipler, birleştirme maçları ve 12 raunt.") }),
};

export const BOX_STAGE_LABELS: Record<Stage, () => string> = {
  amator: () => L("Aşama 1 · Amatör Boks"),
  bolgesel: () => L("Aşama 2 · Profesyonel Ring"),
  buyuk: () => L("Aşama 3 · Büyük Organizatör"),
  ufc: () => L("Aşama 5 · YBC Dünya Şampiyonası"),
};

// ---------- Dört kurgusal kemer kuruluşu ----------

export type BodyId = 'cba' | 'grc' | 'ipf' | 'wpo';
export const BODIES: { id: BodyId; kisa: string; ad: () => string; renk: string }[] = [
  { id: 'cba', kisa: 'CBA', ad: () => L("Taç Boks Birliği"), renk: '#2a9d8f' },
  { id: 'grc', kisa: 'GRC', ad: () => L("Küresel Ring Konseyi"), renk: '#e63946' },
  { id: 'ipf', kisa: 'IPF', ad: () => L("Uluslararası Prizefight Federasyonu"), renk: '#f2c14e' },
  { id: 'wpo', kisa: 'WPO', ad: () => L("Dünya Boksör Örgütü"), renk: '#5a7bd8' },
];
export const bodyById = (id?: string) => BODIES.find((b) => b.id === id);
/** Zorunlu savunma: her 3 maçta bir kuruluş zorunlu rakibi dayatır. */
export const MANDATORY_EVERY = 3;

export type BoxState = { kemerler: BodyId[]; zorunluSayac: number; tartismasiz?: number; birlestirme: number; /** Bir kez görülen boks olayları (boxingExtras.ts) */ olaylar?: string[]; /** Dünya Oyunları madalyası */ madalya?: 'altin' | 'gumus' | 'bronz'; /** Ünlü ring rakipleri (boxRivals.ts) */ rakipler?: import('./boxRivals').BoxRival[] };
export const boxState = (s: GameState): BoxState => (s.ring ??= { kemerler: [], zorunluSayac: 0, birlestirme: 0 });

// ---------- Raunt sayısı ----------

/** Boks raunt sayısı: amatör 3; profesyonelde tecrübeye göre 4 → 6 → 8 → 10; unvan ya da ana maç 12 (bölgesel unvan 10). */
export function boxRounds(s: GameState, unvan: boolean, anaMac: boolean): number {
  if (s.stage === 'amator') return 3;
  const pro = s.rekor.g + s.rekor.m + s.rekor.b;
  if (unvan) return s.stage === 'bolgesel' ? 10 : 12;
  if (anaMac || s.stage === 'ufc') return 12;
  if (s.stage === 'buyuk') return 10;
  return pro < 4 ? 4 : pro < 8 ? 6 : pro < 12 ? 8 : 10;
}

// ---------- Kemerler ----------

const champName = (s: GameState) => `${s.fighter.ad} ${s.fighter.soyad}`;
const beltList = (ids: BodyId[]) => ids.map((b) => bodyById(b)!.kisa).join(' · ');

/** Dünya şampiyonasında kemer mantığı. Ele alınmazsa undefined döner (MMA mantığı devam eder). */
export function boxUpdateRank(s: GameState, opp: Opponent, won: boolean, draw: boolean): string | null | undefined {
  if (!isBox(s) || s.stage !== 'ufc' || draw) return undefined;
  const b = boxState(s);
  const oppBody = (opp.kurum as BodyId | undefined) ?? (BODIES.find((x) => !b.kemerler.includes(x.id))?.id ?? 'cba');
  // Şampiyonken başka kuruluşun şampiyonuyla birleştirme maçı
  if (s.sampiyon && opp.champion) {
    if (won) {
      if (!b.kemerler.includes(oppBody)) b.kemerler.push(oppBody);
      b.birlestirme++;
      s.savunma++;
      s.populerlik = Math.min(100, s.populerlik + 8);
      if (b.kemerler.length >= BODIES.length) {
        b.tartismasiz = (b.tartismasiz ?? 0) + 1;
        s.unvanlar.push(L("Tartışmasız Dünya Şampiyonu"));
        s.haberler.unshift(L("👑 TARİH YAZILDI! {0} dört kemeri birleştirdi: TARTIŞMASIZ DÜNYA ŞAMPİYONU!", [champName(s)]));
        s.kutlama = { tur: 'cift', org: 'ufc', siklet: s.fighter.siklet, sayi: 4 };
        return L("👑 TARTIŞMASIZ ŞAMPİYON! Dört kemer de senin: {0}", [beltList(b.kemerler)]);
      }
      s.haberler.unshift(L("🥊 Birleştirme maçı kazanıldı: {0} artık {1} kemerlerinin sahibi.", [champName(s), beltList(b.kemerler)]));
      return L("🏆 Kemerleri birleştirdin: {0}", [beltList(b.kemerler)]);
    }
    const kayip = beltList(b.kemerler);
    b.kemerler = [];
    b.zorunluSayac = 0;
    s.sampiyon = false;
    s.kemerKaybi = s.hafta;
    s.rank = 1;
    s.haberler.unshift(L("💔 Birleştirme maçı kaybedildi: {0} kemerleri el değiştirdi.", [kayip]));
    return L("💔 Kemerlerini kaybettin ({0}). Yeni sıralaman #1.", [kayip]);
  }
  // İlk dünya kemeri
  if (!s.sampiyon && opp.champion && won) {
    b.kemerler = [oppBody];
    b.zorunluSayac = 0;
    return undefined; // MMA akışı unvanı, kutlamayı ve haberleri işler; kuruluş adı burada eklenir
  }
  // Savunma
  if (s.sampiyon) {
    if (won) {
      b.zorunluSayac = opp.zorunlu ? 0 : b.zorunluSayac + 1;
      return undefined;
    }
    b.kemerler = [];
    b.zorunluSayac = 0;
    return undefined;
  }
  return undefined;
}

/** Şampiyonun önündeki seçenekler: zorunlu savunma dayatılır; değilse birleştirme maçı ya da isteğe bağlı savunma. */
export function boxChampionOptions(s: GameState, challenger: Opponent): { list: Opponent[]; dayatma: boolean } {
  const b = boxState(s);
  if (!b.kemerler.length) b.kemerler = ['cba'];
  const held = b.kemerler.map((k) => bodyById(k)!);
  if (b.zorunluSayac >= MANDATORY_EVERY) {
    const body = held[Math.floor(Math.random() * held.length)];
    return {
      list: [{ ...challenger, zorunlu: true, etiket: L("⚖️ ZORUNLU SAVUNMA · {0}", [body.kisa]), riskMetni: L("{0} zorunlu rakibini atadı. Kese ihalesiyle belirlendi: şampiyon payı %75 (kese ×1,4). Reddedersen kemer elinden alınır.", [body.ad()]) }],
      dayatma: true,
    };
  }
  const list: Opponent[] = [];
  const eksik = BODIES.filter((x) => !b.kemerler.includes(x.id));
  if (eksik.length) {
    const hedef = eksik[0];
    const st = { ...challenger.stats };
    (Object.keys(st) as (keyof typeof st)[]).forEach((k) => (st[k] = Math.min(99, st[k] + 4)));
    list.push({
      ...challenger,
      id: `${challenger.id}-${hedef.id}`,
      stats: st,
      champion: true,
      kurum: hedef.id,
      rank: null,
      etiket: L("🥊 BİRLEŞTİRME MAÇI · {0} kemeri", [hedef.kisa]),
      riskMetni: L("{0} şampiyonuyla dev maç. Birleştirme kesesi ×1,8. Kazanırsan kemerler birleşir; kaybedersen hepsi gider.", [hedef.ad()]),
    });
  }
  list.push({ ...challenger, etiket: L("🛡️ İSTEĞE BAĞLI SAVUNMA"), riskMetni: L("Sıralamadan bir rakip. Daha düşük risk, kemer sayacı zorunlu savunmaya bir adım yaklaşır.") });
  return { list, dayatma: false };
}

/** Boks şampiyonluk etiketi (ana ekran) */
export function boxTitleLabel(s: GameState): string | null {
  if (!isBox(s) || !s.sampiyon) return null;
  const b = boxState(s);
  if (s.stage !== 'ufc') return null;
  if (b.kemerler.length >= BODIES.length) return L("👑 TARTIŞMASIZ DÜNYA ŞAMPİYONU");
  return L("🏆 {0} DÜNYA ŞAMPİYONU", [beltList(b.kemerler.length ? b.kemerler : ['cba'])]);
}

/** Kariyerin sporunda anlamlı istatistikler (boksta güreş ve yer dövüşü yok) */
export const statKeysFor = (s: Pick<GameState, 'spor'> | null | undefined): StatKey[] => (s?.spor === 'boks' ? STAT_KEYS.filter((k) => k !== 'gures' && k !== 'yer') : STAT_KEYS);

/** Boks kesesi çarpanı: zorunlu savunmada kese ihalesi (şampiyon %75), birleştirme maçında dev kese, dünya kemeri maçında büyük kese. */
export function boxPurseMult(s: GameState, o: Opponent): number {
  if (!isBox(s)) return 1;
  if (s.sampiyon && o.champion && o.kurum) return 1.8;
  if (o.zorunlu) return 1.4;
  if (o.champion && s.stage === 'ufc') return 1.5;
  return 1;
}
/** Ekipte efsane kesikçi var mı (boks olayı) */
export const boxCutman = (s: GameState) => (isBox(s) && s.ring?.olaylar?.includes('kesiciAl') ? 0.5 : 0);
