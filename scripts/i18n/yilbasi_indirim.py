# Yılbaşı İndirimi duyurusu (mağaza ve kariyer şeridi). Sıra: en, es, pt, ru, pl, de, fr, it, id, ar. Japonca ayrı eklenir.
import importlib.util, pathlib, re
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"YILBAŞI İNDİRİMİ": ["NEW YEAR SALE","OFERTA DE AÑO NUEVO","PROMOÇÃO DE ANO NOVO","НОВОГОДНЯЯ СКИДКА","WYPRZEDAŻ NOWOROCZNA","NEUJAHRS-SALE","SOLDES DU NOUVEL AN","SALDI DI CAPODANNO","DISKON TAHUN BARU","تخفيضات رأس السنة"],
"Bütün paketler ve modlar indirimli · bitişe {0}": ["All packs and modes on sale · ends in {0}","Todos los packs y modos en oferta · termina en {0}","Todos os pacotes e modos em promoção · termina em {0}","Все наборы и режимы со скидкой · до конца {0}","Wszystkie pakiety i tryby w promocji · koniec za {0}","Alle Pakete und Modi im Angebot · endet in {0}","Tous les packs et modes en promo · fin dans {0}","Tutti i pacchetti e le modalità in offerta · termina tra {0}","Semua paket dan mode diskon · berakhir {0}","كل الحزم والأنماط بخصم · ينتهي خلال {0}"],
"Modlar ve kozmetik paketleri indirimde": ["Modes and cosmetic packs on sale","Modos y packs cosméticos en oferta","Modos e pacotes cosméticos em promoção","Режимы и наборы облика со скидкой","Tryby i pakiety kosmetyczne w promocji","Modi und Kosmetikpakete im Angebot","Modes et packs cosmétiques en promo","Modalità e pacchetti estetici in offerta","Mode dan paket kosmetik diskon","الأنماط وحزم المظهر بخصم"],
}
JA = {"YILBAŞI İNDİRİMİ": "新年セール", "Bütün paketler ve modlar indirimli · bitişe {0}": "全パック・全モードがセール中 · 終了まで{0}", "Modlar ve kozmetik paketleri indirimde": "モードとコスメパックがセール中"}
if __name__ == '__main__':
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join(f'  {k!r}: {v!r},\n'.replace("'", '"') for k, v in JA.items() if f'"{k}"' not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
