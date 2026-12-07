// Dövüşçü oluşturmanın seçim adımları: dövüşçü kartı (ad), ülke, salon ve dövüş geçmişi.
// Premium görünüm: metalik altın çerçeveler, kart oyunu tarzı genel güç (GNL), bayraklı kutular, hoca portreli salon kartları,
// branş için radar grafiği. Uzun liste yerine üstte seçilenin büyük kartı, altında hızlı taranan ızgara.
import { LinearGradient } from 'expo-linear-gradient';
import { shade } from './rigMath';
import { Carbon, GymPlateBg, METAL, MetalIdCard, MetalPlate, OctBadge, type BadgeKind, type MetalKind, type PlateTier } from './metalUi';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line as SvgLine, Polygon, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { sfx } from '../audio';
import { rollStartingStats, type NewFighterInput } from '../engine/character';
import { BACKGROUNDS, COUNTRIES, WEIGHT_CLASSES, WEIGHT_MODS } from '../engine/data';
import { playerKit, useCosmetics } from '../cosmetics';
import { Standing } from './NewCareer';
import { gymsFor, type Gym } from '../engine/gyms';
import { BASE_BOY, heightMods, heightOptions } from '../engine/tale';
import type { Background, StatKey, Stats, WeightClass } from '../engine/types';
import { STAT_KEYS, STAT_LABELS } from '../engine/types';
import { L, LOC } from '../i18n';
import { Icon, SLANT, type IconName } from './components';
import { DEFAULT_LOOK } from './FighterAvatar';
import { C, F } from './theme';

/** ISO kodundan bayrak emojisi (COUNTRIES anahtarları ISO kodudur). */
export const flagEmoji = (k: string) => String.fromCodePoint(...[...k.toUpperCase()].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));

/** Metalik altın: açık-koyu-açık bantlar parlama hissi verir. */
const GOLD = ['#fff1c1', '#e7b94e', '#8a5f17', '#f3cf6b', '#a8761f'] as const;
const STEEL = ['#4a505c', '#262a32', '#3a3f4a', '#1b1e24'] as const;

const STAT_ICON: Record<StatKey, IconName> = {
  vurus: 'boxing-glove',
  gures: 'arm-flex',
  yer: 'lock',
  kondisyon: 'heart-pulse',
  cene: 'shield-half-full',
  hiz: 'flash',
  iq: 'brain',
};

/** Radar ve küçük kutular için kısa etiket: çevrilmiş adın ilk 3 harfi (VUR, GÜR, KON…). */
const short = (k: StatKey) => STAT_LABELS[k].toLocaleUpperCase(LOC).slice(0, 3);

const tap = (f: () => void) => () => {
  sfx('click');
  f();
};

const ovr = (st: Stats) => Math.round(STAT_KEYS.reduce((a, k) => a + st[k], 0) / STAT_KEYS.length);

/** Degrade çerçeve: seçiliyse altın (ya da verilen renk), değilse koyu çelik. İçerik koyu zeminde. */
function Frame({ on, children, style, inner, radius = 14, color }: { on?: boolean; children: ReactNode; style?: ViewStyle; inner?: ViewStyle; radius?: number; color?: string }) {
  const colors = on ? (color ? ([color, color + '66', color] as const) : GOLD) : STEEL;
  return (
    <View style={[{ borderRadius: radius }, on && { shadowColor: color ?? '#e7b94e', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 8 }, style]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius, padding: on ? 2 : 1 }}>
        <View style={[{ borderRadius: radius - 1.5, overflow: 'hidden', backgroundColor: '#0a0b0e' }, inner]}>{children}</View>
      </LinearGradient>
    </View>
  );
}

/** Kartın üstünden geçen ince parlama. */
const Sheen = () => (
  <LinearGradient
    colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)']}
    locations={[0, 0.35, 1]}
    start={{ x: 0, y: 0 }}
    end={{ x: 0.6, y: 1 }}
    style={StyleSheet.absoluteFill}
    pointerEvents="none"
  />
);

const Kicker = ({ children }: { children: string }) => (
  <View style={s.kickRow}>
    <View style={s.kickBar} />
    <Text style={s.kick}>{children}</Text>
    <View style={[s.kickBar, { flex: 1, opacity: 0.25 }]} />
  </View>
);

/** Yuvarlak puan rozeti (kart oyunlarındaki gibi). */
function Rating({ v, label, color = C.gold, size = 58 }: { v: number | string; label: string; color?: string; size?: number }) {
  return (
    <View style={{ alignItems: 'center', gap: 5 }}>
      <View style={[s.rating, { width: size, height: size, borderRadius: size / 2, borderColor: color }]}>
        <LinearGradient colors={[color + '33', '#0000']} style={StyleSheet.absoluteFill} />
        <Text style={[s.ratingV, { color, fontSize: size * 0.42, lineHeight: size * 0.5 }]}>{v}</Text>
      </View>
      <Text style={s.ratingL} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/* ---------------- 1. Kimlik ---------------- */

/** Kart oyunu tarzı dövüşçü kartı: seçimler değiştikçe güncellenir. */
export function IdCard({ inp }: { inp: NewFighterInput }) {
  const c = COUNTRIES[inp.uyruk];
  const ad = inp.ad.trim() || L("Adın");
  const soyad = inp.soyad.trim() || L("Soyadın");
  const g = ovr(rollStartingStats(inp, false));
  const alt = `${inp.lakap.trim() ? `“${inp.lakap.trim().toLocaleUpperCase(LOC)}” · ` : ''}${c?.ad.toLocaleUpperCase(LOC)} · ${L("AMATÖR")} · 0-0-0`;
  return (
    <MetalIdCard
      ovr={g}
      kod={inp.uyruk.toUpperCase()}
      siklet={WEIGHT_CLASSES[inp.siklet]?.ad.toLocaleUpperCase(LOC) ?? ''}
      ad={ad.toLocaleUpperCase(LOC)}
      soyad={soyad.toLocaleUpperCase(LOC)}
      alt={alt}
      ulke={c?.ad ?? ''}
    />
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
      <View style={s.inputWrap}>
        <Carbon op={0.9} />
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']} style={s.inputShade} />
        <TextInput style={s.input} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.faint} maxLength={22} disableFullscreenUI autoCorrect={false} returnKeyType="done" />
      </View>
    </View>
  );
}

/** Eşit genişlikte seçenekler; seçili olan metalik altın (ya da kendi rengi). */
export function Segmented<T extends string>({ items, value, onPick }: { items: { key: T; ad: string; icon?: IconName; color?: string; metal?: MetalKind }[]; value: T; onPick: (k: T) => void }) {
  const deco = items.length <= 2;
  return (
    <View style={s.segRow}>
      {items.map((it) => {
        const on = it.key === value;
        const kind: MetalKind = it.metal ?? (it.color ? 'kirmizi' : 'altin');
        const fg = on ? METAL[kind].fgOn : METAL[kind].fgOff;
        return (
          <Pressable key={it.key} onPress={tap(() => onPick(it.key))} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.97 }] }]}>
            <MetalPlate kind={kind} on={on}>
              {deco ? <View style={[s.segDeco, { backgroundColor: fg }]} /> : null}
              {it.icon ? <Icon name={it.icon} size={15} color={fg} /> : null}
              <Text style={[s.segText, { color: fg }, on && s.segTextOn]} numberOfLines={1} adjustsFontSizeToFit>
                {it.ad.toLocaleUpperCase(LOC)}
              </Text>
              {deco ? <View style={[s.segDeco, { backgroundColor: fg }]} /> : null}
            </MetalPlate>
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
      <Frame on style={{ marginBottom: 16 }}>
        <LinearGradient colors={['#1b1f28', '#08090b']} style={StyleSheet.absoluteFill} />
        <Text style={s.heroFlagBg}>{flagEmoji(k)}</Text>
        <LinearGradient colors={['rgba(8,9,11,0.15)', 'rgba(8,9,11,0.94)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        <Sheen />
        <View style={{ padding: 16 }}>
          <Text style={s.heroKicker}>{L("UYRUĞUN")}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={s.heroFlag}>{flagEmoji(k)}</Text>
            <Text style={[s.heroTitle, SLANT]} numberOfLines={1} adjustsFontSizeToFit>
              {c.ad.toLocaleUpperCase(LOC)}
            </Text>
          </View>
          <View style={s.ratingRow}>
            <Rating v={c.egitim} label={L("ANTRENMAN")} color={C.green} size={56} />
            <Rating v={c.taraftar} label={L("TARAFTAR")} color={C.red} size={56} />
            <Rating v={`+${Math.round(c.egitim * 0.6)}`} label={L("BONUS")} color="#f3cf6b" size={56} />
            <Rating v={gyms.length} label={L("SALON")} color="#9fb3d1" size={56} />
          </View>
          {mods.length ? (
            <View style={s.factRow}>
              {mods.map(([sk, v]) => (
                <View key={sk} style={s.fact}>
                  <Icon name={STAT_ICON[sk]} size={13} color={v > 0 ? C.green : C.red} />
                  <Text style={[s.factText, { color: v > 0 ? C.green : C.red }]}>{`${v > 0 ? '+' : ''}${v} ${STAT_LABELS[sk]}`}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </Frame>

      <Input label={L("Memleket (şehir)")} value={inp.memleket} onChange={(memleket) => set({ memleket })} placeholder={L("örn. Erzurum")} />

      <Kicker>{L("ÜLKE SEÇ")}</Kicker>
      <View style={s.grid}>
        {Object.entries(COUNTRIES).map(([id, cc]) => {
          const on = id === k;
          return (
            <Pressable key={id} onPress={tap(() => set({ uyruk: id, salonId: gymsFor(id)[0]?.id }))} style={({ pressed }) => [s.tileOuter, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Frame on={on} radius={12} inner={s.tile}>
                <Text style={s.tileFlagBg}>{flagEmoji(id)}</Text>
                <LinearGradient colors={['rgba(10,11,14,0.1)', 'rgba(10,11,14,0.96)']} locations={[0.1, 0.72]} style={StyleSheet.absoluteFill} />
                <Sheen />
                <Text style={s.tileFlag}>{flagEmoji(id)}</Text>
                <Text style={[s.tileName, { color: on ? '#fff3d0' : '#c9ccd3' }]} numberOfLines={1} adjustsFontSizeToFit>
                  {cc.ad.replace(/\s*\(.*\)/, '').toLocaleUpperCase(LOC)}
                </Text>
                <View style={s.tileNums}>
                  <Text style={[s.tileNum, { color: C.green }]}>{cc.egitim}</Text>
                  <View style={s.tileDot} />
                  <Text style={[s.tileNum, { color: C.red }]}>{cc.taraftar}</Text>
                </View>
                {on ? (
                  <View style={s.tileCheck}>
                    <Icon name="check-bold" size={11} color="#1a1205" />
                  </View>
                ) : null}
              </Frame>
            </Pressable>
          );
        })}
      </View>
      <View style={s.legend}>
        <Text style={[s.legendText, { color: C.green }]}>■</Text>
        <Text style={s.legendText}>{L("Antrenman")}</Text>
        <Text style={[s.legendText, { color: C.red, marginLeft: 12 }]}>■</Text>
        <Text style={s.legendText}>{L("Taraftar")}</Text>
      </View>
    </>
  );
}

/* ---------------- 3. Salon ---------------- */

export function GymStep({ inp, set }: { inp: NewFighterInput; set: (p: Partial<NewFighterInput>) => void }) {
  const gyms = gymsFor(inp.uyruk);
  const best = gyms.reduce((a, g) => (g.kalite > a.kalite ? g : a), gyms[0]);
  return (
    <View style={{ gap: 12 }}>
      {gyms.map((g) => (
        <GymCard key={g.id} g={g} on={inp.salonId === g.id} top={g.id === best?.id && gyms.length > 1} onPress={() => set({ salonId: g.id })} />
      ))}
    </View>
  );
}

function Stars({ v }: { v: number }) {
  // kalite 1-10 → 5 yıldız (yarım yıldızlı)
  const n = v / 2;
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name={n >= i + 1 ? 'star' : n >= i + 0.5 ? 'star-half-full' : 'star-outline'} size={15} color={n > i ? '#f3cf6b' : '#4a4f5a'} />
      ))}
    </View>
  );
}

const GYM_ICON: Record<StatKey, IconName> = {
  vurus: 'boxing-glove',
  gures: 'arm-flex',
  yer: 'karate',
  kondisyon: 'dumbbell',
  cene: 'shield-half-full',
  hiz: 'flash',
  iq: 'brain',
};

function GymCard({ g, on, top, onPress }: { g: Gym; on: boolean; top: boolean; onPress: () => void }) {
  const tier: PlateTier = g.kalite <= 2 ? 'pas' : 'koyu';
  const badge: BadgeKind = on || top ? 'altin' : g.kalite <= 2 ? 'celik' : 'bronz';
  const pas = tier === 'pas' && !on;
  const ikon = GYM_ICON[g.uzmanlik];
  const engr = badge === 'altin' ? '#5a3c0a' : badge === 'bronz' ? '#2e1d0b' : '#2c3035';
  const seed = [...g.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return (
    <Pressable onPress={tap(onPress)} style={({ pressed }) => [pressed && { transform: [{ scale: 0.985 }] }]}>
      <Frame on={on}>
        <GymPlateBg tier={tier} on={on} seed={seed} />
        {/* Ortada soluk amblem (kabartma) */}
        <View pointerEvents="none" style={[s.gymWater, { opacity: pas ? 0.18 : 0.16 }]}>
          <Icon name={ikon} size={86} color={pas ? '#2a2420' : on ? '#e7b94e' : '#8a8a90'} />
        </View>
        <View style={s.gymCoachWrap}>
          <OctBadge kind={badge} size={on ? 112 : 100}>
            <View style={s.gymEngrHi}>
              <Icon name={ikon} size={on ? 50 : 44} color="#ffffff" />
            </View>
            <Icon name={ikon} size={on ? 50 : 44} color={engr} />
          </OctBadge>
        </View>
        <View style={[s.gymBody, { paddingRight: on ? 124 : 112, minHeight: on ? 120 : 100 }]}>
          {top ? (
            <View style={s.gymBadge}>
              <Icon name="crown" size={11} color="#1a1205" />
              <Text style={s.gymBadgeText}>{L("EN İYİ SALON")}</Text>
            </View>
          ) : null}
          <Text style={[s.gymName, SLANT, { color: on ? '#f6d77a' : pas ? '#f4f4f4' : '#eceef2' }, s.gymNameShadow]} numberOfLines={2}>
            {g.salon.toLocaleUpperCase(LOC)}
          </Text>
          <Text style={[s.gymCoach, pas && { color: '#f0f0f0' }]} numberOfLines={1}>
            {L("Hoca")}: <Text style={{ color: on ? '#f3cf6b' : '#fff', fontFamily: F.semi }}>{g.antrenor}</Text>
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <Stars v={g.kalite} />
            <Text style={[s.gymQ, pas && { color: '#f0f0f0' }]}>{g.kalite}/10</Text>
          </View>
        </View>
        <View style={s.gymFoot}>
          <View style={[s.gymChip, pas && s.gymChipPas]}>
            <Icon name={STAT_ICON[g.uzmanlik]} size={14} color="#f3cf6b" />
            <Text style={s.gymChipText}>{STAT_LABELS[g.uzmanlik]}</Text>
          </View>
          <View style={[s.gymChip, pas && s.gymChipPas]}>
            <Icon name="cash" size={14} color="#e9dcb8" />
            <Text style={[s.gymChipText, { color: '#e9dcb8' }]}>{L("${0}/hafta", [(g.kalite * 40).toLocaleString(LOC)])}</Text>
          </View>
          <View style={{ flex: 1 }} />
          <Icon name={on ? 'check-decagram' : 'circle-outline'} size={24} color={on ? '#f3cf6b' : pas ? '#3a3632' : '#5a5f6a'} />
        </View>
        {on ? <Text style={s.gymDesc}>“{g.aciklama}”</Text> : null}
      </Frame>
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

/** 7 özellik için radar grafiği. */
function Radar({ st, color, size = 172 }: { st: Stats; color: string; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 22;
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / STAT_KEYS.length;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const ring = (f: number) => STAT_KEYS.map((_, i) => pt(i, R * f).join(',')).join(' ');
  const val = (k: StatKey) => (R * Math.max(4, Math.min(80, st[k]))) / 80;
  const poly = STAT_KEYS.map((k, i) => pt(i, val(k)).join(',')).join(' ');
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="rdrBg" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity="0.16" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx={cx} cy={cy} r={R} fill="url(#rdrBg)" />
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <Polygon key={f} points={ring(f)} fill="none" stroke="#ffffff" strokeOpacity={f === 1 ? 0.22 : 0.08} strokeWidth={1} />
      ))}
      {STAT_KEYS.map((_, i) => {
        const [x, y] = pt(i, R);
        return <SvgLine key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#ffffff" strokeOpacity={0.08} />;
      })}
      <Polygon points={poly} fill={color} fillOpacity={0.32} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {STAT_KEYS.map((k, i) => {
        const [x, y] = pt(i, val(k));
        return <Circle key={k} cx={x} cy={y} r={2.6} fill="#fff" />;
      })}
      {STAT_KEYS.map((k, i) => {
        const [x, y] = pt(i, R + 12);
        return (
          <SvgText key={k} x={x} y={y + 3.5} fill="#a3a9b5" fontSize={10} fontFamily={F.semi} fontWeight="600" textAnchor="middle">
            {short(k)}
          </SvgText>
        );
      })}
    </Svg>
  );
}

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
            <Pressable key={k} onPress={tap(() => set({ gecmis: k }))} style={({ pressed }) => [s.tileOuter, pressed && { transform: [{ scale: 0.95 }] }]}>
              {/* Renkli metal çerçeve; seçiliyken altın dış çerçeve ve parıltı */}
              <LinearGradient colors={on ? ['#fff0b8', '#c9952f', '#f3cf6b', '#8a5f17'] : ['#5a5e64', '#2a2d31', '#45494f', '#1c1e21']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.bRim, on && s.bRimOn]}>
                <LinearGradient colors={[shade(t.color, 50), shade(t.color, -45), shade(t.color, 25), shade(t.color, -60)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.bBevel}>
                  <LinearGradient colors={[t.color + (on ? '66' : '44'), '#16171b', '#0b0c0f']} locations={[0, 0.6, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={s.bTile}>
                    <Carbon op={0.28} />
                    <View style={s.bWater}>
                      <Icon name={t.icon} size={58} color={t.color + (on ? '40' : '26')} />
                    </View>
                    <View pointerEvents="none" style={s.bGloss} />
                    <Icon name={t.icon} size={28} color={on ? '#fff' : t.color} />
                    <Text style={[s.bTileName, { color: on ? '#fff' : '#d8dbe0' }]} numberOfLines={2}>
                      {BACKGROUNDS[k].ad.toLocaleUpperCase(LOC)}
                    </Text>
                    <View style={[s.bDiff, { backgroundColor: diffColor(BACKGROUNDS[k].zorluk) }]} />
                  </LinearGradient>
                </LinearGradient>
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>

      {/* Ayrıntı paneli: çelik çerçeve, üstte çentik, karbon zemin */}
      <LinearGradient colors={['#eef1f4', '#8f969e', '#4d5258', '#c9ced3', '#6b7178']} locations={[0, 0.25, 0.5, 0.75, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.bPanel}>
        <View style={s.bPanelIn}>
        <Carbon op={0.6} />
        <LinearGradient colors={[th.color + '2e', 'rgba(13,14,18,0.6)', 'rgba(8,9,11,0.85)']} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={s.bNotch} />
        <View style={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <LinearGradient colors={['#e6e9ec', '#6b7178', '#c3c8ce', '#3e4247']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.bIcon}>
              <LinearGradient colors={['#2a2c30', '#0e0f11']} style={s.bIconIn}>
                <Icon name={th.icon} size={28} color="#f2f2f2" />
              </LinearGradient>
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[s.bTitle, SLANT]}>{info.ad.toLocaleUpperCase(LOC)}</Text>
              <Text style={s.bSub}>{info.aciklama}</Text>
            </View>
          </View>

          <View style={s.bMid}>
            <Radar st={preview} color={th.color} />
            <View style={{ flex: 1, gap: 10, alignItems: 'center' }}>
              <Rating v={ovr(preview)} label={L("GNL")} color="#f3cf6b" size={74} />
              <View style={[s.bDiffPill, { borderColor: diffColor(info.zorluk) }]}>
                <Text style={[s.bDiffText, { color: diffColor(info.zorluk) }]}>{info.zorluk.toLocaleUpperCase(LOC)}</Text>
              </View>
            </View>
          </View>

          <View style={{ gap: 7 }}>
            <Row icon="arrow-up-bold-circle" color={C.green} label={L("Güçlü")} text={info.guclu} />
            <Row icon="alert-octagon" color={C.red} label={L("Zayıf")} text={info.zayif} />
            <Row icon="target" color={th.color} label={L("Plan")} text={info.plan} />
          </View>

          <Kicker>{L("BAŞLANGIÇ GÜCÜN (ZAR ±3)")}</Kicker>
          <View style={s.bStats}>
            {STAT_KEYS.map((sk) => {
              const m = info.mods[sk] ?? 0;
              return (
                <View key={sk} style={s.bStat}>
                  <Text style={s.bStatVal}>{preview[sk]}</Text>
                  <Text style={s.bStatLabel} numberOfLines={1} adjustsFontSizeToFit>
                    {short(sk)}
                  </Text>
                  <Text style={[s.bMod, { color: m > 0 ? C.green : m < 0 ? C.red : C.faint }]}>{m ? `${m > 0 ? '▲' : '▼'}${Math.abs(m)}` : '—'}</Text>
                </View>
              );
            })}
          </View>
          <Text style={s.bDetail}>{info.detay}</Text>
        </View>
        </View>
      </LinearGradient>
    </>
  );
}

/* ---------------- Sıklet ve boy ---------------- */

const WEIGHT_TONE = (i: number, n: number) => {
  // Hafiften ağıra: buz mavisinden ateş kırmızısına
  const t = n <= 1 ? 0 : i / (n - 1);
  const pal = ['#5ec8ff', '#4fd1a5', '#a3d65c', '#f3cf6b', '#f59e3b', '#ef5a3a', '#d6304a', '#b0225f'];
  return pal[Math.min(pal.length - 1, Math.round(t * (pal.length - 1)))];
};

/** Sıklet seçimi: üstte seçilenin büyük kartı (dövüşçü silüeti, kg/lb, boy, etkiler), altında ızgara ve boy seçimi. */
export function WeightStep({ inp, set, weights }: { inp: NewFighterInput; set: (p: Partial<NewFighterInput>) => void; weights: WeightClass[] }) {
  useCosmetics();
  const w = inp.siklet;
  const idx = Math.max(0, weights.indexOf(w));
  const tone = WEIGHT_TONE(idx, weights.length);
  const info = WEIGHT_CLASSES[w];
  const boy = inp.boy ?? BASE_BOY[w];
  const mods = (Object.entries(WEIGHT_MODS[w]) as [StatKey, number][]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  const look = inp.gorunum ?? DEFAULT_LOOK;
  const figH = Math.round(150 + (boy - 160) * 1.6);
  const pick = (k: WeightClass) => set({ siklet: k, boy: BASE_BOY[k] });
  return (
    <>
      <Frame on color={tone} style={{ marginBottom: 6 }}>
        <LinearGradient colors={[tone + '44', '#0d0e12', '#08090b']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        <Sheen />
        <View style={s.wHero}>
          <View style={s.wStage}>
            <View style={s.wFig}>
              <Standing look={look} kit={playerKit()} h={figH} />
            </View>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[s.wName, SLANT, { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit>
              {info.ad.toLocaleUpperCase(LOC)}
            </Text>
            <Text style={[s.wSub, { color: tone }]}>{L("SIKLET")}</Text>
            <View style={s.wPills}>
              <View style={[s.wPill, { borderColor: tone }]}>
                <Text style={[s.wPillT, { color: tone }]}>{`${info.kg} KG`}</Text>
              </View>
              <View style={s.wPill}>
                <Text style={s.wPillT}>{`${info.lb} LB`}</Text>
              </View>
            </View>
            <Text style={s.wBoy}>{L("Boy: {0} cm", [boy])}</Text>
            <View style={{ gap: 5, marginTop: 4 }}>
              {mods.length ? (
                mods.map(([k, v]) => (
                  <View key={k} style={s.wMod}>
                    <Icon name={STAT_ICON[k]} size={14} color={v > 0 ? C.green : C.red} />
                    <Text style={s.wModK}>{STAT_LABELS[k]}</Text>
                    <Text style={[s.wModV, { color: v > 0 ? C.green : C.red }]}>{`${v > 0 ? '▲' : '▼'}${Math.abs(v)}`}</Text>
                  </View>
                ))
              ) : (
                <Text style={s.wBal}>{L("Dengeli: etki yok")}</Text>
              )}
            </View>
          </View>
        </View>
        {/* Hafiften ağıra ölçek */}
        <View style={s.wScale}>
          {weights.map((k, i) => (
            <View key={k} style={[s.wScaleSeg, { backgroundColor: i <= idx ? WEIGHT_TONE(i, weights.length) : '#22252c' }]} />
          ))}
        </View>
      </Frame>

      <Kicker>{L("SIKLETLER")}</Kicker>
      <View style={s.grid}>
        {weights.map((k, i) => {
          const on = k === w;
          const t = WEIGHT_TONE(i, weights.length);
          return (
            <Pressable key={k} onPress={tap(() => pick(k))} style={({ pressed }) => [{ width: weights.length <= 3 ? '31.6%' : '22.8%' }, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Frame on={on} radius={10} color={t} inner={s.wTile}>
                <LinearGradient colors={[t + (on ? '55' : '1c'), '#0a0b0e']} style={StyleSheet.absoluteFill} />
                <Text style={[s.wTileN, { color: on ? '#fff' : '#c9ccd3' }]} numberOfLines={1} adjustsFontSizeToFit>
                  {WEIGHT_CLASSES[k].ad.toLocaleUpperCase(LOC)}
                </Text>
                <Text style={[s.wTileKg, { color: on ? t : C.dim }]}>{`${WEIGHT_CLASSES[k].kg} kg`}</Text>
                <View style={s.wTileBar}>
                  <View style={{ width: `${30 + (i / Math.max(1, weights.length - 1)) * 70}%`, height: '100%', backgroundColor: t, borderRadius: 2 }} />
                </View>
              </Frame>
            </Pressable>
          );
        })}
      </View>

      <Kicker>{L("BOYUN")}</Kicker>
      <Text style={s.wHint}>{L("Bir kez seçilir, kariyer boyunca değişmez. Uzun boy uzanma (vuruş), kısa boy düşük ağırlık merkezi (güreş) getirir.")}</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {heightOptions(w).map((h) => {
          const on = boy === h;
          const m = heightMods(h, w);
          return (
            <Pressable key={h} onPress={tap(() => set({ boy: h }))} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Frame on={on} radius={10} inner={s.hTile}>
                <Text style={[s.hVal, { color: on ? '#fff' : '#c9ccd3' }]}>{h}</Text>
                <Text style={s.hUnit}>CM</Text>
                {m.vurus ? (
                  <>
                    <Text style={[s.hMod, { color: m.vurus > 0 ? C.green : C.red }]}>{`${m.vurus > 0 ? '+' : ''}${m.vurus} ${short('vurus')}`}</Text>
                    <Text style={[s.hMod, { color: m.gures! > 0 ? C.green : C.red }]}>{`${m.gures! > 0 ? '+' : ''}${m.gures} ${short('gures')}`}</Text>
                  </>
                ) : (
                  <Text style={[s.hMod, { color: C.dim }]}>{L("Dengeli")}</Text>
                )}
              </Frame>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

function Row({ icon, color, label, text }: { icon: IconName; color: string; label: string; text: string }) {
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
  kickRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, marginBottom: 10 },
  kickBar: { width: 14, height: 2, backgroundColor: '#e7b94e' },
  kick: { color: '#e7b94e', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 2 },
  rating: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, overflow: 'hidden', paddingHorizontal: 4 },
  ratingV: { fontFamily: F.display },
  ratingL: { color: C.dim, fontFamily: F.semi, fontSize: 9.5, letterSpacing: 1 },
  // Dövüşçü kartı
  idWatermark: { position: 'absolute', right: -24, top: -36, fontSize: 170, opacity: 0.09 },
  idBody: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 16, paddingBottom: 6 },
  idLeft: { alignItems: 'center', width: 76, paddingBottom: 8 },
  idOvr: { color: '#f3cf6b', fontFamily: F.display, fontSize: 56, lineHeight: 60, textShadowColor: 'rgba(231,185,78,0.55)', textShadowRadius: 14 },
  idOvrL: { color: '#e7b94e', fontFamily: F.semi, fontSize: 10, letterSpacing: 2.4, marginTop: -4 },
  idDivider: { width: 36, height: 1, backgroundColor: '#e7b94e66', marginVertical: 8 },
  idFlag: { fontSize: 28, lineHeight: 34 },
  idMini: { color: C.dim, fontFamily: F.display, fontSize: 11, letterSpacing: 1, marginTop: 2 },
  idPlateLine: { height: 2 },
  idPlate: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center' },
  idName: { color: '#fff', fontFamily: F.display, fontSize: 26, lineHeight: 31, letterSpacing: 0.5 },
  idSub: { color: C.dim, fontFamily: F.semi, fontSize: 11, letterSpacing: 1.2, marginTop: 2 },
  inLabel: { color: C.faint, fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.6, marginBottom: 5 },
  inputWrap: { borderRadius: 9, borderWidth: 1.4, borderColor: '#b8913d', borderTopColor: '#8a6a24', backgroundColor: '#111318', overflow: 'hidden', shadowColor: '#e7b94e', shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  inputShade: { position: 'absolute', left: 0, right: 0, top: 0, height: 10 },
  input: { color: C.text, paddingHorizontal: 12, paddingVertical: 11, fontFamily: F.semi, fontSize: 16, position: 'relative', zIndex: 1 },
  segRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  segBtn: { flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', paddingVertical: 11, paddingHorizontal: 4, borderRadius: 6, borderWidth: 1, transform: [{ skewX: '-8deg' }] },
  segText: { fontFamily: F.display, fontSize: 14, letterSpacing: 0.8 },
  segTextOn: { textShadowColor: 'rgba(255,255,255,0.45)', textShadowRadius: 1, textShadowOffset: { width: 0, height: 1 } },
  segDeco: { flex: 1, maxWidth: 34, height: 1.2, opacity: 0.55, marginHorizontal: 4 },
  // Ülke
  heroFlagBg: { position: 'absolute', right: -30, top: -50, fontSize: 230, opacity: 0.35 },
  heroKicker: { color: '#e7b94e', fontFamily: F.semi, fontSize: 10.5, letterSpacing: 2 },
  heroFlag: { fontSize: 44, lineHeight: 54 },
  heroTitle: { flex: 1, color: '#fff', fontFamily: F.display, fontSize: 34, lineHeight: 42 },
  ratingRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  factRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ffffff10', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  factText: { fontFamily: F.semi, fontSize: 11.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  // Sıklet
  wHero: { flexDirection: 'row', gap: 10, padding: 14, paddingBottom: 10, alignItems: 'flex-end' },
  wStage: { flexDirection: 'row', alignItems: 'flex-end', width: 130, height: 212 },
  wFig: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  wName: { fontFamily: F.display, fontSize: 34, lineHeight: 38 },
  wSub: { fontFamily: F.semi, fontSize: 11, letterSpacing: 3, marginTop: -6 },
  wPills: { flexDirection: 'row', gap: 6, marginTop: 4 },
  wPill: { borderWidth: 1, borderColor: '#3a3f4a', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: 'rgba(0,0,0,0.35)' },
  wPillT: { color: '#c9ccd3', fontFamily: F.display, fontSize: 13, letterSpacing: 0.5 },
  wBoy: { color: C.dim, fontFamily: F.semi, fontSize: 12 },
  wMod: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wModK: { flex: 1, color: '#d6d9df', fontFamily: F.semi, fontSize: 12.5 },
  wModV: { fontFamily: F.display, fontSize: 14 },
  wBal: { color: C.dim, fontFamily: F.semi, fontSize: 12.5 },
  wScale: { flexDirection: 'row', gap: 3, paddingHorizontal: 14, paddingBottom: 12 },
  wScaleSeg: { flex: 1, height: 5, borderRadius: 2, transform: [{ skewX: '-20deg' }] },
  wTile: { paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center', gap: 3, minHeight: 74, justifyContent: 'center' },
  wTileN: { fontFamily: F.display, fontSize: 14, letterSpacing: 0.4 },
  wTileKg: { fontFamily: F.semi, fontSize: 11 },
  wTileBar: { width: '80%', height: 3, backgroundColor: '#22252c', borderRadius: 2, marginTop: 3, overflow: 'hidden' },
  wHint: { color: C.dim, fontFamily: F.body, fontSize: 12, lineHeight: 17, marginBottom: 10 },
  hTile: { paddingVertical: 10, alignItems: 'center', gap: 1 },
  hVal: { fontFamily: F.display, fontSize: 20 },
  hUnit: { color: C.faint, fontFamily: F.semi, fontSize: 9, letterSpacing: 1.5 },
  hMod: { fontFamily: F.semi, fontSize: 10, marginTop: 2 },
  tileOuter: { width: '31.6%' },
  tile: { alignItems: 'center', gap: 3, paddingTop: 10, paddingBottom: 9, paddingHorizontal: 6, minHeight: 96 },
  tileFlagBg: { position: 'absolute', top: -20, left: -10, right: -10, textAlign: 'center', fontSize: 96, opacity: 0.3 },
  tileFlag: { fontSize: 30, lineHeight: 36 },
  tileName: { fontFamily: F.display, fontSize: 12.5, letterSpacing: 0.6 },
  tileNums: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileNum: { fontFamily: F.display, fontSize: 12 },
  tileDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#4a4f5a' },
  tileCheck: { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#f3cf6b', alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'center', marginBottom: 6 },
  legendText: { color: C.faint, fontFamily: F.body, fontSize: 11 },
  // Salon
  gymCoachWrap: { position: 'absolute', right: 10, top: 12 },
  gymWater: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  gymNameShadow: { textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 4, textShadowOffset: { width: 1, height: 2 } },
  gymEngrHi: { position: 'absolute', opacity: 0.35, transform: [{ translateX: -1 }, { translateY: -1 }] },
  gymChipPas: { backgroundColor: 'rgba(30,26,22,0.75)', borderColor: '#5a5048' },
  gymBody: { padding: 14, paddingBottom: 4 },
  gymBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: '#f3cf6b', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 6 },
  gymBadgeText: { color: '#1a1205', fontFamily: F.black, fontSize: 9.5, letterSpacing: 1 },
  gymName: { fontFamily: F.display, fontSize: 23, lineHeight: 27 },
  gymCoach: { color: C.dim, fontFamily: F.medium, fontSize: 13, marginTop: 3 },
  gymQ: { color: C.dim, fontFamily: F.display, fontSize: 13 },
  gymFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingBottom: 12, paddingTop: 8 },
  gymChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#6b5526', backgroundColor: 'rgba(20,16,10,0.7)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5 },
  gymChipText: { color: '#f3cf6b', fontFamily: F.semi, fontSize: 12 },
  gymDesc: { color: '#d9c79c', fontFamily: F.body, fontSize: 13, lineHeight: 19, paddingHorizontal: 14, paddingBottom: 14, fontStyle: 'italic' },
  // Dövüş geçmişi
  bTile: { alignItems: 'center', gap: 6, paddingTop: 14, paddingBottom: 10, minHeight: 100, borderRadius: 8, overflow: 'hidden' },
  bRim: { borderRadius: 12, padding: 1.5 },
  bRimOn: { shadowColor: '#f3cf6b', shadowOpacity: 0.7, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  bBevel: { borderRadius: 10.5, padding: 2.5 },
  bGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.45)' },
  bPanel: { borderRadius: 16, padding: 5, marginTop: 6, marginBottom: 6, shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  bPanelIn: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#0e0f12', borderWidth: 1, borderColor: '#2b2d31' },
  bNotch: { position: 'absolute', top: 0, left: '30%', right: '30%', height: 7, backgroundColor: '#9aa1a9', borderBottomLeftRadius: 6, borderBottomRightRadius: 6, borderBottomWidth: 1, borderBottomColor: '#f4f6f8' },
  bIconIn: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  bWater: { position: 'absolute', right: -12, bottom: -12 },
  bTileName: { fontFamily: F.display, fontSize: 13, lineHeight: 16, letterSpacing: 0.6, paddingHorizontal: 4, textAlign: 'center' },
  bDiff: { width: 18, height: 3, borderRadius: 2 },
  bIcon: { width: 54, height: 54, borderRadius: 11, padding: 2.5 },
  bTitle: { color: '#fff', fontFamily: F.display, fontSize: 28, lineHeight: 32 },
  bSub: { color: C.dim, fontFamily: F.body, fontSize: 12.5, lineHeight: 17 },
  bMid: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  bDiffPill: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 2 },
  bDiffText: { fontFamily: F.display, fontSize: 11, letterSpacing: 1 },
  lineText: { flex: 1, color: '#d5d8de', fontFamily: F.body, fontSize: 13, lineHeight: 18 },
  bStats: { flexDirection: 'row', justifyContent: 'space-between' },
  bStat: { alignItems: 'center', width: '13.4%', paddingVertical: 8, borderRadius: 7, backgroundColor: '#101114', borderWidth: 1.2, borderColor: '#8a6a24', borderTopColor: '#c9a14a' },
  bStatVal: { color: '#fff', fontFamily: F.display, fontSize: 19, lineHeight: 22 },
  bStatLabel: { color: C.faint, fontFamily: F.semi, fontSize: 9, letterSpacing: 0.4 },
  bMod: { fontFamily: F.semi, fontSize: 9.5, marginTop: 2 },
  bDetail: { color: C.dim, fontFamily: F.body, fontSize: 12.5, lineHeight: 18, marginTop: 14 },
});
