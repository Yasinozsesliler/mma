// Dövüş simülasyonu önizlemesi: seçilen oyun planıyla maçı gerçek motorla birkaç düzine kez oynatır.
import { L } from '../i18n';
import { chooseTactic, nextRound, PLANS, resolveCritical, resolveDecision, startFight } from './fight';
import { gameplanSync, LAYERS, strategyOf, strategyRiskMods, supportPlans, type Layer } from './gameplan';
import { weakest } from './opponents';
import { pick, randInt } from './rng';
import type { GameState, PlanKey, StatKey, Tactic } from './types';

const PLAN_TACTIC: Record<PlanKey, Tactic> = {
  kontra: 'kontra', blitz: 'baski', tempo: 'baski', ayakta: 'baski', bacak: 'mesafe',
  govde: 'clinch', gures: 'takedown', kafes: 'clinch', gnp: 'takedown', yer: 'takedown', puan: 'mesafe',
};

export interface SimResult {
  n: number;
  galibiyet: number;
  ko: number;
  sub: number;
  karar: number;
  /** Ana katmanda üstünlük kurma olasılığı */
  kontrol: number;
  ana: Layer;
}

export function simulatePlan(s: GameState, n = 30): SimResult {
  const st = strategyOf(s);
  const o = s.pending.rakip!;
  const mods: Partial<Record<StatKey, number>> = {};
  s.sakatliklar.forEach((i) => (mods[i.stat] = (mods[i.stat] ?? 0) - i.ceza));
  Object.entries(strategyRiskMods(s)).forEach(([k, v]) => (mods[k as StatKey] = (mods[k as StatKey] ?? 0) + (v ?? 0)));
  const plan = st[st.ana];
  const planUyum = PLANS[plan].hedef.includes(weakest(o)) || gameplanSync(s) >= 80;
  const deck: Tactic[] = [];
  for (const l of LAYERS) for (let i = 0; i < (l === st.ana ? 4 : 1); i++) deck.push(PLAN_TACTIC[st[l]]);
  deck.push('mesafe');
  const anaT = PLAN_TACTIC[plan];
  let g = 0, ko = 0, sub = 0, karar = 0, kontrol = 0;
  for (let i = 0; i < n; i++) {
    let fs = startFight({
      pStats: s.fighter.stats,
      pAd: s.fighter.soyad,
      koseAdi: s.takim.antrenor,
      opp: JSON.parse(JSON.stringify(o)),
      mods: { stats: mods, plan, planUyum, plan2: supportPlans(s), oppStats: {} },
      maxRaunt: 3,
      unvanMaci: false,
      anaMac: false,
    });
    let guard = 0;
    while (fs.durum !== 'bitti' && guard++ < 200) {
      if (fs.durum === 'taktik') fs = chooseTactic(fs, pick(deck));
      else if (fs.durum === 'kritik') fs = resolveCritical(fs, 0);
      else if (fs.durum === 'karar') fs = resolveDecision(fs, randInt(0, fs.karar!.secenekler.length - 1));
      else if (fs.durum === 'rauntSonu') fs = nextRound(fs);
      else break;
    }
    const r = fs.sonuc;
    if (r?.kazanan === 'p') {
      g++;
      if (r.yontem === 'KO' || r.yontem === 'TKO') ko++;
      else if (r.yontem === 'SUB') sub++;
      else karar++;
    }
    if ((fs.taktikBasari[anaT] ?? 0) > 0) kontrol++;
  }
  const pct = (x: number) => Math.round((x / n) * 100);
  return { n, galibiyet: pct(g), ko: pct(ko), sub: pct(sub), karar: pct(karar), kontrol: pct(kontrol), ana: st.ana };
}

export function simHeadline(r: SimResult) {
  const lvl = r.kontrol >= 70 ? L("YÜKSEK") : r.kontrol >= 45 ? L("ORTA") : L("DÜŞÜK");
  const ne = r.ana === 'ayakta' ? L("AYAKTA ÜSTÜNLÜK") : r.ana === 'klinc' ? L("GÜREŞ KONTROLÜ") : L("YER HAKİMİYETİ");
  return L("{0} {1} OLASILIĞI (%{2})", [lvl, ne, r.kontrol]);
}
