// Google Play uygulama içi ürün kimlikleri (hepsi tek seferlik, tüketilmeyen ürün). Play Console'da aynı kimliklerle oluşturulur.
// Platformdan bağımsızdır: kozmetik tanımları ve web sürümü de buradan okur.

/** Şampiyon Paketi: reklamsız oyun + ödüller reklamsız + 5 kariyer yuvası + Şampiyon çerçevesi. Önerilen 3,99 $; bütün ülkelerde aynı (mağazanın otomatik kur karşılığı) */
export const PREMIUM_SKU = 'sampiyon_paketi';
/** Yalnızca geçiş reklamlarını kaldırır (ödüllü reklamlar isteğe bağlı kalır). Artık tek başına satılmıyor (Şampiyon ve
 *  Tam Paket'e dahil); mağazada satıştan kaldırılabilir, eski alıcıların hakkı ve geri yükleme geçerli kalır. */
export const ADFREE_SKU = 'reklamsiz';
/** Kozmetik paketleri: yalnızca görünüm, oyun gücü yok. Önerilen: epik ≈ 0,99 $ – 1,49 $, efsanevi ≈ 2,49 $ */
export const COSMETIC_SKUS = ['paket_altin', 'paket_sokak', 'paket_sultan', 'paket_gece', 'paket_ejder', 'paket_buz'] as const;
export type CosmeticSku = (typeof COSMETIC_SKUS)[number];
/** Efsane Koleksiyonu: bütün kozmetik paketleri tek alımda. Önerilen ≈ 5,99 $ */
export const BUNDLE_SKU = 'paket_efsane';

/** Efsaneler Paketi: Conor dışındaki bütün Efsane Yolları hikâyeleri (ve sonra gelecek efsaneler). Önerilen ≈ 2,99 $ */
export const LEGENDS_SKU = 'efsaneler_paketi_v2';

/** TAM PAKET (eski adı Şampiyon + Koleksiyon): Şampiyon Paketi'nin her şeyi + bütün kozmetik paketleri + Antrenör ve
 *  Hakem Modu. Mağazanın ana ürünü. Önerilen 5,99 $ (bütün ülkelerde aynı): Şampiyon'dan yalnızca 2 $ fazla,
 *  parçaların toplamının (≈ 13,96 $) yarısından ucuz. Oyuncuların çoğu bunu seçsin diye. */
export const ULTIMATE_SKU = 'sampiyon_koleksiyon_v2';

/** Antrenör Modu: ayrı kariyer modu (hoca olarak oyna). Şampiyon Paketi'ne dahil değil. Önerilen ≈ 1,99 $ */
export const COACH_SKU = 'antrenor_modu';

/** Hakem Modu: ayrı mod (kafesin içindeki hakem olarak oyna). Şampiyon Paketi'ne dahil değil. Önerilen ≈ 1,99 $ */
export const REF_SKU = 'hakem_modu';

/** Menajer Modu: ayrı mod (dövüşçülerin menajeri olarak oyna). Tam Paket'e dahil. Önerilen ≈ 2,99 $ */
export const MGR_SKU = 'menajer_modu';

/** Patron Modu: ayrı mod (kendi organizasyonunu kur). Tam Paket'e dahil. Önerilen ≈ 2,99 $ */
export const PATRON_SKU = 'patron_modu';

/** Tam Paket Fırsatı: Tam Paket'in aynısı, indirimli fiyatla ayrı ürün. Yalnızca süreli pencerelerde satılır
 *  (Hoş Geldin 72 saat, ilk UCC kemerinden sonra 24 saat). Önerilen 2,99 $ (bütün ülkelerde aynı):
 *  ilk alım için 1-5 $ aralığının ortası. */
export const DEAL_SKU = 'tam_paket_firsat';

/** Şampiyon Paketi İndirimi (çıkış teklifi): Şampiyon Paketi'nin aynısı, %30 indirimli ayrı ürün. Yalnızca teklif
 *  penceresini kapatan oyuncuya, bir sonraki oturumda 24 saat ve ömür boyu bir kez sunulur (exitOffer.ts). Önerilen 2,79 $. */
export const EXIT_SKU = 'sampiyon_paketi_indirim';

/** Tam Paket'e Yükseltme: yalnızca Şampiyon Paketi sahibine sunulur, Tam Paket'in kalanını verir. Önerilen 2,99 $. */
export const UPGRADE_SKU = 'tam_paket_yukseltme';

/** Tam Paket Son Şans: Tam Paket Fırsatı penceresini almadan kapatan oyuncuya, fırsat bittikten sonraki bir oturumda
 *  ömür boyu bir kez 24 saat. Fırsattan yalnızca biraz ucuz (makul indirim): 2,49 $. Oyuncuların yarısında açık (deney). */
export const LASTCHANCE_SKU = 'tam_paket_son_sans';

/** Haftanın Vitrini: tek tek satılan, yalnız vitrinde bulunan kozmetikler (0,99 $, tek seferlik). Her hafta 4'ü vitrinde;
 *  iki grup dönüşümlü (çift/tek hafta). Tam Paket'e dahil değildir. Kozmetik tanımları: engine/cosmetics.ts (kaynak 'vitrin'). */
export const VITRIN_SKUS = ['vitrin_kobra', 'vitrin_okyanus', 'vitrin_altin', 'vitrin_derin', 'vitrin_lav', 'vitrin_panter', 'vitrin_zehir', 'vitrin_kanay'] as const;
export type VitrinSku = (typeof VITRIN_SKUS)[number];
const WEEK = 7 * 24 * 3600 * 1000;
/** Bu haftanın vitrini (pazartesi 00:00 UTC'de değişir) ve bitişi. */
export function vitrinNow(now = Date.now()): { skus: VitrinSku[]; ends: number } {
  const monday0 = Date.UTC(2026, 0, 5); // bir pazartesi
  const w = Math.floor((now - monday0) / WEEK);
  return { skus: VITRIN_SKUS.slice(w % 2 === 0 ? 0 : 4, w % 2 === 0 ? 4 : 8), ends: monday0 + (w + 1) * WEEK };
}

/** Anadolu Efsaneleri: 5 kurgusal Türk efsanesinin hikâyesi + Kırmızı-Beyaz şort, Ay Yıldız eldiveni ve çerçevesi.
 *  Yalnızca Türkiye ve gurbetçi ülkelerinde satılır (mağazada bölge seçimi: TR, DE, NL, AT, BE, AZ, CY).
 *  Tam Paket, Şampiyon Paketi ve Efsaneler Paketi'ne DAHİL DEĞİLDİR. Önerilen ≈ 2,99 $ (bütün ülkelerde aynı). */
export const ANADOLU_SKU = 'anadolu_efsaneleri';

/** İlk Kan Paketi: ilk galibiyetten sonra bir kez, 48 saat sunulan başlangıç paketi (0,99 $, her ülkede aynı).
 *  İçinde: oyun parası, İlk Kan şort ve eldiveni, nadir kart, 3 günlük Premium tadımı (yalnız %10 indirim ve 👑 ürünler). */
export const FIRSTBLOOD_SKU = 'ilk_kan_paketi';

/** Sezon Kartı: o ayın sezonunun Şampiyon sırasını açar (tek seferlik, yalnız o sezon). Sezon numarası → mağaza ürünü.
 *  Ürünü olmayan ayda Şampiyon sırası yalnızca Şampiyon Paketi ile açılır. Önerilen 2,99 $. */
export const SEASON_PASS_SKUS: Record<number, string> = { 3: 'sezon_karti_kis' };

/** An Paketleri (momentPacks.ts): kariyerin büyük anlarında 48 saat açılan tek seferlik paketler. */
export type MomentId = 'kemer' | 'buyukLig' | 'memleket' | 'milli' | 'geriDonus' | 'podcast' | 'yildonumu';
export const MOMENT_SKUS: Record<MomentId, string> = {
  kemer: 'an_ilk_kemer',
  buyukLig: 'an_buyuk_lig',
  memleket: 'an_memleket',
  milli: 'an_milli_forma',
  geriDonus: 'an_geri_donus',
  podcast: 'an_podcast_studyo',
  yildonumu: 'an_yildonumu',
};

export const ALL_SKUS: string[] = [PREMIUM_SKU, ADFREE_SKU, ...COSMETIC_SKUS, BUNDLE_SKU, LEGENDS_SKU, ANADOLU_SKU, FIRSTBLOOD_SKU, ULTIMATE_SKU, COACH_SKU, REF_SKU, MGR_SKU, PATRON_SKU, DEAL_SKU, UPGRADE_SKU, EXIT_SKU, LASTCHANCE_SKU, ...VITRIN_SKUS, ...Object.values(SEASON_PASS_SKUS), ...Object.values(MOMENT_SKUS)];

/** Arena Bileti paketleri (TÜKETİLEN ürünler: tekrar tekrar alınabilir). Mağazada "consumable" olarak tanımlanır;
 *  RevenueCat'te de tüketilen (consumable) olmalı. Ürün → bilet sayısı. Önerilen: 10 ≈ 0,99 $, 30 ≈ 1,99 $, 80 ≈ 3,99 $.
 *  ALL_SKUS'ta değildir: sahiplik (owns/grant) değil, bilet bakiyesi verir (arenaTickets.ts). */
export const TICKET_SKUS: Record<string, number> = { arena_bilet_10: 10, arena_bilet_30: 30, arena_bilet_80: 80 };
export const isTicketSku = (sku: string) => sku in TICKET_SKUS;

/** YOL Kulüp aboneliği (Google Play): tek abonelik, üç temel plan (iOS: CLUB_IOS). */
export const CLUB_SUB = 'yol_kulup';
export const CLUB_PLANS = ['yillik', 'aylik', 'haftalik'] as const;
export type ClubPlanId = (typeof CLUB_PLANS)[number];
export const CLUB_TRIAL_OFFER = 'deneme-3-gun';
/** Paket sahiplerine (Şampiyon / Tam Paket) özel: aylık planda ilk ay %50 indirim (geliştirici belirler; yalnızca paket sahipleri) */
export const CLUB_LOYAL_OFFER = 'sadik-ilk-ay';
/** Eski herkese açık ilk ay indirimi (Play'de devre dışı: indirim yalnızca paket sahiplerine) */
export const CLUB_INTRO_OFFER = 'ilk-ay-yarim';
/** App Store'da Kulüp: aynı abonelik grubunda ("YOL Kulüp") her plan ayrı ürün. Tanıtım teklifi yok (ilk ay indirimi yalnızca paket sahiplerine; iOS'ta promosyon teklifi gerekir). */
export const CLUB_IOS: Record<ClubPlanId, string> = { haftalik: 'yol_kulup_haftalik', aylik: 'yol_kulup_aylik', yillik: 'yol_kulup_yillik' };
export const CLUB_IOS_SKUS = Object.values(CLUB_IOS);
/** Kulüp aboneliğinin ürünü mü (Android tek ürün, iOS plan başına ürün) */
export const isClubSku = (sku: string) => sku === CLUB_SUB || CLUB_IOS_SKUS.includes(sku);
/** iOS ürününden plan kimliği */
export const clubPlanOfIos = (sku: string): ClubPlanId | '' => (Object.keys(CLUB_IOS) as ClubPlanId[]).find((k) => CLUB_IOS[k] === sku) ?? '';
