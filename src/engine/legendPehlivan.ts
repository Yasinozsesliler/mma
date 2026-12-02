// Efsane Yolu: Yusuf "Başpehlivan" Yiğit (Türkiye). Tamamen kurgusal bir karakter: Edirne'de yağlı güreşte altın
// kemer kazanan bir pehlivanın kispetten kafese geçişi, Türkiye Kafes Ligi, Türkiye vs Avrupa gecesi ve UCC kemeri.
import { L } from '../i18n';
import { bump, count, finish, nonUccBelt, pay, ufcBelts, uccWin, type Chapter } from './legendKit';
import { clamp } from './rng';
import type { GameState } from './types';

const tklBelt = (s: GameState) => (s.kemerler ?? []).some((b) => b.org === 'tkl');
const tklWins = (s: GameState) => s.gecmis.filter((h) => h.org === 'tkl' && h.sonuc === 'G').length;

export const PEHLIVAN: Chapter[] = [
  {
    id: 'ermeydani',
    yil: '2014',
    yer: () => L("Edirne"),
    baslik: () => L("Er Meydanı"),
    giris: () => [
      L("Davullar, zurnalar, cazgırın sesi: “Allah’ını seven pehlivan meydana!” Sarayiçi’nde on bin kişi seni izliyor."),
      L("Babandan kalan kispet sırtında, yirmi bir yaşında başpehlivan oldun. Altın kemer köydeki evin duvarında asılı."),
      L("Ama altın kemer kira ödemiyor. Bir gece televizyonda kafes dövüşü görüyorsun. “Bu adamlar güreşi bilmiyor,” diyorsun. “Ben bilirim.”"),
    ],
    hedef: () => L("Profesyonel ol"),
    ipucu: () => L("Amatör maçlar kazan; güreşin seni taşır ama ayakta dikkatli ol."),
    tamam: (s) => s.stage !== 'amator',
    uccKapali: true,
    yildizlar: [
      { ad: () => L("Amatörde hiç kaybetme"), kontrol: (s) => s.amator.m === 0, sonda: true },
      { ad: () => L("Amatörde 4 galibiyet al"), kontrol: (s) => s.amator.g >= 4, sonda: true },
    ],
    not: () => L("Pehlivan gücün klinçte ve yere indirmede. Oyun planında güreşi ve baskıyı seç; ayakta uzun kalma, vuruşun henüz ham."),
    bitir: (s) => {
      s.populerlik = clamp(s.populerlik + 3, 0, 100);
      return [L("🤼 Kispeti çıkardın, eldivenleri taktın. Köyde herkes “Yusuf kafese girmiş!” diye konuşuyor.")];
    },
  },
  {
    id: 'kispet',
    yil: '2016',
    yer: () => L("İstanbul"),
    baslik: () => L("Kispetten Şorta"),
    giris: () => [
      L("Türkiye Kafes Ligi’nin patronu seni Edirne’den beri izliyor. “Başpehlivan kafeste,” diye afiş bastırmış bile."),
      L("Salondaki gençler sana gülüyor: “Yağlı güreşçi yumruk yer mi?” Sen cevap vermiyorsun. Onları minderde bir bir sırtüstü yatırıyorsun."),
      L("İlk hedef belli: Türkiye’nin kendi liginde adını duyurmak."),
    ],
    hedef: () => L("Türkiye Kafes Ligi’nde 3 galibiyet al"),
    ilerleme: (s) => `${Math.min(3, tklWins(s))}/3`,
    ipucu: () => L("Profesyonele geçerken TKL teklifini seç."),
    tamam: (s) => tklWins(s) >= 3,
    atla: (s) => s.stage === 'buyuk' || s.stage === 'ufc',
    uccKapali: true,
    tkl: true,
    yildizlar: [
      { ad: () => L("Yerli yıldız maddesini imzala"), kontrol: (s) => s.tkl?.madde != null, sonda: true },
      { ad: () => L("Bir maçı 1. rauntta bitir"), kontrol: (_s, _f, r) => count(r, 'r1') >= 1 },
    ],
    say: (_s, f, r) => {
      if (f.won && finish(f.yontem) && f.raunt === 1) bump(r, 'r1');
    },
    not: () => L("TKL’de rakiplerin çoğu güreşi zayıf vurucular. İlk rauntta klinçe girip yere indir, oradan bitir."),
    basin: () => ({
      soru: L("Yağlı güreşten MMA’ya geçen ilk başpehlivansın. Kafeste yağ yok, ne değişecek?"),
      cevaplar: { mutevazi: L("“Her gün öğreniyorum. Hocalarıma güveniyorum.”"), iddiali: L("“Yağlıyken tutamadıkları adamı kuruyken mi tutacaklar?”"), espri: L("“Şortu giymek kispeti çıkarmaktan kolay oldu.”") },
      tarihi: 'iddiali',
    }),
  },
  {
    id: 'tklkemer',
    yil: '2018',
    yer: () => L("Ankara"),
    baslik: () => L("Ay Yıldızlı Kemer"),
    giris: () => [
      L("Ligin şampiyonu seni “köylü güreşçi” diye küçümsüyor. Basın toplantısında masaya vuruyor."),
      L("Annen telefonda ağlıyor: “Oğlum, kemer kemerdir. Edirne’dekini de sen aldın, bunu da alırsın.”"),
      L("Bu gece ülkenin ilk yerli MMA yıldızı olabilirsin."),
    ],
    hedef: () => L("Türkiye Kafes Ligi şampiyonu ol"),
    ipucu: () => L("TKL’de sıralamada yüksel; unvan maçı kendiliğinden gelir."),
    tamam: (s) => tklBelt(s) || nonUccBelt(s),
    atla: (s) => s.stage === 'buyuk' || s.stage === 'ufc',
    uccKapali: true,
    tkl: true,
    yildizlar: [
      { ad: () => L("Kemer maçını bitirişle kazan"), kontrol: (_s, f) => !!f && f.won && f.unvan && finish(f.yontem) },
      { ad: () => L("Türkiye vs Avrupa süper maçını kazan"), kontrol: (s) => !!s.tkl?.superKazandi },
    ],
    not: () => L("Şampiyon olunca Hexagon’dan süper maç teklifi gelir: kabul et. Avrupa şampiyonu genelde vurucu; mesafeyi kapat, klinçte yıprat."),
    bitir: (s) => [pay(s, 20_000, L("Şampiyonluk primi")), L("🇹🇷 Ay yıldızlı kemer belinde. Edirne’de davullar yine çalıyor.")],
  },
  {
    id: 'dunya',
    yil: '2020',
    yer: () => L("Abu Dabi"),
    baslik: () => L("Dünya Sahnesi"),
    giris: () => [
      L("Büyük organizasyonlar arıyor. Menajerin heyecanlı: “Dünyanın en iyileriyle dövüşme zamanı.”"),
      L("Ama artık her rakibin güreş bilir. Sadece güreş yetmeyecek; ellerin de konuşmalı."),
      L("Sabah koşusu, öğle güreş, akşam boks. Hocan Hasan Dayı her gece aynı şeyi söylüyor: “Pehlivan sabreder.”"),
    ],
    hedef: () => L("UCC’ye ulaş"),
    ipucu: () => L("Büyük organizasyonda zirveye çık; Challenger Series daveti gelir."),
    tamam: (s) => s.stage === 'ufc',
    yildizlar: [
      { ad: () => L("UCC dışında ikinci bir kemer kazan"), kontrol: (s) => (s.kemerler ?? []).filter((b) => b.org !== 'ufc' && b.org !== 'amator').length >= 2, sonda: true },
      { ad: () => L("Bu bölümde 2 maçı nakavtla kazan"), kontrol: (_s, _f, r) => count(r, 'ko') >= 2 },
    ],
    say: (_s, f, r) => {
      if (f.won && (f.yontem === 'KO' || f.yontem === 'TKO')) bump(r, 'ko');
    },
    not: () => L("Kamp odağını Vuruş’a ver. Güreşçiye karşı ayakta kal, vurucuya karşı yere indir: her rakibe göre plan değiştir."),
  },
  {
    id: 'altinkemer',
    yil: '2023',
    yer: () => L("Las Vegas, ABD"),
    baslik: () => L("Altın Kemer"),
    giris: () => [
      L("Edirne’deki altın kemerin yanında bir boşluk var. Annen orayı hiç doldurmadı: “Öbürü gelecek,” dedi."),
      L("Las Vegas’ta tribünlerde ay yıldızlı bayraklar. Cazgırın sesi aklında: “Haydi pehlivan, meydan senin!”"),
      L("Kispetten kafese uzanan yolun son durağı burası."),
    ],
    hedef: () => L("UCC şampiyonu ol"),
    tamam: (s) => ufcBelts(s).length > 0,
    yildizlar: [
      { ad: () => L("UCC’de ilk maçını kazan"), kontrol: (s) => uccWin(s), sonda: true },
      { ad: () => L("Memleketinde bir ana maç kazan"), kontrol: (s) => (s.memleketKart?.galibiyet ?? 0) >= 1, sonda: true },
    ],
    not: () => L("Unvan maçında ilk iki raunt güreşle yıprat, sonra bitirişe git. Memleket maçı teklifi gelirse kabul et."),
    bitir: (s) => [pay(s, 250_000, L("Şampiyonluk PPV payı")), L("🏆 Altın kemer Edirne’deki kemerin yanına asıldı. Duvar artık tamam.")],
  },
];
