# Arena: ülke ligi skor tablosu, hazır dövüşçü, Arena→kariyer köprüsü metinleri.
# Kaynak: arena_ulke_kariyer.tsv (tr, en, es, pt, ru, pl, de, fr, it, id, ar, ja).
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
rows = [l.split('\t') for l in pathlib.Path(__file__).with_name('arena_ulke_kariyer.tsv').read_text().splitlines() if l.strip()]
assert all(len(r) == 12 for r in rows), [r[0] for r in rows if len(r) != 12]
T = {r[0]: r[1:11] for r in rows}
JA = {r[0]: r[11] for r in rows}
if __name__ == '__main__':
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
