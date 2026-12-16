# Online Arena premium tasarım metinleri. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar. Japonca ayrı.
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"ARENA PUANI": ["ARENA RATING","PUNTOS DE ARENA","PONTOS DE ARENA","РЕЙТИНГ АРЕНЫ","PUNKTY ARENY","ARENA-PUNKTE","POINTS D'ARÈNE","PUNTI ARENA","POIN ARENA","نقاط الساحة"],
"Bugün {0} ücretsiz": ["{0} free today","{0} gratis hoy","{0} grátis hoje","{0} бесплатно сегодня","{0} darmowych dziś","Heute {0} gratis","{0} gratuits aujourd'hui","{0} gratis oggi","{0} gratis hari ini","{0} مجانية اليوم"],
"BİLET": ["TICKETS","TICKETS","INGRESSOS","БИЛЕТОВ","BILETÓW","TICKETS","TICKETS","BIGLIETTI","TIKET","تذاكر"],
"DENK": ["EVEN","PAREJO","EQUILIBRADO","РАВНЫЙ","WYRÓWNANY","AUSGEGLICHEN","ÉQUILIBRÉ","ALLA PARI","SEIMBANG","متكافئ"],
"KOLAY": ["EASY","FÁCIL","FÁCIL","ЛЕГКО","ŁATWY","LEICHT","FACILE","FACILE","MUDAH","سهل"],
"ZOR": ["HARD","DIFÍCIL","DIFÍCIL","СЛОЖНО","TRUDNY","SCHWER","DIFFICILE","DIFFICILE","SULIT","صعب"],
"En üst ligdesin": ["You're in the top league","Estás en la liga más alta","Você está na liga mais alta","Ты в высшей лиге","Jesteś w najwyższej lidze","Du bist in der höchsten Liga","Tu es dans la ligue la plus haute","Sei nella lega più alta","Kamu di liga tertinggi","أنت في أعلى دوري"],
"Giriş": ["Entry","Entrada","Entrada","Вход","Wejście","Einsatz","Entrée","Ingresso","Masuk","الدخول"],
"Güç karşılaştırması": ["Power comparison","Comparación de poder","Comparação de força","Сравнение силы","Porównanie siły","Stärkevergleich","Comparaison de puissance","Confronto di potenza","Perbandingan kekuatan","مقارنة القوة"],
"Kaybedersen": ["If you lose","Si pierdes","Se perder","Если проиграешь","Jeśli przegrasz","Bei Niederlage","Si tu perds","Se perdi","Jika kalah","إن خسرت"],
"Kazanırsan": ["If you win","Si ganas","Se vencer","Если победишь","Jeśli wygrasz","Bei Sieg","Si tu gagnes","Se vinci","Jika menang","إن فزت"],
"SEZON": ["SEASON","TEMPORADA","TEMPORADA","СЕЗОН","SEZON","SAISON","SAISON","STAGIONE","MUSIM","الموسم"],
"Saldırdı, kazandı": ["Attacked and won","Atacó y ganó","Atacou e venceu","Напал и победил","Zaatakował i wygrał","Hat angegriffen und gewonnen","A attaqué et gagné","Ha attaccato e vinto","Menyerang dan menang","هاجم وفاز"],
"Saldırdı, savundun": ["Attacked, you defended","Atacó, defendiste","Atacou, você defendeu","Напал, ты отбился","Zaatakował, obroniłeś się","Hat angegriffen, du hast verteidigt","A attaqué, tu as défendu","Ha attaccato, hai difeso","Menyerang, kamu bertahan","هاجم ودافعت"],
"Sen yokken": ["While you were away","Mientras no estabas","Enquanto você estava fora","Пока тебя не было","Gdy cię nie było","Während du weg warst","Pendant ton absence","Mentre eri via","Saat kamu pergi","أثناء غيابك"],
"{0} için {1} puan": ["{1} pts to {0}","{1} pts para {0}","{1} pts para {0}","{1} очк. до: {0}","{1} pkt do: {0}","Noch {1} Pkt. bis {0}","{1} pts avant {0}","{1} pt per {0}","{1} poin lagi ke {0}","{1} نقطة حتى {0}"],
}
JA = {"ARENA PUANI":"アリーナポイント","Bugün {0} ücretsiz":"今日の無料{0}枚","BİLET":"枚","DENK":"互角","KOLAY":"格下","ZOR":"格上","En üst ligdesin":"最上位リーグです","Giriş":"参加","Güç karşılaştırması":"能力比較","Kaybedersen":"負けたら","Kazanırsan":"勝ったら","SEZON":"シーズン","Saldırdı, kazandı":"挑戦を受け敗北","Saldırdı, savundun":"挑戦を退けた","Sen yokken":"留守中の出来事","{0} için {1} puan":"{0}まであと{1}ポイント"}
if __name__ == '__main__':
    assert all(len(v) == 10 for v in T.values()) and set(T) == set(JA)
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
