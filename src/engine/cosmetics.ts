// Kozmetikler: yalnızca görünüm (şort, eldiven, avatar çerçevesi, kemer kaplaması, kafese giriş müziği ve efekti). Oyun gücü vermez.
// Bir kısmı oynayarak açılır, bir kısmı paketlerle satın alınır. Açılanlar tüm kariyerlerde geçerlidir.
import { L } from '../i18n';
import type { Walkout } from '../audio/types';
import type { CosmeticSku } from '../monetization/skus';
import { ANADOLU_SKU, BUNDLE_SKU, FIRSTBLOOD_SKU, PREMIUM_SKU, ULTIMATE_SKU } from '../monetization/skus';
import type { DailyStore } from './daily';
import { nemesisBeaten } from './nemesis';
import type { GameState } from './types';
import { allSeasonCosmetics } from './season';

export type CosSlot = 'sort' | 'eldiven' | 'cerceve' | 'kemer' | 'giris' | 'efekt' | 'unvan' | 'kafes' | 'kart';
export const COS_SLOTS: CosSlot[] = ['sort', 'eldiven', 'cerceve', 'kemer', 'giris', 'efekt', 'unvan', 'kafes', 'kart'];

/** Nadirlik: dolapta çerçeve rengi ve sıralama */
export type Rarity = 'siradan' | 'nadir' | 'epik' | 'efsane';
export const RARITY: Record<Rarity, { ad: () => string; renk: string; sira: number }> = {
  siradan: { ad: () => L("Sıradan"), renk: '#9aa3b2', sira: 0 },
  nadir: { ad: () => L("Nadir"), renk: '#3aa8ff', sira: 1 },
  epik: { ad: () => L("Epik"), renk: '#b388ff', sira: 2 },
  efsane: { ad: () => L("Efsanevi"), renk: '#f2c14e', sira: 3 },
};
export type Pattern = 'alev' | 'simsek' | 'kaplan' | 'yildiz' | 'damla';
export type FxKind = 'ates' | 'duman' | 'konfeti' | 'simsek' | 'kar';

/** Açılma koşullarının okunduğu özet: bütün kariyerlerin ve günlük dövüşün en iyileri. */
export type UnlockCtx = { galibiyet: number; ko: number; sub: number; kemer: number; savunma: number; hof: boolean; nesil: number; gunlukSeri: number; intikam: boolean; ozel: string[]; kabusKemer?: number; kabusUcc?: boolean };

type Source =
  | { tur: 'hazir' }
  | { tur: 'basari'; aciklama: string; kosul: (c: UnlockCtx) => boolean }
  | { tur: 'paket'; sku: CosmeticSku }
  | { tur: 'sampiyon' }
  /** Anadolu Efsaneleri paketi (yalnızca o paketle; başka paket açmaz) */
  | { tur: 'anadolu' }
  /** İlk Kan Paketi (ilk galibiyetten sonra bir kez sunulan başlangıç paketi) */
  | { tur: 'ilkkan' }
  /** Haftanın Vitrini: tek tek satılır (skus.ts VITRIN_SKUS) */
  | { tur: 'vitrin'; sku: string }
  /** An Paketleri (momentPacks.ts): yalnızca o paketle */
  | { tur: 'an'; sku: string }
  /** Sezon Kemeri ödülü (season.ts): alınınca açılanlar listesine eklenir */
  | { tur: 'sezon'; sezon: number; basamak: number; pro: boolean }
  /** Bilet Mağazası: satın alınan ya da kazanılan bilet bakiyesiyle açılır */
  | { tur: 'bilet'; fiyat: number };

export type Cosmetic = {
  id: string;
  slot: CosSlot;
  ad: string;
  /** sort: [şort, şerit] · eldiven: [eldiven, bilek bandı?] · cerceve: [halka] · kemer: [metal açık, metal koyu, kayış, taş] · kafes: [vurgu, tel] · kart: [zemin, şerit, vurgu] */
  renk: string[];
  giris?: Walkout;
  /** Şort deseni ve rengi */
  desen?: Pattern;
  desenRenk?: string;
  /** Kafese giriş efekti */
  fx?: FxKind;
  /** Belirtilmezse kaynağa göre: hazır sıradan, başarı nadir, paket epik */
  nadir?: Rarity;
  kaynak: Source;
  /** Bölgesel paket içeriği: paket o bölgede satılmıyorsa dolapta gösterilmez */
  bolge?: 'anadolu';
};

export const rarityOf = (x: Cosmetic): Rarity => x.nadir ?? (x.kaynak.tur === 'hazir' ? 'siradan' : x.kaynak.tur === 'basari' ? 'nadir' : 'epik');

const hazir: Source = { tur: 'hazir' };
const paket = (sku: CosmeticSku): Source => ({ tur: 'paket', sku });
const basari = (aciklama: string, kosul: (c: UnlockCtx) => boolean): Source => ({ tur: 'basari', aciklama, kosul });

export const COSMETICS: Cosmetic[] = [
  // Şort
  // Haftanın Vitrini (tek tek satılır; vitrinde değilken dolapta yalnız sahibine görünür)
  { id: 'sort_vitrin_kobra', slot: 'sort', ad: L("Kobra"), renk: ['#0f3d2e', '#d9b24a'], desen: 'kaplan', desenRenk: '#d9b24a', nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_kobra' } },
  { id: 'sort_vitrin_okyanus', slot: 'sort', ad: L("Okyanus"), renk: ['#0b3a75', '#e8f4ff'], desen: 'simsek', desenRenk: '#7fd3ff', nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_okyanus' } },
  { id: 'sort_vitrin_lav', slot: 'sort', ad: L("Lav"), renk: ['#120a08', '#ff6a1a'], desen: 'alev', desenRenk: '#ff6a1a', nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_lav' } },
  { id: 'sort_vitrin_panter', slot: 'sort', ad: L("Pembe Panter"), renk: ['#d6337a', '#111111'], desen: 'kaplan', desenRenk: '#111111', nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_panter' } },
  { id: 'sort_an_kemer', slot: 'sort', ad: L("İlk Kemer"), renk: ['#1a1408', '#f2c14e'], desen: 'yildiz', desenRenk: '#f2c14e', nadir: 'efsane', kaynak: { tur: 'an', sku: 'an_ilk_kemer' } },
  { id: 'sort_an_buyuklig', slot: 'sort', ad: L("Büyük Sahne"), renk: ['#0d1b3d', '#e8eef9'], desen: 'simsek', desenRenk: '#e8eef9', nadir: 'epik', kaynak: { tur: 'an', sku: 'an_buyuk_lig' } },
  { id: 'sort_an_memleket', slot: 'sort', ad: L("Memleket"), renk: ['#b3121b', '#ffffff'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_memleket' } },
  { id: 'sort_an_milli', slot: 'sort', ad: L("Milli Forma"), renk: ['#ffffff', '#c8102e'], desen: 'yildiz', desenRenk: '#c8102e', nadir: 'epik', kaynak: { tur: 'an', sku: 'an_milli_forma' } },
  { id: 'sort_an_geridonus', slot: 'sort', ad: L("Küllerinden"), renk: ['#151515', '#ff7a1a'], desen: 'alev', desenRenk: '#ff7a1a', nadir: 'epik', kaynak: { tur: 'an', sku: 'an_geri_donus' } },
  { id: 'sort_an_podcast', slot: 'sort', ad: L("Stüdyo"), renk: ['#2b0f3d', '#c58bff'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_podcast_studyo' } },
  { id: 'sort_an_yildonumu', slot: 'sort', ad: L("1. Yıl"), renk: ['#0a2a24', '#f2c14e'], desen: 'kaplan', desenRenk: '#f2c14e', nadir: 'epik', kaynak: { tur: 'an', sku: 'an_yildonumu' } },
  { id: 'sort_ilkkan', slot: 'sort', ad: L("İlk Kan"), renk: ['#0b0b0e', '#c1121f'], desen: 'damla', desenRenk: '#c1121f', nadir: 'epik', kaynak: { tur: 'ilkkan' } },
  { id: 'sort_klasik', slot: 'sort', ad: L("Kırmızı Köşe"), renk: ['#c1121f', '#ffffff'], kaynak: hazir },
  { id: 'sort_gece', slot: 'sort', ad: L("Gece"), renk: ['#15161a', '#e63946'], kaynak: basari(L("Profesyonel kariyerde 5 galibiyet"), (c) => c.galibiyet >= 5) },
  { id: 'sort_seri', slot: 'sort', ad: L("Seri Ustası"), renk: ['#f77f00', '#15161a'], kaynak: basari(L("Günün Dövüşü'nde 7 günlük seri"), (c) => c.gunlukSeri >= 7) },
  { id: 'sort_alev', slot: 'sort', ad: L("Ateş Şortu"), renk: ['#1a0a05', '#ff7b00'], desen: 'alev', desenRenk: '#ffb703', kaynak: basari(L("Günlük hedeflerde 3 günlük seri"), (c) => c.ozel.includes('sort_alev')) },
  { id: 'sort_kaplan', slot: 'sort', ad: L("Beyaz Kaplan"), renk: ['#eeeeee', '#c1121f'], desen: 'kaplan', desenRenk: '#15161a', nadir: 'efsane', kaynak: basari(L("Onur Listesi'ne (Hall of Fame) gir"), (c) => c.hof) },
  { id: 'sort_yildirim', slot: 'sort', ad: L("Yıldırım"), renk: ['#1b1e24', '#f2c14e'], desen: 'simsek', desenRenk: '#f2c14e', nadir: 'epik', kaynak: basari(L("Profesyonel kariyerde 10 nakavt"), (c) => c.ko >= 10) },
  { id: 'sort_gece2', slot: 'sort', ad: L("Gece Yarısı"), renk: ['#2a0b4a', '#39ff14'], desen: 'yildiz', desenRenk: '#e0b0ff', kaynak: paket('paket_gece') },
  { id: 'sort_ejder', slot: 'sort', ad: L("Ejderha"), renk: ['#140404', '#ff4500'], desen: 'alev', desenRenk: '#ff7b00', nadir: 'efsane', kaynak: paket('paket_ejder') },
  { id: 'sort_buz', slot: 'sort', ad: L("Buz Kralı"), renk: ['#bfe6ff', '#1d4ed8'], desen: 'simsek', desenRenk: '#1d4ed8', nadir: 'efsane', kaynak: paket('paket_buz') },
  { id: 'sort_altin', slot: 'sort', ad: L("Altın"), renk: ['#d4a017', '#15161a'], kaynak: paket('paket_altin') },
  { id: 'sort_sokak', slot: 'sort', ad: L("Kamuflaj"), renk: ['#4b5320', '#c2b280'], kaynak: paket('paket_sokak') },
  { id: 'sort_sultan', slot: 'sort', ad: L("Sultan"), renk: ['#7b1e2b', '#f2c14e'], kaynak: paket('paket_sultan') },
  { id: 'sort_parlak', slot: 'sort', ad: L("Hologram"), renk: ['#7fdbff', '#c86bff'], desen: 'yildiz', desenRenk: '#ffffff', nadir: 'efsane', kaynak: basari(L("Kart Albümü: Parlak Kartlar setini tamamla"), (c) => c.ozel.includes('sort_parlak')) },
  { id: 'sort_kar', slot: 'sort', ad: L("Kar Beyazı"), renk: ['#f4f8ff', '#c1121f'], kaynak: basari(L("Yılbaşı Kupası etkinliği (sınırlı süre)"), (c) => c.ozel.includes('sort_kar')) },
  { id: 'sort_kral', slot: 'sort', ad: L("Yeşil Ada"), renk: ['#169b62', '#ff883e'], nadir: 'efsane', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Conor McGrath']), (c) => c.ozel.includes('sort_kral')) },
  { id: 'sort_dahi', slot: 'sort', ad: L("İskelet"), renk: ['#0b132b', '#f1faee'], desen: 'simsek', desenRenk: '#3a86ff', nadir: 'efsane', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Jonah Jonsby']), (c) => c.ozel.includes('sort_dahi')) },
  { id: 'sort_profesor', slot: 'sort', ad: L("Akçaağaç"), renk: ['#d62828', '#ffffff'], nadir: 'efsane', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Georges Saint-Pierron']), (c) => c.ozel.includes('sort_profesor')) },
  { id: 'sort_yenilmez', slot: 'sort', ad: L("Dağ Kartalı"), renk: ['#111111', '#c9a227'], desen: 'yildiz', desenRenk: '#c9a227', nadir: 'efsane', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Khabir Nurmagaliev']), (c) => c.ozel.includes('sort_yenilmez')) },
  { id: 'sort_kralice', slot: 'sort', ad: L("Kol Kilidi"), renk: ['#ff4d8d', '#111111'], nadir: 'efsane', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Rhonda Rousseau']), (c) => c.ozel.includes('sort_kralice')) },
  { id: 'sort_orumcek', slot: 'sort', ad: L("Örümcek Ağı"), renk: ['#111111', '#00a859'], desen: 'yildiz', desenRenk: '#ffd400', nadir: 'efsane', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Andre Silvano']), (c) => c.ozel.includes('sort_orumcek')) },
  { id: 'sort_imparator', slot: 'sort', ad: L("Son İmparator"), renk: ['#f4f8ff', '#c1121f'], desen: 'simsek', desenRenk: '#9ad1ff', nadir: 'efsane', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Fyodor Yemelyanov']), (c) => c.ozel.includes('sort_imparator')) },
  // Anadolu Efsaneleri (bölgesel paket)
  // Online Arena ödülleri (arenaRewards.ts verir; satılmaz, yalnızca Arena'da kazanılır)
  { id: 'sort_arena_gumus', slot: 'sort', ad: L("Arena Gümüş"), renk: ['#c9ced6', '#15161a'], desen: 'simsek', desenRenk: '#15161a', nadir: 'epik', kaynak: basari(L("Online Arena: Gümüş lige yüksel"), (c) => c.ozel.includes('sort_arena_gumus')) },
  { id: 'sort_arena_altin', slot: 'sort', ad: L("Arena Altın"), renk: ['#15161a', '#f2c14e'], desen: 'yildiz', desenRenk: '#f2c14e', nadir: 'efsane', kaynak: basari(L("Online Arena: Altın lige yüksel"), (c) => c.ozel.includes('sort_arena_altin')) },
  { id: 'sort_kirmizibeyaz', slot: 'sort', ad: L("Kırmızı-Beyaz"), renk: ['#e30a17', '#ffffff'], nadir: 'efsane', bolge: 'anadolu', kaynak: { tur: 'anadolu' } },
  { id: 'sort_sezon_kemer', slot: 'sort', ad: L("Sezon Kemeri"), renk: ['#0b0c10', '#f2c14e'], desen: 'yildiz', desenRenk: '#f2c14e', nadir: 'efsane', kaynak: basari(L("Online Arena: bir sezonu (4 hafta) zirvede bitir"), (c) => c.ozel.includes('sort_sezon_kemer')) },
  { id: 'eld_sezon', slot: 'eldiven', ad: L("Sezon Yolu"), renk: ['#7b2cbf', '#f2c14e'], nadir: 'epik', kaynak: basari(L("Online Arena: bir sezonda Sezon Yolu'nu bitir"), (c) => c.ozel.includes('eld_sezon')) },
  { id: 'eld_arena', slot: 'eldiven', ad: L("Arena Savaşçısı"), renk: ['#e63946', '#f2c14e'], nadir: 'epik', kaynak: basari(L("Online Arena: bir haftada 45 sezon puanı topla"), (c) => c.ozel.includes('eld_arena')) },
  { id: 'eld_arena_elmas', slot: 'eldiven', ad: L("Elmas Yumruk"), renk: ['#5ad1e8', '#0b1d2a'], nadir: 'efsane', kaynak: basari(L("Online Arena: Elmas lige yüksel"), (c) => c.ozel.includes('eld_arena_elmas')) },
  { id: 'cer_arena', slot: 'cerceve', ad: L("Arena"), renk: ['#e63946'], nadir: 'nadir', kaynak: basari(L("Online Arena: bir haftada 30 sezon puanı topla"), (c) => c.ozel.includes('cer_arena')) },
  { id: 'eld_ayyildiz', slot: 'eldiven', ad: L("Ay Yıldız"), renk: ['#e30a17'], nadir: 'efsane', bolge: 'anadolu', kaynak: { tur: 'anadolu' } },
  { id: 'gir_davulzurna', slot: 'giris', ad: L("Davul & Zurna"), renk: [], giris: 'davulzurna', nadir: 'efsane', bolge: 'anadolu', kaynak: { tur: 'anadolu' } },
  { id: 'cer_anadolu', slot: 'cerceve', ad: L("Anadolu"), renk: ['#e30a17'], nadir: 'efsane', bolge: 'anadolu', kaynak: { tur: 'anadolu' } },
  { id: 'sort_pehlivan', slot: 'sort', ad: L("Kispet"), renk: ['#3b2414', '#e30a17'], desen: 'yildiz', desenRenk: '#f4f1ea', nadir: 'efsane', bolge: 'anadolu', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Yusuf Yiğit']), (c) => c.ozel.includes('sort_pehlivan')) },
  { id: 'sort_kartal', slot: 'sort', ad: L("Kartal"), renk: ['#f4f4f2', '#e30a17'], desen: 'alev', desenRenk: '#e30a17', nadir: 'efsane', bolge: 'anadolu', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Elif Demir']), (c) => c.ozel.includes('sort_kartal')) },
  { id: 'sort_gurbetci', slot: 'sort', ad: L("Gurbetçi"), renk: ['#141414', '#c9a227'], desen: 'simsek', desenRenk: '#e30a17', nadir: 'efsane', bolge: 'anadolu', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Kerem Aslan']), (c) => c.ozel.includes('sort_gurbetci')) },
  { id: 'sort_firtina', slot: 'sort', ad: L("Fırtına"), renk: ['#0b6e4f', '#0a2342'], desen: 'simsek', desenRenk: '#ffffff', nadir: 'efsane', bolge: 'anadolu', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Ömer Kalkan']), (c) => c.ozel.includes('sort_firtina')) },
  { id: 'sort_bogaz', slot: 'sort', ad: L("Boğaz"), renk: ['#0a2342', '#2ec4b6'], desen: 'kaplan', desenRenk: '#2ec4b6', nadir: 'efsane', bolge: 'anadolu', kaynak: basari(L("Efsane Yolu: {0} hikâyesini tamamla", ['Deniz Aydın']), (c) => c.ozel.includes('sort_bogaz')) },
  { id: 'sort_balkabagi', slot: 'sort', ad: L("Balkabağı"), renk: ['#f77f00', '#111111'], kaynak: basari(L("Korku Gecesi etkinliği (sınırlı süre)"), (c) => c.ozel.includes('sort_balkabagi')) },
  // Eldiven
  { id: 'eld_vitrin_altin', slot: 'eldiven', ad: L("Altın Yumruk"), renk: ['#d9b24a', '#111111'], nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_altin' } },
  { id: 'eld_vitrin_derin', slot: 'eldiven', ad: L("Derin Mavi"), renk: ['#1d5fd1', '#f2f2f2'], nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_derin' } },
  { id: 'eld_vitrin_zehir', slot: 'eldiven', ad: L("Zehir"), renk: ['#6fe03a', '#111111'], nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_zehir' } },
  { id: 'eld_vitrin_kanay', slot: 'eldiven', ad: L("Kan Ay"), renk: ['#6e0d16', '#c9ced6'], nadir: 'epik', kaynak: { tur: 'vitrin', sku: 'vitrin_kanay' } },
  { id: 'eld_an_kemer', slot: 'eldiven', ad: L("İlk Kemer"), renk: ['#d9a520', '#1a1408'], nadir: 'efsane', kaynak: { tur: 'an', sku: 'an_ilk_kemer' } },
  { id: 'eld_an_buyuklig', slot: 'eldiven', ad: L("Büyük Sahne"), renk: ['#1f3f8f', '#0d1b3d'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_buyuk_lig' } },
  { id: 'eld_an_memleket', slot: 'eldiven', ad: L("Memleket"), renk: ['#d01c26', '#b3121b'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_memleket' } },
  { id: 'eld_an_milli', slot: 'eldiven', ad: L("Milli Forma"), renk: ['#c8102e', '#ffffff'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_milli_forma' } },
  { id: 'eld_an_geridonus', slot: 'eldiven', ad: L("Küllerinden"), renk: ['#ff7a1a', '#151515'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_geri_donus' } },
  { id: 'eld_an_podcast', slot: 'eldiven', ad: L("Stüdyo"), renk: ['#6a2a9a', '#2b0f3d'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_podcast_studyo' } },
  { id: 'eld_an_yildonumu', slot: 'eldiven', ad: L("1. Yıl"), renk: ['#0f5b4d', '#0a2a24'], nadir: 'epik', kaynak: { tur: 'an', sku: 'an_yildonumu' } },
  { id: 'eld_ilkkan', slot: 'eldiven', ad: L("İlk Kan"), renk: ['#8e0b14', '#0b0b0e'], nadir: 'epik', kaynak: { tur: 'ilkkan' } },
  { id: 'eld_klasik', slot: 'eldiven', ad: L("Kırmızı"), renk: ['#b8121f'], kaynak: hazir },
  { id: 'eld_siyah', slot: 'eldiven', ad: L("Siyah"), renk: ['#1b1e24'], kaynak: basari(L("İlk nakavt galibiyeti"), (c) => c.ko >= 1) },
  { id: 'eld_beyaz', slot: 'eldiven', ad: L("Beyaz"), renk: ['#e8e8e8'], kaynak: basari(L("3 submission galibiyeti"), (c) => c.sub >= 3) },
  { id: 'eld_alev', slot: 'eldiven', ad: L("Ateş Eldiveni"), renk: ['#ff5a00'], nadir: 'epik', kaynak: basari(L("Günlük hedeflerde 14 günlük seri"), (c) => c.ozel.includes('eld_alev')) },
  { id: 'eld_altin', slot: 'eldiven', ad: L("Altın"), renk: ['#f2c14e'], kaynak: paket('paket_altin') },
  { id: 'eld_neon', slot: 'eldiven', ad: L("Neon"), renk: ['#39ff14'], kaynak: paket('paket_sokak') },
  { id: 'eld_sultan', slot: 'eldiven', ad: L("Bordo"), renk: ['#7b1e2b'], kaynak: paket('paket_sultan') },
  { id: 'eld_mavi', slot: 'eldiven', ad: L("Mavi"), renk: ['#1d4ed8'], kaynak: basari(L("Profesyonel kariyerde 3 galibiyet"), (c) => c.galibiyet >= 3) },
  { id: 'eld_gece', slot: 'eldiven', ad: L("Mor Neon"), renk: ['#8b5cf6'], kaynak: paket('paket_gece') },
  { id: 'eld_ejder', slot: 'eldiven', ad: L("Ateş"), renk: ['#ff4500'], nadir: 'efsane', kaynak: paket('paket_ejder') },
  { id: 'eld_buz', slot: 'eldiven', ad: L("Buz"), renk: ['#9ad9ff'], nadir: 'efsane', kaynak: paket('paket_buz') },
  { id: 'eld_avci', slot: 'eldiven', ad: L("Şampiyon Avcısı"), renk: ['#d4a017'], nadir: 'epik', kaynak: basari(L("Kart Albümü: Şampiyon Avcısı setini tamamla"), (c) => c.ozel.includes('eld_avci')) },
  { id: 'eld_yonca', slot: 'eldiven', ad: L("Yonca"), renk: ['#169b62'], kaynak: basari(L("Dublin Gecesi etkinliği (sınırlı süre)"), (c) => c.ozel.includes('eld_yonca')) },
  { id: 'eld_karacuma', slot: 'eldiven', ad: L("Kara Altın"), renk: ['#1c1a14'], nadir: 'epik', kaynak: basari(L("Kara Cuma Gecesi etkinliği (sınırlı süre)"), (c) => c.ozel.includes('eld_karacuma')) },
  { id: 'eld_kalp', slot: 'eldiven', ad: L("Kalp"), renk: ['#ff5c8a'], kaynak: basari(L("Sevgililer Günü etkinliği (sınırlı süre)"), (c) => c.ozel.includes('eld_kalp')) },
  // Avatar çerçevesi (klasik: kemer varsa altın, yoksa kırmızı)
  { id: 'cer_klasik', slot: 'cerceve', ad: L("Klasik"), renk: [], kaynak: hazir },
  { id: 'cer_gumus', slot: 'cerceve', ad: L("Gümüş"), renk: ['#c0c7d1'], kaynak: basari(L("Profesyonel kariyerde 10 galibiyet"), (c) => c.galibiyet >= 10) },
  { id: 'cer_hanedan', slot: 'cerceve', ad: L("Hanedan"), renk: ['#2ec4b6'], kaynak: basari(L("Nesil modunda ikinci nesle geç"), (c) => c.nesil >= 2) },
  { id: 'cer_intikam', slot: 'cerceve', ad: L("İntikam"), renk: ['#b388ff'], kaynak: basari(L("Ezeli rakibinle seriyi kazan"), (c) => c.intikam) },
  { id: 'cer_alev', slot: 'cerceve', ad: L("Ateş Çerçevesi"), renk: ['#ff7b00'], kaynak: basari(L("Günlük hedeflerde 7 günlük seri"), (c) => c.ozel.includes('cer_alev')) },
  { id: 'sort_ozel', slot: 'sort', ad: L("Kendi tasarımın"), renk: ['#111111', '#f2c14e'], nadir: 'efsane', kaynak: { tur: 'sampiyon' } },
  { id: 'kem_ozel', slot: 'kemer', ad: L("Kendi kemerin"), renk: ['#fff3b0', '#c9a227', '#111111', '#e63946'], nadir: 'efsane', kaynak: { tur: 'sampiyon' } },
  { id: 'cer_sampiyon', slot: 'cerceve', ad: L("Şampiyon Paketi"), renk: ['#ffd166'], kaynak: { tur: 'sampiyon' } },
  { id: 'cer_altin', slot: 'cerceve', ad: L("Altın"), renk: ['#d4a017'], kaynak: paket('paket_altin') },
  { id: 'cer_neon', slot: 'cerceve', ad: L("Neon"), renk: ['#39ff14'], kaynak: paket('paket_sokak') },
  { id: 'cer_sultan', slot: 'cerceve', ad: L("Sultan"), renk: ['#9b2335'], kaynak: paket('paket_sultan') },
  { id: 'cer_gece', slot: 'cerceve', ad: L("Gece Yarısı"), renk: ['#b388ff'], kaynak: paket('paket_gece') },
  { id: 'cer_ejder', slot: 'cerceve', ad: L("Ejderha"), renk: ['#ff3d00'], nadir: 'efsane', kaynak: paket('paket_ejder') },
  { id: 'cer_buz', slot: 'cerceve', ad: L("Buz Kralı"), renk: ['#7fdbff'], nadir: 'efsane', kaynak: paket('paket_buz') },
  { id: 'cer_koleksiyoncu', slot: 'cerceve', ad: L("Koleksiyoncu"), renk: ['#c86bff'], nadir: 'epik', kaynak: basari(L("Kart Albümü'nde 3 set tamamla"), (c) => c.ozel.includes('cer_koleksiyoncu')) },
  { id: 'cer_alternatif', slot: 'cerceve', ad: L("Alternatif Tarih"), renk: ['#00f5d4'], nadir: 'epik', kaynak: basari(L("Bir \"Ya öyle olsaydı?\" bölümünü bitir"), (c) => c.ozel.includes('cer_alternatif')) },
  { id: 'cer_gunes', slot: 'cerceve', ad: L("Güneş"), renk: ['#ffb703'], kaynak: basari(L("Yaz Festivali etkinliği (sınırlı süre)"), (c) => c.ozel.includes('cer_gunes')) },
  // Kemer kaplaması (klasik: organizasyonun kendi renkleri)
  { id: 'kem_klasik', slot: 'kemer', ad: L("Organizasyon rengi"), renk: [], kaynak: hazir },
  { id: 'kem_beyaz', slot: 'kemer', ad: L("Beyaz Altın"), renk: ['#ffffff', '#9aa3ad', '#0b0b0c', '#7fdbff'], kaynak: basari(L("Bir kemeri 3 kez savun"), (c) => c.savunma >= 3) },
  { id: 'kem_alev', slot: 'kemer', ad: L("Ateş Kemeri"), renk: ['#ffe08a', '#e85d04', '#1a0703', '#ffb703'], nadir: 'efsane', kaynak: basari(L("Günlük hedeflerde 30 günlük seri"), (c) => c.ozel.includes('kem_alev')) },
  // Dövüş sporları lig kemerleri (sportLeague.ts kemer kazanınca verir)
  { id: 'kem_lig_boks', slot: 'kemer', ad: L("Altın Eldiven"), renk: ['#fff1b8', '#d4a017', '#1a1405', '#e63946'], nadir: 'epik', kaynak: basari(L("Altın Eldiven Boks Ligi kemerini kazan"), (c) => c.ozel.includes('kem_lig_boks')) },
  { id: 'kem_lig_muaythai', slot: 'kemer', ad: L("Sekiz Silah"), renk: ['#ffe08a', '#c1121f', '#2a0508', '#f2c14e'], nadir: 'epik', kaynak: basari(L("Sekiz Silah Muay Thai Ligi kemerini kazan"), (c) => c.ozel.includes('kem_lig_muaythai')) },
  { id: 'kem_lig_grappling', slot: 'kemer', ad: L("Kilit"), renk: ['#e9d5ff', '#7b2cbf', '#12051f', '#f2c14e'], nadir: 'epik', kaynak: basari(L("Kilit Grappling Ligi kemerini kazan"), (c) => c.ozel.includes('kem_lig_grappling')) },
  { id: 'kem_lig_gures', slot: 'kemer', ad: L("Er Meydanı"), renk: ['#d8f3ec', '#2a9d8f', '#06201c', '#f2c14e'], nadir: 'epik', kaynak: basari(L("Er Meydanı Güreş Ligi kemerini kazan"), (c) => c.ozel.includes('kem_lig_gures')) },
  { id: 'kem_altin', slot: 'kemer', ad: L("Kraliyet"), renk: ['#fff3b0', '#c9a227', '#3b0a45', '#e0b0ff'], kaynak: paket('paket_altin') },
  { id: 'kem_sokak', slot: 'kemer', ad: L("Karbon"), renk: ['#d0d4da', '#50565f', '#1a1d22', '#39ff14'], kaynak: paket('paket_sokak') },
  { id: 'kem_sultan', slot: 'kemer', ad: L("Sultan"), renk: ['#ffe39a', '#c18f2a', '#5a0f16', '#2ec4b6'], kaynak: paket('paket_sultan') },
  { id: 'kem_gece', slot: 'kemer', ad: L("Gece Yarısı"), renk: ['#e9d5ff', '#6d28d9', '#12051f', '#39ff14'], kaynak: paket('paket_gece') },
  { id: 'kem_ejder', slot: 'kemer', ad: L("Ejderha"), renk: ['#ffd166', '#b5121b', '#1a0303', '#ff7b00'], nadir: 'efsane', kaynak: paket('paket_ejder') },
  { id: 'kem_buz', slot: 'kemer', ad: L("Buz Kralı"), renk: ['#f0faff', '#7fb8d8', '#0b2540', '#bfe6ff'], nadir: 'efsane', kaynak: paket('paket_buz') },
  { id: 'kem_bayram', slot: 'kemer', ad: L("Bayram"), renk: ['#e9f5db', '#2d6a4f', '#081c15', '#f2c14e'], kaynak: basari(L("Bayram etkinliği (sınırlı süre)"), (c) => c.ozel.includes('kem_bayram')) },
  // Kafese giriş müziği
  { id: 'unv_yok', slot: 'unvan', ad: L("Unvansız"), renk: [], kaynak: hazir },
  { id: 'kfs_klasik', slot: 'kafes', ad: L("Klasik Kafes"), renk: [], kaynak: hazir },
  { id: 'krt_klasik', slot: 'kart', ad: L("Klasik"), renk: [], kaynak: hazir },
  { id: 'gir_yok', slot: 'giris', ad: L("Seyirci uğultusu"), renk: [], kaynak: hazir },
  { id: 'gir_rock', slot: 'giris', ad: L("Rock"), renk: [], giris: 'rock', kaynak: basari(L("İlk şampiyonluk kemeri"), (c) => c.kemer >= 1) },
  { id: 'gir_epik', slot: 'giris', ad: L("Epik"), renk: [], giris: 'epik', kaynak: paket('paket_altin') },
  { id: 'gir_trap', slot: 'giris', ad: L("Trap"), renk: [], giris: 'trap', kaynak: paket('paket_sokak') },
  { id: 'gir_mehter', slot: 'giris', ad: L("Mehter"), renk: [], giris: 'mehter', kaynak: paket('paket_sultan') },
  // Kafese giriş efekti
  { id: 'ef_yok', slot: 'efekt', ad: L("Efektsiz"), renk: [], kaynak: hazir },
  { id: 'ef_duman', slot: 'efekt', ad: L("Duman"), renk: [], fx: 'duman', kaynak: basari(L("Profesyonel kariyerde 3 galibiyet"), (c) => c.galibiyet >= 3) },
  { id: 'ef_konfeti', slot: 'efekt', ad: L("Konfeti"), renk: [], fx: 'konfeti', nadir: 'epik', kaynak: basari(L("Bir kemeri savun"), (c) => c.savunma >= 1) },
  { id: 'ef_simsek', slot: 'efekt', ad: L("Şimşek"), renk: [], fx: 'simsek', kaynak: paket('paket_gece') },
  { id: 'ef_ates', slot: 'efekt', ad: L("Ateş"), renk: [], fx: 'ates', nadir: 'efsane', kaynak: paket('paket_ejder') },
  { id: 'ef_kar', slot: 'efekt', ad: L("Kar Fırtınası"), renk: [], fx: 'kar', nadir: 'efsane', kaynak: paket('paket_buz') },
  // ---- Bilet Mağazası (fiyat: nadir 25, epik 50, efsane 100 bilet) ----
  { id: 'sort_bilet_kum', slot: 'sort', ad: L("Kum Fırtınası"), renk: ['#c2a878', '#3d2b1a'], desen: 'simsek', desenRenk: '#3d2b1a', nadir: 'nadir', kaynak: { tur: 'bilet', fiyat: 25 } },
  { id: 'sort_bilet_kartal', slot: 'sort', ad: L("Gece Kartalı"), renk: ['#14213d', '#e5e5e5'], desen: 'yildiz', desenRenk: '#fca311', nadir: 'epik', kaynak: { tur: 'bilet', fiyat: 50 } },
  { id: 'sort_bilet_zumrut', slot: 'sort', ad: L("Zümrüt"), renk: ['#0b6e4f', '#f2c14e'], desen: 'kaplan', desenRenk: '#f2c14e', nadir: 'efsane', kaynak: { tur: 'bilet', fiyat: 100 } },
  { id: 'eld_bilet_bakir', slot: 'eldiven', ad: L("Bakır"), renk: ['#b87333', '#2b1a0e'], nadir: 'nadir', kaynak: { tur: 'bilet', fiyat: 25 } },
  { id: 'eld_bilet_kartal', slot: 'eldiven', ad: L("Gece Kartalı"), renk: ['#14213d', '#fca311'], nadir: 'epik', kaynak: { tur: 'bilet', fiyat: 50 } },
  { id: 'eld_bilet_zumrut', slot: 'eldiven', ad: L("Zümrüt"), renk: ['#0b6e4f', '#f2c14e'], nadir: 'efsane', kaynak: { tur: 'bilet', fiyat: 100 } },
  { id: 'cer_bilet_bakir', slot: 'cerceve', ad: L("Bakır"), renk: ['#b87333'], nadir: 'nadir', kaynak: { tur: 'bilet', fiyat: 25 } },
  { id: 'cer_bilet_zumrut', slot: 'cerceve', ad: L("Zümrüt"), renk: ['#0b6e4f'], nadir: 'efsane', kaynak: { tur: 'bilet', fiyat: 100 } },
  { id: 'unv_bilet_mudavim', slot: 'unvan', ad: L("Arena Müdavimi"), renk: ['#c9ced6'], nadir: 'nadir', kaynak: { tur: 'bilet', fiyat: 25 } },
  { id: 'unv_bilet_bekci', slot: 'unvan', ad: L("Kafes Bekçisi"), renk: ['#f2c14e'], nadir: 'epik', kaynak: { tur: 'bilet', fiyat: 50 } },
];

export const DEFAULT_EQUIP: Record<CosSlot, string> = { unvan: 'unv_yok', kafes: 'kfs_klasik', kart: 'krt_klasik', sort: 'sort_klasik', eldiven: 'eld_klasik', cerceve: 'cer_klasik', kemer: 'kem_klasik', giris: 'gir_yok', efekt: 'ef_yok' };

export const PACKS: { sku: CosmeticSku; ad: string; aciklama: string; renk: string; nadir: Rarity }[] = [
  { sku: 'paket_ejder', ad: L("Ejderha"), aciklama: L("Alev desenli şort, ateş eldiveni, Ejderha çerçevesi ve kemeri, kafese ATEŞ efektiyle giriş"), renk: '#ff4500', nadir: 'efsane' },
  { sku: 'paket_buz', ad: L("Buz Kralı"), aciklama: L("Şimşek desenli buz şortu, buz eldiveni, Buz Kralı çerçevesi ve kemeri, kafese KAR FIRTINASI ile giriş"), renk: '#7fdbff', nadir: 'efsane' },
  { sku: 'paket_gece', ad: L("Gece Yarısı"), aciklama: L("Yıldız desenli mor şort, mor neon eldiven, Gece Yarısı çerçevesi ve kemeri, ŞİMŞEK giriş efekti"), renk: '#b388ff', nadir: 'epik' },
  { sku: 'paket_altin', ad: L("Altın Seri"), aciklama: L("Altın şort ve eldiven, altın çerçeve, Kraliyet kemeri ve Epik giriş müziği"), renk: '#d4a017', nadir: 'epik' },
  { sku: 'paket_sokak', ad: L("Sokak Dövüşçüsü"), aciklama: L("Kamuflaj şort, neon eldiven ve çerçeve, Karbon kemer ve Trap giriş müziği"), renk: '#39ff14', nadir: 'epik' },
  { sku: 'paket_sultan', ad: L("Sultan"), aciklama: L("Bordo-altın şort, bordo eldiven, Sultan çerçevesi ve kemeri, Mehter giriş müziği"), renk: '#9b2335', nadir: 'epik' },
];

// Kabus zorluğunun ödülleri (yalnızca oynayarak; satılmaz)
const kabus = (aciklama: string, ucc: boolean): Source => basari(aciklama, (c) => (ucc ? !!c.kabusUcc : (c.kabusKemer ?? 0) >= 1));
COSMETICS.push(
  { id: 'sort_kabus', slot: 'sort', ad: L("Kabus"), renk: ['#0a0a0c', '#b0001e'], desen: 'alev', desenRenk: '#ff1f3d', nadir: 'efsane', kaynak: kabus(L("Kabus zorluğunda bir kemer kazan"), false) },
  { id: 'eld_kabus', slot: 'eldiven', ad: L("Kabus"), renk: ['#3d0008'], nadir: 'efsane', kaynak: kabus(L("Kabus zorluğunda bir kemer kazan"), false) },
  { id: 'cer_kabus', slot: 'cerceve', ad: L("Kabus"), renk: ['#ff1f3d'], nadir: 'efsane', kaynak: kabus(L("Kabus zorluğunda bir kemer kazan"), false) },
  { id: 'kfs_kabus', slot: 'kafes', ad: L("Kabus Kafesi"), renk: ['#ff1f3d', '#2a0008'], nadir: 'efsane', kaynak: kabus(L("Kabus zorluğunda UCC kemerini kazan"), true) },
  { id: 'krt_kabus', slot: 'kart', ad: L("Kabus Kartı"), renk: ['#0a0a0c', '#b0001e', '#ff1f3d'], nadir: 'efsane', kaynak: kabus(L("Kabus zorluğunda UCC kemerini kazan"), true) },
  { id: 'unv_turnuva', slot: 'unvan', ad: L("Turnuva Şampiyonu"), renk: ['#f2c14e'], nadir: 'efsane', kaynak: basari(L("Online Arena: haftalık turnuvayı kazan"), (c) => c.ozel.includes('unv_turnuva')) },
  { id: 'unv_arena', slot: 'unvan', ad: L("Arena Gladyatörü"), renk: ['#e63946'], nadir: 'nadir', kaynak: basari(L("Online Arena: bir haftada 15 sezon puanı topla"), (c) => c.ozel.includes('unv_arena')) },
  { id: 'unv_arena_kral', slot: 'unvan', ad: L("Arena Kralı"), renk: ['#f2c14e'], nadir: 'efsane', kaynak: basari(L("Online Arena: haftalık sıralamada 1 numara ol"), (c) => c.ozel.includes('unv_arena_kral')) },
  { id: 'unv_sezon', slot: 'unvan', ad: L("Sezonluk"), renk: ['#7b2cbf'], nadir: 'nadir', kaynak: basari(L("Online Arena: Sezon Yolu'nda 45 XP topla"), (c) => c.ozel.includes('unv_sezon')) },
  { id: 'unv_arena_efsane', slot: 'unvan', ad: L("Arena Efsanesi"), renk: ['#ff1f3d'], nadir: 'efsane', kaynak: basari(L("Online Arena: Efsane lige yüksel"), (c) => c.ozel.includes('unv_arena_efsane')) },
  { id: 'unv_kabus', slot: 'unvan', ad: L("Kabusun Efendisi"), renk: ['#ff1f3d'], nadir: 'efsane', kaynak: kabus(L("Kabus zorluğunda UCC kemerini kazan"), true) },
  { id: 'ef_kabus', slot: 'efekt', ad: L("Kabus Dumanı"), renk: [], fx: 'duman', nadir: 'efsane', kaynak: kabus(L("Kabus zorluğunda UCC kemerini kazan"), true) },
);

// Sezon Kemeri ödülleri (her ay temaya göre üretilir)
COSMETICS.push(...allSeasonCosmetics());

export const cosmeticById = (id: string) => COSMETICS.find((x) => x.id === id);

export function unlockCtx(saves: (GameState | null)[], daily: DailyStore): UnlockCtx {
  const c: UnlockCtx = { galibiyet: 0, ko: 0, sub: 0, kemer: 0, savunma: 0, hof: false, nesil: 1, gunlukSeri: daily.enIyiSeri ?? 0, intikam: false, ozel: [] };
  for (const s of saves) {
    if (!s || s.editlendi) continue;
    const pro = s.stage !== 'amator';
    if (pro) {
      c.galibiyet = Math.max(c.galibiyet, s.rekor.g);
      c.ko = Math.max(c.ko, s.rekor.ko ?? 0);
      c.sub = Math.max(c.sub, s.rekor.sub ?? 0);
    }
    c.kemer = Math.max(c.kemer, (s.kemerler ?? []).length);
    c.savunma = Math.max(c.savunma, ...(s.kemerler ?? []).map((b) => b.savunma), 0);
    c.hof ||= !!s.hof || (s.hanedan ?? []).some((a) => a.hof);
    c.nesil = Math.max(c.nesil, s.nesil ?? 1);
    c.intikam ||= nemesisBeaten(s.ezeli);
    c.ozel = [...new Set([...c.ozel, ...(s.ozelKozmetik ?? [])])];
    if (s.zorluk === 'kabus') {
      c.kabusKemer = Math.max(c.kabusKemer ?? 0, (s.kemerler ?? []).length);
      c.kabusUcc ||= (s.kemerler ?? []).some((b) => b.org === 'ufc');
    }
    for (const a of s.hanedan ?? []) {
      c.galibiyet = Math.max(c.galibiyet, a.rekor.g);
      c.kemer = Math.max(c.kemer, a.kemer);
    }
  }
  return c;
}

/** Oynayarak açılanlardan şu an koşulu sağlananlar. */
export const earnedNow = (c: UnlockCtx) => COSMETICS.filter((x) => x.kaynak.tur === 'basari' && x.kaynak.kosul(c)).map((x) => x.id);

export function isUnlocked(x: Cosmetic, earned: ReadonlySet<string>, owned: ReadonlySet<string>) {
  const k = x.kaynak;
  if (k.tur === 'hazir') return true;
  // Doğrudan verilen eşyalar (Kulüp aylık hediyesi gibi) kaynağı ne olursa olsun açıktır
  if (earned.has(x.id)) return true;
  if (k.tur === 'basari' || k.tur === 'sezon') return earned.has(x.id);
  if (k.tur === 'sampiyon') return owned.has(PREMIUM_SKU);
  if (k.tur === 'anadolu') return owned.has(ANADOLU_SKU);
  if (k.tur === 'ilkkan') return owned.has(FIRSTBLOOD_SKU);
  // Tam Paket (Şampiyon + Koleksiyon) kariyer anı takımlarını da açar
  if (k.tur === 'an') return owned.has(k.sku) || owned.has(ULTIMATE_SKU);
  if (k.tur === 'vitrin') return owned.has(k.sku);
  if (k.tur === 'bilet') return false;
  return packOwned(owned, k.sku);
}

/** Paket sende mi? Efsane Koleksiyonu bütün paketleri, Tam Sürüm (Şampiyon Paketi) Altın Seri'yi de açar. */
export const packOwned = (owned: ReadonlySet<string>, sku: string) =>
  owned.has(sku) || owned.has(BUNDLE_SKU) || (sku === 'paket_altin' && owned.has(PREMIUM_SKU));

/** Satın alınabilen (ücretli) kozmetik mi? Kulüp aylık hediyesi bunlardan seçilir. */
export const isPaidCosmetic = (x: Cosmetic) => ['paket', 'vitrin', 'an', 'anadolu', 'ilkkan', 'sampiyon'].includes(x.kaynak.tur);
