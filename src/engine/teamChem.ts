// Ekip kimyası: baş antrenörle güven, kadronun birlikte geçirdiği süre, uyumlu ikililer ve gerginlikler tek bir
// kimya puanında (0-100) toplanır. Kimya kamp gelişimini %-6 ile %+6 arasında değiştirir. Kampta bir kez
// ekip yemeği verilebilir (+10 kimya, bu kamp boyunca).
import { L, LOC } from '../i18n';
import { STAFF, staffLevel, TIER_NAMES, weeklyStaffCost, type StaffRole } from './staff';
import { clamp } from './rng';
import type { GameState } from './types';

export interface ChemFactor {
  ad: string;
  v: number;
}

export function chemFactors(s: GameState): ChemFactor[] {
  const out: ChemFactor[] = [];
  const bag = s.hoca && s.hoca.ad === s.takim.antrenor ? s.hoca.bag : 55;
  out.push({ ad: L("Baş antrenörle güven"), v: Math.round((bag - 50) * 0.4) });
  const kadro = s.kadro ?? [];
  const tenure = kadro.reduce((a, m) => a + Math.min(4, Math.floor((s.hafta - (m.basla ?? s.hafta - 20)) / 10)), 0);
  if (tenure) out.push({ ad: L("Birlikte geçen zaman"), v: Math.min(12, tenure) });
  if (staffLevel(s, 'fizyo') && staffLevel(s, 'masor')) out.push({ ad: L("Fizyo + masör uyumu"), v: 5 });
  if (staffLevel(s, 'kondisyoner') && staffLevel(s, 'diyetisyen')) out.push({ ad: L("Kondisyoner + diyetisyen uyumu"), v: 5 });
  if (staffLevel(s, 'sparring') >= 2 && bag >= 60) out.push({ ad: L("Sparring ortağı hocanın gözdesi"), v: 4 });
  if (kadro.length > 6) out.push({ ad: L("Kalabalık kadro"), v: -(kadro.length - 6) * 3 });
  if (s.seri <= -2 && !staffLevel(s, 'psikolog')) out.push({ ad: L("Kayıp serisi gerginliği"), v: -8 });
  if (s.para < weeklyStaffCost(s) * 2 && kadro.length) out.push({ ad: L("Maaşlar aksıyor"), v: -10 });
  if (s.pending.kamp?.ekipYemegi) out.push({ ad: L("Ekip yemeği"), v: 10 });
  return out;
}

export const teamChemistry = (s: GameState) => clamp(50 + chemFactors(s).reduce((a, f) => a + f.v, 0), 0, 100);

export const chemLabel = (c: number) => (c >= 80 ? L("Aile gibi") : c >= 62 ? L("Uyumlu") : c >= 45 ? L("Normal") : c >= 30 ? L("Gergin") : L("Dağılmak üzere"));

/** Kamp gelişim çarpanı: 0.94 – 1.06 */
export const chemGrowth = (s: GameState) => 0.94 + teamChemistry(s) * 0.0012;

export const dinnerCost = (s: GameState) => Math.round((150 + (s.kadro ?? []).length * 60 + weeklyStaffCost(s) * 0.3) / 50) * 50;

export function teamDinner(s: GameState): string {
  const k = s.pending.kamp;
  if (!k || k.ekipYemegi) return '';
  const c = dinnerCost(s);
  if (s.para < c) return L("Paran yetmiyor.");
  s.para -= c;
  k.ekipYemegi = true;
  return L("Ekip yemeği verildi: kimya +10 (bu kamp boyunca). -{0}", [`$${c.toLocaleString(LOC)}`]);
}

export function staffRows(s: GameState) {
  return (s.kadro ?? []).map((m) => {
    const r = m.rol as StaffRole;
    return { rol: r, ad: m.ad, unvan: STAFF[r]?.ad ?? m.rol, ikon: STAFF[r]?.ikon ?? 'account', seviye: TIER_NAMES[m.seviye - 1] ?? '', lvl: m.seviye, maas: STAFF[r]?.maas[m.seviye - 1] ?? 0 };
  });
}
