// Süreli mağaza indirimi (ör. Yılbaşı İndirimi). Fiyatı mağazanın kendisi düşürür (App Store geçici fiyat, Play taban fiyat);
// oyun yalnızca duyurur. Etiket yalnızca mağazanın gerçekten indirimli fiyat verdiği ürünlerde görünür (sale.ts → index.tsx
// saleOn): fiyat, indirime girmeyen Tam Paket Fırsatı'nın fiyatıyla karşılaştırılır, böylece her para biriminde doğru çalışır.
import { L, LANG } from '../i18n';

export type Sale = { id: string; ends: number; oran: number; ad: () => string; base: Record<string, number> };

/** Yılbaşı İndirimi: 1 Ocak 2027 00:00'a kadar (yerel saat). base: indirimsiz ABD fiyatı. */
export const SALES: Sale[] = [
  {
    id: 'yilbasi2026',
    ends: new Date(2027, 0, 1).getTime(),
    oran: 0.3,
    ad: () => L("YILBAŞI İNDİRİMİ"),
    base: {
      sampiyon_koleksiyon_v2: 5.99,
      sampiyon_paketi: 3.99,
      tam_paket_yukseltme: 2.99,
      efsaneler_paketi_v2: 2.99,
      anadolu_efsaneleri: 1.99,
      antrenor_modu: 1.99,
      hakem_modu: 1.99,
      menajer_modu: 2.99,
      patron_modu: 2.99,
      paket_efsane: 5.99,
      paket_buz: 2.49,
      paket_ejder: 2.49,
      paket_gece: 1.49,
      paket_sultan: 1.49,
      paket_sokak: 0.99,
      paket_altin: 0.99,
      sezon_karti_kis: 2.99,
    },
  },
];
/** Karşılaştırma ürünü (indirime girmez) ve ABD fiyatı */
export const SALE_REF = { sku: 'tam_paket_firsat', usd: 2.99 };

export function activeSale(now = Date.now()): Sale | null {
  return SALES.find((x) => now < x.ends) ?? null;
}

/** Ürün şu an gerçekten indirimli mi: fiyatının karşılaştırma ürününe oranı, indirimsiz oranın belirgin altında. */
export function isDiscounted(sku: string, amount: number | undefined, ref: number | undefined, now = Date.now()): boolean {
  const sale = activeSale(now);
  const base = sale?.base[sku];
  if (!sale || !base || !amount || !ref) return false;
  return amount / ref < (base / SALE_REF.usd) * (1 - sale.oran / 2);
}

/** Yüzde etiketi: Türkçede %30, diğer dillerde 30% */
export const pct = (oran: number) => (LANG === 'tr' ? `%${Math.round(oran * 100)}` : `${Math.round(oran * 100)}%`);
