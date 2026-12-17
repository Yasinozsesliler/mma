# Premium noktaları: rakip seçimi efsane kartı, Şampiyon kampı, sosyal rozet ve filtreler. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar.
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"ŞAMPİYON'A ÖZEL · EFSANE RAKİPLER": ["CHAMPION EXCLUSIVE · LEGEND OPPONENTS","EXCLUSIVO CAMPEÓN · RIVALES LEYENDA","EXCLUSIVO CAMPEÃO · RIVAIS LENDÁRIOS","ДЛЯ ЧЕМПИОНА · ЛЕГЕНДАРНЫЕ СОПЕРНИКИ","DLA MISTRZA · LEGENDARNI RYWALE","NUR FÜR CHAMPIONS · LEGENDÄRE GEGNER","EXCLUSIF CHAMPION · ADVERSAIRES LÉGENDAIRES","ESCLUSIVA CAMPIONE · AVVERSARI LEGGENDARI","KHUSUS JUARA · LAWAN LEGENDA","حصري للبطل · خصوم أسطوريون"],
"Efsanelerin karşısına çık": ["Face the legends","Enfréntate a las leyendas","Enfrente as lendas","Выйди против легенд","Zmierz się z legendami","Tritt gegen Legenden an","Affronte les légendes","Affronta le leggende","Hadapi para legenda","واجه الأساطير"],
"Efsane Yolları'nda {0} efsanenin büyük maçları seni bekliyor.": ["The big fights of {0} legends await you in Legend Roads.","Los grandes combates de {0} leyendas te esperan en Caminos de Leyenda.","As grandes lutas de {0} lendas esperam por você nos Caminhos de Lenda.","Главные бои {0} легенд ждут тебя в «Путях легенд».","Wielkie walki {0} legend czekają na ciebie w Drogach Legend.","Die großen Kämpfe von {0} Legenden warten in den Legendenwegen auf dich.","Les grands combats de {0} légendes t'attendent dans les Voies des Légendes.","I grandi incontri di {0} leggende ti aspettano nelle Vie delle Leggende.","Laga-laga besar {0} legenda menantimu di Jalan Legenda.","نزالات {0} أسطورة الكبرى بانتظارك في طرق الأساطير."],
"ŞAMPİYON KAMPI": ["CHAMPION CAMP","CAMPAMENTO CAMPEÓN","CAMP CAMPEÃO","ЛАГЕРЬ ЧЕМПИОНА","OBÓZ MISTRZA","CHAMPION-CAMP","CAMP CHAMPION","CAMPO CAMPIONE","KAMP JUARA","معسكر البطل"],
"Kamp ödülleri reklamsız, anında": ["Camp rewards instantly, no ads","Recompensas de campamento al instante, sin anuncios","Recompensas do camp na hora, sem anúncios","Награды лагеря сразу, без рекламы","Nagrody z obozu od razu, bez reklam","Camp-Belohnungen sofort, ohne Werbung","Récompenses du camp immédiates, sans pub","Premi del campo subito, senza pubblicità","Hadiah kamp instan, tanpa iklan","مكافآت المعسكر فورًا بلا إعلانات"],
"Şampiyon Paketi ile kamptaki bütün ödüller reklam izlemeden gelir; geçiş reklamı da kalkar.": ["With the Champion Pack every camp reward comes without watching ads, and interstitial ads are gone too.","Con el Paquete Campeón todas las recompensas del campamento llegan sin ver anuncios y desaparecen los intersticiales.","Com o Pacote Campeão todas as recompensas do camp chegam sem anúncios, e os intersticiais também somem.","С Набором чемпиона все награды лагеря приходят без рекламы, а межстраничная реклама исчезает.","Z Pakietem Mistrza wszystkie nagrody z obozu przychodzą bez reklam, a reklamy pełnoekranowe znikają.","Mit dem Champion-Paket gibt es alle Camp-Belohnungen ohne Werbung, und Zwischenwerbung entfällt.","Avec le Pack Champion, toutes les récompenses du camp arrivent sans pub, et les interstitielles disparaissent.","Con il Pacchetto Campione tutti i premi del campo arrivano senza pubblicità e spariscono gli interstiziali.","Dengan Paket Juara semua hadiah kamp datang tanpa iklan, dan iklan interstisial hilang.","مع حزمة البطل تأتي كل مكافآت المعسكر دون إعلانات وتختفي الإعلانات البينية."],
"Şampiyon rozeti al": ["Get Champion badge","Consigue la insignia","Ganhe o selo","Получить знак","Zdobądź odznakę","Abzeichen holen","Obtenir le badge","Ottieni il badge","Dapatkan lencana","احصل على الشارة"],
"Gör ›": ["See ›","Ver ›","Ver ›","Смотреть ›","Zobacz ›","Ansehen ›","Voir ›","Vedi ›","Lihat ›","عرض ›"],
"ŞAMPİYON ROZETİ": ["CHAMPION BADGE","INSIGNIA DE CAMPEÓN","SELO DE CAMPEÃO","ЗНАК ЧЕМПИОНА","ODZNAKA MISTRZA","CHAMPION-ABZEICHEN","BADGE CHAMPION","BADGE CAMPIONE","LENCANA JUARA","شارة البطل"],
"Sosyal medyada isminin yanında altın Şampiyon rozeti, premium fotoğraf filtreleri ve bütün Şampiyon Paketi ayrıcalıkları. Tek seferlik alım.": ["A gold Champion badge next to your name on social media, premium photo filters and every Champion Pack perk. One-time purchase.","Insignia dorada de Campeón junto a tu nombre en redes, filtros de foto premium y todas las ventajas del Paquete Campeón. Pago único.","Selo dourado de Campeão ao lado do seu nome nas redes, filtros de foto premium e todas as vantagens do Pacote Campeão. Compra única.","Золотой знак чемпиона рядом с именем в соцсетях, премиум-фильтры для фото и все бонусы Набора чемпиона. Разовая покупка.","Złota odznaka Mistrza przy nazwisku w mediach społecznościowych, filtry premium i wszystkie korzyści Pakietu Mistrza. Jednorazowy zakup.","Goldenes Champion-Abzeichen neben deinem Namen in Social Media, Premium-Fotofilter und alle Vorteile des Champion-Pakets. Einmalkauf.","Badge Champion doré à côté de ton nom sur les réseaux, filtres photo premium et tous les avantages du Pack Champion. Achat unique.","Badge dorato da Campione accanto al tuo nome sui social, filtri foto premium e tutti i vantaggi del Pacchetto Campione. Acquisto una tantum.","Lencana Juara emas di samping namamu di media sosial, filter foto premium, dan semua keuntungan Paket Juara. Sekali bayar.","شارة البطل الذهبية بجانب اسمك في وسائل التواصل، وفلاتر صور مميزة، وكل مزايا حزمة البطل. شراء لمرة واحدة."],
"Sinema": ["Cinema","Cine","Cinema","Кино","Kino","Kino","Cinéma","Cinema","Sinema","سينما"],
}
JA = {
"ŞAMPİYON'A ÖZEL · EFSANE RAKİPLER":"チャンピオン限定 · レジェンドの対戦相手","Efsanelerin karşısına çık":"レジェンドと戦おう",
"Efsane Yolları'nda {0} efsanenin büyük maçları seni bekliyor.":"レジェンドロードで{0}人のレジェンドの名勝負が待っています。",
"ŞAMPİYON KAMPI":"チャンピオンキャンプ","Kamp ödülleri reklamsız, anında":"キャンプ報酬を広告なしで即受け取り",
"Şampiyon Paketi ile kamptaki bütün ödüller reklam izlemeden gelir; geçiş reklamı da kalkar.":"チャンピオンパックならキャンプの報酬はすべて広告なしで届き、インタースティシャル広告も消えます。",
"Şampiyon rozeti al":"バッジを入手","Gör ›":"見る ›","ŞAMPİYON ROZETİ":"チャンピオンバッジ",
"Sosyal medyada isminin yanında altın Şampiyon rozeti, premium fotoğraf filtreleri ve bütün Şampiyon Paketi ayrıcalıkları. Tek seferlik alım.":"SNSで名前の横に金のチャンピオンバッジ、プレミアム写真フィルター、チャンピオンパックの全特典。買い切りです。",
"Sinema":"シネマ",
}
if __name__ == '__main__':
    assert all(len(v) == 10 for v in T.values()) and set(T) == set(JA)
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
