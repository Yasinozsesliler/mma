# 1.3.8 ASO yenilemesi: App Store adı, alt başlık, anahtar kelimeler, tanıtım metni; Google Play başlık, kısa ve uzun açıklama.
# Mevcut uzun açıklamaların giriş + YENİ bölümü değişir, dil satırı güncellenir; ar, de, fr için yeni sayfa eklenir.
# Çalıştırma: python3 scripts/aso-1.3.8.py
import json, re, sys

AS = json.load(open('store/appstore.json'))
PL = json.load(open('store/listing.json'))
LANGS_LINE = '• Türkçe, English, Español, Português, Русский, Polski, Deutsch, Français, Italiano, Bahasa Indonesia, العربية'

# [App Store yerel ayarı, Play yerel ayarı, ad (≤30), alt başlık (≤30), anahtar kelimeler (≤100), tanıtım (≤170), Play kısa (≤80), giriş + YENİ]
D = {
 'tr': ['tr', 'tr-TR', 'YOL: MMA Dövüş & Kariyer Oyunu', 'Canlı Kafes Dövüşü, Simülatör',
   'boks,güreş,kickboks,muay thai,şampiyon,nakavt,jiu jitsu,menajer,antrenör,hakem,patron,dövüşçü,kemer',
   'Kafeste kendi elinle dövüş: rauntları canlı oyna, yere indir, nakavtı sen vur. Telefon, Menajer ve Patron Modu, 4 dövüş sporu ligi. Güç satılmaz.',
   'Kafeste kendi elinle dövüş: canlı MMA, boks, muay thai, kariyer ve menajerlik.',
   """Kafeste kendi elinle dövüş! YOL, rauntları gerçek zamanlı oynadığın, kafes dışında her kararın kariyerini değiştirdiği bir MMA dövüş ve kariyer oyunu. Sıfırdan başla, UCC kemerine uzan.

🆕 YENİ
• Telefon: mesajlar, gelen aramalar, tartı, rakip klipleri, bahis oranları, akıllı saat ve galeri tek cepte
• Menajer Modu: dövüşçü yönet, pazarlık yap, kemeri birlikte kazanın
• Patron Modu: kendi organizasyonunu kur, kartı sen belirle
• 4 dövüş sporu ligi: boks, muay thai, grappling ve güreş, ringde de canlı
• Gençlik Yolu: 12 yaşında başla, 18'inde MMA'ya geç
• Arapça dil desteği

"""],
 'en': ['en-US', 'en-US', 'YOL: MMA Fighter Career Game', 'Live Cage Fights & Boxing Sim',
   'fighting,wrestling,kickboxing,muay thai,manager,promoter,champion,knockout,bjj,grappling,coach,belt',
   'Fight in the cage with your own hands: play rounds live, take it down, land the knockout. Phone, Manager and Promoter Mode, 4 combat leagues. No pay-to-win.',
   'Fight live with your own hands: MMA career, boxing, muay thai, manager & more.',
   """Fight in the cage with your own hands! YOL is an MMA fighting and career game where you play every round in real time and every choice outside the cage shapes your career. Start from nothing and reach for the UCC belt.

🆕 NEW
• Your phone: messages, incoming calls, scale, opponent clips, betting odds, smartwatch and gallery in your pocket
• Manager Mode: run fighters, cut deals, win the belt together
• Promoter Mode: build your own promotion and book the card
• 4 combat sports leagues: boxing, muay thai, grappling and wrestling, live in the ring too
• Youth Road: start at 12, move to MMA at 18
• Arabic language

"""],
 'es': ['es-ES', 'es-ES', 'YOL: Juego de Peleas MMA', 'Carrera de luchador en vivo',
   'lucha,jaula,boxeo,kickboxing,muay thai,campeón,nocaut,jiu jitsu,mánager,entrenador,árbitro,cinturón',
   'Pelea en la jaula con tus propias manos: rondas en vivo, derribos y nocauts. Teléfono, Modo Mánager y Promotor, 4 ligas de combate. Sin pagar para ganar.',
   'Pelea en vivo con tus manos: carrera MMA, boxeo, muay thai, mánager y más.',
   """¡Pelea en la jaula con tus propias manos! YOL es un juego de peleas y carrera de MMA en el que juegas cada ronda en tiempo real y cada decisión fuera de la jaula cambia tu carrera. Empieza desde cero y alcanza el cinturón de la UCC.

🆕 NOVEDADES
• Tu teléfono: mensajes, llamadas, báscula, clips del rival, cuotas, reloj inteligente y galería en tu bolsillo
• Modo Mánager: dirige luchadores, negocia y ganad el cinturón juntos
• Modo Promotor: crea tu propia promotora y arma la cartelera
• 4 ligas de deportes de combate: boxeo, muay thai, grappling y lucha, también en vivo en el ring
• Camino Juvenil: empieza a los 12 y pasa a MMA a los 18
• Idioma árabe

"""],
 'pt': ['pt-BR', 'pt-BR', 'YOL: Jogo de Luta MMA', 'Carreira de lutador ao vivo',
   'octógono,boxe,jiu jitsu,muay thai,campeão,nocaute,kickboxing,empresário,treinador,árbitro,cinturão',
   'Lute no octógono com as próprias mãos: rounds ao vivo, quedas e nocautes. Celular, Modo Empresário e Promotor, 4 ligas de luta. Sem pagar para ganhar.',
   'Lute ao vivo com as próprias mãos: carreira MMA, boxe, muay thai e empresário.',
   """Lute no octógono com as próprias mãos! YOL é um jogo de luta e carreira de MMA em que você joga cada round em tempo real e cada decisão fora do octógono muda sua carreira. Comece do zero e conquiste o cinturão do UCC.

🆕 NOVIDADES
• Seu celular: mensagens, ligações, balança, clipes do rival, odds, relógio inteligente e galeria no bolso
• Modo Empresário: gerencie lutadores, negocie e conquistem o cinturão juntos
• Modo Promotor: crie sua organização e monte o card
• 4 ligas de esportes de combate: boxe, muay thai, grappling e luta livre, ao vivo no ringue também
• Caminho Jovem: comece aos 12 e vá para o MMA aos 18
• Idioma árabe

"""],
 'ru': ['ru', 'ru-RU', 'YOL: Бои ММА и карьера бойца', 'Симулятор: клетка, бокс, лиги',
   'mma,бои без правил,борьба,кикбоксинг,муай тай,чемпион,нокаут,джиу джитсу,менеджер,тренер,рефери,пояс',
   'Дерись в клетке своими руками: раунды в реальном времени, тейкдауны и нокауты. Телефон, режимы менеджера и промоутера, 4 лиги. Без pay-to-win.',
   'Дерись сам в реальном времени: карьера в ММА, бокс, муай-тай и менеджер.',
   """Дерись в клетке своими руками! YOL — игра про бои и карьеру в ММА, где каждый раунд идёт в реальном времени, а каждое решение за пределами клетки меняет твою карьеру. Начни с нуля и дотянись до пояса UCC.

🆕 НОВОЕ
• Твой телефон: сообщения, звонки, весы, клипы соперника, коэффициенты, смарт-часы и галерея в кармане
• Режим менеджера: веди бойцов, торгуйся и берите пояс вместе
• Режим промоутера: создай свою организацию и собери кард
• 4 лиги единоборств: бокс, муай-тай, грэпплинг и борьба, и в ринге тоже вживую
• Путь юности: начни в 12 лет, перейди в ММА в 18
• Арабский язык

"""],
 'pl': ['pl', 'pl-PL', 'YOL: Gra MMA i Kariera', 'Walki w klatce na żywo, boks',
   'walka,zawodnik,zapasy,kickboxing,muay thai,mistrz,nokaut,jiu jitsu,menedżer,trener,sędzia,promotor',
   'Walcz w klatce własnymi rękami: rundy na żywo, obalenia i nokauty. Telefon, Tryb Menedżera i Promotora, 4 ligi sportów walki. Bez pay-to-win.',
   'Walcz na żywo własnymi rękami: kariera MMA, boks, muay thai, menedżer i więcej.',
   """Walcz w klatce własnymi rękami! YOL to gra o walkach i karierze MMA, w której każdą rundę rozgrywasz na żywo, a każda decyzja poza klatką zmienia twoją karierę. Zacznij od zera i sięgnij po pas UCC.

🆕 NOWOŚCI
• Twój telefon: wiadomości, połączenia, waga, klipy rywala, kursy, smartwatch i galeria w kieszeni
• Tryb Menedżera: prowadź zawodników, negocjuj i zdobądźcie pas razem
• Tryb Promotora: zbuduj własną federację i ułóż kartę walk
• 4 ligi sportów walki: boks, muay thai, grappling i zapasy, także na żywo w ringu
• Droga Młodzika: zacznij w wieku 12 lat, przejdź do MMA w wieku 18
• Język arabski

"""],
 'it': ['it', 'it-IT', 'YOL: Gioco di Lotta MMA', 'Carriera da lottatore dal vivo',
   'combattimento,gabbia,boxe,kickboxing,muay thai,campione,knockout,manager,allenatore,arbitro,cintura',
   'Combatti nella gabbia con le tue mani: round dal vivo, atterramenti e knockout. Telefono, Modalità Manager e Promoter, 4 leghe. Niente pay-to-win.',
   'Combatti dal vivo con le tue mani: carriera MMA, boxe, muay thai e manager.',
   """Combatti nella gabbia con le tue mani! YOL è un gioco di lotta e carriera MMA in cui giochi ogni round in tempo reale e ogni scelta fuori dalla gabbia plasma la tua carriera. Parti da zero e punta alla cintura UCC.

🆕 NOVITÀ
• Il tuo telefono: messaggi, chiamate, bilancia, clip dell'avversario, quote, smartwatch e galleria in tasca
• Modalità Manager: gestisci lottatori, tratta e vincete la cintura insieme
• Modalità Promoter: fonda la tua organizzazione e crea la card
• 4 leghe di sport da combattimento: boxe, muay thai, grappling e lotta, dal vivo anche sul ring
• Strada Giovanile: inizia a 12 anni, passa alle MMA a 18
• Lingua araba

"""],
 'id': ['id', 'id', 'YOL: Game Tarung MMA', 'Karier petarung & tinju live',
   'kandang,gulat,kickboxing,muay thai,juara,knockout,bjj,manajer,pelatih,wasit,promotor,sabuk,bela diri',
   'Bertarung di kandang dengan tanganmu sendiri: ronde langsung, bantingan, dan KO. Ponsel, Mode Manajer & Promotor, 4 liga tarung. Tanpa pay-to-win.',
   'Bertarung langsung dengan tanganmu: karier MMA, tinju, muay thai & manajer.',
   """Bertarung di kandang dengan tanganmu sendiri! YOL adalah game tarung dan karier MMA di mana kamu memainkan setiap ronde secara langsung dan setiap pilihan di luar kandang membentuk kariermu. Mulai dari nol dan raih sabuk UCC.

🆕 BARU
• Ponselmu: pesan, panggilan masuk, timbangan, klip lawan, odds, jam pintar, dan galeri di sakumu
• Mode Manajer: kelola petarung, negosiasi, dan rebut sabuk bersama
• Mode Promotor: bangun organisasimu sendiri dan susun kartu laga
• 4 liga olahraga tarung: tinju, muay thai, grappling, dan gulat, langsung di ring juga
• Jalan Muda: mulai di usia 12, pindah ke MMA di usia 18
• Bahasa Arab

"""],
}

# Yeni diller: tam açıklama
NEW_FULL = {
 'ar': ['ar-SA', 'ar', 'YOL: لعبة قتال MMA ومسيرة', 'قتال حي في القفص وملاكمة',
   'ملاكمة,مصارعة,كيك بوكسينغ,مواي تاي,بطل,ضربة قاضية,جوجيتسو,مدير,مدرب,حكم,حزام,فنون قتالية,مقاتل',
   'قاتل في القفص بيديك: العب الجولات مباشرة، وأسقط خصمك، ووجّه الضربة القاضية بنفسك. الهاتف، ووضع المدير والمروّج، و4 دوريات قتال. بلا دفع للفوز.',
   'قاتل مباشرة بيديك: مسيرة MMA، وملاكمة، ومواي تاي، ووضع المدير والمزيد.',
   """قاتل في القفص بيديك! YOL لعبة قتال ومسيرة في فنون القتال المختلطة تلعب فيها كل جولة في الوقت الحقيقي، وكل قرار خارج القفص يغيّر مسيرتك. ابدأ من الصفر واصعد حتى حزام UCC.

🆕 جديد
• هاتفك: الرسائل، والمكالمات الواردة، والميزان، ومقاطع الخصم، واحتمالات المراهنات، والساعة الذكية، والألبوم في جيبك
• وضع المدير: أدر المقاتلين، وفاوض، واربحا الحزام معاً
• وضع المروّج: أسس منظمتك الخاصة واصنع البطاقة بنفسك
• 4 دوريات لرياضات القتال: الملاكمة، والمواي تاي، والقتال الأرضي، والمصارعة، ومباشرة في الحلبة أيضاً
• طريق الشباب: ابدأ في سن 12، وانتقل إلى MMA في 18
• اللغة العربية

🥊 قتال مباشر
العب الجولات في الوقت الحقيقي: لكمة مستقيمة، ولكمة خلفية، وركلة، ومراوغة، وحراسة. اقرأ هجوم خصمك، وراوغ في اللحظة المناسبة، واضرب مضاداً. اندفع للإسقاط أو تصدَّ له؛ اضرب من الأعلى، وأحكم الإخضاع، أو أفلت من الأسفل. لا تحب ألعاب ردود الفعل؟ اختر خطتك في وضع "شاهد التكتيكات" وتابع النزال.

🎬 ليلة النزال
ادخل الكواليس، وشاهد مكانك في البطاقة، وامشِ إلى القفص تحت الأضواء عندما يحين دورك. تكلم في المؤتمر الصحفي، وواجه خصمك وجهاً لوجه، وشاهد الضربات القاضية بالحركة البطيئة، وطارد مكافأة أداء الليلة.

🏋️ أدر معسكرك
اختر جنسيتك وفئة وزنك وخلفيتك القتالية: ملاكمة، أو مواي تاي، أو مصارعة، أو جوجيتسو برازيلي، أو سامبو، أو جودو، أو كيوكوشن، أو كيك بوكسينغ، أو قتال شوارع. ضع خطة معسكرك؛ تمضي الأسابيع وحدها وتقرر أنت في اللحظات الحاسمة. صدّق إشاعات معسكر خصمك أو شكّك فيها، واخفض وزنك بنفسك في آخر 48 ساعة.

🏆 من الهواة إلى بطل العالم
احترف عبر الجائزة الكبرى الصاعدة، واصعد من المنظمات الإقليمية إلى أكبر مسرح في العالم. ارتقِ في التصنيف، واربح الأحزمة، ودافع عن لقبك، وادخل قاعة المشاهير. الخصوم الذين تهزمهم يواصلون مسيراتهم أيضاً: قد يصبح أحدهم بطلاً يوماً ما.

📖 قصص وقرارات
شريك تدريب خائن، ومدرب أسطوري، وفتى من حيّك… قصص تتقدم فصلاً بفصل، ورابطة ثقة مع مدربك، وعروض أفلام وإعلانات، ورسائل معجبين، ومفترقات طرق كبرى تقسم مسيرتك إلى عصور.

🏠 الحياة خارج القفص
اشترِ بيتاً وعلّق أحزمتك على الجدار. تزوج، وشاهد خطوات طفلك الأولى، ودع مدينتك تسمّي شارعاً باسمك. اذهب في عطلات، واعتنِ بجسدك، وأدر وسائل التواصل والرعاة.

🏛️ المجموعة
متحف مليء بتذكارات النزالات، وألبوم بطاقات المقاتلين الذين هزمتهم، وجواز سفر مليء بأختام المدن، ومجموعة فاخرة تتغير قيمتها كل أسبوع، و111 إنجازاً.

⚔️ التحديات
ابدأ بصعوبة سهلة أو عادية أو أسطورة، واختبر نفسك في أوضاع التحدي. شارك نتيجتك في "نزال اليوم"، وهو نفسه للجميع كل يوم.

✨ المميزات
• قتال مباشر في الوقت الحقيقي أو وضع التكتيك
• ليلة نزال سينمائية، وكواليس، وإعادات للضربات القاضية
• فصول قصصية وقرارات دائمة
• غريم لدود، ووضع الأجيال، والعودة من الاعتزال
• وضع المدير، ووضع المروّج، ووضع المدرب، ووضع الحكم
• ملصقات نزالات وبطاقات مسيرة قابلة للمشاركة
• الخزانة: شورتات، وقفازات، وأحزمة، وموسيقى دخول وتأثيرات. بلا دفع للفوز
• قابلة للعب دون اتصال
""" + LANGS_LINE + """

جميع المنظمات والأشخاص والعلامات التجارية في اللعبة خيالية."""],
 'de': ['de-DE', 'de-DE', 'YOL: MMA Kampfspiel & Karriere', 'Live-Käfigkämpfe, Boxen, Sim',
   'kampf,ringen,kickboxen,muay thai,champion,knockout,bjj,manager,promoter,trainer,gürtel,mma spiel',
   'Kämpfe im Käfig mit deinen eigenen Händen: Runden live, Takedowns und Knockouts. Handy, Manager- und Promoter-Modus, 4 Kampfsportligen. Kein Pay-to-win.',
   'Kämpfe live mit deinen Händen: MMA-Karriere, Boxen, Muay Thai, Manager und mehr.',
   """Kämpfe im Käfig mit deinen eigenen Händen! YOL ist ein MMA-Kampf- und Karrierespiel, in dem du jede Runde in Echtzeit spielst und jede Entscheidung außerhalb des Käfigs deine Karriere formt. Starte bei null und hol dir den UCC-Gürtel.

🆕 NEU
• Dein Handy: Nachrichten, Anrufe, Waage, Gegnerclips, Wettquoten, Smartwatch und Galerie in der Tasche
• Manager-Modus: führe Kämpfer, verhandle Verträge, holt den Gürtel gemeinsam
• Promoter-Modus: gründe deine eigene Organisation und stelle die Fight Card zusammen
• 4 Kampfsportligen: Boxen, Muay Thai, Grappling und Ringen, auch live im Ring
• Jugendweg: starte mit 12, wechsle mit 18 ins MMA
• Arabisch als Sprache

🥊 LIVE-KÄMPFE
Spiele Runden in Echtzeit: Jab, Gerade, Kick, Ausweichen und Deckung. Lies den Angriff deines Gegners, weiche im richtigen Moment aus und konter. Geh zum Takedown oder sprawle; schlag von oben, setz Submissions an oder befrei dich von unten. Keine Lust auf Reflexspiele? Wähle im Modus "Taktik ansehen" deinen Plan und schau dem Kampf zu.

🎬 KAMPFNACHT
Geh hinter die Kulissen, sieh deinen Platz auf der Card und lauf unter den Scheinwerfern zum Käfig, wenn du dran bist. Sag deine Meinung auf der Pressekonferenz, geh Face-to-Face, sieh Knockouts in Zeitlupe und jag den Bonus für die Performance of the Night.

🏋️ FÜHRE DEIN CAMP
Wähle Nationalität, Gewichtsklasse und Kampfhintergrund: Boxen, Muay Thai, Ringen, BJJ, Sambo, Judo, Kyokushin, Kickboxen oder Straße. Stell deinen Campplan auf; die Wochen laufen von selbst und du entscheidest in den wichtigen Momenten. Glaube oder bezweifle die Gerüchte aus dem Camp deines Gegners und mach dein Gewicht in den letzten 48 Stunden selbst.

🏆 VOM AMATEUR ZUM WELTMEISTER
Werde über den Rising Grand Prix Profi, steig von regionalen Organisationen auf die größte Bühne der Welt auf. Klettere im Ranking, gewinne Gürtel, verteidige deinen Titel und zieh in die Hall of Fame ein. Die Kämpfer, die du besiegst, machen auch weiter: einer von ihnen wird vielleicht eines Tages Champion.

📖 GESCHICHTEN UND ENTSCHEIDUNGEN
Ein verräterischer Trainingspartner, ein legendärer Trainer, ein Kind aus deinem Viertel… Geschichten in Kapiteln, ein Vertrauensband mit deinem Trainer, Film- und Werbeangebote, Fanbriefe und große Weggabelungen, die deine Karriere in Epochen teilen.

🏠 LEBEN AUSSERHALB DES KÄFIGS
Hol dir ein Zuhause und häng deine Gürtel an die Wand. Heirate, sieh die ersten Schritte deines Kindes und lass deine Heimatstadt eine Straße nach dir benennen. Mach Urlaub, pfleg deinen Körper, manage Social Media und Sponsoren.

🏛️ SAMMLUNG
Ein Museum voller Kampferinnerungen, ein Kartenalbum der Kämpfer, die du besiegt hast, ein Reisepass voller Stadtstempel, eine Luxussammlung mit wöchentlich wechselndem Wert und 111 Erfolge.

⚔️ HERAUSFORDERUNGEN
Starte auf Leicht, Normal oder Legende und teste dich in Herausforderungsmodi. Teile deinen Score im täglichen "Kampf des Tages", der für alle gleich ist.

✨ FEATURES
• Echtzeit-Live-Kämpfe oder Taktikmodus
• Cineastische Kampfnacht, Backstage und Knockout-Wiederholungen
• Story-Kapitel und dauerhafte Entscheidungen
• Erzrivale, Generationsmodus und Comebacks nach dem Rücktritt
• Manager-, Promoter-, Trainer- und Schiedsrichter-Modus
• Teilbare Kampfposter und Karrierekarten
• Spind: Shorts, Handschuhe, Gürtel, Einlaufmusik und Effekte. Kein Pay-to-win
• Offline spielbar
""" + LANGS_LINE + """

Alle Organisationen, Personen und Marken im Spiel sind fiktiv."""],
 'fr': ['fr-FR', 'fr-FR', 'YOL: Jeu de Combat MMA', 'Carrière de combattant en live',
   'lutte,cage,kickboxing,muay thai,champion,ko,jiu jitsu,manager,promoteur,entraîneur,arbitre,ceinture',
   "Combats dans la cage de tes propres mains : rounds en direct, amenées au sol et KO. Téléphone, modes Manager et Promoteur, 4 ligues. Pas de pay-to-win.",
   'Combats en direct de tes mains : carrière MMA, boxe, muay thai, manager et plus.',
   """Combats dans la cage de tes propres mains ! YOL est un jeu de combat et de carrière MMA où tu joues chaque round en temps réel et où chaque choix hors de la cage façonne ta carrière. Pars de zéro et décroche la ceinture UCC.

🆕 NOUVEAU
• Ton téléphone : messages, appels, balance, vidéos de l'adversaire, cotes, montre connectée et galerie dans ta poche
• Mode Manager : gère des combattants, négocie et gagnez la ceinture ensemble
• Mode Promoteur : fonde ta propre organisation et compose la carte
• 4 ligues de sports de combat : boxe, muay thai, grappling et lutte, en direct sur le ring aussi
• Voie de la jeunesse : commence à 12 ans, passe au MMA à 18
• Langue arabe

🥊 COMBATS EN DIRECT
Joue les rounds en temps réel : jab, direct, coup de pied, esquive et garde. Lis l'attaque de ton adversaire, esquive au bon moment et contre. Tente l'amenée au sol ou sprawle ; frappe du dessus, place une soumission ou échappe-toi par le bas. Pas fan des jeux de réflexes ? Choisis ton plan en mode « Regarder la tactique » et suis le combat.

🎬 SOIRÉE DE COMBAT
Entre en coulisses, découvre ta place sur la carte et marche vers la cage sous les projecteurs quand vient ton tour. Prends la parole en conférence de presse, fais le face-à-face, revois les KO au ralenti et vise le bonus Performance de la soirée.

🏋️ GÈRE TON CAMP
Choisis ta nationalité, ta catégorie et ton passé de combattant : boxe, muay thai, lutte, BJJ, sambo, judo, kyokushin, kickboxing ou rue. Établis ton plan de camp ; les semaines s'enchaînent et tu décides aux moments clés. Crois ou doute des rumeurs du camp adverse, et fais ton poids toi-même dans les 48 dernières heures.

🏆 D'AMATEUR À CHAMPION DU MONDE
Passe pro grâce au Rising Grand Prix, grimpe des organisations régionales jusqu'à la plus grande scène du monde. Monte au classement, gagne des ceintures, défends ton titre et entre au Hall of Fame. Les combattants que tu bats continuent leur carrière : l'un d'eux deviendra peut-être champion.

📖 HISTOIRES ET CHOIX
Un partenaire d'entraînement traître, un coach légendaire, un gamin de ton quartier… Des histoires en chapitres, un lien de confiance avec ton coach, des offres de films et de pubs, des lettres de fans et de grands carrefours qui découpent ta carrière en époques.

🏠 LA VIE HORS DE LA CAGE
Achète une maison et accroche tes ceintures au mur. Marie-toi, vois les premiers pas de ton enfant, et que ta ville natale donne ton nom à une rue. Pars en vacances, prends soin de ton corps, gère tes réseaux sociaux et tes sponsors.

🏛️ COLLECTION
Un musée rempli de souvenirs de combats, un album de cartes des combattants battus, un passeport plein de tampons de villes, une collection de luxe dont la valeur change chaque semaine, et 111 succès.

⚔️ DÉFIS
Commence en Facile, Normal ou Légende et teste-toi dans les modes défi. Partage ton score dans le « Combat du jour », le même pour tout le monde.

✨ POINTS FORTS
• Combats en direct en temps réel ou mode tactique
• Soirée de combat cinématique, coulisses et ralentis des KO
• Chapitres d'histoire et décisions durables
• Rival juré, mode générations et retours après la retraite
• Modes Manager, Promoteur, Entraîneur et Arbitre
• Affiches de combats et cartes de carrière à partager
• Vestiaire : shorts, gants, ceintures, musique et effets d'entrée. Pas de pay-to-win
• Jouable hors ligne
""" + LANGS_LINE + """

Toutes les organisations, personnes et marques du jeu sont fictives."""],
}

err = []
def chk(k, name, sub, kw, promo, short):
    if len(name) > 30: err.append(f'{k} ad {len(name)}')
    if len(sub) > 30: err.append(f'{k} alt başlık {len(sub)}')
    if len(kw) > 100: err.append(f'{k} anahtar {len(kw)}')
    if len(promo) > 170: err.append(f'{k} tanıtım {len(promo)}')
    if len(short) > 80: err.append(f'{k} kısa {len(short)}')

for k, (asl, pll, name, sub, kw, promo, short, intro) in D.items():
    chk(k, name, sub, kw, promo, short)
    a = AS[asl]
    a.update(name=name, subtitle=sub, keywords=kw, promo=promo, listing=pll)
    p = PL[pll]
    f = p['full']
    i = f.find('🥊')
    f = intro + f[i:]
    f = '\n'.join(LANGS_LINE if (l.startswith('• ') and 'English' in l and 'Español' in l) else l for l in f.split('\n'))
    if LANGS_LINE not in f:
        # Dil satırı yoksa özellikler listesinin sonuna (son boş satırdan önce)
        parts = f.rsplit('\n\n', 1)
        f = parts[0] + '\n' + LANGS_LINE + '\n\n' + parts[1]
    p.update(title=name, short=short, full=f)
    if len(f) > 4000: err.append(f'{k} uzun açıklama {len(f)}')

for k, (asl, pll, name, sub, kw, promo, short, full) in NEW_FULL.items():
    chk(k, name, sub, kw, promo, short)
    AS[asl] = {'name': name, 'subtitle': sub, 'promo': promo, 'keywords': kw, 'listing': pll}
    PL[pll] = {'title': name, 'short': short, 'full': full, 'releaseNotes': ''}
    if len(full) > 4000: err.append(f'{k} uzun açıklama {len(full)}')

if err:
    print('\n'.join(err)); sys.exit(1)
json.dump(AS, open('store/appstore.json', 'w'), ensure_ascii=False, indent=2)
json.dump(PL, open('store/listing.json', 'w'), ensure_ascii=False, indent=2)
print('tamam:', len(AS), 'App Store dili,', len(PL), 'Play dili')
