// Telefonun içinde açılan oyun bölümleri: ikonlara dokununca oyuncu başka sekmeye/menüye gitmez,
// bölüm telefon ekranının içinde açılır. Bölümün "geri" hareketi (hub'a ya da geldiği yere dönüş) telefonda ana ekrana döner.
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { GameState, Phase } from '../engine/types';
import { AchievementsScreen } from './AchievementsScreen';
import { AlbumScreen } from './AlbumScreen';
import { HasTopBar } from './components';
import { OffersScreen, type Act } from './GameScreens';
import { HomeScreen } from './HomeScreen';
import { LuxuryScreen } from './LuxuryScreen';
import { NightlifeScreen } from './NightlifeScreen';
import { PassportScreen } from './PassportScreen';
import { ShopScreen } from './ShopScreen';
import { SocialScreen } from './SocialScreen';

// Telefon çerçevesinin içinde ek güvenli alan boşluğu olmasın
const NO_INSETS = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export const EMBEDDED: Phase[] = ['sosyal', 'magaza', 'teklifler', 'tatil', 'gece', 'evim', 'pasaport', 'luks', 'album', 'basarimlar'];

/**
 * Bölümü telefonda çalıştırır. Oyunun gerçek ekranı değişmez: bölüm kendini kapatmak için
 * hub'a ya da geldiği ekrana dönerse telefon ana ekranına dönülür. Başka bir akışa geçerse
 * (ör. olay, kamp) o akış uygulanır ve telefon kapanır.
 */
export function PhoneApp({ s, act, phase, onExit, onLeave }: { s: GameState; act: Act; phase: Phase; onExit: () => void; onLeave: () => void }) {
  const real = s.phase;
  const view: GameState = {
    ...s,
    phase,
    pending: phase === 'sosyal' ? { ...s.pending, sosyalGeri: real } : s.pending,
  };
  const pAct: Act = (fn) => {
    let exit = false;
    let leave = false;
    act((x) => {
      x.phase = phase;
      if (phase === 'sosyal') x.pending.sosyalGeri = real;
      fn(x);
      if (x.phase !== phase) {
        if (x.phase === 'hub' || x.phase === real) exit = true;
        else leave = true;
      }
      if (!leave) x.phase = real;
      if (phase === 'sosyal' && x.pending.sosyalGeri === real) x.pending.sosyalGeri = undefined;
    });
    if (leave) onLeave();
    else if (exit) onExit();
  };
  const props = { s: view, act: pAct };
  return (
    <SafeAreaProvider initialMetrics={NO_INSETS} style={{ flex: 1 }}>
      <HasTopBar.Provider value>
        <View style={{ flex: 1 }}>
          {phase === 'sosyal' ? (
            <SocialScreen {...props} />
          ) : phase === 'magaza' ? (
            <ShopScreen {...props} />
          ) : phase === 'tatil' ? (
            <ShopScreen {...props} start="tatil" />
          ) : phase === 'teklifler' ? (
            <OffersScreen {...props} />
          ) : phase === 'gece' ? (
            <NightlifeScreen {...props} />
          ) : phase === 'evim' ? (
            <HomeScreen {...props} />
          ) : phase === 'pasaport' ? (
            <PassportScreen {...props} />
          ) : phase === 'luks' ? (
            <LuxuryScreen {...props} />
          ) : phase === 'album' ? (
            <AlbumScreen {...props} />
          ) : phase === 'basarimlar' ? (
            <AchievementsScreen {...props} />
          ) : null}
        </View>
      </HasTopBar.Provider>
    </SafeAreaProvider>
  );
}
