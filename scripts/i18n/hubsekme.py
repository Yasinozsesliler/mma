# Kariyer sekmesinin bölüm adları. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar.
import importlib.util, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"Bugün": ["Today","Hoy","Hoje","Сегодня","Dziś","Heute","Aujourd'hui","Oggi","Hari ini","اليوم"],
"Yol": ["Path","Camino","Rota","Путь","Droga","Weg","Parcours","Percorso","Jalur","المسار"],
"Haberler": ["News","Noticias","Notícias","Новости","Wiadomości","News","Actus","Notizie","Berita","الأخبار"],
}
if __name__ == '__main__':
    kat.apply(T)
