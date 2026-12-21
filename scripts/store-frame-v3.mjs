// Mağaza görselleri v3 (1.3.8): koyu sahne zemini, büyük başlık, canlı kareler için "CANLI" rozeti, kenarsız büyük telefon.
// Ham çekimler: store/graphics-ios/<dil>/ham (scripts/store-shots-v3.mjs)
// Çıktı: App Store 1290×2796 → store/graphics-ios/<dil>/01..10 ; Google Play 1080×1920 → store/graphics/<dil>/01..08 + tanıtım 1024×500
// Çalıştırma: CHROME_PATH=... node scripts/store-frame-v3.mjs <dil>
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const lang = process.argv[2] ?? 'tr';
const root = fileURLToPath(new URL('..', import.meta.url));
const raw = `${root}/store/graphics-ios/${lang}/ham`;
const RTL = lang === 'ar';

// Önce kariyer, telefon ve modlar; canlı dövüş kareleri en sonda
// 1.3.17: en güçlü kareler başta (aramada ilk üçü görünür): canlı dövüş, yeni dövüş sahnesi, kariyer
// 1.3.24: 3D kafes modu başta (YENİ)
// 1.3.26: Boks Modu (3D ring ve nakavt sayımı) başta
const ORDER = ['boks-3d', '3d-kafes', 'boks-yere', '3d-bitiris', 'canli-vurus', 'dovus-yeni', 'kemer', 'kariyer-yeni', 'canli-yer', 'telefon', 'menu', 'genclik'];
const LIVE = new Set(['canli-vurus', 'canli-yer', 'lig-ring']);
const NEW = new Set(['boks-3d', 'boks-yere', '3d-kafes']);
// [etiket, başlık]
const TX = {
  tr: { '3d-kafes': ["3D MOD", "Artık 3D kafeste dövüş"], '3d-bitiris': ["3D YER OYUNU", "Bitirişini seç, kilidi sık"], 'dovus-yeni': ["KAFES GECESİ", "Salon ayağa kalkar, raundu son saniyede çal"], 'kariyer-yeni': ["KARİYERİN", "Menajer, kamp, basın: her şey senin elinde"], live: 'CANLI', yeni: 'YENİ', 'canli-vurus': ['CANLI DÖVÜŞ', 'Kafeste kendi elinle dövüş'], 'canli-yer': ['YER OYUNU', 'Yere indir, kilidi sen tak'], kemer: ['KARİYER MODU', "Sokaktan UCC kemerine"], 'lig-ring': ['BOKS · MUAY THAI · GÜREŞ', 'Ringde de kendi elinle dövüş'], telefon: ['TELEFON', 'Kariyerin cebinde'], menu: ['11 MOD', 'Tek oyunda 11 mod'], genclik: ['GENÇLİK YOLU', '12 yaşında başla, efsane ol'], patron: ['PATRON MODU', 'Kendi organizasyonunu kur'], menajer: ['MENAJER MODU', 'Pazarlığı yap, kemeri kazanın'], hakem: ['HAKEM MODU', 'Kafeste kararı sen ver'], banner: ['MMA KARİYER OYUNU', 'Sokaktan UCC kemerine'] },
  en: { '3d-kafes': ["3D MODE", "Now fight in a 3D cage"], '3d-bitiris': ["3D GROUND GAME", "Pick your finish, lock it in"], 'dovus-yeni': ["FIGHT NIGHT", "The crowd rises, steal the round at the bell"], 'kariyer-yeni': ["YOUR CAREER", "Manager, camp, press: all in your hands"], live: 'LIVE', yeni: 'NEW', 'canli-vurus': ['LIVE FIGHTS', 'Fight in the cage with your own hands'], 'canli-yer': ['GROUND GAME', 'Take it down, lock it in yourself'], kemer: ['CAREER MODE', 'From the streets to the UCC belt'], 'lig-ring': ['BOXING · MUAY THAI · WRESTLING', 'Fight live in the ring too'], telefon: ['YOUR PHONE', 'Your career in your pocket'], menu: ['11 MODES', '11 modes, one game'], genclik: ['YOUTH ROAD', 'Start at 12, become a legend'], patron: ['PROMOTER MODE', 'Build your own promotion'], menajer: ['MANAGER MODE', 'Cut the deals, win the belt'], hakem: ['REFEREE MODE', 'Inside the cage, you make the call'], banner: ['MMA CAREER GAME', 'From the streets to the UCC belt'] },
  es: { '3d-kafes': ["MODO 3D", "Ahora pelea en una jaula 3D"], '3d-bitiris': ["SUELO EN 3D", "Elige el remate y aprieta"], 'dovus-yeni': ["NOCHE DE PELEA", "El público se levanta, roba el asalto al final"], 'kariyer-yeni': ["TU CARRERA", "Mánager, campamento, prensa: todo en tus manos"], live: 'EN VIVO', yeni: 'NUEVO', 'canli-vurus': ['PELEAS EN VIVO', 'Pelea en la jaula con tus propias manos'], 'canli-yer': ['LUCHA EN EL SUELO', 'Derríbalo y cierra la sumisión'], kemer: ['MODO CARRERA', 'De la calle al cinturón de la UCC'], 'lig-ring': ['BOXEO · MUAY THAI · LUCHA', 'Pelea en vivo también en el ring'], telefon: ['TU TELÉFONO', 'Tu carrera en el bolsillo'], menu: ['11 MODOS', '11 modos, un solo juego'], genclik: ['CAMINO JUVENIL', 'Empieza a los 12, sé una leyenda'], patron: ['MODO PROMOTOR', 'Crea tu propia promotora'], menajer: ['MODO MÁNAGER', 'Negocia y ganad el cinturón'], hakem: ['MODO ÁRBITRO', 'Dentro de la jaula, tú decides'], banner: ['JUEGO DE CARRERA MMA', 'De la calle al cinturón de la UCC'] },
  pt: { '3d-kafes': ["MODO 3D", "Agora lute numa jaula 3D"], '3d-bitiris': ["CHÃO EM 3D", "Escolha a finalização e aperte"], 'dovus-yeni': ["NOITE DE LUTA", "A torcida levanta, roube o round no final"], 'kariyer-yeni': ["SUA CARREIRA", "Empresário, camp, imprensa: tudo nas suas mãos"], live: 'AO VIVO', yeni: 'NOVO', 'canli-vurus': ['LUTAS AO VIVO', 'Lute no octógono com as próprias mãos'], 'canli-yer': ['JOGO DE CHÃO', 'Derrube e finalize você mesmo'], kemer: ['MODO CARREIRA', 'Das ruas ao cinturão do UCC'], 'lig-ring': ['BOXE · MUAY THAI · LUTA', 'Lute ao vivo no ringue também'], telefon: ['SEU CELULAR', 'Sua carreira no bolso'], menu: ['11 MODOS', '11 modos, um só jogo'], genclik: ['CAMINHO JOVEM', 'Comece aos 12, vire uma lenda'], patron: ['MODO PROMOTOR', 'Crie sua própria organização'], menajer: ['MODO EMPRESÁRIO', 'Negocie e conquistem o cinturão'], hakem: ['MODO ÁRBITRO', 'Dentro do octógono, você decide'], banner: ['JOGO DE CARREIRA MMA', 'Das ruas ao cinturão do UCC'] },
  ru: { '3d-kafes': ["3D-РЕЖИМ", "Теперь бои в 3D-клетке"], '3d-bitiris': ["ПАРТЕР В 3D", "Выбери приём и дожми"], 'dovus-yeni': ["ВЕЧЕР БОЁВ", "Зал встаёт, укради раунд на последних секундах"], 'kariyer-yeni': ["ТВОЯ КАРЬЕРА", "Менеджер, лагерь, пресса: всё в твоих руках"], live: 'ВЖИВУЮ', yeni: 'НОВОЕ', 'canli-vurus': ['БОИ ВЖИВУЮ', 'Дерись в клетке своими руками'], 'canli-yer': ['БОРЬБА В ПАРТЕРЕ', 'Переведи в партер и задуши сам'], kemer: ['РЕЖИМ КАРЬЕРЫ', 'С улицы до пояса UCC'], 'lig-ring': ['БОКС · МУАЙ-ТАЙ · БОРЬБА', 'Дерись вживую и на ринге'], telefon: ['ТВОЙ ТЕЛЕФОН', 'Карьера в кармане'], menu: ['11 РЕЖИМОВ', '11 режимов в одной игре'], genclik: ['ПУТЬ ЮНОСТИ', 'Начни в 12, стань легендой'], patron: ['РЕЖИМ ПРОМОУТЕРА', 'Создай свою организацию'], menajer: ['РЕЖИМ МЕНЕДЖЕРА', 'Торгуйся и берите пояс'], hakem: ['РЕЖИМ РЕФЕРИ', 'В клетке решаешь ты'], banner: ['КАРЬЕРА БОЙЦА ММА', 'С улицы до пояса UCC'] },
  pl: { '3d-kafes': ["TRYB 3D", "Teraz walcz w klatce 3D"], '3d-bitiris': ["PARTER W 3D", "Wybierz kończówkę i dociśnij"], 'dovus-yeni': ["GALA", "Hala wstaje, ukradnij rundę w ostatnich sekundach"], 'kariyer-yeni': ["TWOJA KARIERA", "Menedżer, obóz, prasa: wszystko w twoich rękach"], live: 'NA ŻYWO', yeni: 'NOWOŚĆ', 'canli-vurus': ['WALKI NA ŻYWO', 'Walcz w klatce własnymi rękami'], 'canli-yer': ['PARTER', 'Obal rywala i założ dźwignię'], kemer: ['TRYB KARIERY', 'Z ulicy po pas UCC'], 'lig-ring': ['BOKS · MUAY THAI · ZAPASY', 'Walcz na żywo także w ringu'], telefon: ['TWÓJ TELEFON', 'Kariera w kieszeni'], menu: ['11 TRYBÓW', '11 trybów, jedna gra'], genclik: ['DROGA MŁODZIKA', 'Zacznij w wieku 12 lat'], patron: ['TRYB PROMOTORA', 'Zbuduj własną federację'], menajer: ['TRYB MENEDŻERA', 'Negocjuj i zdobądźcie pas'], hakem: ['TRYB SĘDZIEGO', 'W klatce to ty decydujesz'], banner: ['GRA O KARIERZE MMA', 'Z ulicy po pas UCC'] },
  ja: { '3d-kafes': ["3Dモード", "3Dケージで戦え"], '3d-bitiris': ["3Dグラウンド", "フィニッシュを選んで極めろ"], 'dovus-yeni': ['ファイトナイト', '最後の1秒でラウンドを奪え'], 'kariyer-yeni': ['あなたのキャリア', 'すべての決断はあなた次第'], live: 'ライブ', yeni: 'NEW', 'canli-vurus': ['ライブファイト', '自らの拳でケージを制せ'], 'canli-yer': ['グラウンドの攻防', '倒して、一本を極めろ'], kemer: ['キャリアモード', '路上からUCCのベルトへ'], 'lig-ring': ['ボクシング · ムエタイ · レスリング', 'リングでもライブで戦える'], telefon: ['あなたのスマホ', 'キャリアをポケットに'], menu: ['11のモード', '11のモード、一つのゲーム'], genclik: ['ユースの道', '12歳から始めて伝説になれ'], patron: ['プロモーターモード', '自分の団体を設立しよう'], menajer: ['マネージャーモード', '交渉して頂点へ'], hakem: ['レフェリーモード', 'ケージの中の判断はあなたのもの'], banner: ['MMAキャリアゲーム', '路上からUCCのベルトへ'] },
  it: { '3d-kafes': ["MODALITÀ 3D", "Ora combatti in una gabbia 3D"], '3d-bitiris': ["LOTTA A TERRA 3D", "Scegli la chiusura e stringi"], 'dovus-yeni': ["SERATA DI COMBATTIMENTI", "L'arena si alza, ruba il round all'ultimo secondo"], 'kariyer-yeni': ["LA TUA CARRIERA", "Manager, camp, stampa: tutto nelle tue mani"], live: 'DAL VIVO', yeni: 'NOVITÀ', 'canli-vurus': ['COMBATTIMENTI DAL VIVO', 'Combatti nella gabbia con le tue mani'], 'canli-yer': ['LOTTA A TERRA', 'Portalo giù e chiudi la sottomissione'], kemer: ['MODALITÀ CARRIERA', "Dalla strada alla cintura UCC"], 'lig-ring': ['BOXE · MUAY THAI · LOTTA', 'Combatti dal vivo anche sul ring'], telefon: ['IL TUO TELEFONO', 'La carriera in tasca'], menu: ['11 MODALITÀ', '11 modalità, un solo gioco'], genclik: ['STRADA GIOVANILE', 'Inizia a 12 anni, diventa leggenda'], patron: ['MODALITÀ PROMOTER', 'Fonda la tua organizzazione'], menajer: ['MODALITÀ MANAGER', 'Tratta e vincete la cintura'], hakem: ['MODALITÀ ARBITRO', 'Dentro la gabbia, decidi tu'], banner: ['GIOCO DI CARRIERA MMA', 'Dalla strada alla cintura UCC'] },
  id: { '3d-kafes': ["MODE 3D", "Kini bertarung di kandang 3D"], '3d-bitiris': ["GULAT 3D", "Pilih penyelesaian, kunci rapat"], 'dovus-yeni': ["MALAM PERTARUNGAN", "Penonton berdiri, curi ronde di detik terakhir"], 'kariyer-yeni': ["KARIERMU", "Manajer, kamp, pers: semua di tanganmu"], live: 'LANGSUNG', yeni: 'BARU', 'canli-vurus': ['TARUNG LANGSUNG', 'Bertarung dengan tanganmu sendiri'], 'canli-yer': ['GULAT BAWAH', 'Banting lawan, kunci sendiri'], kemer: ['MODE KARIER', 'Dari jalanan ke sabuk UCC'], 'lig-ring': ['TINJU · MUAY THAI · GULAT', 'Bertarung langsung di ring juga'], telefon: ['PONSELMU', 'Kariermu di saku'], menu: ['11 MODE', '11 mode, satu game'], genclik: ['JALAN MUDA', 'Mulai di usia 12, jadi legenda'], patron: ['MODE PROMOTOR', 'Bangun organisasimu sendiri'], menajer: ['MODE MANAJER', 'Negosiasi dan rebut sabuk'], hakem: ['MODE WASIT', 'Di kandang, kamu yang memutuskan'], banner: ['GAME KARIER MMA', 'Dari jalanan ke sabuk UCC'] },
  ar: { '3d-kafes': ["وضع 3D", "قاتل الآن في قفص ثلاثي الأبعاد"], '3d-bitiris': ["القتال الأرضي 3D", "اختر الإنهاء وأحكم القفل"], 'dovus-yeni': ["ليلة القتال", "الجمهور يقف، اسرق الجولة في الثواني الأخيرة"], 'kariyer-yeni': ["مسيرتك", "المدير والمعسكر والصحافة: كل شيء بيدك"], live: 'مباشر', yeni: 'جديد', 'canli-vurus': ['قتال مباشر', 'قاتل في القفص بيديك'], 'canli-yer': ['القتال الأرضي', 'أسقطه وأحكم القفل بنفسك'], kemer: ['وضع المسيرة', 'من الشارع إلى حزام UCC'], 'lig-ring': ['ملاكمة · مواي تاي · مصارعة', 'قاتل مباشرة في الحلبة أيضاً'], telefon: ['هاتفك', 'مسيرتك في جيبك'], menu: ['11 وضعاً', '11 وضعاً في لعبة واحدة'], genclik: ['طريق الشباب', 'ابدأ في 12 وكن أسطورة'], patron: ['وضع المروّج', 'أسس منظمتك الخاصة'], menajer: ['وضع المدير', 'فاوض واربحا الحزام'], hakem: ['وضع الحكم', 'داخل القفص، القرار لك'], banner: ['لعبة مسيرة MMA', 'من الشارع إلى حزام UCC'] },
  de: { '3d-kafes': ["3D-MODUS", "Jetzt im 3D-Käfig kämpfen"], '3d-bitiris': ["3D-BODENKAMPF", "Wähl den Finish, zieh zu"], 'dovus-yeni': ["KAMPFNACHT", "Die Halle steht, stiehl die Runde in letzter Sekunde"], 'kariyer-yeni': ["DEINE KARRIERE", "Manager, Camp, Presse: alles in deiner Hand"], live: 'LIVE', yeni: 'NEU', 'canli-vurus': ['LIVE-KÄMPFE', 'Kämpfe im Käfig mit eigenen Händen'], 'canli-yer': ['BODENKAMPF', 'Bring ihn zu Boden, setz den Hebel'], kemer: ['KARRIEREMODUS', 'Von der Straße zum UCC-Gürtel'], 'lig-ring': ['BOXEN · MUAY THAI · RINGEN', 'Kämpfe live auch im Ring'], telefon: ['DEIN HANDY', 'Deine Karriere in der Tasche'], menu: ['11 MODI', '11 Modi, ein Spiel'], genclik: ['JUGENDWEG', 'Starte mit 12, werde Legende'], patron: ['PROMOTER-MODUS', 'Gründe deine eigene Liga'], menajer: ['MANAGER-MODUS', 'Verhandle und holt den Gürtel'], hakem: ['SCHIEDSRICHTER', 'Im Käfig entscheidest du'], banner: ['MMA KARRIERESPIEL', 'Von der Straße zum UCC-Gürtel'] },
  fr: { '3d-kafes': ["MODE 3D", "Combats maintenant dans une cage 3D"], '3d-bitiris': ["SOL EN 3D", "Choisis ta finition, serre"], 'dovus-yeni': ["SOIRÉE DE COMBAT", "La salle se lève, vole le round au dernier moment"], 'kariyer-yeni': ["TA CARRIÈRE", "Manager, camp, presse : tout est entre tes mains"], live: 'EN DIRECT', yeni: 'NOUVEAU', 'canli-vurus': ['COMBATS EN DIRECT', 'Combats dans la cage de tes mains'], 'canli-yer': ['COMBAT AU SOL', 'Amène-le au sol, place la clé'], kemer: ['MODE CARRIÈRE', 'De la rue à la ceinture UCC'], 'lig-ring': ['BOXE · MUAY THAI · LUTTE', 'Combats en direct sur le ring aussi'], telefon: ['TON TÉLÉPHONE', 'Ta carrière dans ta poche'], menu: ['11 MODES', '11 modes, un seul jeu'], genclik: ['VOIE DE LA JEUNESSE', 'Commence à 12 ans, deviens une légende'], patron: ['MODE PROMOTEUR', 'Fonde ta propre organisation'], menajer: ['MODE MANAGER', 'Négocie et gagnez la ceinture'], hakem: ['MODE ARBITRE', 'Dans la cage, tu décides'], banner: ['JEU DE CARRIÈRE MMA', 'De la rue à la ceinture UCC'] },
}[lang];

// Boks Modu kareleri (1.3.26)
const BOX = {"tr": {"boks-3d": ["BOKS MODU", "Ringe çık, dört kemeri birleştir"], "boks-yere": ["BOKS · 3D", "Yere indir, hakem saysın"]}, "en": {"boks-3d": ["BOXING MODE", "Step into the ring, unify four belts"], "boks-yere": ["BOXING · 3D", "Drop him, let the ref count"]}, "es": {"boks-3d": ["MODO BOXEO", "Sube al ring, unifica cuatro cinturones"], "boks-yere": ["BOXEO · 3D", "A la lona, que cuente el árbitro"]}, "pt": {"boks-3d": ["MODO BOXE", "Suba no ringue, unifique quatro cinturões"], "boks-yere": ["BOXE · 3D", "Derrube e deixe o juiz contar"]}, "ru": {"boks-3d": ["РЕЖИМ БОКСА", "Выходи на ринг, объедини четыре пояса"], "boks-yere": ["БОКС · 3D", "Нокдаун — рефери считает"]}, "pl": {"boks-3d": ["TRYB BOKSU", "Wejdź na ring, zunifikuj cztery pasy"], "boks-yere": ["BOKS · 3D", "Na deski, niech sędzia liczy"]}, "de": {"boks-3d": ["BOX-MODUS", "Ab in den Ring, vereine vier Gürtel"], "boks-yere": ["BOXEN · 3D", "Zu Boden, der Ringrichter zählt"]}, "fr": {"boks-3d": ["MODE BOXE", "Monte sur le ring, unifie quatre ceintures"], "boks-yere": ["BOXE · 3D", "Au tapis, l'arbitre compte"]}, "it": {"boks-3d": ["MODALITÀ BOXE", "Sali sul ring, unifica quattro cinture"], "boks-yere": ["BOXE · 3D", "Al tappeto, l'arbitro conta"]}, "id": {"boks-3d": ["MODE TINJU", "Naik ring, satukan empat sabuk"], "boks-yere": ["TINJU · 3D", "Jatuhkan dia, wasit menghitung"]}, "ar": {"boks-3d": ["وضع الملاكمة", "اصعد الحلبة ووحّد أربعة أحزمة"], "boks-yere": ["ملاكمة · 3D", "أسقطه والحكم يعدّ"]}, "ja": {"boks-3d": ["ボクシングモード", "4本のベルトを統一"], "boks-yere": ["ボクシング · 3D", "ダウンを奪え"]}};
Object.assign(TX, BOX[lang] ?? BOX.en);

const b64 = (p) => readFileSync(p).toString('base64');
const gf = (f) => b64(`${root}/node_modules/@expo-google-fonts/${f}`);
const FONTS = `@font-face{font-family:Os;src:url(data:font/ttf;base64,${gf('oswald/700Bold/Oswald_700Bold.ttf')})}
@font-face{font-family:InB;src:url(data:font/ttf;base64,${gf('inter/800ExtraBold/Inter_800ExtraBold.ttf')})}
@font-face{font-family:In;src:url(data:font/ttf;base64,${gf('inter/600SemiBold/Inter_600SemiBold.ttf')})}
@font-face{font-family:Ar;font-weight:800;src:url(data:font/woff2;base64,${b64(`${root}/store/brand/fonts/cairo-arabic-800-normal.woff2`)})}
@font-face{font-family:ArS;font-weight:600;src:url(data:font/woff2;base64,${b64(`${root}/store/brand/fonts/cairo-arabic-600-normal.woff2`)})}`;
// Arapça başlıklarda Cairo, Latin/Kiril harflerde Oswald
// Japonca: Latin harfler Oswald/Inter, kana ve kanji sistemdeki Noto Sans CJK JP (kalın)
const JA = lang === 'ja' ? ",'Noto Sans CJK JP'" : '';
const HEAD = RTL ? 'Ar,Os' : `Os${JA}`;
const TAGF = RTL ? 'Ar,InB' : `InB${JA}`;
const ICON = b64(`${root}/assets/splash-icon.png`);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const g = await browser.newPage();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const frame = async (FW, FH, out, names) => {
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) if (/^\d\d-.*\.png$/.test(f)) unlinkSync(`${out}/${f}`);
  await g.setViewport({ width: FW, height: FH, deviceScaleFactor: 1 });
  const K = FW / 1290;
  const capH = Math.round(FH * 0.25);
  const ph = FH - capH - Math.round(60 * K);
  const pw = Math.round((ph * 390) / 844);
  let n = 0;
  for (const name of names) {
    const file = `${raw}/${name}.png`;
    if (!existsSync(file)) { console.log('  ! yok:', lang, name); continue; }
    const [tag, cap] = TX[name];
    const live = LIVE.has(name);
    const isNew = NEW.has(name);
    const len = [...cap].length;
    const big = RTL ? (len > 22 ? 112 : 132) : len > 32 ? 104 : len > 26 ? 118 : len > 20 ? 134 : 150;
    const bigF = lang === 'ja' && len > 6 ? Math.min(big, 112) : big;
    const accent = live ? '#ff3b4a' : '#f4c04e';
    await g.setContent(`<html lang="${lang}" dir="${RTL ? 'rtl' : 'ltr'}"><head><style>${FONTS}
*{margin:0;box-sizing:border-box}
body{width:${FW}px;height:${FH}px;overflow:hidden;position:relative;font-family:In;
 background:radial-gradient(70% 38% at 50% 12%,${live ? 'rgba(230,57,70,.55)' : 'rgba(244,192,78,.35)'} 0%,rgba(0,0,0,0) 70%),radial-gradient(120% 60% at 50% 110%,#3a0d12 0%,rgba(0,0,0,0) 60%),linear-gradient(180deg,#141012 0%,#0a0809 100%)}
.cage{position:absolute;inset:0;opacity:.07;background-image:linear-gradient(45deg,#fff 2px,transparent 2px),linear-gradient(-45deg,#fff 2px,transparent 2px);background-size:${Math.round(70 * K)}px ${Math.round(70 * K)}px}
.beam{position:absolute;top:-10%;width:${Math.round(380 * K)}px;height:70%;background:linear-gradient(180deg,rgba(255,240,210,.16),rgba(255,240,210,0));filter:blur(${Math.round(20 * K)}px)}
.top{position:absolute;left:${Math.round(70 * K)}px;right:${Math.round(70 * K)}px;top:${Math.round(100 * K)}px;height:${capH - Math.round(100 * K)}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.tag{display:flex;align-items:center;gap:${Math.round(18 * K)}px;font-family:${TAGF};font-weight:800;font-size:${Math.round(48 * K)}px;letter-spacing:${RTL ? 0 : Math.round(6 * K)}px;color:${accent};margin-bottom:${Math.round(22 * K)}px}
.pill{display:flex;align-items:center;gap:${Math.round(12 * K)}px;background:${accent};color:${live ? '#fff' : '#1a1206'};border-radius:${Math.round(40 * K)}px;padding:${Math.round(8 * K)}px ${Math.round(24 * K)}px;letter-spacing:${RTL ? 0 : Math.round(4 * K)}px}
.dot{width:${Math.round(20 * K)}px;height:${Math.round(20 * K)}px;border-radius:50%;background:#fff;box-shadow:0 0 ${Math.round(16 * K)}px #fff}
.cap{font-family:${HEAD};font-weight:800;font-size:${Math.round(bigF * K)}px;line-height:${RTL ? 1.25 : 1.04};color:#fff;${RTL ? '' : 'transform:skewX(-7deg);text-transform:uppercase;'}text-shadow:0 ${Math.round(6 * K)}px ${Math.round(30 * K)}px rgba(0,0,0,.6)}
.ph{position:absolute;left:${Math.round((FW - pw) / 2)}px;top:${capH}px;width:${pw}px;height:${ph}px;border-radius:${Math.round(80 * K)}px;padding:${Math.round(14 * K)}px;background:linear-gradient(145deg,#3a3437,#0d0b0c);box-shadow:0 0 0 ${Math.round(3 * K)}px ${live ? 'rgba(255,59,74,.55)' : 'rgba(244,192,78,.45)'},0 ${Math.round(40 * K)}px ${Math.round(140 * K)}px ${live ? 'rgba(230,57,70,.45)' : 'rgba(0,0,0,.7)'}}
.ph img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:${Math.round(66 * K)}px;display:block}
</style></head><body>
<div class="cage"></div>
<div class="beam" style="left:${Math.round(80 * K)}px;transform:rotate(14deg)"></div>
<div class="beam" style="right:${Math.round(80 * K)}px;transform:rotate(-14deg)"></div>
<div class="top"><div class="tag">${live ? `<span class="pill"><span class="dot"></span>${TX.live}</span>` : isNew ? `<span class="pill">${TX.yeni}</span>` : ''}<span>${tag}</span></div><div class="cap">${cap}</div></div>
<div class="ph"><img src="data:image/png;base64,${b64(file)}"/></div>
</body></html>`);
    await sleep(250);
    n++;
    await g.screenshot({ path: `${out}/${String(n).padStart(2, '0')}-${name}.png` });
  }
  console.log('🖼️', lang, out.split('/store/')[1], n);
};
await frame(1290, 2796, `${root}/store/graphics-ios/${lang}`, ORDER);
// Google Play en fazla 8 telefon görseli
await frame(1080, 1920, `${root}/store/graphics/${lang}`, ORDER.slice(0, 8));

// Google Play tanıtım görseli 1024×500: telefon ve kemer
const A = b64(existsSync(`${raw}/3d-kafes.png`) ? `${raw}/3d-kafes.png` : `${raw}/telefon.png`);
const B = existsSync(`${raw}/boks-3d.png`) ? b64(`${raw}/boks-3d.png`) : existsSync(`${raw}/kemer.png`) ? b64(`${raw}/kemer.png`) : A;
await g.setViewport({ width: 1024, height: 500, deviceScaleFactor: 1 });
await g.setContent(`<html lang="${lang}" dir="${RTL ? 'rtl' : 'ltr'}"><head><style>${FONTS}
*{margin:0;box-sizing:border-box}
body{width:1024px;height:500px;overflow:hidden;position:relative;font-family:In;background:radial-gradient(60% 90% at 25% 40%,rgba(230,57,70,.5) 0%,rgba(0,0,0,0) 70%),linear-gradient(180deg,#141012,#0a0809)}
.cage{position:absolute;inset:0;opacity:.07;background-image:linear-gradient(45deg,#fff 1px,transparent 1px),linear-gradient(-45deg,#fff 1px,transparent 1px);background-size:34px 34px}
.l{position:absolute;${RTL ? 'right' : 'left'}:56px;top:64px;width:500px;text-align:${RTL ? 'right' : 'left'}}
.logo{width:110px;filter:drop-shadow(0 10px 24px rgba(230,57,70,.5))}
.yol{font-family:Os;font-size:118px;line-height:1;color:#ff3b4a;letter-spacing:12px;transform:skewX(-8deg);margin-top:4px;direction:ltr;text-align:${RTL ? 'right' : 'left'}}
.b1{font-family:${HEAD};font-weight:800;font-size:${RTL ? 40 : 44}px;color:#fff;${RTL ? '' : 'transform:skewX(-8deg);'}margin-top:6px}
.b2{font-family:${TAGF};font-weight:800;font-size:22px;color:#f4c04e;margin-top:12px}
.p{position:absolute;top:38px;width:206px;height:446px;border-radius:30px;padding:7px;background:linear-gradient(145deg,#3a3437,#0d0b0c);box-shadow:0 0 0 2px rgba(255,59,74,.5),0 24px 60px rgba(230,57,70,.4)}
.p img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:24px}
</style></head><body><div class="cage"></div>
<div class="l"><img class="logo" src="data:image/png;base64,${ICON}"/><div class="yol">YOL</div><div class="b1">${TX.banner[0]}</div><div class="b2">${TX.banner[1]}</div></div>
<div class="p" style="${RTL ? 'left:60px' : 'left:570px'};transform:rotate(-4deg)"><img src="data:image/png;base64,${A}"/></div>
<div class="p" style="${RTL ? 'left:280px' : 'left:790px'};top:18px;transform:rotate(4deg)"><img src="data:image/png;base64,${B}"/></div>
</body></html>`);
await sleep(300);
await g.screenshot({ path: `${root}/store/graphics/${lang}/tanitim-1024x500.png` });
await browser.close();
