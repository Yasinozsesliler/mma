// Face to face diyalogları: spikerin açılışı, rakibin lafı, senin cevabın ve rakibin son sözü.
// Rakibin kişiliğine ve maçın hikâyesine (rövanş, kemer, memleket, derbi, ezeli rakip, süper maç) göre değişir.
import { L, LOC } from '../i18n';
import { pick } from './rng';
import type { GameState, Opponent } from './types';

export type FaceLine = { kim: 'p' | 'o' | 's'; soz: string };

type Tur = 'trash' | 'kibir' | 'ofke' | 'sov' | 'sakin';
const turOf = (o: Opponent): Tur =>
  o.kisilik === L("Trash talk ustası") ? 'trash' : o.kisilik === L("Kibirli") ? 'kibir' : o.kisilik === L("Öfkeli") ? 'ofke' : o.kisilik === L("Şovmen") ? 'sov' : 'sakin';

/** Maçın hikâyesi: en özel olan önce. */
type Hikaye = 'super' | 'derbi' | 'ligRakip' | 'ezeli' | 'intikam' | 'rovans' | 'kemer' | 'savunma' | 'memleket' | 'normal';
function hikayeOf(s: GameState, o: Opponent): Hikaye {
  if (o.ozelMac === 'super') return 'super';
  if (o.ozelMac === 'derbi') return 'derbi';
  if (o.ozelMac === 'rakip') return 'ligRakip';
  if (s.ezeli?.id === o.id) return 'ezeli';
  if (o.sonSonuc === 'M') return 'intikam';
  if (o.sonSonuc) return 'rovans';
  if (o.champion) return 'kemer';
  if (s.sampiyon) return 'savunma';
  if (o.memleket) return 'memleket';
  return 'normal';
}

/** Spikerin açılış anonsu. */
export function faceIntro(s: GameState, o: Opponent): FaceLine {
  const p = s.fighter.soyad;
  const r = o.soyad;
  const h = hikayeOf(s, o);
  // Seri: daha önce iki ya da daha fazla kez karşılaştılarsa geçmişe gönderme yapan özel açılış
  const seri = s.gecmis.filter((g) => g.rakipId === o.id);
  if (seri.length >= 2) {
    const g = seri.filter((x) => x.sonuc === 'G').length;
    const m = seri.filter((x) => x.sonuc === 'M').length;
    const son = seri[seri.length - 1];
    const sozS =
      seri.length === 2
        ? g === m
          ? L("ÜÇLEME GECESİ! Seri {2}-{3} berabere. Son maç {4} ile bitti. {0} ve {1}, bu gece hikâye kapanıyor!", [p, r, g, m, son.yontem])
          : L("ÜÇLEME GECESİ! Seride {0} {2}-{3} önde. {1} için bu son şans!", [g > m ? p : r, g > m ? r : p, Math.max(g, m), Math.min(g, m)])
        : L("{2}. KEZ KARŞI KARŞIYALAR! Seri {3}-{4}. {0} ve {1}, bu rekabetin sonu yok!", [p, r, seri.length + 1, g, m]);
    return { kim: 's', soz: sozS };
  }
  const soz: Record<Hikaye, () => string> = {
    super: () => L("Bayanlar baylar! Türkiye ile Avrupa bu sahnede yüz yüze: {0} ve Hexagon şampiyonu {1}!", [p, r]),
    derbi: () => L("Salonun yarısı bir şehir, yarısı öteki! Derbi gecesinin yıldızları {0} ve {1} yüz yüze!", [p, r]),
    ligRakip: () => L("Ligin en sıcak rekabeti! {0} ve {1} bir kez daha burun buruna!", [p, r]),
    ezeli: () => L("Bu ikisinin arasındaki husumeti hepimiz biliyoruz. {0} ve {1}, güvenlik hazır olsun!", [p, r]),
    intikam: () => L("Son karşılaşmayı {1} kazanmıştı. {0} bu gece hesap sormaya geldi!", [p, r]),
    rovans: () => L("Rövanş gecesi! İlk maçın galibi {0}, karşısında {1}!", [p, r]),
    kemer: () => L("Kemer burada, ortada! Şampiyon {1} ve meydan okuyan {0}!", [p, r]),
    savunma: () => L("Şampiyon {0} kemerini sahneye getirdi. {1} onu almak istiyor!", [p, r]),
    memleket: () => L("Memleketin evlatlarından biri sahnede! {0}, karşısında {1}!", [p, r]),
    normal: () => L("Tartı tamam, şimdi yüz yüze! {0} ve {1}, sahneye!", [p, r]),
  };
  return { kim: 's', soz: soz[h]() };
}

/** Rakip ilk hamleyi yaptığında söylediği söz. */
export function rivalOpenLine(s: GameState, o: Opponent, hamle: string): FaceLine {
  const p = s.fighter.soyad;
  const t = turOf(o);
  const by: Record<string, () => string[]> = {
    it: () => [L("“Çekil önümden {0}!”", [p]), L("“Bu daha başlangıç!”"), L("“Kafeste böyle sert iteceğim seni!”")],
    alin: () => [L("“Geri adım atmayacağım {0}. Sen de atma.”", [p]), L("“Gözlerime bak. Korkuyu görüyorum.”")],
    sirit: () => [L("“Bu mu benim rakibim? Şaka mı bu?”"), L("“Organizasyon bana hediye göndermiş.”")],
    laf: () => [L("(kısık sesle) “Cumartesi gecesi ağlayarak eve gideceksin.”"), L("(kısık sesle) “Annene söyle, maçı izlemesin.”")],
    parmak: () => [L("“Sen! Sen bitmişsin {0}!”", [p]), L("“Herkes duysun: üç raunt bile sürmeyecek!”")],
    alkis: () => [L("“Bravo, çok korkutucu! Bir alkış da benden.”"), L("“Güzel şovdu. Şimdi kenara çekil.”")],
  };
  const extra =
    t === 'kibir' ? [L("“Benim seviyeme gelmek için daha çok yemek yemen lazım.”")] : t === 'ofke' ? [L("“Seni şimdi burada bitirebilirim!”")] : t === 'sov' ? [L("“Kameralar! Bu tarafa çekin, yıldız burada!”")] : [];
  return { kim: 'o', soz: pick([...(by[hamle]?.() ?? []), ...extra]) };
}

/** Senin söylediğin ya da yaptığın, seçimine ve sonucuna göre. */
export function playerLine(s: GameState, o: Opponent, key: string): FaceLine {
  const r = o.soyad;
  const h = hikayeOf(s, o);
  const pool: Record<string, string[]> = {
    sakin: [L("(hiç kıpırdamadan bakıyorsun)"), L("(gözünü kırpmıyorsun)"), L("“…”")],
    alin: [L("“Bir adım daha at da görelim {0}.”", [r]), L("“Ben buradayım. Sen nereye gidiyorsun?”")],
    bagir: [L("“CUMARTESİ BİTTİN {0}!”", [r.toLocaleUpperCase(LOC)]), L("“BU KAFES BENİM!”"), L("“KAÇACAK YERİN YOK!”")],
    laf: [L("(kulağına) “Videolarını izledim. Sol elin hep düşüyor.”"), L("(kulağına) “Hocan bile senin kazanacağına inanmıyor.”"), L("(kulağına) “İlk rauntta yere ineceksin, sonra bir daha kalkmayacaksın.”")],
    el: [L("“İyi dövüş olsun {0}.”", [r]), L("“Saygılar. Cumartesi en iyisi kazansın.”")],
    espri: [L("“Bu kadar yakından bakınca daha da tatlısın {0}.”", [r]), L("“Tartıyı geçtin, tebrikler. Zor kısım bitti sanıyorsun.”"), L("“Saçını mı yaptırdın? Cumartesi bozulacak, yazık.”")],
  };
  const ozel: Partial<Record<Hikaye, string[]>> = {
    derbi: [L("“Bu şehir benim, sen sadece misafirsin.”")],
    super: [L("“Bu gece tek başıma değilim. Bütün ülke arkamda.”")],
    intikam: [L("“O gece şanslıydın. Bu sefer şans yok.”")],
    kemer: [L("“O kemer bana daha çok yakışacak.”")],
    savunma: [L("“Bu kemeri almak istiyorsan, önce beni geçmen lazım.”")],
    ligRakip: [L("“Basın toplantısında çok konuştun. Şimdi konuş bakalım.”")],
  };
  // Kendi seçtiği kelimeler: soğukkanlı ve tokalaşma özel söze dönmez
  const base = pool[key] ?? pool.sakin;
  const list = key === 'alin' || key === 'bagir' || key === 'laf' ? [...base, ...(ozel[h] ?? [])] : base;
  return { kim: 'p', soz: pick(list) };
}

/** Rakibin son sözü: kim üstün çıktıysa ve kişiliğine göre. */
export function rivalReply(s: GameState, o: Opponent, kazanan: 'p' | 'o' | null): FaceLine {
  const p = s.fighter.soyad;
  const t = turOf(o);
  const h = hikayeOf(s, o);
  const geri: Record<Tur, string[]> = {
    trash: [L("“Gülümse bakalım {0}, cumartesi gülemeyeceksin.”", [p]), L("“Tamam tamam, bu turu sana verdim. Kemeri değil.”")],
    kibir: [L("“Bir bakışla kazandığını mı sanıyorsun? Çocuksun.”"), L("“Kameralar için güzel poz. Hepsi bu.”")],
    ofke: [L("“Bırakın beni! Bırakın, şimdi halledeyim!”"), L("“Cumartesi bunun hesabını vereceksin!”")],
    sov: [L("“Ooo, sert çocuk! Sosyal medya bayılacak.”"), L("“Beğendim, beğendim. Maç daha da satacak.”")],
    sakin: [L("“Saygı duyuyorum. Ama cumartesi bambaşka.”"), L("“Etkileyici. Kafeste de görelim.”")],
  };
  const ust: Record<Tur, string[]> = {
    trash: [L("“Gördünüz mü? Daha şimdiden titriyor!”"), L("“Bu kadar mı {0}? Ben daha ısınmadım.”", [p])],
    kibir: [L("“Seviye farkını herkes gördü.”"), L("“Benimle aynı sahnede durmak bile senin için başarı.”")],
    ofke: [L("“Şimdi anladın mı kiminle karşı karşıyasın?”"), L("“Bir dahakine o kadar yaklaşma!”")],
    sov: [L("“Kameralar! Bu yüzü kaydettiniz mi?”"), L("“Bayanlar baylar, kazananın kim olduğunu gördünüz!”")],
    sakin: [L("“Sakin ol. Enerjini cumartesiye sakla.”"), L("“Heyecanlısın. Anlıyorum.”")],
  };
  const notr: Record<Tur, string[]> = {
    trash: [L("“İyi maç olacak. Benim için.”")],
    kibir: [L("“Seni ciddiye almaya başlıyorum. Biraz.”")],
    ofke: [L("“Bu iş cumartesi bitecek.”")],
    sov: [L("“Biz şov yapıyoruz, onlar para ödüyor. Herkes kazanıyor.”")],
    sakin: [L("“Saygı var. Ama cumartesi kardeşlik yok.”"), L("“En iyisi kazansın.”")],
  };
  const ozel: Partial<Record<Hikaye, string[]>> = {
    derbi: [L("“Senin şehrin bu gece susacak!”")],
    super: [L("“Avrupa'nın kemerini buraya kolay alamazsın.”")],
    intikam: [L("“Bir kere yendim, yine yenerim.”")],
    rovans: [L("“Bu sefer sonuç farklı olacak.”")],
    kemer: [L("“Bu kemer benim belimde kalacak.”")],
    savunma: [L("“O kemer cumartesi el değiştiriyor.”")],
    ezeli: [L("“Senden nefret ediyorum, bunu biliyorsun.”")],
    ligRakip: [L("“Bu ligin tek yıldızı var, o da ben.”")],
  };
  const base = kazanan === 'p' ? geri[t] : kazanan === 'o' ? ust[t] : notr[t];
  const extra = ozel[h] ?? [];
  return { kim: 'o', soz: pick(Math.random() < 0.4 && extra.length ? extra : base) };
}
