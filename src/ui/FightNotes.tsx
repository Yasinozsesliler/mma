// Dövüş ekranında "Bu gece etkili olanlar": kamp ve dövüş haftası kararlarının maça etkisi.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FightNote } from '../engine/fightNotes';
import { L } from '../i18n';
import { Icon, type IconName } from './components';
import { C, F } from './theme';

export function FightNotes({ notes, collapsible }: { notes?: FightNote[]; collapsible?: boolean }) {
  const [open, setOpen] = useState(!collapsible);
  if (!notes?.length) return null;
  const good = notes.filter((n) => n.yon > 0).length;
  const bad = notes.filter((n) => n.yon < 0).length;
  return (
    <View style={fn.box}>
      <Pressable disabled={!collapsible} onPress={() => setOpen(!open)} style={fn.head}>
        <Icon name="lightbulb-on-outline" size={16} color={C.gold} />
        <Text style={fn.title}>{L("BU GECE ETKİLİ OLANLAR")}</Text>
        <Text style={[fn.cnt, { color: C.green }]}>{`▲${good}`}</Text>
        <Text style={[fn.cnt, { color: C.red }]}>{`▼${bad}`}</Text>
        {collapsible ? <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={C.dim} /> : null}
      </Pressable>
      {open
        ? notes.map((n, i) => {
            const c = n.yon > 0 ? C.green : n.yon < 0 ? C.red : C.dim;
            return (
              <View key={i} style={fn.row}>
                <Icon name={n.ikon as IconName} size={15} color={c} />
                <Text style={fn.text}>{n.metin}</Text>
              </View>
            );
          })
        : null}
    </View>
  );
}

const fn = StyleSheet.create({
  box: { backgroundColor: '#121317', borderWidth: 1, borderColor: '#2a2d34', borderRadius: 8, padding: 10, gap: 6, marginBottom: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { flex: 1, color: C.gold, fontFamily: F.display, fontSize: 13, letterSpacing: 1 },
  cnt: { fontFamily: F.display, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  text: { flex: 1, color: C.text, fontFamily: F.body, fontSize: 12.5, lineHeight: 17 },
});
