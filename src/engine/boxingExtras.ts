// Boks Modu'na özgü detaylar: maç sonu yumruk istatistiği, spiker anonsları ve boks olayları
// (sparring partnerliği, dergi kapağı, catchweight teklifi, milli takım ve büyük turnuva, sabit kilo maçı).
import { L, LOC } from '../i18n';
import { addStat } from './character';
import { isBox, boxState } from './boxing';
import { chance, clamp, randInt } from './rng';
import type { FightState, GameState } from './types';

type Params = Record<string, string | number>;
type Ev = {
  kosul: (s: GameState) => boolean;
  agirlik: number;
  kur: (s: GameState) => { baslik: string; metin: string; secenekler: string[]; params: Params };
  uygula: (s: GameState, secim: number, p: Params) => string;
};

const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
const pop = (s: GameState, d: number) => (s.populerlik = clamp(s.populerlik + d, 0, 100));
const olay = (s: GameState) => (boxState(s).olaylar ??= []);
const once = (s: GameState, id: string) => !olay(s).includes(id);
const mark = (s: GameState, id: string) => olay(s).push(id);

// ---------- Yumruk istatistiği ----------

/** Maç sonu yumruk istatistiği (atılan/isabet, jab ve güçlü yumruk). Maçın hasar ve puan dengesinden türetilir. */
export function punchStats(fs: FightState): string[] {
  const raunt = Math.max(1, fs.sonuc?.raunt ?? fs.raunt);
  const o = fs.opp.stats;
  const p = fs.pStats;
  const tempo = (hiz: number, kond: number) => 38 + hiz * 0.22 + kond * 0.08;
  const toplamHasar = fs.pHasar + fs.oHasar + 1;
  const pPay = fs.oHasar / toplamHasar;
  const atis = (t: number) => Math.round(t * raunt * (0.92 + Math.random() * 0.16));
  const pAt = atis(tempo(p.hiz, fs.pKondisyon));
  const oAt = atis(tempo(o.hiz, fs.oKondisyon));
  const pOran = clamp(0.2 + (p.vurus - o.hiz) / 420 + pPay * 0.18, 0.14, 0.52);
  const oOran = clamp(0.2 + (o.vurus - p.hiz) / 420 + (1 - pPay) * 0.18, 0.14, 0.52);
  const pIs = Math.round(pAt * pOran);
  const oIs = Math.round(oAt * oOran);
  const jabAt = Math.round(pAt * 0.55);
  const jabIs = Math.round(pIs * 0.38);
  const gucAt = pAt - jabAt;
  const gucIs = pIs - jabIs;
  const yuzde = (a: number, b: number) => Math.round((a / Math.max(1, b)) * 100);
  return [
    L("📊 Yumruk istatistiği · Sen {0}/{1} (%{2}) · Rakip {3}/{4} (%{5})", [pIs, pAt, yuzde(pIs, pAt), oIs, oAt, yuzde(oIs, oAt)]),
    L("   Jab {0}/{1} · Güçlü yumruk {2}/{3}", [jabIs, jabAt, gucIs, gucAt]),
  ];
}

// ---------- Spiker ----------

/** Unvan maçı sonrası ring spikerinin klasik anonsu */
export function announcerLine(s: GameState, kazandi: boolean, unvanAldi: boolean, savundu: boolean): string | null {
  if (!isBox(s)) return null;
  const ad = `${s.fighter.ad} “${s.fighter.lakap || s.fighter.soyad}” ${s.fighter.soyad}`;
  if (kazandi && unvanAldi) return L("📣 Spiker: “…ve YENİİİİ… dünya şampiyonu… {0}!”", [ad.toLocaleUpperCase(LOC)]);
  if (kazandi && savundu) return L("📣 Spiker: “…ve HÂLÂ… dünya şampiyonu… {0}!”", [ad.toLocaleUpperCase(LOC)]);
  return null;
}

// ---------- Boks olayları ----------

export const BOX_EVENTS: Record<string, Ev> = {
  'boks:sparring': {
    kosul: (s) => isBox(s) && s.stage !== 'amator' && !s.sampiyon && once(s, `sparring${s.stage}`),
    agirlik: 14,
    kur: (s) => ({
      baslik: L("🥊 Sparring Partneri Teklifi"),
      metin: L("Bir dünya şampiyonunun kampı seni sparring partneri olarak istiyor. İki hafta, günde 8 raunt, ağır eller. Para iyi, öğreneceklerin daha iyi; ama kafana çok yumruk yiyeceksin."),
      secenekler: [L("Kabul et: {0}", [$(s.stage === 'bolgesel' ? 2500 : 8000)]), L("Kibarca reddet: kendi kampıma odaklanayım")],
      params: {},
    }),
    uygula: (s, i) => {
      mark(s, `sparring${s.stage}`);
      if (i !== 0) return L("Teklifi reddettin. Kendi yolunda yürüyorsun.");
      const para = s.stage === 'bolgesel' ? 2500 : 8000;
      s.para += para;
      addStat(s.fighter.stats, 'iq', 1);
      addStat(s.fighter.stats, 'hiz', 1);
      if (chance(0.25)) {
        s.saglik = Math.max(5, s.saglik - 8);
        return L("Şampiyonun elleri gerçekten ağır. {0} kazandın, IQ +1, hız +1; ama bir sparringde sarsıldın (sağlık -8).", [$(para)]);
      }
      return L("Şampiyonun ritmini yakından gördün. {0} kazandın, IQ +1, hız +1.", [$(para)]);
    },
  },
  'boks:kapak': {
    kosul: (s) => isBox(s) && (s.stage === 'buyuk' || s.stage === 'ufc') && s.populerlik >= 35 && once(s, 'kapak'),
    agirlik: 10,
    kur: () => ({
      baslik: L("📰 Halat Dergisi Kapağı"),
      metin: L("Boksun en eski dergisi seni kapağa koymak istiyor. Fotoğrafçı stüdyoda bekliyor, başlık hazır: “Yeni Nesil”."),
      secenekler: [L("Eldivenlerle sert poz"), L("Uzun, samimi bir röportaj"), L("Zamanım yok")],
      params: {},
    }),
    uygula: (s, i) => {
      mark(s, 'kapak');
      if (i === 0) {
        pop(s, 5);
        return L("Kapak her yerde. Popülerlik +5.");
      }
      if (i === 1) {
        pop(s, 3);
        addStat(s.fighter.stats, 'iq', 1);
        return L("Hikâyeni anlattın; boks yazarları artık seni ciddiye alıyor. Popülerlik +3, IQ +1.");
      }
      return L("Dergi kapağı başka birine gitti.");
    },
  },
  'boks:catchweight': {
    kosul: (s) => isBox(s) && s.stage !== 'amator' && s.gecmis.length >= 6 && once(s, `catch${Math.floor(s.gecmis.length / 10)}`),
    agirlik: 8,
    kur: (s) => {
      const para = (s.contract?.ucret ?? 3000) * 0.6;
      return {
        baslik: L("⚖️ Sabit Kilo (Catchweight) Teklifi"),
        metin: L("Organizatör, iki sıklet arasında sabit kiloda bir gösteri maçı için ekstra ödeme öneriyor. Kilo düşmek sıkıcı, ama para gerçek."),
        secenekler: [L("Kabul: {0}, kondisyon zorlanır", [$(para)]), L("Reddet: kendi sıkletimde kalayım")],
        params: { para: Math.round(para) },
      };
    },
    uygula: (s, i, p) => {
      mark(s, `catch${Math.floor(s.gecmis.length / 10)}`);
      if (i !== 0) return L("Teklifi reddettin; sıkletine odaklandın.");
      s.para += Number(p.para);
      s.saglik = Math.max(5, s.saglik - 5);
      return L("Kiloyu düştün, gösteriyi yaptın: +{0}. Vücudun yoruldu (sağlık -5).", [$(Number(p.para))]);
    },
  },
  'boks:milli': {
    kosul: (s) => isBox(s) && s.stage === 'amator' && s.amator.g >= 3 && once(s, 'milli'),
    agirlik: 30,
    kur: () => ({
      baslik: L("🏅 Milli Takım Daveti"),
      metin: L("Federasyon seni milli takım kampına çağırdı. Önünde büyük bir uluslararası turnuva var: Dünya Oyunları. Madalya profesyonel kontratları büyütür, ama kamp uzun."),
      secenekler: [L("Milli takıma git, madalya için yarış"), L("Reddet, profesyonelliğe hazırlan")],
      params: {},
    }),
    uygula: (s, i) => {
      mark(s, 'milli');
      if (i !== 0) {
        s.para += 500;
        return L("Federasyonu reddettin; menajerler bunu sevdi. +$500 imza avansı.");
      }
      addStat(s.fighter.stats, 'vurus', 1);
      addStat(s.fighter.stats, 'kondisyon', 1);
      const skor = s.fighter.stats.vurus + s.fighter.stats.hiz + s.fighter.stats.iq + randInt(-25, 25);
      const madalya = skor > 205 ? 'altin' : skor > 180 ? 'gumus' : skor > 160 ? 'bronz' : '';
      boxState(s).madalya = madalya || undefined;
      if (madalya === 'altin') {
        pop(s, 12);
        s.unvanlar.push(L("Dünya Oyunları Altın Madalyası"));
        return L("🥇 DÜNYA OYUNLARI ŞAMPİYONU! Ülken ayakta. Popülerlik +12, vuruş +1, kondisyon +1. Profesyonel kariyerine ünlü başlıyorsun.");
      }
      if (madalya) {
        pop(s, madalya === 'gumus' ? 8 : 5);
        return madalya === 'gumus' ? L("🥈 Dünya Oyunları'nda gümüş madalya! Popülerlik +8, vuruş +1, kondisyon +1.") : L("🥉 Dünya Oyunları'nda bronz madalya! Popülerlik +5, vuruş +1, kondisyon +1.");
      }
      pop(s, 2);
      return L("Dünya Oyunları'nda madalya çıkmadı ama milli formayı giydin. Popülerlik +2, vuruş +1, kondisyon +1.");
    },
  },
  'boks:kesici': {
    kosul: (s) => isBox(s) && s.stage !== 'amator' && s.gecmis.some((h) => h.sonuc === 'M') && once(s, 'kesici'),
    agirlik: 9,
    kur: () => ({
      baslik: L("🩹 Efsane Kesikçi"),
      metin: L("Otuz yıldır köşelerde kanı durduran yaşlı bir kesikçi kapını çaldı. “Kaşın açılırsa doktor maçı bitirmesin diye buradayım,” diyor."),
      secenekler: [L("Ekibe al: {0}", [$(1500)]), L("Gerek yok")],
      params: {},
    }),
    uygula: (s, i) => {
      mark(s, 'kesici');
      if (i !== 0) return L("Kesikçiyi geri çevirdin.");
      s.para -= 1500;
      mark(s, 'kesiciAl');
      addStat(s.fighter.stats, 'cene', 1);
      return L("Köşende artık vazelin, buzlu demir ve tecrübe var. Çene +1, kesiklerde daha az risk.");
    },
  },
};
