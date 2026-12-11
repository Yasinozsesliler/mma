// Kariyer Masası: neden dövüştüğün, menajer, branş hocaları, sparring partneri, kamp bütçesi, sadakat, hayran kitlesi,
// basın ilişkileri, son maçın analizi ve öteki kariyerlerinle karşılaştırma. Dokununca açılır.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { money } from '../engine/career';
import { AJAN, BUTCE_AD, BUTCELER, basinOf, butceOf, fireAgent, GAZETECI, HOCA, HOCALAR, hocaUcret, hayranOf, loyaltyLabel, NEDEN, setAgent, setSpar, shiftBudget, SPAR, SPARLAR, sparUcret, toggleCoach, type AjanId } from '../engine/depth';
import { legacyScore } from '../engine/legacy';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { loadAllSlots } from '../storage';
import type { Act } from './GameScreens';
import { Card } from './components';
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

export function KariyerMasasi({ s, act }: { s: GameState; act: Act }) {
  const [acik, setAcik] = useState(false);
  if (s.stage === 'amator' && !s.derin?.neden) return null;
  const d = s.derin ?? {};
  const sad = d.sadakat ?? 0;
  const h = hayranOf({ ...s, derin: { ...d } });
  const basin = basinOf({ ...s, derin: { ...d } });
  const b = butceOf(s);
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
          <View>
            <Text style={st.h}>{L("MENAJER")}</Text>
            <View style={st.wrap}>
              {(['yok', 'yerel', 'buyuk', 'kurnaz'] as AjanId[]).map((a) => (
                <Chip key={a} on={ajan === a} label={AJAN[a].ad()} onPress={() => act((x) => (a === 'yok' ? fireAgent(x) : setAgent(x, a)))} />
              ))}
            </View>
            <Text style={st.sub}>{AJAN[ajan].aciklama()}</Text>
          </View>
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
          <View>
            <Text style={st.h}>{L("KAMP BÜTÇESİ (4 pay)")}</Text>
            {BUTCELER.map((k) => (
              <Pressable key={k} onPress={() => act((g) => shiftBudget(g, k))} style={st.budRow}>
                <Text style={st.barL}>{BUTCE_AD[k]()}</Text>
                <View style={{ flexDirection: 'row', gap: 4, flex: 1 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={[st.pip, i < b[k] && st.pipOn]} />
                  ))}
                </View>
                <Text style={st.plus}>＋</Text>
              </Pressable>
            ))}
            <Text style={st.sub}>{L("Antrenman 3+: IQ +1. Beslenme her pay için kondisyon. Toparlanma kamp başında sağlık. Sıfır bırakılan kalem ceza verir.")}</Text>
          </View>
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
  budRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  pip: { flex: 1, height: 10, borderRadius: 3, backgroundColor: C.cardAlt, borderWidth: 1, borderColor: C.border },
  pipOn: { backgroundColor: C.gold, borderColor: C.gold },
  plus: { color: C.gold, fontFamily: F.bold, fontSize: 16, width: 20, textAlign: 'center' },
  cRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, paddingHorizontal: 6, borderRadius: 6 },
  cMe: { backgroundColor: 'rgba(242,193,78,0.12)' },
  cRank: { color: C.faint, fontFamily: F.bold, fontSize: 12, width: 16 },
  cName: { color: C.text, fontFamily: F.semi, fontSize: 13, flex: 1 },
  cRec: { color: C.dim, fontFamily: F.medium, fontSize: 12 },
  cPts: { color: C.gold, fontFamily: F.bold, fontSize: 13, width: 44, textAlign: 'right' },
});
