// Haftalık MMA gündemi: oyuncu olmadan da dönen dünya. Her hafta (ilk açılışta) 3 kısa manşet üretilir ve saklanır:
// başka sıkletlerde kemer değişimi, emeklilik, sakatlık, yükselen yıldız, transfer, ve oyuncunun sıkletinden haberler.
import { L } from '../i18n';
import { currentOrg } from './character';
import { ORGS, WEIGHT_CLASSES } from './data';
import { generateOpponent } from './opponents';
import { randInt, shuffle } from './rng';
import type { GameState, WeightClass } from './types';

export interface Headline {
  ikon: string;
  metin: string;
}

const name = (s: GameState) => {
  const o = generateOpponent(s, { zorluk: 0 });
  return { tam: `${o.ad} ${o.soyad}`, soyad: o.soyad, lakap: o.lakap };
};

export function weeklyNews(s: GameState): Headline[] {
  if (s.stage === 'amator' && s.gecmis.length < 2) return [];
  if (s.gundem && s.gundem.hafta === s.hafta) return s.gundem.satirlar;
  const org = ORGS[s.stage === 'amator' ? 'ufc' : currentOrg(s)]?.kisa ?? 'UCC';
  const other = shuffle((Object.keys(WEIGHT_CLASSES) as WeightClass[]).filter((w) => w !== s.fighter.siklet));
  const sik = (w: WeightClass) => WEIGHT_CLASSES[w].ad;
  const a = name(s), b = name(s), c = name(s), d = name(s);
  const pool: Headline[] = [
    { ikon: 'crown', metin: L("{0} {1} sıkletinde kemer el değiştirdi: {2}, şampiyon {3} karşısında {4}. rauntta nakavtla kazandı.", [org, sik(other[0]), a.tam, b.soyad, randInt(1, 5)]) },
    { ikon: 'flag-checkered', metin: L("Bir dönemin sonu: {0} sıkletinin eski şampiyonu {1} eldivenlerini astı.", [sik(other[1]), c.tam]) },
    { ikon: 'hospital-box', metin: L("{0}, antrenmanda dizinden sakatlandı; ana maç iptal edildi.", [d.tam]) },
    { ikon: 'rocket-launch', metin: L("Yükselen yıldız {0} “{1}” 12-0'a çıktı. Taraftarlar unvan maçı istiyor.", [a.tam, a.lakap]) },
    { ikon: 'swap-horizontal', metin: L("Transfer bombası: {0}, {1} sıkletine iniyor.", [b.tam, sik(other[2])]) },
    { ikon: 'gavel', metin: L("Komisyon kararı: doping testi sonrası {0} için geçen haftaki galibiyet sonuçsuz sayıldı.", [c.tam]) },
    { ikon: 'microphone-variant', metin: L("{0} basın toplantısında masayı devirdi: “{1} benden kaçıyor!”", [d.tam, a.soyad]) },
    { ikon: 'trophy', metin: L("Yılın dövüşü adayı: {0} ile {1} beş raunt boyunca geri adım atmadı.", [b.tam, c.tam]) },
  ];
  const mine: Headline[] = [];
  if (s.rank && !s.sampiyon) mine.push({ ikon: 'format-list-numbered', metin: L("{0} sıkleti: sıralamada #{1} {2}. Matchmaker'lar bir sonraki adımı tartışıyor.", [sik(s.fighter.siklet), s.rank, `${s.fighter.ad} ${s.fighter.soyad}`]) });
  if (s.sampiyon) mine.push({ ikon: 'crown', metin: L("{0} sıkletinde herkes aynı soruyu soruyor: Şampiyon {1} nasıl durdurulur?", [sik(s.fighter.siklet), s.fighter.soyad]) });
  if (s.pending.rakip) mine.push({ ikon: 'account-alert', metin: L("Sıradaki rakibin {0}, son antrenman videosunda çok iddialı görünüyor.", [s.pending.rakip.soyad]) });
  const satirlar = [...mine.slice(0, 1), ...shuffle(pool)].slice(0, 3);
  s.gundem = { hafta: s.hafta, satirlar };
  return satirlar;
}

/** Hafta ilerleyince (advanceWeeks) yeni gündem hazırlanır; render sırasında durum değişmez. */
export function newsTick(s: GameState) {
  if (!s.gundem || s.gundem.hafta !== s.hafta) weeklyNews(s);
}

export const currentNews = (s: GameState): Headline[] => s.gundem?.satirlar ?? [];
