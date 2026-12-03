// Ana sayfadaki fırsat ve kriz kartları: geçici kemer uyarısı, yeraltı dövüşü daveti, karaborsa teklifi.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { idleWeeks, STRIP_WEEKS } from '../engine/beltCrisis';
import { blackMarketOpen, buyRare, rareById, skipRare } from '../engine/blackMarket';
import type { GameState } from '../engine/types';
import { acceptUnderground, declineUnderground, undergroundOpen, undergroundWinP } from '../engine/underground';
import { L, LOC } from '../i18n';
import { Button, Icon, type IconName } from './components';
import type { Act } from './GameScreens';
import { Notice } from './HubHome';
import { C, F } from './theme';

const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;

export function HubOffers({ s, act }: { s: GameState; act: Act }) {
  const [msg, setMsg] = useState('');
  const run = (fn: (g: GameState) => string) => {
    let out = '';
    act((g) => {
      out = fn(g);
    });
    setMsg(out);
  };
  const y = undergroundOpen(s) ? s.yeralti : undefined;
  const kb = blackMarketOpen(s) ? s.karaborsa : undefined;
  const it = kb ? rareById(kb.id) : undefined;
  return (
    <>
      {s.gecici && s.sampiyon ? (
        <Notice color={C.red} icon="alert-octagon">
          {L("⚠️ GEÇİCİ KEMER KRİZİ: {0} haftadır maça çıkmadın ve organizasyon geçici şampiyon belirledi. {1} haftaya kadar kafese dönmezsen kemerin masada alınacak.", [idleWeeks(s), Math.max(0, STRIP_WEEKS - idleWeeks(s))])}
        </Notice>
      ) : null}
      {y ? (
        <Notice
          color="#b5452f"
          icon="door-closed-lock"
          action={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button label={L("Git · %{0}", [Math.round(undergroundWinP(s) * 100)])} icon="boxing-glove" tone="red" onPress={() => run(acceptUnderground)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label={L("Reddet")} icon="close" tone="ghost" onPress={() => act(declineUnderground)} />
              </View>
            </View>
          }
        >
          {L("🚪 KAPALI KAPI DAVETİ: Bu cumartesi {0}, {1} karşısında. Kural yok, hakem yok, kayıt yok. Ödül nakit: {2}. Sıralamaya yazılmaz, sakatlık riski yüksek; organizasyon duyarsa sorun olur.", [y.yer, y.rakip, $(y.odul)])}
        </Notice>
      ) : null}
      {kb && it ? (
        <Notice
          color="#8a6bd1"
          icon={it.ikon as IconName}
          action={
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button label={L("Satın al")} icon="cart" tone="gold" disabled={s.para < kb.fiyat} onPress={() => run(buyRare)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label={L("Geç")} icon="close" tone="ghost" onPress={() => act(skipRare)} />
              </View>
            </View>
          }
        >
          {L("🕶️ KARABORSA: Bir tanıdık elinde {0} olduğunu söylüyor. {1} Sahte çıkma ihtimali her zaman var.", [it.ad(), it.stat ? L("Maçta küçük bir avantaj sağlar.") : L("Sadece koleksiyon değeri var.")])}
          {'\n'}
          <Text style={{ color: C.gold, fontFamily: F.display }}>{L("Fiyat: {0}", [$(kb.fiyat)])}</Text>
        </Notice>
      ) : null}
      {msg ? (
        <View style={{ flexDirection: 'row', gap: 8, padding: 10, borderRadius: 10, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, marginBottom: 10 }}>
          <Icon name="information" size={16} color={C.gold} />
          <Text style={{ flex: 1, color: C.text, fontFamily: F.body, fontSize: 13, lineHeight: 18 }}>{msg}</Text>
        </View>
      ) : null}
    </>
  );
}
