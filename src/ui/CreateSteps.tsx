// Dövüşçü oluşturmanın seçim adımları: kimlik kartı (ad), ülke, salon ve dövüş geçmişi.
// Uzun liste yerine: üstte seçilenin büyük kartı, altında hızlıca taranan ızgara.
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { rollStartingStats, type NewFighterInput } from '../engine/character';
import { BACKGROUNDS, COUNTRIES } from '../engine/data';
import { gymsFor, type Gym } from '../engine/gyms';
import { lookFor } from '../engine/tale';
import type { Background, StatKey } from '../engine/types';
import { STAT_KEYS, STAT_LABELS } from '../engine/types';
import { L, LOC } from '../i18n';
import { AvatarHD } from './avatarHD';
import { Icon, SLANT, type IconName } from './components';
import { DEFAULT_LOOK } from './FighterAvatar';
import { sfx } from '../audio';
import { C, F } from './theme';

/** ISO kodundan bayrak emojisi (COUNTRIES anahtarları ISO kodudur). */
export const flagEmoji = (k: string) => String.fromCodePoint(...[...k.toUpperCase()].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));

const STAT_ICON: Record<StatKey, IconName> = {
  vurus: 'boxing-glove',
  gures: 'arm-flex',
  yer: 'lock',
  kondisyon: 'heart-pulse',
  cene: 'shield-half-full',
  hiz: 'flash',
  iq: 'brain',
};

const tap = (f: () => void) => () => {
  sfx('click');
  f();
};

/** 10 parçalı ölçek (antrenman, taraftar, salon kalitesi). */
function Meter({ label, v, color, icon }: { label: string; v: number; color: string; icon: IconName }) {
  return (
    <View style={s.meter}>
      <View style={s.meterHead}>
        <Icon name={icon} size={13} color={color} />
        <Text style={s.meterLabel}>{label.toLocaleUpperCase(LOC)}</Text>
        <Text style={[s.meterVal, { color }]}>{v}/10</Text>
      </View>
      <View style={s.segs}>
        {Array.from({ length: 10 }, (_, i) => (
          <View key={i} style={[s.seg, i < v && { backgroundColor: color }]} />
        ))}
      </View>
    </View>
  );
}

/* ---------------- 1. Kimlik ---------------- */

/** Seçimler değiştikçe güncellenen dövüşçü kartı. */
export function IdCard({ inp }: { inp: NewFighterInput }) {
  const c = COUNTRIES[inp.uyruk];
  const ad = inp.ad.trim() || L("Adın");
  const soyad = inp.soyad.trim() || L("Soyadın");
  return (
    <View style={s.idCard}>
      <LinearGradient colors={['#3a0a12', '#120406', '#050506']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={s.idStripe} />
      <View>
        <AvatarHD look={inp.gorunum ?? DEFAULT_LOOK} size={92} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.idKicker}>
          {flagEmoji(inp.uyruk)} {c?.ad.toLocaleUpperCase(LOC)} · {L("AMATÖR")}
        </Text>
        <Text style={[s.idName, SLANT]} numberOfLines={1} adjustsFontSizeToFit>
          {ad.toLocaleUpperCase(LOC)}
        </Text>
        {inp.lakap.trim() ? <Text style={s.idNick} numberOfLines={1}>“{inp.lakap.trim()}”</Text> : null}
        <Text style={[s.idName, SLANT, { color: C.red }]} numberOfLines={1} adjustsFontSizeToFit>
          {soyad.toLocaleUpperCase(LOC)}
        </Text>
        <Text style={s.idRec}>0-0-0</Text>
      </View>
    </View>
  );
}

export function NameInputs({ inp, set, lockSurname }: { inp: NewFighterInput; set: (p: Partial<NewFighterInput>) => void; lockSurname?: boolean }) {
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input label={L("Ad")} value={inp.ad} onChange={(ad) => set({ ad })} />
        {lockSurname ? null : <Input label={L("Soyad")} value={inp.soyad} onChange={(soyad) => set({ soyad })} />}
      </View>
      <Input label={L("Lakap (isteğe bağlı)")} value={inp.lakap} onChange={(lakap) => set({ lakap })} placeholder={L("örn. Demir Yumruk")} />
    </>
  );
}

function Input({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <View style={{ flex: 1, marginBottom: 10 }}>
      <Text style={s.inLabel}>{label.toLocaleUpperCase(LOC)}</Text>
      <TextInput style={s.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.faint} maxLength={22} />
    </View>
  );
}

/** Seçeneklerden biri: eşit genişlikte, eğik, seçili olan dolu. */
export function Segmented<T extends string>({ items, value, onPick, color = C.gold }: { items: { key: T; ad: string; icon?: IconName; color?: string }[]; value: T; onPick: (k: T) => void; color?: string }) {
  return (
    <View style={s.segRow}>
      {items.map((it) => {
        const on = it.key === value;
        const col = it.color ?? color;
        return (
          <Pressable key={it.key} onPress={tap(() => onPick(it.key))} style={[s.segBtn, { borderColor: on ? col : C.border }, on && { backgroundColor: col }]}>
            {it.icon ? <Icon name={it.icon} size={15} color={on ? '#000' : col === C.gold ? C.dim : col} /> : null}
            <Text style={[s.segText, { color: on ? '#000' : col === C.gold ? C.dim : col }]} numberOfLines={1} adjustsFontSizeToFit>
              {it.ad.toLocaleUpperCase(LOC)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------- 2. Ülke ---------------- */

export function CountryStep({ inp, set }: { inp: NewFighterInput; set: (p: Partial<NewFighterInput>) => void }) {
  const k = inp.uyruk;
  const c = COUNTRIES[k];
  const gyms = gymsFor(k);
  const mods = Object.entries(c.mods ?? {}).filter(([, v]) => v) as [StatKey, number][];
  return (
    <>
      <View style={s.hero}>
        <LinearGradient colors={['#1f2430', '#0d0f13']} style={StyleSheet.absoluteFill} />
        <Text style={s.heroFlagBg}>{flagEmoji(k)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={s.heroFlag}>{flagEmoji(k)}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.heroKicker}>{L("UYRUĞUN")}</Text>
            <Text style={[s.heroTitle, SLANT]} numberOfLines={1} adjustsFontSizeToFit>
              {c.ad.toLocaleUpperCase(LOC)}
            </Text>
          </View>
        </View>
        <View style={{ gap: 8, marginTop: 12 }}>
          <Meter label={L("Antrenman")} v={c.egitim} color={C.green} icon="dumbbell" />
          <Meter label={L("Taraftar")} v={c.taraftar} color={C.red} icon="account-group" />
        </View>
        <View style={s.factRow}>
          <Fact icon="chart-line" text={L("+{0} istatistik", [Math.round(c.egitim * 0.6)])} />
          <Fact icon="fire" text={L("{0} popülerlik", [Math.round(c.taraftar * 1.2)])} />
          <Fact icon="whistle" text={L("{0} salon", [gyms.length])} />
          {mods.map(([sk, v]) => (
            <Fact key={sk} icon={STAT_ICON[sk]} text={`${v > 0 ? '+' : ''}${v} ${STAT_LABELS[sk]}`} color={v > 0 ? C.green : C.red} />
          ))}
        </View>
      </View>

      <Input label={L("Memleket (şehir)")} value={inp.memleket} onChange={(memleket) => set({ memleket })} placeholder={L("örn. Erzurum")} />

      <Text style={s.gridHead}>{L("ÜLKE SEÇ")}</Text>
      <View style={s.grid}>
        {Object.entries(COUNTRIES).map(([id, cc]) => {
          const on = id === k;
          return (
            <Pressable key={id} onPress={tap(() => set({ uyruk: id, salonId: gymsFor(id)[0]?.id }))} style={({ pressed }) => [s.tile, on && s.tileOn, pressed && { transform: [{ scale: 0.96 }] }]}>
              <Text style={s.tileFlag}>{flagEmoji(id)}</Text>
              <Text style={[s.tileName, on && { color: C.text }]} numberOfLines={1} adjustsFontSizeToFit>
                {cc.ad.replace(/\s*\(.*\)/, '')}
              </Text>
              <View style={s.tileBars}>
                <View style={[s.tileBar, { width: `${cc.egitim * 10}%`, backgroundColor: C.green }]} />
              </View>
              <View style={s.tileBars}>
                <View style={[s.tileBar, { width: `${cc.taraftar * 10}%`, backgroundColor: C.red }]} />
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={s.legend}>
        <View style={[s.legendDot, { backgroundColor: C.green }]} />
        <Text style={s.legendText}>{L("Antrenman")}</Text>
        <View style={[s.legendDot, { backgroundColor: C.red, marginLeft: 12 }]} />
        <Text style={s.legendText}>{L("Taraftar")}</Text>
      </View>
    </>
  );
}

function Fact({ icon, text, color = C.dim }: { icon: IconName; text: string; color?: string }) {
  return (
    <View style={s.fact}>
      <Icon name={icon} size={13} color={color} />
      <Text style={[s.factText, { color }]}>{text}</Text>
    </View>
  );
}

/* ---------------- 3. Salon ---------------- */

export function GymStep({ inp, set }: { inp: NewFighterInput; set: (p: Partial<NewFighterInput>) => void }) {
  const gyms = gymsFor(inp.uyruk);
  return (
    <View style={{ gap: 10 }}>
      {gyms.map((g) => (
        <GymCard key={g.id} g={g} on={inp.salonId === g.id} onPress={() => set({ salonId: g.id })} />
      ))}
    </View>
  );
}

function GymCard({ g, on, onPress }: { g: Gym; on: boolean; onPress: () => void }) {
  const col = on ? C.red : C.dim;
  const coach = lookFor({ id: `hoca-${g.id}`, uyruk: COUNTRIES[g.ulke]?.ad ?? g.ulke });
  return (
    <Pressable onPress={tap(onPress)} style={({ pressed }) => [s.gym, { borderColor: on ? C.red : C.border }, pressed && { transform: [{ scale: 0.985 }] }]}>
      <LinearGradient colors={on ? ['#3a0a12', '#100306'] : ['#15171c', '#0a0b0d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <AvatarHD look={coach} size={on ? 74 : 58} ring={on ? C.red : '#3a3f4a'} />
        <View style={{ flex: 1 }}>
          <Text style={[s.gymName, SLANT, { color: on ? C.text : '#d5d8de' }]} numberOfLines={2}>
            {g.salon.toLocaleUpperCase(LOC)}
          </Text>
          <Text style={s.gymCoach}>
            <Icon name="whistle" size={12} color={C.faint} /> {g.antrenor}
          </Text>
        </View>
        <Icon name={on ? 'check-circle' : 'circle-outline'} size={24} color={col} />
      </View>
      <View style={s.gymStats}>
        <View style={s.gymStat}>
          <Text style={s.gymStatLabel}>{L("KALİTE")}</Text>
          <View style={s.segs}>
            {Array.from({ length: 10 }, (_, i) => (
              <View key={i} style={[s.seg, i < g.kalite && { backgroundColor: g.kalite >= 7 ? C.gold : g.kalite >= 4 ? C.green : C.dim }]} />
            ))}
          </View>
        </View>
        <View style={s.gymChip}>
          <Icon name={STAT_ICON[g.uzmanlik]} size={14} color={C.gold} />
          <Text style={s.gymChipText}>{STAT_LABELS[g.uzmanlik]}</Text>
        </View>
        <View style={s.gymChip}>
          <Icon name="cash" size={14} color={C.dim} />
          <Text style={[s.gymChipText, { color: C.dim }]}>${(g.kalite * 40).toLocaleString(LOC)}</Text>
        </View>
      </View>
      {on ? <Text style={s.gymDesc}>{g.aciklama}</Text> : null}
    </Pressable>
  );
}

/* ---------------- 6. Dövüş geçmişi ---------------- */

export const BRANCH_THEME: Record<Background, { color: string; icon: IconName }> = {
  boks: { color: '#e63946', icon: 'boxing-glove' },
  muaythai: { color: '#ff7b25', icon: 'fire' },
  kickboks: { color: '#ffd23f', icon: 'flash' },
  gures: { color: '#3a86ff', icon: 'arm-flex' },
  judo: { color: '#e9ecf5', icon: 'karate' },
  bjj: { color: '#9b5de5', icon: 'lock' },
  sambo: { color: '#c1121f', icon: 'paw' },
  kyokushin: { color: '#2ec4b6', icon: 'hand-back-right' },
  sokak: { color: '#8d99ae', icon: 'city-variant-outline' },
};

const diffColor = (z: string) => (z === L("Kolay") ? C.green : z === L("Orta") ? C.gold : C.red);

export function BackgroundStep({ inp, set }: { inp: NewFighterInput; set: (p: Partial<NewFighterInput>) => void }) {
  const b = inp.gecmis;
  const info = BACKGROUNDS[b];
  const th = BRANCH_THEME[b];
  const preview = rollStartingStats(inp, false);
  return (
    <>
      <View style={s.grid}>
        {(Object.keys(BACKGROUNDS) as Background[]).map((k) => {
          const t = BRANCH_THEME[k];
          const on = k === b;
          return (
            <Pressable
              key={k}
              onPress={tap(() => set({ gecmis: k }))}
              style={({ pressed }) => [s.bTile, { borderColor: on ? t.color : C.border }, on && { backgroundColor: t.color + '26' }, pressed && { transform: [{ scale: 0.96 }] }]}
            >
              <Icon name={t.icon} size={26} color={on ? t.color : t.color + 'bb'} />
              <Text style={[s.bTileName, { color: on ? C.text : C.dim }]} numberOfLines={2}>
                {BACKGROUNDS[k].ad.toLocaleUpperCase(LOC)}
              </Text>
              <View style={[s.bDiff, { backgroundColor: diffColor(BACKGROUNDS[k].zorluk) }]} />
            </Pressable>
          );
        })}
      </View>

      <View style={[s.bPanel, { borderColor: th.color }]}>
        <LinearGradient colors={[th.color + '38', '#0c0d10']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 0.5 }} style={StyleSheet.absoluteFill} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={[s.bIcon, { borderColor: th.color, backgroundColor: th.color + '22' }]}>
            <Icon name={th.icon} size={28} color={th.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.bTitle, SLANT, { color: th.color }]}>{info.ad.toLocaleUpperCase(LOC)}</Text>
            <Text style={s.bSub}>{info.aciklama}</Text>
          </View>
          <View style={[s.bDiffPill, { borderColor: diffColor(info.zorluk) }]}>
            <Text style={[s.bDiffText, { color: diffColor(info.zorluk) }]}>{info.zorluk.toLocaleUpperCase(LOC)}</Text>
          </View>
        </View>

        <View style={{ gap: 6, marginTop: 12 }}>
          <Line icon="arrow-up-bold-circle" color={C.green} label={L("Güçlü")} text={info.guclu} />
          <Line icon="alert-octagon" color={C.red} label={L("Zayıf")} text={info.zayif} />
          <Line icon="target" color={th.color} label={L("Plan")} text={info.plan} />
        </View>

        <Text style={s.bStatsHead}>{L("BAŞLANGIÇ GÜCÜN (ZAR ±3)")}</Text>
        {STAT_KEYS.map((sk) => {
          const m = info.mods[sk] ?? 0;
          return (
            <View key={sk} style={s.bStat}>
              <Icon name={STAT_ICON[sk]} size={14} color={C.faint} />
              <Text style={s.bStatLabel}>{STAT_LABELS[sk]}</Text>
              <View style={s.bBar}>
                <View style={[s.bFill, { width: `${preview[sk]}%`, backgroundColor: th.color }]} />
              </View>
              <Text style={s.bStatVal}>{preview[sk]}</Text>
              <Text style={[s.bMod, { color: m > 0 ? C.green : m < 0 ? C.red : C.faint }]}>{m ? `${m > 0 ? '+' : ''}${m}` : '·'}</Text>
            </View>
          );
        })}
        <Text style={s.bDetail}>{info.detay}</Text>
      </View>
    </>
  );
}

function Line({ icon, color, label, text }: { icon: IconName; color: string; label: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <Icon name={icon} size={16} color={color} />
      <Text style={s.lineText}>
        <Text style={{ color, fontFamily: F.bold }}>{label}: </Text>
        {text}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  // Kimlik kartı
  idCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, paddingLeft: 18, borderRadius: 12, borderWidth: 1, borderColor: '#5a1520', overflow: 'hidden', marginBottom: 14 },
  idStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: C.red },
  idKicker: { color: C.dim, fontFamily: F.semi, fontSize: 11, letterSpacing: 1.2 },
  idName: { color: C.text, fontFamily: F.display, fontSize: 28, lineHeight: 32 },
  idNick: { color: C.gold, fontFamily: F.displayMed, fontSize: 14 },
  idRec: { color: C.faint, fontFamily: F.display, fontSize: 12, letterSpacing: 2, marginTop: 2 },
  inLabel: { color: C.faint, fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.4, marginBottom: 5 },
  input: { backgroundColor: '#0f1115', borderRadius: 8, borderWidth: 1, borderColor: '#262a33', color: C.text, paddingHorizontal: 12, paddingVertical: 11, fontFamily: F.semi, fontSize: 16 },
  segRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  segBtn: { flex: 1, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, paddingHorizontal: 4, borderRadius: 6, borderWidth: 1, backgroundColor: '#0f1115', transform: [{ skewX: '-8deg' }] },
  segText: { fontFamily: F.display, fontSize: 14, letterSpacing: 0.8 },
  // Ülke
  hero: { borderRadius: 12, borderWidth: 1, borderColor: '#2b303b', padding: 14, overflow: 'hidden', marginBottom: 14 },
  heroFlagBg: { position: 'absolute', right: -20, top: -30, fontSize: 150, opacity: 0.12 },
  heroFlag: { fontSize: 52, lineHeight: 62 },
  heroKicker: { color: C.faint, fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.6 },
  heroTitle: { color: C.text, fontFamily: F.display, fontSize: 30, lineHeight: 36 },
  meter: { gap: 4 },
  meterHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meterLabel: { flex: 1, color: C.dim, fontFamily: F.semi, fontSize: 11, letterSpacing: 1.2 },
  meterVal: { fontFamily: F.display, fontSize: 13 },
  segs: { flexDirection: 'row', gap: 3 },
  seg: { flex: 1, height: 7, borderRadius: 2, backgroundColor: '#242832' },
  factRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ffffff0d', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  factText: { fontFamily: F.semi, fontSize: 11.5 },
  gridHead: { color: C.faint, fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.6, marginTop: 4, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  tile: { width: '31.5%', alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1, borderColor: C.border, backgroundColor: '#0f1115' },
  tileOn: { borderColor: C.red, borderWidth: 2, backgroundColor: '#2a0a0f' },
  tileFlag: { fontSize: 30, lineHeight: 36 },
  tileName: { color: C.dim, fontFamily: F.display, fontSize: 13, letterSpacing: 0.4 },
  tileBars: { alignSelf: 'stretch', height: 3, borderRadius: 2, backgroundColor: '#20232b', overflow: 'hidden' },
  tileBar: { height: 3, borderRadius: 2 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'center', marginBottom: 6 },
  legendDot: { width: 8, height: 3, borderRadius: 2 },
  legendText: { color: C.faint, fontFamily: F.body, fontSize: 11 },
  // Salon
  gym: { borderRadius: 12, borderWidth: 1.5, padding: 12, overflow: 'hidden' },
  gymName: { fontFamily: F.display, fontSize: 19, lineHeight: 23 },
  gymCoach: { color: C.dim, fontFamily: F.medium, fontSize: 13, marginTop: 2 },
  gymStats: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  gymStat: { flex: 1, gap: 4 },
  gymStatLabel: { color: C.faint, fontFamily: F.semi, fontSize: 10, letterSpacing: 1.4 },
  gymChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#2b303b', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  gymChipText: { color: C.gold, fontFamily: F.semi, fontSize: 12 },
  gymDesc: { color: '#c9ccd3', fontFamily: F.body, fontSize: 13, lineHeight: 19, marginTop: 10, fontStyle: 'italic' },
  // Dövüş geçmişi
  bTile: { width: '31.5%', alignItems: 'center', gap: 6, paddingTop: 12, paddingBottom: 10, borderRadius: 10, borderWidth: 1.5, backgroundColor: '#0f1115' },
  bTileName: { fontFamily: F.display, fontSize: 13, lineHeight: 16, letterSpacing: 0.6, paddingHorizontal: 4, textAlign: 'center' },
  bDiff: { width: 18, height: 3, borderRadius: 2 },
  bPanel: { borderRadius: 12, borderWidth: 1.5, padding: 14, overflow: 'hidden', marginBottom: 6 },
  bIcon: { width: 50, height: 50, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  bTitle: { fontFamily: F.display, fontSize: 26, lineHeight: 30 },
  bSub: { color: C.dim, fontFamily: F.body, fontSize: 12.5, lineHeight: 17 },
  bDiffPill: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  bDiffText: { fontFamily: F.display, fontSize: 11, letterSpacing: 1 },
  lineText: { flex: 1, color: '#d5d8de', fontFamily: F.body, fontSize: 13, lineHeight: 18 },
  bStatsHead: { color: C.faint, fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.6, marginTop: 14, marginBottom: 6 },
  bStat: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 3 },
  bStatLabel: { width: 72, color: C.dim, fontFamily: F.medium, fontSize: 12.5 },
  bBar: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#1d2027', overflow: 'hidden' },
  bFill: { height: 8, borderRadius: 4 },
  bStatVal: { width: 26, textAlign: 'right', color: C.text, fontFamily: F.display, fontSize: 14 },
  bMod: { width: 28, textAlign: 'right', fontFamily: F.semi, fontSize: 11 },
  bDetail: { color: C.dim, fontFamily: F.body, fontSize: 12.5, lineHeight: 18, marginTop: 12 },
});
