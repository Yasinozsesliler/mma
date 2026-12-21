import { L, LANG, LOC } from '../i18n';
import { challengeWeight, CHALLENGES, DIFFICULTIES, type ChallengeId, type Difficulty } from '../engine/challenges';
import { HeritageBanner } from './DynastyPanel';
import type { Heritage } from '../engine/dynasty';
import { MONETIZATION, showRewarded, PURCHASES, usePremium } from '../monetization';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { generateBackstory, growthMultiplier, rollStartingStats, type NewFighterInput } from '../engine/character';
import { BACKGROUNDS, COUNTRIES, femSurname, NAME_POOLS, NICKNAMES, WEIGHT_CLASSES } from '../engine/data';
import { WOMEN_WEIGHTS } from '../engine/career';
import { gymsFor } from '../engine/gyms';
import type { Appearance } from '../engine/types';
import { BEARDS, BROWS, DEFAULT_LOOK, EYE_COLORS, EYE_SHAPES, FACE_SHAPES, FighterAvatar, HAIR_COLORS, HAIR_STYLES, LIPS, NATURAL_HAIR, NOSES, SKIN_TONES } from './FighterAvatar';
import { START_POINTS } from '../engine/progression';
import type { Background, Stats, WeightClass } from '../engine/types';
import { STAT_KEYS, STAT_LABELS } from '../engine/types';
import { LinearGradient } from 'expo-linear-gradient';
import { BracketPanel, FooterMetalButton, GoldMedallion, MetalTile } from './metalUi';
import { CARD_IDS, cardMult, MOD_CARDS, type CardId } from '../engine/modifiers';
import { sfx } from '../audio';
import { Button, CageBg, Card, Icon, P, Screen, SLANT, Title, type IconName } from './components';
import { BASE_BOY, lookFor } from '../engine/tale';
import { C, F, R } from './theme';
import { useLook } from '../lookPref';
import { playerKit, useCosmetics } from '../cosmetics';
import { Standing } from './NewCareer';
import { BackgroundStep, CountryStep, GymStep, IdCard, NameInputs, Segmented, WeightStep } from './CreateSteps';
import { AvatarHD } from './avatarHD';
import Svg, { Circle, Defs, Line as SvgLine, RadialGradient as SvgRadial, Rect, Stop, Text as SvgText } from 'react-native-svg';

const STEPS = 9;

/** Dile göre varsayılan ülke: oyuncu kendi ülkesiyle başlasın. */
const LANG_COUNTRY: Record<string, string> = { tr: 'tr', en: 'us', es: 'mx', pt: 'br', ru: 'ru', pl: 'pl', de: 'de', fr: 'fr', it: 'us', id: 'us', ja: 'jp' };
const rnd = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

function randomName(uyruk: string, kadin = false) {
  const ulke = COUNTRIES[uyruk]?.ad ?? '';
  // ABD havuzunun etiketi çevrilmez ('ABD'); diğerleri ülke adıyla eşleşir.
  const pool = NAME_POOLS.find((p) => (uyruk === 'us' ? p.ulke === 'ABD' : ulke.startsWith(p.ulke))) ?? rnd(NAME_POOLS);
  // Lakap havuzu Türkçe; diğer dillerde lakabı oyuncu kendisi yazar.
  const soyad = rnd(pool.soyad);
  return { ad: rnd(kadin ? pool.kadin : pool.ad), soyad: kadin && pool.slav ? femSurname(soyad) : soyad, lakap: LANG === 'tr' ? rnd(NICKNAMES) : '' };
}

export function CreateScreen({
  onDone: onDoneRaw,
  onBack,
  heritage,
  challenge,
  spor = 'mma',
}: {
  /** Boks Modu: dövüş geçmişi boks, Gençlik Yolu yok */
  spor?: import('../engine/boxing').Spor;
  onDone: (input: NewFighterInput, stats: Stats) => void;
  onBack: () => void;
  heritage?: Heritage | null;
  challenge?: ChallengeId | null;
}) {
  const ch = challenge ? CHALLENGES[challenge] : null;
  const [zorluk, setZorluk] = useState<Difficulty>(ch?.zorluk ?? 'normal');
  /** Meydan okuma kuralları (yaş, branş) ve zorluk karakter bitince uygulanır; değişen alan olursa istatistik yeniden atılır. */
  const onDone = (input: NewFighterInput, stats: Stats) => {
    const x: NewFighterInput = { ...input, zorluk, meydan: challenge ?? undefined, ...(spor === 'boks' ? { spor: 'boks' as const, gecmis: 'boks' as const, genclik: false } : {}) };
    if (ch?.yas) x.yas = ch.yas;
    // Meydan okuma yaşı belirliyorsa Gençlik Yolu kapanır
    if (ch?.yas) x.genclik = false;
    if (ch?.gecmis) x.gecmis = ch.gecmis;
    if (ch?.zorluk) x.zorluk = ch.zorluk;
    const w = challengeWeight(challenge, input.kadin);
    if (w) {
      x.siklet = w;
      x.boy = BASE_BOY[w];
    }
    onDoneRaw(x, x.yas !== input.yas || x.gecmis !== input.gecmis || x.siklet !== input.siklet ? rollStartingStats(x) : stats);
  };
  const [step, setStep] = useState(1);
  const yeni = useLook() === 'yeni';
  const startCountry = heritage?.uyruk ?? (COUNTRIES[LANG_COUNTRY[LANG]] ? LANG_COUNTRY[LANG] : 'tr');
  const [inp, setInp] = useState<NewFighterInput>({
    ad: heritage?.cocukAd ?? '',
    soyad: heritage?.soyad ?? '',
    lakap: '',
    uyruk: startCountry,
    memleket: heritage?.memleket ?? '',
    // Meydan okuma yaşı ya da branşı belirliyorsa baştan o değerle başlanır (o adım sorulmaz)
    yas: ch?.yas ?? 22,
    siklet: challengeWeight(challenge) ?? 'hafif',
    gecmis: ch?.gecmis ?? heritage?.gecmis ?? 'boks',
    hikaye: '',
    salonId: gymsFor(startCountry)[0].id,
    gorunum: { ...DEFAULT_LOOK },
  });
  /** Cinsiyet: kadın kariyerinde rakipler de kadın, sıkletler sinek-horoz-tüy; görünüm uyarlanır. */
  const setGender = (kadin: boolean) =>
    setInp((x) => {
      const siklet = challengeWeight(challenge, kadin) ?? (kadin && !WOMEN_WEIGHTS.includes(x.siklet) ? 'horoz' : x.siklet);
      const g = x.gorunum ?? DEFAULT_LOOK;
      return {
        ...x,
        kadin,
        siklet,
        boy: BASE_BOY[siklet],
        gorunum: kadin
          ? { ...g, kadin: true, sakal: 'yok', sac: g.sac === 'kisa' || g.sac === 'yanayrik' || g.sac === 'kazik' || g.sac === 'mohawk' || g.sac === 'kel' ? 'atkuyrugu' : g.sac, kulak: 0, kas: 0, dudak: 2 }
          : { ...g, kadin: undefined, sakal: g.sakal === 'yok' ? 'kirli' : g.sakal, sac: g.sac === 'atkuyrugu' ? 'kisa' : g.sac, kas: 1, dudak: 1 },
      };
    });
  /** Hızlı başla: kalan adımlar mantıklı/rastgele seçimlerle doldurulur ve kariyer hemen başlar. */
  const HOMETOWNS: Record<string, string[]> = {
    tr: [L("Erzurum"), L("Trabzon"), L("Adana"), L("Diyarbakır"), L("Samsun"), L("Konya"), L("İzmir")],
    us: ['Detroit', 'Philadelphia', 'Albuquerque', 'Sacramento'],
    br: ['Curitiba', 'Recife', 'Manaus', 'Salvador'],
    ru: [L("Mahaçkale"), L("Grozni"), L("Kazan"), L("Omsk")],
    gb: ['Liverpool', 'Glasgow', 'Leeds'],
    ie: ['Cork', 'Galway', 'Limerick'],
    fr: ['Marseille', 'Lyon', 'Lille'],
    de: ['Köln', 'Hamburg', 'Dortmund'],
    pl: ['Kraków', 'Gdańsk', 'Wrocław'],
    cz: ['Brno', 'Ostrava'],
    ge: [L("Tiflis"), L("Batum"), L("Kutaisi")],
    kz: [L("Almatı"), L("Şımkent"), L("Karaganda")],
    mx: ['Tijuana', 'Guadalajara', 'Monterrey'],
    jp: ['Osaka', 'Sapporo', 'Fukuoka'],
    ng: ['Lagos', 'Ibadan', 'Kano'],
    au: ['Brisbane', 'Melbourne', 'Adelaide'],
    az: [L("Gence"), L("Sumgayıt"), L("Şeki")],
    th: ['Bangkok', 'Chiang Mai', 'Pattaya', 'Khon Kaen'],
  };
  const quickStart = () => {
    const name = randomName(inp.uyruk, !!inp.kadin);
    const siklet = challengeWeight(challenge, inp.kadin) ?? rnd<WeightClass>(inp.kadin ? WOMEN_WEIGHTS : ['tuy', 'hafif', 'welter', 'orta']);
    const x: NewFighterInput = {
      ...inp,
      ad: inp.ad.trim() || name.ad,
      soyad: inp.soyad.trim() || name.soyad,
      lakap: inp.lakap.trim() || (inp.ad.trim() ? '' : name.lakap),
      // Memleket boşsa ülkeye uygun bir şehir: memleket kartı ve memleket maçları açılsın
      memleket: inp.memleket.trim() || rnd(HOMETOWNS[inp.uyruk] ?? HOMETOWNS.tr),
      yas: ch?.yas ?? 22,
      siklet,
      boy: BASE_BOY[siklet],
      gecmis: spor === 'boks' ? 'boks' : (heritage?.gecmis ?? rnd(Object.keys(BACKGROUNDS) as Background[])),
      gorunum: lookFor({ id: `oyuncu-${Date.now()}`, uyruk: COUNTRIES[inp.uyruk]?.ad ?? inp.uyruk, kadin: !!inp.kadin }),
    };
    // Genç karaktere rastgele gri saç verilmez (son renk gri); oyuncu isterse elle seçebilir.
    if (x.gorunum && x.gorunum.sacRenk >= NATURAL_HAIR - 1) x.gorunum.sacRenk = x.gorunum.sacRenk % (NATURAL_HAIR - 1);
    x.hikaye = generateBackstory(x);
    onDone(x, rollStartingStats(x));
  };
  const [stats, setStats] = useState<Stats | null>(null);
  const [rerolls, setRerolls] = useState(2);
  const [bonusRolls, setBonusRolls] = useState(0);
  const premium = usePremium();
  const set = (p: Partial<NewFighterInput>) => setInp((x) => ({ ...x, ...p }));
  /** Meydan okumanın belirlediği adımlar atlanır: yaş (4), sıklet (5) ve dövüş geçmişi (6). */
  const skip = (n: number) => (n === 4 && !!ch?.yas) || (n === 5 && !!ch?.siklet) || (n === 6 && (!!ch?.gecmis || spor === 'boks'));
  const next = () => {
    let n = step + 1;
    while (skip(n)) n++;
    if (n === 9) setStats(rollStartingStats(inp));
    setStep(n);
  };
  const back = () => {
    if (step === 1) return onBack();
    let n = step - 1;
    while (n > 1 && skip(n)) n--;
    setStep(n);
  };

  const canNext = step !== 1 || (inp.ad.trim().length > 0 && inp.soyad.trim().length > 0);

  const footer = (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <FooterMetalButton label={L("GERİ").toLocaleUpperCase(LOC)} tone="celik" onPress={() => { sfx('click'); back(); }} />
      </View>
      <View style={{ flex: 2 }}>
        {step < STEPS ? (
          <FooterMetalButton label={L("DEVAM").toLocaleUpperCase(LOC)} tone="kirmizi" onPress={() => { sfx('click'); next(); }} disabled={!canNext} />
        ) : (
          <FooterMetalButton label={L("KARİYERE BAŞLA").toLocaleUpperCase(LOC)} tone="altin" onPress={() => { sfx('click'); if (stats) onDone(inp, stats); }} />
        )}
      </View>
    </View>
  );

  return (
    <Screen footer={footer}>
      {yeni ? <NewStepHead step={step} total={8} /> : <Text style={cs.step}>{L("KARAKTER OLUŞTURMA ·")}{' '}{Math.min(step, 8)}/8</Text>}

      {step === 1 && (
        <>
          {spor === 'boks' ? (
            <View style={cs.boxBanner}>
              <Icon name="boxing-glove" size={22} color="#f2c14e" />
              <View style={{ flex: 1 }}>
                <Text style={cs.boxT}>{L("BOKS KARİYERİ")}</Text>
                <Text style={cs.boxS}>{L("Yalnızca yumruk, ring ve 10 puan sistemi. Amatörden dünya şampiyonluğuna.")}</Text>
              </View>
            </View>
          ) : null}
          <Title sub={L("Salonun yaşlı sahibi gözlüğünün üstünden bakıyor: “Buralarda seni daha önce görmedim. Kimsin sen, evlat?”")}>{L("Adın ne?")}</Title>
          {heritage ? <HeritageBanner h={heritage} /> : null}
          {ch ? (
            <View style={cs.challenge}>
              <Text style={cs.challengeKicker}>{L("MEYDAN OKUMA")}</Text>
              <Text style={cs.challengeName}>{ch.ad()}</Text>
              <Text style={cs.challengeDesc}>{ch.aciklama()}</Text>
            </View>
          ) : null}
          <IdCard inp={inp} />
          <Segmented
            items={[
              { key: 'e', ad: L("ERKEK"), icon: 'gender-male' },
              { key: 'k', ad: L("KADIN"), icon: 'gender-female' },
            ]}
            value={inp.kadin ? 'k' : 'e'}
            onPick={(g) => setGender(g === 'k')}
          />
          <NameInputs inp={inp} set={set} lockSurname={!!heritage} />
          {heritage ? (
            <Text style={[cs.label, { marginBottom: 12 }]}>
              {L("Soyad")}: <Text style={{ color: C.gold }}>{inp.soyad}</Text>
            </Text>
          ) : (
            <Pressable onPress={() => set(randomName(inp.uyruk, !!inp.kadin))} style={cs.dice} hitSlop={6}>
              <Icon name="dice-5" size={16} color={C.gold} />
              <Text style={cs.diceText}>{L("Rastgele isim")}</Text>
            </Pressable>
          )}
          <Text style={cs.kicker}>{L("ZORLUK")}</Text>
          <View style={[ch?.zorluk && { opacity: 0.5 }]} pointerEvents={ch?.zorluk ? 'none' : 'auto'}>
            <Segmented
              items={(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => ({ key: d, ad: (d === 'kabus' ? '💀 ' : '') + DIFFICULTIES[d].ad(), metal: ({ kolay: 'gumus', normal: 'altin', efsane: 'bronz', kabus: 'kirmizi' } as const)[d] }))}
              value={zorluk}
              onPick={setZorluk}
            />
          </View>
          <Text style={[cs.challengeDesc, { marginBottom: 14 }]}>{DIFFICULTIES[zorluk].aciklama()}</Text>
          <LinearGradient colors={['#2c2a26', '#17171a', '#0e0e10']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={cs.quick}>
            <View pointerEvents="none" style={cs.quickGloss} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="lightning-bolt" size={20} color={C.gold} />
              <Text style={[cs.quickTitle, SLANT]}>{L("HIZLI BAŞLA")}</Text>
            </View>
            <Text style={cs.quickText}>{L("Kalan adımları biz seçelim: branş, sıklet, görünüm ve hikâye. Hemen salona gir, her şeyi sonradan oynarken öğrenirsin.")}</Text>
            <Button label={L("Hemen başla")} icon="lightning-bolt" tone="gold" onPress={quickStart} />
          </LinearGradient>
          <Text style={cs.orFull}>{L("ya da DEVAM ile karakterini adım adım kendin kur")}</Text>
        </>
      )}

      {step === 2 && (
        <>
          <Title sub={L("Uyruğun, antrenman imkânlarını ve taraftar desteğini belirler.")}>{L("Nerelisin?")}</Title>
          <CountryStep inp={inp} set={set} />
        </>
      )}

      {step === 3 && (
        <>
          <Title sub={L("{0}’deki salonlar. Kaliteli salon daha hızlı geliştirir ama kamp ücretleri de yüksektir. Antrenörün uzmanlık alanına odaklanan kamplar %35 daha verimlidir.", [COUNTRIES[inp.uyruk].ad])}>{L("Salonunu seç")}</Title>
          <GymStep inp={inp} set={set} />
        </>
      )}

      {step === 4 && (
        <>
          <HudBack />
          <Title sub={L("Genç dövüşçü hızlı gelişir ama ham başlar. Yaşlı dövüşçü tecrübeli başlar ama zamanı azdır.")}>{L("Kaç yaşındasın?")}</Title>
          {/* Gençlik Yolu (isteğe bağlı): 12 yaşında dövüş geçmişinin sporunda başla, 18'de MMA'ya geç */}
          {spor === 'boks' ? null : <Pressable onPress={() => set(inp.genclik ? { genclik: false } : { genclik: true, yas: 18 })} style={({ pressed }) => [pressed && { transform: [{ scale: 0.985 }] }]}>
            <BracketPanel on={!!inp.genclik} style={{ marginBottom: 12 }}>
              <View style={cs.ycRow}>
                <GoldMedallion size={54}>
                  <Icon name="sprout" size={26} color="#f1cd6a" />
                </GoldMedallion>
                <View style={{ flex: 1 }}>
                  <Text style={cs.ycTitle}>{(inp.genclik ? L("✓ Gençlik Yolu seçildi") : L("Gençlik Yolu: 12 yaşından başla")).toLocaleUpperCase(LOC)}</Text>
                  <Text style={cs.ycDesc}>{L("Dövüş geçmişinin sporunda (boks, Muay Thai, grappling ya da güreş) çocukken başla. Her yıl bir karar ve bir turnuva; 18'inde MMA'ya geç. Seçmezsen hemen MMA ile başlarsın.")}</Text>
                </View>
                <Icon name={inp.genclik ? 'check-decagram' : 'chevron-right'} size={26} color={inp.genclik ? '#f1cd6a' : '#c9ccd1'} />
              </View>
            </BracketPanel>
          </Pressable>}
          {inp.genclik && spor !== 'boks' ? null : <>
          <View style={cs.ageGrid}>
            {Array.from({ length: 13 }, (_, i) => 18 + i).map((y) => (
              <Pressable key={y} onPress={() => set({ yas: y })} style={({ pressed }) => [cs.ageCell, pressed && { transform: [{ scale: 0.95 }] }]}>
                <MetalTile on={inp.yas === y} style={{ flex: 1 }}>
                  <Text style={[cs.ageText2, inp.yas === y && { color: '#f6d77a' }]}>{y}</Text>
                </MetalTile>
              </Pressable>
            ))}
          </View>
          <BracketPanel>
            <View style={{ padding: 14, gap: 4 }}>
              <P>{L("📈 Gelişim hızı: ×")}{growthMultiplier(inp.yas).toFixed(2)} {L("(kamp puanlarını ve gelişimi çarpar)")}</P>
              <P>{L("💪 Tecrübe bonusu: tüm istatistiklere +")}{Math.round((inp.yas - 18) * 0.45)}</P>
              <P>{L("⏳ Kariyer süresi: yaklaşık")}{' '}{41 - inp.yas} {L("yıl. 32 yaştan sonra hız ve çene düşer.")}</P>
              <P dim>
                {inp.yas <= 22
                  ? L("Sünger gibisin. Her kamp seni ileri taşır, ama ilk maçlarda tecrübesizlik ödetir.")
                  : inp.yas <= 26
                    ? L("Altın yaş. Hem gelişecek zamanın hem de temel bir olgunluğun var.")
                    : L("Olgun bir başlangıç. Daha güçlü başlarsın, ama saat tıkırdıyor.")}
              </P>
            </View>
          </BracketPanel>
          </>}
        </>
      )}

      {step === 5 && (
        <>
          <Title sub={L("Hafif sıkletler hızlı ve dayanıklıdır, ağır sıkletler tek yumrukla bitirir.")}>{L("Hangi sıklette dövüşeceksin?")}</Title>
          <WeightStep inp={inp} set={set} weights={inp.kadin ? WOMEN_WEIGHTS : (Object.keys(WEIGHT_CLASSES) as WeightClass[])} />
        </>
      )}

      {step === 6 && (
        <>
          <Title sub={L("Güçlü ve zayıf yönlerini bu belirler.")}>{L("Dövüş geçmişin ne?")}</Title>
          <BackgroundStep inp={inp} set={set} />
        </>
      )}

      {step === 7 && inp.gorunum && yeni ? <NewLookStep inp={inp} set={set} /> : null}
      {step === 7 && inp.gorunum && !yeni && (
        <>
          <Title sub={L("Kafese girdiğinde herkes bu yüzü görecek.")}>{L("Görünümün")}</Title>
          <View style={{ alignItems: 'center', marginBottom: 14 }}>
            <FighterAvatar look={inp.gorunum} size={170} />
            <Text style={[cs.branchTitle, SLANT, { marginTop: 8 }]}>
              {inp.ad.toLocaleUpperCase(LOC)} {inp.soyad.toLocaleUpperCase(LOC)}
            </Text>
          </View>
          <LookPicker look={inp.gorunum} onChange={(g) => set({ gorunum: g })} />
        </>
      )}

      {step === 8 && (
        <>
          <Title sub={L("Kendin yazabilir ya da senin için yazmamı isteyebilirsin.")}>{L("Hikâyen ne?")}</Title>
          <TextInput disableFullscreenUI
            style={[cs.input, { minHeight: 160, textAlignVertical: 'top' }]}
            multiline
            value={inp.hikaye}
            onChangeText={(hikaye) => set({ hikaye })}
            placeholder={L("Nereden geliyorsun? Seni kafese ne getirdi?")}
            placeholderTextColor={C.faint}
          />
          <Button label={L("BENİM İÇİN YAZ")} tone="ghost" onPress={() => set({ hikaye: generateBackstory(inp) })} />
        </>
      )}

      {step === 9 && stats && (
        <>
          <Title sub={L("{0} · {1} Sıklet · {2} yaş · {3}", [BACKGROUNDS[inp.gecmis].ad, WEIGHT_CLASSES[inp.siklet].ad, inp.yas, COUNTRIES[inp.uyruk].ad])}>
            {inp.ad} {inp.lakap ? `"${inp.lakap}" ` : ''}
            {inp.soyad}
          </Title>
          <View style={cs.statWrap}>
            <HudBack />
            <Image source={EMBLEM_ART} style={cs.statArt} resizeMode="contain" accessibilityIgnoresInvertColors />
            <View style={cs.statCard}>
              <View style={cs.statAccent} />
              {STAT_KEYS.map((k) => (
                <View key={k} style={cs.statRow}>
                  <Text style={cs.statLabel} numberOfLines={1}>{STAT_LABELS[k]}</Text>
                  <View style={cs.statBar}>
                    <LinearGradient colors={['#f6d36b', '#e3ad3f']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[cs.statFill, { width: `${stats[k]}%` }]} />
                  </View>
                  <Text style={cs.statVal}>{stats[k]}</Text>
                </View>
              ))}
            </View>
          </View>
          {inp.hikaye ? <P dim>{inp.hikaye}</P> : null}
          <P dim>{L("⭐ Kariyere")}{' '}{START_POINTS} {L("gelişim puanıyla başlıyorsun. Kariyer ekranındaki GELİŞİM sekmesinden istediğin istatistiğe harcayabilirsin.")}</P>
          <ModCards ids={inp.kartlar ?? []} onChange={(ids) => set({ kartlar: ids })} />
          <GoldFrameButton
            label={L("ZARI YENİDEN AT ({0} hak)", [rerolls])}
            disabled={rerolls <= 0}
            onPress={() => {
              setStats(rollStartingStats(inp));
              setRerolls(rerolls - 1);
            }}
          />
          {rerolls <= 0 && MONETIZATION && bonusRolls < 3 ? (
            <Button
              label={premium ? L("👑 Bir zar hakkı daha") : L("📺 Reklam izle: bir zar hakkı daha")}
              tone="gold"
              onPress={async () => {
                if ((await showRewarded('zar')) === 'odul') {
                  setBonusRolls(bonusRolls + 1);
                  setRerolls(1);
                }
              }}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}

export { BRANCH_THEME } from './CreateSteps';

function Swatches({ colors, value, onPick }: { colors: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <View style={cs.swatches}>
      {colors.map((c, i) => (
        <Pressable key={c} onPress={() => onPick(i)} style={[cs.swatch, { backgroundColor: c }, value === i && cs.swatchOn]} />
      ))}
    </View>
  );
}

function Chips<T extends string>({ items, value, onPick }: { items: { key: T; ad: string }[]; value: T; onPick: (k: T) => void }) {
  return (
    <View style={cs.chips}>
      {items.map((it) => (
        <Pressable key={it.key} onPress={() => onPick(it.key)} style={[cs.lookChip, value === it.key && cs.lookChipOn]}>
          <Text style={[cs.lookChipText, value === it.key && { color: '#fff' }]}>{it.ad}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export type LookSection = 'yuz' | 'sac' | 'detay';
export function LookPicker({ look, onChange, only, bare }: { look: Appearance; onChange: (g: Appearance) => void; /** Yalnızca bu bölüm (yeni görünüm); yoksa hepsi */ only?: LookSection; /** Kart çerçevesi ve Rastgele düğmesi olmadan */ bare?: boolean }) {
  const show = (x: LookSection) => !only || only === x;
  const set = (p: Partial<Appearance>) => onChange({ ...look, ...p });
  // Şampiyon Paketi: özel saç renkleri ve oluştururken ek dövmeler (web sürümünde açık)
  const premium = usePremium();
  const pro = premium || !PURCHASES;
  const [lockMsg, setLockMsg] = useState(false);
  const proOnly = (fn: () => void) => () => (pro ? fn() : setLockMsg(true));
  const tats = look.dovmeler ?? [];
  const toggleTat = (t: 'gogus' | 'kol' | 'boyun') => set({ dovmeler: tats.includes(t) ? tats.filter((x) => x !== t) : [...tats, t] });
  const rnd = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
  const Wrap = bare ? View : Card;
  return (
    <Wrap>
      {show('yuz') ? (
        <>
          <Text style={cs.label}>{L("TEN RENGİ")}</Text>
          <Swatches colors={SKIN_TONES} value={look.ten} onPick={(ten) => set({ ten })} />
        </>
      ) : null}
      {show('sac') ? (
        <>
      <Text style={cs.label}>{L("SAÇ MODELİ")}</Text>
      <Chips items={HAIR_STYLES} value={look.sac} onPick={(sac) => set({ sac })} />
      <Text style={cs.label}>{L("SAÇ RENGİ")}</Text>
      <Swatches colors={HAIR_COLORS} value={look.sacRenk} onPick={(sacRenk) => (sacRenk < NATURAL_HAIR ? set({ sacRenk }) : proOnly(() => set({ sacRenk }))())} />
      <Text style={cs.proNote}>{L("👑 Son beş renk Şampiyon Paketi ile")}</Text>
        </>
      ) : null}
      {show('yuz') ? (
        <>
          <Text style={cs.label}>{L("GÖZ RENGİ")}</Text>
          <Swatches colors={EYE_COLORS} value={look.goz} onPick={(goz) => set({ goz })} />
        </>
      ) : null}
      {show('sac') && !look.kadin ? (
        <>
          <Text style={cs.label}>{L("SAKAL")}</Text>
          <Chips items={BEARDS} value={look.sakal} onPick={(sakal) => set({ sakal })} />
        </>
      ) : null}
      {show('yuz') ? (
        <>
      <Text style={cs.label}>{L("YÜZ ŞEKLİ")}</Text>
      <Chips items={FACE_SHAPES} value={String(look.yuz ?? 0)} onPick={(k) => set({ yuz: Number(k) })} />
      <Text style={cs.label}>{L("GÖZLER")}</Text>
      <Chips items={EYE_SHAPES} value={String(look.gozSekil ?? 1)} onPick={(k) => set({ gozSekil: Number(k) })} />
      <Text style={cs.label}>{L("BURUN")}</Text>
      <Chips items={NOSES} value={String(look.burun ?? 0)} onPick={(k) => set({ burun: Number(k) })} />
      <Text style={cs.label}>{L("DUDAKLAR")}</Text>
      <Chips items={LIPS} value={String(look.dudak ?? 1)} onPick={(k) => set({ dudak: Number(k) })} />
      <Text style={cs.label}>{L("KAŞLAR")}</Text>
      <Chips items={BROWS} value={String(look.kas ?? 1)} onPick={(k) => set({ kas: Number(k) })} />
        </>
      ) : null}
      {show('detay') ? (
        <>
      <Text style={cs.label}>{L("DETAYLAR")}</Text>
      <Chips
        items={[
          { key: 'yara', ad: look.yara ? L("✓ Kaşta yara izi") : L("Kaşta yara izi") },
          { key: 'dovme', ad: look.dovme ? L("✓ Omuz dövmesi") : L("Omuz dövmesi") },
          { key: 'kulak', ad: look.kulak ? L("✓ Dövüşçü kulağı") : L("Dövüşçü kulağı") },
        ]}
        value={(look.yara ? 'yara' : '') as 'yara'}
        onPick={(k) => set(k === 'yara' ? { yara: !look.yara } : k === 'dovme' ? { dovme: !look.dovme } : { kulak: look.kulak ? 0 : 1 })}
      />
      <Text style={cs.label}>{L("DÖVMELER 👑")}</Text>
      <Chips
        items={[
          { key: 'gogus' as const, ad: tats.includes('gogus') ? L("✓ Göğüs") : L("Göğüs") },
          { key: 'kol' as const, ad: tats.includes('kol') ? L("✓ Kol") : L("Kol") },
          { key: 'boyun' as const, ad: tats.includes('boyun') ? L("✓ Boyun") : L("Boyun") },
        ]}
        value={'' as 'gogus'}
        onPick={(k) => proOnly(() => toggleTat(k))()}
      />
        </>
      ) : null}
      {lockMsg && !pro ? <Text style={[cs.proNote, { color: C.gold }]}>{L("Bu seçenek Şampiyon Paketi ile açılır. Menüdeki Şampiyon Paketi kartından alabilirsin.")}</Text> : null}
      {bare ? null : (
      <View style={{ marginTop: 12 }}>
        <Button
          label={L("Rastgele")}
          icon="dice-multiple"
          tone="ghost"
          onPress={() =>
            onChange({
              ten: Math.floor(Math.random() * SKIN_TONES.length),
              sac: rnd(HAIR_STYLES).key,
              sacRenk: Math.floor(Math.random() * (NATURAL_HAIR - 1)),
              goz: Math.floor(Math.random() * EYE_COLORS.length),
              // Kadın dövüşçüde sakal olmaz
              sakal: look.kadin ? 'yok' : rnd(BEARDS).key,
              yara: Math.random() < 0.25,
              dovme: Math.random() < 0.3,
              yuz: Math.floor(Math.random() * FACE_SHAPES.length),
              burun: Math.floor(Math.random() * NOSES.length),
              gozSekil: Math.floor(Math.random() * EYE_SHAPES.length),
              dudak: Math.floor(Math.random() * LIPS.length),
              kas: Math.floor(Math.random() * BROWS.length),
              kulak: Math.random() < 0.3 ? 1 : 0,
              // Cinsiyet ve seçilmiş ek dövmeler (Şampiyon Paketi) rastgeleyle kaybolmaz
              ...(look.kadin ? { kadin: true } : {}),
              ...(look.dovmeler ? { dovmeler: look.dovmeler } : {}),
            })
          }
        />
      </View>
      )}
    </Wrap>
  );
}


// ---------- Yeni görünüm: adım başlığı ve görünüm adımı (sahne, kategori rayı, hazır yüzler) ----------

/** Adım başlığı: "DÖVÜŞÇÜ OLUŞTUR · 2/8" ve parçalı ilerleme. */
function NewStepHead({ step, total }: { step: number; total: number }) {
  return (
    <View style={nl.head}>
      <Text style={nl.headKicker}>
        {L("DÖVÜŞÇÜ OLUŞTUR")} · {Math.min(step, total)}/{total}
      </Text>
      <View style={nl.segs}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[nl.seg, i < step && { backgroundColor: C.red }]} />
        ))}
      </View>
    </View>
  );
}

const LOOK_CATS: { key: LookSection; ad: string; icon: IconName }[] = [
  { key: 'yuz', ad: L("Yüz"), icon: 'face-man-outline' },
  { key: 'sac', ad: L("Saç ve sakal"), icon: 'content-cut' },
  { key: 'detay', ad: L("İz ve dövme"), icon: 'needle' },
];

function NewLookStep({ inp, set }: { inp: NewFighterInput; set: (p: Partial<NewFighterInput>) => void }) {
  useCosmetics();
  const [cat, setCat] = useState<LookSection>('yuz');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 100000));
  const look = inp.gorunum ?? DEFAULT_LOOK;
  const kadin = !!inp.kadin;
  const country = COUNTRIES[inp.uyruk]?.ad ?? inp.uyruk;
  /** Hazır yüzler: ülkeye ve cinsiyete uygun on yüz; yenile ile değişir. Gri saç verilmez. */
  const faces = Array.from({ length: 15 }, (_, i) => {
    const g = { ...lookFor({ id: `hazir-${seed}-${i}`, uyruk: country, kadin }) };
    if (g.sacRenk >= NATURAL_HAIR - 1) g.sacRenk = g.sacRenk % (NATURAL_HAIR - 1);
    return kadin ? { ...g, kadin: true } : g;
  });
  const same = (a: Appearance) => JSON.stringify(a) === JSON.stringify(look);
  const pick = (g: Appearance) => set({ gorunum: { ...g, dovmeler: look.dovmeler } });
  const random = () => {
    const g = { ...lookFor({ id: `rastgele-${Date.now()}`, uyruk: country, kadin }) };
    if (g.sacRenk >= NATURAL_HAIR - 1) g.sacRenk = g.sacRenk % (NATURAL_HAIR - 1);
    set({ gorunum: kadin ? { ...g, kadin: true } : g });
  };
  return (
    <View>
      <Text style={nl.stepTitle}>{L("GÖRÜNÜM")}</Text>
      <Text style={nl.stepSub}>{L("Kafese girdiğinde herkes bu yüzü görecek.")}</Text>
      {/* Sahne */}
      <View style={nl.stage}>
        <LinearGradient colors={['#1a0b07', '#3a1208', '#0a0504']} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <SvgRadial id="lookGlow" cx="50%" cy="78%" r="60%">
              <Stop offset="0" stopColor="#ff7a2e" stopOpacity={0.55} />
              <Stop offset="0.45" stopColor="#d1360f" stopOpacity={0.28} />
              <Stop offset="1" stopColor="#d1360f" stopOpacity={0} />
            </SvgRadial>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#lookGlow)" />
        </Svg>
        <LinearGradient colors={['rgba(255,255,255,0.13)', 'rgba(255,255,255,0)']} style={nl.cone} />
        <CageBg opacity={0.06} />
        <View style={nl.floor} />
        <View style={nl.figure} pointerEvents="none">
          <Standing look={look} kit={playerKit()} h={330} />
        </View>
        <View style={nl.rail}>
          {LOOK_CATS.map((c) => {
            const on = c.key === cat;
            return (
              <Pressable key={c.key} accessibilityLabel={c.ad} onPress={() => setCat(c.key)} style={({ pressed }) => [nl.railBtn, on && nl.railOn, pressed && { opacity: 0.8 }]}>
                <Icon name={c.key === 'yuz' && kadin ? 'face-woman' : c.icon} size={20} color={on ? '#040405' : '#c3c8d1'} />
              </Pressable>
            );
          })}
        </View>
        <View style={nl.nameBox}>
          <Text style={[nl.name, SLANT]} numberOfLines={1}>
            {`${inp.ad} ${inp.soyad}`.trim() || L("Adsız Dövüşçü")}
          </Text>
          <Text style={nl.nameSub} numberOfLines={1}>
            {WEIGHT_CLASSES[inp.siklet].ad.toLocaleUpperCase(LOC)} · {BACKGROUNDS[inp.gecmis].ad.toLocaleUpperCase(LOC)}
          </Text>
        </View>
        <View style={nl.portrait}>
          <FighterAvatar look={look} size={74} ring={C.red} />
        </View>
      </View>

      {/* Hazır yüzler */}
      <View style={nl.panel}>
        <View style={nl.panelHead}>
          <Text style={nl.panelTitle}>{L("HAZIR YÜZLER")}</Text>
          <Pressable onPress={() => setSeed(seed + 1)} hitSlop={8} style={nl.refresh}>
            <Icon name="refresh" size={14} color={C.dim} />
            <Text style={nl.refreshText}>{L("Yenile")}</Text>
          </Pressable>
        </View>
        <View style={nl.faces}>
          {faces.map((g, i) => {
            const on = same(g);
            return (
              <Pressable key={i} accessibilityLabel={L("Yüz {0}", [i + 1])} onPress={() => pick(g)} style={({ pressed }) => [nl.face, on && nl.faceOn, pressed && { opacity: 0.8 }]}>
                <AvatarHD look={g} size={62} frame="kare" ring={on ? C.red : '#3a3d44'} bg="#24272d" />
                {on ? (
                  <View style={nl.faceCheck}>
                    <Icon name="check-bold" size={10} color="#040405" />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Seçili kategorinin ayarları */}
      <View style={nl.panel}>
        <Text style={nl.panelTitle}>{LOOK_CATS.find((c) => c.key === cat)?.ad.toLocaleUpperCase(LOC)}</Text>
        <LookPicker look={look} onChange={(g) => set({ gorunum: g })} only={cat} bare />
      </View>
      <Pressable onPress={random} style={({ pressed }) => [nl.random, pressed && { opacity: 0.8 }]}>
        <Icon name="dice-multiple" size={18} color={C.text} />
        <Text style={nl.randomText}>{L("RASTGELE")}</Text>
      </Pressable>
    </View>
  );
}

const nl = StyleSheet.create({
  head: { gap: 6, marginBottom: 12 },
  headKicker: { color: C.dim, fontFamily: F.bold, fontSize: 10.5, letterSpacing: 2 },
  segs: { flexDirection: 'row', gap: 4 },
  seg: { flex: 1, height: 4, backgroundColor: C.border },
  stepTitle: { color: C.text, fontFamily: F.display, fontSize: 22, letterSpacing: 1.5 },
  stepSub: { color: C.dim, fontFamily: F.body, fontSize: 12.5, marginTop: 2, marginBottom: 10 },
  stage: { height: 400, overflow: 'hidden', borderRadius: 4, marginBottom: 10 },
  cone: { position: 'absolute', left: '25%', right: '25%', top: -40, height: 380, transform: [{ scaleX: 1.4 }] },
  floor: { position: 'absolute', left: -40, right: -40, bottom: -50, height: 130, borderRadius: 200, backgroundColor: '#140908' },
  glow: { position: 'absolute', left: '10%', right: '10%', bottom: 10, height: 220, borderRadius: 200, backgroundColor: 'rgba(255,90,31,0.28)' },
  glow2: { position: 'absolute', left: '25%', right: '25%', bottom: 40, height: 140, borderRadius: 140, backgroundColor: 'rgba(255,140,60,0.22)' },
  figure: { position: 'absolute', left: '50%', marginLeft: -132, bottom: 14 },
  rail: { position: 'absolute', left: 12, top: 16, gap: 8 },
  railBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(12,13,16,0.85)', borderWidth: 2, borderColor: '#2a2d34', alignItems: 'center', justifyContent: 'center' },
  railOn: { backgroundColor: C.text, borderColor: C.text },
  nameBox: { position: 'absolute', right: 14, top: 14, alignItems: 'flex-end', maxWidth: '62%' },
  name: { color: C.text, fontFamily: F.display, fontSize: 22, letterSpacing: 1, borderBottomWidth: 2, borderBottomColor: C.text, paddingBottom: 2 },
  nameSub: { color: C.dim, fontFamily: F.bold, fontSize: 10.5, letterSpacing: 1.5, marginTop: 3 },
  portrait: { position: 'absolute', right: 12, bottom: 12 },
  panel: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 4, padding: 12, marginBottom: 10 },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  panelTitle: { color: C.dim, fontFamily: F.displayMed, fontSize: 13, letterSpacing: 2.5 },
  refresh: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  refreshText: { color: C.dim, fontFamily: F.semi, fontSize: 11.5 },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  face: { width: '18%', flexGrow: 1, height: 70, borderRadius: 3, borderWidth: 2, borderColor: '#2a2d34', backgroundColor: '#24272d', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  faceOn: { borderColor: C.red },
  faceCheck: { position: 'absolute', left: 3, top: 3, width: 16, height: 16, borderRadius: 3, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  random: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderWidth: 1, borderColor: '#2a2d34', backgroundColor: '#14161a', borderRadius: 3, marginBottom: 4 },
  randomText: { color: C.text, fontFamily: F.display, fontSize: 15, letterSpacing: 1.5 },
});

const EMBLEM_ART = require('../../assets/art/olusturma_eldiven.webp');

/** İstatistik kartının arkasındaki kırmızı ölçüm ekranı çizgileri (daireler, yaylar, artı işaretleri) */
function HudBack() {
  const R = '#ff3b3b';
  return (
    <View pointerEvents="none" style={cs.hud}>
      <Svg width={300} height={440} viewBox="0 0 300 440">
        <Circle cx={170} cy={210} r={150} stroke={R} strokeOpacity={0.1} strokeWidth={1} fill="none" />
        <Circle cx={170} cy={210} r={118} stroke={R} strokeOpacity={0.16} strokeWidth={1} fill="none" strokeDasharray="2 4" />
        <Circle cx={170} cy={210} r={86} stroke={R} strokeOpacity={0.12} strokeWidth={6} fill="none" strokeDasharray="40 30" />
        <Circle cx={170} cy={210} r={150} stroke={R} strokeOpacity={0.35} strokeWidth={3} fill="none" strokeDasharray="70 400" />
        <Circle cx={60} cy={350} r={58} stroke={R} strokeOpacity={0.14} strokeWidth={1} fill="none" />
        <Circle cx={60} cy={350} r={40} stroke={R} strokeOpacity={0.25} strokeWidth={4} fill="none" strokeDasharray="30 220" />
        <Circle cx={250} cy={60} r={22} stroke={R} strokeOpacity={0.22} strokeWidth={1} fill="none" />
        <Circle cx={250} cy={60} r={3} fill={R} fillOpacity={0.4} />
        <SvgLine x1={20} y1={210} x2={300} y2={210} stroke={R} strokeOpacity={0.1} />
        <SvgLine x1={170} y1={40} x2={170} y2={400} stroke={R} strokeOpacity={0.1} />
        {Array.from({ length: 9 }, (_, i) => (
          <Rect key={i} x={272} y={300 + i * 9} width={i % 3 ? 8 : 16} height={2} fill={R} fillOpacity={0.3} />
        ))}
        <SvgText x={214} y={22} fill={R} fillOpacity={0.45} fontSize={7} letterSpacing={1.5}>
          TELEMETRY
        </SvgText>
      </Svg>
    </View>
  );
}

/** Zorluk kartları: isteğe bağlı ek kurallar; seçilenler efsane puanını çarpar. */
function ModCards({ ids, onChange }: { ids: CardId[]; onChange: (ids: CardId[]) => void }) {
  const mult = cardMult(ids);
  return (
    <View style={cs.mcWrap}>
      <View style={cs.mcHead}>
        <Text style={[cs.mcTitle, SLANT]}>{L("ZORLUK KARTLARI")}</Text>
        <Text style={[cs.mcMult, mult > 1 && { color: '#f3cf6b' }]}>{L("Efsane puanı ×{0}", [mult.toFixed(2)])}</Text>
      </View>
      <Text style={cs.mcSub}>{L("İsteğe bağlı. Seçtiğin her kart kariyeri zorlaştırır, efsane puanını katlar.")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
        {CARD_IDS.map((id) => {
          const c = MOD_CARDS[id];
          const on = ids.includes(id);
          return (
            <Pressable key={id} onPress={() => onChange(on ? ids.filter((x) => x !== id) : [...ids, id])} style={({ pressed }) => [pressed && { transform: [{ scale: 0.96 }] }]}>
              <LinearGradient colors={on ? ['#fff0b8', '#c9952f', '#8a5f17'] : ['#4d535a', '#25282c', '#3b3f44']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[cs.mcRim, on && cs.mcRimOn]}>
                <LinearGradient colors={[c.renk + (on ? '55' : '22'), '#121317']} style={cs.mcCard}>
                  <Icon name={c.icon as IconName} size={26} color={on ? '#fff' : c.renk} />
                  <Text style={cs.mcName} numberOfLines={1}>{c.ad().toLocaleUpperCase(LOC)}</Text>
                  <Text style={cs.mcDesc} numberOfLines={4}>{c.aciklama()}</Text>
                  <Text style={[cs.mcX, { color: on ? '#f3cf6b' : '#9aa1a9' }]}>×{c.carpan.toFixed(2)}</Text>
                </LinearGradient>
              </LinearGradient>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Koyu zeminli, altın çerçeveli ve köşe okları olan buton */
function GoldFrameButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [{ marginVertical: 6, opacity: disabled ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      <LinearGradient colors={['#f7dc86', '#a87a22', '#f1cd6a', '#7d5813']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={cs.gfOuter}>
        <LinearGradient colors={['#26272b', '#111113', '#08080a']} style={cs.gfInner}>
          <View style={[cs.gfArrow, { left: -1, borderLeftWidth: 0, borderRightWidth: 9, borderRightColor: '#f1cd6a' }]} />
          <View style={[cs.gfArrow, { right: -1, borderRightWidth: 0, borderLeftWidth: 9, borderLeftColor: '#f1cd6a' }]} />
          <Text style={[cs.gfText, SLANT]}>{label.toLocaleUpperCase(LOC)}</Text>
        </LinearGradient>
      </LinearGradient>
    </Pressable>
  );
}

const cs = StyleSheet.create({
  proNote: { color: C.faint, fontFamily: F.body, fontSize: 11, marginTop: 4 },
  challenge: { backgroundColor: '#2a0a0f', borderWidth: 1, borderColor: C.red, borderRadius: 12, padding: 12, gap: 2, marginBottom: 12 },
  challengeKicker: { color: C.red, fontFamily: F.semi, fontSize: 10, letterSpacing: 2 },
  challengeName: { color: C.text, fontFamily: F.display, fontSize: 17 },
  challengeDesc: { color: C.dim, fontFamily: F.body, fontSize: 12, lineHeight: 17 },
  genderRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  gender: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  genderOn: { backgroundColor: C.gold, borderColor: C.gold },
  genderText: { color: C.dim, fontFamily: F.display, fontSize: 15, letterSpacing: 1 },
  dice: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4, marginTop: -4, marginBottom: 14 },
  diceText: { color: C.gold, fontFamily: F.semi, fontSize: 13 },
  kicker: { color: C.faint, fontFamily: F.semi, fontSize: 10.5, letterSpacing: 1.6, marginBottom: 6 },
  quick: { borderWidth: 1.2, borderColor: '#4a4436', borderTopColor: '#7a6d4e', borderRadius: 14, padding: 14, gap: 8, overflow: 'hidden' },
  quickGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 1, backgroundColor: 'rgba(255,240,200,0.35)' },
  quickTitle: { color: C.gold, fontFamily: F.display, fontSize: 18, letterSpacing: 1 },
  quickText: { color: C.dim, fontFamily: F.body, fontSize: 13, lineHeight: 19 },
  orFull: { color: C.faint, fontFamily: F.semi, fontSize: 12, textAlign: 'center', marginTop: 12 },
  heightHint: { color: C.faint, fontFamily: F.body, fontSize: 12, lineHeight: 17, marginBottom: 8 },
  heights: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  height: { flex: 1, alignItems: 'center', backgroundColor: C.card, borderRadius: R, borderWidth: 1, borderColor: C.border, paddingVertical: 10 },
  heightOn: { backgroundColor: C.red, borderColor: C.red },
  heightVal: { color: C.text, fontFamily: F.display, fontSize: 20 },
  heightUnit: { color: C.faint, fontFamily: F.display, fontSize: 10, letterSpacing: 1 },
  heightMod: { color: C.dim, fontFamily: F.body, fontSize: 10, textAlign: 'center', marginTop: 4, lineHeight: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, marginBottom: 12 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8, marginBottom: 14 },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: '#000' },
  swatchOn: { borderColor: '#fff', transform: [{ scale: 1.15 }] },
  lookChip: { borderWidth: 1, borderColor: C.border, backgroundColor: C.cardAlt, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 3, transform: [{ skewX: '-8deg' }] },
  lookChipOn: { backgroundColor: C.red, borderColor: C.red },
  lookChipText: { color: C.dim, fontFamily: F.display, fontSize: 13, letterSpacing: 0.5 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  chipText: { fontSize: 11, fontFamily: F.bold },
  branch: { backgroundColor: C.card, borderRadius: R, borderWidth: 1.5, padding: 14, paddingLeft: 18, marginBottom: 10, overflow: 'hidden' },
  branchStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  branchMore: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border },
  branchTitle: { color: C.text, fontSize: 22, fontFamily: F.display, letterSpacing: 0.5 },
  branchDesc: { color: C.dim, fontFamily: F.body, fontSize: 13, lineHeight: 19, marginTop: 4 },
  boxBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#f2c14e88', backgroundColor: '#f2c14e14', borderRadius: 12, padding: 12, marginBottom: 12 },
  boxT: { color: '#f2c14e', fontFamily: F.display, fontSize: 16, letterSpacing: 1 },
  boxS: { color: C.dim, fontFamily: F.semi, fontSize: 12, marginTop: 2 },
  step: { color: C.red, fontSize: 12, fontFamily: F.black, letterSpacing: 1.5, marginBottom: 10 },
  label: { color: C.dim, fontFamily: F.body, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: C.card, borderRadius: R, borderWidth: 1, borderColor: C.border, color: C.text, padding: 14, fontFamily: F.body, fontSize: 16, marginBottom: 10 },
  ageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  age: { width: 56, height: 48, borderRadius: 10, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  ageText: { color: C.text, fontSize: 17, fontFamily: F.bold },
  statWrap: { marginBottom: 16, minHeight: 290, justifyContent: 'center' },
  hud: { position: 'absolute', right: -40, top: -70 },
  statArt: { position: 'absolute', right: -22, top: -6, width: '46%', height: 300 },
  statCard: { width: '62%', backgroundColor: 'rgba(14,15,18,0.92)', borderWidth: 1, borderColor: '#2b2d33', borderRadius: 10, paddingVertical: 12, paddingLeft: 18, paddingRight: 12, overflow: 'hidden' },
  statAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: C.gold },
  statRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 6, gap: 8 },
  statLabel: { color: '#d4d6db', width: 74, fontFamily: F.body, fontSize: 14 },
  statBar: { flex: 1, height: 11, backgroundColor: '#1c1d22', borderRadius: 6, overflow: 'hidden' },
  statFill: { height: 11, borderRadius: 6 },
  statVal: { color: '#fff', width: 26, textAlign: 'right', fontFamily: F.black, fontSize: 16 },
  ycRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  ycTitle: { color: '#eef0f3', fontFamily: F.display, fontSize: 17, letterSpacing: 0.5 },
  ycDesc: { color: '#b9bcc2', fontFamily: F.body, fontSize: 12.5, lineHeight: 17, marginTop: 3 },
  ageCell: { width: '10.5%', aspectRatio: 1 },
  ageText2: { color: '#e6e8eb', fontFamily: F.display, fontSize: 19, transform: [{ skewX: '-8deg' }], textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  mcWrap: { marginTop: 6, marginBottom: 12, gap: 4 },
  mcHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  mcTitle: { color: '#eef0f3', fontFamily: F.display, fontSize: 18, letterSpacing: 0.6 },
  mcMult: { color: C.dim, fontFamily: F.display, fontSize: 14 },
  mcSub: { color: C.dim, fontFamily: F.body, fontSize: 12, marginBottom: 4 },
  mcRim: { borderRadius: 10, padding: 1.8 },
  mcRimOn: { shadowColor: '#f3cf6b', shadowOpacity: 0.6, shadowRadius: 9, shadowOffset: { width: 0, height: 0 } },
  mcCard: { width: 136, height: 168, borderRadius: 8.5, padding: 10, gap: 4 },
  mcName: { color: '#fff', fontFamily: F.display, fontSize: 14, letterSpacing: 0.4 },
  mcDesc: { color: '#c9ccd1', fontFamily: F.body, fontSize: 11, lineHeight: 14.5, flex: 1 },
  mcX: { fontFamily: F.display, fontSize: 16 },
  gfOuter: { borderRadius: 8, padding: 1.6, shadowColor: '#f1cd6a', shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  gfInner: { borderRadius: 7, paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  gfArrow: { position: 'absolute', top: '50%', marginTop: -7, width: 0, height: 0, borderTopWidth: 7, borderBottomWidth: 7, borderTopColor: 'transparent', borderBottomColor: 'transparent' },
  gfText: { color: '#ece6d6', fontFamily: F.display, fontSize: 18, letterSpacing: 1 },
});
