// İlk Kan Paketi arayüzü: ilk galibiyetten sonra bir kez çıkan duyuru, kariyer ekranındaki geri sayımlı kart ve
// satın almadan sonra paranın ve kartın verilmesi. Teklif ürün mağazada bulunmazsa (fiyat yoksa) hiç görünmez.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, G } from 'react-native-svg';
import { sfx } from '../audio';
import { money } from '../engine/career';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { buy, buyErrorText, currentDeal, FIRSTBLOOD_CASH, FIRSTBLOOD_LAST, FIRSTBLOOD_TICKETS, firstBloodRetry, firstBloodEnds, firstBloodGrantDue, firstBloodSeen, fmtLeft, markFirstBloodGranted, markFirstBloodSeen, maybeStartFirstBlood, priceOf, PURCHASES, startWelcomeAfterPurchase, useFirstBloodState, useNow, useOwned, usePrice } from '../monetization';
import { FIRSTBLOOD_SKU, DEAL_SKU } from '../monetization/skus';
import { grantTickets } from '../arenaTickets';
import { Icon, type IconName } from './components';
import type { Act } from './GameScreens';
import { DEFAULT_LOOK } from './FighterAvatar';
import { Figure, HIP_H, POSES } from './rig';
import { BigBuy, Items } from './ShopSheet';
import { C, F, R } from './theme';

/** Paketin içindekiler (teklif kartında ve duyuruda). */
const ITEMS = (kart: boolean): [IconName, string][] => [
  ['cash-multiple', L("{0} oyun parası: ilk evini ya da arabanı hemen al", [money(FIRSTBLOOD_CASH)])],
  ['tshirt-crew', L("Yalnız bu pakette: İlk Kan şortu ve eldiveni")],
  ['ticket-confirmation', L("{0} Online Arena bileti", [FIRSTBLOOD_TICKETS])],
  // Kart ancak ilk galibiyetten sonra vardır (yenilgiyle açılan pencerede bu satır gösterilmez)
  ...(kart ? [['cards', L("İlk Zafer kartın parlak (hologram) olur")] as [IconName, string]] : []),
  ['crown', L("3 gün Premium tadımı: alışverişte %10 indirim ve 👑 ürünler")],
];

/** Satın almadan sonra: para kariyere eklenir, ilk yenilen rakibin kartı parlar. Bir kez. */
export function grantFirstBlood(x: GameState) {
  x.para += FIRSTBLOOD_CASH;
  const first = (x.kartlar ?? [])[0];
  if (first && !first.parlak) first.parlak = true;
  x.haberler.unshift(L("🩸 İlk Kan Paketi: {0} hesabına geçti, İlk Kan takımı dolabında.", [money(FIRSTBLOOD_CASH)]));
}

/** Para ve kartı bir kez verir (satın alma ekranı ve kariyer ekranı aynı anda yakalasa da çift verilmez). */
function claim(act: Act) {
  if (!firstBloodGrantDue()) return;
  markFirstBloodGranted();
  act(grantFirstBlood);
  grantTickets(FIRSTBLOOD_TICKETS, 'ilk-kan-bilet');
  sfx('cash');
}

/** Bekleyen alım ya da başka ekranda tamamlanan alım: kariyer ekranı açılınca para ve kart verilir. */
export function FirstBloodGrant({ act }: { act: Act }) {
  const owned = useOwned();
  useFirstBloodState();
  const due = owned.has(FIRSTBLOOD_SKU) && firstBloodGrantDue();
  useEffect(() => {
    if (due) claim(act);
  }, [due, act]);
  return null;
}

function KitFigure({ s, size = 110 }: { s: GameState; size?: number }) {
  return (
    <Svg width={size} height={size * 1.25} viewBox="0 0 100 125">
      <Ellipse cx={50} cy={118} rx={22} ry={4} fill="#000" opacity={0.4} />
      <G transform={`translate(50 ${118 - HIP_H * 1.1}) scale(1.1 1.1)`}>
        <Figure p={POSES.stance} look={s.fighter.gorunum ?? DEFAULT_LOOK} kit={{ shorts: '#0b0b0e', trim: '#c1121f', glove: '#8e0b14', gloveTrim: '#0b0b0e', desen: 'damla', desenRenk: '#c1121f' }} />
      </G>
    </Svg>
  );
}

/** Geri sayımlı teklif kartı. compact: kariyer ekranında kısa hali. */
export function FirstBloodCard({ s, act, compact, onBought, win = true }: { s: GameState; act: Act; compact?: boolean; onBought?: () => void; win?: boolean }) {
  const now = useNow(1000);
  const price = usePrice(FIRSTBLOOD_SKU);
  useFirstBloodState();
  const owned = useOwned();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const ends = firstBloodEnds(now);
  if (!price || !ends || owned.has(FIRSTBLOOD_SKU)) return null;
  const go = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    const r = await buy(FIRSTBLOOD_SKU);
    setBusy(false);
    if (r === 'ok') {
      claim(act);
      // Ödemeye hazır oyuncuya Tam Paket fırsatı hemen açılır (3. maçı beklemeden)
      startWelcomeAfterPurchase(!!priceOf(DEAL_SKU), 'ilkkan');
      onBought?.();
    } else if (r === 'hata') setMsg(buyErrorText());
  };
  return (
    <LinearGradient colors={['#3a0509', '#0c0607']} style={[fb.card, compact && { padding: 12 }]}>
      <View style={fb.top}>
        <Text style={fb.kicker}>{firstBloodRetry() >= FIRSTBLOOD_LAST ? L("🩸 SON ŞANS · BİR DAHA GELMEYECEK") : firstBloodRetry() > 0 ? L("🩸 İKİNCİ ŞANS · 48 SAAT") : L("🩸 YALNIZCA BİR KEZ")}</Text>
        <View style={fb.timer}>
          <Icon name="timer-sand" size={13} color="#fff" />
          <Text style={fb.timerT}>{fmtLeft(ends - now)}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={fb.title}>{L("İLK KAN PAKETİ")}</Text>
          <Text style={fb.lead}>{compact ? L("Para, İlk Kan takımı, Arena biletleri, parlak kart ve 3 gün Premium tadımı.") : firstBloodRetry() > 0 ? L("Kaçırdığın başlangıç paketi kısa süreliğine geri döndü:") : win ? L("İlk galibiyetini aldın. Kariyerine hızlı bir başlangıç:") : L("Kafese ilk adımını attın. Bir sonraki maça güçlü dön:")}</Text>
        </View>
        <KitFigure s={s} size={compact ? 64 : 96} />
      </View>
      {!compact ? <Items items={ITEMS((s.kartlar ?? []).length > 0)} /> : null}
      <View style={{ marginTop: 12 }}>
        <BigBuy label={L("İlk Kan Paketi · {0}", [price])} sub={L("Tek seferlik alım · abonelik yok")} tone="red" busy={busy} onPress={go} />
      </View>
      {msg ? <Text style={fb.msg}>{msg}</Text> : null}
    </LinearGradient>
  );
}

/** İlk maçtan sonra: pencere ilk maçta (galibiyet ya da yenilgi) açılır ve duyurusu bir kez çıkar (başka süreli fırsat açıksa açılmaz). */
export function FirstBloodPopup({ s, act, win = true }: { s: GameState; act: Act; win?: boolean }) {
  const price = usePrice(FIRSTBLOOD_SKU);
  useFirstBloodState();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!PURCHASES) return;
    maybeStartFirstBlood(!!price, !!currentDeal());
    if (firstBloodEnds() && !firstBloodSeen()) {
      const t = setTimeout(() => {
        markFirstBloodSeen();
        setOpen(true);
      }, 900);
      return () => clearTimeout(t);
    }
  }, [price]);
  if (!open || !firstBloodEnds()) return null;
  const close = () => setOpen(false);
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={fb.wrap}>
        <View>
          <FirstBloodCard s={s} act={act} onBought={close} win={win} />
          <Pressable onPress={close} hitSlop={10} style={{ alignSelf: 'center', marginTop: 12 }}>
            <Text style={fb.later}>{L("Şimdi değil")}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const fb = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', paddingHorizontal: 14 },
  card: { borderRadius: R, borderWidth: 1, borderColor: '#c1121f', padding: 16, marginBottom: 12, gap: 8 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: '#ff6b74', fontFamily: F.display, fontSize: 12, letterSpacing: 1.5 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#c1121f', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  timerT: { color: '#fff', fontFamily: F.bold, fontSize: 12 },
  title: { color: '#fff', fontFamily: F.display, fontSize: 28, letterSpacing: 0.5, transform: [{ skewX: '-8deg' }] },
  lead: { color: C.dim, fontFamily: F.body, fontSize: 13, lineHeight: 18 },
  msg: { color: C.red, fontFamily: F.semi, fontSize: 12.5, textAlign: 'center', marginTop: 6 },
  later: { color: C.dim, fontFamily: F.semi, fontSize: 14 },
});
