// Haftanın Vitrini: her hafta 4 kozmetik tek tek satışta (0,99 $). Paketler penceresinde ve dolapta gösterilir.
// Ürünler mağazada bulunmazsa (fiyat yoksa) hiç görünmez.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, G } from 'react-native-svg';
import { sfx } from '../audio';
import { ALL_COSMETICS, equip, playerKit } from '../cosmetics';
import { RARITY, type Cosmetic } from '../engine/cosmetics';
import type { Appearance } from '../engine/types';
import { L } from '../i18n';
import { buy, buyErrorText, fmtLeft, PURCHASES, useNow, useOwned, usePrice } from '../monetization';
import { vitrinNow } from '../monetization/skus';
import { track } from '../analytics';
import { Icon } from './components';
import { DEFAULT_LOOK } from './FighterAvatar';
import { Figure, HIP_H, POSES, type Kit } from './rig';
import { C, F, R } from './theme';

const itemFor = (sku: string) => ALL_COSMETICS.find((x) => x.kaynak.tur === 'vitrin' && x.kaynak.sku === sku);

function Mini({ x, look }: { x: Cosmetic; look: Appearance }) {
  const base = playerKit() as Kit;
  const kit: Kit =
    x.slot === 'sort'
      ? { ...base, shorts: x.renk[0], trim: x.renk[1] ?? base.trim, desen: x.desen, desenRenk: x.desenRenk }
      : { ...base, glove: x.renk[0], gloveTrim: x.renk[1] };
  return (
    <Svg width={74} height={92} viewBox="0 0 100 125">
      <Ellipse cx={50} cy={118} rx={22} ry={4} fill="#000" opacity={0.35} />
      <G transform={`translate(50 ${118 - HIP_H * 1.1}) scale(1.1 1.1)`}>
        <Figure p={POSES.stance} look={look} kit={kit} />
      </G>
    </Svg>
  );
}

function VitrinCard({ sku, look }: { sku: string; look: Appearance }) {
  const x = itemFor(sku);
  const price = usePrice(sku);
  const owned = useOwned();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (!x || !price) return null;
  const have = owned.has(sku);
  const go = async () => {
    if (busy || have) return;
    setBusy(true);
    setMsg('');
    track('vitrin_buy_tap', { sku });
    const r = await buy(sku);
    setBusy(false);
    if (r === 'ok') {
      equip(x);
      sfx('cash');
    } else if (r === 'hata') setMsg(buyErrorText());
  };
  return (
    <View style={[vs.card, { borderColor: RARITY[x.nadir ?? 'epik'].renk }]}>
      <Mini x={x} look={look} />
      <Text style={vs.name} numberOfLines={1}>
        {x.ad}
      </Text>
      <Text style={vs.kind}>{x.slot === 'sort' ? L("Şort") : L("Eldiven")}</Text>
      <Pressable disabled={busy || have} onPress={go} style={({ pressed }) => [vs.btn, have && vs.btnHave, { opacity: busy ? 0.5 : pressed ? 0.8 : 1 }]}>
        {have ? <Icon name="check-bold" size={13} color="#fff" /> : null}
        <Text style={vs.btnText}>{have ? L("SENDE") : price}</Text>
      </Pressable>
      {msg ? <Text style={vs.msg}>{msg}</Text> : null}
    </View>
  );
}

/** Vitrin şeridi. look: önizlemedeki dövüşçünün görünümü. */
export function WeeklyShowcase({ look }: { look?: Appearance }) {
  const now = useNow(60_000);
  const v = vitrinNow(now);
  const anyPrice = usePrice(v.skus[0]);
  if (!PURCHASES || !anyPrice) return null;
  return (
    <View style={vs.wrap}>
      <View style={vs.head}>
        <Icon name="store" size={16} color={C.gold} />
        <Text style={vs.title}>{L("HAFTANIN VİTRİNİ")}</Text>
        <View style={vs.timer}>
          <Icon name="timer-sand" size={12} color="#fff" />
          <Text style={vs.timerT}>{fmtLeft(v.ends - now)}</Text>
        </View>
      </View>
      <Text style={vs.lead}>{L("Her hafta 4 yeni parça, tek tek satışta. Hafta bitince vitrinden kalkar.")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
        {v.skus.map((sku) => (
          <VitrinCard key={sku} sku={sku} look={look ?? DEFAULT_LOOK} />
        ))}
      </ScrollView>
    </View>
  );
}

const vs = StyleSheet.create({
  wrap: { backgroundColor: '#15110a', borderWidth: 1, borderColor: '#5b4a1f', borderRadius: R, padding: 12, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { color: C.gold, fontFamily: F.display, fontSize: 15, letterSpacing: 1.2, flex: 1 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#8a6a12', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  timerT: { color: '#fff', fontFamily: F.bold, fontSize: 11 },
  lead: { color: C.dim, fontFamily: F.body, fontSize: 12 },
  card: { width: 112, alignItems: 'center', backgroundColor: C.card, borderWidth: 1.5, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 6, gap: 2 },
  name: { color: C.text, fontFamily: F.bold, fontSize: 13 },
  kind: { color: C.faint, fontFamily: F.body, fontSize: 11 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#c8902e', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, marginTop: 4 },
  btnHave: { backgroundColor: '#2e9b5f' },
  btnText: { color: '#fff', fontFamily: F.display, fontSize: 13, letterSpacing: 0.5 },
  msg: { color: C.red, fontFamily: F.semi, fontSize: 10.5, textAlign: 'center' },
});
