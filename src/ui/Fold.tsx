// Açılır bölüm: ekranı kısa tutmak için ikincil bilgiler varsayılan kapalı, oyuncu isterse açar.
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './components';
import { C, F } from './theme';

export function Fold({ title, icon, badge, children, start = false }: { title: string; icon: IconName; badge?: string; children: ReactNode; start?: boolean }) {
  const [open, setOpen] = useState(start);
  return (
    <View style={st.box}>
      <Pressable onPress={() => setOpen((v) => !v)} style={({ pressed }) => [st.head, pressed && { opacity: 0.8 }]}>
        <Icon name={icon} size={17} color={C.gold} />
        <Text style={st.title}>{title}</Text>
        {badge ? <Text style={st.badge}>{badge}</Text> : null}
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={C.dim} />
      </Pressable>
      {open ? <View style={st.body}>{children}</View> : null}
    </View>
  );
}

const st = StyleSheet.create({
  box: { borderWidth: 1, borderColor: '#2a2d34', borderRadius: 12, backgroundColor: '#111216', marginBottom: 10, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 12 },
  title: { flex: 1, color: C.text, fontFamily: F.display, fontSize: 14, letterSpacing: 0.6 },
  badge: { color: '#111', backgroundColor: C.gold, fontFamily: F.display, fontSize: 11, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 9, overflow: 'hidden' },
  body: { paddingHorizontal: 10, paddingBottom: 10 },
});
