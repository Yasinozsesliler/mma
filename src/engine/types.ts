import { L } from '../i18n';
import type { InterviewCtx } from './interview';
import type { SponsorDeal } from './sponsors';
import type { Pet } from './pets';
import type { Candidate } from './nightlife';

export type StatKey = 'vurus' | 'gures' | 'yer' | 'kondisyon' | 'cene' | 'hiz' | 'iq';
export type Stats = Record<StatKey, number>;

export const STAT_KEYS: StatKey[] = ['vurus', 'gures', 'yer', 'kondisyon', 'cene', 'hiz', 'iq'];
export const STAT_LABELS: Record<StatKey, string> = {
  vurus: L("Vuruş"),
  gures: L("Güreş"),
  yer: L("Yer"),
  kondisyon: L("Kondisyon"),
  cene: L("Çene"),
  hiz: L("Hız"),
  iq: 'IQ',
};

export type Background =
  | 'boks'
  | 'muaythai'
  | 'kickboks'
  | 'gures'
  | 'judo'
  | 'bjj'
  | 'sambo'
  | 'kyokushin'
  | 'sokak';

export type WeightClass = 'sinek' | 'horoz' | 'tuy' | 'hafif' | 'welter' | 'orta' | 'yariagir' | 'agir';
export type OrgId = 'amator' | 'cfc' | 'oktagon' | 'tkl' | 'pfl' | 'one' | 'mvp' | 'dwcs' | 'ufc';
export type Stage = 'amator' | 'bolgesel' | 'buyuk' | 'ufc';

export interface Appearance {
  ten: number; // SKIN_TONES indeksi
  sac: 'kazik' | 'kisa' | 'mohawk' | 'uzun' | 'topuz' | 'afro' | 'orgu' | 'kel' | 'atkuyrugu' | 'yanayrik';
  sacRenk: number;
  goz: number;
  sakal: 'yok' | 'kirli' | 'tam' | 'keci' | 'biyik';
  yara: boolean;
  dovme: boolean;
  /** Ek dövmeler (berber ve dövmeci): göğüs, kol, boyun */
  dovmeler?: ('gogus' | 'kol' | 'boyun')[];
  /** 👑 Premium dövme deseni (göğüste büyük desen; style.ts TattooArt) */
  desen?: string;
  /** Kadın dövüşçü görünümü (sakal yok, spor sütyeni) */
  kadin?: boolean;
  /** Yüz hatları (yoksa varsayılan): yüz şekli 0-4, burun 0-3, göz 0-2, dudak 0-2, kaş 0-2, dövüşçü kulağı 0-1 */
  yuz?: number;
  burun?: number;
  gozSekil?: number;
  dudak?: number;
  kas?: number;
  kulak?: number;
}

export interface Belt {
  org: OrgId;
  siklet: WeightClass;
  hafta: number; // kazanıldığı hafta
  yas: number;
  savunma: number;
  aktif: boolean;
}

export interface Fighter {
  ad: string;
  soyad: string;
  lakap: string;
  uyruk: string; // COUNTRIES anahtarı
  memleket: string;
  baslangicYasi: number;
  yas: number;
  siklet: WeightClass;
  /** Kariyere başlanan sıklet: yalnızca bir üstüne ya da bir altına geçilebilir */
  dogalSiklet?: WeightClass;
  gecmis: Background;
  hikaye: string;
  hakkinda?: string;
  /** Kadın dövüşçü: kariyerdeki bütün dünya (rakipler, şampiyonlar, sıralama) kadın dövüşçülerden oluşur. */
  kadin?: boolean;
  gorunum?: Appearance;
  /** Oluştururken bir kez seçilir, kariyer boyunca değişmez (cm) */
  boy?: number;
  uzanma?: number;
  /** Duruş: yoksa isimden türetilir (tale.ts); kampta değiştirilebilir */
  durus?: import('./tale').DurusId;
  stats: Stats;
}

export interface Opponent {
  /** Boks: rakibin dünya kemeri kuruluşu (birleştirme maçı) ve zorunlu rakip mi (boxing.ts) */
  kurum?: string;
  zorunlu?: boolean;
  /** Maçın yapılacağı şehir (worldMap.ts) */
  sehir?: string;
  /** Memlekette ana maç (hometown.ts) */
  memleket?: boolean;
  /** Gizli alışkanlıklar ve oyuncunun öğrendikleri (habits.ts) */
  huylar?: import('./habits').HabitId[];
  huyBilinen?: import('./habits').HabitId[];
  videoIzlendi?: boolean;
  partnerTutuldu?: boolean;
  /** Amatör Ligi: tablodaki sıra ve final maçı (amateurLeague.ts) */
  ligSira?: number;
  amFinal?: boolean;
  id: string;
  ad: string;
  soyad: string;
  lakap: string;
  uyruk: string; // görünen ülke adı
  stil: Background;
  kisilik: string;
  stats: Stats;
  rekor: { g: number; m: number; b: number };
  rank: number | null;
  champion: boolean;
  /** UCC eleme maçı: kazanan kemer maçına gider */
  eleme?: boolean;
  /** 0 = sıradan, 1+ = kalıcı rakip, 3+ = ezeli rakip */
  rivalry: number;
  karsilasma: number;
  /** Ülkeler Kupası ana maçı (nations.ts) */
  uluslar?: boolean;
  /** Süper maç: öteki organizasyonun şampiyonu (depth.ts) */
  superMac?: boolean;
  kadin?: boolean;
  /** Hazır görünüm (efsaneler); yoksa id'den üretilir */
  gorunum?: Appearance;
  /** YOL Evreni: oyuncunun başka moddaki dövüşçüsü (universe.ts) */
  evren?: import('./universe').EvrenKaynak;
  /** Oyuncunun kaçıncı dövüşünde en son karşılaştılar (tekrarı sınırlamak için) */
  sonDovus?: number;
  stage?: Stage;
  sonSonuc?: 'G' | 'M' | 'B'; // oyuncunun bakış açısından
  etiket?: string;
  riskMetni?: string;
  /** Türkiye Kafes Ligi özel maçı (tkl.ts) */
  ozelMac?: 'derbi' | 'super' | 'rakip';
  derbiSehir?: string;
  zorluk?: -1 | 0 | 1;
  /** Maçın kaç hafta sonra olacağı (teklif anında) */
  macHafta?: number;
  /** Teklif masasında yapılan pazarlık (fightOffer.ts) */
  pazarlik?: { ucret?: number; ppv?: number; denendi?: ('ucret' | 'ppv')[] };
}

export interface Record3 {
  g: number;
  m: number;
  b: number;
  ko: number;
  sub: number;
  karar: number;
}

export interface Post {
  id: string;
  yazar: string;
  kullanici: string; // @handle
  tur: 'oyuncu' | 'dovuscu' | 'medya' | 'taraftar' | 'hikaye' | 'organizasyon';
  metin: string;
  hafta: number;
  begeni: number;
  renk?: string;
  hedefId?: string; // ilgili dövüşçü (yanıt verilebilir)
  yanitlandi?: boolean;
  yanitlar?: { yazar: string; metin: string }[];
  /** Fotoğraflı paylaşım (gram.ts) */
  foto?: import('./gram').PhotoPost;
  /** Oyuncu beğendi (ana sayfada kalp) */
  begendin?: boolean;
}

export interface Division {
  org: OrgId;
  siklet?: WeightClass;
  sampiyon: Opponent | null; // oyuncu şampiyonsa null
  liste: Opponent[];
}

export interface Contract {
  org: OrgId;
  kalan: number;
  ucret: number;
  bonus: number;
  munhasir: boolean;
  ozel?: string;
  /** Pazarlıkla eklenen kontrat maddeleri (depth.ts) */
  maddeler?: import('./depth').MaddeId[];
}

export interface Offer extends Contract {
  id: string;
  dovus: number;
  pazarlikYapildi: boolean;
  not: string;
  /** Mevcut kontratı feshetme cezası (kabul edilince ödenir) */
  fesih?: number;
  /** Mevcut kontrata aynen devam seçeneği */
  devam?: boolean;
  /** Süren kontrat pazarlığı (contractTable.ts) */
  masa?: import('./contractTable').ContractTable;
}

export interface Injury {
  ad: string;
  hafta: number;
  stat: StatKey;
  ceza: number;
}

export interface Team {
  salon: string;
  antrenor: string;
  antrenorKalite: number; // 1-10
  salonId?: string;
  uzmanlik?: StatKey;
  menajer: string | null;
  menajerKalite: number; // 0-10
  menajerPay: number; // 0-0.2
}

// ---------- Hatıralar ----------
export type HatiraTur = 'eldiven' | 'sort' | 'foto' | 'poster' | 'cek' | 'bandaj' | 'kemer' | 'kupa' | 'madalya' | 'kartpostal' | 'aile' | 'hediye';
export interface Hatira {
  id: string;
  tur: HatiraTur;
  ad: string;
  metin: string;
  nadir: 'siradan' | 'ozel' | 'efsane';
  /** Müze (maç), tatil kartpostalı ya da aile albümü */
  kat: 'muze' | 'tatil' | 'aile' | 'genclik';
  hafta: number;
  yas: number;
}

// ---------- Dövüş gecesi ----------
export interface NightBout {
  a: string;
  b: string;
  ua: string;
  ub: string;
  siklet: WeightClass;
  kazanan: 0 | 1;
  yontem: Method;
  raunt: number;
  sure: string;
  /** Gecenin Performansı için puan */
  puan: number;
  /** Tahmin kartı bilgisi: karneler, tarzlar ve A'nın kazanma olasılığı (eski kayıtlarda yok) */
  ra?: string;
  rb?: string;
  sa?: Background;
  sb?: Background;
  pa?: number;
}
export interface FightNight {
  ad: string;
  sehir?: string;
  konum: 'acilis' | 'onEleme' | 'anaKart' | 'coMain' | 'anaMac';
  /** Oyuncudan önceki maçlar (kulis ekranında sonuçlanır) */
  once: NightBout[];
  /** Oyuncudan sonraki maçlar (maç sonu ekranında) */
  sonra: NightBout[];
  seyirci: number;
  yaris?: { aday: string; adayYontem: string; adayPuan: number; benim: number; kazandi: boolean };
  /** Oyuncunun tahminleri: maç anahtarı → seçilen köşe ve bitiriş mi */
  tahmin?: Record<string, { k: 0 | 1; bit?: boolean }>;
  tahminSonuc?: { dogru: number; yontem: number; toplam: number; para: number; kahin: boolean; /** Ödüllü reklamla ikiye katlandı */ katlandi?: boolean };
}

export interface FightHistory {
  rakip: string;
  rakipId?: string;
  rakipLakap?: string;
  org: OrgId;
  sonuc: 'G' | 'M' | 'B';
  yontem: string;
  raunt: number;
  yas: number;
  /** Maçın şehri (worldMap.ts) */
  sehir?: string;
}

// ---------- Kamp ----------
export type PlanKey = 'ayakta' | 'gures' | 'yer' | 'tempo' | 'kontra' | 'govde' | 'kafes' | 'bacak' | 'blitz' | 'puan' | 'gnp';
export type Intensity = 'dusuk' | 'orta' | 'yuksek';
export type WeightCut = 'kademeli' | 'normal' | 'sert';
export type PressChoice = 'saygili' | 'trash' | 'sessiz';

export interface CampState {
  /** Bu kampta ritüel bozuldu (ritual.ts) */
  rituelBozuk?: boolean;
  /** Telefon: kamp gecesi partiye gidildi, izlenen rakip klipleri, maç gecesi kilit ekranı okundu (phone.ts) */
  gecePartisi?: boolean;
  klip?: number;
  klipHafta?: number;
  kilitOkundu?: boolean;
  /** Kilo kesimi baskısından gelen ek kesik riski (weightCut.ts) */
  kesikEk?: number;
  /** Bu kampta ekip yemeği verildi (teamChem.ts) */
  ekipYemegi?: boolean;
  /** Bu haftanın sponsorlu kamp paylaşımı (sponsorPlacement.ts) */
  sponsorPaylasim?: { hafta: number; marka: string };
  /** İzlenen rakip story'leri (rivalStories.ts) */
  storyIzlenen?: import('./rivalStories').StoryKind[];
  /** Kampa girerkenki yorgunluk (fatigue.ts) */
  yorgunBas?: number;
  /** Ödüllü detaylı keşif raporu açıldı mı */
  kesif?: boolean;
  /** Maç afişi oyun içinde paylaşıldı (bir kez) */
  afis?: boolean;
  /** Rakip kampından haber (rivalCamp.ts) */
  rakipHaber?: import('./rivalCamp').RivalNews;
  /** Kamp anı kararı ve kamp sonucuna etkisi (campMoments.ts) */
  kampAn?: import('./campMoments').CampMoment;
  anEtki?: import('./campMoments').CampEffect;
  /** Kamp seansı (mini oyun) oynandı ya da atlandı */
  seansKarar?: boolean;
  /** Basın toplantısı sahnesi (pressConf.ts) ve iddialı söz sayısı */
  basinSahne?: import('./pressConf').PressScene;
  iddia?: number;
  /** Basında sonucu önceden söyleme (pressConf.ts) */
  tahmin?: import('./pressConf').Prediction;
  /** Efsane Yolu: tarihî basın sözü tutturuldu; viral klip (reklam) alındı */
  efsaneSoz?: boolean;
  viral?: boolean;
  step: 'basinsahne' | 'hoca' | 'planla' | 'sure' | 'takvim' | 'yer' | 'focus' | 'plan' | 'intensity' | 'kilo' | 'basin' | 'haftalik' | 'sakatlik' | 'ozet' | 'tarti' | 'yuzyuze' | 'duello' | 'kesim';
  pKilo?: number;
  oKilo?: number;
  kafesKilo?: number;
  yuzyuze?: string;
  /** Rakibin face to face'te ilk hamlesi (varsa) */
  rakipHamle?: string;
  /** Face to face sonucu: animasyon ve kimin üstün geldiği */
  yuzyuzeSonuc?: { anim: string; kazanan: 'p' | 'o' | null; baslik: string; etkiler: string[] };
  /** İki turlu face-off: ilk turun sonucu (rakip karşılık verince ikinci tur gelir) */
  yuzyuzeIlk?: { metin: string; baslik: string; kazanan: 'p' | 'o' | null; etkiler: string[]; anim: string };
  /** Face to face'te söylenenler: spiker, rakip, sen (faceTalk.ts) */
  yuzyuzeDiyalog?: import('./faceTalk').FaceLine[];
  yer?: string;
  hafta: number;
  focus?: StatKey;
  plan?: PlanKey;
  intensity?: Intensity;
  kilo?: WeightCut;
  basin?: PressChoice;
  /** Trash talk seçildiyse basın toplantısı düellosu (trashTalk.ts) */
  duello?: import('./trashTalk').Duel;
  /** Antrenman ortağıyla karar anı (kamp başına en fazla bir) */
  kankaAn?: import('./partner').PartnerMoment;
  kankaBitti?: boolean;
  /** Kamp röportajı: son cevaplanan hafta (campBiz.ts) */
  basinCevap?: { hafta: number; secim: 'a' | 'b' };
  /** Maç girişi ekranı açıldı (yüz yüze ve yürüyüş seçiminden sonra) */
  macOncesi?: boolean;
  /** Toparlanma merkezi: son kullanıldığı hafta ve yöntem sayıları (campCare.ts) */
  bakim?: { hafta: number; dinlenme: number; fizyo: number; buz: number; masaj: number };
  /** Oyun planı kurucusu: katman başına tarz ve ana katman (gameplan.ts) */
  strateji?: import('./gameplan').Strategy;
  /** Haftalık antrenman planı: 7 gün × 3 seans (weekPlan.ts) */
  haftaPlan?: (import('./weekPlan').ModuleId | null)[];
  /** Elle kilo verme (weightCut.ts) */
  kesim?: import('./weightCut').ManualCut;
  /** Kafese giriş şovu (WALKOUT_STYLES) */
  giris?: string;
  /** Büyük maç hype'ı (hype.ts) ve son katkılar; belgesel izlendi mi */
  hype?: number;
  hypeLog?: string[];
  belgesel?: boolean;
  ozet: string[];
  /** Rakip analizi: rakip son maçlarını izleyip senin silahına karşı çalıştı (scouting.ts) */
  analiz?: { silah: 'gures' | 'vurus' | 'yer'; v: number; metin: string };
  tartiMetni?: string;
  sakatlik?: Injury;
  kisaHaber?: boolean;
  planUyum?: boolean;
  mods: Partial<Stats>;
  oppMods: Partial<Stats>;
  ucretCeza: number;
  rakipCeza: boolean;
  iptal: boolean;
  /** Teklif anında maça kalan hafta */
  macHafta?: number;
  /** Kamptan önce kalan serbest hafta */
  serbest?: number;
  /** Serbest haftalarda planlanmış etkinlikler (idx: kaçıncı serbest hafta) */
  olaylar?: CalEvent[];
  takvimLog?: string[];
  takvimIdx?: number;
  /** Kampta simüle edilen hafta sayısı ve hafta hafta günlük */
  kampIdx?: number;
  haftaLog?: string[];
  /** Kamp tek ekranda planlandı: serbest haftalardan sonra doğrudan kamp haftalarına geçilir. */
  planli?: boolean;
  /** Haftalık antrenman mini oyunları: hangi kamp haftasında, hangi oyun, kaç puan (0–100) */
  idman?: { idx: number; oyun: import('./drills').DrillId; puan: number }[];
  /** Kamp sonu ekranı için yapılandırılmış özet */
  sonuc?: {
    focus?: StatKey;
    artis: number;
    yeni: number;
    puan: number;
    maliyet: number;
    saglik: number;
    saglikDelta: number;
    planUyum: boolean;
    yer: string;
    teknik: string[];
  };
}

export interface CalEvent {
  idx: number;
  id: string;
  baslik: string;
  metin: string;
  ikon: string;
  secenekler: { ad: string; aciklama: string }[];
  sonuc?: string;
}

// ---------- Dövüş ----------
export type Tactic = 'baski' | 'kontra' | 'takedown' | 'clinch' | 'mesafe';
export type CriticalKind = 'rakipSersem' | 'sarsildin' | 'subFirsat' | 'subTehlike';
export type Method = 'KO' | 'TKO' | 'SUB' | 'UD' | 'SD' | 'MD' | 'DRAW';

export interface FightMods {
  stats: Partial<Stats>;
  /** Maç gecesi sürprizi (fightTwist.ts) */
  olay?: import('./fightTwist').Twist;
  /** Maça etki eden kararların özeti (fightNotes.ts) */
  notlar?: import('./fightNotes').FightNote[];
  /** Maçın hakem profili (refProfile.ts) */
  hakem?: 'erken' | 'birak' | 'kaldir';
  /** Kesik açılma riski çarpanı (kampta açılan kaş, sert kilo kesimi) */
  kesikRisk?: number;
  plan: PlanKey;
  planUyum: boolean;
  /** Oyun planının destek katmanları (yarı etki) */
  plan2?: PlanKey[];
  oppStats: Partial<Stats>;
  cutman?: number;
  teknik?: Record<string, number>;
  /** İmza hareketi: anlatımda kendi adıyla geçer */
  imza?: { id: string; ad: string };
  /** Dövüş kimliğinin küçük avantajı (identity.ts) */
  kimlik?: import('./identity').KimlikId;
  /** Zorluk: rakibin tekrar eden taktiği okuma çarpanı (Kabus) */
  okunma?: number;
  /** Dövüş sporları ligi kuralı (sportLeague.ts); yoksa MMA */
  kural?: import('./sportRules').Sport;
  /** Boks Modu kariyer maçı: kural boks ama lig maçı değil (kariyer karnesi, kariyer sahnesi) */
  boksKariyer?: boolean;
  /** Gençlik turnuvası adı (youth.ts): yayın bandında lig adı yerine */
  ligAd?: string;
  /** Gençlik Yolu: 0 (12 yaş) … 1 (18 yaş); figür küçük ve ince çizilir */
  genc?: number;
  /** Fizik ve duruş (tape.ts): uzanma farkı (cm), duruş avantajı, rakibin hedeflediği eski sakatlık */
  fizik?: import('./tape').Fizik;
}

export interface FightResult {
  kazanan: 'p' | 'o' | 'berabere';
  yontem: Method;
  raunt: number;
  sure: string;
  aciklama: string;
  kartlar?: string;
  sakatlik?: boolean;
  teknik?: string;
}

export interface FightSnap {
  i: number; // bu fotoğraf log'un kaçıncı satırına kadar geçerli
  pP: number;
  oP: number;
  pH: number;
  oH: number;
  pK: number;
  oK: number;
  dk: number;
  /** Salonun sesi */
  sl?: number;
}

export interface FightMoment {
  r: number;
  ikon: string;
  metin: string;
  /** Önem puanı: bitiriş 10, yere gönderme 6… */
  puan: number;
  /** Oyuncu lehine mi */
  biz: boolean;
}

export interface Bolge {
  govde: number;
  bacak: number;
}

export interface FightState {
  opp: Opponent;
  pStats: Stats;
  pAd: string;
  oAd: string;
  koseAdi: string;
  maxRaunt: number;
  raunt: number;
  vurusSira: number; // raunt içindeki an
  pHasar: number;
  oHasar: number;
  pKondisyon: number;
  /** Canlı modda oyuncunun kaçırdığı kilit sayısı (raundlar arası taşınır) */
  pSubFail?: number;
  oKondisyon: number;
  pPuan: number;
  oPuan: number;
  rauntFarklari: number[];
  /** Raunt raunt knockdown sayıları [oyuncu, rakip] (canlı maç; boks ve Muay Thai'de 10-8) */
  rauntKd?: [number, number][];
  pKnockdown: number;
  oKnockdown: number;
  taktik: Tactic | null;
  rakipTaktik: Tactic | null;
  rakipTaktikGecmisi: Tactic[];
  /** Oyuncunun raunt raunt taktikleri; tekrar eden taktik rakip tarafından okunur. */
  oyuncuTaktikGecmisi?: Tactic[];
  /** Bu raunt için okunma cezası (0 = yok). */
  okunma?: number;
  /** Oyuncunun bu maçtaki takedown denemesi (arttıkça rakip çözer). */
  tdDeneme?: number;
  taktikBasari: Partial<Record<Tactic, number>>;
  log: string[];
  /** Maçın öne çıkan anları (bütün rauntlar; maç sonu "en iyi 3 an") */
  oneCikan?: FightMoment[];
  kritik: CriticalKind | null;
  kritikMetni: string;
  subAdi: string;
  kose: string | null;
  /** canli: raunt gerçek zamanlı oynanıyor (liveFight.ts) */
  durum: 'taktik' | 'canli' | 'kritik' | 'karar' | 'rauntSonu' | 'bitti';
  /** Maç akarken çıkan karar anı */
  karar?: { tip: string; metin: string; secenekler: { ad: string; aciklama: string }[] } | null;
  /** Karar anından gelen geçici üstünlük (sonraki birkaç an) */
  anlik?: { v: number; kalan: number };
  kararSayac?: number;
  sov?: number;
  /** Rakip köşesinden duyulan taktik (karar anı) */
  duyulan?: Tactic;
  /** Her andan sonraki durum fotoğrafı: ekran, akışın gösterildiği noktaya kadar olan durumu çizer (sonucu önceden göstermez). */
  anlar?: FightSnap[];
  kesik: boolean;
  /** Salonun sesi 0-100 (sessiz … ayakta); aktif dövüşçüyü coşturur, ıslıkta kaçanı jüri cezalandırır */
  salon?: number;
  /** Salonun son bildirilen hali: 1 ayakta, -1 ıslık, 0 normal (tekrarlı anlatımı önler) */
  salonDurum?: -1 | 0 | 1;
  /** Son 30 saniye kararının sorulduğu raunt */
  sonSaniye?: number;
  /** Sarsılma rauntun son saniyelerinde: gong yakın */
  gongYakin?: boolean;
  /** Rakibin eski sakatlığı hedeflediği anlatıldı (tape.ts) */
  izHedef?: boolean;
  /** Maç içinde duruş değiştirildi */
  durusDegisti?: boolean;
  /** Bölgesel hasar: gövde ve bacak (baş hasarı pHasar/oHasar) */
  pBolge?: Bolge;
  oBolge?: Bolge;
  oKesik?: boolean;
  /** Raunt arası köşe anı: nefes alınan raunt ve kesik bakımı (bir sonraki doktor kontrolünde risk yarıya iner) */
  nefesRaunt?: number;
  nefesQ?: number;
  kesikRaunt?: number;
  kesikBakim?: boolean;
  /** Köşe molası (son raunt öncesi, reklamla): kondisyon tazelendi */
  koseMolasi?: boolean;
  /** Boks: köşe talimatının verildiği raunt ve seçilen talimat (boxCorner.ts) */
  koseTalimat?: { raunt: number; id: string };
  /** Boks: ödüllü usta cutman bu maçta kullanıldı mı */
  ustaCutman?: boolean;
  yerde?: boolean;
  /** Oyuncunun bitirişte kullandığı teknik */
  pTeknik?: string;
  ozelKullanildi?: boolean;
  sonuc?: FightResult;
  mods: FightMods;
  unvanMaci: boolean;
  anaMac: boolean;
}

// ---------- Olaylar ----------
export interface GameEventState {
  id: string;
  baslik: string;
  metin: string;
  secenekler: string[];
  params: Record<string, string | number>;
  sonuc?: string;
}

export interface PostFight {
  /** Ödüllü sponsor reklam çekiminden kazanılan (bir kez) */
  reklamCekimi?: number;
  /** Ödüllü galibiyet priminden kazanılan (yalnızca galibiyette, bir kez) */
  galibiyetPrimi?: number;
  /** Ödüllü "takipçiyi ikiye katla" ile gelen ek takipçi (bir kez) */
  takipciKat?: number;
  satirlar: string[];
  roportajSecenekleri: string[];
  roportaj?: { id: string; text: string }[];
  ctx?: InterviewCtx;
  dwcsIkna?: boolean;
  roportajSonucu?: string;
  kazandi: boolean;
  berabere: boolean;
  /** Maç sonu ekranı için yapılandırılmış özet */
  ozet?: {
    yontem: string;
    kod: string;
    raunt: number;
    sure: string;
    kartlar?: string;
    org: OrgId;
    rakip: string;
    rakipLakap: string;
    rakipUyruk: string;
    rakipRekor: string;
    rekor: string;
    amator: boolean;
    kazanc: number;
    populerlik: number;
    popDelta: number;
    puan: number;
    saglik: number;
    hasar: number;
    bonus: number;
    nc: boolean;
    unvan: boolean;
    teknik?: string;
    teknikNot?: string;
    takipci?: number;
    takipciDelta?: number;
    /** Maçın en iyi 3 anı */
    anlar?: FightMoment[];
  };
}

export type Phase =
  | 'hub'
  | 'event'
  | 'rakipSecimi'
  | 'kamp'
  | 'dovus'
  | 'dovusSonrasi'
  | 'teklifler'
  | 'magaza'
  | 'takim'
  | 'kumarhane'
  | 'sosyal'
  | 'kutlama'
  | 'gece'
  | 'basarimlar'
  | 'salon'
  | 'antrenor'
  | 'album'
  | 'podcast'
  | 'odul'
  | 'marka'
  | 'boks'
  | 'yayin'
  | 'stil'
  | 'harita'
  | 'kafesEvi'
  | 'sporLig'
  | 'genclik'
  | 'kulup'
  | 'emeklilik'
  | 'evim'
  | 'muze'
  | 'pasaport'
  | 'luks'
  | 'tatil'
  | 'vucut'
  | 'belgesel'
  | 'lig'
  | 'memleket';

export interface Istat {
  enIyiSeri: number;
  r1: number;
  bonus: number;
  unvanMaci: number;
  donus: number;
  kdKalk: number;
  surpriz: number;
  sampiyonYen: number;
  sonNefes: number;
  maraton: number;
  temiz: number;
  inat: number;
  bitirisSeri: number;
  enIyiBitirisSeri: number;
  tatil: number;
  gonderi: number;
  eslesme: number;
  sevgili: number;
  maxPara: number;
  sikletler: string[];
  yenilmezZirve?: number;
  rovans?: number;
  /** 80+ puanlı antrenman oyunu ve kazanılan basın düellosu sayısı (haftalık etkinlik) */
  idmanIyi: number;
  duelloG: number;
}

export interface P4PEntry {
  kadin?: boolean;
  id: string;
  ad: string;
  soyad: string;
  lakap: string;
  uyruk: string;
  siklet: WeightClass;
  rekor: { g: number; m: number; b: number };
  puan: number;
  sampiyon: boolean;
}

export interface GameState {
  v: 1;
  phase: Phase;
  fighter: Fighter;
  rekor: Record3;
  amator: Record3;
  gecmis: FightHistory[];
  stage: Stage;
  contract: Contract | null;
  para: number;
  puan: number;
  envanter: string[];
  /** Geniş mağaza kataloğu sayaçları (catalog.ts) */
  katalog?: import('./catalog').CatState;
  isletmeler?: { id: string; seviye: number }[];
  /** İşletme gelirinin ödüllü reklamla ikiye katlandığı kampanya: bitiş haftası ve başlangıç haftası */
  isKatla?: { bitis: number; son: number };
  yatirimlar?: { id: string; deger: number; anapara: number }[];
  /** Piyasa: her yatırım aracının haftalık fiyat geçmişi (100'den başlar, son 26 hafta), son piyasa haberi ve bir sonraki haftanın beklenen olayı */
  piyasa?: { fiyat: Record<string, number[]>; haber?: { id: string; metin: string; hafta: number }; sonraki?: { id: string; etki: number } };
  kemerler?: Belt[];
  /** UCC eleme maçını kazandı: sıradaki maç kemer maçı */
  eleme?: boolean;
  basarimlar?: string[];
  ufcKademe?: number;
  sponsorlar?: SponsorDeal[];
  /** Sezon sonu seçilen hedef (awards.ts) */
  sezonHedefi?: { yil: number; plan: import('./awards').SeasonPlan };
  /** Antrenman tesisi kademesi 0-3 (campBiz.ts) */
  tesis?: number;
  /** İtibar: -100 kötü adam … +100 kahraman (campBiz.ts) */
  itibar?: number;
  sponsorTeklif?: SponsorDeal[];
  doping?: { kalan: number };
  dopingSayisi?: number;
  ceza?: { bitis: number; sebep: string };
  kadro?: { rol: string; seviye: number; ad: string; basla?: number }[];
  /** Kemerin kaybedildiği hafta (turningPoint.ts) */
  kemerKaybi?: number;
  /** Bekleyen kariyer dönüm noktası kararı */
  donum?: { tur: import('./turningPoint').TurnKind; hafta: number };
  hayvanlar?: Pet[];
  gece?: { risk: number; ziyaret: number };
  hastalik?: { ad: string; hafta: number; tedaviBitis?: number };
  iliski?: { id: string; ad: string; meslek: string; emoji: string; durum: 'sevgili' | 'evli'; hafta: number };
  /** Çocuklar (family.ts) */
  cocuklar?: import('./family').Child[];
  /** Haftanın kaydırma destesi (Tinder) */
  adaylar?: { hafta: number; list: Candidate[]; super?: boolean };
  /** Sağa kaydırılıp eşleşilen kişiler */
  eslesmeler?: Candidate[];
  istat?: Istat;
  /** Sınırsız şöhret göstergesi (sosyal medya takipçisi) */
  takipci?: number;
  /** UCC Pound for Pound listesi (oyuncu hariç) ve oyuncunun son sırası */
  p4p?: { liste: P4PEntry[]; sira: number | null };
  /** Bitiriş teknikleri: seviye (0-5) ve ustalık */
  teknik?: Record<string, { sv: number; xp: number }>;
  /** Onur Listesi'ne (Hall of Fame) seçilme */
  hof?: { hafta: number; yas: number; skor: number; goruldu?: boolean };
  patron?: Partial<Record<OrgId, number>>;
  kutlama?: { tur: 'kemer' | 'cift' | 'savunma'; org: OrgId; siklet: WeightClass; sayi?: number };
  kumar?: { oynanan: number; net: number; sonHafta?: number; uyari?: string };
  sosyal?: Post[];
  /** Fotoğraf paylaşımları ve profil ızgarası (gram.ts) */
  foto?: import('./gram').PhotoState;
  /** Son maçın haftası */
  sonMacHafta?: number;
  /** Gündem / ses getirme 0-100 (buzz.ts): kemer maçı için organizasyonun beklediği konuşulma düzeyi */
  ses?: number;
  /** Gündem yetmediği için kemer maçı kaç kez verilmedi (buzz.ts) */
  sesRet?: number;
  /** Haftalık MMA gündemi (worldNews.ts) */
  gundem?: { hafta: number; satirlar: import('./worldNews').Headline[] };
  /** Kamp rehberi görüldü (CampGuide.tsx) */
  kampRehber?: boolean;
  /** Yeraltı dövüşü daveti (underground.ts) */
  yeralti?: { hafta: number; odul: number; yer: string; rakip: string; guc: number };
  /** Karaborsa teklifi ve nadir eşyalar (blackMarket.ts) */
  karaborsa?: { id: string; hafta: number; fiyat: number };
  nadir?: { id: string; sahte: boolean }[];
  /** Kişisel ritüel (ritual.ts) */
  rituel?: import('./ritual').RitualId;
  /** Matchmaker ilişkisi 0-100 (matchmakerRel.ts) */
  matchmaker?: number;
  /** Geçici kemer krizi (beltCrisis.ts) */
  gecici?: { hafta: number };
  /** Organizasyonun sıklet sıralaması (oyuncu hariç). */
  bolum: Division | null;
  /** Röportajda meydan okunan dövüşçünün id'si */
  cagri: string | null;
  populerlik: number;
  rank: number | null;
  sampiyon: boolean;
  savunma: number;
  unvanlar: string[];
  /** Görülen öğretici ipuçları. Tanımsızsa (eski kayıt) ipucu gösterilmez. */
  ipuclari?: string[];
  /** Nesil modu: kaçıncı nesil (1 = ilk dövüşçü) ve önceki nesillerin özeti. */
  nesil?: number;
  /** Ezeli rakip (kariyer boyunca peşini bırakmayan dövüşçü). */
  ezeli?: import('./nemesis').Nemesis;
  /** UCC yolunda geçilen basamaklar (büyük organizasyon). */
  uccYolu?: string[];
  /** Süren kariyer hikâyesi ve bitenler (stories.ts). */
  hikaye?: { id: string; adim: number; zaman: number; veri: Record<string, string | number> } | null;
  hikayeler?: string[];
  /** Müze hatıraları, tatil kartpostalları ve aile fotoğrafları (memories.ts) */
  hatiralar?: Hatira[];
  /** Pasaport damgaları: şehir (ya da tatil_*) → ilk ziyaret */
  damgalar?: Record<string, { hafta: number; sonuc?: 'G' | 'M' | 'B'; tatil?: boolean }>;
  /** Lüks koleksiyon (luxury.ts): alış fiyatı ve haftası */
  luks?: { id: string; alis: number; hafta: number }[];
  /** Ödülü alınmış albüm setleri */
  albumSet?: string[];
  /** Görülmüş aile anları (family.ts) */
  aileAn?: string[];
  /** Kontrat bitmeden gelen son erken teklif (maç sayısı) */
  erkenTeklif?: number;
  /** DWCS'yi kazandı ama Dean ikna olmadı: büyük organizasyondaki bir sonraki galibiyet UCC kontratını getirir. */
  dwcsSoz?: boolean;
  /** Eski rakiplerin kariyerleri (worldLife.ts) */
  dunya?: Record<string, import('./worldLife').WorldEntry>;
  /** Antrenörle bağ (coachBond.ts) */
  hoca?: import('./coachBond').CoachBond;
  /** Medya projeleri (media.ts) */
  medya?: import('./media').MediaWork[];
  medyaSon?: number;
  /** Sonraki kampta gelişim cezası (medya yorgunluğu) */
  medyaYorgun?: number;
  /** Haftalık rutin ve kronik izler (body.ts) */
  rutin?: import('./body').Rutin;
  izler?: import('./body').Iz[];
  /** Kendi organizasyonun (promoter.ts) */
  lig?: import('./promoter').Lig;
  /** Kariyer dönemleri (eras.ts) */
  donemler?: import('./eras').Era[];
  donemSon?: number;
  boksKapi?: boolean;
  /** Okunan taraftar mektupları (letters.ts) */
  mektuplar?: string[];
  /** Memleket kartı (homeland.ts) */
  memleketKart?: import('./homeland').Homeland;
  /** Oyun salonu rekorları (arcade.ts) */
  oyunSalonu?: import('./arcade').ArcadeState;
  /** Hikâye bölümlerinde yapılan seçimler (profilde günlük olarak) */
  hikayeKayit?: Record<string, { bolumler: { baslik: string; secim: string; sonuc: string }[]; bitti?: boolean }>;
  hikayeSon?: number;
  hanedan?: import('./dynasty').Ancestor[];
  /** Son kampta seçilenler (bir sonraki kamp planının varsayılanı) */
  sonKamp?: { hafta: number; yer: string; focus: StatKey; intensity: Intensity; kilo: WeightCut; basin?: PressChoice };
  /** Kendi salonun (academy.ts) */
  salon?: import('./academy').Gym;
  /** Kariyer hedefleri (goals.ts): kısa/orta/uzun vadeli üç hedef ve tamamlanan sayısı */
  hedefler?: { list: import('./goals').Goal[]; tamam: number };
  /** Haftalık etkinlik (weeklyEvent.ts) ve kazanılan koleksiyon rozetleri ("tema:hafta") */
  etkinlik?: import('./weeklyEvent').WeeklyEvent;
  rozetler?: string[];
  /** Süren sosyal medya krizi (crisis.ts) ve son krizin haftası */
  kriz?: import('./crisis').Crisis;
  krizSon?: number;
  /** Salon arkadaşı / antrenman ortağı (partner.ts) */
  kanka?: import('./partner').Partner;
  /** Dövüşçü kartı albümü ve alınan albüm ödülleri (cards.ts) */
  kartlar?: import('./cards').FighterCard[];
  albumOdul?: number[];
  /** Podcast daveti (podcast.ts) ve son katılınan podcastin dövüş sayısı */
  podcast?: import('./podcast').Podcast;
  podcastSon?: number;
  /** Grand Prix turnuvası, daveti ve son katılım (grandPrix.ts) */
  gp?: import('./grandPrix').GrandPrix;
  gpDavet?: { dovus: number; odul: number };
  gpSon?: number;
  /** Yükseliş Grand Prix'i daveti geldi (kariyerde bir kez) */
  gpTeklif?: boolean;
  /** Son hayran buluşmasının dövüş sayısı (fanMeet.ts) */
  bulusmaSon?: number;
  /** Son memleket maçının dövüş sayısı */
  memleketSon?: number;
  /** Kendi markan (merch.ts) */
  marka?: import('./merch').MerchBrand;
  /** Özel gün etkinliği ve kazanılan etkinlik kozmetikleri (specialEvent.ts) */
  ozelEtkinlik?: import('./specialEvent').SpecialEvent;
  ozelKozmetik?: string[];
  /** Alınan perkler (perks.ts) */
  perkler?: string[];
  /** İmza hareketi (signature.ts) */
  imza?: import('./signature').Signature;
  /** Ders alınan efsane ustalar ve son dersin dövüş sayısı (legends.ts) */
  ustalar?: string[];
  ustaSon?: number;
  /** Dövüşülen şehirler: id → maç sayısı */
  sehirler?: Record<string, number>;
  /** Beyin hasarı 0-100 (brain.ts) */
  beyin?: number;
  /** Kafa sparringini bıraktı: hasar %25 az birikir */
  beyinKoruma?: boolean;
  /** Okunmuş doktor raporu eşikleri */
  beyinEsik?: number[];
  /** Bekleyen doktor raporu eşiği */
  beyinUyari?: 30 | 55 | 75 | 90;
  /** Doktor tavsiyesiyle emekli oldu */
  beyinEmekli?: boolean;
  /** Editörde istatistikleri düzenlendi: başarımlar ve oynayarak açılan ödüller kapanır */
  editlendi?: boolean;
  /** Emeklilikten dönüş (comeback.ts): kaç yıl sonra, döndüğü andaki dövüş sayısı, dönüş maçı sonucu */
  geriDonus?: { yil: number; dovus: number; sonuc?: 'G' | 'M' };
  /** Taraftar kulübü (fanClub.ts) */
  kulup?: import('./fanClub').FanClub;
  /** İlk 10 dakika (onboarding.ts): görülen yeni özellikler, duyurulanlar, alınan ilk adım ödülleri, harcanan gelişim puanı */
  acilanlar?: string[];
  /** Kariyerdeki en yüksek ortalama güç: rakipler buna göre seçilir, yaşlanınca rakipler de zayıflamaz. */
  zirveGuc?: number;
  /** Son maçlarda hangi silaha yaslandığı (0-1); rakipler buna göre kamp yapar (scouting.ts) */
  tarz?: { gures: number; vurus: number };
  /** Zirve gücüne ulaşıldığı andaki istatistikler (Efsanelerim için) */
  zirveStats?: Stats;
  /** Son doğum gününde yaşın götürdüğü istatistikler (ödüllü reklamla "bir sezon daha zirvede" geri alınabilir) */
  yasKaybi?: { yas: number; d: Partial<Stats>; geriAlindi?: boolean };
  /** Kariyer boyunca "bir sezon daha zirvede" kullanım sayısı (en fazla 2) */
  yasKurtarma?: number;
  /** İlan edilen veda maçı (35 yaş sonrası); oynanınca emeklilik gelir. */
  veda?: import('./farewell').Farewell;
  /** Bu hafta izlenen hikâyeler (sosyal medya ana sayfası) */
  hikayeGorulen?: { hafta: number; ids: string[] };
  /** Mesaj kutusu (dm.ts) */
  dm?: import('./dm').DmState;
  /** Cebindeki telefon: model, sahip olunanlar, duvar kâğıdı (phone.ts) */
  telefon?: import('./phone').PhoneState;
  duyurulan?: string[];
  ilkAdim?: string[];
  harcanan?: number;
  /** Kafes Evi realite şovu (kafesEvi.ts) */
  kafesEvi?: import('./kafesEvi').KafesEvi;
  /** Dövüş sporları ligleri: karneler, aktif maç, davet, son maç haftası (sportLeague.ts) */
  /** Kariyerin sporu: yoksa MMA; 'boks' = Boks Modu (boxing.ts) */
  spor?: import('./boxing').Spor;
  /** Boks: tutulan dünya kemerleri, zorunlu savunma sayacı, birleştirmeler */
  ring?: import('./boxing').BoxState;
  sporlar?: Partial<Record<import('./sportRules').Sport, import('./sportLeague').SportRec>>;
  sporMac?: import('./sportLeague').SportBout;
  sporDavet?: { spor: import('./sportRules').Sport; hafta: number };
  sporSon?: number;
  /** Gençlik Yolu: süren gençlik yılları ve MMA'ya geçince kalan özet (youth.ts) */
  genclik?: import('./youth').Youth;
  gencGecmis?: { spor: import('./sportRules').Sport; rekor: { g: number; m: number }; unvanlar: import('./youth').YouthTitle[]; rakip?: { ad: string; g: number; m: number } };
  /** Alınan harita kilometre taşları (c5, k3...) */
  haritaOdul?: string[];
  /** Crossover boks maçı (crossover.ts) */
  boks?: import('./crossover').BoxFight;
  boksTeklif?: { boksor: import('./crossover').Boxer; ucret: number };
  boksYapildi?: boolean;
  /** Karara itiraz hakkı (appeal.ts) */
  itiraz?: import('./appeal').Appeal;
  /** Türkiye Kafes Ligi hikâyesi (tkl.ts) */
  tkl?: import('./tkl').TklState;
  /** Tayland: stadyum maçları (thailand.ts) */
  tayland?: import('./thailand').ThaiState;
  /** Canlı yayın (stream.ts) */
  yayin?: import('./stream').Stream;
  yayinSon?: number;
  /** Efsane Yolu hikâye modu (legendRun.ts) */
  efsane?: import('./legendRun').LegendRun;
  /** Tüm zamanlar rekorları (records.ts) ve dövüş kimliği (identity.ts) */
  rekorTablo?: import('./records').RekorTablo;
  kimlik?: import('./identity').Kimlik;
  /** Amatör Ligi (amateurLeague.ts). Eski kayıtlarda yok: eski kural geçerli */
  amLig?: import('./amateurLeague').AmatorLig;
  /** Son görülen soru/olay kimlikleri (variety.ts; tekrar önleme) */
  tekrar?: Record<string, string[]>;
  /** Antrenör Modu kariyeri (coachMode.ts) */
  antrenor?: import('./coachMode').CoachRun;
  /** Zorluk seviyesi ve meydan okuma modu (challenges.ts) */
  zorluk?: import('./challenges').Difficulty;
  meydan?: import('./challenges').Challenge;
  meydanBitti?: boolean;
  /** Zorluk kartları (modifiers.ts) */
  zorKart?: import('./modifiers').CardId[];
  /** Yeni hikâye olayları (extraEvents.ts) */
  ek?: import('./extraEvents').ExtraState;
  /** Salonlar Ligi (gymLeague.ts) */
  salonLig?: import('./gymLeague').SalonLig;
  /** Yıl sonu ödülleri (awards.ts): son işlenen yıl, süren tören, kazanılan ödüller */
  odulYil?: number;
  /** Tedavi kararı bekleyen ciddi sakatlık (treatment.ts) */
  tedavi?: Injury;
  odulToren?: import('./awards').AwardShow;
  oduller?: { kat: import('./awards').AwardCat; yas: number; yil?: number; not?: string; para?: number }[];
  /** Ödüllü reklam teklifleri: alındıkları dövüş sayısı (her dövüş arasında birer kez). */
  odul?: { sakatlikMac?: number; profilHafta?: number };
  /** Yorgunluk 0-100 (fatigue.ts): maçlardan sonra birikir, kamp gelişimini biraz düşürür */
  yorgunluk?: number;
  /** Bu maçtan sonra kullanılan toparlanma hizmetleri ve reklam */
  toparlanma?: { mac?: number; kullanilan?: import('./fatigue').Recovery[]; reklamMac?: number };
  saglik: number;
  sakatliklar: Injury[];
  takim: Team;
  rakipler: Opponent[]; // kalıcı rakipler
  hafta: number;
  seri: number; // + galibiyet serisi, - mağlubiyet serisi
  orgMaglubiyet: number;
  reddedilen: number;
  /** Bir önceki teklifteki rakipler: aynı isimler üst üste gösterilmesin */
  sonTeklif?: string[];
  motivasyon: number; // -2..+2, bir sonraki kampı etkiler
  /** Kariyer derinliği: neden, menajer, hocalar, sadakat, hayranlar, basın, analiz (depth.ts) */
  derin?: import('./depth').DerinState;
  /** Ülkeler Kupası (nations.ts) */
  uluslar?: import('./nations').NationsState;
  /** Tekniklerin son kullanıldığı/çalışıldığı dövüş sayısı (kas hafızası) */
  teknikSon?: Record<string, number>;
  trashTalk: boolean;
  kisaHaber: boolean;
  haberler: string[];
  pending: {
    secenekler?: Opponent[];
    dayatma?: boolean;
    rakip?: Opponent;
    kamp?: CampState;
    dovus?: FightState;
    sonrasi?: PostFight;
    teklifler?: Offer[];
    teklifMetni?: string;
    olay?: GameEventState;
    sonrakiFaz?: Phase;
    /** Sosyal medyadan çıkınca dönülecek ekran (kamp sırasında açıldıysa) */
    sosyalGeri?: Phase;
    /** Kariyer maçının dövüş gecesi (fightNight.ts) */
    gece?: FightNight;
  };
}
