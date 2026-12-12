// Yeni özellikler için ekran görüntüsü kayıtları: /tmp/vsave/f-*.json (npx tsx scripts/feature-saves.ts)
import { readFileSync, writeFileSync } from 'node:fs';
import { campChoose } from '../src/engine/camp';
import { DEPTH_EVENTS } from '../src/engine/depth';
import { NATIONS_EVENTS } from '../src/engine/nations';
import { chooseTactic, nextRound, resolveCritical, resolveDecision } from '../src/engine/fight';
import { setSeed } from '../src/engine/rng';
import type { GameState, Tactic } from '../src/engine/types';

const load = (n: string) => JSON.parse(readFileSync(`/tmp/vsave/${n}.json`, 'utf8')) as GameState;
const save = (n: string, s: GameState) => writeFileSync(`/tmp/vsave/${n}.json`, JSON.stringify(s));

function toFight(seed: number, stop: (f: GameState) => boolean): GameState | null {
  setSeed(seed);
  const f = load('4-tarti');
  campChoose(f, 0);
  campChoose(f, 'saygili');
  campChoose(f, 'hazir');
  let g = 0;
  while (f.phase !== 'dovus' && g++ < 10) campChoose(f, 'basla');
  let fs = f.pending.dovus!;
  const deck: Tactic[] = ['baski', 'baski', 'kontra', 'takedown'];
  g = 0;
  while (fs.durum !== 'bitti' && g++ < 400) {
    f.pending.dovus = fs;
    if (stop(f)) return f;
    if (fs.durum === 'taktik') fs = chooseTactic(fs, deck[g % deck.length]);
    else if (fs.durum === 'kritik') fs = resolveCritical(fs, 0);
    else if (fs.durum === 'karar') fs = resolveDecision(fs, 0);
    else if (fs.durum === 'rauntSonu') fs = nextRound(fs);
    else break;
  }
  return null;
}
for (let sd = 1; sd < 300; sd++) {
  const f = toFight(sd, (x) => x.pending.dovus?.karar?.tip === 'son30');
  if (f) { f.pending.dovus!.salon = 84; save('f-son30', f); console.log('son30 seed', sd); break; }
}
for (let sd = 1; sd < 600; sd++) {
  const f = toFight(sd, (x) => x.pending.dovus?.durum === 'kritik' && !!x.pending.dovus?.gongYakin);
  if (f) { save('f-gong', f); console.log('gong seed', sd); break; }
}
const h = load('1-hub');
h.derin!.podcast = { bolum: 7, dinleyici: 18400, son: h.hafta - 6 };
h.uluslar = { kupa: 1 };
save('f-hub', h);
const pe = load('1-hub');
pe.derin!.podcast = { bolum: 7, dinleyici: 18400, son: pe.hafta - 6 };
pe.pending.olay = { id: 'dr:podcastBolum', ...DEPTH_EVENTS['dr:podcastBolum'].kur(pe) };
pe.phase = 'event';
save('f-podcast', pe);
const ne = load('1-hub');
ne.pending.olay = { id: 'ul:davet', ...NATIONS_EVENTS['ul:davet'].kur(ne) };
ne.phase = 'event';
save('f-ulus', ne);
// Mağaza görseli: 2. rauntta taktik seçimi, salon ayakta (metinler oyunun dilinde çizilir)
for (let sd = 1; sd < 200; sd++) {
  const f = toFight(sd, (x) => x.pending.dovus?.durum === 'taktik' && (x.pending.dovus?.raunt ?? 1) >= 2 && !x.pending.dovus?.karar);
  if (f) { f.pending.dovus!.salon = 86; f.pending.dovus!.log = []; save('f-taktik', f); console.log('taktik seed', sd); break; }
}
