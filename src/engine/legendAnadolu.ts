// Anadolu Efsaneleri paketi: tamamen kurgusal dört Türk efsanesi (gerçek kişilere dayanmaz).
// Elif "Kartal" Demir (taekwondo, Ankara), Kerem "Gurbetçi" Aslan (boks, Berlin), Ömer "Fırtına" Kalkan (kyokushin, Rize),
// Deniz "Boğaz" Aydın (Brezilya jiu-jitsu, İstanbul). Başpehlivan ayrı dosyada (legendPehlivan.ts).
import { L } from '../i18n';
import { bump, count, finish, ko, nonUccBelt, pay, ufcBelts, uccWin, type Chapter, type LegendFight, type LegendRun, type Star } from './legendKit';
import { clamp } from './rng';
import type { GameState } from './types';

// ---------- Ortak hedefler ----------

const tklWins = (s: GameState) => s.gecmis.filter((h) => h.org === 'tkl' && h.sonuc === 'G').length;
const tklBelt = (s: GameState) => (s.kemerler ?? []).some((b) => b.org === 'tkl');
const late = (s: GameState) => s.stage === 'buyuk' || s.stage === 'ufc';

const noLossStar = (): Star => ({ ad: () => L("Amatörde hiç kaybetme"), kontrol: (s) => s.amator.m === 0, sonda: true });
const clauseStar = (): Star => ({ ad: () => L("Yerli yıldız maddesini imzala"), kontrol: (s) => s.tkl?.madde != null, sonda: true });
const superStar = (): Star => ({ ad: () => L("Türkiye vs Avrupa süper maçını kazan"), kontrol: (s) => !!s.tkl?.superKazandi });
const uccFirstStar = (): Star => ({ ad: () => L("UCC’de ilk maçını kazan"), kontrol: (s) => uccWin(s), sonda: true });
const titleBy = (ad: () => string, m: (f: LegendFight) => boolean): Star => ({ ad, kontrol: (_s, f) => !!f && f.won && f.unvan && m(f) });
// Sayaçlar bölüme özeldir (anahtar bölüm id'siyle başlar), bir önceki bölümün nakavtları sayılmaz.
const countStar = (id: string, ad: () => string, k: string, n: number): Star => ({ ad, kontrol: (_s, _f, r) => count(r, `${id}:${k}`) >= n });
const cleanStar = (id: string): Star => ({ ad: () => L("Bu bölümde hiç kaybetme"), kontrol: (_s, _f, r) => count(r, `${id}:m`) === 0, sonda: true });

/** Bölüm sayaçları: nakavt, submission, 1. raunt bitiriş, yenilgi. */
const tally = (id: string) => (_s: GameState, f: LegendFight, r: LegendRun) => {
  if (f.won && ko(f.yontem)) bump(r, `${id}:ko`);
  if (f.won && f.yontem === 'SUB') bump(r, `${id}:sub`);
  if (f.won && finish(f.yontem) && f.raunt === 1) bump(r, `${id}:r1`);
  if (!f.won) bump(r, `${id}:m`);
};

const tklChapter = (o: Pick<Chapter, 'id' | 'yil' | 'yer' | 'baslik' | 'giris' | 'yildizlar' | 'not' | 'basin'>): Chapter => ({
  ...o,
  hedef: () => L("Türkiye Kafes Ligi’nde 3 galibiyet al"),
  ilerleme: (s) => `${Math.min(3, tklWins(s))}/3`,
  ipucu: () => L("Profesyonele geçerken TKL teklifini seç."),
  tamam: (s) => tklWins(s) >= 3,
  atla: late,
  uccKapali: true,
  tkl: true,
  say: tally(o.id),
});

const uccChapter = (o: Pick<Chapter, 'id' | 'yil' | 'yer' | 'baslik' | 'giris' | 'yildizlar' | 'not'>): Chapter => ({
  ...o,
  hedef: () => L("UCC’ye ulaş"),
  ipucu: () => L("Büyük organizasyonda zirveye çık; Challenger Series daveti gelir."),
  tamam: (s) => s.stage === 'ufc',
  say: tally(o.id),
});

const titleChapter = (o: Pick<Chapter, 'id' | 'yil' | 'yer' | 'baslik' | 'giris' | 'yildizlar' | 'not' | 'bitir'>): Chapter => ({
  ...o,
  hedef: () => L("UCC şampiyonu ol"),
  tamam: (s) => ufcBelts(s).length > 0,
  say: tally(o.id),
});

const proChapter = (o: Pick<Chapter, 'id' | 'yil' | 'yer' | 'baslik' | 'giris' | 'yildizlar' | 'not' | 'bitir'>): Chapter => ({
  ...o,
  hedef: () => L("Profesyonel ol"),
  ipucu: () => L("Amatör maçlar kazan; teklifler kendiliğinden gelir."),
  tamam: (s) => s.stage !== 'amator',
  uccKapali: true,
});

const popUp = (s: GameState, n: number) => {
  s.populerlik = clamp(s.populerlik + n, 0, 100);
};

// ---------- Elif "Kartal" Demir ----------

export const KARTAL: Chapter[] = [
  proChapter({
    id: 'kartal_dobok',
    yil: '2016',
    yer: () => L("Ankara"),
    baslik: () => L("Beyaz Dobok"),
    giris: () => [
      L("Keçiören’de bir apartman dairesi. Babanın taksisinin arkasında büyüdün; okul çıkışı salona, salondan eve."),
      L("Taekwondo milli takımına girdin, olimpiyat elemesinde son saniyede bir puanla elendin. O gece dobokunu dolaba kaldırdın."),
      L("Bir arkadaşın seni kafes salonuna götürdü. “Tekmen burada daha çok işe yarar,” dedi. Haklıydı."),
    ],
    yildizlar: [noLossStar(), { ad: () => L("Amatörde 2 nakavt al"), kontrol: (s) => s.amator.ko >= 2, sonda: true }],
    not: () => L("Mesafe senin silahın. Oyun planında uzaktan vuruşu seç; güreşçiye yakalanma, tekmeyle uzak tut."),
    bitir: (s) => {
      popUp(s, 3);
      return [L("🦅 Dobok dolapta, eldivenler elinde. Ankara’nın ilk kadın kafes dövüşçülerinden birisin.")];
    },
  }),
  tklChapter({
    id: 'kartal_tkl',
    yil: '2018',
    yer: () => L("İstanbul"),
    baslik: () => L("Kızlar Kafese Giremez mi?"),
    giris: () => [
      L("Türkiye Kafes Ligi’nin ilk kadın kartı açılıyor. Afişte senin yüzün var, yorumlarda “kızlar kafese giremez” yazıyor."),
      L("Annen yorumları okumanı yasakladı. Sen hepsini ekran görüntüsü alıp soyunma odasının duvarına yapıştırdın."),
    ],
    yildizlar: [countStar('kartal_tkl', () => L("Bu bölümde 2 maçı nakavtla kazan"), 'ko', 2), clauseStar()],
    not: () => L("TKL’de rakiplerin seni ayakta beklemeyecek. Klinçten kaç, açıkta kafa tekmesi ara."),
    basin: () => ({
      soru: L("Yorumlarda “kızlar kafese giremez” yazıyor. Ne diyorsun?"),
      cevaplar: { mutevazi: L("“Herkes fikrini söyler. Ben işimi kafeste yaparım.”"), iddiali: L("“Yorum yazanlar gelsin, kafes kapısı açık.”"), espri: L("“Giremez mi? Ben zaten içerideyim.”") },
      tarihi: 'iddiali',
    }),
  }),
  {
    id: 'kartal_kemer',
    yil: '2020',
    yer: () => L("Prag, Çekya"),
    baslik: () => L("Avrupa’nın Tekmesi"),
    giris: () => [
      L("Hexagon MMA seni Prag’a çağırıyor. Salonda tek bir Türk bayrağı var: babanın elinde."),
      L("Avrupa şampiyonu güreşçi; seni yere indirmeye geliyor. Senin planın basit: inmeyeceksin."),
    ],
    hedef: () => L("UCC dışındaki bir organizasyonda şampiyon ol"),
    ipucu: () => L("Bölgesel ya da büyük bir organizasyonda unvan maçına ulaş."),
    tamam: (s) => nonUccBelt(s),
    atla: (s) => s.stage === 'ufc',
    uccKapali: true,
    say: tally('kartal_kemer'),
    yildizlar: [titleBy(() => L("Kemer maçını nakavtla kazan"), (f) => ko(f.yontem)), countStar('kartal_kemer', () => L("Bu bölümde bir maçı 1. rauntta bitir"), 'r1', 1)],
    not: () => L("Kamp odağını Güreş savunmasına ver; ayakta kalabildiğin sürece tekmelerin maçı bitirir."),
  },
  uccChapter({
    id: 'kartal_kapi',
    yil: '2022',
    yer: () => L("Abu Dabi"),
    baslik: () => L("Kapı Aralanıyor"),
    giris: () => [
      L("UCC’nin sinek sıkletinde hiç Türk kadın yok. Menajerin: “İlk sen olacaksın.”"),
      L("Baban taksiyi sattı, Abu Dabi biletini aldı. “Kartal uçarken yerde durulmaz,” dedi."),
    ],
    yildizlar: [countStar('kartal_kapi', () => L("Bu bölümde 2 maçı nakavtla kazan"), 'ko', 2), cleanStar('kartal_kapi')],
    not: () => L("Büyük organizasyonda rakipler daha akıllı. Hızını kullan, her rauntta en az bir kafa tekmesi dene."),
  }),
  titleChapter({
    id: 'kartal_altin',
    yil: '2024',
    yer: () => L("Las Vegas, ABD"),
    baslik: () => L("Kartalın Yuvası"),
    giris: () => [
      L("Ankara’daki apartmanın balkonunda bayrak asılı. Mahalle maçı dev ekranda izleyecek."),
      L("Olimpiyatta bir puanla kaçırdığın şeyi bu gece kafeste alacaksın."),
    ],
    yildizlar: [uccFirstStar(), titleBy(() => L("Kemer maçını nakavtla kazan"), (f) => ko(f.yontem))],
    not: () => L("Unvan maçında ilk raunt mesafe ölç, ikinci rauntta kafa tekmesine git."),
    bitir: (s) => [pay(s, 200_000, L("Şampiyonluk PPV payı")), L("🦅 UCC’nin ilk Türk kadın şampiyonu. Keçiören’de korna sesleri sabaha kadar sürdü.")],
  }),
];

// ---------- Kerem "Gurbetçi" Aslan ----------

export const GURBETCI: Chapter[] = [
  proChapter({
    id: 'gurbet_kreuzberg',
    yil: '2014',
    yer: () => L("Berlin, Almanya"),
    baslik: () => L("Kreuzberg Ringi"),
    giris: () => [
      L("Deden 1970’lerde Berlin’e gelmiş, fabrikada çalışmış. Baban döner dükkânı açmış. Sen dükkânın arkasındaki boks salonunda büyüdün."),
      L("Okulda “Türk”, Türkiye’de tatilde “Almancı”. Ring tek yer ki orada kimse sana ne olduğunu sormuyor."),
    ],
    yildizlar: [noLossStar(), { ad: () => L("Amatörde 3 nakavt al"), kontrol: (s) => s.amator.ko >= 3, sonda: true }],
    not: () => L("Ellerin hazır, ayakların değil. Oyun planında boksu seç ama güreşçiye karşı sırtını kafese ver."),
    bitir: (s) => {
      popUp(s, 3);
      return [L("🥊 Döner dükkânının camında ilk profesyonel maçının afişi asılı.")];
    },
  }),
  {
    id: 'gurbet_iki',
    yil: '2016',
    yer: () => L("Berlin, Almanya"),
    baslik: () => L("İki Bayrak"),
    giris: () => [
      L("Alman organizasyonu sana iyi para teklif ediyor, ama şartı var: Alman bayrağıyla çıkacaksın."),
      L("Baban bir şey demiyor. Deden telefonda tek cümle kuruyor: “Nereden geldiğini unutma, nerede yaşadığını da.”"),
    ],
    hedef: () => L("Profesyonelde 5 galibiyet al"),
    ilerleme: (s) => `${Math.min(5, s.rekor.g)}/5`,
    tamam: (s) => s.rekor.g >= 5,
    uccKapali: true,
    say: tally('gurbet_iki'),
    yildizlar: [{ ad: () => L("Bu galibiyetlerin en az 3’ü nakavt olsun"), kontrol: (s) => s.rekor.ko >= 3, sonda: true }, countStar('gurbet_iki', () => L("Bu bölümde bir maçı 1. rauntta bitir"), 'r1', 1)],
    not: () => L("Kombinasyon at, sonra çık. Erken nakavtlar sana Türkiye’den teklif getirir."),
  },
  {
    id: 'gurbet_donus',
    yil: '2018',
    yer: () => L("İstanbul"),
    baslik: () => L("Eve Dönüş"),
    giris: () => [
      L("Türkiye Kafes Ligi’nden teklif geldi. Para Almanya’dakinin yarısı. Sen kabul ettin."),
      L("İstanbul’da ilk maçında salon “Almancı” diye ıslıklıyor. Üçüncü rauntta aynı salon adını bağırıyor."),
    ],
    hedef: () => L("Türkiye Kafes Ligi’nde 2 galibiyet al"),
    ilerleme: (s) => `${Math.min(2, tklWins(s))}/2`,
    ipucu: () => L("Sözleşme yenilemede TKL teklifini seç."),
    tamam: (s) => tklWins(s) >= 2,
    atla: late,
    uccKapali: true,
    tkl: true,
    say: tally('gurbet_donus'),
    yildizlar: [countStar('gurbet_donus', () => L("Bir maçı 1. rauntta bitir"), 'r1', 1), superStar()],
    not: () => L("TKL şampiyonu olursan Türkiye vs Avrupa süper maçı gelir: Almanya’da büyüyen biri için en anlamlı gece."),
  },
  uccChapter({
    id: 'gurbet_dunya',
    yil: '2020',
    yer: () => L("Londra, İngiltere"),
    baslik: () => L("Köprü"),
    giris: () => [
      L("Artık hem Berlin hem İstanbul seni kendinden sayıyor. Röportajlarda iki dilde konuşuyorsun."),
      L("Ama ringden gelen biri olarak kafeste hâlâ bir açığın var: yerde."),
    ],
    yildizlar: [countStar('gurbet_dunya', () => L("Bu bölümde 2 maçı nakavtla kazan"), 'ko', 2), countStar('gurbet_dunya', () => L("Bu bölümde bir maçı 1. rauntta bitir"), 'r1', 1)],
    not: () => L("Kamp odağını Yer’e ver. Yere düşersen ayağa kalk, ayaktayken boksunla bitir."),
  }),
  titleChapter({
    id: 'gurbet_altin',
    yil: '2023',
    yer: () => L("Las Vegas, ABD"),
    baslik: () => L("İki Şehir, Bir Kemer"),
    giris: () => [
      L("Kreuzberg’deki döner dükkânında ve Kadıköy’deki kahvede aynı maç açık."),
      L("Deden artık yok. Eldiveninin içine onun fabrika kartını koydun."),
    ],
    yildizlar: [uccFirstStar(), titleBy(() => L("Kemer maçını nakavtla kazan"), (f) => ko(f.yontem))],
    not: () => L("Unvan maçında baskıyla başla; rakibi kafese daya ve kombinasyonla bitir."),
    bitir: (s) => [pay(s, 250_000, L("Şampiyonluk PPV payı")), L("🏆 Kemeri iki bayrağın arasında kaldırdın. Gurbet bitti; ikisi de evin.")],
  }),
];

// ---------- Ömer "Fırtına" Kalkan ----------

export const FIRTINA: Chapter[] = [
  proChapter({
    id: 'firtina_cay',
    yil: '2015',
    yer: () => L("Rize"),
    baslik: () => L("Çay Bahçesi"),
    giris: () => [
      L("Sabah çay toplarsın, akşam dojoya koşarsın. Karadeniz’in yağmurunda kyokushin öğrendin: korumasız, eldivensiz, inatla."),
      L("Sensei bir gün “Sen bu dağlara sığmazsın,” dedi ve seni İstanbul’daki bir kafes salonuna yolladı."),
    ],
    yildizlar: [noLossStar(), { ad: () => L("Amatörde 4 galibiyet al"), kontrol: (s) => s.amator.g >= 4, sonda: true }],
    not: () => L("Kyokushin sana dayanıklılık ve sert vuruş verdi. Oyun planında baskıyı seç, rakibi yor."),
    bitir: (s) => {
      popUp(s, 3);
      return [L("🌪️ Rize’den bir fırtına geliyor. Köyün çay ocağında maçların konuşuluyor.")];
    },
  }),
  {
    id: 'firtina_tayland',
    yil: '2017',
    yer: () => L("Bangkok, Tayland"),
    baslik: () => L("Dirsek Okulu"),
    giris: () => [
      L("Bütün birikimini bir Tayland biletine yatırdın. Kampta seni kimse tanımıyor; sabah beşte koşu, öğlen pao, akşam sparring."),
      L("Kru’n Karadeniz inadını sevdi: “Sen düşmüyorsun. Dirsek öğrenirsen kimse seni durduramaz.”"),
    ],
    hedef: () => L("Profesyonelde 4 galibiyet al"),
    ilerleme: (s) => `${Math.min(4, s.rekor.g)}/4`,
    ipucu: () => L("Kamp yerini Tayland seç: vuruşun hızlı gelişir."),
    tamam: (s) => s.rekor.g >= 4,
    uccKapali: true,
    say: tally('firtina_tayland'),
    yildizlar: [countStar('firtina_tayland', () => L("Bu bölümde 2 maçı nakavtla kazan"), 'ko', 2), cleanStar('firtina_tayland')],
    not: () => L("Tayland kampı vuruşu hızla geliştirir ama sakatlık riski yüksek; sağlığın düşükse tek kamp yap."),
  },
  {
    id: 'firtina_kemer',
    yil: '2019',
    yer: () => L("Trabzon"),
    baslik: () => L("Karadeniz Fırtınası"),
    giris: () => [
      L("Karadeniz’in ilk büyük MMA gecesi. Tribünlerde kemençe, horon, uşaklar."),
      L("Şampiyon seni “çaycı” diye küçümsüyor. Sen gülüyorsun: “Çay demlenir, beklersin. Sonra içersin.”"),
    ],
    hedef: () => L("UCC dışındaki bir organizasyonda şampiyon ol"),
    ipucu: () => L("TKL ya da başka bir bölgesel organizasyonda unvan maçına ulaş."),
    tamam: (s) => nonUccBelt(s) || tklBelt(s),
    atla: (s) => s.stage === 'ufc',
    uccKapali: true,
    say: tally('firtina_kemer'),
    yildizlar: [titleBy(() => L("Kemer maçını bitirişle kazan"), (f) => finish(f.yontem)), countStar('firtina_kemer', () => L("Bu bölümde bir maçı 1. rauntta bitir"), 'r1', 1)],
    not: () => L("Unvan maçında ilk iki raunt gövdeye vur, üçüncüde başa çık."),
  },
  uccChapter({
    id: 'firtina_dunya',
    yil: '2021',
    yer: () => L("Abu Dabi"),
    baslik: () => L("Dağdan Dünyaya"),
    giris: () => [
      L("Büyük organizasyonlar arıyor. Annen hâlâ her maçtan önce aynı şeyi soruyor: “Oğlum, yemek yedin mi?”"),
      L("Artık rakiplerin seni izleyip geliyor. Fırtına öngörülebilir olmamalı."),
    ],
    yildizlar: [countStar('firtina_dunya', () => L("Bu bölümde 2 maçı nakavtla kazan"), 'ko', 2), countStar('firtina_dunya', () => L("Bu bölümde bir maçı 1. rauntta bitir"), 'r1', 1)],
    not: () => L("Her maçta farklı bir plan dene; aynı kombinasyonu üst üste kullanma."),
  }),
  titleChapter({
    id: 'firtina_altin',
    yil: '2024',
    yer: () => L("Las Vegas, ABD"),
    baslik: () => L("Fırtına Diner mi?"),
    giris: () => [
      L("Rize’de çay bahçesinde dev perde kuruldu. Köylüler gece üçte uyanık."),
      L("Sensei’nin son mektubu cebinde: “Fırtına dinmez, yön değiştirir.”"),
    ],
    yildizlar: [uccFirstStar(), { ad: () => L("Memleketinde bir ana maç kazan"), kontrol: (s) => (s.memleketKart?.galibiyet ?? 0) >= 1, sonda: true }],
    not: () => L("Unvan maçında baskını hiç bırakma; rakibin nefesi senden önce biter."),
    bitir: (s) => [pay(s, 200_000, L("Şampiyonluk PPV payı")), L("🌪️ Kemer Rize’ye geldi. Çay bahçesinin duvarına asıldı, yanına bir de sensei’nin fotoğrafı.")],
  }),
];

// ---------- Deniz "Boğaz" Aydın ----------

export const BOGAZ: Chapter[] = [
  proChapter({
    id: 'bogaz_tatami',
    yil: '2014',
    yer: () => L("İstanbul"),
    baslik: () => L("Kadıköy Tatamisi"),
    giris: () => [
      L("Kadıköy’de bir bodrum katı salon. Türkiye’de jiu-jitsu bilen üç kişi var, biri sensin."),
      L("Herkes vuruşu izliyor. Sen rakibin boğazına yerleşip sabırla bekleyen sessiz çocuksun."),
    ],
    yildizlar: [noLossStar(), { ad: () => L("Amatörde 3 submission galibiyeti al"), kontrol: (s) => s.amator.sub >= 3, sonda: true }],
    not: () => L("Ayakta zayıfsın, yerde ustasın. Oyun planında yere çekmeyi ve submission’ı seç."),
    bitir: (s) => {
      popUp(s, 3);
      return [L("🌊 Bodrum katından kafese. Salondaki çocuklar artık senin gibi yerde oynamak istiyor.")];
    },
  }),
  tklChapter({
    id: 'bogaz_tkl',
    yil: '2016',
    yer: () => L("İstanbul"),
    baslik: () => L("Yerde Kimse Bilmez"),
    giris: () => [
      L("Türkiye Kafes Ligi’nde herkes vurucu. Seni “yerde yatan adam” diye alaya alıyorlar."),
      L("İlk maçında rakip seni yere itiyor. Gülümsüyorsun: tam istediğin yer."),
    ],
    yildizlar: [countStar('bogaz_tkl', () => L("Bu bölümde 2 submission galibiyeti al"), 'sub', 2), clauseStar()],
    not: () => L("TKL’deki vurucuların çoğu yerde çaresiz. Klinçten çek, sırtüstü bile olsan kol ara."),
    basin: () => ({
      soru: L("Rakiplerin seni “yerde yatan adam” diye çağırıyor. Cevabın?"),
      cevaplar: { mutevazi: L("“Herkesin bir oyunu var. Benimki yerde.”"), iddiali: L("“Yatıyorum, evet. Kalkan hep ben oluyorum.”"), espri: L("“Yer rahat. Onlar da denesin.”") },
      tarihi: 'espri',
    }),
  }),
  {
    id: 'bogaz_kemer',
    yil: '2018',
    yer: () => L("İzmir"),
    baslik: () => L("Boğaz Kilidi"),
    giris: () => [
      L("Ligin şampiyonu eski bir güreşçi: “Yere inersem onu ezerim,” diyor."),
      L("Hocan sana bir kâğıt uzatıyor; üzerinde tek kelime: sabır."),
    ],
    hedef: () => L("Türkiye Kafes Ligi şampiyonu ol"),
    ipucu: () => L("TKL’de sıralamada yüksel; unvan maçı kendiliğinden gelir."),
    tamam: (s) => tklBelt(s) || nonUccBelt(s),
    atla: (s) => s.stage === 'ufc',
    uccKapali: true,
    tkl: true,
    say: tally('bogaz_kemer'),
    yildizlar: [titleBy(() => L("Kemer maçını submission ile kazan"), (f) => f.yontem === 'SUB'), superStar()],
    not: () => L("Güreşçi seni yere indirecek: bırak indirsin, sonra guard’dan üçgen ara."),
  },
  uccChapter({
    id: 'bogaz_dunya',
    yil: '2020',
    yer: () => L("Rio de Janeiro, Brezilya"),
    baslik: () => L("Jiu-jitsu’nun Evinde"),
    giris: () => [
      L("Rio’da kamp: dünyanın en iyi siyah kuşakları seni her gün boğuyor. Sen her gün geri geliyorsun."),
      L("Hocaların sana bir lakap takıyor: “O Estreito”, yani Boğaz."),
    ],
    yildizlar: [countStar('bogaz_dunya', () => L("Bu bölümde 2 submission galibiyeti al"), 'sub', 2), cleanStar('bogaz_dunya')],
    not: () => L("Kamp odağını Vuruş’a ver: yere götürebilmek için önce ayakta tehdit olmalısın."),
  }),
  titleChapter({
    id: 'bogaz_altin',
    yil: '2023',
    yer: () => L("Las Vegas, ABD"),
    baslik: () => L("Boğaz Köprüsü"),
    giris: () => [
      L("Kadıköy’deki bodrum katı salon şimdi üç katlı bir akademi. Duvarda senin fotoğrafın."),
      L("Bu gece kazanırsan Türkiye’nin ilk jiu-jitsu’cu UCC şampiyonu olacaksın."),
    ],
    yildizlar: [uccFirstStar(), titleBy(() => L("Kemer maçını submission ile kazan"), (f) => f.yontem === 'SUB')],
    not: () => L("Unvan maçında ilk raunt yere götür ve pozisyon al; bitirişi acele etme."),
    bitir: (s) => [pay(s, 200_000, L("Şampiyonluk PPV payı")), L("🌊 Kemeri Kadıköy’deki akademinin duvarına astın. Çocuklar sırada bekliyor.")],
  }),
];
