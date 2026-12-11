// Kariyer Masası: neden dövüştüğün, menajer, branş hocaları, sparring partneri, kamp bütçesi, sadakat, hayran kitlesi,
// basın ilişkileri, son maçın analizi ve öteki kariyerlerinle karşılaştırma. Dokununca açılır.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { money } from '../engine/career';
import { AJAN, BUTCE_AD, BUTCE_IKON, BUTCELER, basinOf, budgetEffect, butceOf, fireAgent, GAZETECI, HOCA, HOCALAR, hocaUcret, hayranOf, loyaltyLabel, NEDEN, setAgent, setBudgetLevel, setSpar, SPAR, SPARLAR, sparUcret, toggleCoach, type AjanId, type ButceId } from '../engine/depth';
import { LinearGradient } from 'expo-linear-gradient';
import { legacyScore } from '../engine/legacy';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { loadAllSlots } from '../storage';
import type { Act } from './GameScreens';
import { Card, Icon, type IconName } from './components';
import { C, F } from './theme';

function Chip({ on, label, onPress }: { on?: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.chip, on && st.chipOn]}>
      <Text style={[st.chipTx, on && { color: '#111' }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
function Bar({ label, v, color }: { label: string; v: number; color: string }) {
  return (
    <View style={st.barRow}>
      <Text style={st.barL}>{label}</Text>
      <View style={st.barBg}>
        <View style={[st.barFg, { width: `${Math.max(2, Math.min(100, v))}%`, backgroundColor: color }]} />
      </View>
      <Text style={st.barV}>%{v}</Text>
    </View>
  );
}

type Row = { ad: string; rekor: string; kemer: number; puan: number; biz?: boolean };
function Compare({ s }: { s: GameState }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    let live = true;
    void loadAllSlots()
      .then((saves) => {
        const out: Row[] = [];
        const meKey = `${s.fighter.ad} ${s.fighter.soyad}`;
        saves.forEach((x) => {
          if (!x) return;
          const ad = `${x.fighter.ad} ${x.fighter.soyad}`;
          if (ad === meKey) return;
          out.push({ ad, rekor: `${x.rekor.g}-${x.rekor.m}-${x.rekor.b}`, kemer: (x.kemerler ?? []).length, puan: legacyScore(x) });
          for (const a of x.hanedan ?? []) out.push({ ad: `${a.ad} ${a.soyad}`, rekor: `${a.rekor.g}-${a.rekor.m}-${a.rekor.b}`, kemer: a.kemer, puan: a.efsane });
        });
        for (const a of s.hanedan ?? []) out.push({ ad: `${a.ad} ${a.soyad}`, rekor: `${a.rekor.g}-${a.rekor.m}-${a.rekor.b}`, kemer: a.kemer, puan: a.efsane });
        out.push({ ad: meKey, rekor: `${s.rekor.g}-${s.rekor.m}-${s.rekor.b}`, kemer: (s.kemerler ?? []).length, puan: legacyScore(s), biz: true });
        out.sort((a, b) => b.puan - a.puan);
        if (live) setRows(out);
      })
      .catch(() => live && setRows([]));
    return () => {
      live = false;
    };
  }, [s]);
  if (!rows) return null;
  if (rows.length < 2) return <Text style={st.sub}>{L("Karşılaştıracak başka kariyerin yok. Yeni bir yuvada kariyer başlatınca burada sıralanır.")}</Text>;
  return (
    <View style={{ gap: 3 }}>
      {rows.slice(0, 8).map((r, i) => (
        <View key={r.ad + i} style={[st.cRow, r.biz && st.cMe]}>
          <Text style={st.cRank}>{i + 1}</Text>
          <Text style={[st.cName, r.biz && { color: C.gold }]} numberOfLines={1}>
            {r.ad}
          </Text>
          <Text style={st.cRec}>{r.rekor}</Text>
          <Text style={st.cRec}>{r.kemer ? `🏆${r.kemer}` : ''}</Text>
          <Text style={st.cPts}>{r.puan}</Text>
        </View>
      ))}
    </View>
  );
}


const AJAN_IKON: Record<AjanId, IconName> = { yok: 'account-off', yerel: 'handshake', buyuk: 'office-building', kurnaz: 'tie' };
const AJAN_SIRA: AjanId[] = ['yok', 'yerel', 'buyuk', 'kurnaz'];

/** Menajer: dört kart, komisyon ve teklif etkisi; hırsızlık ortaya çıktıysa kırmızı uyarı ve kovma. */
function AgentPanel({ s, act }: { s: GameState; act: Act }) {
  const d = s.derin ?? {};
  const cur = d.ajan ?? 'yok';
  return (
    <View>
      <View style={st.secHead}>
        <Icon name="briefcase-variant" size={16} color={C.gold} />
        <Text style={st.secT}>{L("MENAJER")}</Text>
      </View>
      {d.ajanFark && cur === 'kurnaz' ? (
        <LinearGradient colors={['#3a0b10', '#1a0608']} style={st.alert}>
          <Icon name="alert-octagon" size={22} color={C.red} />
          <View style={{ flex: 1 }}>
            <Text style={st.alertT}>{L("HESAPLAR TUTMUYOR")}</Text>
            <Text style={st.alertD}>{L("Menajerin bugüne kadar {0} çaldı.", [money(d.ajanKesinti ?? 0)])}</Text>
          </View>
          <Pressable onPress={() => act((x) => fireAgent(x))} style={st.fire}>
            <Text style={st.fireT}>{L("KOV")}</Text>
          </Pressable>
        </LinearGradient>
      ) : null}
      <View style={st.grid}>
        {AJAN_SIRA.map((a) => {
          const on = cur === a;
          const A = AJAN[a];
          return (
            <Pressable key={a} onPress={() => act((x) => (a === 'yok' ? fireAgent(x) : setAgent(x, a)))} style={st.cell}>
              <LinearGradient colors={on ? ['#3b2c0c', '#16120a'] : ['#16181d', '#0d0e11']} style={[st.agent, on && st.agentOn]}>
                <View style={st.agentTop}>
                  <View style={[st.badge, on && { backgroundColor: C.gold }]}>
                    <Icon name={AJAN_IKON[a]} size={16} color={on ? '#111' : C.gold} />
                  </View>
                  {on ? <Icon name="check-decagram" size={16} color={C.gold} /> : null}
                </View>
                <Text style={[st.agentN, on && { color: C.gold }]} numberOfLines={2}>
                  {A.ad()}
                </Text>
                <View style={st.stats}>
                  <View style={st.stat}>
                    <Text style={st.statK}>{L("KOMİSYON")}</Text>
                    <Text style={st.statV}>%{Math.round(A.komisyon * 100)}</Text>
                  </View>
                  <View style={st.stat}>
                    <Text style={st.statK}>{L("TEKLİF")}</Text>
                    <Text style={[st.statV, { color: A.teklif > 1 ? C.green : C.dim }]}>{A.teklif > 1 ? `+%${Math.round((A.teklif - 1) * 100)}` : '—'}</Text>
                  </View>
                </View>
                {a === 'kurnaz' ? <Text style={st.risk}>{L("⚠ Risk: gizli kesinti")}</Text> : a === 'buyuk' ? <Text style={st.perk}>{L("★ Unvana hızlı yol")}</Text> : null}
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Kamp bütçesi: dört pay, her kalemde dokunulabilir dört kademe, anlık etki ve toplam göstergesi. */
function BudgetPanel({ s, act }: { s: GameState; act: Act }) {
  const b = butceOf(s);
  return (
    <View>
      <View style={st.secHead}>
        <Icon name="chart-donut" size={16} color={C.gold} />
        <Text style={st.secT}>{L("KAMP BÜTÇESİ")}</Text>
        <View style={{ flex: 1 }} />
        <Text style={st.total}>{L("4 / 4 PAY")}</Text>
      </View>
      <LinearGradient colors={['#15130d', '#0b0c0f']} style={st.budget}>
        {BUTCELER.map((k: ButceId, i) => {
          const n = b[k];
          const e = budgetEffect(k, n);
          return (
            <View key={k} style={[st.bRow, i > 0 && st.bSep]}>
              <View style={st.bIcon}>
                <Icon name={BUTCE_IKON[k] as IconName} size={18} color={C.gold} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={st.bHead}>
                  <Text style={st.bName}>{BUTCE_AD[k]()}</Text>
                  <Text style={[st.bEff, { color: e.yon > 0 ? C.green : e.yon < 0 ? C.red : C.dim }]}>{e.metin}</Text>
                </View>
                <View style={st.pips}>
                  {[1, 2, 3, 4].map((lv) => (
                    <Pressable key={lv} hitSlop={6} onPress={() => act((x) => setBudgetLevel(x, k, n === lv ? lv - 1 : lv))} style={{ flex: 1 }}>
                      {lv <= n ? <LinearGradient colors={['#f7d57a', '#c8902e']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.pip} /> : <View style={[st.pip, st.pipOff]} />}
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          );
        })}
        <Text style={st.bNote}>{L("Kademeye dokun: pay diğer kalemlerden otomatik kaydırılır. Sıfırda kalan kalem ceza verir.")}</Text>
      </LinearGradient>
    </View>
  );
}

export function KariyerMasasi({ s, act }: { s: GameState; act: Act }) {
  const [acik, setAcik] = useState(false);
  if (s.stage === 'amator' && !s.derin?.neden) return null;
  const d = s.derin ?? {};
  const sad = d.sadakat ?? 0;
  const h = hayranOf({ ...s, derin: { ...d } });
  const basin = basinOf({ ...s, derin: { ...d } });
  const ajan = d.ajan ?? 'yok';
  return (
    <Card accent={C.gold}>
      <Pressable onPress={() => setAcik((v) => !v)}>
        <Text style={st.kicker}>{L("KARİYER MASASI")}</Text>
        <Text style={st.title}>
          {d.neden ? `${NEDEN[d.neden].ad()} · ` : ''}
          {AJAN[ajan].ad()} · {loyaltyLabel(sad)}
        </Text>
        {d.ajanFark ? <Text style={[st.sub, { color: C.red }]}>{L("Menajerin senden para çalıyor!")}</Text> : null}
        <Text style={st.more}>{acik ? L("Kapat ▲") : L("Ekibi, menajeri, hayranları ve basını yönet ▼")}</Text>
      </Pressable>
      {acik ? (
        <View style={{ gap: 12, marginTop: 8 }}>
          {d.neden ? (
            <View>
              <Text style={st.h}>{L("NEDEN DÖVÜŞÜYORSUN")}</Text>
              <Text style={st.sub}>{NEDEN[d.neden].aciklama()}</Text>
            </View>
          ) : null}
          <AgentPanel s={s} act={act} />
          <View>
            <Text style={st.h}>{L("BRANŞ HOCALARI (en fazla 2 · kamp başı {0})", [money(hocaUcret(s))])}</Text>
            <View style={st.wrap}>
              {HOCALAR.map((x) => (
                <Chip key={x} on={(d.hocalar ?? []).includes(x)} label={HOCA[x].ad()} onPress={() => act((g) => toggleCoach(g, x))} />
              ))}
            </View>
            <Text style={st.sub}>{L("Her hoca kendi alanında maç günü +2 verir. Ayakta ve yerde birer hoca birbirini tamamlar: IQ +1.")}</Text>
          </View>
          <View>
            <Text style={st.h}>{L("SPARRING PARTNERİ")}</Text>
            <View style={st.wrap}>
              {SPARLAR.map((x) => (
                <Chip key={x} on={(d.spar ?? 'yok') === x} label={`${SPAR[x].ad()}${sparUcret(s, x) ? ` · ${money(sparUcret(s, x))}` : ''}`} onPress={() => act((g) => setSpar(g, x))} />
              ))}
            </View>
            <Text style={st.sub}>{SPAR[d.spar ?? 'yok'].aciklama()}</Text>
          </View>
          <BudgetPanel s={s} act={act} />
          <View>
            <Text style={st.h}>{L("HAYRAN KİTLESİ")}</Text>
            <Bar label={L("Yerel")} v={h.yerel} color={C.red} />
            <Bar label={L("Dünya")} v={h.dunya} color={C.blue} />
            <Bar label={L("Sert çekirdek")} v={h.sert} color={C.orange} />
            <Text style={st.sub}>{L("Memleket maçları yereli, yurt dışı maçlar dünyayı, bitirişler ve savaşlar sert çekirdeği büyütür. Sert hayranlar PPV payını artırır.")}</Text>
          </View>
          <View>
            <Text style={st.h}>{L("BASIN")}</Text>
            {GAZETECI.map((g) => {
              const r = basin[g.id] ?? 0;
              return (
                <Text key={g.id} style={st.sub}>
                  {g.ad} ({g.yayin}): <Text style={{ color: r > 0 ? C.green : r < 0 ? C.red : C.dim }}>{r > 0 ? L("Seni seviyor") : r < 0 ? L("Sana düşman") : L("Tarafsız")}</Text>
                </Text>
              );
            })}
          </View>
          {d.podcast || s.uluslar?.kupa ? (
            <View>
              <Text style={st.h}>{L("MEDYA VE MİLLİ TAKIM")}</Text>
              {d.podcast ? <Text style={st.sub}>{L("🎙️ Podcast'in: {0} bölüm · {1} dinleyici", [d.podcast.bolum, d.podcast.dinleyici.toLocaleString(LOC)])}</Text> : null}
              {s.uluslar?.kupa ? <Text style={st.sub}>{L("🌍 Ülkeler Kupası: {0} kupa", [s.uluslar.kupa])}</Text> : null}
            </View>
          ) : null}
          <View>
            <Text style={st.h}>{L("SADAKAT")}</Text>
            <Bar label={loyaltyLabel(sad)} v={Math.round((sad + 100) / 2)} color={C.gold} />
            <Text style={st.sub}>{L("Aynı organizasyonla yenilemek sadakati, organizasyon değiştirmek paralı askerliği büyütür. Sadık olana kendi organizasyonu, paralı askere rakipler daha çok öder.")}</Text>
          </View>
          {d.analiz ? (
            <View>
              <Text style={st.h}>{L("SON MAÇIN ANALİZİ")}</Text>
              {d.analiz.satirlar.map((x, i) => (
                <Text key={i} style={st.sub}>
                  {x}
                </Text>
              ))}
            </View>
          ) : null}
          <View>
            <Text style={st.h}>{L("KARİYERLERİNİ KARŞILAŞTIR")}</Text>
            <Compare s={s} />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const st = StyleSheet.create({
  kicker: { color: C.gold, fontFamily: F.bold, fontSize: 11, letterSpacing: 1 },
  title: { color: C.text, fontFamily: F.display, fontSize: 18, marginTop: 2 },
  sub: { color: C.dim, fontFamily: F.body, fontSize: 12, marginTop: 4, lineHeight: 17 },
  more: { color: C.gold, fontFamily: F.semi, fontSize: 12, marginTop: 6 },
  h: { color: C.text, fontFamily: F.bold, fontSize: 11, letterSpacing: 0.8, marginBottom: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.cardAlt },
  chipOn: { backgroundColor: C.gold, borderColor: C.gold },
  chipTx: { color: C.text, fontFamily: F.semi, fontSize: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  barL: { color: C.dim, fontFamily: F.medium, fontSize: 12, width: 96 },
  barBg: { flex: 1, height: 8, borderRadius: 4, backgroundColor: C.cardAlt, overflow: 'hidden' },
  barFg: { height: 8, borderRadius: 4 },
  barV: { color: C.dim, fontFamily: F.semi, fontSize: 11, width: 36, textAlign: 'right' },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  secT: { color: C.text, fontFamily: F.display, fontSize: 14, letterSpacing: 1 },
  total: { color: C.gold, fontFamily: F.bold, fontSize: 11, letterSpacing: 0.8 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, borderWidth: 1, borderColor: C.red, padding: 10, marginBottom: 8 },
  alertT: { color: C.red, fontFamily: F.display, fontSize: 13, letterSpacing: 0.8 },
  alertD: { color: C.text, fontFamily: F.medium, fontSize: 12, marginTop: 2 },
  fire: { backgroundColor: C.red, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  fireT: { color: '#fff', fontFamily: F.display, fontSize: 13, letterSpacing: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: { width: '50%', padding: 4 },
  agent: { borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 10, minHeight: 132, gap: 6 },
  agentOn: { borderColor: C.gold, borderWidth: 1.5 },
  agentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.goldDeep, backgroundColor: 'rgba(242,193,78,0.08)' },
  agentN: { color: C.text, fontFamily: F.bold, fontSize: 13, minHeight: 34 },
  stats: { flexDirection: 'row', gap: 6 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 6, paddingVertical: 4, alignItems: 'center' },
  statK: { color: C.faint, fontFamily: F.bold, fontSize: 9, letterSpacing: 0.6 },
  statV: { color: C.text, fontFamily: F.display, fontSize: 15 },
  risk: { color: C.orange, fontFamily: F.semi, fontSize: 10.5 },
  perk: { color: C.gold, fontFamily: F.semi, fontSize: 10.5 },
  budget: { borderRadius: 12, borderWidth: 1, borderColor: C.goldDeep, padding: 12 },
  bRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  bSep: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  bIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(242,193,78,0.1)', borderWidth: 1, borderColor: C.goldDeep },
  bHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  bName: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  bEff: { fontFamily: F.bold, fontSize: 12 },
  pips: { flexDirection: 'row', gap: 5 },
  pip: { height: 12, borderRadius: 4 },
  pipOff: { backgroundColor: '#1c1f25', borderWidth: 1, borderColor: '#2a2e36' },
  bNote: { color: C.faint, fontFamily: F.body, fontSize: 11, marginTop: 6, lineHeight: 15 },
  cRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, paddingHorizontal: 6, borderRadius: 6 },
  cMe: { backgroundColor: 'rgba(242,193,78,0.12)' },
  cRank: { color: C.faint, fontFamily: F.bold, fontSize: 12, width: 16 },
  cName: { color: C.text, fontFamily: F.semi, fontSize: 13, flex: 1 },
  cRec: { color: C.dim, fontFamily: F.medium, fontSize: 12 },
  cPts: { color: C.gold, fontFamily: F.bold, fontSize: 13, width: 44, textAlign: 'right' },
});
