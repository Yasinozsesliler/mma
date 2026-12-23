// 3D MMA maçı: web3d sahnesi WebView içinde açılır; oyuncunun dövüşçüsü, rakip ve istatistikler sahneye verilir,
// maç bitince sonuç (kazanan, yöntem, raunt, süre) geri gelir. Sonuç gelmeden kapanırsa maç 2D'de devam eder.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import { track } from '../analytics';
import { L } from '../i18n';
import { Icon } from '../ui/components';
import { set3D } from './pref';
import { C, F } from '../ui/theme';

/** Sahneyi önbelleğe bir kez yazar (boyut değişince yeniden). Olmazsa null. */
function sceneFile(): string | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const raw = (require('./html') as { default: string }).default;
    const f = new File(Paths.cache, `yol3d-${raw.length}.html`);
    const ok = new File(Paths.cache, `yol3d-${raw.length}.ok`);
    // .ok işareti yazma bittikten sonra konur: yarım kalan dosya bir daha kullanılmaz
    if (!ok.exists || !f.exists) {
      if (f.exists) f.delete();
      f.create();
      f.write(raw);
      if (!ok.exists) ok.create();
    }
    return f.uri;
  } catch {
    return null;
  }
}

export type Result3D = { kazanan: 'p' | 'o'; yontem: 'KO' | 'TKO' | 'SUB' | 'KARAR'; raunt: number; sure: number; finishAd: string; pHp: number; oHp: number };
export type Cfg3D = { mod: 'mma' | 'boks'; raunt: number; kalite?: string; dil?: string; org: string; /** Kafes teması (organizasyon kimliği) */ orgId?: string; a: { ad: string; st: Record<string, number>; o: Record<string, unknown> }; b: { ad: string; st: Record<string, number>; o: Record<string, unknown> } };

export function Fight3D({ cfg, onResult, onClose }: { cfg: Cfg3D; onResult: (r: Result3D) => void; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [res, setRes] = useState<Result3D | null>(null);
  const [fail, setFail] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  // Ayarlar sayfanın içine gömülür: Android'de injectedJavaScriptBeforeContentLoaded sahne betiğinden sonra çalışabiliyor,
  // o zaman sahne ayarsız açılıp "hazırlanıyor"da kalıyordu.
  const cfgJs = JSON.stringify(cfg).replace(/</g, '\\u003c');
  const [deneme, setDeneme] = useState(0);
  // Android: ≈2,8 MB'lık sahne köprüden metin olarak geçince bazı cihazlarda hiç açılmıyordu. Sahne bir kez önbelleğe
  // dosya olarak yazılır, WebView dosyayı açar, ayarlar adresin # kısmıyla gelir. Yazılamazsa (ya da tekrar denemede) eski yol.
  const fileUri = useMemo(() => (Platform.OS === 'android' && deneme === 0 ? sceneFile() : null), [deneme]);
  const html = useMemo(() => {
    if (fileUri) return null;
    // Sahne yalnızca 3D açılınca yüklenir (≈2 MB)
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const raw = (require('./html') as { default: string }).default;
    return raw.replace('<head>', () => `<head><script>window.YOL_CFG = ${cfgJs};</script>`);
  }, [cfgJs, fileUri]);
  const source = fileUri ? { uri: `${fileUri}#c=${encodeURIComponent(cfgJs)}` } : { html: html!, baseUrl: 'https://ozsstudio.dev/' };
  const retry = () => {
    track('mac_3d_tekrar', { dosya: fileUri ? 1 : 0 });
    setHata(null);
    setFail(false);
    setDeneme((n) => n + 1);
  };
  const inject = `window.YOL_CFG = window.YOL_CFG || ${cfgJs}; true;`;
  // Bekçi: sahne 25 sn içinde hazır olmazsa (ya da açılışta hata verip 6 sn içinde toparlanmazsa) 2D'ye dönüş sunulur
  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setFail(true), hata ? 6000 : 25000);
    return () => clearTimeout(t);
  }, [ready, hata, deneme]);
  useEffect(() => {
    if (fail) track('mac_3d_yuklenemedi', { hata: hata ?? 'zaman', dosya: fileUri ? 1 : 0, deneme });
  }, [fail, hata, fileUri, deneme]);
  return (
    <Modal animationType="fade" onRequestClose={() => (res ? onResult(res) : onClose())} statusBarTranslucent>
      <View style={[st.root, { paddingTop: ins.top, paddingBottom: ins.bottom }]}>
        <WebView
          key={deneme}
          originWhitelist={['*']}
          source={source}
          allowFileAccess
          allowFileAccessFromFileURLs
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
              if (m.type === 'hata') setHata((m as { m?: string }).m ?? 'hata');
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
        {!ready && !fail ? (
          <View style={st.load} pointerEvents="none">
            <ActivityIndicator color={C.gold} size="large" />
            <Text style={st.loadT}>{L("3D kafes hazırlanıyor…")}</Text>
          </View>
        ) : null}
        {!ready && fail ? (
          <View style={st.load}>
            <Icon name="cube-off-outline" size={40} color={C.gold} />
            <Text style={st.failT}>{L("3D bu cihazda açılamadı")}</Text>
            <Text style={st.loadT}>{L("Maçın 2D'de devam edecek.")}</Text>
            <Pressable onPress={onClose} style={({ pressed }) => [st.btn, pressed && { opacity: 0.85 }]}>
              <Text style={st.btnT}>{L("2D'de devam et")}</Text>
            </Pressable>
            {deneme < 2 ? (
              <Pressable onPress={retry} hitSlop={8}>
                <Text style={st.link}>{L("3D'yi tekrar dene")}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => {
                set3D(false);
                track('mac_3d_kapat', { kaynak: 'yuklenemedi' });
                onClose();
              }}
              hitSlop={8}
            >
              <Text style={st.link}>{L("3D'yi kapat")}</Text>
            </Pressable>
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
  loadT: { color: C.dim, fontFamily: F.semi, fontSize: 14, textAlign: 'center', paddingHorizontal: 30 },
  failT: { color: C.text, fontFamily: F.bold, fontSize: 18, textAlign: 'center' },
  btn: { backgroundColor: C.gold, borderRadius: 12, paddingHorizontal: 28, paddingVertical: 13, marginTop: 8 },
  btnT: { color: '#1f1605', fontFamily: F.black, fontSize: 15 },
  link: { color: C.dim, fontFamily: F.semi, fontSize: 13, textDecorationLine: 'underline', marginTop: 4 },
  close: { position: 'absolute', left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#000000aa', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5 },
  closeT: { color: '#fff', fontFamily: F.semi, fontSize: 12 },
});
