// Kariyer sekmesinin bölümleri (Bugün · Yol · Ekip · Haberler) ve aşağı inildiğinde altta duran dövüş düğmesi.
// Uzun tek sayfa yerine her bölüm kısa kalır; asıl iş (dövüş ayarlamak) hiçbir zaman kaydırmanın altında kaybolmaz.
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { sfx } from '../audio';
import { Icon, type IconName } from './components';
import { C, F } from './theme';

export type SubItem<K extends string> = { key: K; label: string; icon: IconName; badge?: number | string | null };

export function HubSubTabs<K extends string>({ items, value, onChange }: { items: SubItem<K>[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={st.bar}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable
            key={it.key}
            onPress={() => {
              if (on) return;
              sfx('click');
              onChange(it.key);
            }}
            style={[st.item, on && st.itemOn]}
            hitSlop={4}
          >
            {on ? <LinearGradient colors={[C.gold, C.goldDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
            <Icon name={it.icon} size={15} color={on ? '#1a1405' : C.dim} />
            <Text style={[st.label, on && { color: '#1a1405' }]} numberOfLines={1}>
              {it.label}
            </Text>
            {it.badge && !on ? <Text style={st.badge}>{it.badge}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Aşağı inildiğinde ya da başka bölümdeyken altta duran ince dövüş düğmesi. */
export function StickyFight({ title, sub, disabled, onPress }: { title: string; sub: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        sfx('click');
        onPress();
      }}
      style={({ pressed }) => [st.fight, disabled && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <LinearGradient colors={['#e1222f', '#8f0d17']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Icon name="boxing-glove" size={20} color="#fff" />
      <View style={{ flex: 1 }}>
        <Text style={st.fightT} numberOfLines={1}>
          {title}
        </Text>
        <Text style={st.fightS} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Icon name="chevron-right" size={22} color="#fff" />
    </Pressable>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 6, backgroundColor: '#0c0d11', borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 4, marginBottom: 14 },
  item: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: 10, overflow: 'hidden' },
  itemOn: { shadowColor: C.gold, shadowOpacity: 0.4, shadowRadius: 8, elevation: 3 },
  label: { color: C.dim, fontFamily: F.display, fontSize: 12, letterSpacing: 0.6 },
  badge: { position: 'absolute', top: 3, right: 5, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: C.red, color: '#fff', fontFamily: F.bold, fontSize: 10, textAlign: 'center', lineHeight: 16, overflow: 'hidden', paddingHorizontal: 3 },
  fight: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#ff5a66' },
  fightT: { color: '#fff', fontFamily: F.display, fontSize: 15, letterSpacing: 1 },
  fightS: { color: '#ffd9dc', fontFamily: F.body, fontSize: 11.5 },
});
