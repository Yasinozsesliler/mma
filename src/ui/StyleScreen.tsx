// Berber ve dövmeci: saç modeli, saç rengi, sakal ve dövmeler; önizleme ve toplam ücret.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { money } from '../engine/career';
import { applyStyle, hasTattoo, styleCost, stylePrice, TATTOOS, type Tattoo } from '../engine/style';
import type { Appearance, GameState } from '../engine/types';
import { buzz } from '../haptics';
import { L } from '../i18n';
import { Button, Screen, Section, Title } from './components';
import { BEARDS, DEFAULT_LOOK, FighterAvatar, HAIR_COLORS, HAIR_STYLES, NATURAL_HAIR } from './FighterAvatar';
import { openShop, PURCHASES, usePremium } from '../monetization';
import Svg from 'react-native-svg';
import { TATTOO_ART, TattooGlyph } from './tattooArt';
import type { Act } from './GameScreens';
import { C, F } from './theme';

const TATTOO_NAMES: Record<Tattoo, () => string> = {
  omuz: () => L("Omuz"),
  gogus: () => L("Göğüs kartalı"),
  kol: () => L("Kol (tribal)"),
  boyun: () => L("Boyun yıldızı"),
};

export function StyleScreen({ s, act }: { s: GameState; act: Act }) {
  const cur = s.fighter.gorunum ?? DEFAULT_LOOK;
  const [draft, setDraft] = useState<Appearance>({ ...cur });
  const premium = usePremium();
  const pro = premium || !PURCHASES;
  const [msg, setMsg] = useState<string | null>(null);
  const set = (p: Partial<Appearance>) => setDraft((d) => ({ ...d, ...p }));
  const toggleTattoo = (t: Tattoo) =>
    setDraft((d) => {
      if (t === 'omuz') return { ...d, dovme: !d.dovme };
      const list = d.dovmeler ?? [];
      return { ...d, dovmeler: list.includes(t) ? list.filter((x) => x !== t) : [...list, t] };
    });
  const cost = styleCost(s, draft);
  return (
    <Screen
      footer={
        <View style={{ gap: 8 }}>
          <Button
            label={cost ? L("Onayla · {0}", [money(cost)]) : L("Değişiklik yok")}
            icon="content-cut"
            tone="gold"
            disabled={!cost || s.para < cost}
            onPress={() => {
              buzz('basari');
              act((x) => setMsg(applyStyle(x, draft)));
            }}
          />
          <Button label={L("Kariyere dön")} icon="arrow-left" tone="ghost" onPress={() => act((x) => (x.phase = 'hub'))} />
        </View>
      }
    >
      <Title art="salon" kicker={L("BERBER VE DÖVMECİ")} sub={L("Görünüşün senin imzan. Değişiklikler ücretli; dövme silmek pahalıdır.")}>
        {L("Yeni Tarz")}
      </Title>
      <View style={st.preview}>
        <FighterAvatar look={cur} size={90} />
        <Text style={st.arrow}>→</Text>
        <FighterAvatar look={draft} size={120} ring={C.gold} />
      </View>
      {msg ? <Text style={st.msg}>{msg}</Text> : null}
      <Section>{L("SAÇ MODELİ · {0}", [money(stylePrice(s, 'sac'))])}</Section>
      <View style={st.chips}>
        {HAIR_STYLES.filter((h) => (draft.kadin ? true : h.key !== 'atkuyrugu')).map((h) => (
          <Pressable key={h.key} onPress={() => set({ sac: h.key })} style={[st.chip, draft.sac === h.key && st.chipOn]}>
            <Text style={[st.chipText, draft.sac === h.key && { color: '#fff' }]}>{h.ad}</Text>
          </Pressable>
        ))}
      </View>
      <Section>{L("SAÇ RENGİ · {0}", [money(stylePrice(s, 'sacRenk'))])}</Section>
      <View style={st.chips}>
        {HAIR_COLORS.map((c, i) => (
          <Pressable key={c} onPress={() => (i < NATURAL_HAIR || pro ? set({ sacRenk: i }) : undefined)} style={[st.swatch, { backgroundColor: c }, draft.sacRenk === i && st.swatchOn, i >= NATURAL_HAIR && !pro && { opacity: 0.35 }]} />
        ))}
      </View>
      {!draft.kadin ? (
        <>
          <Section>{L("SAKAL · {0}", [money(stylePrice(s, 'sakal'))])}</Section>
          <View style={st.chips}>
            {BEARDS.map((b) => (
              <Pressable key={b.key} onPress={() => set({ sakal: b.key })} style={[st.chip, draft.sakal === b.key && st.chipOn]}>
                <Text style={[st.chipText, draft.sakal === b.key && { color: '#fff' }]}>{b.ad}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      <Section>{L("DÖVMELER · {0} / silme {1}", [money(stylePrice(s, 'dovme')), money(stylePrice(s, 'lazer'))])}</Section>
      <View style={st.chips}>
        {TATTOOS.map((t) => {
          const on = hasTattoo(draft, t);
          return (
            <Pressable key={t} onPress={() => toggleTattoo(t)} style={[st.chip, on && st.chipOn]}>
              <Text style={[st.chipText, on && { color: '#fff' }]}>{on ? '✓ ' : ''}{TATTOO_NAMES[t]()}</Text>
            </Pressable>
          );
        })}
      </View>
      <Section>{L("👑 PREMIUM DESENLER · {0}", [money(stylePrice(s, 'dovme') * 2)])}</Section>
      <Text style={st.premNote}>{pro ? L("Göğsüne büyük bir desen. Yalnız Premium dövüşçüler yaptırabilir.") : L("Bu desenler Premium dövüşçülere özel. Dokun, Premium'a bak.")}</Text>
      <View style={st.arts}>
        {TATTOO_ART.map((t) => {
          const on = draft.desen === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => (pro ? set({ desen: on ? undefined : t.id }) : openShop('dovme'))}
              style={[st.art, on && st.artOn, !pro && { opacity: 0.55 }]}
            >
              <Svg width={40} height={40} viewBox="0 0 40 40">
                <TattooGlyph id={t.id} x={20} y={20} size={30} color={on ? '#fff' : C.text} opacity={0.95} />
              </Svg>
              <Text style={[st.artText, on && { color: '#fff' }]} numberOfLines={1}>
                {pro ? '' : '👑 '}
                {t.ad()}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  preview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginVertical: 8 },
  arrow: { color: C.gold, fontFamily: F.display, fontSize: 26 },
  msg: { color: C.gold, fontFamily: F.semi, fontSize: 13, textAlign: 'center', marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chip: { borderWidth: 1, borderColor: C.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: C.card },
  chipOn: { backgroundColor: C.red, borderColor: C.red },
  chipText: { color: C.dim, fontFamily: F.semi, fontSize: 12 },
  swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: C.gold },
  premNote: { color: C.dim, fontFamily: F.body, fontSize: 12, marginBottom: 8 },
  arts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  art: { width: '31%', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#5b4a1f', borderRadius: 12, paddingVertical: 10, backgroundColor: C.card },
  artOn: { backgroundColor: '#8a6a12', borderColor: C.gold },
  artText: { color: C.dim, fontFamily: F.semi, fontSize: 11.5 },
});
