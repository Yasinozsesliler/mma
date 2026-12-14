// Meta (Facebook) SDK: yalnızca iPhone'da, reklam ölçümü için (kurulum ve açılış olayları).
// Satın almaları Meta'ya RevenueCat sunucudan gönderir; SDK'nın kendi satın alma kaydı kapalıdır (çift sayım olmasın).
// Android'de SDK pakette bulunur ama hiç başlatılmaz: app.json'da otomatik başlatma, otomatik olay kaydı ve
// reklam kimliği toplama kapalıdır; burada da yalnızca iOS'ta açılır.
import { Platform } from 'react-native';
import { AppEventsLogger, Settings } from 'react-native-fbsdk-next';
import Purchases from 'react-native-purchases';
import { initRevenueCat } from './revenuecat';

let started = false;

/** Apple izin penceresinden (ATT) sonra çağrılır. `tracking`: oyuncu takibe izin verdi mi. */
export async function initMeta(tracking: boolean) {
  if (started || Platform.OS !== 'ios') return;
  started = true;
  try {
    Settings.setAutoLogAppEventsEnabled(true);
    Settings.setAdvertiserIDCollectionEnabled(tracking);
    await Settings.setAdvertiserTrackingEnabled(tracking).catch(() => false);
    Settings.initializeSDK();
    // RevenueCat satın almaları Meta'ya bu kimlikle eşlesin
    initRevenueCat();
    const anon = await AppEventsLogger.getAnonymousID().catch(() => null);
    if (anon) await Purchases.setFBAnonymousID(anon).catch(() => undefined);
    if (tracking) await Purchases.collectDeviceIdentifiers().catch(() => undefined);
  } catch {}
}
