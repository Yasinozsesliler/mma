// Online Arena: Arkadaşını davet et. Davet kodu paylaşılır; kodu giren arkadaş hemen bilet alır, davet eden arkadaşı
// Arena'da 3 maç oynayınca bilet alır (arena.ts).
import { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { track } from '../analytics';
import { sfx } from '../audio';
import { INVITE_MIN_FIGHTS, INVITE_TICKETS, inviteUsed, myInviteCode, pendingInvites, redeemInvite } from '../arena';
import { L } from '../i18n';
import { Icon } from './components';
import { C, F } from './theme';

const LINK = 'https://ozsstudio.dev';

export function InviteCard({ onMsg }: { onMsg: (m: string) => void }) {
  const [kod, setKod] = useState<string | null>(null);
  const [bekleyen, setBekleyen] = useState(0);
  const [open, setOpen] = useState(false);
  const [giris, setGiris] = useState('');
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(inviteUsed());
  useEffect(() => {
    let on = true;
    void myInviteCode().then((k) => on && setKod(k));
    void pendingInvites().then((n) => on && setBekleyen(n));
    return () => {
      on = false;
    };
  }, []);

  const share = async () => {
    if (!kod) return;
    track('invite_share');
    await Share.share({
      message: L("YOL'da Online Arena'da benimle dövüş! 🥊 Davet kodum: {0} · Kodu Arena'da girersen {1} bilet kazanırsın. {2}", [kod, INVITE_TICKETS, LINK]),
    }).catch(() => undefined);
  };

  const redeem = async () => {
    if (busy || !giris.trim()) return;
    setBusy(true);
    const r = await redeemInvite(giris);
    setBusy(false);
    if (r === 'ok') {
      sfx('cash');
      setUsed(true);
      setOpen(false);
      onMsg(L("Davet kodu kabul edildi: +{0} bilet!", [INVITE_TICKETS]));
    } else if (r === 'kullandin') {
      setUsed(true);
      onMsg(L("Daha önce bir davet kodu kullandın."));
    } else if (r === 'kendi') onMsg(L("Kendi kodunu kullanamazsın."));
    else if (r === 'yok') onMsg(L("Bu davet kodu bulunamadı."));
    else onMsg(L("Bağlantı sorunu. Biraz sonra tekrar dene."));
  };

  return (
    <View style={st.card}>
      <View style={st.row}>
        <Icon name="account-multiple-plus" size={22} color={C.gold} />
        <View style={{ flex: 1 }}>
          <Text style={st.title}>{L("ARKADAŞINI DAVET ET")}</Text>
          <Text style={st.sub}>{L("İkiniz de {0} bilet kazanırsınız. Arkadaşın Arena'da {1} maç oynayınca senin biletlerin gelir.", [INVITE_TICKETS, INVITE_MIN_FIGHTS])}</Text>
        </View>
      </View>
      <View style={st.row}>
        <View style={st.code}>
          <Text style={st.codeT}>{kod ?? '······'}</Text>
        </View>
        <Pressable onPress={() => void share()} disabled={!kod} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }, !kod && { opacity: 0.5 }]}>
          <Icon name="share-variant" size={16} color="#1f1605" />
          <Text style={st.btnT}>{L("Paylaş")}</Text>
        </Pressable>
      </View>
      {bekleyen ? <Text style={st.sub}>{L("{0} arkadaşın kodunu kullandı; Arena'da oynadıkça biletlerin gelecek.", [bekleyen])}</Text> : null}
      {!used ? (
        open ? (
          <View style={st.row}>
            <TextInput
              value={giris}
              onChangeText={(t) => setGiris(t.toUpperCase())}
              placeholder={L("Arkadaşının kodu")}
              placeholderTextColor={C.faint}
              autoCapitalize="characters"
              maxLength={8}
              style={st.input}
            />
            <Pressable onPress={() => void redeem()} disabled={busy} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }, busy && { opacity: 0.5 }]}>
              <Text style={st.btnT}>{busy ? '…' : L("Kullan")}</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setOpen(true)} hitSlop={6}>
            <Text style={st.link}>{L("Davet kodun mu var? Gir, {0} bilet kazan ›", [INVITE_TICKETS])}</Text>
          </Pressable>
        )
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.goldDeep + '88', borderRadius: 14, padding: 14, gap: 10, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { color: C.gold, fontFamily: F.display, fontSize: 14, letterSpacing: 1 },
  sub: { color: C.dim, fontFamily: F.semi, fontSize: 12, lineHeight: 17 },
  code: { flex: 1, backgroundColor: '#ffffff0d', borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: C.border, borderStyle: 'dashed' },
  codeT: { color: C.text, fontFamily: F.display, fontSize: 24, letterSpacing: 6 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.gold, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12 },
  btnT: { color: '#1f1605', fontFamily: F.black, fontSize: 13 },
  input: { flex: 1, backgroundColor: '#ffffff0d', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: C.text, fontFamily: F.display, fontSize: 18, letterSpacing: 3, borderWidth: 1, borderColor: C.border },
  link: { color: C.gold, fontFamily: F.semi, fontSize: 12.5, textDecorationLine: 'underline' },
});
