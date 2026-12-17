// Alışveriş uygulamalarının içeriği. Eski tam ekran Mağaza kaldırıldı: her bölüm telefonda ayrı bir uygulama (bkz. PhoneShop.tsx).
import { EQ_PHOTO, SHOP_PHOTO } from './shopPhotos';
import { L } from '../i18n';
import { sfx } from '../audio';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CatalogPanel } from './CatalogPanel';
import { money } from '../engine/career';
import { VACATIONS } from '../engine/gyms';
import { buy, fightItemMods, itemBonusTotal, itemEffects, ITEM_STAT_CAP, ITEM_TOTAL_CAP, outclassed, owns, SHOP, takeVacation, type Brans, type ShopCategory, type ShopItem } from '../engine/shop';
import { STAT_LABELS } from '../engine/types';
import type { GameState } from '../engine/types';
import { Card, Icon, OctIcon, P, Pill, SLANT, type IconName } from './components';
import type { Act } from './GameScreens';
import { InvestPanel } from './InvestPanel';
import { PetPanel } from './PetPanel';
import { ItemArt } from './ItemArt';
import { C, F, R } from './theme';

type Tab = ShopCategory | 'yatirim' | 'tatil' | 'hayvan' | 'sepet' | 'emlak' | 'oto' | 'deneyim';

const SUBS: [NonNullable<ShopItem['alt']>, string, IconName][] = [
  ['ev', 'EV', 'home-city'],
  ['araba', L("ARABA"), 'car-sports'],
  ['saat', L("SAAT & TAKI"), 'watch'],
  ['teknoloji', L("TEKNOLOJİ"), 'controller-classic'],
  ['moda', L('MODA'), 'hanger'],
  ['tasit', L("TAŞIT"), 'airplane'],
  ['diger', L("DİĞER"), 'palette'],
];

const BRANS: [Brans | 'hepsi', string, IconName][] = [
  ['hepsi', L("TÜMÜ"), 'view-grid'],
  ['boks', L("BOKS"), 'boxing-glove'],
  ['muaythai', L("MUAY THAI"), 'shield-half-full'],
  ['gures', L("GÜREŞ"), 'human-handsdown'],
  ['bjj', L("BJJ"), 'karate'],
  ['mma', 'MMA', 'fence'],
  ['koruma', L("KORUMA"), 'shield-account'],
  ['performans', L("PERFORMANS"), 'kettlebell'],
];

/** Ekipman ve Yaşam ürünleri, Sepet/Arabalar gibi iki sütunlu açık kartlar; dokununca ayrıntı penceresi. */
function ItemGrid({ s, items, act, onMsg }: { s: GameState; items: ShopItem[]; act: Act; onMsg: (m: string) => void }) {
  const [w, setW] = useState(0);
  const [open, setOpen] = useState<ShopItem | null>(null);
  const cw = Math.floor(w * 0.485);
  return (
    <View>
      <View style={sh.grid} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w
          ? items.map((it) => {
              const have = owns(s, it.id);
              const better = !have && outclassed(s, it);
              const fx = itemEffects(it)[0];
              return (
                <Pressable key={it.id} onPress={() => setOpen(it)} style={({ pressed }) => [sh.gCard, { width: cw }, pressed && { transform: [{ scale: 0.97 }] }]}>
                  <View style={[sh.gArt, { height: Math.round(cw * 1.25) }, EQ_PHOTO[it.id] ? sh.photoBg : null]}>
                    <Art it={it} width={cw} />
                    {have ? (
                      <View style={sh.own}>
                        <Icon name="check-bold" size={12} color="#fff" />
                      </View>
                    ) : null}
                    {better ? (
                      <View style={sh.lock}>
                        <Text style={sh.lockText}>{L("DAHA İYİSİ SENDE")}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={sh.gBody}>
                    <Text style={sh.gName} numberOfLines={2}>
                      {it.ad}
                    </Text>
                    {fx ? (
                      <Text style={sh.gKind} numberOfLines={1}>
                        {fx}
                      </Text>
                    ) : null}
                    <Text style={[sh.gPrice, s.para < it.fiyat && !have && { color: '#9aa1aa' }]}>{money(it.fiyat)}</Text>
                  </View>
                </Pressable>
              );
            })
          : null}
      </View>
      {open ? <ItemDetail s={s} it={open} act={act} onMsg={onMsg} onClose={() => setOpen(null)} /> : null}
    </View>
  );
}

function Art({ it, width }: { it: ShopItem; width: number }) {
  const eq = EQ_PHOTO[it.id];
  if (eq) return <Image source={eq} style={sh.fill} resizeMode="contain" />;
  const ph = SHOP_PHOTO[it.id];
  if (ph) return <Image source={ph} style={{ width, height: Math.round(width * 0.8), borderRadius: 8 }} resizeMode="cover" />;
  if (it.art) return <ItemArt art={it.art} width={width} light />;
  return <OctIcon name={it.ikon as IconName} color={it.kategori === 'ekipman' ? C.red : '#8e4fd6'} size={Math.round(width * 0.42)} />;
}

function ItemDetail({ s, it, act, onMsg, onClose }: { s: GameState; it: ShopItem; act: Act; onMsg: (m: string) => void; onClose: () => void }) {
  const [w, setW] = useState(0);
  const have = owns(s, it.id);
  const better = !have && outclassed(s, it);
  const afford = s.para >= it.fiyat;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={sh.backdrop} onPress={onClose}>
        <Pressable style={sh.sheet} onPress={() => undefined}>
          <ScrollView contentContainerStyle={{ paddingBottom: 18 }}>
            <View style={[sh.bigArt, EQ_PHOTO[it.id] ? sh.photoBg : null]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
              {w ? <Art it={it} width={Math.min(w, 420)} /> : null}
            </View>
            <View style={{ paddingHorizontal: 16, gap: 4 }}>
              <Text style={sh.dBrand}>{it.kategori === 'ekipman' ? L("EKİPMAN") : L("YAŞAM")}</Text>
              <Text style={[sh.dTitle, SLANT]}>{it.ad}</Text>
              <Text style={sh.dDesc}>{it.aciklama}</Text>
              <View style={sh.chips}>
                {itemEffects(it).map((e) => (
                  <View key={e} style={sh.chip}>
                    <Text style={sh.chipText}>{e}</Text>
                  </View>
                ))}
              </View>
              <Text style={sh.dPrice}>{money(it.fiyat)}</Text>
              {have ? (
                <View style={[sh.btn, { backgroundColor: '#2e9b5f' }]}>
                  <Icon name="check-decagram" size={16} color="#fff" />
                  <Text style={sh.btnText}>{L("SAHİPSİN")}</Text>
                </View>
              ) : better ? (
                <View style={[sh.btn, { backgroundColor: '#6b7079' }]}>
                  <Text style={sh.btnText}>{L("DAHA İYİSİ SENDE")}</Text>
                </View>
              ) : (
                <Pressable
                  disabled={!afford}
                  onPress={() =>
                    act((x) => {
                      const before = x.para;
                      onMsg(buy(x, it.id));
                      if (x.para < before) {
                        sfx('cash');
                        onClose();
                      }
                    })
                  }
                  style={({ pressed }) => [sh.btn, { opacity: !afford ? 0.4 : pressed ? 0.8 : 1 }]}
                >
                  <Icon name="cart" size={16} color="#fff" />
                  <Text style={sh.btnText}>{afford ? L("SATIN AL") : L("PARA YETMİYOR")}</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>
          <Pressable onPress={onClose} style={sh.close} accessibilityLabel={L("Kapat")}>
            <Icon name="close" size={20} color="#111" />
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Telefondaki alışveriş uygulamaları: her biri eski mağazanın bir sekmesiydi, şimdi telefonda ayrı bir uygulama. */
export type ShopTab = Tab;

/** Bir alışveriş uygulamasının içeriği (telefonun içinde açılır; başlık ve bakiye telefon uygulamasında). */
export function ShopBody({ s, act, tab }: { s: GameState; act: Act; tab: Tab }) {
  const [alt, setAlt] = useState<NonNullable<ShopItem['alt']>>('ev');
  const [brans, setBrans] = useState<Brans | 'hepsi'>('hepsi');
  const [msg, setMsg] = useState<string | null>(null);
  const items = SHOP.filter((i) => i.kategori === tab && (tab !== 'yasam' || (i.alt ?? 'diger') === alt) && (tab !== 'ekipman' || brans === 'hepsi' || i.brans === brans)).sort((a, b) => a.fiyat - b.fiyat);
  return (
    <View>
      {msg ? (
        <Card accent={C.gold}>
          <P style={{ marginBottom: 0 }}>{msg}</P>
        </Card>
      ) : null}
      {tab === 'sepet' || tab === 'emlak' || tab === 'oto' || tab === 'deneyim' ? <CatalogPanel s={s} act={act} app={tab} onMsg={setMsg} /> : null}
      {tab === 'ekipman' ? (
        <View style={sh.capBox}>
          <Text style={sh.capLabel}>{L("EKİPMAN BONUSU ·")}{' '}{itemBonusTotal(s)}/{ITEM_TOTAL_CAP}</Text>
          <View style={sh.capBar}>
            <View style={{ width: `${(itemBonusTotal(s) / ITEM_TOTAL_CAP) * 100}%`, height: '100%', backgroundColor: C.gold }} />
          </View>
          <Text style={sh.capNote}>
            {Object.entries(fightItemMods(s)).map(([k, v]) => `+${v} ${STAT_LABELS[k as keyof typeof STAT_LABELS]}`).join(' · ') || L("Henüz ekipman bonusun yok.")}
            {L("\nBir istatistiğe en fazla +{0}, toplamda en fazla +{1} ekipman bonusu gelir.", [ITEM_STAT_CAP, ITEM_TOTAL_CAP])}
          </Text>
        </View>
      ) : null}
      {tab === 'ekipman' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={sh.subs} style={{ marginBottom: 12 }}>
          {BRANS.map(([k, l, ic]) => (
            <Pressable key={k} onPress={() => setBrans(k)} style={[sh.sub, brans === k && sh.subOn]}>
              <Icon name={ic} size={14} color={brans === k ? '#1f1605' : C.dim} />
              <Text style={[sh.subText, brans === k && { color: '#1f1605' }]}>{l}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {tab === 'yasam' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={sh.subs} style={{ marginBottom: 12 }}>
          {SUBS.map(([k, l, ic]) => (
            <Pressable key={k} onPress={() => setAlt(k)} style={[sh.sub, alt === k && sh.subOn]}>
              <Icon name={ic} size={14} color={alt === k ? '#1f1605' : C.dim} />
              <Text style={[sh.subText, alt === k && { color: '#1f1605' }]}>{l}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {tab === 'yatirim' ? <InvestPanel s={s} act={act} onMsg={setMsg} /> : null}
      {tab === 'hayvan' ? <PetPanel s={s} act={act} onMsg={setMsg} /> : null}
      {tab === 'tatil'
        ? VACATIONS.map((v) => {
            const afford = s.para >= v.fiyat;
            return (
              <View key={v.id} style={sh.card}>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <OctIcon name={v.ikon as IconName} color="#2ec4b6" size={50} />
                  <View style={{ flex: 1 }}>
                    <Text style={sh.name}>{v.ad}</Text>
                    <Text style={sh.desc}>{v.aciklama}</Text>
                  </View>
                </View>
                <View style={sh.effects}>
                  <Pill text={`${v.hafta} hafta`} icon="calendar-clock" color={C.dim} />
                  <Pill text={L("+{0} sağlık", [v.saglik])} icon="heart-pulse" color={C.green} />
                  {v.motivasyon ? <Pill text={`${v.motivasyon > 0 ? '+' : ''}${v.motivasyon} motivasyon`} icon="fire" color={v.motivasyon > 0 ? C.gold : C.red} /> : null}
                  {v.populerlik ? <Pill text={L("+{0} popülerlik", [v.populerlik])} icon="star-four-points" color={C.gold} /> : null}
                  {Object.entries(v.disiplin).map(([k, d]) => (
                    <Pill key={k} text={`${d} ${({ kondisyon: L("Kondisyon"), hiz: L("Hız"), iq: 'IQ' } as Record<string, string>)[k] ?? k} (disiplin)`} icon="alert-octagon" color={C.red} />
                  ))}
                </View>
                <View style={sh.footer}>
                  <Text style={[sh.price, SLANT, !afford && { color: C.faint }]}>{money(v.fiyat)}</Text>
                  <Pressable
                    disabled={!afford}
                    onPress={() => act((x) => setMsg(takeVacation(x, v.id)))}
                    style={({ pressed }) => [sh.buy, { backgroundColor: '#1a8a80', opacity: !afford ? 0.35 : pressed ? 0.7 : 1 }]}
                  >
                    <Text style={sh.buyText}>{afford ? L("TATİLE ÇIK") : L("PARA YETMİYOR")}</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        : tab === 'ekipman' || tab === 'yasam'
          ? <ItemGrid s={s} items={items} act={act} onMsg={setMsg} />
          : null}
    </View>
  );
}

const sh = StyleSheet.create({
  subs: { flexDirection: 'row', gap: 6 },
  sub: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, borderRadius: 3, paddingHorizontal: 10, paddingVertical: 7, transform: [{ skewX: '-8deg' }] },
  subOn: { backgroundColor: C.gold, borderColor: C.gold },
  subText: { color: C.dim, fontFamily: F.display, fontSize: 12, letterSpacing: 0.6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  gCard: { backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  /** Koyu vitrin fotoğraflarının zemini (contain ile kalan boşluklar fotoğrafla aynı tonda) */
  photoBg: { backgroundColor: '#141a24' },
  gArt: { backgroundColor: '#eef0f3', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  own: { position: 'absolute', left: 6, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#2e9b5f', alignItems: 'center', justifyContent: 'center' },
  lock: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', backgroundColor: 'rgba(15,16,20,0.72)', paddingVertical: 4 },
  lockText: { color: '#fff', fontFamily: F.semi, fontSize: 10.5 },
  gBody: { padding: 9, gap: 1 },
  gName: { color: '#111', fontFamily: F.bold, fontSize: 13.5 },
  gKind: { color: '#8d939b', fontFamily: F.body, fontSize: 11 },
  gPrice: { color: '#111', fontFamily: F.black, fontSize: 15, marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', backgroundColor: '#ffffff', borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: 'hidden', width: '100%', maxWidth: 560, alignSelf: 'center' },
  bigArt: { width: '100%', aspectRatio: 1.25, backgroundColor: '#eef0f3', marginBottom: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  close: { position: 'absolute', right: 12, top: 12, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  dBrand: { color: '#f07a2a', fontFamily: F.bold, fontSize: 12, letterSpacing: 1.5 },
  dTitle: { color: '#111', fontFamily: F.display, fontSize: 26, lineHeight: 30 },
  dDesc: { color: '#6b7079', fontFamily: F.body, fontSize: 13.5, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { backgroundColor: '#f1f2f5', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
  chipText: { color: '#3a3f47', fontFamily: F.semi, fontSize: 12 },
  dPrice: { color: '#111', fontFamily: F.black, fontSize: 26, marginTop: 10 },
  btn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f07a2a', borderRadius: 12, paddingVertical: 14, marginTop: 12 },
  btnText: { color: '#fff', fontFamily: F.display, fontSize: 16, letterSpacing: 0.8 },
  art: { alignItems: 'center', backgroundColor: '#07080b', borderRadius: 6, paddingVertical: 6, marginBottom: 10 },
  capBox: { backgroundColor: C.card, borderWidth: 1, borderColor: C.goldDeep, borderRadius: R, padding: 12, marginBottom: 12 },
  capLabel: { color: C.gold, fontFamily: F.display, fontSize: 12, letterSpacing: 1.5 },
  capBar: { height: 8, backgroundColor: '#060607', borderRadius: 2, overflow: 'hidden', marginVertical: 8, borderWidth: 1, borderColor: C.border },
  capNote: { color: C.dim, fontFamily: F.body, fontSize: 12, lineHeight: 17 },
  card: { backgroundColor: C.card, borderRadius: R, borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 10 },
  name: { color: C.text, fontFamily: F.display, fontSize: 18, textTransform: 'uppercase' },
  desc: { color: C.dim, fontFamily: F.body, fontSize: 13, lineHeight: 18, marginTop: 2 },
  effects: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border },
  price: { color: C.gold, fontFamily: F.display, fontSize: 22 },
  buy: { backgroundColor: C.red, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 3, transform: [{ skewX: '-10deg' }] },
  buyText: { color: '#fff', fontFamily: F.display, fontSize: 14, letterSpacing: 1 },
});
