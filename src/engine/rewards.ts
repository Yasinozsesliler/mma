// Ödüllü reklam karşılıkları. Kural: güç (istatistik/puan) değil; para, zaman, bilgi ve kolaylık verir.
// Her teklif yalnızca ilgili anda ve kendi döngüsünde bir kez alınabilir.
import { counterOf, STYLE_TACTICS } from './fight';
import { deck } from './nightlife';
import type { GameState, Offer, Opponent, Stage, Tactic } from './types';
import { refreshCandidates } from './academy';
import { L } from '../i18n';
import { addFollowers } from './fame';

// ---------- Sponsor reklam çekimi (maç sonrası) ----------

const MIN_SHOOT: Record<Stage, number> = { amator: 300, bolgesel: 1200, buyuk: 5000, ufc: 8000 };

/** Gecenin kazancının yaklaşık dörtte biri; aşamaya göre bir tabanı var (amatörde de anlamlı olsun). */
export function adShootAmount(s: GameState): number {
  const kazanc = s.pending.sonrasi?.ozet?.kazanc ?? 0;
  return Math.max(MIN_SHOOT[s.stage], Math.round((kazanc * 0.25) / 100) * 100);
}

export function claimAdShoot(s: GameState): number {
  const ps = s.pending.sonrasi;
  if (!ps || ps.reklamCekimi) return 0;
  const n = adShootAmount(s);
  s.para += n;
  ps.reklamCekimi = n;
  return n;
}

// ---------- Galibiyet primi (maç sonu: yalnızca galibiyette, bir kez) ----------

/** Maç ücretinin yarısı (tahmin kazancı hariç). Mağlubiyet, beraberlik ve iptal edilen galibiyette yok. */
export function winBonusAmount(s: GameState): number {
  const ps = s.pending.sonrasi;
  const ucret = (ps?.ozet?.kazanc ?? 0) - (s.pending.gece?.tahminSonuc?.para ?? 0);
  return Math.max(MIN_SHOOT[s.stage], Math.round(ucret / 100) * 100);
}
/** Keseni ikiye katla: her maçtan sonra (iptal hariç) bir kez, maç ücretinin tamamı kadar. */
export const canWinBonus = (s: GameState) => {
  const ps = s.pending.sonrasi;
  return !!ps && !ps.ozet?.nc && !ps.galibiyetPrimi && (ps.ozet?.kazanc ?? 0) > 0;
};
export function claimWinBonus(s: GameState): number {
  const ps = s.pending.sonrasi;
  if (!ps || !canWinBonus(s)) return 0;
  const n = winBonusAmount(s);
  s.para += n;
  ps.galibiyetPrimi = n;
  return n;
}

// ---------- Takipçiyi ikiye katla (maç sonu, takipçi kazanıldıysa bir kez) ----------

export const canDoubleFollowers = (s: GameState) => {
  const ps = s.pending.sonrasi;
  return !!ps && !ps.ozet?.nc && !ps.takipciKat && (ps.ozet?.takipciDelta ?? 0) > 0;
};
export function claimDoubleFollowers(s: GameState): number {
  const ps = s.pending.sonrasi;
  if (!ps || !canDoubleFollowers(s)) return 0;
  const n = addFollowers(s, ps.ozet!.takipciDelta!);
  ps.takipciKat = n;
  return n;
}

// ---------- Tahmin ödülünü ikiye katla (dövüş gecesi, bir kez) ----------

export const canDoublePrediction = (s: GameState) => {
  const t = s.pending.gece?.tahminSonuc;
  return !!t && t.para > 0 && !t.katlandi;
};
export function claimDoublePrediction(s: GameState): number {
  const t = s.pending.gece?.tahminSonuc;
  if (!t || !canDoublePrediction(s)) return 0;
  t.katlandi = true;
  s.para += t.para;
  return t.para;
}

// ---------- Detaylı keşif raporu (kamp, plan seçimi) ----------

export type ScoutReport = {
  /** En sık kullandığı taktik ve payı (%) */
  sik: Tactic;
  sikPay: number;
  ikinci: Tactic;
  /** Buna karşı en etkili taktik */
  karsi: Tactic;
  /** Tekrarlanan taktikleri okuma becerisi */
  okuma: 'yuksek' | 'orta' | 'dusuk';
};

/** Rakibin dövüş alışkanlıkları: dövüş motorunun kullandığı eğilimlerin kendisi (tahmin değil). */
export function scoutReport(o: Opponent): ScoutReport {
  const w = [...STYLE_TACTICS[o.stil]].sort((a, b) => b[1] - a[1]);
  const total = w.reduce((a, [, v]) => a + v, 0);
  return {
    sik: w[0][0],
    sikPay: Math.round((w[0][1] / total) * 100),
    ikinci: w[1][0],
    karsi: counterOf(w[0][0]),
    okuma: o.stats.iq >= 70 ? 'yuksek' : o.stats.iq >= 50 ? 'orta' : 'dusuk',
  };
}

export function claimScout(s: GameState) {
  if (s.pending.kamp) s.pending.kamp.kesif = true;
}

// ---------- Fizyoterapi seansı (sakatken) ----------

/** Kariyerdeki toplam dövüş: "her dövüş arasında bir kez" teklifler için anahtar. */
export function careerFights(s: GameState) {
  return s.rekor.g + s.rekor.m + s.rekor.b + s.amator.g + s.amator.m + s.amator.b;
}

export const canHealFaster = (s: GameState) => s.sakatliklar.length > 0 && s.odul?.sakatlikMac !== careerFights(s);

export function claimHealFaster(s: GameState) {
  s.sakatliklar = s.sakatliklar.map((j) => ({ ...j, hafta: Math.max(1, j.hafta - 2) }));
  s.odul = { ...s.odul, sakatlikMac: careerFights(s) };
}

// ---------- Yeni flört profilleri (deste bitince, haftada bir) ----------

export const canRefreshProfiles = (s: GameState) => s.odul?.profilHafta !== s.hafta;

export function claimProfiles(s: GameState) {
  s.adaylar = undefined;
  deck(s);
  s.odul = { ...s.odul, profilHafta: s.hafta };
}

// ---------- Menajer piyasa araştırması (pazarlık masası, teklif başına bir kez) ----------

export const canMarketResearch = (o: Offer) => !!o.masa && !o.masa.arastirma && o.masa.ruh !== 'son';

/** Organizasyonun gizli tavanını kesin söyler (bilgi; ücreti kendisi artırmaz). */
export function claimMarketResearch(s: GameState, id: string) {
  const t = s.pending.teklifler?.find((x) => x.id === id)?.masa;
  if (!t || t.arastirma) return;
  const pct = (k: number) => Math.max(0, Math.floor(((k - 1) * 100) / 5) * 5);
  t.arastirma = true;
  t.ipucu = L("📊 Piyasa araştırması: ücrette en fazla %{0}, galibiyet bonusunda en fazla %{1} artışa razı olurlar.", [pct(t.tavan), pct(t.tavan + 0.35)]);
}

// ---------- Yeni adaylar (salon / Antrenör Modu yetenek avı, aday dönemi başına bir kez) ----------

export const canNewCandidates = (s: GameState) => {
  const a = s.salon?.adaylar;
  return !!a && !a.yenilendi && s.hafta - a.hafta < 8;
};

/** Üç yeni aday gelir; doğal yenilenme takvimi (8 hafta) değişmez. */
export function claimNewCandidates(s: GameState) {
  const g = s.salon;
  if (!g?.adaylar || !canNewCandidates(s)) return;
  const hafta = g.adaylar.hafta;
  refreshCandidates(s, true);
  g.adaylar = { ...g.adaylar, hafta, yenilendi: true };
}
