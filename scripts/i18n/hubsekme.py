# Kariyer sekmesinin bölüm adları. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar.
import importlib.util, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"Bugün": ["Today","Hoy","Hoje","Сегодня","Dziś","Heute","Aujourd'hui","Oggi","Hari ini","اليوم"],
"Yol": ["Path","Camino","Rota","Путь","Droga","Weg","Parcours","Percorso","Jalur","المسار"],
"Afiş ve detay": ["Poster & details","Cartel y detalles","Pôster e detalhes","Афиша и детали","Plakat i szczegóły","Plakat & Details","Affiche et détails","Locandina e dettagli","Poster & detail","الملصق والتفاصيل"],
"SEYİRCİ": ["CROWD","PÚBLICO","TORCIDA","ЗАЛ","PUBLIKA","PUBLIKUM","PUBLIC","PUBBLICO","PENONTON","الجمهور"],
"Kafese ilk adımını attın. Bir sonraki maça güçlü dön:": ["You took your first step into the cage. Come back stronger next fight:","Diste tu primer paso en la jaula. Vuelve más fuerte en la próxima pelea:","Você deu o primeiro passo no octógono. Volte mais forte na próxima luta:","Ты сделал первый шаг в клетку. Вернись сильнее в следующем бою:","Zrobiłeś pierwszy krok w klatce. Wróć silniejszy w następnej walce:","Du hast deinen ersten Schritt in den Käfig gemacht. Komm im nächsten Kampf stärker zurück:","Tu as fait ton premier pas dans la cage. Reviens plus fort au prochain combat :","Hai fatto il primo passo nella gabbia. Torna più forte al prossimo incontro:","Kamu sudah melangkah pertama ke oktagon. Kembali lebih kuat di laga berikutnya:","خطوت أولى خطواتك في القفص. عُد أقوى في النزال القادم:"],
"Haberler": ["News","Noticias","Notícias","Новости","Wiadomości","News","Actus","Notizie","Berita","الأخبار"],
}
if __name__ == '__main__':
    kat.apply(T)
