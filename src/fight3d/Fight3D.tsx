// 3D MMA maçı: web3d sahnesi WebView içinde açılır; oyuncunun dövüşçüsü, rakip ve istatistikler sahneye verilir,
// maç bitince sonuç (kazanan, yöntem, raunt, süre) geri gelir. Sonuç gelmeden kapanırsa maç 2D'de devam eder.
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { track } from '../analytics';
import { L } from '../i18n';
import { Icon } from '../ui/components';
import { C, F } from '../ui/theme';

export type Result3D = { kazanan: 'p' | 'o'; yontem: 'KO' | 'TKO' | 'SUB' | 'KARAR'; raunt: number; sure: number; finishAd: string; pHp: number; oHp: number };
export type Cfg3D = { mod: 'mma'; raunt: number; kalite?: string; dil?: string; org: string; a: { ad: string; st: Record<string, number>; o: Record<string, unknown> }; b: { ad: string; st: Record<string, number>; o: Record<string, unknown> } };

export function Fight3D({ cfg, onResult, onClose }: { cfg: Cfg3D; onResult: (r: Result3D) => void; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [res, setRes] = useState<Result3D | null>(null);
  // Sahne yalnızca 3D açılınca yüklenir (≈2 MB)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const html = (require('./html') as { default: string }).default;
  const inject = `window.YOL_CFG = ${JSON.stringify(cfg)}; true;`;
  return (
    <Modal animationType="fade" onRequestClose={() => (res ? onResult(res) : onClose())} statusBarTranslucent>
      <View style={[st.root, { paddingTop: ins.top, paddingBottom: ins.bottom }]}>
        <WebView
          originWhitelist={['*']}
          source={{ html, baseUrl: 'https://ozsstudio.dev/' }}
          injectedJavaScriptBeforeContentLoaded={inject}
          javaScriptEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          setSupportMultipleWindows={false}
          style={st.web}
          onMessage={(e) => {
            try {
              const m = JSON.parse(e.nativeEvent.data) as { type: string } & Partial<Result3D>;
              if (m.type === 'hazir') setReady(true);
              if (m.type === 'sonuc') {
                const r = m as Result3D;
                setRes(r);
                track('mac_3d_bitti', { yontem: r.yontem, kazandi: r.kazanan === 'p' ? 1 : 0 });
              }
              if (m.type === 'kapat') {
                if (res) onResult(res);
                else onClose();
              }
            } catch {}
          }}
          onError={() => onClose()}
        />
        {!ready ? (
          <View style={st.load} pointerEvents="none">
            <ActivityIndicator color={C.gold} size="large" />
            <Text style={st.loadT}>{L("3D kafes hazırlanıyor…")}</Text>
          </View>
        ) : null}
        {!res ? (
          <Pressable onPress={onClose} hitSlop={10} style={[st.close, { top: ins.top + 64 }]}>
            <Icon name="close" size={20} color="#fff" />
            <Text style={st.closeT}>{L("2D'ye dön")}</Text>
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  web: { flex: 1, backgroundColor: '#000' },
  load: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#000' },
  loadT: { color: C.dim, fontFamily: F.semi, fontSize: 14 },
  close: { position: 'absolute', left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#000000aa', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5 },
  closeT: { color: '#fff', fontFamily: F.semi, fontSize: 12 },
});
