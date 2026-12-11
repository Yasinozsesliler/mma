// "Neden?" notları: kampta ve dövüş haftasında verilen kararların maça etkisi. Dövüş ekranında
// "Bu gece etkili olanlar" listesi ve raunt aralarında gösterilir; oyuncu kararlarının karşılığını görür.
import { tapeNotes } from './tape';
import { depthNotes } from './depth';
import { L } from '../i18n';
import { rareById } from './blackMarket';
import { hypeEffects } from './hypeFight';
import { fightReferee, REF_INFO } from './refProfile';
import { rivalState, STORY_KINDS, storyWatched } from './rivalStories';
import { RITUALS } from './ritual';
import { STAT_LABELS, type GameState } from './types';

export interface FightNote {
  ikon: string;
  metin: string;
  /** 1: lehine, -1: aleyhine, 0: bilgi */
  yon: 1 | -1 | 0;
}

export function fightNotes(s: GameState): FightNote[] {
  const k = s.pending.kamp;
  const out: FightNote[] = [];
  if (!k) return out;
  const ref = fightReferee(s);
  if (s.pending.rakip) out.push(...tapeNotes(s, s.pending.rakip));
  out.push(...depthNotes(s));
  if (ref) out.push({ ikon: REF_INFO[ref.stil].ikon, metin: L("Hakem {0}: {1}", [ref.ad, REF_INFO[ref.stil].ad()]), yon: 0 });
  for (const f of hypeEffects(s)) {
    const good = f.rakip ? f.v < 0 : f.v > 0;
    out.push({ ikon: 'fire', metin: `${f.ad} (${f.rakip ? L("rakip") + ' ' : ''}${STAT_LABELS[f.stat]} ${f.v > 0 ? '+' : ''}${f.v})`, yon: good ? 1 : -1 });
  }
  if (s.rituel) out.push({ ikon: RITUALS[s.rituel].ikon, metin: k.rituelBozuk ? L("Ritüel bozuldu: odak dağınık (IQ -1)") : L("Ritüel tamam: {0} (IQ +1)", [RITUALS[s.rituel].ad()]), yon: k.rituelBozuk ? -1 : 1 });
  if (k.anEtki?.el) out.push({ ikon: 'hand-back-right-off', metin: L("Sparda şişen el: yumruklar zayıf (vuruş -2)"), yon: -1 });
  if (k.anEtki?.uyku) out.push({ ikon: 'weather-night', metin: L("Kulüp gecesinin uykusuzluğu (hız -1)"), yon: -1 });
  if ((k.anEtki?.kesik ?? 0) > 0) out.push({ ikon: 'water', metin: L("Kampta açılan kaş tam kapanmadı: kesik riski yüksek"), yon: -1 });
  if ((k.kesikEk ?? 0) > 0) out.push({ ikon: 'thermometer-high', metin: L("Sauna baskısı: çene -1, kesik riski arttı"), yon: -1 });
  if (STORY_KINDS.every((t) => storyWatched(s, t))) out.push({ ikon: 'eye', metin: L("Rakibin story'lerini izledin: onu okuyorsun (IQ +1)"), yon: 1 });
  const st = rivalState(s);
  if (st && storyWatched(s, 'salon') && st.form !== 0) out.push({ ikon: 'dumbbell', metin: st.form > 0 ? L("Rakip formda geliyor (story'de gördün)") : L("Rakibin kondisyonu düşük (story'de gördün)"), yon: st.form > 0 ? -1 : 1 });
  if (st && storyWatched(s, 'tarti') && st.kilo < 0) out.push({ ikon: 'scale-bathroom', metin: L("Rakip kiloyu zor verdi: dayanıklılığı düşük"), yon: 1 });
  if ((k.klip ?? 0) > 1) out.push({ ikon: 'play-box-multiple', metin: L("Rakibin kliplerini izledin (IQ +{0})", [Math.min(2, (k.klip ?? 0) - 1)]), yon: 1 });
  if (k.gecePartisi) out.push({ ikon: 'party-popper', metin: L("Kamp ortasındaki parti gecesi (kondisyon -2)"), yon: -1 });
  if (k.kilitOkundu) out.push({ ikon: 'cellphone-message', metin: L("Soyunma odasında sevdiklerinin mesajları (çene +1)"), yon: 1 });
  for (const n of s.nadir ?? []) {
    const it = rareById(n.id);
    if (it?.stat && !n.sahte) out.push({ ikon: it.ikon, metin: L("{0} ({1} +1)", [it.ad(), STAT_LABELS[it.stat]]), yon: 1 });
  }
  if (k.rakipHaber?.id === 'degisim' && k.rakipHaber.karar === 0) out.push({ ikon: 'account-switch', metin: L("Son dakika rakip: plan eskisine göreydi (IQ -1)"), yon: -1 });
  return out;
}
