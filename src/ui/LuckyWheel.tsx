// Günlük Şans Çarkı (Bugün sekmesi): günde 1 ücretsiz çevirme, 2 tane de ödüllü reklamla.
// Kural (rewards.ts ile aynı): güç vermez; para ve takipçi verir. Durum cihazda tutulur (prefs).
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../analytics';
import { sfx } from '../audio';
import { dayNumber } from '../engine/daily';
import { addFollowers, fmtFollowers } from '../engine/fame';
import type { GameState, Stage } from '../engine/types';
import { L } from '../i18n';
import { getPref, setPref } from '../prefs';
import { AdOffer } from './AdOffer';
import { Icon } from './components';
import type { Act } from './GameScreens';
import { C, F } from './theme';

const KEY = 'yol_cark';
export const WHEEL_AD_SPINS = 2;
const BASE: Record<Stage, number> = { amator: 150, bolgesel: 500, buyuk: 1500, ufc: 4000 };

type Prize = { id: string; w: number; tur: 'para' | 'takipci'; kat: number; ikon: string };
const PRIZES: Prize[] = [
  { id: 'p1', w: 30, tur: 'para', kat: 1, ikon: '💵' },
  { id: 't1', w: 25, tur: 'takipci', kat: 1, ikon: '👥' },
  { id: 'p2', w: 20, tur: 'para', kat: 2, ikon: '💰' },
  { id: 't2', w: 13, tur: 'takipci', kat: 3, ikon: '📈' },
  { id: 'p5', w: 9, tur: 'para', kat: 5, ikon: '🎰' },
  { id: 'jp', w: 3, tur: 'para', kat: 15, ikon: '👑' },
];

type St = { gun: number; n: number };
const read = (): St => {
  try {
    const v = JSON.parse(getPref(KEY) ?? '') as St;
    if (v && typeof v.gun === 'number') return v;
  } catch {}
  return { gun: 0, n: 0 };
};

const amount = (s: GameState, p: Prize) => (p.tur === 'para' ? BASE[s.stage] * p.kat : Math.max(50, Math.round(BASE[s.stage] * 0.4 * p.kat)));
const label = (s: GameState, p: Prize) => `${p.ikon} ${p.tur === 'para' ? `$${amount(s, p).toLocaleString()}` : L("+{0} takipçi", [fmtFollowers(amount(s, p))])}`;

function pick(): Prize {
  let r = Math.random() * PRIZES.reduce((a, p) => a + p.w, 0);
  for (const p of PRIZES) if ((r -= p.w) < 0) return p;
  return PRIZES[0];
}

export function LuckyWheel({ s, act }: { s: GameState; act: Act }) {
  const gun = dayNumber();
  const [st, setSt] = useState<St>(() => {
    const v = read();
    return v.gun === gun ? v : { gun, n: 0 };
  });
  const [rolling, setRolling] = useState<string | null>(null);
  const [won, setWon] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  if (s.efsane) return null;
  const used = st.gun === gun ? st.n : 0;
  const free = used === 0;
  const left = 1 + WHEEL_AD_SPINS - used;

  const spin = (viaAd: boolean) => {
    if (rolling || left <= 0) return;
    const p = pick();
    const next = { gun, n: used + 1 };
    setPref(KEY, JSON.stringify(next));
    setSt(next);
    setWon(null);
    let i = 0;
    sfx('click');
    timer.current = setInterval(() => {
      i++;
      setRolling(label(s, PRIZES[i % PRIZES.length]));
      if (i >= 14) {
        if (timer.current) clearInterval(timer.current);
        setRolling(null);
        const n = amount(s, p);
        act((x) => {
          if (p.tur === 'para') x.para += n;
          else addFollowers(x, n);
        });
        setWon(label(s, p));
        sfx(p.id === 'jp' ? 'cash' : 'chime');
        track('lucky_wheel', { odul: p.id, reklam: viaAd ? 1 : 0 });
      }
    }, 70 + i * 6);
  };

  return (
    <View style={w.box}>
      <View style={w.head}>
        <View style={w.icon}>
          <Icon name="ferris-wheel" size={22} color={C.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={w.title}>{L("ŞANS ÇARKI")}</Text>
          <Text style={w.sub}>{left > 0 ? L("Bugün {0} çevirme hakkın var", [left]) : L("Yarın yeni çevirmeler")}</Text>
        </View>
        {free && !rolling ? (
          <Pressable onPress={() => spin(false)} style={({ pressed }) => [w.pill, pressed && { opacity: 0.8 }]}>
            <Text style={w.pillText}>{L("ÇEVİR")}</Text>
          </Pressable>
        ) : null}
      </View>
      {rolling || won ? (
        <View style={[w.result, won && { borderColor: C.gold }]}>
          <Text style={[w.resultText, won && { color: C.gold }]}>{rolling ?? won}</Text>
        </View>
      ) : (
        <Text style={w.hint}>{L("Para, takipçi ya da büyük ikramiye: 15 kat para!")}</Text>
      )}
      {!free && left > 0 && !rolling ? (
        <AdOffer yer="sans_carki" icon="ferris-wheel" title={L("Bir tur daha çevir")} desc={L("Reklam izle, çark bir kez daha dönsün ({0} hak kaldı).", [left])} onReward={() => spin(true)} />
      ) : null}
    </View>
  );
}

const w = StyleSheet.create({
  box: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderLeftWidth: 3, borderLeftColor: C.gold, borderRadius: 12, padding: 12, marginVertical: 6, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#2a2210', alignItems: 'center', justifyContent: 'center' },
  title: { color: C.gold, fontFamily: F.bold, fontSize: 13, letterSpacing: 1 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12, marginTop: 1 },
  pill: { backgroundColor: C.gold, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 8 },
  pillText: { color: '#1f1605', fontFamily: F.bold, fontSize: 13, letterSpacing: 0.5 },
  hint: { color: C.faint, fontFamily: F.body, fontSize: 11.5 },
  result: { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingVertical: 10, alignItems: 'center', backgroundColor: '#0f1013' },
  resultText: { color: C.text, fontFamily: F.display, fontSize: 20 },
});
