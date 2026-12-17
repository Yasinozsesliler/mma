// Geniş mağaza: Sepet (yüzlerce kurgusal markalı ürün), Emlak, Galeri (otomobil, tekne, jet) ve Deneyimler.
// Kartlar alışveriş uygulaması gibi açık zeminli; dokununca ayrıntı penceresi açılır (satın al / hediye et).
import { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { BODY_PHOTO, CAT_PHOTO, EXP_PHOTO, HOUSE_PHOTO } from './shopPhotos';
import { sfx } from '../audio';
import { money } from '../engine/career';
import {
  BODY_NAMES,
  buyCat,
  catalog,
  catLevel,
  catPrice,
  doExperience,
  estates,
  EXPERIENCES,
  expDoneThisWeek,
  expImage,
  giftTargets,
  itemImage,
  LVL_NAMES,
  subOf,
  type CatApp,
  type CatItem,
  type Dept,
  type GiftTo,
} from '../engine/catalog';
import { hashStr } from '../engine/catalogArt';
import type { GameState } from '../engine/types';
import { L, LOC } from '../i18n';
import { fmtLeft, markTasteEndSeen, openShop, tasteEnds, tasteJustEnded, useFirstBloodState, useNow, usePremium } from '../monetization';
import { Icon, SLANT, type IconName } from './components';
import type { Act } from './GameScreens';
import { C, F } from './theme';

const DEPTS: { id: Dept | 'hepsi'; ad: () => string; icon: IconName }[] = [
  { id: 'hepsi', ad: () => L("Tümü"), icon: 'view-grid' },
  { id: 'moda', ad: () => L("Moda"), icon: 'hanger' },
  { id: 'saat', ad: () => L("Saat ve takı"), icon: 'watch' },
  { id: 'elek', ad: () => L("Elektronik"), icon: 'laptop' },
  { id: 'ev', ad: () => L("Ev ve yaşam"), icon: 'sofa' },
  { id: 'spor', ad: () => L("Spor"), icon: 'dumbbell' },
];
const PAGE = 24;
/** Vitrin sırası: önce lüks, sonra karışık kategoriler (aynı türden ürünler art arda gelmesin) */
const SEG_RANK = { super: 3, luks: 2, orta: 1, eko: 0 } as const;
const mix = (id: string) => hashStr(id) % 997;

function Stars({ v }: { v: number }) {
  const full = Math.round(v);
  return (
    <Text style={cs.stars}>
      {'★'.repeat(full)}
      <Text style={{ color: '#c9ccd3' }}>{'★'.repeat(5 - full)}</Text>
    </Text>
  );
}

/** Ürünün fotoğrafı (kategori / ev türü / gövde); yoksa çizimi. */
function photoOf(it: CatItem) {
  const p = it.p as { kind?: string; body?: string } | undefined;
  if (it.app === 'emlak') return p?.kind ? HOUSE_PHOTO[p.kind] : undefined;
  if (it.app === 'oto') return BODY_PHOTO[p?.body ?? it.art];
  return CAT_PHOTO[it.kind];
}
function ItemPic({ it }: { it: CatItem }) {
  const src = photoOf(it);
  if (src) return <Image source={src} style={cs.fill} resizeMode="cover" />;
  return <SvgXml xml={itemImage(it)} width="100%" height="100%" />;
}

function Card({ it, s, premium, onOpen }: { it: CatItem; s: GameState; premium: boolean; onOpen: () => void }) {
  const lvl = catLevel(s);
  const lock = it.lvl > lvl;
  const own = (s.envanter ?? []).includes(it.id);
  const price = catPrice(it, premium);
  return (
    <Pressable onPress={onOpen} style={({ pressed }) => [cs.card, pressed && { transform: [{ scale: 0.97 }] }]}>
      <View style={cs.cardArt}>
        <ItemPic it={it} />
        {it.pex ? <Text style={cs.crown}>👑</Text> : null}
        {lock ? (
          <View style={cs.lock}>
            <Icon name="lock" size={14} color="#fff" />
            <Text style={cs.lockText}>{LVL_NAMES()[it.lvl]}</Text>
          </View>
        ) : null}
        {own ? (
          <View style={cs.own}>
            <Icon name="check-bold" size={12} color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={cs.cardBody}>
        {it.brand ? <Text style={cs.brand} numberOfLines={1}>{it.brand}</Text> : null}
        <Text style={cs.model} numberOfLines={1}>
          {it.app === 'emlak' ? L(it.kind) : it.model}
        </Text>
        <Text style={cs.kind} numberOfLines={1}>
          {it.app === 'emlak' ? `${it.m2} m² · ${L(it.yer ?? '')}` : it.app === 'oto' ? L(BODY_NAMES[String(it.p.body ?? it.art)] ?? it.kind) : L(it.kind)}
        </Text>
        {it.stars ? <Stars v={it.stars} /> : null}
        <Text style={cs.price}>
          {premium && price < it.price ? <Text style={cs.strike}>{money(it.price)} </Text> : null}
          {money(price)}
        </Text>
      </View>
    </Pressable>
  );
}

function Detail({ it, s, act, premium, onClose, onMsg }: { it: CatItem; s: GameState; act: Act; premium: boolean; onClose: () => void; onMsg: (m: string) => void }) {
  const lvl = catLevel(s);
  const lock = it.lvl > lvl;
  const own = (s.envanter ?? []).includes(it.id);
  const price = catPrice(it, premium);
  const afford = s.para >= price;
  const needPrem = !!it.pex && !premium;
  const title = it.app === 'emlak' ? `${L(it.kind)} · ${L(it.yer ?? '')}` : it.name;
  const chips: [IconName, string][] = [];
  if (it.app === 'emlak') chips.push(['ruler-square', `${it.m2} m²`], ['bed', L("{0} oda", [it.oda])]);
  if (it.app === 'oto' && it.hp) chips.push(['speedometer', `${it.hp} hp`], ['gas-station', L(it.yakit ?? '')], ['road-variant', it.km ? `${it.km.toLocaleString(LOC)} km` : L("Sıfır km")]);
  if (it.fol) chips.push(['account-multiple-plus', L("+{0} takipçi", [it.fol])]);
  if (it.pop) chips.push(['star-four-points', L("+{0} popülerlik", [it.pop])]);
  if (it.seg !== 'eko' && it.app === 'sepet') chips.push(['fire', L("Motivasyon +1 (4 haftada bir)")]);
  if (it.dinlenme) chips.push(['bed-clock', L("+%{0} iyileşme", [Math.round(it.dinlenme * 100)])]);
  const buyNow = (gift?: GiftTo) =>
    act((x) => {
      const before = x.para;
      onMsg(buyCat(x, it.id, premium, gift));
      if (x.para < before) {
        sfx('cash');
        onClose();
      }
    });
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={cs.backdrop} onPress={onClose}>
        <Pressable style={cs.sheet} onPress={() => undefined}>
          <ScrollView contentContainerStyle={{ paddingBottom: 18 }}>
            <View style={cs.bigArt}>
              <ItemPic it={it} />
              {it.pex ? <Text style={[cs.crown, { fontSize: 22 }]}>👑</Text> : null}
            </View>
            <View style={{ paddingHorizontal: 16, gap: 4 }}>
              {it.brand ? <Text style={cs.dBrand}>{it.brand.toUpperCase()}</Text> : null}
              <Text style={[cs.dTitle, SLANT]}>{title}</Text>
              <Text style={cs.dKind}>{[L(it.kind), subOf(it)].filter(Boolean).join(' · ')}</Text>
              {it.stars ? (
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Stars v={it.stars} />
                  <Text style={cs.dRev}>{`${it.stars.toFixed(1)} · ${L("{0} değerlendirme", [it.rev.toLocaleString(LOC)])}`}</Text>
                </View>
              ) : null}
              <View style={cs.chips}>
                {chips.map(([ic, t]) => (
                  <View key={t} style={cs.chip}>
                    <Icon name={ic} size={13} color="#3a3f47" />
                    <Text style={cs.chipText}>{t}</Text>
                  </View>
                ))}
              </View>
              <Text style={cs.dPrice}>
                {premium && price < it.price ? <Text style={cs.strike}>{money(it.price)} </Text> : null}
                {money(price)}
              </Text>
              {premium ? <Text style={cs.premNote}>{L("👑 Premium indirimi uygulandı (%10)")}</Text> : null}
              {lock ? (
                <View style={[cs.btn, cs.btnOff]}>
                  <Icon name="lock" size={16} color="#fff" />
                  <Text style={cs.btnText}>{L("{0} kademesinde açılır", [LVL_NAMES()[it.lvl]])}</Text>
                </View>
              ) : needPrem ? (
                <Pressable onPress={() => (onClose(), openShop('katalog'))} style={[cs.btn, { backgroundColor: '#c8902e' }]}>
                  <Text style={cs.btnText}>{L("👑 PREMIUM'A ÖZEL · PAKETİ GÖR")}</Text>
                </Pressable>
              ) : own ? (
                <View style={[cs.btn, { backgroundColor: '#2e9b5f' }]}>
                  <Icon name="check-decagram" size={16} color="#fff" />
                  <Text style={cs.btnText}>{L("SAHİPSİN")}</Text>
                </View>
              ) : (
                <Pressable disabled={!afford} onPress={() => buyNow()} style={({ pressed }) => [cs.btn, { opacity: !afford ? 0.4 : pressed ? 0.8 : 1 }]}>
                  <Icon name="cart" size={16} color="#fff" />
                  <Text style={cs.btnText}>{afford ? L("SEPETE EKLE VE AL") : L("PARA YETMİYOR")}</Text>
                </Pressable>
              )}
              {it.app === 'sepet' && !lock && !needPrem ? (
                <>
                  <Text style={cs.giftHead}>{L("HEDİYE ET")}</Text>
                  <View style={cs.giftRow}>
                    {giftTargets(s).map((g) => (
                      <Pressable key={g.id} disabled={!afford} onPress={() => buyNow(g.id)} style={({ pressed }) => [cs.gift, { opacity: !afford ? 0.4 : pressed ? 0.7 : 1 }]}>
                        <Icon name="gift" size={14} color="#c2185b" />
                        <Text style={cs.giftText} numberOfLines={1}>
                          {g.ad}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}
            </View>
          </ScrollView>
          <Pressable onPress={onClose} style={cs.close} accessibilityLabel={L("Kapat")}>
            <Icon name="close" size={20} color="#111" />
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function CatalogPanel({ s, act, app, onMsg }: { s: GameState; act: Act; app: CatApp | 'deneyim'; onMsg: (m: string) => void }) {
  const realPremium = usePremium();
  // İlk Kan Paketi'nin 3 günlük Premium tadımı: YALNIZCA buradaki %10 indirim ve 👑 ürünler (diğer Premium özellikleri değil)
  useFirstBloodState();
  const now = useNow(60_000);
  const taste = realPremium ? null : tasteEnds(now);
  const premium = realPremium || !!taste;
  const [dept, setDept] = useState<Dept | 'hepsi'>('hepsi');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<CatItem | null>(null);
  const lvl = catLevel(s);
  const list = useMemo(() => {
    if (app === 'deneyim') return [];
    const src = app === 'sepet' ? catalog() : estates().filter((x) => x.app === app);
    const qq = q.trim().toLocaleLowerCase(LOC);
    return src
      .filter((x) => x.lvl <= lvl + 1)
      .filter((x) => app !== 'sepet' || dept === 'hepsi' || x.dept === dept)
      .filter((x) => !qq || `${x.name} ${L(x.kind)}`.toLocaleLowerCase(LOC).includes(qq))
      .sort((a, b) => (a.lvl > lvl ? 1 : 0) - (b.lvl > lvl ? 1 : 0) || b.lvl - a.lvl || SEG_RANK[b.seg] - SEG_RANK[a.seg] || mix(a.id) - mix(b.id));
  }, [app, dept, q, lvl]);
  const shown = list.slice(0, page * PAGE);

  if (app === 'deneyim') {
    return (
      <View style={{ gap: 10 }}>
        <Text style={cs.note}>{L("Deneyimler haftada bir yapılabilir; motivasyon verir, bazıları sağlık ve takipçi de getirir.")}</Text>
        {EXPERIENCES.filter((x) => x.lvl <= lvl + 1).map((x) => {
          const lock = x.lvl > lvl;
          const done = expDoneThisWeek(s, x.id);
          const price = catPrice(x, premium);
          const afford = s.para >= price;
          return (
            <View key={x.id} style={cs.exp}>
              <View style={cs.expArt}>
                {EXP_PHOTO[x.id] ? <Image source={EXP_PHOTO[x.id]} style={cs.fill} resizeMode="cover" /> : <SvgXml xml={expImage(x)} width="100%" height="100%" />}
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={cs.expName}>{L(x.name)}</Text>
                <Text style={cs.expFx}>
                  {[L("Motivasyon +{0}", [x.mot]), x.saglik ? L("Sağlık +{0}", [x.saglik]) : '', x.fol ? L("+{0} takipçi", [x.fol]) : '', x.pop ? L("+{0} popülerlik", [x.pop]) : ''].filter(Boolean).join(' · ')}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                  <Text style={cs.expPrice}>{money(price)}</Text>
                  <Pressable
                    disabled={lock || done || !afford}
                    onPress={() =>
                      act((y) => {
                        onMsg(doExperience(y, x.id, premium));
                        sfx('cash');
                      })
                    }
                    style={({ pressed }) => [cs.expBtn, { opacity: lock || done || !afford ? 0.4 : pressed ? 0.75 : 1 }]}
                  >
                    <Text style={cs.expBtnText}>{lock ? LVL_NAMES()[x.lvl] : done ? L("BU HAFTA YAPILDI") : afford ? L("REZERVASYON") : L("PARA YETMİYOR")}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View>
      <View style={cs.head}>
        <Icon name={app === 'sepet' ? 'cart' : app === 'emlak' ? 'home-city' : 'car-sports'} size={18} color="#f07a2a" />
        <Text style={cs.headText}>{L("Kademen: {0} · {1} ürün", [LVL_NAMES()[lvl], list.length.toLocaleString(LOC)])}</Text>
      </View>
      {taste ? (
        <Pressable onPress={() => openShop('ilkkan_tadim')} style={cs.premBar}>
          <Text style={cs.premBarText}>{L("👑 Premium tadımı açık · {0} kaldı. Kalıcı yapmak için dokun.", [fmtLeft(taste - now)])}</Text>
        </Pressable>
      ) : !premium && tasteJustEnded(now) ? (
        <Pressable onPress={() => (markTasteEndSeen(), openShop('ilkkan_tadim_bitti'))} style={[cs.premBar, { borderColor: '#f3cf6b' }]}>
          <Text style={cs.premBarText}>{L("👑 Premium tadımın bitti. %10 indirim ve 👑 ürünler kalıcı olsun mu? Dokun, Premium'a bak.")}</Text>
        </Pressable>
      ) : !premium ? (
        <Pressable onPress={() => openShop('katalog')} style={cs.premBar}>
          <Text style={cs.premBarText}>{L("👑 Premium ile her şeye %10 indirim ve yalnız Premium'a özel ürünler")}</Text>
        </Pressable>
      ) : null}
      {app === 'sepet' ? (
        <>
          <View style={cs.search}>
            <Icon name="magnify" size={18} color="#6b7079" />
            <TextInput value={q} onChangeText={(t) => (setQ(t), setPage(1))} placeholder={L("Sepet’te ara")} placeholderTextColor="#8d939b" style={cs.searchInput} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={cs.depts}>
            {DEPTS.map((d) => (
              <Pressable key={d.id} onPress={() => (setDept(d.id), setPage(1))} style={[cs.dept, dept === d.id && cs.deptOn]}>
                <Icon name={d.icon} size={14} color={dept === d.id ? '#fff' : '#3a3f47'} />
                <Text style={[cs.deptText, dept === d.id && { color: '#fff' }]}>{d.ad()}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}
      <View style={cs.grid}>
        {shown.map((it) => (
          <Card key={it.id} it={it} s={s} premium={premium} onOpen={() => setOpen(it)} />
        ))}
      </View>
      {shown.length < list.length ? (
        <Pressable onPress={() => setPage(page + 1)} style={cs.more}>
          <Text style={cs.moreText}>{L("Daha fazla göster ({0})", [list.length - shown.length])}</Text>
        </Pressable>
      ) : null}
      {open ? <Detail it={open} s={s} act={act} premium={premium} onClose={() => setOpen(null)} onMsg={onMsg} /> : null}
    </View>
  );
}

const cs = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  headText: { color: C.dim, fontFamily: F.semi, fontSize: 12.5 },
  premBar: { backgroundColor: '#2a1d08', borderWidth: 1, borderColor: '#c8902e', borderRadius: 8, padding: 10, marginBottom: 10 },
  premBarText: { color: '#f3cf6b', fontFamily: F.semi, fontSize: 12.5 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f1f2f5', borderRadius: 10, paddingHorizontal: 12, marginBottom: 8 },
  searchInput: { flex: 1, color: '#111', fontFamily: F.body, fontSize: 15, paddingVertical: 10 },
  depts: { gap: 6, paddingBottom: 10 },
  dept: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#f1f2f5', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
  deptOn: { backgroundColor: '#f07a2a' },
  deptText: { color: '#3a3f47', fontFamily: F.semi, fontSize: 12.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  card: { width: '48.5%', backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden' },
  // Fotoğraflar 300×240 (5:4): kutu aynı oranda, görsel kesilmeden sığar
  cardArt: { width: '100%', aspectRatio: 1.25, backgroundColor: '#eef0f3', overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  crown: { position: 'absolute', right: 6, top: 4, fontSize: 16 },
  lock: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,16,20,0.72)', paddingVertical: 4 },
  lockText: { color: '#fff', fontFamily: F.semi, fontSize: 10.5 },
  own: { position: 'absolute', left: 6, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#2e9b5f', alignItems: 'center', justifyContent: 'center' },
  cardBody: { padding: 9, gap: 1 },
  brand: { color: '#111', fontFamily: F.bold, fontSize: 13.5 },
  model: { color: '#3a3f47', fontFamily: F.medium, fontSize: 12.5 },
  kind: { color: '#8d939b', fontFamily: F.body, fontSize: 11 },
  stars: { color: '#f2a516', fontSize: 11, letterSpacing: 0.5 },
  price: { color: '#111', fontFamily: F.black, fontSize: 15, marginTop: 2 },
  strike: { color: '#9aa1aa', textDecorationLine: 'line-through', fontFamily: F.body, fontSize: 11.5 },
  more: { marginTop: 12, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingVertical: 12, alignItems: 'center' },
  moreText: { color: C.text, fontFamily: F.semi, fontSize: 13.5 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', backgroundColor: '#ffffff', borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden', width: '100%', maxWidth: 560, alignSelf: 'center' },
  bigArt: { width: '100%', aspectRatio: 1.25, backgroundColor: '#eef0f3', marginBottom: 12, overflow: 'hidden' },
  close: { position: 'absolute', right: 12, top: 12, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  dBrand: { color: '#f07a2a', fontFamily: F.bold, fontSize: 12, letterSpacing: 1.5 },
  dTitle: { color: '#111', fontFamily: F.display, fontSize: 26, lineHeight: 30 },
  dKind: { color: '#6b7079', fontFamily: F.body, fontSize: 13 },
  dRev: { color: '#6b7079', fontFamily: F.body, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f1f2f5', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
  chipText: { color: '#3a3f47', fontFamily: F.semi, fontSize: 12 },
  dPrice: { color: '#111', fontFamily: F.black, fontSize: 26, marginTop: 10 },
  premNote: { color: '#a8771f', fontFamily: F.semi, fontSize: 12 },
  btn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f07a2a', borderRadius: 12, paddingVertical: 14, marginTop: 12 },
  btnOff: { backgroundColor: '#6b7079' },
  btnText: { color: '#fff', fontFamily: F.display, fontSize: 16, letterSpacing: 0.8 },
  giftHead: { color: '#6b7079', fontFamily: F.semi, fontSize: 11, letterSpacing: 1.5, marginTop: 14 },
  giftRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#f3bad0', backgroundColor: '#fff2f7', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '48%' },
  giftText: { color: '#8c1846', fontFamily: F.semi, fontSize: 13 },
  note: { color: C.dim, fontFamily: F.body, fontSize: 12.5, lineHeight: 18 },
  exp: { flexDirection: 'row', gap: 12, backgroundColor: '#ffffff', borderRadius: 12, padding: 10 },
  expArt: { width: 120, height: 60, borderRadius: 10, overflow: 'hidden', backgroundColor: '#eef0f3' },
  expName: { color: '#111', fontFamily: F.bold, fontSize: 14.5 },
  expFx: { color: '#6b7079', fontFamily: F.body, fontSize: 12 },
  expPrice: { color: '#111', fontFamily: F.black, fontSize: 16 },
  expBtn: { backgroundColor: '#f07a2a', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  expBtnText: { color: '#fff', fontFamily: F.display, fontSize: 12.5, letterSpacing: 0.5 },
});
