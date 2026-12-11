# Kariyer Masası premium paneller. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar.
import importlib.util, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
 "IQ -1": ["IQ -1"]*10,
 "IQ +1": ["IQ +1"]*10,
 "Kondisyon -1": ["Cardio -1", "Cardio -1", "Cardio -1", "Выносливость -1", "Kondycja -1", "Kondition -1", "Cardio -1", "Fiato -1", "Stamina -1", "اللياقة -1"],
 "Kondisyon +{0}": ["Cardio +{0}", "Cardio +{0}", "Cardio +{0}", "Выносливость +{0}", "Kondycja +{0}", "Kondition +{0}", "Cardio +{0}", "Fiato +{0}", "Stamina +{0}", "اللياقة +{0}"],
 "HESAPLAR TUTMUYOR": ["THE BOOKS DON'T ADD UP", "LAS CUENTAS NO CUADRAN", "AS CONTAS NÃO BATEM", "СЧЕТА НЕ СХОДЯТСЯ", "RACHUNKI SIĘ NIE ZGADZAJĄ", "DIE ZAHLEN STIMMEN NICHT", "LES COMPTES NE COLLENT PAS", "I CONTI NON TORNANO", "PEMBUKUAN TIDAK COCOK", "الحسابات لا تتطابق"],
 "Menajerin bugüne kadar {0} çaldı.": ["Your manager has stolen {0} so far.", "Tu mánager te ha robado {0}.", "Seu empresário já roubou {0}.", "Менеджер уже украл {0}.", "Menedżer ukradł już {0}.", "Dein Manager hat bisher {0} gestohlen.", "Ton manager t'a volé {0}.", "Il tuo manager ha rubato {0}.", "Manajermu sudah mencuri {0}.", "سرق وكيلك {0} حتى الآن."],
 "KOV": ["FIRE", "DESPEDIR", "DEMITIR", "УВОЛИТЬ", "ZWOLNIJ", "FEUERN", "VIRER", "LICENZIA", "PECAT", "اطرده"],
 "KOMİSYON": ["COMMISSION", "COMISIÓN", "COMISSÃO", "КОМИССИЯ", "PROWIZJA", "PROVISION", "COMMISSION", "COMMISSIONE", "KOMISI", "العمولة"],
 "TEKLİF": ["OFFERS", "OFERTAS", "OFERTAS", "ПРЕДЛОЖЕНИЯ", "OFERTY", "ANGEBOTE", "OFFRES", "OFFERTE", "TAWARAN", "العروض"],
 "⚠ Risk: gizli kesinti": ["⚠ Risk: hidden skimming", "⚠ Riesgo: desvíos ocultos", "⚠ Risco: desvios ocultos", "⚠ Риск: скрытые удержания", "⚠ Ryzyko: ukryte potrącenia", "⚠ Risiko: heimliche Abzüge", "⚠ Risque : prélèvements cachés", "⚠ Rischio: trattenute nascoste", "⚠ Risiko: potongan tersembunyi", "⚠ خطر: اقتطاع خفي"],
 "★ Unvana hızlı yol": ["★ Faster title road", "★ Camino rápido al título", "★ Caminho rápido ao cinturão", "★ Быстрый путь к титулу", "★ Szybka droga po pas", "★ Schneller zum Titel", "★ Route rapide vers le titre", "★ Via rapida al titolo", "★ Jalan cepat ke gelar", "★ طريق أسرع للقب"],
 "KAMP BÜTÇESİ": ["CAMP BUDGET", "PRESUPUESTO DEL CAMPAMENTO", "ORÇAMENTO DO CAMP", "БЮДЖЕТ ЛАГЕРЯ", "BUDŻET OBOZU", "CAMP-BUDGET", "BUDGET DU CAMP", "BUDGET DEL CAMP", "ANGGARAN KAMP", "ميزانية المعسكر"],
 "4 / 4 PAY": ["4 / 4 SHARES", "4 / 4 PARTES", "4 / 4 PARTES", "4 / 4 ДОЛИ", "4 / 4 CZĘŚCI", "4 / 4 ANTEILE", "4 / 4 PARTS", "4 / 4 QUOTE", "4 / 4 BAGIAN", "4 / 4 حصص"],
 "Kademeye dokun: pay diğer kalemlerden otomatik kaydırılır. Sıfırda kalan kalem ceza verir.": ["Tap a level: shares shift automatically from the other items. Any item left at zero gives a penalty.", "Toca un nivel: las partes se mueven solas desde las otras partidas. Lo que quede en cero penaliza.", "Toque um nível: as partes saem automaticamente dos outros itens. O que ficar em zero penaliza.", "Нажми на уровень: доли сами перейдут из других статей. Пустая статья даёт штраф.", "Dotknij poziomu: części przesuną się same z innych pozycji. Pozycja na zero daje karę.", "Tippe auf eine Stufe: Anteile wandern automatisch von den anderen Posten. Ein Posten auf null bringt Abzug.", "Touche un niveau : les parts sont prises automatiquement sur les autres postes. Un poste à zéro pénalise.", "Tocca un livello: le quote si spostano da sole dalle altre voci. Una voce a zero penalizza.", "Ketuk level: bagian otomatis dipindah dari pos lain. Pos bernilai nol memberi penalti.", "اضغط على مستوى: تنتقل الحصص تلقائيًا من البنود الأخرى. البند الصفري يمنح عقوبة."],
}
if __name__ == '__main__':
    for k, v in T.items(): assert len(v) == 10, k
    kat.apply(T)
