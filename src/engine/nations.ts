// Ülkeler Kupası: yılda en fazla bir kez gelen 5'e 5 milli takım gecesi. Oyuncunun sıradaki profesyonel maçı
// gecenin ana maçıdır ve rakibi karşı ülkeden gelir; diğer dört maç takım arkadaşları arasında simüle edilir.
// Kupayı alan takım: ödül, popülerlik, takipçi ve hatıra; kaybeden: biraz popülerlik.
import { L, LOC } from '../i18n';
import { COUNTRIES, NAME_POOLS } from './data';
import { addFollowers } from './fame';
import { addMemento } from './memories';
import { chance, clamp, pick } from './rng';
import type { GameState, Opponent } from './types';

export interface NationsState {
  aktif?: boolean;
  /** Karşı ülkenin görünen adı */
  rakip?: string;
  son?: number;
  kupa?: number;
  /** Son gecenin özeti */
  gece?: { rakip: string; skor: [number, number]; maclar: { sik: string; biz: string; onlar: string; g: boolean }[] };
}

const SIKLETLER = [() => L("Sinek"), () => L("Hafif"), () => L("Orta"), () => L("Ağır")];
const money = (n: number) => '$' + Math.round(n).toLocaleString(LOC);
export const nationsOf = (s: GameState): NationsState => (s.uluslar ??= {});
const homeName = (s: GameState) => COUNTRIES[s.fighter.uyruk]?.ad ?? s.fighter.uyruk;

function rivalCountry(s: GameState) {
  const home = homeName(s);
  return pick(NAME_POOLS.map((p) => p.ulke).filter((u) => u !== home));
}
function nameFrom(ulke: string, kadin: boolean) {
  const p = NAME_POOLS.find((x) => x.ulke === ulke) ?? pick(NAME_POOLS);
  return `${pick(kadin ? p.kadin : p.ad)} ${pick(p.soyad)}`;
}

export const nationsInviteOk = (s: GameState) => (s.stage === 'buyuk' || s.stage === 'ufc') && s.populerlik >= 35 && !s.uluslar?.aktif && s.hafta - (s.uluslar?.son ?? -99) >= 52 && !s.efsane;

/** Kabul: sıradaki maç Ülkeler Kupası ana maçı olur. */
export function acceptNations(s: GameState, rakip?: string) {
  const n = nationsOf(s);
  n.aktif = true;
  n.rakip = rakip ?? rivalCountry(s);
  n.son = s.hafta;
}

/** Eşleştirmede: rakip karşı ülkeden, etiketli. */
export function nationsOpponent(s: GameState, o: Opponent) {
  const n = s.uluslar;
  if (!n?.aktif || !n.rakip) return;
  const [ad, soyad] = nameFrom(n.rakip, !!s.fighter.kadin).split(' ');
  o.ad = ad;
  o.soyad = soyad;
  o.uyruk = n.rakip;
  o.uluslar = true;
  o.etiket = L("🌍 ÜLKELER KUPASI");
  o.riskMetni = L("{0} – {1}, 5'e 5 milli takım gecesi. Senin maçın ana maç; bayrak senin omzunda.", [homeName(s), n.rakip]);
}

/** Maç sonu: diğer dört maç simüle edilir, kupa sonucu yazılır. */
export function nationsAfterFight(s: GameState, opp: Opponent, won: boolean, draw: boolean, purse: number): string[] {
  const n = s.uluslar;
  if (!opp.uluslar || !n?.aktif || !n.rakip) return [];
  n.aktif = false;
  const kadin = !!s.fighter.kadin;
  const home = homeName(s);
  // Takım arkadaşlarının şansı: senin popülerliğin takımın moralidir, galibiyetin ana maçtan gelen coşkudur.
  const p = clamp(0.47 + (s.populerlik - 50) / 500 + (won ? 0.05 : draw ? 0 : -0.04), 0.3, 0.68);
  const maclar = SIKLETLER.map((sik) => ({ sik: sik(), biz: nameFrom(home, kadin), onlar: nameFrom(n.rakip!, kadin), g: chance(p) }));
  const biz = maclar.filter((m) => m.g).length + (won ? 1 : 0);
  const onlar = 5 - biz - (draw ? 1 : 0);
  n.gece = { rakip: n.rakip, skor: [biz, onlar], maclar };
  const out = [L("🌍 ÜLKELER KUPASI · {0} {1} – {2} {3}", [home, biz, onlar, n.rakip])];
  maclar.forEach((m) => out.push(`   ${m.g ? '✅' : '❌'} ${m.sik}: ${m.biz} – ${m.onlar}`));
  if (biz > onlar) {
    const odul = Math.round((purse * 0.6) / 100) * 100;
    s.para += odul;
    s.populerlik = Math.min(100, s.populerlik + 4);
    addFollowers(s, Math.round(1500 + s.populerlik * 80));
    n.kupa = (n.kupa ?? 0) + 1;
    const muze = addMemento(s, { id: `uluslar_${s.hafta}`, tur: 'kupa', nadir: 'efsane', kat: 'muze', ad: L("Ülkeler Kupası ({0})", [n.rakip]), metin: L("{0} {1}-{2} {3}. Bayrağı omzunda taşıdın.", [home, biz, onlar, n.rakip]) });
    if (muze) out.push(muze);
    out.push(L("🏆 KUPA BİZİM! Takım primi {0}, popülerlik +4. Tribünde bayraklar dalgalanıyor.", [money(odul)]));
  } else {
    s.populerlik = Math.max(0, s.populerlik - 1);
    out.push(won ? L("Ana maçı kazandın ama kupa {0} ekibine gitti. Takım arkadaşların başını eğdi.", [n.rakip]) : L("Kupa {0} ekibine gitti. Gelecek yıl rövanş var.", [n.rakip]));
  }
  return out;
}

type Params = Record<string, string | number>;
export const NATIONS_EVENTS: Record<string, { kosul: (s: GameState) => boolean; agirlik: number; kur: (s: GameState) => { baslik: string; metin: string; secenekler: string[]; params: Params }; uygula: (s: GameState, i: number, p: Params) => string }> = {
  'ul:davet': {
    kosul: nationsInviteOk,
    agirlik: 4,
    kur: (s) => {
      const rakip = rivalCountry(s);
      return {
        baslik: L("🌍 Ülkeler Kupası daveti"),
        metin: L("Federasyon arıyor: {0} ile {1} arasında 5'e 5 milli takım gecesi düzenleniyor. Ana maç senin. Kazanan ülke kupayı ve takım primini alır.", [homeName(s), rakip]),
        secenekler: [L("Bayrağı omzuma alırım"), L("Bu yıl kendi kariyerime odaklanıyorum")],
        params: { rakip },
      };
    },
    uygula: (s, i, p) => {
      if (i === 1) {
        nationsOf(s).son = s.hafta;
        return L("Kibarca reddettin. Federasyon bir yıl sonra yeniden arayacak.");
      }
      acceptNations(s, String(p.rakip));
      return L("Kabul ettin! Sıradaki maçın {0} karşısında, milli takımın ana maçı.", [String(p.rakip)]);
    },
  },
};
