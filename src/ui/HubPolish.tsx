// Kariyer ana ekranı düzeni: "Sıradaki hedef" kartı (sıralamada bir üstündeki rakip) ve Bugün bölümünün
// tek satırlık kısayolları (Telefon · Dinlen · Dövüş Sporları). Kartlar sade; renk yalnızca işe yarayan yerde.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { weeklyBusinessIncome } from '../engine/economy';
import { fmtFollowers, followers } from '../engine/fame';
import { phoneAlerts } from '../engine/phone';
import { weeklyStaffCost } from '../engine/staff';
import { canBook, sportsOpen } from '../engine/sportLeague';
import type { GameState, Opponent } from '../engine/types';
import { L } from '../i18n';
import { Icon, type IconName } from './components';
import type { Act } from './GameScreens';
import { C, F } from './theme';

function target(s: GameState): { o: Opponent; kemer: boolean } | null {
  const b = s.bolum;
  if (!b || s.stage === 'amator' || s.efsane) return null;
  if (s.sampiyon) {
    const o = b.liste.find((x) => x.rank === 1);
    return o ? { o, kemer: true } : null;
  }
  if (s.rank === 1 && b.sampiyon) return { o: b.sampiyon, kemer: true };
  if (!s.rank) {
    const o = [...b.liste].filter((x) => x.rank != null).sort((a, c) => (c.rank ?? 0) - (a.rank ?? 0))[0];
    return o ? { o, kemer: false } : null;
  }
  const o = b.liste.find((x) => x.rank === s.rank! - 1);
  return o ? { o, kemer: false } : null;
}

/** Sıralamada hemen üstündeki rakip: oyuncuya somut bir hedef verir. Dokununca dövüş ayarlanır. */
export function NextTarget({ s, onPress, disabled }: { s: GameState; onPress: () => void; disabled?: boolean }) {
  const t = target(s);
  if (!t) return null;
  const { o, kemer } = t;
  const r = o.rekor;
  const what = s.sampiyon
    ? L("1 numaralı rakip · kemerini korumalısın")
    : kemer
      ? L("Şampiyon · yenersen kemer senin")
      : s.rank
        ? L("Yenersen #{0} olursun", [s.rank - 1])
        : L("Yenersen sıralamaya girersin");
  return (
    <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [n.box, kemer && { borderColor: C.gold + '99' }, pressed && { opacity: 0.85 }]}>
      <View style={[n.rank, kemer && { backgroundColor: '#2a2210' }]}>
        {kemer ? <Icon name="trophy" size={18} color={C.gold} /> : <Text style={n.rankT}>#{o.rank ?? '–'}</Text>}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={n.k}>{L("SIRADAKİ HEDEF")}</Text>
        <Text style={n.name} numberOfLines={1}>
          {o.ad} “{o.lakap}” {o.soyad}
        </Text>
        <Text style={[n.sub, kemer && { color: C.gold }]} numberOfLines={1}>
          {r.g}-{r.m}-{r.b} · {what}
        </Text>
      </View>
      <Icon name="chevron-right" size={20} color={C.faint} />
    </Pressable>
  );
}

function Tile({ icon, label, sub, color, badge, onPress }: { icon: IconName; label: string; sub: string; color: string; badge?: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={({ pressed }) => [n.tile, pressed && { borderColor: color }]}>
      <View style={[n.tileIc, { backgroundColor: color + '22' }]}>
        <Icon name={icon} size={20} color={color} />
        {badge ? (
          <View style={n.badge}>
            <Text style={n.badgeT}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={n.tileT} numberOfLines={1}>
        {label}
      </Text>
      <Text style={n.tileS} numberOfLines={1}>
        {sub}
      </Text>
    </Pressable>
  );
}

/** Bugün kısayolları: Telefon, Dinlen ve (açıksa) Dövüş Sporları tek satırda. */
export function TodayRow({ s, act, onPhone, onRest }: { s: GameState; act: Act; onPhone: () => void; onRest: () => void }) {
  const unread = (s.dm?.liste ?? []).filter((m) => !m.okundu).length + phoneAlerts(s).length;
  const yarali = s.sakatliklar.length > 0;
  const hcol = yarali || s.saglik < 50 ? C.red : s.saglik < 80 ? C.orange : C.green;
  const lig = sportsOpen(s) && canBook(s) && !s.sporDavet;
  return (
    <View style={n.row}>
      <Tile icon="cellphone" label={L("Telefon")} sub={unread ? L("{0} yeni", [unread]) : L("Mesajlar")} color="#36d17a" badge={unread} onPress={onPhone} />
      <Tile
        icon={yarali ? 'bandage' : 'bed'}
        label={L("Dinlen")}
        sub={yarali ? L("{0} sakatlık", [s.sakatliklar.length]) : L("Sağlık {0}", [s.saglik])}
        color={hcol}
        onPress={onRest}
      />
      {lig ? <Tile icon="boxing-glove" label={L("Ligler")} sub={L("Maç alabilirsin")} color="#d4a017" onPress={() => act((x) => (x.phase = 'sporLig'))} /> : null}
    </View>
  );
}

/** Hayat sekmesinin başı: şöhret, takipçi ve haftalık para akışı tek bakışta. */
export function LifeSummary({ s }: { s: GameState }) {
  const pop = Math.round(s.populerlik);
  const gelir = weeklyBusinessIncome(s);
  const gider = weeklyStaffCost(s);
  const net = gelir - gider;
  const seviye = pop >= 80 ? L("Süperstar") : pop >= 60 ? L("Ünlü") : pop >= 40 ? L("Tanınıyor") : pop >= 20 ? L("Yükselen isim") : L("Henüz tanınmıyor");
  const cells = [
    { ad: L("TAKİPÇİ"), val: fmtFollowers(followers(s)), renk: C.gold },
    { ad: L("PARA"), val: `$${fmtFollowers(s.para)}`, renk: s.para < 0 ? C.red : C.green },
    { ad: L("HAFTALIK"), val: gelir || gider ? `${net >= 0 ? '+' : '-'}$${fmtFollowers(Math.abs(net))}` : '—', renk: net > 0 ? C.green : net < 0 ? C.red : C.dim },
  ];
  return (
    <View style={n.life}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={n.k}>{L("ŞÖHRET")}</Text>
        <Text style={n.lifeLvl}>{seviye}</Text>
      </View>
      <View style={n.popBar}>
        <View style={{ width: `${Math.min(100, Math.max(2, pop))}%`, height: 6, borderRadius: 3, backgroundColor: C.gold }} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        {cells.map((c) => (
          <View key={c.ad} style={{ flex: 1 }}>
            <Text style={n.k}>{c.ad}</Text>
            <Text style={[n.lifeVal, { color: c.renk }]} numberOfLines={1} adjustsFontSizeToFit>
              {c.val}
            </Text>
          </View>
        ))}
      </View>
      <Text style={n.lifeHint}>{L("Ev, memleket ve sosyal medya şöhretini büyütür; şöhret arttıkça teklifler ve sponsorlar da büyür.")}</Text>
    </View>
  );
}

const n = StyleSheet.create({
  life: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 14, marginTop: 12 },
  lifeLvl: { color: C.gold, fontFamily: F.bold, fontSize: 13 },
  popBar: { height: 6, borderRadius: 3, backgroundColor: C.cardAlt, marginTop: 6 },
  lifeVal: { fontFamily: F.display, fontSize: 20, marginTop: 2 },
  lifeHint: { color: C.faint, fontFamily: F.body, fontSize: 11.5, lineHeight: 16, marginTop: 10 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 12, padding: 12, marginTop: 10 },
  rank: { width: 44, height: 44, borderRadius: 10, backgroundColor: C.cardAlt, alignItems: 'center', justifyContent: 'center' },
  rankT: { color: C.text, fontFamily: F.display, fontSize: 17 },
  k: { color: C.faint, fontFamily: F.bold, fontSize: 10.5, letterSpacing: 1.2 },
  name: { color: C.text, fontFamily: F.bold, fontSize: 14.5, marginTop: 1 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12, marginTop: 1 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tile: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 6 },
  tileIc: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  tileT: { color: C.text, fontFamily: F.bold, fontSize: 12.5 },
  tileS: { color: C.dim, fontFamily: F.semi, fontSize: 11, marginTop: 1 },
  badge: { position: 'absolute', top: -3, right: -5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeT: { color: '#fff', fontFamily: F.bold, fontSize: 10.5 },
});
