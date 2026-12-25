import { nationsAfterFight, nationsOpponent } from './nations';
import { buzz, buzzAfterFight } from './buzz';
import { clausedPay, depthAfterFight, depthOnSign, depthPurse, hasClause, offerMultiplier, superFightOpponent } from './depth';
import { cardsAfterFight } from './modifiers';
import { extraAfterFight } from './extraEvents';
import { gymLeagueAfterFight } from './gymLeague';
import { L as tL, LOC } from '../i18n';
import { announcerLine, punchStats } from './boxingExtras';
import { BODIES, bodyById, boxChampionOptions, boxingActive, boxState, boxTitleLabel, boxUpdateRank, BOX_STAGE_LABELS, isBox } from './boxing';
import { maybeSportInvite } from './sportLeague';
import { noteStyle } from './scouting';
import { fatigue, fatigueAfterFight } from './fatigue';
import { dmAfterFight } from './dm';
import { ppvPayout } from './hype';
import { offerKind, offerMult } from './fightOffer';
import { mmAdd } from './matchmakerRel';
import { checkTurningPoint } from './turningPoint';
import { clearInterim } from './beltCrisis';
import { maybeUnderground } from './underground';
import { maybeBlackMarket } from './blackMarket';
import { newsTick } from './worldNews';
import { challengeCheck, challengeOnRetire, diffOf } from './challenges';
import { noteEvren } from './universe';
import { isAnadolu, legendCheck, legendHoldsUcc, legendInTkl, legendOffer, legendRivals } from './legendRun';
import { offerAppeal } from './appeal';
import { maybeCrossover } from './crossover';
import { signatureFinish } from './signature';
import { perkPointNote, perkWinPop } from './perks';
import { familyCosts } from './family';
import { merchSales } from './merch';
import { hometownAfter, maybeHometown } from './hometown';
import { needsTreatment } from './treatment';
import { assignCities, pickCity, visitCity } from './worldMap';
import { brainAfterFight } from './brain';
import { comebackAfter, isComebackFight } from './comeback';
import { farewellAfter, farewellDone, farewellOpponent, isFarewellFight } from './farewell';
import { fanClubAfterFight } from './fanClub';
import { announceUnlocks } from './onboarding';
import { continueKafesEvi, maybeKafesEviInvite } from './kafesEvi';
import { GP_PLAYER, gpAfterFight, gpCurrentOpponent, maybeGpInvite, withdrawGp } from './grandPrix';
import { maybePodcast } from './podcast';
import { addCard } from './cards';
import { addStat, advanceWeeks, currentOrg, fullName, statAverage } from './character';
import { nemesisAfterFight } from './nemesis';
import { boxRivalAfterFight } from './boxRivals';
import { dwcsReady, uccMilestones, unbeatenRun } from './uccRoad';
import { campCost, randomInjury, startCamp } from './camp';
import { ORGS, WEIGHT_CLASSES, WEIGHT_MODS } from './data';
import { methodLabel, topMoments } from './fight';
import { maybeEvent } from './events';
import { ensureHabits } from './habits';
import { recordsAfterFight } from './records';
import { identityAfterFight, identityRivalNews } from './identity';
import { ligAcik, ligAfterFight, ligBitisMetni, ligBitti } from './amateurLeague';
import { ensureDivision, syncDivision } from './division';
import { imposedOpponent, opponentChoices } from './matchmaking';
import { applyInterview, buildInterview, interviewTargets, type InterviewCtx } from './interview';
import { activeBelts, champLabel, checkAchievements, defendBelt, loseBelt, vacateOrg, winBelt } from './legacy';
import { fightPoints } from './progression';
import { istat } from './istat';
import { leadWeeks } from './calendar';
import { updateP4P } from './p4p';
import { addFollowers, fightFollowers, fmtDelta, fmtFollowers, followers } from './fame';
import { addTechXp, muscleMemory, techById } from './techniques';
import { banLabel, banned, banWeeksLeft, dopingFallout, dopingTest } from './doping';
import { paySponsors, refreshSponsorOffers } from './sponsors';
import { prAdjust } from './staff';
import { OWNER_EVENTS, ownerReaction, ownerRel } from './owners';
import { socialAfterFight, socialTick } from './social';
import { merchIncome, restMultiplier } from './shop';
import { chance, clamp, pick, rand, randInt, uid } from './rng';
import { performanceRace, settlePredictions } from './fightNight';
import { fightMementos, stampCity } from './memories';
import { worldTick } from './worldLife';
import { rutinAfterFight } from './body';
import { pressAfterFight } from './pressConf';
import { homelandTick } from './homeland';
import { bondAfterFight } from './coachBond';
import { storyRival } from './stories';
import { maybeTklSpecial, tklAfter, tklLeave, tklWelcome } from './tkl';
import { generateOpponent } from './opponents';
import { STAT_LABELS, type GameState, type Offer, type Opponent, type OrgId, type StatKey, type WeightClass } from './types';

const STAGE_BASE = {
  amator: tL("Aşama 1 · Amatör"),
  bolgesel: tL("Aşama 2 · Bölgesel"),
  buyuk: tL("Aşama 3 · Büyük Organizasyon"),
  ufc: tL("Aşama 5 · UCC"),
};
/** Aşama adları (Boks Modu'nda boks aşamaları) */
export const STAGE_LABELS: typeof STAGE_BASE = new Proxy(STAGE_BASE, {
  get: (t, k: string) => (boxingActive() && k in BOX_STAGE_LABELS ? BOX_STAGE_LABELS[k as keyof typeof STAGE_BASE]() : t[k as keyof typeof STAGE_BASE]),
});

const money = (n: number) => `$${Math.round(n).toLocaleString(LOC)}`;
export { money };

export function rankLabel(s: GameState) {
  const org = currentOrg(s);
  const boxT = boxTitleLabel(s);
  if (boxT) return boxT;
  if (s.sampiyon) return tL("🏆 {0} ŞAMPİYONU", [ORGS[org].kisa]);
  if (org === 'amator') return tL("Amatör ({0}-{1}-{2})", [s.amator.g, s.amator.m, s.amator.b]);
  if (s.rank == null) return tL("Sıralamasız");
  return `#${s.rank} ${WEIGHT_CLASSES[s.fighter.siklet].ad}`;
}

// ---------- Rakip seçimi ----------

export function findNextFight(s: GameState) {
  if (s.beyinUyari === 90) {
    s.haberler.unshift(tL("🩺 Lisansın askıda. Önce doktor raporu hakkında karar vermelisin."));
    return;
  }
  if (banned(s)) {
    s.haberler.unshift(tL("🚫 Men cezan sürüyor: {0} hafta kaldı.", [banWeeksLeft(s)]));
    return;
  }
  const org = ORGS[currentOrg(s)];
  // Organizasyon değiştiyse süren Grand Prix'den çekilmiş sayılır
  if (s.gp && !s.gp.bitti && s.gp.org !== currentOrg(s)) withdrawGp(s);
  const gpOpp = gpCurrentOpponent(s);
  // Boks: şampiyon zorunlu savunma, birleştirme maçı ya da isteğe bağlı savunma arasından seçer
  const boxCh = !gpOpp && s.sampiyon && isBox(s) && s.stage === 'ufc' ? boxChampionOptions(s, imposedOpponent(s)) : null;
  const sup = !gpOpp && s.sampiyon && !boxCh ? superFightOpponent(s, imposedOpponent(s)) : null;
  if (boxCh) {
    s.pending.secenekler = boxCh.list;
    s.pending.dayatma = boxCh.dayatma;
  } else if (sup) {
    s.pending.secenekler = [sup];
    s.pending.dayatma = true;
  } else if (gpOpp) {
    s.pending.secenekler = [gpOpp];
    s.pending.dayatma = true;
  } else if (org.rakipSecimi && !s.kisaHaber) {
    s.pending.secenekler = opponentChoices(s);
    s.pending.dayatma = false;
  } else {
    const o = imposedOpponent(s);
    if (s.kisaHaber) {
      o.etiket = tL("⏱️ KISA HABER");
      o.riskMetni = tL("Kamp süresi yok denecek kadar kısa, rakip hazır. Kazanırsan adını herkes öğrenir.");
    }
    s.pending.secenekler = [o];
    s.pending.dayatma = true;
  }
  if (!gpOpp) {
    maybeHometown(s, s.pending.secenekler);
    maybeTklSpecial(s, s.pending.secenekler);
  }
  // Hikâye maçı: bir hikâyenin kötü adamı rakip listesine girer (unvan maçının yerini almaz).
  const hr = !gpOpp ? storyRival(s) : null;
  if (hr) {
    const list = s.pending.secenekler;
    const slot = list.length > 1 ? 1 : 0;
    if (!list[slot].champion) {
      const o = generateOpponent(s, { zorluk: 0, rank: list[slot].rank, org: currentOrg(s) }, list);
      Object.assign(o, { id: hr.id, ad: hr.ad, soyad: hr.soyad, etiket: hr.etiket, riskMetni: hr.risk });
      list[slot] = o;
    }
  }
  // Rövanş hakkı (maç sonu, reklamla): seni bitiren rakip listenin başına gelir
  const rv = s.ek?.rovansRakip;
  if (rv && !gpOpp) {
    s.ek!.rovansRakip = undefined;
    const o = { ...rv, etiket: tL("🔁 RÖVANŞ"), riskMetni: tL("Seni bitiren rakip. Rövanş hakkını kullandın: intikam zamanı.") };
    s.pending.secenekler = [o, ...s.pending.secenekler.filter((x) => x.id !== o.id)].slice(0, Math.max(1, s.pending.secenekler.length));
  }
  if (isComebackFight(s)) s.pending.secenekler.forEach((o) => (o.etiket = tL("🔥 DÖNÜŞ MAÇI")));
  if (s.uluslar?.aktif && !gpOpp && !sup) s.pending.secenekler.forEach((o) => nationsOpponent(s, o));
  // İlan edilmiş veda maçı her şeyin yerine geçer: tek rakip, kariyerin son maçı.
  if (isFarewellFight(s)) {
    s.pending.secenekler = [farewellOpponent(s)];
    s.pending.dayatma = true;
  }
  // Boks: dünya şampiyonasındaki şampiyon rakiplerin kemer kuruluşu
  if (isBox(s) && s.stage === 'ufc') s.pending.secenekler.forEach((o) => o.champion && !o.kurum && (o.kurum = BODIES[Math.floor(Math.random() * BODIES.length)].id));
  assignCities(s, s.pending.secenekler, currentOrg(s));
  s.pending.secenekler.forEach((o) => (o.macHafta = leadWeeks(s, o, s.kisaHaber)));
  s.sonTeklif = s.pending.secenekler.map((o) => o.id);
  s.phase = 'rakipSecimi';
}

export function pickOpponent(s: GameState, idx: number) {
  s.pending.rakip = s.pending.secenekler![idx];
  if (s.pending.dayatma || offerKind(s, s.pending.rakip) === 'kisa') mmAdd(s, s.pending.dayatma ? 1 : 3);
  ensureHabits(s, s.pending.rakip);
  identityRivalNews(s, s.pending.rakip);
  s.pending.secenekler = undefined;
  s.reddedilen = 0;
  startCamp(s);
}

export function rejectImposed(s: GameState) {
  if (gpCurrentOpponent(s)) {
    withdrawGp(s);
    s.pending = {};
    findNextFight(s);
    return;
  }
  // Boks: zorunlu savunmayı reddeden şampiyonun kemerleri elinden alınır
  if (isBox(s) && s.sampiyon && s.pending.secenekler?.some((o) => o.zorunlu)) {
    const kemer = boxState(s).kemerler.map((k) => bodyById(k)?.kisa).join(' · ');
    boxState(s).kemerler = [];
    boxState(s).zorunluSayac = 0;
    loseBelt(s, currentOrg(s), s.fighter.siklet);
    s.sampiyon = false;
    s.rank = 1;
    s.haberler.unshift(tL("⚖️ Zorunlu savunmayı reddettin: {0} kemerleri elinden alındı. Sıralama #1.", [kemer]));
    s.pending = {};
    findNextFight(s);
    return;
  }
  s.reddedilen++;
  mmAdd(s, -8);
  s.populerlik = clamp(s.populerlik - 3, 0, 100);
  advanceWeeks(s, 3);
  if (s.reddedilen >= 3) {
    s.haberler.unshift(tL("📉 {0}, üç teklifi reddeden {1} ile yollarını ayırdı.", [ORGS[currentOrg(s)].kisa, fullName(s.fighter)]));
    s.reddedilen = 0;
    s.contract = null;
    s.pending = {};
    openOffers(s, 'serbest', tL("Organizasyon, teklifleri reddettiğin için kontratını feshetti. Artık serbest oyuncusun."));
    return;
  }
  s.haberler.unshift(tL("Organizasyonun teklifini reddettin. Matchmaker memnun değil. (Popülerlik -3)"));
  findNextFight(s);
}

// ---------- Dinlenme ----------

export const REST_WEEKS = [1, 2, 4, 8] as const;
const REST_BASE: Record<number, number> = { 1: 8, 2: 15, 4: 28, 8: 50 };

/** Dinlenmeden önce oyuncuya gösterilen önizleme. */
export function restPreview(s: GameState, weeks: number) {
  const gain = Math.round(REST_BASE[weeks] * restMultiplier(s));
  const maliyet = weeks * { amator: 0, bolgesel: 100, buyuk: 300, ufc: 500 }[s.stage];
  return {
    gain,
    yeniSaglik: clamp(s.saglik + gain, 0, 100),
    maliyet,
    iyilesen: s.sakatliklar.filter((i) => i.hafta <= weeks).map((i) => i.ad),
    kalan: s.sakatliklar.filter((i) => i.hafta > weeks).map((i) => tL("{0} ({1} hf daha)", [i.ad, i.hafta - weeks])),
  };
}

export function rest(s: GameState, weeks = 4) {
  const p = restPreview(s, weeks);
  const notes = advanceWeeks(s, weeks);
  socialTick(s, weeks);
  s.para -= p.maliyet;
  s.saglik = p.yeniSaglik;
  s.haberler.unshift(
    tL("🛌 {0} hafta dinlendin. Sağlık {1}/100.{2} {3}", [weeks, s.saglik, p.maliyet ? tL(" Yaşam masrafı {0}.", [money(p.maliyet)]) : '', notes.join(' ')]).trim(),
  );
}

// ---------- Dövüş sonrası ----------

export function finishFight(s: GameState) {
  const fs = s.pending.dovus!;
  const r = fs.sonuc!;
  const opp = s.pending.rakip!;
  const kamp = s.pending.kamp!;
  const org = currentOrg(s);
  const orgInfo = ORGS[org];
  const won = r.kazanan === 'p';
  const draw = r.kazanan === 'berabere';
  if (opp.evren === 'menajer' && !draw) noteEvren(tL("Kariyer: {0}, Menajer Modu'ndaki dövüşçün {1} ile karşılaştı ve {2}.", [`${s.fighter.ad} ${s.fighter.soyad}`, `${opp.ad} ${opp.soyad}`, won ? tL("kazandı") : tL("kaybetti")]), won);
  const finishMethod = r.yontem === 'KO' || r.yontem === 'TKO' || r.yontem === 'SUB';
  const lines: string[] = [];
  const pro = org !== 'amator';
  noteStyle(s, fs);
  s.sonMacHafta = s.hafta;
  clearInterim(s);

  lines.push(
    draw
      ? tL("⚖️ BERABERE: {0} vs {1}", [fs.pAd, opp.soyad])
      : won
        ? tL("🏆 GALİBİYET: {0} · {1}. raunt {2}", [methodLabel(r.yontem), r.raunt, r.sure])
        : tL("❌ MAĞLUBİYET: {0} · {1}. raunt {2}", [methodLabel(r.yontem), r.raunt, r.sure]),
  );

  // Rekor ve geçmiş
  // Doping testi: yakalanırsan galibiyet geçersiz (No Contest), ücret kesilir, men cezası.
  const banWeeks = dopingTest(s);
  const caught = banWeeks != null;
  if (caught && won) lines.push(tL("🚫 Galibiyet geçersiz sayıldı: NO CONTEST."));
  // Amatör ve profesyonel karneler ayrı tutulur; profesyonel kariyer 0-0 başlar.
  const karne = pro ? s.rekor : s.amator;
  if (caught && won) {
    // No Contest: karneye işlenmez
  } else if (won) {
    karne.g++;
    if (pro) {
      const pn = perkPointNote(s, karne.g - 1);
      if (pn) lines.push(pn);
    }
    if (r.yontem === 'KO' || r.yontem === 'TKO') karne.ko++;
    else if (r.yontem === 'SUB') karne.sub++;
    else karne.karar++;
  } else if (draw) karne.b++;
  else karne.m++;
  const sehir = opp.sehir ?? pickCity(s, opp, org);
  s.gecmis.unshift({
    rakip: `${opp.ad} ${opp.soyad}`,
    rakipId: opp.id,
    rakipLakap: opp.lakap,
    org,
    sonuc: won ? 'G' : draw ? 'B' : 'M',
    yontem: methodLabel(r.yontem),
    raunt: r.raunt,
    yas: s.fighter.yas,
    sehir,
  });
  lines.push(...visitCity(s, sehir));
  stampCity(s, sehir);
  offerAppeal(s, r.yontem, won && !caught, draw, `${opp.ad} ${opp.soyad}`, opp.id);
  if (won && !caught) {
    const kart = addCard(s, opp, org, methodLabel(r.yontem));
    if (kart) lines.push(kart);
  }
  lines.push(...gpAfterFight(s, opp, won && !caught));
  lines.push(...comebackAfter(s, won && !caught));
  lines.push(...farewellAfter(s, won && !caught, draw, methodLabel(r.yontem), `${opp.ad} ${opp.soyad}`));
  lines.push(...fanClubAfterFight(s, won && !caught, finishMethod, !won && !draw && (r.yontem === 'KO' || r.yontem === 'TKO'), !!opp.memleket));
  lines.push(...challengeCheck(s, won && !caught, !won && !draw && (r.yontem === 'KO' || r.yontem === 'TKO'), r.yontem));
  lines.push(...cardsAfterFight(s, !won && !draw));
  lines.push(...extraAfterFight(s, won && !caught, r.yontem, r.raunt));
  lines.push(...gymLeagueAfterFight(s, won && !caught, draw));
  lines.push(...depthAfterFight(s, fs, opp, won && !caught, draw, finishMethod));
  lines.push(...muscleMemory(s, r.teknik));
  // Bitiren hareket ustalık kazanır (maçı hangi teknikle bitirdiysen).
  let teknikNot: string | undefined;
  if (won && !caught && finishMethod && r.teknik) {
    teknikNot = addTechXp(s, r.teknik, 2);
    lines.push(tL("🎯 Bitiren hareket: {0} · {1}", [techById(r.teknik)?.ad, teknikNot]));
    lines.push(...signatureFinish(s, r.teknik));
  }
  const oldSeri = s.seri;
  s.seri = won ? Math.max(1, s.seri + 1) : draw ? 0 : Math.min(-1, s.seri - 1);

  // Para
  let kazanc = 0;
  if (pro && s.contract) {
    let purse = (s.contract.ucret * offerMult(s, opp) + (won && !caught ? s.contract.bonus : 0)) * diffOf(s).ucret;
    if (caught) {
      purse *= 0.7;
      lines.push(tL("🚫 Doping cezası: ücretin %30’u kesildi."));
    }
    if (kamp.ucretCeza) {
      purse *= 1 - kamp.ucretCeza;
      lines.push(tL("⚖️ Kilo cezası: ücretinin %{0}’si rakibe gitti.", [kamp.ucretCeza * 100]));
    }
    if (kamp.rakipCeza) purse += s.contract.ucret * 0.2;
    kazanc += purse;
    lines.push(tL("💵 Ücret: {0}{1}", [money(purse), won && s.contract.bonus ? tL(" (galibiyet bonusu dahil)") : '']));
    lines.push(...hometownAfter(s, opp, won && !caught, purse));
    lines.push(...tklAfter(s, opp, won && !caught, draw, purse));
    lines.push(...ppvPayout(s, opp, kamp.hype));
    lines.push(...depthPurse(s, opp, purse, won && !caught, fs.anaMac, kamp.hype ?? 50));
    lines.push(...nationsAfterFight(s, opp, won && !caught, draw, purse));
    lines.push(...merchSales(s, won && !caught));
    lines.push(...familyCosts(s));
  } else if (won) {
    kazanc += 200;
    lines.push(tL("💵 Yerel bir kasap dükkânı sana $200 ödül verdi. Başlangıç böyle olur."));
  }
  const bonus = orgInfo.performansBonusu;
  let bonusSay = 0;
  // Gecenin Performansı: kartın en iyi diğer bitirişiyle yarış (fightNight.ts); gece kurulmadıysa eski şans.
  const yaris = s.pending.gece ? performanceRace(s) : won && finishMethod && chance(r.raunt === 1 ? 0.5 : 0.35);
  const tahminPara = settlePredictions(s);
  const ts = s.pending.gece?.tahminSonuc;
  if (ts) {
    kazanc += tahminPara;
    lines.push(ts.kahin ? tL("🔮 KÂHİN! Kartın {0} maçını da bildin: +{1}", [ts.toplam, money(tahminPara)]) : tL("🔮 Tahminlerin: {0}/{1} doğru{2}", [ts.dogru, ts.toplam, tahminPara ? ` · +${money(tahminPara)}` : '']));
  }
  if (bonus && won && finishMethod && yaris) {
    kazanc += bonus;
    bonusSay++;
    lines.push(tL("⭐ GECENİN PERFORMANSI! +{0}", [money(bonus)]));
  }
  if (bonus && fs.pHasar > 30 && fs.oHasar > 30 && (r.raunt >= 3 || !finishMethod) && chance(0.5)) {
    kazanc += bonus;
    bonusSay++;
    lines.push(tL("🔥 GECENİN DÖVÜŞÜ! Seyirci ayakta alkışladı. +{0}", [money(bonus)]));
  }
  const sp = paySponsors(s, won && !caught, finishMethod);
  kazanc += sp.toplam;
  lines.push(...sp.satirlar);
  if (kazanc > 0 && s.takim.menajer) {
    const pay = kazanc * s.takim.menajerPay;
    kazanc -= pay;
    lines.push(tL("🤝 Menajer payı ({0}): -{1}", [s.takim.menajer, money(pay)]));
  }
  const sponsor = Math.round(s.populerlik * s.populerlik * { amator: 0, bolgesel: 0.3, buyuk: 1, ufc: 12 }[s.stage]);
  if (sponsor > 0) {
    kazanc += sponsor;
    lines.push(tL("🤝 Sponsor gelirleri{0}: +{1}", [s.stage === 'ufc' ? tL(" (UCC vitrini)") : '', money(sponsor)]));
  }
  const merch = pro ? Math.round(merchIncome(s)) : 0;
  if (merch > 0) {
    kazanc += merch;
    lines.push(tL("👕 Merch ve işletme gelirleri: +{0}", [money(merch)]));
  }
  s.para += kazanc;
  const yEk = fatigueAfterFight(s, r.raunt, fs.pHasar);
  if (fatigue(s) >= 45) lines.push(tL("🥱 Yorgunluk +{0} ({1}/100). Dinlen ya da toparlan, yoksa sonraki kampta gelişimin düşer.", [yEk, fatigue(s)]));

  // Popülerlik
  const exposure = { amator: 0.6, bolgesel: 1, buyuk: 1.3, ufc: 1.6 }[s.stage];
  let pop = draw ? 1 : won ? 3 + (finishMethod ? 3 : 0) + (opp.zorluk === 1 ? 2 : 0) : -3 - (s.trashTalk ? 3 : 0);
  pop += bonusSay * 2;
  if (won && opp.champion) pop += 10;
  if (won && opp.rivalry >= 2) pop += 3;
  pop += (fs.sov ?? 0) * (won ? 2 : -1);
  if (won && fs.mods.kimlik === 'sovmen') pop += 1;
  pop = prAdjust(s, Math.round(pop * exposure)) + (won ? perkWinPop(s) : 0);
  s.populerlik = clamp(s.populerlik + pop, 0, 100);
  lines.push(tL("🔥 Popülerlik {0}{1} → {2}/100", [pop >= 0 ? '+' : '', pop, s.populerlik]));
  const tDelta = caught
    ? addFollowers(s, -followers(s) * 0.08)
    : fightFollowers(s, { won, draw, finish: finishMethod, bonus: bonusSay, title: won && opp.champion, koLoss: !won && !draw && (r.yontem === 'KO' || r.yontem === 'TKO'), trash: s.trashTalk });
  lines.push(tL("📲 Takipçi {0} → {1}", [fmtDelta(tDelta), fmtFollowers(followers(s))]));
  if (s.stage !== 'amator' && !s.efsane) {
    const sesD = buzzAfterFight(s, { won, draw, finish: finishMethod, title: won && opp.champion, koLoss: !won && !draw && (r.yontem === 'KO' || r.yontem === 'TKO') });
    lines.push(tL("📣 Gündem {0}{1} → {2}/100", [sesD >= 0 ? '+' : '', sesD, buzz(s)]));
  }
  if (!won && s.trashTalk) lines.push(tL("Trash talk yaptıktan sonra kaybetmek… sosyal medya acımasız."));
  const trashOnce = s.trashTalk;
  s.trashTalk = false;

  // Sağlık ve sakatlık
  const hasar = Math.round(fs.pHasar * 0.35 + (!won && (r.yontem === 'KO' || r.yontem === 'TKO') ? 15 : 0));
  s.saglik = clamp(s.saglik - hasar, 5, 100);
  lines.push(...brainAfterFight(s, fs, !won && !draw && (r.yontem === 'KO' || r.yontem === 'TKO')));
  lines.push(hasar ? tL("🩹 Sağlık -{0} → {1}/100", [hasar, s.saglik]) : tL("🩹 Temiz çıktın, sağlık {0}/100", [s.saglik]));
  if (r.sakatlik) {
    const inj = { ad: tL("Kol bağları koptu"), stat: 'yer' as const, ceza: 12, hafta: 12 };
    s.sakatliklar.push(inj);
    s.tedavi = { ...inj };
    lines.push(tL("🦴 {0}: {1} hafta sürecek. Tap atmamanın bedeli.", [inj.ad, inj.hafta]));
  } else if (chance(fs.pHasar / 260)) {
    const inj = randomInjury(3, 7);
    s.sakatliklar.push(inj);
    if (needsTreatment(inj)) s.tedavi = { ...inj };
    lines.push(tL("🩹 Dövüşten {0} ile çıktın ({1} hafta).", [inj.ad, inj.hafta]));
    // Kabus: bazı sakatlıklar iyileşse de iz bırakır
    if (diffOf(s).kalici && chance(0.4)) {
      addStat(s.fighter.stats, inj.stat, -1);
      lines.push(tL("💀 Kabus: {0} kalıcı iz bıraktı. {1} -1.", [inj.ad, STAT_LABELS[inj.stat]]));
    }
  }
  if (!won && r.yontem === 'KO') {
    const iz = diffOf(s).kalici ? 2 : 1;
    addStat(s.fighter.stats, 'cene', -iz);
    lines.push(iz > 1 ? tL("Nakavt olmak çenende derin iz bıraktı. Çene -{0}.", [iz]) : tL("Nakavt olmak çenende iz bıraktı. Çene -1."));
  }

  // Tecrübe
  const iq = addStat(s.fighter.stats, 'iq', 1);
  if (iq) lines.push(tL("🧠 Kafes tecrübesi: IQ +{0}", [iq]));
  const puan = fightPoints({ won, draw, finish: finishMethod, bonus: bonusSay, title: won && opp.champion });
  s.puan += puan;
  lines.push(tL("⭐ +{0} gelişim puanı (toplam {1})", [puan, s.puan]));

  // Sıralama
  const wasChampion = s.sampiyon;
  const rankNote = caught ? null : updateRank(s, opp, won, draw);
  if (rankNote) lines.push(rankNote);
  // Boks: ring spikerinin anonsu ve yumruk istatistiği
  if (isBox(s)) {
    const anons = announcerLine(s, won && !caught, !wasChampion && s.sampiyon, wasChampion && s.sampiyon && won);
    if (anons) lines.push(anons);
    lines.push(...punchStats(fs));
  }
  if (!caught) lines.push(...ligAfterFight(s, opp, won, draw, finishMethod));
  if (!caught) lines.push(...recordsAfterFight(s, org, won, r.yontem));
  if (!caught) lines.push(...identityAfterFight(s, fs, won, r.yontem));
  const divNotes = syncDivision(s, opp, won, draw, won && opp.champion, wasChampion && !won && !draw);
  if (org === 'ufc') {
    const p4pNote = updateP4P(s);
    if (p4pNote) {
      lines.push(p4pNote);
      s.haberler.unshift(p4pNote);
    }
  }
  divNotes.forEach((n) => s.haberler.unshift(n));
  if (!caught) lines.push(...uccMilestones(s));
  socialAfterFight(s, opp, won, draw, methodLabel(r.yontem), divNotes);
  dmAfterFight(s, { o: opp, won, draw, finish: finishMethod, title: won && opp.champion });
  if (s.seri >= 3) lines.push(tL("🔥 {0} maçlık galibiyet serisi!", [s.seri]));
  if (s.seri <= -2 && oldSeri <= -1) lines.push(tL("📉 {0} maçlık mağlubiyet serisi. Baskı artıyor.", [-s.seri]));

  // Kontrat
  if (s.contract) {
    s.contract.kalan--;
    lines.push(tL("📜 Kontratta {0} dövüş kaldı.", [s.contract.kalan]));
  }

  if (!caught) lines.push(...nemesisAfterFight(s, opp, won, draw, fs.unvanMaci), ...boxRivalAfterFight(s, opp, won, draw));
  updateRival(s, opp, won, draw, r.yontem === 'SD' || finishMethod);
  if (!caught) {
    const st = istat(s);
    if (pro && !st.sikletler.includes(s.fighter.siklet)) st.sikletler.push(s.fighter.siklet);
    if (pro && (opp.champion || wasChampion)) st.unvanMaci++;
    if (pro && won) {
      st.enIyiSeri = Math.max(st.enIyiSeri, s.seri);
      if (s.rekor.m === 0) st.yenilmezZirve = Math.max(st.yenilmezZirve ?? 0, s.rekor.g);
      st.bonus += bonusSay;
      if (finishMethod && r.raunt === 1) st.r1++;
      if (finishMethod && r.raunt === fs.maxRaunt) st.sonNefes++;
      if (!finishMethod && fs.maxRaunt === 5) st.maraton++;
      if (fs.pHasar < 8) st.temiz++;
      if (fs.pKnockdown > 0) st.kdKalk++;
      if (opp.zorluk === 1) st.surpriz++;
      if (opp.champion) st.sampiyonYen++;
      if (opp.sonSonuc === 'M') st.rovans = (st.rovans ?? 0) + 1;
      if (fs.rauntFarklari.length > 1 && fs.rauntFarklari.slice(0, -1).filter((d) => d < 0).length >= Math.ceil((fs.rauntFarklari.length - 1) / 2)) st.donus++;
      st.bitirisSeri = finishMethod ? st.bitirisSeri + 1 : 0;
      st.enIyiBitirisSeri = Math.max(st.enIyiBitirisSeri, st.bitirisSeri);
    } else if (pro) st.bitirisSeri = 0;
    if (r.sakatlik) st.inat++;
  }
  checkAchievements(s).forEach((a) => lines.push(tL("⭐ Yeni başarım: {0}", [a])));
  if (caught) lines.push(...dopingFallout(s, banWeeks!));
  maybePodcast(s);
  maybeGpInvite(s);
  // Boks Modu'nda MMA'ya özgü davetler (boks süper maçı, dövüş sporları ligi) yok
  if (!isBox(s)) {
    maybeCrossover(s);
    maybeSportInvite(s);
  }
  const teklif = refreshSponsorOffers(s, won && !caught);
  if (teklif) lines.push(teklif);
  // Toparlanma: maçtan sonra kısa bir ara. Sıradaki maçın tarihi teklifte belirlenir (toplam ~60-90 gün).
  let ara = 2;
  if (!won && (r.yontem === 'KO' || r.yontem === 'TKO')) {
    ara += 4;
    lines.push(tL("🩺 Nakavt sonrası zorunlu sağlık ertelemesi: +4 hafta kafese çıkamazsın."));
  }
  lines.push(tL("📅 Toparlanma: {0} hafta. Sıradaki maçın tarihi teklifle birlikte belirlenecek.", [ara]));
  advanceWeeks(s, ara);

  s.haberler.unshift(
    tL("{0} {1}: {2} {3}: {4} {5} · {6} (R{7})", [won ? '✅' : draw ? '➖' : '❌', orgInfo.kisa, fullName(s.fighter), won ? tL('yendi') : draw ? tL("berabere kaldı") : tL('kaybetti'), opp.ad, opp.soyad, methodLabel(r.yontem), r.raunt]),
  );

  const ctx: InterviewCtx = {
    won,
    draw,
    yontem: r.yontem,
    raunt: r.raunt,
    maxRaunt: fs.maxRaunt,
    org,
    oppId: opp.id,
    opp: opp.soyad,
    unvanKazandi: won && opp.champion,
    unvanSavundu: won && wasChampion,
    rovansKazandi: opp.sonSonuc === 'M',
    trashOnce,
    sakatDovustu: !!kamp.sakatlik,
    bonus: orgInfo.performansBonusu,
    pKd: fs.pKnockdown,
    oKd: fs.oKnockdown,
    geriDonus: won && fs.rauntFarklari.slice(0, -1).filter((d) => d < 0).length >= Math.ceil((fs.rauntFarklari.length - 1) / 2) && fs.rauntFarklari.length > 1,
    surpriz: statAverage(opp.stats) - statAverage(s.fighter.stats) >= 5,
    ilkPro: pro && won && s.rekor.g === 1,
    orgIlk: s.gecmis.filter((h) => h.org === org).length === 1,
    kiloKacirdi: kamp.ucretCeza > 0,
    kisilik: opp.kisilik,
    uyruk: opp.uyruk,
    seri: s.seri,
    savas: fs.pHasar > 45 && fs.oHasar > 45,
    cift: s.kutlama?.tur === 'cift',
    ...interviewTargets(s, won),
  };
  const roportaj = buildInterview(s, ctx);
  // Müze hatıraları: büyük anlardan kalan eşyalar
  lines.push(
    ...fightMementos(s, {
      won: won && !caught,
      yontem: r.yontem,
      rakip: `${opp.ad} ${opp.soyad}`,
      org,
      pro,
      bonus: bonusSay,
      geriDonus: !!ctx.geriDonus,
      surpriz: !!ctx.surpriz,
      savas: !!ctx.savas,
      ezeli: s.ezeli?.id === opp.id,
      hikaye: opp.id.startsWith('hikaye-'),
      unvan: won && opp.champion,
      savunma: won && wasChampion ? ((s.kemerler ?? []).find((b) => b.aktif && b.org === org)?.savunma ?? 0) : 0,
    }),
  );
  lines.push(...worldTick(s, opp.id));
  lines.push(...rutinAfterFight(s));
  lines.push(...pressAfterFight(s, won && !caught, r.yontem, r.raunt));
  lines.push(...homelandTick(s));
  bondAfterFight(s, { won, finish: finishMethod, koLoss: !won && !draw && (r.yontem === 'KO' || r.yontem === 'TKO'), planUyum: !!kamp.planUyum });
  // Efsane Yolu: kemerler ve rekor işlendikten sonra bölüm kontrolü
  lines.push(...legendCheck(s, { won: won && !caught, yontem: r.yontem, raunt: r.raunt, org, unvan: !!fs.unvanMaci || opp.champion || wasChampion, rakip: `${opp.ad} ${opp.soyad}` }));
  const karneSon = pro ? s.rekor : s.amator;
  s.pending.sonrasi = {
    satirlar: lines,
    kazandi: won,
    berabere: draw,
    ozet: {
      yontem: methodLabel(r.yontem),
      kod: r.yontem,
      raunt: r.raunt,
      sure: r.sure,
      kartlar: r.kartlar,
      org,
      rakip: `${opp.ad} ${opp.soyad}`,
      rakipLakap: opp.lakap,
      rakipUyruk: opp.uyruk,
      rakipRekor: `${opp.rekor.g}-${opp.rekor.m}-${opp.rekor.b}`,
      anlar: topMoments(fs),
      rekor: `${karneSon.g}-${karneSon.m}-${karneSon.b}`,
      amator: !pro,
      kazanc: Math.round(kazanc),
      populerlik: s.populerlik,
      popDelta: pop,
      puan,
      saglik: s.saglik,
      hasar,
      bonus: bonusSay,
      nc: caught && won,
      unvan: won && (opp.champion || wasChampion) && !caught,
      teknik: won && finishMethod && r.teknik ? techById(r.teknik)?.ad : undefined,
      teknikNot,
      takipci: followers(s),
      takipciDelta: tDelta,
    },
    roportajSecenekleri: roportaj.map((x) => x.text),
    roportaj,
    ctx,
  };
  s.phase = 'dovusSonrasi';
}

function updateRank(s: GameState, opp: Opponent, won: boolean, draw: boolean): string | null {
  const org = currentOrg(s);
  const L = ORGS[org].merdiven;
  if (!L || draw) return null;
  const before = s.rank;
  const strict = ORGS[org].stage === 'ufc' && s.zorluk !== 'kolay' && !s.efsane && !s.meydan;
  if (opp.champion || !won) s.eleme = false;
  const boxNote = boxUpdateRank(s, opp, won, draw);
  if (boxNote !== undefined) return boxNote;
  if (opp.champion && won) {
    s.sampiyon = true;
    s.rank = null;
    s.savunma = 0;
    const kurum = isBox(s) && s.stage === 'ufc' ? bodyById(boxState(s).kemerler[0]) : undefined;
    const title = kurum ? tL("{0} ({1}) {2} Sıklet Dünya Şampiyonu", [kurum.ad(), kurum.kisa, WEIGHT_CLASSES[s.fighter.siklet].ad]) : tL("{0} {1} Sıklet Şampiyonu", [ORGS[org].ad, WEIGHT_CLASSES[s.fighter.siklet].ad]);
    const sayi = winBelt(s, org, s.fighter.siklet);
    s.unvanlar.push(title);
    if (sayi >= 2) {
      const lbl = champLabel(sayi);
      const bonus = sayi >= 3 ? 15 : 10;
      s.populerlik = clamp(s.populerlik + bonus, 0, 100);
      s.haberler.unshift(tL("🏆🏆 TARİH YAZILDI! {0} artık {1} {2} ({3})!", [fullName(s.fighter), ORGS[org].kisa, lbl.tr, lbl.en]));
      return tL("🏆🏆 {0}! {1}! (Popülerlik +{2})", [lbl.en, title, bonus]);
    }
    s.haberler.unshift(tL("🏆🏆 YENİ ŞAMPİYON! {0} artık {1}!", [fullName(s.fighter), title]));
    return tL("🏆 KEMER SENİN! {0}!", [title]);
  }
  if (s.sampiyon) {
    if (won) {
      s.savunma++;
      defendBelt(s, org, s.fighter.siklet);
      return tL("🏆 Kemer savunması başarılı! ({0}. savunma)", [s.savunma]);
    }
    loseBelt(s, org, s.fighter.siklet);
    s.sampiyon = false;
    s.kemerKaybi = s.hafta;
    s.rank = randInt(1, 2);
    return tL("💔 Kemeri kaybettin. Yeni sıralaman #{0}.", [s.rank]);
  }
  if (won && opp.eleme) {
    s.rank = 1;
    s.eleme = true;
    return tL("🥊 Eleme maçını kazandın! Sıradaki maçın kemer maçı. Sıralama: #1");
  }
  if (won) {
    if (opp.rank != null) {
      const cur = s.rank ?? 99;
      // UCC'de sıralamada bir maçta en fazla 3 basamak yükselinir
      s.rank = opp.rank < cur ? (strict ? Math.max(opp.rank, Math.min(cur, L + 1) - 3) : opp.rank) : Math.max(1, cur - 1);
    } else if (s.rank == null) {
      if (s.seri >= 2 || chance(0.4)) s.rank = L - randInt(0, 2);
    } else {
      s.rank = Math.max(1, s.rank - 1);
    }
  } else if (s.rank != null) {
    s.rank += opp.rank == null || opp.rank > s.rank ? randInt(2, 4) : 1;
    if (s.rank > L) s.rank = null;
  }
  if (before === s.rank) return null;
  if (s.rank == null) return tL("📉 Sıralamadan düştün.");
  if (before == null) return tL("📈 Sıralamaya girdin: #{0}!", [s.rank]);
  return s.rank < before ? tL("📈 Sıralama: #{0} → #{1}", [before, s.rank]) : tL("📉 Sıralama: #{0} → #{1}", [before, s.rank]);
}

function updateRival(s: GameState, opp: Opponent, won: boolean, draw: boolean, dramatic: boolean) {
  const existing = s.rakipler.find((r) => r.id === opp.id);
  const notable = !won || draw || dramatic || opp.rivalry > 0 || opp.champion;
  if (!existing && !notable) return;
  const r: Opponent = existing ?? { ...opp };
  r.stats = opp.stats;
  r.karsilasma++;
  r.sonDovus = s.gecmis.length;
  r.stage = s.stage;
  r.sonSonuc = won ? 'G' : draw ? 'B' : 'M';
  r.rivalry = Math.max(r.rivalry, opp.rivalry) + (won ? 1 : 2);
  if (won) r.rekor.m++;
  else if (draw) r.rekor.b++;
  else r.rekor.g++;
  if (won && r.champion) r.champion = false;
  r.etiket = undefined;
  if (!existing) s.rakipler.push(r);
  s.rakipler.sort((a, b) => b.rivalry - a.rivalry);
  s.rakipler = s.rakipler.slice(0, 8);
}

export function interview(s: GameState, idx: number) {
  const ps = s.pending.sonrasi!;
  const sec = ps.roportaj?.[idx];
  if (!sec || !ps.ctx) return;
  ps.roportajSonucu = `“${sec.text}”\n\n${applyInterview(s, sec.id, ps.ctx)}`;
}

/** Röportajdan sonra kariyer ilerlemesini kontrol eder. */
export function afterPostFight(s: GameState) {
  announceUnlocks(s);
  const dwcsIkna = !!s.pending.sonrasi?.dwcsIkna;
  const org = currentOrg(s);
  const won = !!s.pending.sonrasi?.kazandi;
  const finishMethod = ['KO', 'TKO', 'SUB'].includes(s.pending.dovus?.sonuc?.yontem ?? '');
  s.pending = {};
  s.phase = 'hub';
  checkTurningPoint(s, won);
  maybeUnderground(s);
  maybeBlackMarket(s);
  newsTick(s);

  if (s.fighter.yas >= 45 || s.meydanBitti || farewellDone(s)) {
    challengeOnRetire(s);
    s.phase = 'emeklilik';
    return;
  }
  // Efsane Yolu: senaryolu UCC kapısı (Challenger Series beklenmeden)
  legendCheck(s);
  const efsaneTeklif = legendOffer(s, won);
  if (efsaneTeklif) {
    openOffers(s, 'ufcGiris', efsaneTeklif);
    return;
  }
  if (org === 'amator') {
    const gp = s.gp;
    if (gp?.yukselis && !gp.bitti) {
      // Yükseliş Grand Prix'i sürüyor: turnuva bitmeden profesyonel teklif açılmaz
    } else if (gp?.yukselis && !gp.teklifVerildi && (gp.sampiyon === GP_PLAYER || gp.elendiTur === 2)) {
      gp.teklifVerildi = true;
      openOffers(
        s,
        'profesyonel',
        gp.sampiyon === GP_PLAYER
          ? tL("🏆 Yükseliş Grand Prix'ini kazandın! Organizasyonlar sıraya girdi: profesyonel kapı ardına kadar açık.")
          : tL("🥈 Finalde kaybettin ama herkes seni izledi. Profesyonel organizasyonlar seni kadrosunda istiyor!"),
      );
      return;
    } else if (ligAcik(s)) {
      if (ligBitti(s)) {
        openOffers(s, 'profesyonel', ligBitisMetni(s));
        return;
      }
    } else if (s.amator.g >= 3 && s.amator.g > s.amator.m) {
      openOffers(s, 'profesyonel', tL("Amatörde adın duyuldu. İki bölgesel organizasyon seni profesyonel kadrosuna istiyor!"));
      return;
    }
  } else if (org === 'dwcs') {
    s.contract = null;
    if (won && chance(finishMethod ? 0.85 : dwcsIkna ? 0.7 : 0.55)) {
      s.dwcsSoz = undefined;
      openOffers(s, 'ufcGiris', tL("🎟️ Dean Wyatt ayağa kalktı: \"{0}, UCC’ye hoş geldin!\"", [s.fighter.soyad]));
    } else {
      openOffers(
        s,
        'serbest',
        won ? tL("Kazandın ama Dean tam ikna olmadı: \"Bir galibiyet daha getir, kapı açık.\" Bir sonraki galibiyetin UCC kontratını getirecek.") : tL("DWCS kötü geçti. UCC kapısı şimdilik kapandı."),
      );
      if (won) s.dwcsSoz = true;
    }
    return;
  } else if (s.gp && !s.gp.bitti) {
    // Süren Grand Prix: turnuva bitene kadar teklif, zam, fesih ya da davet gelmez; kontrat turnuva boyunca uzar
    if (s.contract && s.contract.kalan <= 0) s.contract.kalan = 1;
  } else {
    const cut =
      ((org === 'ufc' && s.seri <= -2 && s.rank == null && !s.sampiyon) || (s.seri <= -3 && !s.sampiyon)) && ownerRel(s) < 25;
    if (cut) {
      s.haberler.unshift(tL("✂️ {0}, {1} ile kontratını feshetti.", [ORGS[org].kisa, fullName(s.fighter)]));
      s.contract = null;
      openOffers(s, 'kovuldu', tL("📉 {0} seni kadrodan çıkardı. Kariyer bitmedi, ama yeniden inşa etmen lazım.", [ORGS[org].ad]));
      return;
    }
    // UCC'de sıralama basamağı yükselince maaş yeniden düzenlenir.
    if (org === 'ufc' && s.contract && s.contract.kalan > 0 && ufcTier(s) > (s.ufcKademe ?? 0)) {
      s.ufcKademe = ufcTier(s);
      openOffers(s, 'ufcZam', tL("📈 Artık bir “{0}” dövüşçüsüsün. UCC maaşını yeniden düzenlemek istiyor.", [UFC_TIERS[s.ufcKademe].ad]));
      return;
    }
    if (s.contract && s.contract.kalan <= 0) {
      openOffers(s, 'yenileme', tL("📜 {0} kontratın bitti. Menajerinin telefonu susmuyor.", [ORGS[org].ad]));
      return;
    }
    // Bölgeselde yenilmez seri: büyük organizasyonlar kontratı beklemeden kapıya gelir (4 maçta bir en fazla).
    if (s.stage === 'bolgesel' && won && s.seri >= 5 && s.contract && s.contract.kalan > 0 && s.gecmis.length - (s.erkenTeklif ?? -99) >= 4) {
      s.erkenTeklif = s.gecmis.length;
      openOffers(s, 'yenileme', tL("📞 {0} maçtır yenilmiyorsun. Büyük organizasyonlar kontratını satın almaya hazır!", [s.seri]));
      return;
    }
    // DWCS'de söz verildiyse büyük organizasyondaki ilk galibiyet UCC kapısını açar.
    if (s.stage === 'buyuk' && won && s.dwcsSoz && !legendHoldsUcc(s)) {
      s.dwcsSoz = undefined;
      openOffers(s, 'ufcGiris', tL("🎟️ Dean Wyatt sözünü tuttu: \"{0}, istediğim galibiyeti getirdin. UCC’ye hoş geldin!\"", [s.fighter.soyad]));
      return;
    }
    // Dean Wyatt iyi bir galibiyetten sonra arayabilir (kontrat ortasında da); yenilmez seride kesin arar.
    if (s.stage === 'buyuk' && won && dwcsReady(s) && s.contract && !legendHoldsUcc(s) && (unbeatenRun(s) || chance(0.55)) && s.gecmis.length - (s.erkenTeklif ?? -99) >= 3) {
      s.erkenTeklif = s.gecmis.length;
      openOffers(s, 'dwcsDavet', tL("📞 Telefon çaldı. Arayan: Dean Wyatt. “Seni izliyorum evlat. Challenger Series’e gel, kendini göster.”"));
      return;
    }
  }
  // Patron tepkisi: büyük galibiyetten sonra tebrik, mağlubiyet serisinde uyarı.
  const pe = ownerReaction(s, won, finishMethod);
  if (pe) {
    s.pending.olay = { id: pe, ...OWNER_EVENTS[pe].kur(s) };
    s.phase = 'event';
    return;
  }
  if (!isBox(s)) maybeKafesEviInvite(s);
  maybeEvent(s);
}


/** Kafes Evi sonuç ekranından devam: şampiyona büyük organizasyon teklifleri, amatör finaliste profesyonel teklif. */
export function nextKafesEvi(s: GameState) {
  const sonuc = s.kafesEvi?.sonuc;
  if (continueKafesEvi(s) !== 'bitti') return;
  if (sonuc === 'sampiyon') openOffers(s, 'kafesEvi', tL("🏆 Kafes Evi şampiyonluğu bütün kapıları açtı. Büyük organizasyonlar seni kadrosunda istiyor!"));
  else if (sonuc === 'final' && s.stage === 'amator') openOffers(s, 'profesyonel', tL("📺 Finale kadar gittin ve herkes seni tanıdı. Profesyonel teklifler geldi!"));
}

// ---------- Teklifler ----------

type OfferKind = 'profesyonel' | 'yenileme' | 'serbest' | 'kovuldu' | 'ufcGiris' | 'dwcsDavet' | 'ufcZam' | 'kafesEvi';

/** UCC maaş basamakları: sıralamada yükseldikçe maaş katlanır. */
export const UFC_TIERS = [
  { ad: tL("Sıralamasız"), carpan: 1 },
  { ad: tL("İlk 15"), carpan: 1.6 },
  { ad: tL("İlk 10"), carpan: 2.4 },
  { ad: tL("İlk 5"), carpan: 3.8 },
  { ad: tL("Şampiyon"), carpan: 6.5 },
];

export function ufcTier(s: GameState) {
  if (s.sampiyon) return 4;
  if (s.rank == null) return 0;
  return s.rank <= 5 ? 3 : s.rank <= 10 ? 2 : 1;
}

const CLAUSES: Partial<Record<OrgId, string[]>> = {
  cfc: [tL("Bölgesel TV yayını garantisi"), tL("Kazanırsan unvan eleminatörü önceliği")],
  oktagon: [tL("Stadyum kartında yer alma garantisi"), tL("Avrupa turnuvasına katılım hakkı")],
  tkl: [tL("Ulusal TV’de canlı yayın garantisi"), tL("İstanbul’daki büyük gecede ana kart önceliği")],
  pfl: [tL("Sezon playoff’una katılım hakkı, finalde büyük ödül"), tL("Sezon içi sponsorluk hakkı PFC’de")],
  one: [tL("Asya’da yayın ve reklam kampanyası"), tL("Kick boks/Muay Thai süper maçlarına çıkma hakkı")],
  mvp: [tL("PPV gelir payı %2"), tL("Sosyal medya içerik zorunluluğu")],
  ufc: [tL("Kısa haber maddesi: teklif edilen maçı reddedersen ücret %20 düşer"), tL("Vanta/UCC giyim kuralları")],
};

function makeOffer(s: GameState, org: OrgId, dovus: number, raise = 1, not = '', ozel?: string): Offer {
  const [lo, hi] = ORGS[org].ucret;
  // UCC öncesinde popülerlik ve galibiyet çarpanları daha ılımlı: büyük organizasyon maaşları gerçekçi kalsın
  const ucc = org === 'ufc';
  const base = randInt(lo, hi) * (1 + s.populerlik / (ucc ? 150 : 300)) * (1 + s.rekor.g * (ucc ? 0.015 : 0.008)) * raise * offerMultiplier(s, org, currentOrg(s));
  const ucret = Math.round(base / 100) * 100;
  return {
    id: uid(),
    org,
    dovus,
    kalan: dovus,
    ucret,
    // Galibiyet bonusu: UCC'de ücret kadar, öncesinde yarısı (VIP'de dörtte biri)
    bonus: org === 'mvp' ? Math.round(ucret * 0.25 / 100) * 100 : org === 'dwcs' ? 0 : ucc ? ucret : Math.round(ucret * 0.5 / 100) * 100,
    munhasir: org !== 'mvp',
    ozel: ozel ?? (CLAUSES[org] ? pick(CLAUSES[org]!) : undefined),
    not: not || ORGS[org].not,
    pazarlikYapildi: false,
  };
}

export function openOffers(s: GameState, kind: OfferKind, metin: string) {
  const org = currentOrg(s);
  const offers: Offer[] = [];
  const bigOrgs: OrgId[] = ['pfl', 'one', 'mvp'];
  const winsInOrg = s.gecmis.filter((h) => h.org === org && h.sonuc === 'G').length;

  if (kind === 'dwcsDavet' && s.contract) {
    const c = s.contract;
    const fesih = Math.round((c.kalan * c.ucret * 0.5) / 1000) * 1000;
    const dw = makeOffer(s, 'dwcs', 1, 1, tL("Tek dövüş. Etkilersen UCC kontratı. Mevcut {0} kontratını feshetmen gerekiyor.", [ORGS[c.org].kisa]), tL("Kontrat fesih cezası: ${0}", [fesih.toLocaleString(LOC)]));
    dw.fesih = hasClause(s, 'cikis') ? undefined : fesih;
    dw.pazarlikYapildi = true;
    offers.push(dw, {
      ...c,
      id: uid(),
      dovus: c.kalan,
      not: tL("{0} ile kalan {1} dövüşüne aynı şartlarla devam et.", [ORGS[c.org].ad, c.kalan]),
      pazarlikYapildi: true,
      devam: true,
    });
  } else if (kind === 'ufcZam' && s.contract) {
    const t = ufcTier(s);
    offers.push(
      makeOffer(s, 'ufc', Math.max(3, s.contract.kalan), UFC_TIERS[t].carpan, tL("{0} basamağı için yeni kontrat.", [UFC_TIERS[t].ad]), t === 4 ? tL("Şampiyon maddesi: PPV gelir payı ve ana maç garantisi") : undefined),
    );
  } else if (kind === 'kafesEvi') {
    pickN(bigOrgs, 2).forEach((o) => offers.push(makeOffer(s, o, 3, 1.1, tL("Kafes Evi şampiyonuna özel kontrat."))));
    if (s.contract && org !== 'amator') offers.push(makeOffer(s, org, 3, 1.4, tL("Mevcut organizasyonun seni bırakmak istemiyor.")));
  } else if (kind === 'profesyonel') {
    offers.push(makeOffer(s, 'cfc', 3), makeOffer(s, 'oktagon', 3));
    if (s.efsane && isAnadolu(s.efsane.id)) offers.unshift(makeOffer(s, 'tkl', 3, 1.6, s.efsane.id === 'pehlivan' ? tL("Selim Karahan Edirne’den beri seni izliyor: “Başpehlivan bizim ligimizde dövüşmeli.”") : tL("Selim Karahan seni izliyor: “Bu ligin yeni yüzü sen olabilirsin.”")));
    else if (tklOffered(s)) offers.push(makeOffer(s, 'tkl', 3));
  } else if (kind === 'ufcGiris') {
    offers.push(makeOffer(s, 'ufc', 4, 1, tL("Rüya gerçek oldu. Dünyanın en büyük sahnesi.")));
  } else if (kind === 'kovuldu' || kind === 'serbest') {
    if (s.stage === 'ufc' || s.stage === 'buyuk') {
      pickN(bigOrgs, 2).forEach((o) => offers.push(makeOffer(s, o, 3, 0.9)));
    } else {
      offers.push(makeOffer(s, 'cfc', 3, 0.95), makeOffer(s, 'oktagon', 3, 0.95));
      if (tklOffered(s)) offers.push(makeOffer(s, 'tkl', 3, 0.95));
    }
  } else if (kind === 'yenileme') {
    if (s.stage === 'bolgesel') {
      // Efsane hikâyesi TKL bölümündeyken büyük organizasyonlar kapıyı çalmaz; başka ligdeyse TKL teklif eder.
      const tklBolum = legendInTkl(s);
      if (tklBolum && org !== 'tkl') offers.push(makeOffer(s, 'tkl', 3, 1.3, tL("Selim Karahan seni izliyor: “Bu ligin yeni yüzü sen olabilirsin.”")));
      if (!(tklBolum && org === 'tkl') && (s.sampiyon || (s.rank != null && s.rank <= 2) || (winsInOrg >= 5 && s.populerlik >= 22) || s.seri >= 6)) {
        pickN(bigOrgs, 2).forEach((o) => offers.push(makeOffer(s, o, 4)));
        metin += tL(" Büyük organizasyonlar kapıda!");
      }
      offers.push(makeOffer(s, org, 3, 1.25, tL("Mevcut organizasyonun seni tutmak istiyor.")));
    } else if (s.stage === 'buyuk') {
      // UCC'ye tek kapı Dean Wyatt's Challenger Series. Davet için şampiyonluk ya da zirvede popüler bir isim olmak gerekir.
      if (legendHoldsUcc(s)) {
        // Efsane Yolu: önce kemer, sonra UCC
      } else if (s.sampiyon) {
        offers.push(makeOffer(s, 'dwcs', 1, 1, tL("Şampiyonluğun Dean Wyatt’ın dikkatini çekti. DWCS’ye davetlisin. Kazanırsan ve etkilersen UCC kapısı açılır.")));
      } else if (dwcsReady(s)) {
        offers.push(makeOffer(s, 'dwcs', 1, 1, tL("Zirvedeki performansın izleniyor. Tek dövüş, tek şans: etkilersen UCC kontratı.")));
      }
      offers.push(makeOffer(s, org, 4, 1.3, tL("Mevcut organizasyonun yeni bir kontrat sunuyor.")));
    } else {
      offers.push(makeOffer(s, 'ufc', 4, UFC_TIERS[ufcTier(s)].carpan * 1.1, tL("UCC yeni kontrat masaya koydu ({0} maaş basamağı).", [UFC_TIERS[ufcTier(s)].ad])));
      if (!s.sampiyon && s.populerlik >= 50) offers.push(makeOffer(s, 'mvp', 3, 1.5, tL("VIP MMA, UCC’den ayrılırsan büyük para vaat ediyor.")));
    }
  }
  s.pending.teklifler = offers;
  s.pending.teklifMetni = metin;
  s.phase = 'teklifler';
}

/** Türkiye Kafes Ligi: Türk ve Azerbaycanlı dövüşçülere hep, diğerlerine ara sıra teklif verir. */
const tklOffered = (s: GameState) => s.fighter.uyruk === 'tr' || s.fighter.uyruk === 'az' || chance(0.35);

function pickN<T>(arr: T[], n: number): T[] {
  const a = [...arr];
  const out: T[] = [];
  while (out.length < n && a.length) out.push(a.splice(randInt(0, a.length - 1), 1)[0]);
  return out;
}

export function acceptOffer(s: GameState, id: string) {
  const o = s.pending.teklifler!.find((x) => x.id === id)!;
  if (o.devam) {
    s.pending = {};
    s.phase = 'hub';
    s.haberler.unshift(tL("Dean Wyatt’ın davetini geri çevirdin. {0} kontratına sadık kaldın.", [ORGS[o.org].kisa]));
    return;
  }
  if (o.fesih) {
    s.para -= o.fesih;
    s.haberler.unshift(tL("💸 {0} kontratı feshedildi. Ceza: {1}.", [ORGS[currentOrg(s)].kisa, money(o.fesih)]));
  }
  const prevOrg = currentOrg(s);
  const sameOrg = prevOrg === o.org;
  const pay = clausedPay(o);
  s.contract = { org: o.org, kalan: o.dovus, ucret: pay.ucret, bonus: pay.bonus, munhasir: o.munhasir, ozel: o.ozel, maddeler: o.maddeler?.length ? o.maddeler : undefined };
  depthOnSign(s, sameOrg, false);
  if (!sameOrg) {
    if (prevOrg === 'tkl') tklLeave(s);
    vacateOrg(s, prevOrg);
    if (o.org === 'ufc') s.ufcKademe = 0;
    s.stage = ORGS[o.org].stage;
    s.rank = null;
    s.sampiyon = false;
    s.savunma = 0;
    s.seri = Math.max(0, s.seri);
    s.rakipler.forEach((r) => (r.champion = false));
    s.bolum = null;
  }
  ensureDivision(s);
  s.kisaHaber = !!o.ozel?.startsWith(tL("KISA HABER"));
  if (s.kisaHaber) s.rank = 15;
  s.haberler.unshift(
    tL("✍️ {0}, {1} ile {2} dövüşlük kontrat imzaladı ({3}/{4}).", [fullName(s.fighter), ORGS[o.org].ad, o.dovus, money(o.ucret), money(o.bonus)]),
  );
  s.pending = {};
  s.phase = 'hub';
  legendCheck(s);
  if (s.kisaHaber) findNextFight(s);
  else tklWelcome(s);
}

export function negotiateOffer(s: GameState, id: string): string {
  const offers = s.pending.teklifler!;
  const o = offers.find((x) => x.id === id)!;
  o.pazarlikYapildi = true;
  const p = 0.25 + s.takim.menajerKalite * 0.05 + s.populerlik / 250 + (offers.length > 1 ? 0.1 : 0) + ownerRel(s, o.org) / 200;
  if (chance(p)) {
    const inc = 1.15 + rand() * 0.2;
    o.ucret = Math.round((o.ucret * inc) / 100) * 100;
    o.bonus = Math.round((o.bonus * inc) / 100) * 100;
    return tL("✅ Pazarlık başarılı! Yeni ücret: {0} + {1} galibiyet bonusu.", [money(o.ucret), money(o.bonus)]);
  }
  if (chance(0.25)) {
    s.pending.teklifler = offers.filter((x) => x.id !== id);
    if (!s.pending.teklifler.length) {
      const fb = makeOffer(s, o.org, o.dovus, 0.8, tL("Masadan kalktılar ama geri döndüler. Daha düşük bir teklifle."));
      fb.pazarlikYapildi = true;
      s.pending.teklifler.push(fb);
      return tL("❌ {0} masadan kalktı! Bir hafta sonra daha düşük bir teklifle geri döndüler.", [ORGS[o.org].kisa]);
    }
    return tL("❌ {0} fazla istediğini düşündü ve teklifi geri çekti!", [ORGS[o.org].kisa]);
  }
  return tL("🤝 \"Son teklifimiz bu.\" {0} geri adım atmadı.", [ORGS[o.org].kisa]);
}

export function rejectOffer(s: GameState, id: string) {
  s.pending.teklifler = s.pending.teklifler!.filter((x) => x.id !== id);
}

export function stayAmateur(s: GameState) {
  s.pending = {};
  s.phase = 'hub';
  s.haberler.unshift(tL("Profesyonel teklifleri geri çevirdin. Amatörde biraz daha pişmek istiyorsun."));
}

export function campCostPreview(s: GameState) {
  return campCost(s, s.stage === 'amator' ? 6 : 8);
}

// ---------- Sıklet değiştirme ----------

const WEIGHT_ORDER: WeightClass[] = ['sinek', 'horoz', 'tuy', 'hafif', 'welter', 'orta', 'yariagir', 'agir'];

/** Bir üst ve bir alt sıklet (varsa). */
/** Kadın sıkletleri (büyük organizasyonlardaki gibi): sinek, horoz, tüy. */
export const WOMEN_WEIGHTS: WeightClass[] = ['sinek', 'horoz', 'tuy'];

export function weightOptions(s: GameState): { siklet: WeightClass; yon: 'yukari' | 'asagi' }[] {
  const WEIGHT_ORDER_ = s.fighter.kadin ? WOMEN_WEIGHTS : WEIGHT_ORDER;
  const i = WEIGHT_ORDER_.indexOf(s.fighter.siklet);
  // Doğal sıkletin yalnızca bir üstü ve bir altı (efsane yolları hikâyesi gereği serbest)
  const base = s.efsane ? -1 : WEIGHT_ORDER_.indexOf(s.fighter.dogalSiklet ?? s.fighter.siklet);
  const ok = (j: number) => base < 0 || Math.abs(j - base) <= 1;
  const out: { siklet: WeightClass; yon: 'yukari' | 'asagi' }[] = [];
  if (i < WEIGHT_ORDER_.length - 1 && ok(i + 1)) out.push({ siklet: WEIGHT_ORDER_[i + 1], yon: 'yukari' });
  if (i > 0 && ok(i - 1)) out.push({ siklet: WEIGHT_ORDER_[i - 1], yon: 'asagi' });
  return out;
}

/** Sıklet değişince istatistikler yeni sıkletin fiziksel özelliklerine uyarlanır. */
export function weightStatDelta(from: WeightClass, to: WeightClass): Partial<Record<StatKey, number>> {
  const a = WEIGHT_MODS[from];
  const b = WEIGHT_MODS[to];
  const out: Partial<Record<StatKey, number>> = {};
  (['vurus', 'gures', 'yer', 'kondisyon', 'cene', 'hiz', 'iq'] as StatKey[]).forEach((k) => {
    const d = (b[k] ?? 0) - (a[k] ?? 0);
    if (d) out[k] = d;
  });
  return out;
}

export function changeWeight(s: GameState, to: WeightClass): string {
  const from = s.fighter.siklet;
  s.fighter.dogalSiklet ??= from;
  const delta = weightStatDelta(from, to);
  Object.entries(delta).forEach(([k, v]) => addStat(s.fighter.stats, k as StatKey, v ?? 0));
  const wasChamp = s.sampiyon;
  // Aynı organizasyonda hedef sıklette hâlâ aktif bir kemerin varsa tahtına geri dönersin.
  const donus = activeBelts(s).some((b) => b.org === currentOrg(s) && b.siklet === to);
  s.fighter.siklet = to;
  s.sampiyon = donus;
  s.savunma = 0;
  // Şampiyon yeni sıklete gelince doğrudan ünvan sırasına alınır (kemeri aktif kalır: double champ şansı); diğerleri sıfırdan başlar.
  // Şampiyon yeni sıklette doğrudan kemer maçı almaz; çok popülerse organizasyon çift kemer süper maçı yapar.
  const superMac = wasChamp && !donus && (s.populerlik >= 75 || s.zorluk === 'kolay' || !!s.efsane);
  const giris = randInt(4, 6);
  s.rank = donus ? null : superMac ? 1 : wasChamp ? giris : null;
  s.eleme = superMac;
  s.bolum = null;
  s.rakipler.forEach((r) => (r.champion = false));
  ensureDivision(s);
  legendRivals(s);
  const notes = advanceWeeks(s, 4);
  const yon = WEIGHT_ORDER.indexOf(to) > WEIGHT_ORDER.indexOf(from) ? tL("yükseldi") : tL("düştü");
  const msg = wasChamp && superMac
    ? tL("{0} kemerini bırakıp {1} sıklete {2}! İlk dövüşü doğrudan ünvan maçı olacak.", [fullName(s.fighter), WEIGHT_CLASSES[to].ad, yon])
    : wasChamp
    ? tL("{0} kemerini bırakıp {1} sıklete {2}! Sıralamaya #{3} olarak giriyor; yeni kemer için önce kazanması gerek.", [fullName(s.fighter), WEIGHT_CLASSES[to].ad, yon, giris])
    : tL("{0}, {1} sıklete {2}. Yeni sıklette sıfırdan başlıyor.", [fullName(s.fighter), WEIGHT_CLASSES[to].ad, yon]);
  s.haberler.unshift(`📋 ${msg}`);
  return `${msg} ${notes.join(' ')}`.trim();
}

// ---------- Kutlama ----------

/** Dövüş sonrası "Devam": kemer kazanıldıysa önce kutlama ekranı. */
export function continueAfterPost(s: GameState) {
  if (s.kutlama) {
    s.phase = 'kutlama';
    return;
  }
  afterPostFight(s);
}

export function endCelebration(s: GameState) {
  s.kutlama = undefined;
  afterPostFight(s);
}
