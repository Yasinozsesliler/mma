# ASO güncellemesi (Aralık 2026): App Store ad/alt başlık/anahtar kelime/tanıtım ve Play başlık/kısa/uzun açıklama.
# İlkeler:
#  - App Store ad + alt başlık + anahtar kelime tek havuzdur: aynı kelime iki kez yazılmaz, boşluk yerine virgül.
#  - Ad ve alt başlık "mma oyunu / boks oyunu / dövüş oyunu / kariyer simülasyonu / menajer" gibi
#    birleşimleri kapsar; Apple kelimeleri kendi birleştirir.
#  - Çapraz yerelleştirme: ABD'de en-US + es-MX, Türkiye'de tr + en-GB indekslenir. es-MX'e İngilizce taşma kelimeleri,
#    en-GB'ye İngiltere için İngilizce + Türkiye için Türkçe taşma kelimeleri konur.
#  - Gerçek marka adı (UFC vb.) kullanılmaz (Apple 2.3.7 / 5.2).
#  - Play'de uzun açıklama da indekslenir: "Yeni" bölümü 1.3.9'a göre yenilenir, sonuna doğal bir arama paragrafı eklenir.
# Çalıştırma: python3 scripts/aso/aralik-2026.py
import json, pathlib, re

root = pathlib.Path(__file__).resolve().parents[2]
AS_P = root / 'store/appstore.json'
PL_P = root / 'store/listing.json'
AS = json.loads(AS_P.read_text())
PL = json.loads(PL_P.read_text())
WN = json.loads((root / 'store/whatsnew-1.3.9.json').read_text())

APPSTORE = {
    'tr': dict(
        name='YOL: MMA Dövüş & Kariyer Oyunu',
        subtitle='Boks & Kariyer Simülasyonu',
        keywords='kafes,güreş,kickboks,muay thai,jiu jitsu,menajer,patron,kemer,şampiyon,nakavt,antrenör,dövüşçü,oyun',
        promo='Sokaktan UCC kemerine MMA kariyerin. Yeni: Salonlar Ligi, zorluk kartları ve 1.200 ürünlük dev mağaza.',
    ),
    # İngiltere'nin ana dili; Türkiye'de de indekslenir (İngilizce + Türkçe taşma kelimeleri)
    'en-GB': dict(
        name='YOL: MMA Boxing Fighting Game',
        subtitle='Fight Career Sim & Manager',
        keywords='cage,wrestling,kickboxing,muay thai,champion,knockout,promoter,oyunları,kavga,sokak,turnuva,yumruk',
        promo='Your MMA career from the streets to the UCC belt. New: Gym League, difficulty cards and a 1,200-item store.',
        listing='en-US',
    ),
    'en-US': dict(
        name='YOL: MMA Career & Manager Sim',
        subtitle='Boxing Fighter Game & Tycoon',
        keywords='fighting,simulator,cage,wrestling,kickboxing,muay thai,bjj,champion,knockout,promoter,coach,offline',
        promo='Your MMA career from the streets to the UCC belt. New: Gym League, difficulty cards and a 1,200-item store.',
    ),
    # Meksika'nın ana dili; ABD'de de indekslenir (İspanyolca + İngilizce taşma kelimeleri)
    'es-MX': dict(
        name='YOL: Juego de Peleas MMA',
        subtitle='Boxeo, lucha libre y mánager',
        keywords='fight,martial,arts,sports,strategy,legend,street,boxer,story,pelea,box,luchador,campeón,nocaut,jaula',
        promo='Tu carrera de MMA de la calle al cinturón UCC. Nuevo: Liga de Gimnasios, cartas de dificultad y una tienda de 1.200 artículos.',
        listing='es-ES',
    ),
    'es-ES': dict(
        name='YOL: Juego de Peleas MMA',
        subtitle='Simulador de boxeo y mánager',
        keywords='lucha,jaula,kickboxing,muay thai,campeón,nocaut,jiu jitsu,entrenador,cinturón,luchador,carrera,pelea',
        promo='Tu carrera de MMA de la calle al cinturón UCC. Nuevo: Liga de Gimnasios, cartas de dificultad y una tienda de 1.200 artículos.',
    ),
    'pt-BR': dict(
        name='YOL: Jogo de Luta MMA e Boxe',
        subtitle='Lutador: carreira e empresário',
        keywords='jiu jitsu,muay thai,vale tudo,campeão,nocaute,kickboxing,treinador,cinturão,simulador,briga,esporte',
        promo='Sua carreira no MMA, das ruas ao cinturão UCC. Novo: Liga das Academias, cartas de dificuldade e uma loja com 1.200 itens.',
    ),
    'ru': dict(
        name='YOL: Бои ММА и карьера бойца',
        subtitle='Симулятор: клетка, бокс, лиги',
        keywords='mma,без правил,борьба,кикбоксинг,муай тай,чемпион,нокаут,джиу джитсу,менеджер,тренер,пояс,файтинг',
        promo='Твоя карьера в ММА: от улицы до пояса UCC. Новое: Лига залов, карты сложности и магазин на 1200 товаров.',
    ),
    'pl': dict(
        name='YOL: Gra MMA, Walki i Kariera',
        subtitle='Symulator boksu i menedżera',
        keywords='zawodnik,zapasy,kickboxing,muay thai,mistrz,nokaut,jiu jitsu,trener,promotor,klatka,boks,bijatyka',
        promo='Twoja kariera MMA od ulicy do pasa UCC. Nowość: Liga Klubów, karty trudności i sklep z 1200 przedmiotami.',
    ),
    'de-DE': dict(
        name='YOL: MMA Kampfspiel & Karriere',
        subtitle='Box-Simulator & Manager',
        keywords='kampf,ringen,kickboxen,muay thai,champion,knockout,bjj,promoter,trainer,gürtel,boxen,käfig,kämpfer',
        promo='Deine MMA-Karriere von der Straße bis zum UCC-Gürtel. Neu: Gym-Liga, Schwierigkeitskarten und ein Shop mit 1.200 Artikeln.',
    ),
    'fr-FR': dict(
        name='YOL: Jeu de Combat MMA & Boxe',
        subtitle='Simulateur carrière & manager',
        keywords='lutte,cage,kickboxing,muay thai,champion,jiu jitsu,promoteur,entraîneur,ceinture,combattant,bagarre',
        promo='Ta carrière MMA, de la rue à la ceinture UCC. Nouveau : Ligue des salles, cartes de difficulté et une boutique de 1 200 articles.',
    ),
    'it': dict(
        name='YOL: Gioco di Lotta MMA e Boxe',
        subtitle='Carriera, manager, simulatore',
        keywords='combattimento,gabbia,kickboxing,muay thai,campione,knockout,allenatore,cintura,lottatore,picchiaduro',
        promo='La tua carriera MMA dalla strada alla cintura UCC. Novità: Lega delle palestre, carte difficoltà e un negozio da 1.200 articoli.',
    ),
    'id': dict(
        name='YOL: Game Tarung MMA & Tinju',
        subtitle='Simulasi karier & manajer',
        keywords='kandang,gulat,kickboxing,muay thai,juara,knockout,bjj,pelatih,promotor,sabuk,bela diri,petarung',
        promo='Karier MMA-mu dari jalanan ke sabuk UCC. Baru: Liga Sasana, kartu tantangan, dan toko berisi 1.200 barang.',
    ),
    'ar-SA': dict(
        name='YOL: لعبة قتال MMA ومسيرة',
        subtitle='محاكاة مسيرة ومدير وملاكمة',
        keywords='مصارعة,كيك بوكسينغ,مواي تاي,بطل,ضربة قاضية,جوجيتسو,مدرب,حكم,حزام,فنون قتالية,مقاتل,قفص,العاب,رياضة',
        promo='مسيرتك في الفنون القتالية المختلطة من الشارع إلى حزام UCC. جديد: دوري الأندية وبطاقات الصعوبة ومتجر بـ1200 منتج.',
    ),
}

PLAY = {
    'tr-TR': ('YOL: MMA Dövüş & Kariyer Oyunu', 'MMA oyunu: boks, kafes dövüşü, kariyer simülasyonu, menajer ve patron modu.'),
    'en-US': ('YOL: MMA & Boxing Career Game', 'MMA fighting game & career sim: win the belt, manage fighters, run a promotion.'),
    'es-ES': ('YOL: Juego de Peleas MMA', 'Juego de MMA y boxeo: carrera de luchador, modo mánager y tu propia promotora.'),
    'pt-BR': ('YOL: Jogo de Luta MMA e Boxe', 'Jogo de MMA e boxe: carreira de lutador, modo empresário e sua organização.'),
    'ru-RU': ('YOL: Бои ММА и карьера бойца', 'Игра про ММА и бокс: карьера бойца, режим менеджера и своя организация.'),
    'pl-PL': ('YOL: Gra MMA, Walki i Kariera', 'Gra MMA i boks: kariera zawodnika, tryb menedżera i własna federacja.'),
    'it-IT': ('YOL: Gioco di Lotta MMA e Boxe', 'Gioco di MMA e boxe: carriera da lottatore, modalità manager e promoter.'),
    'id': ('YOL: Game Tarung MMA & Tinju', 'Game MMA & tinju: karier petarung, mode manajer, dan promosi milikmu sendiri.'),
    'ar': ('YOL: لعبة قتال MMA ومسيرة', 'لعبة MMA وملاكمة: مسيرة مقاتل ووضع المدير ومنظمتك الخاصة.'),
    'de-DE': ('YOL: MMA Kampfspiel & Karriere', 'MMA- und Boxspiel: Kämpfer-Karriere, Manager-Modus und eigene Organisation.'),
    'fr-FR': ('YOL: Jeu de Combat MMA & Boxe', 'Jeu de MMA et de boxe : carrière de combattant, mode manager et promoteur.'),
}

# Uzun açıklamanın sonuna (kurgu uyarısından önce) eklenen doğal arama paragrafı
SEO = {
    'tr-TR': 'MMA oyunu, boks oyunu ya da kafes dövüşü oyunu arıyorsan YOL tam sana göre: dövüşçü kariyerini, menajerliği ve organizasyon yönetimini tek bir dövüş simülasyonunda birleştirir.',
    'en-US': 'Looking for an MMA game, a boxing game or a fighter career simulator? YOL brings fighter career, MMA manager and promoter tycoon gameplay together in one offline sports sim.',
    'es-ES': '¿Buscas un juego de MMA, un juego de boxeo o un simulador de carrera de luchador? YOL une carrera, mánager y promotora en un solo juego de peleas.',
    'pt-BR': 'Procurando um jogo de MMA, um jogo de boxe ou um simulador de carreira de lutador? YOL junta carreira, empresário e promotor em um só jogo de luta.',
    'ru-RU': 'Ищешь игру про ММА, бокс или симулятор карьеры бойца? YOL объединяет карьеру, менеджера и промоутера в одной спортивной игре.',
    'pl-PL': 'Szukasz gry MMA, gry bokserskiej albo symulatora kariery zawodnika? YOL łączy karierę, menedżera i promotora w jednej grze o walkach.',
    'it-IT': 'Cerchi un gioco di MMA, un gioco di boxe o un simulatore di carriera da lottatore? YOL unisce carriera, manager e promoter in un unico gioco di lotta.',
    'id': 'Cari game MMA atau game tinju? YOL adalah game tarung dan simulasi karier petarung.',
    'ar': 'تبحث عن لعبة MMA أو لعبة ملاكمة أو محاكاة مسيرة مقاتل؟ تجمع YOL المسيرة والإدارة والترويج في لعبة قتال واحدة.',
    'de-DE': 'Du suchst ein MMA-Spiel, ein Boxspiel oder einen Karriere-Simulator für Kämpfer? YOL vereint Karriere, Manager und Promoter in einem Kampfsportspiel.',
    'fr-FR': 'Tu cherches un jeu de MMA, un jeu de boxe ou un simulateur de carrière de combattant ? YOL réunit carrière, manager et promoteur dans un seul jeu de combat.',
}
WN_KEY = {'tr-TR': 'tr', 'en-US': 'en-US', 'es-ES': 'es-ES', 'pt-BR': 'pt-BR', 'ru-RU': 'ru', 'pl-PL': 'pl', 'it-IT': 'it', 'id': 'id', 'ar': 'ar-SA', 'de-DE': 'de-DE', 'fr-FR': 'fr-FR'}
AS_LISTING = {'tr': 'tr-TR', 'en-US': 'en-US', 'es-ES': 'es-ES', 'pt-BR': 'pt-BR', 'ru': 'ru-RU', 'pl': 'pl-PL', 'it': 'it-IT', 'id': 'id', 'ar-SA': 'ar', 'de-DE': 'de-DE', 'fr-FR': 'fr-FR'}

L = len
errors = []
words = lambda s: {w for w in re.split(r'[\s,&:;\-–]+', s.lower()) if len(w) > 1}
for loc, a in APPSTORE.items():
    for f, lim in (('name', 30), ('subtitle', 30), ('keywords', 100), ('promo', 170)):
        if L(a[f]) > lim:
            errors.append(f'{loc} {f} {L(a[f])}>{lim}')
    if ', ' in a['keywords']:
        errors.append(f'{loc} keywords: virgülden sonra boşluk')
    kw = a['keywords'].split(',')
    if len(kw) != len(set(kw)):
        errors.append(f'{loc} keywords tekrar')
    dup = words(a['keywords']) & (words(a['name']) | words(a['subtitle'])) - {'yol'}
    if dup:
        errors.append(f'{loc} ad/alt başlıkta zaten var: {sorted(dup)}')
    if re.search(r'\bufc\b', (a['name'] + a['subtitle'] + a['keywords']).lower()):
        errors.append(f'{loc} marka adı')

for loc, (title, short) in PLAY.items():
    if L(title) > 30: errors.append(f'{loc} Play başlık {L(title)}')
    if L(short) > 80: errors.append(f'{loc} Play kısa {L(short)}')

new_full = {}
for loc, p in PL.items():
    full = p['full']
    i = full.find('🆕')
    j = full.find('\n\n', i)
    head = full[i:full.find('\n', i)]
    yeni = [l[2:] for l in WN[WN_KEY[loc]]['whatsNew'].split('\n') if l.startswith('• ')][:6]
    eski = [l for l in full[i:j].split('\n')[1:] if l.startswith('• ')][1:4]  # menajer, patron, ligler
    for keep_old, seo in [(3, SEO[loc]), (2, SEO[loc]), (1, SEO[loc]), (0, SEO[loc]), (3, ''), (2, ''), (1, ''), (0, '')]:
        block = head + '\n' + '\n'.join(['• ' + x for x in yeni] + eski[:keep_old])
        body = full[:i] + block + full[j:]
        # Kurgu uyarısı son paragrafsa arama paragrafı ondan önce, yoksa en sona
        k = body.rstrip().rfind('\n\n')
        last = body[k + 2:]
        if not seo:
            cand = body
        elif k > 0 and len(last) < 120 and '\n' not in last.strip():
            cand = body[:k] + '\n\n' + seo + '\n\n' + last
        else:
            cand = body.rstrip() + '\n\n' + seo
        if L(cand) <= 4000:
            break
    else:
        errors.append(f'{loc} uzun açıklama sığmadı')
    new_full[loc] = cand

if errors:
    print('\n'.join(errors))
    raise SystemExit(1)

for loc, a in APPSTORE.items():
    cur = AS.get(loc, {})
    AS[loc] = {'name': a['name'], 'subtitle': a['subtitle'], 'promo': a['promo'], 'keywords': a['keywords'], 'listing': a.get('listing', cur.get('listing', AS_LISTING.get(loc)))}
for loc, (title, short) in PLAY.items():
    PL[loc]['title'] = title
    PL[loc]['short'] = short
    PL[loc]['full'] = new_full[loc]
AS_P.write_text(json.dumps(AS, ensure_ascii=False, indent=2) + '\n')
PL_P.write_text(json.dumps(PL, ensure_ascii=False, indent=2) + '\n')
for loc, a in AS.items():
    print(f"{loc:6} {L(a['name']):2}/{L(a['subtitle']):2}/{L(a['keywords']):3}  {a['name']} | {a['subtitle']}")
for loc in PL:
    print(f'{loc:6} play {L(PL[loc]["title"]):2}/{L(PL[loc]["short"]):2}/{L(PL[loc]["full"])}')
