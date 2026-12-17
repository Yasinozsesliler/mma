# Kulüp ilk ay %50 (ücretsiz deneme yerine). Sıra: en, es, pt, ru, pl, de, fr, it, id, ar.
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"İlk ay {0}, sonra {1}/ay": ["First month {0}, then {1}/mo","Primer mes {0}, luego {1}/mes","Primeiro mês {0}, depois {1}/mês","Первый месяц {0}, затем {1}/мес.","Pierwszy miesiąc {0}, potem {1}/mies.","Erster Monat {0}, danach {1}/Monat","Premier mois {0}, puis {1}/mois","Primo mese {0}, poi {1}/mese","Bulan pertama {0}, lalu {1}/bln","الشهر الأول {0}، ثم {1}/شهر"],
"İLK AY %50": ["50% OFF FIRST MONTH","50% EL PRIMER MES","50% NO PRIMEIRO MÊS","−50% НА ПЕРВЫЙ МЕСЯЦ","−50% NA PIERWSZY MIESIĄC","50% IM ERSTEN MONAT","−50 % LE PREMIER MOIS","50% IL PRIMO MESE","DISKON 50% BULAN PERTAMA","خصم 50% للشهر الأول"],
}
JA = {"İlk ay {0}, sonra {1}/ay":"初月{0}、その後{1}/月","İLK AY %50":"初月50%オフ"}
if __name__ == '__main__':
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
