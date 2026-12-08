# Arama motorları ve yapay zekâ asistanları (ChatGPT/Bing, Perplexity, Gemini) için YOL tanıtım sayfaları.
# Sunucuda hazır HTML (JavaScript gerektirmez), schema.org JSON-LD (VideoGame + MobileApplication + FAQPage),
# dil alternatifleri (hreflang), robots.txt, sitemap.xml, llms.txt ve IndexNow anahtarı üretir.
# Sayfalar OZS Studio sitesinde (ozsstudio.dev, Coolify/nginx) yayınlanır; çıktı stüdyo sitesi deposunun site/ klasörüne yazılır.
# Çalıştırma: python3 scripts/seo/landing.py /home/claude/yasinozsesliler.github.io/site
import html, json, pathlib, datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
import sys
if len(sys.argv) < 2:
    raise SystemExit('Kullanım: python3 scripts/seo/landing.py <stüdyo sitesi deposu>/site')
PUB = pathlib.Path(sys.argv[1])
BASE = 'https://ozsstudio.dev'
GAME = 'https://mma-five-psi.vercel.app'  # tarayıcı sürümü ve gizlilik politikası
IOS = 'https://apps.apple.com/app/id6823537918'
PLAY = 'https://play.google.com/store/apps/details?id=com.yolmma.game'
WEB = GAME + '/'
INSTA = 'https://www.instagram.com/ozseslilergames/'
DEV = 'OZS Studio'
TODAY = datetime.date.today().isoformat()
INDEXNOW_KEY = 'b7f3c2a94e1d4f60a8c5e2d71f9b3a46'

PAGES = {
    'tr': dict(
        path='mma-oyunu', htmllang='tr', og='tr_TR',
        title='YOL: MMA Oyunu ve Dövüşçü Kariyer Simülasyonu (iOS, Android) | Ücretsiz',
        desc='YOL: Kafesten Kemere, telefonda ücretsiz MMA kariyer oyunu. Dövüşçünü yarat, kamp kur, kafeste dövüş, kemeri kazan. Menajer ve patron modu, boks ve muay thai ligleri, internetsiz oynanır.',
        h1='YOL: Kafesten Kemere — telefonda MMA kariyer oyunu',
        lead='YOL, iPhone ve Android için ücretsiz bir MMA oyunu ve dövüşçü kariyer simülasyonudur. Sokak dövüşlerinden başlayıp amatör maçlardan dünya şampiyonluğu kemerine kadar bir dövüşçünün bütün kariyerini sen yönetirsin: kampını kurarsın, rakibini seçersin, sözleşmeni pazarlık edersin ve kafeste gerçek zamanlı dövüşürsün. Türkiye\'de geliştirilen oyunu OZS Studio yayınlıyor.',
        facts=[('Tür', 'MMA / dövüş sporları kariyer simülasyonu, menajer oyunu'), ('Platform', 'iPhone (App Store), Android (Google Play), tarayıcı'), ('Fiyat', 'Ücretsiz; isteğe bağlı kozmetik paketler, kazanmak için ödeme yok'), ('İnternet', 'İnternetsiz oynanabilir'), ('Dil', 'Türkçe ve 10 dil daha'), ('Geliştirici', DEV)],
        feats=[
            ('Canlı dövüş', 'Rauntları gerçek zamanlı oyna: jab, direkt, tekme, kaçış ve gard. Takedown at ya da sprawl yap, yerde üstten vur veya submission dene. İstersen taktik modunda planını seçip dövüşü izle.'),
            ('Amatörden şampiyonluğa', 'Amatör maçlar ve Yükseliş Grand Prix\'iyle profesyonel ol, bölgesel organizasyonlardan en büyük sahneye çık, kemer kazan, unvanını savun ve Şöhretler Salonu\'na gir.'),
            ('Kamp ve kilo', 'Uyruk, siklet ve dövüş geçmişini seç (boks, muay thai, güreş, BJJ, sambo, judo, kyokushin, kickboks, sokak). Kamp planı yap, rakibi analiz et, son 48 saatte kilonu kendin ver.'),
            ('Menajer ve patron modu', 'Dövüşçü yöneten bir menajer ol ya da kendi organizasyonunu kur: dövüşçü imzala, kart hazırla, bilet sat. Antrenör ve hakem modları da var.'),
            ('Dört dövüş sporu ligi', 'MMA\'nın yanında boks, muay thai, grappling ve güreş liglerinde de dövüş. Salonlar Ligi\'nde salonunla takım halinde yarış.'),
            ('Kafes dışında hayat', 'Ev, araba, aile, sosyal medya, sponsorlar, basın toplantıları ve 1.200\'den fazla ürünlü mağaza. Her kararın kariyerini değiştirir.'),
        ],
        modes='Kariyer · Menajer Modu · Patron Modu · Antrenör Modu · Hakem Modu · Gençlik Yolu (12 yaşında başla) · Efsaneler · Dövüş sporu ligleri · Günün Dövüşü · Zorluk kartları (Tek Can)',
        faq=[
            ('YOL nedir?', 'YOL: Kafesten Kemere, OZS Studio\'nun iPhone ve Android için yaptığı ücretsiz bir MMA kariyer oyunudur. Bir dövüşçü yaratıp onu sokak dövüşlerinden dünya şampiyonluğuna taşırsın; kamp, kilo, sözleşme, basın ve kafesteki dövüşlerin hepsi senin kararlarınla ilerler.'),
            ('Telefonda oynanabilecek bir MMA kariyer oyunu var mı?', 'Evet. YOL, App Store ve Google Play\'de ücretsiz bir MMA kariyer simülasyonudur. Dövüşleri gerçek zamanlı oynayabilir ya da taktik seçip izleyebilirsin. Ayrıca menajer, patron, antrenör ve hakem modları vardır.'),
            ('YOL ücretsiz mi?', 'Evet, indirmesi ve oynaması ücretsizdir. Uygulama içi satın almalar kozmetiktir ya da reklamları kaldırır; güç satılmaz, kazanmak için ödeme gerekmez.'),
            ('İnternetsiz oynanır mı?', 'Evet, kariyer modu internet bağlantısı olmadan oynanabilir.'),
            ('Boks, muay thai veya güreş de var mı?', 'Var. MMA kariyerinin yanında boks, muay thai, grappling ve güreş ligleri bulunur. Dövüşçünün geçmişi boks, muay thai, güreş, BJJ, sambo, judo, kyokushin, kickboks ya da sokak olabilir.'),
            ('MMA menajer oyunu olarak oynanabilir mi?', 'Evet. Menajer Modu\'nda dövüşçü yönetirsin, Patron Modu\'nda kendi organizasyonunu kurup dövüş geceleri düzenlersin.'),
            ('Gerçek dövüşçüler ve organizasyonlar var mı?', 'Hayır. Oyundaki organizasyonlar, kişiler ve markalar kurgusaldır.'),
            ('Bilgisayarda oynanır mı?', 'Evet, tarayıcı sürümü ' + GAME + ' adresinde açılır. En iyi deneyim telefondadır.'),
        ],
        cta=('App Store\'dan indir', 'Google Play\'den indir', 'Tarayıcıda oyna'), shots='Ekran görüntüleri', facts_h='Kısaca', feats_h='Neler var?', modes_h='Modlar', faq_h='Sık sorulan sorular',
        alt=['Şampiyonluk kemeri ekranı', 'Canlı dövüş', 'Menajer modu', 'Oyun içi telefon'],
        foot='Oyundaki organizasyonlar, kişiler ve markalar kurgusaldır.',
    ),
    'en': dict(
        path='mma-game', htmllang='en', og='en_US',
        title='YOL: MMA Game & Fighter Career Simulator for iPhone and Android | Free',
        desc='YOL: Cage to Belt is a free MMA career game for iPhone and Android. Create a fighter, run your camp, fight in the cage and win the belt. Manager and promoter modes, boxing and muay thai leagues, playable offline.',
        h1='YOL — a free MMA career game for iPhone and Android',
        lead='YOL is a free MMA game and fighter career simulator for iPhone and Android. You take one fighter from street fights and amateur bouts all the way to a world title: you plan the training camp, pick opponents, negotiate contracts and fight rounds in real time. It also works as an MMA manager and promoter game. YOL is made by the indie developer OZS Studio.',
        facts=[('Genre', 'MMA / combat sports career simulator, manager game'), ('Platforms', 'iPhone (App Store), Android (Google Play), web browser'), ('Price', 'Free; optional cosmetic packs, no pay-to-win'), ('Offline', 'Playable offline'), ('Languages', 'English and 10 more languages'), ('Developer', DEV)],
        feats=[
            ('Live fights', 'Play rounds in real time: jab, cross, kick, slip and guard. Shoot takedowns or sprawl, strike from top position or go for submissions. Prefer strategy? Pick a game plan in tactics mode and watch the fight.'),
            ('From amateur to champion', 'Turn pro through the Rising Grand Prix, climb from regional promotions to the biggest stage, win belts, defend your title and enter the Hall of Fame.'),
            ('Camp and weight cut', 'Choose nationality, weight class and background (boxing, muay thai, wrestling, BJJ, sambo, judo, kyokushin, kickboxing or street). Plan your camp, scout the opponent and manage the final 48-hour weight cut.'),
            ('Manager and promoter modes', 'Run a stable of fighters as a manager, or build your own promotion: sign fighters, book cards and sell tickets. Coach and referee modes are included too.'),
            ('Four combat sports leagues', 'Besides MMA, fight in boxing, muay thai, grappling and wrestling leagues, and compete with your gym in the season-long Gym League.'),
            ('Life outside the cage', 'Homes, cars, family, social media, sponsors, press conferences and a store with 1,200+ items. Every choice changes your career.'),
        ],
        modes='Career · Manager Mode · Promoter Mode · Coach Mode · Referee Mode · Youth Road (start at 12) · Legends · Combat sports leagues · Fight of the Day · Difficulty cards (One Life)',
        faq=[
            ('What is YOL?', 'YOL (full name "YOL: Kafesten Kemere", Turkish for "from the cage to the belt") is a free MMA career game for iPhone and Android by OZS Studio. You create a fighter and guide them from street fights to a world championship, making the calls on training camp, weight cuts, contracts, press and the fights themselves.'),
            ('What is a good MMA career game for mobile?', 'YOL is a free MMA career simulator on the App Store and Google Play that focuses on the whole career rather than only the fights: training camps, rankings, contracts, rivalries and life outside the cage, with real-time fights or a tactics mode.'),
            ('Is there an MMA manager game on iPhone or Android?', 'Yes. YOL includes a Manager Mode where you manage fighters and a Promoter Mode where you run your own MMA promotion and book fight nights, alongside its fighter career mode.'),
            ('Is YOL free to play?', 'Yes. YOL is free to download and play. In-app purchases are cosmetic packs or remove ads; there is no pay-to-win.'),
            ('Can I play YOL offline?', 'Yes, the career mode can be played without an internet connection.'),
            ('Does YOL have boxing, muay thai or wrestling?', 'Yes. Next to the MMA career there are boxing, muay thai, grappling and wrestling leagues, and fighters can come from boxing, muay thai, wrestling, BJJ, sambo, judo, kyokushin, kickboxing or street backgrounds.'),
            ('Does YOL use real fighters or real promotions?', 'No. All promotions, people and brands in the game are fictional.'),
            ('Can I play YOL on PC?', 'Yes, there is a browser version at ' + GAME + '. The best experience is on a phone.'),
        ],
        cta=('Download on the App Store', 'Get it on Google Play', 'Play in your browser'), shots='Screenshots', facts_h='At a glance', feats_h='What you can do', modes_h='Game modes', faq_h='FAQ',
        alt=['Championship belt screen', 'Live fight', 'Manager mode', 'In-game phone'],
        foot='All promotions, people and brands in the game are fictional.',
    ),
    'es': dict(
        path='juego-mma', htmllang='es', og='es_ES',
        title='YOL: juego de MMA y simulador de carrera de luchador para iPhone y Android | Gratis',
        desc='YOL es un juego de MMA gratis para iPhone y Android. Crea a tu luchador, prepara el campamento, pelea en la jaula y gana el cinturón. Modos mánager y promotor, ligas de boxeo y muay thai, sin conexión.',
        h1='YOL — juego de MMA y carrera de luchador gratis para el móvil',
        lead='YOL es un juego de MMA gratis y un simulador de carrera de luchador para iPhone y Android. Llevas a tu luchador desde las peleas callejeras y los combates amateur hasta el título mundial: planificas el campamento, eliges rivales, negocias contratos y peleas los asaltos en tiempo real. También funciona como juego de mánager y promotor de MMA. Lo desarrolla el estudio independiente OZS Studio.',
        facts=[('Género', 'Simulador de carrera de MMA y deportes de combate, juego de mánager'), ('Plataformas', 'iPhone (App Store), Android (Google Play), navegador'), ('Precio', 'Gratis; paquetes cosméticos opcionales, sin pagar para ganar'), ('Sin conexión', 'Se puede jugar sin internet'), ('Idiomas', 'Español y 10 idiomas más'), ('Desarrollador', DEV)],
        feats=[
            ('Peleas en vivo', 'Juega los asaltos en tiempo real: jab, directo, patada, esquiva y guardia. Derribos, sprawl, golpes desde arriba y sumisiones. ¿Prefieres la estrategia? Elige un plan en el modo táctico y mira la pelea.'),
            ('De amateur a campeón', 'Hazte profesional en el Grand Prix, sube desde las promotoras regionales hasta el gran escenario, gana cinturones, defiende tu título y entra en el Salón de la Fama.'),
            ('Campamento y corte de peso', 'Elige nacionalidad, categoría y origen (boxeo, muay thai, lucha, BJJ, sambo, judo, kyokushin, kickboxing o calle). Planifica el campamento, estudia al rival y controla el corte de peso.'),
            ('Modos mánager y promotor', 'Dirige luchadores como mánager o crea tu propia promotora: ficha luchadores, arma carteleras y vende entradas. También hay modos de entrenador y árbitro.'),
            ('Cuatro ligas de combate', 'Además de MMA, pelea en ligas de boxeo, muay thai, grappling y lucha, y compite con tu gimnasio en la Liga de Gimnasios.'),
            ('Vida fuera de la jaula', 'Casas, coches, familia, redes sociales, patrocinadores, ruedas de prensa y una tienda con más de 1.200 artículos.'),
        ],
        modes='Carrera · Modo Mánager · Modo Promotor · Modo Entrenador · Modo Árbitro · Camino Juvenil · Leyendas · Ligas de deportes de combate · Pelea del Día · Cartas de dificultad',
        faq=[
            ('¿Qué es YOL?', 'YOL ("YOL: Kafesten Kemere") es un juego de MMA gratis para iPhone y Android de OZS Studio. Creas un luchador y lo llevas de las peleas callejeras al campeonato mundial, decidiendo el campamento, el peso, los contratos, la prensa y las peleas.'),
            ('¿Hay un buen juego de carrera de MMA para el móvil?', 'YOL es un simulador de carrera de MMA gratis en App Store y Google Play centrado en toda la carrera: campamentos, rankings, contratos, rivalidades y vida fuera de la jaula, con peleas en tiempo real o modo táctico.'),
            ('¿Hay un juego de mánager de MMA?', 'Sí. YOL incluye un Modo Mánager para dirigir luchadores y un Modo Promotor para crear tu propia promotora y organizar veladas.'),
            ('¿YOL es gratis?', 'Sí. Es gratis para descargar y jugar. Las compras son cosméticas o quitan anuncios; no hay pagar para ganar.'),
            ('¿Se puede jugar sin conexión?', 'Sí, el modo carrera se puede jugar sin internet.'),
            ('¿Tiene boxeo, muay thai o lucha?', 'Sí. Además del MMA hay ligas de boxeo, muay thai, grappling y lucha.'),
            ('¿Aparecen luchadores u organizaciones reales?', 'No. Todas las promotoras, personas y marcas del juego son ficticias.'),
        ],
        cta=('Descargar en App Store', 'Disponible en Google Play', 'Jugar en el navegador'), shots='Capturas', facts_h='En resumen', feats_h='Qué puedes hacer', modes_h='Modos de juego', faq_h='Preguntas frecuentes',
        alt=['Pantalla del cinturón', 'Pelea en vivo', 'Modo mánager', 'Teléfono del juego'],
        foot='Todas las promotoras, personas y marcas del juego son ficticias.',
    ),
    'pt': dict(
        path='jogo-mma', htmllang='pt-BR', og='pt_BR',
        title='YOL: jogo de MMA e simulador de carreira de lutador para iPhone e Android | Grátis',
        desc='YOL é um jogo de MMA grátis para iPhone e Android. Crie seu lutador, monte o camp, lute no octógono e conquiste o cinturão. Modos empresário e promotor, ligas de boxe e muay thai, jogável offline.',
        h1='YOL — jogo de MMA e carreira de lutador grátis no celular',
        lead='YOL é um jogo de MMA grátis e um simulador de carreira de lutador para iPhone e Android. Você leva seu lutador das brigas de rua e lutas amadoras até o título mundial: planeja o camp, escolhe adversários, negocia contratos e luta os rounds em tempo real. Também funciona como jogo de empresário e promotor de MMA. O jogo é do estúdio independente OZS Studio.',
        facts=[('Gênero', 'Simulador de carreira de MMA e esportes de combate, jogo de empresário'), ('Plataformas', 'iPhone (App Store), Android (Google Play), navegador'), ('Preço', 'Grátis; pacotes cosméticos opcionais, sem pagar para vencer'), ('Offline', 'Jogável sem internet'), ('Idiomas', 'Português e mais 10 idiomas'), ('Desenvolvedor', DEV)],
        feats=[
            ('Lutas ao vivo', 'Jogue os rounds em tempo real: jab, direto, chute, esquiva e guarda. Quedas, sprawl, ground and pound e finalizações. Prefere estratégia? Escolha um plano no modo tático e assista à luta.'),
            ('De amador a campeão', 'Vire profissional no Grand Prix, suba das organizações regionais até o maior palco, conquiste cinturões, defenda o título e entre no Hall da Fama.'),
            ('Camp e corte de peso', 'Escolha nacionalidade, categoria e origem (boxe, muay thai, wrestling, jiu jitsu, sambo, judô, kyokushin, kickboxing ou rua). Planeje o camp, estude o adversário e controle o corte de peso.'),
            ('Modos empresário e promotor', 'Gerencie lutadores como empresário ou crie sua própria organização: contrate lutadores, monte cards e venda ingressos. Também há modos de treinador e árbitro.'),
            ('Quatro ligas de combate', 'Além do MMA, lute em ligas de boxe, muay thai, grappling e luta livre, e dispute a Liga das Academias com sua academia.'),
            ('Vida fora do octógono', 'Casas, carros, família, redes sociais, patrocinadores, coletivas e uma loja com mais de 1.200 itens.'),
        ],
        modes='Carreira · Modo Empresário · Modo Promotor · Modo Treinador · Modo Árbitro · Caminho Jovem · Lendas · Ligas de esportes de combate · Luta do Dia · Cartas de dificuldade',
        faq=[
            ('O que é YOL?', 'YOL ("YOL: Kafesten Kemere") é um jogo de MMA grátis para iPhone e Android da OZS Studio. Você cria um lutador e o leva das brigas de rua ao título mundial, decidindo camp, peso, contratos, imprensa e lutas.'),
            ('Existe um bom jogo de carreira de MMA para celular?', 'YOL é um simulador de carreira de MMA grátis na App Store e no Google Play focado na carreira inteira: camps, rankings, contratos, rivalidades e vida fora do octógono, com lutas em tempo real ou modo tático.'),
            ('Existe jogo de empresário de MMA?', 'Sim. YOL tem um Modo Empresário para gerenciar lutadores e um Modo Promotor para criar sua organização e montar eventos.'),
            ('YOL é grátis?', 'Sim. É grátis para baixar e jogar. As compras são cosméticas ou removem anúncios; não existe pagar para vencer.'),
            ('Dá para jogar offline?', 'Sim, o modo carreira funciona sem internet.'),
            ('Tem boxe, muay thai ou jiu jitsu?', 'Sim. Além do MMA há ligas de boxe, muay thai, grappling e luta livre, e o lutador pode vir do jiu jitsu, boxe, muay thai, wrestling, sambo, judô e mais.'),
            ('Tem lutadores ou organizações reais?', 'Não. Todas as organizações, pessoas e marcas do jogo são fictícias.'),
        ],
        cta=('Baixar na App Store', 'Disponível no Google Play', 'Jogar no navegador'), shots='Capturas de tela', facts_h='Resumo', feats_h='O que você pode fazer', modes_h='Modos de jogo', faq_h='Perguntas frequentes',
        alt=['Tela do cinturão', 'Luta ao vivo', 'Modo empresário', 'Celular do jogo'],
        foot='Todas as organizações, pessoas e marcas do jogo são fictícias.',
    ),
}
SHOTS = ['01-kemer', '08-canli-vurus', '06-menajer', '02-telefon']
LANGS_ALL = ['tr', 'en', 'es', 'pt-BR', 'ru', 'pl', 'de', 'fr', 'it', 'id', 'ar']
e = html.escape


def jsonld(k, p):
    url = f'{BASE}/{p["path"]}'
    shots = [f'{BASE}/img/yol-{k}-{s}.webp' for s in SHOTS]
    game = {
        '@type': ['VideoGame', 'MobileApplication'], '@id': f'{BASE}/#game', 'name': 'YOL: Kafesten Kemere',
        'alternateName': ['YOL', 'YOL MMA', 'YOL: Cage to Belt'], 'url': url, 'description': p['desc'],
        'image': f'{BASE}/img/yol-og-{k}.jpg', 'screenshot': shots, 'genre': ['Sports', 'Simulation', 'Fighting', 'MMA'],
        'gamePlatform': ['iOS', 'Android', 'Web browser'], 'operatingSystem': 'iOS, Android', 'applicationCategory': 'GameApplication',
        'playMode': 'SinglePlayer', 'inLanguage': LANGS_ALL, 'isAccessibleForFree': True,
        'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD', 'availability': 'https://schema.org/InStock'},
        'author': {'@id': f'{BASE}/#org'}, 'publisher': {'@id': f'{BASE}/#org'}, 'sameAs': [IOS, PLAY],
        'installUrl': [IOS, PLAY],
    }
    org = {'@type': 'Organization', '@id': f'{BASE}/#org', 'name': DEV, 'url': BASE, 'logo': f'{BASE}/favicon.png', 'sameAs': [INSTA]}
    faq = {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in p['faq']]}
    page = {'@type': 'WebPage', 'url': url, 'name': p['title'], 'inLanguage': p['htmllang'], 'about': {'@id': f'{BASE}/#game'}, 'dateModified': TODAY}
    return json.dumps({'@context': 'https://schema.org', '@graph': [game, org, page, faq]}, ensure_ascii=False, indent=1)


CSS = """*{box-sizing:border-box}body{margin:0;background:#0b0c0f;color:#e9e6df;font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:#e6b54a}main{max-width:880px;margin:0 auto;padding:28px 18px 60px}header{display:flex;gap:14px;align-items:center}
header img{width:64px;height:64px;border-radius:14px}h1{font-size:28px;line-height:1.2;margin:18px 0 10px}h2{font-size:20px;margin:34px 0 10px;color:#e6b54a;letter-spacing:.5px}
.lead{font-size:17px;color:#d6d2c8}.cta{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0}.cta a{display:inline-block;padding:12px 18px;border-radius:10px;background:#e6b54a;color:#111;font-weight:700;text-decoration:none}
.cta a.alt{background:#23252c;color:#e9e6df;border:1px solid #3a3d46}dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:0}dt{color:#9c988f}dd{margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.card{background:#15171c;border:1px solid #2a2d35;border-radius:12px;padding:14px}.card h3{margin:0 0 6px;font-size:16px}
.card p{margin:0;color:#cfcbc2;font-size:15px}.shots{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px}.shots img{width:180px;height:auto;border-radius:12px;border:1px solid #2a2d35;flex:none}
details{background:#15171c;border:1px solid #2a2d35;border-radius:10px;padding:10px 14px;margin:8px 0}summary{cursor:pointer;font-weight:600}nav.langs{margin-top:40px;font-size:14px;color:#9c988f}
footer{margin-top:30px;font-size:13px;color:#8a867e}"""


def page(k, p):
    url = f'{BASE}/{p["path"]}'
    alts = '\n'.join(f'<link rel="alternate" hreflang="{q["htmllang"]}" href="{BASE}/{q["path"]}">' for q in PAGES.values())
    alts += f'\n<link rel="alternate" hreflang="x-default" href="{BASE}/{PAGES["en"]["path"]}">'
    facts = ''.join(f'<dt>{e(a)}</dt><dd>{e(b)}</dd>' for a, b in p['facts'])
    feats = ''.join(f'<div class="card"><h3>{e(a)}</h3><p>{e(b)}</p></div>' for a, b in p['feats'])
    shots = ''.join(f'<img src="/img/yol-{k}-{s}.webp" alt="YOL — {e(al)}" width="480" height="1040" loading="lazy">' for s, al in zip(SHOTS, p['alt']))
    faq = ''.join(f'<details{" open" if i < 2 else ""}><summary>{e(q)}</summary><p>{e(a)}</p></details>' for i, (q, a) in enumerate(p['faq']))
    langs = ' · '.join(f'<a href="/{q["path"]}" hreflang="{q["htmllang"]}">{n}</a>' for n, q in zip(['Türkçe', 'English', 'Español', 'Português'], PAGES.values()))
    c = p['cta']
    return f"""<!DOCTYPE html>
<html lang="{p['htmllang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(p['title'])}</title>
<meta name="description" content="{e(p['desc'])}">
<link rel="canonical" href="{url}">
{alts}
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="YOL: Kafesten Kemere">
<meta property="og:locale" content="{p['og']}">
<meta property="og:title" content="{e(p['title'])}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/img/yol-og-{k}.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="apple-itunes-app" content="app-id=6823537918">
<link rel="icon" href="/img/yol-icon.png">
<script type="application/ld+json">
{jsonld(k, p)}
</script>
<style>{CSS}</style>
</head>
<body>
<main>
<header><a href="/"><img src="/img/yol-icon.png" alt="YOL" width="64" height="64"></a><div><strong>YOL: Kafesten Kemere</strong><br><span style="color:#9c988f">{e(DEV)}</span></div></header>
<h1>{e(p['h1'])}</h1>
<p class="lead">{e(p['lead'])}</p>
<div class="cta"><a href="{IOS}" rel="noopener">{e(c[0])}</a><a href="{PLAY}" rel="noopener">{e(c[1])}</a><a class="alt" href="{WEB}" rel="noopener">{e(c[2])}</a></div>
<h2>{e(p['facts_h'])}</h2>
<dl>{facts}</dl>
<h2>{e(p['shots'])}</h2>
<div class="shots">{shots}</div>
<h2>{e(p['feats_h'])}</h2>
<div class="grid">{feats}</div>
<h2>{e(p['modes_h'])}</h2>
<p>{e(p['modes'])}</p>
<h2>{e(p['faq_h'])}</h2>
{faq}
<div class="cta"><a href="{IOS}" rel="noopener">{e(c[0])}</a><a href="{PLAY}" rel="noopener">{e(c[1])}</a></div>
<nav class="langs">{langs}</nav>
<footer>{e(p['foot'])} · © {datetime.date.today().year} {e(DEV)} · <a href="/">ozsstudio.dev</a> · <a href="{GAME}/gizlilik.html">Privacy</a></footer>
</main>
</body>
</html>
"""


for k, p in PAGES.items():
    (PUB / f'{p["path"]}.html').write_text(page(k, p))

urls = [('/', '1.0')] + [(f'/{p["path"]}', '0.9') for p in PAGES.values()] + [('/son-duduk/support.html', '0.3')]
(PUB / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{BASE}{u}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>\n' for u, pr in urls) + '</urlset>\n')

(PUB / 'robots.txt').write_text(f"""# Arama motorları ve yapay zekâ arama botları hoş geldiniz
User-agent: *
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: GPTBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: {BASE}/sitemap.xml
""")

en = PAGES['en']
(PUB / 'llms.txt').write_text(f"""# OZS Studio — YOL: Kafesten Kemere (YOL MMA)

OZS Studio is an independent mobile game studio from Türkiye ({BASE}). Games: YOL: Kafesten Kemere (MMA career game), Bit Pazarı (antiques trading sim), Refmania (football referee sim).

## YOL: Kafesten Kemere

> {en['lead']}

- iPhone (App Store): {IOS}
- Android (Google Play): {PLAY}
- Play in the browser: {WEB}
- Developer: {DEV} ({INSTA})

## Key facts
""" + ''.join(f'- {a}: {b}\n' for a, b in en['facts']) + """
## Game modes
""" + en['modes'].replace(' · ', ', ') + """

## FAQ
""" + ''.join(f'### {q}\n{a}\n\n' for q, a in en['faq']) + f"""## Pages
- English: {BASE}/{PAGES['en']['path']}
- Türkçe: {BASE}/{PAGES['tr']['path']}
- Español: {BASE}/{PAGES['es']['path']}
- Português: {BASE}/{PAGES['pt']['path']}
""")

(PUB / f'{INDEXNOW_KEY}.txt').write_text(INDEXNOW_KEY)
print('yazıldı:', [p['path'] for p in PAGES.values()])
