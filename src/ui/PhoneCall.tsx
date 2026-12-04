// Telefonun oyuna özgü anları: kampta çalan telefon (rakip değişikliği, bilgi satan eski sparring ortağı)
// ve maç gecesi soyunma odasındaki kilit ekranı (sevdiklerinden son mesajlar).
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ORGS } from '../engine/data';
import { currentOrg } from '../engine/character';
import { lockMessages, readLockScreen } from '../engine/phone';
import type { GameState } from '../engine/types';
import { L } from '../i18n';
import { Icon, type IconName } from './components';
import type { Act } from './GameScreens';
import { F } from './theme';

const RING_SECS = 15;

/** Kampta çalan telefon. Açılınca haber kartı (seçenekler) açılır; kaçırılırsa teklif gider. */
export function IncomingCall({ s, choose }: { s: GameState; choose: (v: string | number) => void }) {
  const h = s.pending.kamp?.rakipHaber;
  const ringing = h?.arama === 'caliyor' && h.karar == null;
  const [left, setLeft] = useState(RING_SECS);
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });
  useEffect(() => {
    if (!ringing) return;
    const t = setInterval(() => {
      setLeft((x) => {
        if (x <= 1) {
          clearInterval(t);
          setTimeout(() => chooseRef.current('rakipKacir'), 0);
          return 0;
        }
        return x - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [ringing]);
  if (!ringing || !h) return null;
  const degisim = h.id === 'degisim';
  const caller = degisim ? L("{0} Matchmaker", [ORGS[currentOrg(s)].kisa]) : L("Bilinmeyen numara");
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <LinearGradient colors={['#1d2b3a', '#0b1018', '#05070a']} style={c.wrap}>
        <Text style={c.kicker}>{degisim ? L("KAMPTA TELEFON ÇALIYOR") : L("GİZLİ NUMARA")}</Text>
        <View style={c.avatar}>
          <Icon name={degisim ? 'briefcase-account' : 'incognito'} size={56} color="#fff" />
        </View>
        <Text style={c.name}>{caller}</Text>
        <Text style={c.sub}>{degisim ? L("Acil · maç kartı hakkında") : L("Rakibinin kampından biri olabilir")}</Text>
        <Text style={c.timer}>{L("{0} sn içinde açmazsan kaçıracaksın", [left])}</Text>
        <View style={c.btns}>
          <Pressable accessibilityLabel={L("Reddet")} onPress={() => choose('rakipKacir')} style={({ pressed }) => [c.btn, { backgroundColor: '#ff3b30' }, pressed && { opacity: 0.7 }]}>
            <Icon name="phone-hangup" size={32} color="#fff" />
          </Pressable>
          <Pressable accessibilityLabel={L("Aç")} onPress={() => choose('rakipAc')} style={({ pressed }) => [c.btn, { backgroundColor: '#34c759' }, pressed && { opacity: 0.7 }]}>
            <Icon name="phone" size={32} color="#fff" />
          </Pressable>
        </View>
        <View style={c.btnLabels}>
          <Text style={c.btnL}>{L("Reddet")}</Text>
          <Text style={c.btnL}>{L("Aç")}</Text>
        </View>
        {degisim ? <Text style={c.warn}>{L("Kaçırılan teklif başka bir dövüşçüye gider.")}</Text> : null}
      </LinearGradient>
    </Modal>
  );
}

/** Maç gecesi soyunma odası: kilit ekranına düşen son mesajlar. Okumak maça küçük bir moral verir. */
export function LockScreen({ s, act }: { s: GameState; act: Act }) {
  const [open, setOpen] = useState(false);
  const read = !!s.pending.kamp?.kilitOkundu;
  const msgs = lockMessages(s);
  const d = new Date();
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => [c.lockBtn, pressed && { opacity: 0.75 }]}>
        <Icon name="cellphone-message" size={20} color={read ? '#8e8e93' : '#34c759'} />
        <View style={{ flex: 1 }}>
          <Text style={c.lockBtnT}>{read ? L("Mesajlarını okudun") : L("Telefonun titriyor")}</Text>
          <Text style={c.lockBtnS}>{read ? L("Çene +1: sevdiklerin seninle") : L("{0} yeni mesaj · soyunma odası", [msgs.length])}</Text>
        </View>
        {!read ? (
          <View style={c.dot}>
            <Text style={c.dotT}>{msgs.length}</Text>
          </View>
        ) : null}
      </Pressable>
      <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <Pressable style={c.lockWrap} onPress={() => setOpen(false)}>
          <LinearGradient colors={['#2a0a10', '#120b1c', '#000']} style={StyleSheet.absoluteFill} />
          <Icon name="lock" size={18} color="rgba(255,255,255,0.8)" />
          <Text style={c.lockTime}>{time}</Text>
          <Text style={c.lockDate}>{L("MAÇ GECESİ · SOYUNMA ODASI")}</Text>
          <View style={{ width: '100%', gap: 8, marginTop: 24 }}>
            {msgs.map((m, i) => (
              <View key={i} style={c.note}>
                <View style={c.noteIc}>
                  <Icon name={m.ikon as IconName} size={16} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={c.noteT}>{m.kimden}</Text>
                    <Text style={c.noteAgo}>{L("şimdi")}</Text>
                  </View>
                  <Text style={c.noteM}>{m.metin}</Text>
                </View>
              </View>
            ))}
          </View>
          <Pressable
            onPress={() => {
              if (!read) act(readLockScreen);
              setOpen(false);
            }}
            style={({ pressed }) => [c.lockClose, pressed && { opacity: 0.7 }]}
          >
            <Text style={c.lockCloseT}>{read ? L("Kapat") : L("Telefonu kapat, kafese odaklan")}</Text>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const c = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  kicker: { color: 'rgba(255,255,255,0.6)', fontFamily: F.semi, fontSize: 12, letterSpacing: 2 },
  avatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', marginTop: 28 },
  name: { color: '#fff', fontFamily: F.bold, fontSize: 28, marginTop: 18, textAlign: 'center' },
  sub: { color: 'rgba(255,255,255,0.7)', fontFamily: F.body, fontSize: 15, marginTop: 4, textAlign: 'center' },
  timer: { color: '#ffd279', fontFamily: F.semi, fontSize: 14, marginTop: 26 },
  btns: { flexDirection: 'row', gap: 90, marginTop: 70 },
  btn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  btnLabels: { flexDirection: 'row', gap: 110, marginTop: 8 },
  btnL: { color: '#fff', fontFamily: F.body, fontSize: 13, width: 52, textAlign: 'center' },
  warn: { color: 'rgba(255,255,255,0.55)', fontFamily: F.body, fontSize: 12, marginTop: 28, textAlign: 'center' },
  lockBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#0c0d10', borderWidth: 1, borderColor: '#1f3a2a', borderRadius: 14, padding: 12, marginBottom: 12 },
  lockBtnT: { color: '#f1f2f5', fontFamily: F.semi, fontSize: 14 },
  lockBtnS: { color: '#a3a9b5', fontFamily: F.body, fontSize: 12 },
  dot: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: '#ff3b30', alignItems: 'center', justifyContent: 'center' },
  dotT: { color: '#fff', fontFamily: F.bold, fontSize: 12 },
  lockWrap: { flex: 1, alignItems: 'center', paddingTop: 70, paddingHorizontal: 16 },
  lockTime: { color: '#fff', fontFamily: F.display, fontSize: 76, lineHeight: 86, marginTop: 6 },
  lockDate: { color: 'rgba(255,255,255,0.75)', fontFamily: F.semi, fontSize: 13, letterSpacing: 1.5 },
  note: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 18, backgroundColor: 'rgba(40,40,46,0.78)' },
  noteIc: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#34c759', alignItems: 'center', justifyContent: 'center' },
  noteT: { color: '#fff', fontFamily: F.semi, fontSize: 14 },
  noteAgo: { color: 'rgba(255,255,255,0.55)', fontFamily: F.body, fontSize: 12 },
  noteM: { color: 'rgba(255,255,255,0.88)', fontFamily: F.body, fontSize: 14, lineHeight: 19, marginTop: 2 },
  lockClose: { marginTop: 'auto', marginBottom: 40, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 24, paddingHorizontal: 22, paddingVertical: 12 },
  lockCloseT: { color: '#fff', fontFamily: F.semi, fontSize: 14 },
});
