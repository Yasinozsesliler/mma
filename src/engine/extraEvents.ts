// Yeni hikâye olayları: şike teklifi, sponsor görevi, seni sevmeyen yorumcu, salonu kurtar, çöl ligi,
// sakatlıkta yan iş ve kankanın aynı gecedeki maçı. Hepsi mevcut olay sisteminin (events.ts) biçimindedir;
// maçla ilgili sonuçlar finishFight'tan çağrılan extraAfterFight ile hesaplanır.
import { L, LOC } from '../i18n';
import { addFollowers, followers } from './fame';
import { addHype } from './hype';
import { mmAdd } from './matchmakerRel';
import { addMemento } from './memories';
import { chance, clamp, pick } from './rng';
import type { GameState, Opponent, StatKey } from './types';

type Params = Record<string, string | number>;
export interface ExtraEvent {
  kosul: (s: GameState) => boolean;
  agirlik: number;
  kur: (s: GameState) => { baslik: string; metin: string; secenekler: string[]; params: Params };
  uygula: (s: GameState, secim: number, p: Params) => string;
}

export type FanArtStyle = 'pop' | 'karakalem' | 'cizgiroman' | 'suluboya';
export interface FanArt {
  hafta: number;
  hayran: string;
  stil: FanArtStyle;
  not: string;
}
const FANS = ['@kafes_kizi', '@mahallenin_aslani', '@ringside_cizer', '@oktagon.art', '@yumruk_defteri', '@kemer_avcisi', '@cizgi_dovus', '@nakavt.sanat'];

export interface ExtraState {
  /** Şike: kabul edildiyse bir sonraki maçta geçerli */
  sike?: { aktif: boolean; para: number; teklifHafta: number; bitti?: boolean };
  /** Sponsor görevi: bir sonraki maç için */
  gorev?: { tur: 'r1' | 'ko' | 'sub' | 'kazan'; marka: string; odul: number };
  gorevSon?: number;
  /** Seni sevmeyen yorumcu */
  yorumcu?: { ad: string; baris?: boolean; davet?: boolean };
  salon?: 'kurtarildi' | 'kapandi';
  col?: 'kabul' | 'red';
  yanIs?: number;
  kankaGece?: number;
  /** Kankanın köşesine çıktıysa bir sonraki maçta kondisyon cezası */
  yorgunKose?: boolean;
  /** Son kutlama yapılan maç (gecmis uzunluğu) ve sonucu */
  kutlama?: number;
  kutlamaSonuc?: string;
  /** Hayranların gönderdiği çizimler */
  fanArt?: FanArt[];
  /** Medya eğitimi seviyesi (0-3) ve son teklif haftası */
  medya?: number;
  medyaSon?: number;
  /** Bu maçın sonunda reklamla ikiye katlanabilecek ödüller (sponsor, tahmin, lig primi) */
  katla?: Katla[];
  /** Kutlamada viral şansı reklamla artırıldı (maç numarası) */
  viralArti?: number;
  /** Rövanş hakkı: nakavt ya da submission yenilgisinden sonra reklamla istenen rövanş (bir sonraki teklif listesinin başına) */
  rovansRakip?: Opponent;
  /** Rövanş istenen maç (gecmis uzunluğu): aynı maç için bir kez */
  rovansMac?: number;
}

export type KatlaTip = 'sponsor' | 'tahmin' | 'lig';
export interface Katla {
  mac: number;
  tip: KatlaTip;
  miktar: number;
  alindi?: boolean;
}

/** Maç sonunda kazanılan bir ödülü, reklamla bir kez daha alınabilecek şekilde kaydeder. */
export function addDouble(s: GameState, tip: KatlaTip, miktar: number) {
  const st = ex(s);
  const mac = s.gecmis.length;
  st.katla = (st.katla ?? []).filter((k) => k.mac === mac);
  st.katla.push({ mac, tip, miktar });
}
/** Bu maçın henüz alınmamış ikiye katlama teklifleri. */
export const doublesOf = (s: GameState) => (s.ek?.katla ?? []).filter((k) => k.mac === s.gecmis.length);
export function claimDouble(s: GameState, tip: KatlaTip): string {
  const k = doublesOf(s).find((x) => x.tip === tip && !x.alindi);
  if (!k) return '';
  k.alindi = true;
  s.para += k.miktar;
  return L("💰 Ödül ikiye katlandı: +{0}", [$(k.miktar)]);
}
/** Rövanş hakkı: bitirilerek (KO, TKO, submission) yenildiysen, aynı rakiple hemen rövanş istenebilir (bir kez). */
export function canRequestRematch(s: GameState) {
  const ps = s.pending.sonrasi;
  const o = ps?.ozet;
  if (!ps || !o || ps.kazandi || ps.berabere || o.nc || !s.pending.rakip) return false;
  if (!['KO', 'TKO', 'SUB'].includes(o.kod)) return false;
  return ex(s).rovansMac !== s.gecmis.length && !ex(s).rovansRakip;
}
export function requestRematch(s: GameState): string {
  if (!canRequestRematch(s)) return '';
  const st = ex(s);
  st.rovansRakip = JSON.parse(JSON.stringify(s.pending.rakip)) as Opponent;
  st.rovansMac = s.gecmis.length;
  return L("🔁 Rövanş istendi: {0} bir sonraki teklif listende seni bekliyor.", [`${st.rovansRakip.ad} ${st.rovansRakip.soyad}`]);
}

/** Kutlama öncesi: viral şansını reklamla artır. */
export const canBoostViral = (s: GameState) => canCelebrate(s) && ex(s).viralArti !== s.gecmis.length;
export function boostViral(s: GameState) {
  ex(s).viralArti = s.gecmis.length;
}
const ex = (s: GameState): ExtraState => (s.ek ??= {});
const $ = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
const pop = (s: GameState, d: number) => (s.populerlik = clamp(s.populerlik + d, 0, 100));
const mot = (s: GameState, d: number) => (s.motivasyon = clamp(s.motivasyon + d, -2, 2));
const purse = (s: GameState) => s.contract?.ucret ?? (s.stage === 'amator' ? 300 : 3000);
const proFights = (s: GameState) => s.rekor.g + s.rekor.m + s.rekor.b;

const SPONSOR = [L("Volta Enerji"), L("Kinetra Spor"), L("Nordwear"), L("Forma Pro"), L("Crema Kahve"), L("Packly Çanta")];
const YORUMCU = ['Cemil Ağaoğlu', 'Rüstem Karaca', 'Levent Soğukkuyu', 'Orhan Taşdelen'];
const GOREV: Record<NonNullable<ExtraState['gorev']>['tur'], { ad: () => string; carpan: number }> = {
  r1: { ad: () => L("maçı ilk rauntta bitir"), carpan: 1.2 },
  ko: { ad: () => L("nakavtla kazan"), carpan: 0.8 },
  sub: { ad: () => L("submission ile kazan"), carpan: 0.9 },
  kazan: { ad: () => L("maçı kazan"), carpan: 0.35 },
};

/** Medya eğitimi seviyesi: basın toplantısında hype, röportajda popülerlik ve tahmin bonusunu büyütür. */
export const mediaLevel = (s: GameState) => s.ek?.medya ?? 0;
const MEDYA_UCRET = [0.6, 1, 1.6];

export const EXTRA_EVENTS: Record<string, ExtraEvent> = {
  'ek:medyaKocu': {
    kosul: (s) => {
      const lv = mediaLevel(s);
      return s.stage !== 'amator' && lv < 3 && s.populerlik >= 10 + lv * 15 && s.hafta - (ex(s).medyaSon ?? -99) >= 14 && s.para >= Math.max(800, purse(s) * MEDYA_UCRET[lv]);
    },
    agirlik: 3,
    kur: (s) => {
      const lv = mediaLevel(s);
      const ucret = Math.round(Math.max(800, purse(s) * MEDYA_UCRET[lv]) / 100) * 100;
      const ders = [L("kameraya bakmayı, cümleyi kısa kesmeyi ve sorudan kaçmadan cevap vermeyi"), L("rakibi kızdırıp çizgiyi aşmamayı ve manşetlik cümle kurmayı"), L("canlı yayında soğukkanlı kalmayı ve her soruyu kendi hikâyene çevirmeyi")][lv];
      return {
        baslik: L("🎬 Medya Eğitimi"),
        metin: L("Eski bir televizyon sunucusu seninle çalışmak istiyor: {0} öğretecek. Ücret {1}, ama dersler kamptan saat çalar (sıradaki maçta kondisyon -3).", [ders, $(ucret)]),
        secenekler: [L("Derslere başla"), L("Şimdilik gerek yok")],
        params: { ucret },
      };
    },
    uygula: (s, i, p) => {
      const st = ex(s);
      st.medyaSon = s.hafta;
      if (i === 1) return L("Konuşmayı kafese bıraktın. Teklif kapıda bekleyecek.");
      // Reklamla: yarı fiyatına ve dersler akşamları (kondisyon cezası yok)
      const reklam = Number(p.reklam ?? 0) === 1;
      s.para -= reklam ? Math.round(Number(p.ucret) / 2) : Number(p.ucret);
      st.medya = Math.min(3, (st.medya ?? 0) + 1);
      if (reklam) return L("Medya eğitimi seviye {0}/3, yarı fiyatına. Dersler akşamları, kamp aksamayacak.", [st.medya]);
      st.yorgunKose = true;
      return L("Medya eğitimi seviye {0}/3. Basın toplantılarında sözlerin daha çok yankı yapacak, röportajların daha çok sevilecek. Sıradaki maçta kondisyon -3.", [st.medya]);
    },
  },
  'ek:sike': {
    kosul: (s) => s.stage !== 'amator' && s.gecmis.length >= 5 && !ex(s).sike && !s.sampiyon,
    agirlik: 2,
    kur: (s) => {
      const para = Math.round(purse(s) * 3.5);
      return {
        baslik: L("🕶️ Karanlık Teklif"),
        metin: L("Otoparkta tanımadığın bir adam yaklaşıyor: “Sıradaki maçında ikinci rauntta yere düş. {0} nakit, kimse bilmez.” Kartını bırakıp gidiyor.", [$(para)]),
        secenekler: [L("Reddet, kartı çöpe at"), L("Reddet ve komisyona bildir"), L("Kabul et")],
        params: { para },
      };
    },
    uygula: (s, i, p) => {
      const st = ex(s);
      if (i === 0) {
        st.sike = { aktif: false, para: 0, teklifHafta: s.hafta, bitti: true };
        mot(s, 1);
        return L("Duymamış gibi yaptın. Bu spor senin için temiz kalacak. Motivasyon +1.");
      }
      if (i === 1) {
        st.sike = { aktif: false, para: 0, teklifHafta: s.hafta, bitti: true };
        pop(s, 5);
        s.haberler.unshift(L("🛡️ {0} şike teklifini komisyona bildirdi; soruşturma başlatıldı.", [s.fighter.soyad]));
        if (chance(0.5)) {
          mot(s, -1);
          return L("Komisyon soruşturma başlattı, basın seni alkışlıyor (popülerlik +5). Ama telefonuna isimsiz tehditler geliyor. Motivasyon -1.");
        }
        return L("Komisyon soruşturma başlattı, basın seni alkışlıyor. Popülerlik +5.");
      }
      const para = Number(p.para);
      s.para += para;
      st.sike = { aktif: true, para, teklifHafta: s.hafta };
      return L("Para çantası kapına bırakıldı ({0}). Sıradaki maçta ikinci rauntta düşmen bekleniyor. Kamp boyunca içini bir kurt kemirecek.", [$(para)]);
    },
  },
  'ek:sponsor': {
    kosul: (s) => s.stage !== 'amator' && !ex(s).gorev && s.hafta - (ex(s).gorevSon ?? -99) >= 12 && s.gecmis.length >= 2,
    agirlik: 4,
    kur: (s) => {
      const tur = pick(['r1', 'ko', 'sub', 'kazan'] as const);
      const marka = pick(SPONSOR);
      const odul = Math.round(purse(s) * GOREV[tur].carpan);
      return {
        baslik: L("📣 Sponsor Görevi"),
        metin: L("{0} sıradaki maçın için bir hedef koyuyor: {1}. Başarırsan {2} bonus, logon da şortunda.", [marka, GOREV[tur].ad(), $(odul)]),
        secenekler: [L("Görevi kabul et"), L("Teşekkürler, odak dağılmasın")],
        params: { tur, marka, odul },
      };
    },
    uygula: (s, i, p) => {
      const st = ex(s);
      st.gorevSon = s.hafta;
      if (i === 1) return L("Sponsor anlayışla karşıladı. Sadece kazanmaya odaklanıyorsun.");
      st.gorev = { tur: p.tur as NonNullable<ExtraState['gorev']>['tur'], marka: String(p.marka), odul: Number(p.odul) };
      return L("Anlaşma imzalandı: {0} için {1}. Bonus {2}.", [String(p.marka), GOREV[st.gorev.tur].ad(), $(Number(p.odul))]);
    },
  },
  'ek:yorumcuDavet': {
    kosul: (s) => !!ex(s).yorumcu && !ex(s).yorumcu!.davet && s.rekor.g >= 8,
    agirlik: 6,
    kur: (s) => ({
      baslik: L("🎙️ Stüdyoya Davet"),
      metin: L("Yıllardır seni küçümseyen yorumcu {0}, canlı yayında “Belki de yanıldım” dedi ve seni programına çağırdı.", [ex(s).yorumcu!.ad]),
      secenekler: [L("Davete git, el sıkış"), L("Gitme: “Cevabımı kafeste veriyorum”")],
      params: {},
    }),
    uygula: (s, i) => {
      const y = ex(s).yorumcu!;
      y.davet = true;
      if (i === 0) {
        y.baris = true;
        pop(s, 5);
        addFollowers(s, Math.max(1000, followers(s) * 0.05));
        addMemento(s, { id: 'yorumcu_baris', tur: 'foto', ad: L("{0} ile barış", [y.ad]), metin: L("Yıllarca eleştiren yorumcu sonunda alkışladı"), nadir: 'ozel', kat: 'muze' });
        return L("Yayın rekor izlendi. {0} sana sarıldı: “Hepimize ders verdin.” Popülerlik +5.", [y.ad]);
      }
      addHype(s, 8, L("Yorumcuyla kavga"));
      return L("Davete gitmedin. Kavga sürüyor ve herkes bir sonraki maçını konuşuyor.");
    },
  },
  'ek:salon': {
    kosul: (s) => !ex(s).salon && s.gecmis.length >= 6 && s.para > 2000,
    agirlik: 3,
    kur: (s) => {
      const borc = Math.round(Math.min(s.para * 0.4, purse(s) * 4) / 100) * 100 + 1500;
      return {
        baslik: L("🏚️ Salon Kapanıyor"),
        metin: L("{0} salonunun sahibi gözleri dolu: kira birikmiş, haciz kapıda. Kurtarmak için {1} lazım.", [s.takim.salon, $(borc)]),
        secenekler: [L("Borcu sen öde"), L("Hayranlarla bağış kampanyası başlat"), L("Elimden bir şey gelmez")],
        params: { borc },
      };
    },
    uygula: (s, i, p) => {
      const st = ex(s);
      const borc = Number(p.borc);
      const save = (txt: string) => {
        st.salon = 'kurtarildi';
        s.takim.antrenorKalite = Math.min(10, s.takim.antrenorKalite + 1);
        mot(s, 1);
        addMemento(s, { id: 'salon_kurtar', tur: 'poster', ad: L("{0} kurtarıldı", [s.takim.salon]), metin: L("Büyüdüğün salonun kapısı açık kaldı"), nadir: 'ozel', kat: 'muze' });
        return txt;
      };
      if (i === 0) {
        s.para -= borc;
        pop(s, 3);
        return save(L("Borcu kapattın. Salonun duvarına adın yazıldı; hocan yeni ekipman aldı. Hoca kalitesi +1, motivasyon +1."));
      }
      if (i === 1) {
        if (chance(clamp(0.25 + s.populerlik / 120, 0.25, 0.9))) {
          pop(s, 4);
          return save(L("Kampanya bir gecede doldu! Hayranların salonu kurtardı. Popülerlik +4, hoca kalitesi +1."));
        }
        st.salon = 'kapandi';
        mot(s, -1);
        return L("Kampanya yetmedi, salon kapandı. Antrenmanlara başka bir salonda devam ediyorsun. Motivasyon -1.");
      }
      st.salon = 'kapandi';
      mot(s, -1);
      s.takim.antrenorKalite = Math.max(1, s.takim.antrenorKalite - 1);
      return L("Salon kapandı. Hocan küçük bir depoda çalıştırmaya devam ediyor. Hoca kalitesi -1, motivasyon -1.");
    },
  },
  'ek:col': {
    kosul: (s) => (s.stage === 'buyuk' || s.stage === 'ufc') && !ex(s).col && !s.sampiyon && proFights(s) >= 6,
    agirlik: 2,
    kur: (s) => {
      const para = Math.round(purse(s) * 6);
      return {
        baslik: L("🏜️ Çöl Ligi'nden Teklif"),
        metin: L("Yeni kurulan, parası bol Mirage Fighting League seni bir gösteri maçı için istiyor: {0}. Organizasyonun bundan hiç hoşlanmayacak.", [$(para)]),
        secenekler: [L("Parayı al, gösteriye çık"), L("Sadık kal, teklifi reddet")],
        params: { para },
      };
    },
    uygula: (s, i, p) => {
      const st = ex(s);
      if (i === 0) {
        st.col = 'kabul';
        s.para += Number(p.para);
        mmAdd(s, -25);
        if (s.rank != null) s.rank = Math.min(15, s.rank + 3);
        pop(s, -2);
        return L("Çölde kolay bir gece, dev bir çek ({0}). Ama organizasyonun matchmaker'ı telefonlarına çıkmıyor ve sıralaman düştü.", [$(Number(p.para))]);
      }
      st.col = 'red';
      mmAdd(s, 12);
      pop(s, 2);
      return L("Reddettin. Organizasyon sadakatini unutmayacak: matchmaker ilişkisi +12, popülerlik +2.");
    },
  },
  'ek:yanIs': {
    kosul: (s) => s.sakatliklar.length > 0 && s.stage !== 'amator' && s.hafta - (ex(s).yanIs ?? -99) >= 10,
    agirlik: 5,
    kur: () => ({
      baslik: L("🩹 Sakatlıkta Ne Yapsan?"),
      metin: L("Sakatlık yüzünden kafesten uzaktasın. Boş durmak istemiyorsun."),
      secenekler: [L("Televizyonda maç yorumcusu ol"), L("Çocuklara ücretsiz seminer ver"), L("Sadece dinlen")],
      params: {},
    }),
    uygula: (s, i) => {
      ex(s).yanIs = s.hafta;
      if (i === 0) {
        const n = Math.round(purse(s) * 0.4);
        s.para += n;
        addFollowers(s, Math.max(300, followers(s) * 0.02));
        return L("Yorumcu masasında keskin analizlerin konuşuldu. {0} kazandın, takipçin arttı.", [$(n)]);
      }
      if (i === 1) {
        pop(s, 3);
        mot(s, 1);
        return L("Çocukların gözlerindeki ışık sana iyi geldi. Popülerlik +3, motivasyon +1.");
      }
      s.saglik = clamp(s.saglik + 6, 0, 100);
      return L("Tamamen dinlendin. Sağlık +6.");
    },
  },
  'ek:kankaGece': {
    kosul: (s) => !!s.kanka && s.kanka.durum !== 'rakip' && s.stage !== 'amator' && s.hafta - (ex(s).kankaGece ?? -99) >= 20,
    agirlik: 3,
    kur: (s) => ({
      baslik: L("🤝 Aynı Gece İki Maç"),
      metin: L("Kankan {0} seninle aynı kartta dövüşecek. Senin maçından iki maç önce kafese çıkıyor ve köşesinde seni istiyor.", [s.kanka!.o.ad]),
      secenekler: [L("Köşesine çık"), L("Kendi maçıma odaklanmalıyım")],
      params: {},
    }),
    uygula: (s, i) => {
      const st = ex(s);
      st.kankaGece = s.hafta;
      if (i === 0) {
        s.kanka!.bag = clamp(s.kanka!.bag + 12, 0, 100);
        mot(s, 1);
        st.yorgunKose = true;
        const kazandi = chance(0.55);
        return kazandi
          ? L("{0} kazandı, kafeste sana sarıldı! Bağınız güçlendi, motivasyon +1. Ama ısınman kısa kalacak (bu maç kondisyon -3).", [s.kanka!.o.ad])
          : L("{0} kaybetti ama köşesinde sen vardın. Bağınız güçlendi, motivasyon +1. Isınman kısa kalacak (bu maç kondisyon -3).", [s.kanka!.o.ad]);
      }
      s.kanka!.bag = clamp(s.kanka!.bag - 6, 0, 100);
      return L("Odaklandın. {0} biraz kırıldı ama anlayış gösterdi.", [s.kanka!.o.ad]);
    },
  },
};

/** Kamp başında: şike ve köşe yorgunluğu maç günü istatistiklerine işlenir. */
export function extraCampMods(s: GameState, mods: Partial<Record<StatKey, number>>) {
  const st = s.ek;
  if (!st) return;
  const add = (k: StatKey, d: number) => (mods[k] = (mods[k] ?? 0) + d);
  if (st.sike?.aktif) (['vurus', 'gures', 'yer', 'kondisyon'] as StatKey[]).forEach((k) => add(k, -14));
  if (st.yorgunKose) {
    add('kondisyon', -3);
    st.yorgunKose = false;
  }
}

/** Maç sonu: şike, sponsor görevi ve yorumcu. */
export function extraAfterFight(s: GameState, won: boolean, yontem?: string, raunt?: number): string[] {
  const out: string[] = [];
  const st = ex(s);
  const pro = s.stage !== 'amator';
  // Şike
  if (st.sike?.aktif) {
    st.sike.aktif = false;
    st.sike.bitti = true;
    if (won) {
      mot(s, -1);
      out.push(L("🕶️ Anlaşmaya uymadın ve kazandın! Aracı çok öfkeli; telefonun susmuyor. Motivasyon -1."));
      if (chance(0.5)) {
        s.para = Math.max(0, s.para - st.sike.para);
        out.push(L("💸 Adamları parayı geri almak için kapına dayandı. {0} geri verdin.", [$(st.sike.para)]));
      }
    } else if (chance(0.35)) {
      const hafta = 26;
      s.ceza = { bitis: s.hafta + hafta, sebep: L("Şike soruşturması") };
      pop(s, -20);
      s.haberler.unshift(L("🚨 SKANDAL: {0} {1} şike soruşturmasında suçlu bulundu! 6 ay men cezası.", [s.fighter.ad, s.fighter.soyad]));
      out.push(L("🚨 Bahis şirketleri şüpheli oynamayı fark etti. Soruşturma seni buldu: 6 ay men cezası, popülerlik -20."));
    } else {
      out.push(L("🕶️ Anlaşma tamamlandı. Kimse bir şey fark etmedi... şimdilik."));
    }
  }
  // Sponsor görevi
  if (st.gorev) {
    const g = st.gorev;
    st.gorev = undefined;
    const ko = yontem === 'KO' || yontem === 'TKO';
    const ok = won && (g.tur === 'kazan' || (g.tur === 'ko' && ko) || (g.tur === 'sub' && yontem === 'SUB') || (g.tur === 'r1' && raunt === 1 && yontem !== 'UD' && yontem !== 'SD' && yontem !== 'MD'));
    if (ok) {
      s.para += g.odul;
      addDouble(s, 'sponsor', g.odul);
      out.push(L("📣 Sponsor görevi tamam! {0} bonusu yatırdı: {1}.", [g.marka, $(g.odul)]));
    } else out.push(L("📣 Sponsor görevi tutmadı ({0}). Bonus yok.", [GOREV[g.tur].ad()]));
  }
  // Hayran çizimi: etkileyici galibiyetlerden sonra
  const finish = yontem === 'KO' || yontem === 'TKO' || yontem === 'SUB';
  if (won && (finish || s.sampiyon) && chance(0.3)) {
    const fa: FanArt = { hafta: s.hafta, hayran: pick(FANS), stil: pick(['pop', 'karakalem', 'cizgiroman', 'suluboya'] as FanArtStyle[]), not: pick([L("Bu geceki bitirişin için çizdim!"), L("Odamın duvarına astım bile."), L("Seni çizmek 6 saatimi aldı, değdi."), L("Bir sonraki maçta bunu tribünde açacağım!")]) };
    st.fanArt = [fa, ...(st.fanArt ?? [])].slice(0, 30);
    out.push(L("🎨 {0} senin bir çizimini gönderdi! Telefondaki Galeri'de.", [fa.hayran]));
  }
  // Seni sevmeyen yorumcu: profesyonel kariyerde ilk maçta ortaya çıkar
  if (pro && !st.yorumcu) st.yorumcu = { ad: pick(YORUMCU) };
  const y = st.yorumcu;
  if (pro && y && !y.baris && chance(0.7)) {
    out.push(
      won
        ? pick([L("🎙️ {0} canlı yayında: “Rakibi zayıftı, bir şey kanıtlamadı.”", [y.ad]), L("🎙️ {0}: “Şanslı bir gece. Gerçek bir rakiple görelim.”", [y.ad]), L("🎙️ {0} dişlerini sıktı: “Tamam, bu iyiydi. Ama yine de abartılıyor.”", [y.ad])])
        : pick([L("🎙️ {0} gülümseyerek: “Ben söylemiştim, bu seviyenin adamı değil.”", [y.ad]), L("🎙️ {0}: “Balon patladı.”", [y.ad])]),
    );
    if (won) pop(s, 1);
  }
  return out;
}

/* ---------------- Viral kutlama ---------------- */
export type Celebration = 'dans' | 'kafes' | 'saygi' | 'meydan';
export const CELEBRATIONS: { id: Celebration; ad: () => string; icon: string }[] = [
  { id: 'dans', ad: () => L("Kafeste dans et"), icon: 'music' },
  { id: 'kafes', ad: () => L("Kafesin üstüne tırman"), icon: 'stairs-up' },
  { id: 'saygi', ad: () => L("Rakibine saygı göster"), icon: 'hand-heart' },
  { id: 'meydan', ad: () => L("Kameraya dön, sıradakine meydan oku"), icon: 'bullhorn' },
];
/** Maç sonu kutlama: galibiyetten sonra bir kez seçilir. */
export const canCelebrate = (s: GameState) => s.gecmis[0]?.sonuc === 'G' && ex(s).kutlama !== s.gecmis.length;
export function celebrate(s: GameState, c: Celebration): string {
  if (!canCelebrate(s)) return '';
  const st = ex(s);
  st.kutlama = s.gecmis.length;
  const res = celebrateFx(s, c);
  st.kutlamaSonuc = res;
  return res;
}
function celebrateFx(s: GameState, c: Celebration): string {
  const f = followers(s);
  const arti = ex(s).viralArti === s.gecmis.length ? 0.3 : 0;
  const viral = chance((c === 'dans' ? 0.4 : c === 'meydan' ? 0.35 : c === 'kafes' ? 0.25 : 0.15) + arti);
  if (c === 'saygi') {
    pop(s, 2);
    if (s.hoca) s.hoca.bag = clamp(s.hoca.bag + 3, 0, 100);
    const n = addFollowers(s, Math.max(100, f * (viral ? 0.06 : 0.01)));
    return viral ? L("🤝 Rakibini kaldırıp kolunu kaldırdın. Görüntü dünyayı dolaştı: +{0} takipçi, popülerlik +2.", [n]) : L("🤝 Rakibine sarıldın. Salon ayakta alkışladı. Popülerlik +2.");
  }
  if (c === 'meydan') {
    addHype(s, 10, L("Maç sonu meydan okuma"));
    pop(s, -1);
    const n = addFollowers(s, Math.max(200, f * (viral ? 0.09 : 0.03)));
    return viral ? L("📢 Kameraya bağırdığın cümle viral oldu! +{0} takipçi. Herkes sıradaki maçını istiyor.", [n]) : L("📢 Sıradakine meydan okudun. +{0} takipçi, biraz da tepki (popülerlik -1).", [n]);
  }
  const n = addFollowers(s, Math.max(150, f * (viral ? 0.1 : 0.02)));
  if (c === 'kafes') pop(s, 2);
  return viral
    ? L("🔥 VİRAL! Kutlaman milyonlarca kez izlendi: +{0} takipçi.", [n])
    : c === 'dans'
      ? L("💃 Dansın salonu coşturdu. +{0} takipçi.", [n])
      : L("🧗 Kafesin üstünde kollarını açtın. +{0} takipçi, popülerlik +2.", [n]);
}
