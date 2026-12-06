# 1.3.8 ASO yenilemesi: App Store adı, alt başlık, anahtar kelimeler, tanıtım metni; Google Play başlık, kısa ve uzun açıklama.
# Mevcut uzun açıklamaların giriş + YENİ bölümü değişir, dil satırı güncellenir; ar, de, fr için yeni sayfa eklenir.
# Çalıştırma: python3 scripts/aso-1.3.8.py
import json, re, sys

AS = json.load(open('store/appstore.json'))
PL = json.load(open('store/listing.json'))
LANGS_LINE = '• Türkçe, English, Español, Português, Русский, Polski, Deutsch, Français, Italiano, Bahasa Indonesia, العربية'

# [App Store yerel ayarı, Play yerel ayarı, ad (≤30), alt başlık (≤30), anahtar kelimeler (≤100), tanıtım (≤170), Play kısa (≤80), giriş + YENİ]
D = {
 'tr': ['tr', 'tr-TR', 'YOL: MMA Dövüş & Kariyer Oyunu', 'Kariyer Simülasyonu ve Menajer',
   'boks,güreş,kickboks,muay thai,şampiyon,nakavt,jiu jitsu,menajer,antrenör,hakem,patron,dövüşçü,kemer',
   'Sokaktan UCC kemerine: kariyerini kur, telefonunu yönet, Menajer ve Patron Modu ile 11 modu dene, 4 dövüş sporu liginde ter dök. Güç satılmaz.',
   'MMA kariyer simülasyonu: UCC kemeri, menajer ve patron modu, boks ve muay thai.',
   """Sokaktan UCC kemerine uzanan bir MMA kariyer simülasyonu! YOL'da kampını kurar, rakibini seçer, sözleşmeni pazarlık eder ve her kararınla kariyerini şekillendirirsin. Sıfırdan başla, efsane ol.

🆕 YENİ
• Telefon: mesajlar, gelen aramalar, tartı, rakip klipleri, bahis oranları, akıllı saat ve galeri tek cepte
• Menajer Modu: dövüşçü yönet, pazarlık yap, kemeri birlikte kazanın
• Patron Modu: kendi organizasyonunu kur, kartı sen belirle
• 4 dövüş sporu ligi: boks, muay thai, grappling ve güreş, ringde de canlı
• Gençlik Yolu: 12 yaşında başla, 18'inde MMA'ya geç
• Arapça dil desteği

"""],
 'en': ['en-US', 'en-US', 'YOL: MMA Fighter Career Game', 'Career Sim, Manager & Boxing',
   'fighting,wrestling,kickboxing,muay thai,manager,promoter,champion,knockout,bjj,grappling,coach,belt',
   'From the streets to the UCC belt: build your career, run your phone, try 11 modes incl. Manager and Promoter, sweat in 4 combat leagues. No pay-to-win.',
   'MMA career sim: chase the UCC belt, manager & promoter mode, boxing, muay thai.',
   """An MMA career sim from the streets to the UCC belt! In YOL you build your camp, pick your opponents, negotiate your contracts and shape your career with every choice. Start from nothing and become a legend.

🆕 NEW
• Your phone: messages, incoming calls, scale, opponent clips, betting odds, smartwatch and gallery in your pocket
• Manager Mode: run fighters, cut deals, win the belt together
• Promoter Mode: build your own promotion and book the card
• 4 combat sports leagues: boxing, muay thai, grappling and wrestling, live in the ring too
• Youth Road: start at 12, move to MMA at 18
• Arabic language

"""],
 'es': ['es-ES', 'es-ES', 'YOL: Juego de Peleas MMA', 'Simulador de carrera y mánager',
   'lucha,jaula,boxeo,kickboxing,muay thai,campeón,nocaut,jiu jitsu,mánager,entrenador,árbitro,cinturón',
   'De la calle al cinturón de la UCC: forja tu carrera, gestiona tu teléfono, prueba 11 modos con Mánager y Promotor y 4 ligas de combate. Sin pagar para ganar.',
   'Simulador de carrera MMA: cinturón de la UCC, modo mánager, boxeo y muay thai.',
   """¡Un simulador de carrera MMA de la calle al cinturón de la UCC! En YOL preparas tu campamento, eliges rivales, negocias contratos y cada decisión moldea tu carrera. Empieza desde cero y conviértete en leyenda.

🆕 NOVEDADES
• Tu teléfono: mensajes, llamadas, báscula, clips del rival, cuotas, reloj inteligente y galería en tu bolsillo
• Modo Mánager: dirige luchadores, negocia y ganad el cinturón juntos
• Modo Promotor: crea tu propia promotora y arma la cartelera
• 4 ligas de deportes de combate: boxeo, muay thai, grappling y lucha, también en vivo en el ring
• Camino Juvenil: empieza a los 12 y pasa a MMA a los 18
• Idioma árabe

"""],
 'pt': ['pt-BR', 'pt-BR', 'YOL: Jogo de Luta MMA', 'Simulador de carreira e boxe',
   'octógono,boxe,jiu jitsu,muay thai,campeão,nocaute,kickboxing,empresário,treinador,árbitro,cinturão',
   'Das ruas ao cinturão do UCC: monte sua carreira, use seu celular, jogue 11 modos com Empresário e Promotor e 4 ligas de luta. Sem pagar para ganhar.',
   'Simulador de carreira MMA: cinturão do UCC, modo empresário, boxe e muay thai.',
   """Um simulador de carreira de MMA das ruas ao cinturão do UCC! No YOL você monta seu camp, escolhe rivais, negocia contratos e cada decisão molda sua carreira. Comece do zero e vire uma lenda.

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
   'С улицы до пояса UCC: строй карьеру, веди телефон, пробуй 11 режимов, включая менеджера и промоутера, и 4 лиги единоборств. Без pay-to-win.',
   'Симулятор карьеры в ММА: пояс UCC, режим менеджера, бокс и муай-тай.',
   """Симулятор карьеры в ММА: с улицы до пояса UCC! В YOL ты строишь лагерь, выбираешь соперников, торгуешься за контракты, и каждое решение меняет твою карьеру. Начни с нуля и стань легендой.

🆕 НОВОЕ
• Твой телефон: сообщения, звонки, весы, клипы соперника, коэффициенты, смарт-часы и галерея в кармане
• Режим менеджера: веди бойцов, торгуйся и берите пояс вместе
• Режим промоутера: создай свою организацию и собери кард
• 4 лиги единоборств: бокс, муай-тай, грэпплинг и борьба, и в ринге тоже вживую
• Путь юности: начни в 12 лет, перейди в ММА в 18
• Арабский язык

"""],
 'pl': ['pl', 'pl-PL', 'YOL: Gra MMA i Kariera', 'Symulator kariery i menedżera',
   'walka,zawodnik,zapasy,kickboxing,muay thai,mistrz,nokaut,jiu jitsu,menedżer,trener,sędzia,promotor',
   'Z ulicy po pas UCC: buduj karierę, zarządzaj telefonem, graj w 11 trybach z Menedżerem i Promotorem oraz 4 ligach walki. Bez pay-to-win.',
   'Symulator kariery MMA: pas UCC, tryb menedżera i promotora, boks i muay thai.',
   """Symulator kariery MMA z ulicy po pas UCC! W YOL układasz obóz, wybierasz rywali, negocjujesz kontrakty, a każda decyzja kształtuje twoją karierę. Zacznij od zera i zostań legendą.

🆕 NOWOŚCI
• Twój telefon: wiadomości, połączenia, waga, klipy rywala, kursy, smartwatch i galeria w kieszeni
• Tryb Menedżera: prowadź zawodników, negocjuj i zdobądźcie pas razem
• Tryb Promotora: zbuduj własną federację i ułóż kartę walk
• 4 ligi sportów walki: boks, muay thai, grappling i zapasy, także na żywo w ringu
• Droga Młodzika: zacznij w wieku 12 lat, przejdź do MMA w wieku 18
• Język arabski

"""],
 'it': ['it', 'it-IT', 'YOL: Gioco di Lotta MMA', 'Simulatore di carriera e boxe',
   'combattimento,gabbia,boxe,kickboxing,muay thai,campione,knockout,manager,allenatore,arbitro,cintura',
   'Dalla strada alla cintura UCC: costruisci la carriera, gestisci il telefono, prova 11 modalità con Manager e Promoter e 4 leghe. Niente pay-to-win.',
   'Simulatore di carriera MMA: cintura UCC, modalità manager, boxe e muay thai.',
   """Un simulatore di carriera MMA dalla strada alla cintura UCC! In YOL prepari il camp, scegli gli avversari, tratti i contratti e ogni scelta plasma la tua carriera. Parti da zero e diventa leggenda.

🆕 NOVITÀ
• Il tuo telefono: messaggi, chiamate, bilancia, clip dell'avversario, quote, smartwatch e galleria in tasca
• Modalità Manager: gestisci lottatori, tratta e vincete la cintura insieme
• Modalità Promoter: fonda la tua organizzazione e crea la card
• 4 leghe di sport da combattimento: boxe, muay thai, grappling e lotta, dal vivo anche sul ring
• Strada Giovanile: inizia a 12 anni, passa alle MMA a 18
• Lingua araba

"""],
 'id': ['id', 'id', 'YOL: Game Tarung MMA', 'Simulasi karier & manajer',
   'kandang,gulat,kickboxing,muay thai,juara,knockout,bjj,manajer,pelatih,wasit,promotor,sabuk,bela diri',
   'Dari jalanan ke sabuk UCC: bangun kariermu, kelola ponsel, coba 11 mode termasuk Manajer & Promotor, dan 4 liga tarung. Tanpa pay-to-win.',
   'Simulasi karier MMA: sabuk UCC, mode manajer & promotor, tinju, muay thai.',
   """Simulasi karier MMA dari jalanan ke sabuk UCC! Di YOL kamu menyusun kamp, memilih lawan, menegosiasikan kontrak, dan setiap pilihan membentuk kariermu. Mulai dari nol dan jadilah legenda.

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
 'ar': ['ar-SA', 'ar', 'YOL: لعبة قتال MMA ومسيرة', 'محاكاة مسيرة ومدير وملاكمة',
   'ملاكمة,مصارعة,كيك بوكسينغ,مواي تاي,بطل,ضربة قاضية,جوجيتسو,مدير,مدرب,حكم,حزام,فنون قتالية,مقاتل',
   'من الشارع إلى حزام UCC: ابنِ مسيرتك، وأدر هاتفك، وجرّب 11 وضعاً منها المدير والمروّج، و4 دوريات قتال. بلا دفع للفوز.',
   'محاكاة مسيرة MMA: حزام UCC، ووضع المدير والمروّج، والملاكمة والمواي تاي.',
   """محاكاة مسيرة في فنون القتال المختلطة من الشارع إلى حزام UCC! في YOL تبني معسكرك، وتختار خصومك، وتفاوض على عقودك، وكل قرار يشكّل مسيرتك. ابدأ من الصفر وكن أسطورة.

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
 'de': ['de-DE', 'de-DE', 'YOL: MMA Kampfspiel & Karriere', 'Karriere-Simulator & Manager',
   'kampf,ringen,kickboxen,muay thai,champion,knockout,bjj,manager,promoter,trainer,gürtel,mma spiel',
   'Von der Straße zum UCC-Gürtel: bau deine Karriere auf, führe dein Handy, spiel 11 Modi mit Manager und Promoter und 4 Kampfsportligen. Kein Pay-to-win.',
   'MMA-Karriere-Simulator: UCC-Gürtel, Manager- und Promoter-Modus, Boxen und mehr.',
   """Ein MMA-Karriere-Simulator von der Straße bis zum UCC-Gürtel! In YOL stellst du dein Camp auf, wählst Gegner, verhandelst Verträge und jede Entscheidung formt deine Karriere. Starte bei null und werde zur Legende.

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
 'fr': ['fr-FR', 'fr-FR', 'YOL: Jeu de Combat MMA', 'Simulateur de carrière, boxe',
   'lutte,cage,kickboxing,muay thai,champion,ko,jiu jitsu,manager,promoteur,entraîneur,arbitre,ceinture',
   "De la rue à la ceinture UCC : bâtis ta carrière, gère ton téléphone, essaie 11 modes dont Manager et Promoteur, et 4 ligues de combat. Pas de pay-to-win.",
   'Simulateur de carrière MMA : ceinture UCC, modes manager et promoteur, boxe.',
   """Un simulateur de carrière MMA, de la rue à la ceinture UCC ! Dans YOL, tu prépares ton camp, choisis tes adversaires, négocies tes contrats et chaque choix façonne ta carrière. Pars de zéro et deviens une légende.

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
