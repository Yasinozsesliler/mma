// YOL Kulüp: ödeme ekranı (planlar mağazanın gerçek fiyatlarıyla), üye sayfası (haftalık sandık, abonelik yönetimi),
// oyun içindeki Kulüp kartı ve Onaylı Dövüşçü işareti. Yalnızca gerçekten verilen ayrıcalıklar listelenir.
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { track } from "../analytics";
import { sfx } from "../audio";
import { grantTickets } from "../arenaTickets";
import { L, LOC } from "../i18n";
import {
  buyClub,
  clubLoyal,
  buyErrorText,
  CLUB_CHEST_TICKETS,
  CLUB_DAILY_TICKETS,
  closeClub,
  openClub,
  restorePurchases,
  takeChest,
  takeDaily,
  useDailyReady,
  dailyNextStreak,
  takeGift,
  useChestReady,
  useGiftReady,
  useClub,
  useClubOpen,
  useClubPlans,
  type ClubPlan,
} from "../monetization";
import type { ClubPlanId } from "../monetization/skus";
import { Icon, type IconName } from "./components";
import { giftPool, grantCosmetic, equip } from "../cosmetics";
import { RARITY, rarityOf, type Cosmetic } from "../engine/cosmetics";
import { Swatch } from "./LockerScreen";
import { DEFAULT_LOOK } from "./FighterAvatar";
import { C, F } from "./theme";

const PKG = "com.yolmma.game";
const GOLD = ["#f7d57a", "#c8902e"] as const;

function money(n: number, cur: string): string | null {
  try {
    return new Intl.NumberFormat(LOC, {
      style: "currency",
      currency: cur,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return null;
  }
}

const PERKS: { icon: IconName; t: () => string; d: () => string }[] = [
  {
    icon: "crown",
    t: () => L("Tam Paket + Şampiyon Paketi"),
    d: () => L("Bütün modlar, efsaneler ve koleksiyon üyeliğin boyunca açık"),
  },
  {
    icon: "cancel",
    t: () => L("Reklamsız oyun"),
    d: () => L("Geçiş reklamı yok, ödüller reklam izlemeden anında"),
  },
  {
    icon: "ticket-confirmation",
    t: () => L("Her gün +{0} Arena bileti", [CLUB_DAILY_TICKETS]),
    d: () => L("Günde 5 yerine 10 ücretsiz maç"),
  },
  {
    icon: "treasure-chest",
    t: () => L("Haftalık Kulüp sandığı"),
    d: () => L("Her hafta {0} Arena bileti", [CLUB_CHEST_TICKETS]),
  },
  {
    icon: "gift",
    t: () => L("Her ay 1 premium kozmetik hediye"),
    d: () => L("Eldiven, şort, çerçeve ya da giriş efekti; seçtiğin hediye sende kalır"),
  },
  {
    icon: "check-decagram",
    t: () => L("Onaylı Dövüşçü işareti"),
    d: () => L("Arena'da ve sıralamada isminin yanında"),
  },
];

/** Onaylı Dövüşçü işareti (Kulüp üyeleri) */
export function ClubMark({ size = 14 }: { size?: number }) {
  return (
    <View
      style={{
        width: size + 2,
        height: size + 2,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name="check-decagram" size={size} color={C.gold} />
    </View>
  );
}

/** Oyun içinde Kulüp tanıtım kartı (üye değilse) ya da haftalık sandık (üyeyse). */
export function ClubCard({
  kaynak,
  compact,
  before,
}: {
  kaynak: string;
  compact?: boolean;
  before?: () => void;
}) {
  const member = useClub();
  const plans = useClubPlans();
  const chest = useChestReady();
  const daily = useDailyReady();
  const gift = useGiftReady() && giftPool().length > 0;
  const [msg, setMsg] = useState("");
  const [dmsg, setDmsg] = useState("");
  if (member) {
    if (!chest && !msg && !gift && !daily && !dmsg) return null;
    const next = dailyNextStreak();
    return (
      <View style={{ gap: 8 }}>
        {daily || dmsg ? (
          <Pressable
            onPress={() => {
              const c = takeDaily();
              if (c && grantTickets(c.n, c.id)) {
                sfx("cash");
                setDmsg(L("🔥 Seri {0}. gün: {1} bilet!", [c.gun, c.n]));
              }
            }}
            style={({ pressed }) => [pressed && { opacity: 0.8 }]}
          >
            <LinearGradient colors={["#2b1408", "#120804"]} style={st.card}>
              <Icon name="fire" size={26} color="#ff8a3d" />
              <View style={{ flex: 1 }}>
                <Text style={st.cardT}>{dmsg || L("Günlük Kulüp sandığı · {0}. gün", [next])}</Text>
                {!dmsg ? (
                  <Text style={st.cardD}>
                    {next === 7
                      ? L("7. gün büyük sandık: 15 bilet!")
                      : L("Bugün {0} bilet. Her gün gir, seri büyüsün; 7. gün 15 bilet. Bir gün kaçırırsan seri sıfırlanır.", [next])}
                  </Text>
                ) : null}
              </View>
            </LinearGradient>
          </Pressable>
        ) : null}
        {chest || msg ? (
          <Pressable
            onPress={() => {
              const c = takeChest();
              if (c && grantTickets(c.n, c.id)) {
                sfx("cash");
                setMsg(L("🎟️ Sandıktan {0} bilet çıktı!", [c.n]));
              }
            }}
            style={({ pressed }) => [pressed && { opacity: 0.8 }]}
          >
            <LinearGradient colors={["#2b2108", "#120e04"]} style={st.card}>
              <Icon name="treasure-chest" size={26} color={C.gold} />
              <View style={{ flex: 1 }}>
                <Text style={st.cardT}>
                  {msg || L("Haftalık Kulüp sandığın hazır")}
                </Text>
                {!msg ? (
                  <Text style={st.cardD}>
                    {L("Dokun ve {0} Arena biletini al", [CLUB_CHEST_TICKETS])}
                  </Text>
                ) : null}
              </View>
            </LinearGradient>
          </Pressable>
        ) : null}
        {gift ? <GiftCard /> : null}
      </View>
    );
  }
  const m = plans.aylik;
  if (!m && !plans.yillik) return null;
  // İlk ay indirimi yalnızca paket sahiplerine
  const ilk = clubLoyal() ? (m?.loyalPrice ?? m?.introPrice) : undefined;
  const sub = ilk
    ? L("İlk ay {0}, sonra {1}/ay", [ilk, m!.price])
    : m?.trialDays
    ? L("{0} gün ücretsiz dene, sonra {1}/ay", [m.trialDays, m.price])
    : m
      ? L("{0}/ay · istediğin zaman iptal", [m.price])
      : "";
  return (
    <Pressable
      onPress={() => {
        before?.();
        openClub(kaynak);
      }}
      style={({ pressed }) => [pressed && { opacity: 0.85 }]}
    >
      <LinearGradient
        colors={["#2b2108", "#120e04"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[st.card, st.cardGold]}
      >
        <View style={st.cardIcon}>
          <Icon name="crown" size={compact ? 18 : 22} color="#1f1605" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.cardT}>{L("YOL KULÜP")}</Text>
          <Text style={st.cardD} numberOfLines={2}>
            {compact
              ? L("Reklamsız · her gün +{0} bilet · Tam Paket", [
                  CLUB_DAILY_TICKETS,
                ])
              : L("Reklamsız oyun, Tam Paket ve her gün +{0} Arena bileti", [
                  CLUB_DAILY_TICKETS,
                ])}
          </Text>
          {sub ? <Text style={st.cardP}>{sub}</Text> : null}
        </View>
        <Icon name="chevron-right" size={22} color={C.gold} />
      </LinearGradient>
    </Pressable>
  );
}

/** Kulüp üyesine aylık hediye kozmetik: dokununca seçim penceresi açılır. */
export function GiftCard() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => [pressed && { opacity: 0.8 }]}>
        <LinearGradient colors={["#2b2108", "#120e04"]} style={st.card}>
          <Icon name="gift" size={26} color={C.gold} />
          <View style={{ flex: 1 }}>
            <Text style={st.cardT}>{L("Ayın Kulüp hediyesi hazır")}</Text>
            <Text style={st.cardD}>{L("Dokun ve bir premium kozmetik seç")}</Text>
          </View>
          <Icon name="chevron-right" size={22} color={C.gold} />
        </LinearGradient>
      </Pressable>
      {open ? <GiftPicker onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const RANK = { efsane: 0, epik: 1, nadir: 2, siradan: 3 } as const;

function GiftPicker({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [pool] = useState(() => giftPool().sort((a, b) => RANK[rarityOf(a)] - RANK[rarityOf(b)]));
  const [sel, setSel] = useState<Cosmetic | null>(null);
  const [done, setDone] = useState<Cosmetic | null>(null);
  useEffect(() => {
    track("club_gift_view", { n: pool.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const take = () => {
    if (!sel || !takeGift(sel.id)) return;
    grantCosmetic(sel.id);
    equip(sel);
    sfx("win");
    setDone(sel);
  };
  return (
    <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[st.root, { paddingTop: insets.top + 12 }]}>
        <View style={st.giftHead}>
          <Text style={st.giftTitle}>{done ? L("Hediyen dolabında!") : L("Ayın Kulüp hediyesi")}</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Icon name="close" size={24} color={C.dim} />
          </Pressable>
        </View>
        {done ? (
          <View style={{ alignItems: "center", padding: 24, gap: 12 }}>
            <Swatch x={done} look={DEFAULT_LOOK} />
            <Text style={st.giftName}>{done.ad}</Text>
            <Text style={st.cardD}>{L("Kuşandın. Üyeliğin bitse de bu kozmetik sende kalır.")}</Text>
            <Pressable onPress={onClose} style={st.giftBtn}>
              <Text style={st.giftBtnT}>{L("Tamam")}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={[st.cardD, { paddingHorizontal: 16 }]}>
              {L("Her ay bir tane seçebilirsin. Seçtiğin kozmetik kalıcı olarak senin olur.")}
            </Text>
            <ScrollView contentContainerStyle={st.giftGrid}>
              {pool.map((x) => {
                const r = RARITY[rarityOf(x)];
                const on = sel?.id === x.id;
                return (
                  <Pressable key={x.id} onPress={() => setSel(x)} style={[st.giftItem, { borderColor: on ? C.gold : r.renk + "55" }, on && { backgroundColor: "#2b2108" }]}>
                    <Swatch x={x} look={DEFAULT_LOOK} />
                    <Text style={st.giftItemT} numberOfLines={1}>
                      {x.ad}
                    </Text>
                    <Text style={[st.giftItemR, { color: r.renk }]}>{r.ad()}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={{ padding: 16, paddingBottom: insets.bottom + 16 }}>
              <Pressable disabled={!sel} onPress={take} style={[st.giftBtn, !sel && { opacity: 0.4 }]}>
                <Text style={st.giftBtnT}>{sel ? L("{0} benim olsun", [sel.ad]) : L("Bir kozmetik seç")}</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

/** Uygulama kökünde: Kulüp ödeme ekranı / üye sayfası */
export function ClubModal() {
  const kaynak = useClubOpen();
  if (!kaynak) return null;
  return (
    <Modal
      animationType="slide"
      onRequestClose={closeClub}
      statusBarTranslucent
    >
      <ClubBody kaynak={kaynak} />
    </Modal>
  );
}

function ClubBody({ kaynak }: { kaynak: string }) {
  const insets = useSafeAreaInsets();
  const member = useClub();
  const plans = useClubPlans();
  // Paket sahibi: aylık planda ilk ay indirimi (deneme yerine)
  const loyal = clubLoyal() && !!(plans.aylik?.loyalToken || plans.aylik?.introToken);
  const [sel, setSel] = useState<ClubPlanId>(
    loyal || plans.aylik?.trialDays
      ? "aylik"
      : plans.yillik
        ? "yillik"
        : "aylik",
  );
  const isLoyal = (p?: ClubPlan) => loyal && !!(p?.loyalToken || p?.introToken);
  /** İlk ay indirimli fiyat: yalnızca paket sahiplerine (diğer oyunculara tam fiyat) */
  const first = (p?: ClubPlan) => (isLoyal(p) ? (p!.loyalPrice ?? p!.introPrice) : undefined);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [joined, setJoined] = useState(false);
  useEffect(() => {
    track("club_view", { kaynak, uye: member ? 1 : 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const order: ClubPlanId[] = ["yillik", "aylik", "haftalik"];
  const list = order.map((id) => plans[id]).filter((p): p is ClubPlan => !!p);
  const cur = plans[sel] ?? list[0];
  const y = plans.yillik;
  const mo = plans.aylik;
  // Yıllık plan aylığa göre ne kazandırır (aynı para biriminde, gerçek fiyatlardan)
  const save =
    y && mo && y.cur === mo.cur && mo.n * 12 > y.n
      ? Math.round((1 - y.n / (mo.n * 12)) * 100)
      : 0;
  const yPerMonth = y ? money(Math.floor((y.n / 12) * 100) / 100, y.cur) : null;

  const go = async () => {
    if (!cur || busy) return;
    setBusy(true);
    setMsg("");
    const r = await buyClub(cur.id);
    setBusy(false);
    if (r === "ok") {
      sfx("win");
      setJoined(true);
      track("club_join", { plan: cur.id, kaynak });
    } else if (r === "hata") setMsg(buyErrorText());
  };

  const head = (
    <LinearGradient
      colors={["#3a2a07", "#0d0a04", C.bg]}
      style={[st.head, { paddingTop: insets.top + 14 }]}
    >
      <Pressable
        onPress={closeClub}
        hitSlop={12}
        style={[st.close, { top: insets.top + 10 }]}
      >
        <Icon name="close" size={24} color={C.dim} />
      </Pressable>
      <LinearGradient colors={GOLD} style={st.crown}>
        <Icon name="crown" size={34} color="#1f1605" />
      </LinearGradient>
      <Text style={st.brand}>{L("YOL KULÜP")}</Text>
      <View style={st.markRow}>
        <ClubMark size={16} />
        <Text style={st.markT}>{L("Onaylı Dövüşçü")}</Text>
      </View>
    </LinearGradient>
  );

  if (member || joined) {
    return (
      <View style={st.root}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        >
          {head}
          <Text style={st.welcome}>
            {joined ? L("Kulübe hoş geldin, şampiyon!") : L("Kulüp üyesisin")}
          </Text>
          <Text style={st.welcomeD}>{L("Bütün ayrıcalıkların açık.")}</Text>
          <View style={{ paddingHorizontal: 18, marginTop: 14 }}>
            <ClubCard kaynak="uye" />
          </View>
          <Perks />
          <Pressable
            onPress={() => {
              track("club_manage");
              void Linking.openURL(
                Platform.OS === "ios"
                  ? "https://apps.apple.com/account/subscriptions"
                  : `https://play.google.com/store/account/subscriptions?sku=yol_kulup&package=${PKG}`,
              ).catch(() => undefined);
            }}
            style={st.linkBtn}
          >
            <Text style={st.link}>{L("Aboneliği yönet")}</Text>
          </Pressable>
          <Pressable
            onPress={closeClub}
            style={[st.cta, { marginHorizontal: 18 }]}
          >
            <LinearGradient colors={GOLD} style={st.ctaIn}>
              <Text style={st.ctaT}>{L("DEVAM ET")}</Text>
            </LinearGradient>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={st.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 16 }}>
        {head}
        <Text style={st.lead}>
          {L("Oyunun tamamı, reklamsız. Arena'da daha çok maç.")}
        </Text>
        <Perks />
        <View style={st.plans}>
          {list.map((p) => {
            const on = p.id === cur?.id;
            const title =
              p.id === "yillik"
                ? L("Yıllık")
                : p.id === "aylik"
                  ? L("Aylık")
                  : L("Haftalık");
            const per =
              p.id === "yillik"
                ? L("/yıl")
                : p.id === "aylik"
                  ? L("/ay")
                  : L("/hafta");
            const tag =
              p.id === "yillik" && save > 0
                ? L("%{0} TASARRUF", [save])
                : isLoyal(p)
                  ? L("PAKET SAHİPLERİNE ÖZEL")
                  : p.trialDays
                    ? L("{0} GÜN ÜCRETSİZ", [p.trialDays])
                    : "";
            return (
              <Pressable
                key={p.id}
                onPress={() => setSel(p.id)}
                style={[st.plan, on && st.planOn]}
              >
                {tag ? (
                  <LinearGradient colors={GOLD} style={st.tag}>
                    <Text style={st.tagT}>{tag}</Text>
                  </LinearGradient>
                ) : null}
                <View style={[st.radio, on && st.radioOn]}>
                  {on ? <View style={st.dot} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.planT}>{title}</Text>
                  {p.id === "yillik" && yPerMonth ? (
                    <Text style={st.planD}>
                      {L("Ayda yalnızca {0}", [yPerMonth])}
                    </Text>
                  ) : null}
                  {first(p) ? (
                    <Text style={st.planD}>
                      {L("İlk ay yalnızca {0}", [first(p)!])}
                    </Text>
                  ) : p.trialDays ? (
                    <Text style={st.planD}>
                      {L("İlk {0} gün ücretsiz", [p.trialDays])}
                    </Text>
                  ) : null}
                </View>
                <Text style={st.price}>
                  {p.price}
                  <Text style={st.per}>{per}</Text>
                </Text>
              </Pressable>
            );
          })}
        </View>
        {list.length === 0 ? (
          <Text style={st.legal}>
            {L(
              "Mağazaya şu an ulaşılamadı. İnternet bağlantını kontrol edip birkaç saniye sonra tekrar dene.",
            )}
          </Text>
        ) : null}
      </ScrollView>
      <View style={[st.foot, { paddingBottom: insets.bottom + 12 }]}>
        {msg ? <Text style={st.msg}>{msg}</Text> : null}
        <Pressable
          disabled={!cur || busy}
          onPress={go}
          style={({ pressed }) => [
            st.cta,
            (pressed || busy) && { opacity: 0.8 },
          ]}
        >
          <LinearGradient colors={GOLD} style={st.ctaIn}>
            <Text style={st.ctaT}>
              {busy
                ? "…"
                : first(cur)
                  ? L("İLK AY {0}", [first(cur)!])
                  : cur?.trialDays
                    ? L("{0} GÜN ÜCRETSİZ BAŞLA", [cur.trialDays])
                    : L("KULÜBE KATIL")}
            </Text>
          </LinearGradient>
        </Pressable>
        <Text style={st.legal}>
          {first(cur)
            ? L("İlk ay {0}, sonra her ay {1} ücretlendirilir.", [
                first(cur)!,
                cur!.price,
              ])
            : cur?.trialDays
              ? L(
                  "Deneme bitince {0}/ay ücretlendirilir. Deneme bitmeden iptal edersen ücret alınmaz.",
                  [cur.price],
                )
              : cur
                ? L("{0} her dönem başında ücretlendirilir.", [cur.price])
                : ""}{" "}
          {Platform.OS === "ios"
            ? L(
                "Ödeme Apple Kimliği hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmedikçe otomatik yenilenir; Ayarlar > Apple Kimliği > Abonelikler'den istediğin zaman iptal edebilirsin.",
              )
            : L(
                "Abonelik iptal edilmedikçe otomatik yenilenir; Google Play > Abonelikler'den istediğin zaman iptal edebilirsin.",
              )}
        </Text>
        <View style={st.links}>
          <Pressable
            onPress={async () => {
              setMsg("");
              const ok = await restorePurchases();
              if (!ok) setMsg(L("Bu hesapta etkin abonelik bulunamadı."));
            }}
          >
            <Text style={st.link}>{L("Satın alımları geri yükle")}</Text>
          </Pressable>
          <Text style={st.link}>·</Text>
          <Pressable
            onPress={() =>
              void Linking.openURL(
                "https://mma-five-psi.vercel.app/gizlilik.html",
              ).catch(() => undefined)
            }
          >
            <Text style={st.link}>{L("Gizlilik")}</Text>
          </Pressable>
          <Text style={st.link}>·</Text>
          <Pressable
            onPress={() =>
              void Linking.openURL(
                Platform.OS === "ios"
                  ? "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"
                  : "https://play.google.com/about/play-terms/",
              ).catch(() => undefined)
            }
          >
            <Text style={st.link}>{L("Kullanım Koşulları")}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Perks() {
  return (
    <View style={st.perks}>
      {PERKS.map((p) => (
        <View key={p.icon} style={st.perk}>
          <View style={st.perkIcon}>
            <Icon name={p.icon} size={20} color={C.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.perkT}>{p.t()}</Text>
            <Text style={st.perkD}>{p.d()}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  giftHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 8 },
  giftTitle: { color: C.gold, fontFamily: F.display, fontSize: 22, letterSpacing: 0.5 },
  giftName: { color: C.text, fontFamily: F.display, fontSize: 20 },
  giftGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, padding: 16, justifyContent: "space-between" },
  giftItem: { width: "31%", alignItems: "center", borderWidth: 1.5, borderRadius: 10, paddingVertical: 8, backgroundColor: C.card },
  giftItemT: { color: C.text, fontFamily: F.semi, fontSize: 12, marginTop: 4, maxWidth: "92%" },
  giftItemR: { fontFamily: F.semi, fontSize: 10.5 },
  giftBtn: { backgroundColor: C.gold, borderRadius: 10, paddingVertical: 14, paddingHorizontal: 22, alignItems: "center" },
  giftBtnT: { color: "#1f1605", fontFamily: F.display, fontSize: 16, letterSpacing: 0.5 },
  head: { alignItems: "center", paddingBottom: 18 },
  close: { position: "absolute", right: 16, zIndex: 2 },
  crown: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  brand: {
    color: C.gold,
    fontFamily: F.display,
    fontSize: 34,
    letterSpacing: 3,
    marginTop: 10,
  },
  markRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  markT: { color: C.text, fontFamily: F.semi, fontSize: 13 },
  lead: {
    color: C.text,
    fontFamily: F.semi,
    fontSize: 16,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  welcome: {
    color: C.text,
    fontFamily: F.display,
    fontSize: 24,
    textAlign: "center",
  },
  welcomeD: {
    color: C.dim,
    fontFamily: F.body,
    fontSize: 14,
    textAlign: "center",
    marginTop: 4,
  },
  perks: { paddingHorizontal: 18, marginTop: 16, gap: 10 },
  perk: { flexDirection: "row", alignItems: "center", gap: 12 },
  perkIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#211a08",
    borderWidth: 1,
    borderColor: "#4a3a12",
    alignItems: "center",
    justifyContent: "center",
  },
  perkT: { color: C.text, fontFamily: F.bold, fontSize: 14 },
  perkD: { color: C.dim, fontFamily: F.body, fontSize: 12, marginTop: 1 },
  plans: { paddingHorizontal: 18, marginTop: 20, gap: 10 },
  plan: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    paddingTop: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  planOn: { borderColor: C.gold, backgroundColor: "#1a1406" },
  tag: {
    position: "absolute",
    top: -9,
    right: 14,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagT: {
    color: "#1f1605",
    fontFamily: F.black,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: C.faint,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { borderColor: C.gold },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.gold },
  planT: { color: C.text, fontFamily: F.display, fontSize: 18 },
  planD: { color: C.gold, fontFamily: F.medium, fontSize: 12 },
  price: { color: C.text, fontFamily: F.display, fontSize: 18 },
  per: { color: C.dim, fontFamily: F.body, fontSize: 12 },
  foot: {
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.bg,
  },
  cta: { borderRadius: 14, overflow: "hidden", marginTop: 4 },
  ctaIn: { paddingVertical: 16, alignItems: "center" },
  ctaT: {
    color: "#1f1605",
    fontFamily: F.display,
    fontSize: 19,
    letterSpacing: 1,
  },
  legal: {
    color: C.faint,
    fontFamily: F.body,
    fontSize: 10.5,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 14,
  },
  links: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginTop: 6,
  },
  linkBtn: { alignItems: "center", marginVertical: 16 },
  link: {
    color: C.dim,
    fontFamily: F.medium,
    fontSize: 12,
    textDecorationLine: "underline",
  },
  msg: {
    color: C.orange,
    fontFamily: F.medium,
    fontSize: 12,
    textAlign: "center",
    marginBottom: 6,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#4a3a12",
  },
  cardGold: { borderColor: C.goldDeep },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  cardT: {
    color: C.gold,
    fontFamily: F.display,
    fontSize: 16,
    letterSpacing: 1,
  },
  cardD: { color: C.text, fontFamily: F.medium, fontSize: 12, marginTop: 1 },
  cardP: { color: C.dim, fontFamily: F.body, fontSize: 11, marginTop: 2 },
});
