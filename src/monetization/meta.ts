// Meta (Facebook) SDK: reklam ölçümü için (kurulum ve açılış olayları), iPhone ve Android.
// Satın almaları Meta'ya RevenueCat sunucudan gönderir; SDK'nın kendi satın alma kaydı kapalıdır (çift sayım olmasın).
// app.json'da otomatik başlatma kapalıdır: SDK yalnızca reklam izni (iPhone'da ATT, AB'de UMP onayı) alındıktan sonra burada açılır.
import { Platform } from 'react-native';
import { AppEventsLogger, Settings } from 'react-native-fbsdk-next';
import Purchases from 'react-native-purchases';
import { initRevenueCat } from './revenuecat';

let started = false;

/** Apple izin penceresinden (ATT) sonra çağrılır. `tracking`: oyuncu takibe izin verdi mi. */
export async function initMeta(tracking: boolean) {
  if (started || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;
  started = true;
  try {
    Settings.setAutoLogAppEventsEnabled(true);
    Settings.setAdvertiserIDCollectionEnabled(tracking);
    if (Platform.OS === 'ios') await Settings.setAdvertiserTrackingEnabled(tracking).catch(() => false);
    Settings.initializeSDK();
    // RevenueCat satın almaları Meta'ya bu kimlikle eşlesin
    initRevenueCat();
    const anon = await AppEventsLogger.getAnonymousID().catch(() => null);
    if (anon) await Purchases.setFBAnonymousID(anon).catch(() => undefined);
    if (tracking) await Purchases.collectDeviceIdentifiers().catch(() => undefined);
  } catch {}
}
