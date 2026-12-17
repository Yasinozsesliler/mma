# Kulüp aylık hediye kozmetik. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar.
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"Her ay 1 premium kozmetik hediye": ["A free premium cosmetic every month","Un cosmético premium gratis cada mes","Um cosmético premium grátis todo mês","Премиум-предмет в подарок каждый месяц","Darmowy kosmetyk premium co miesiąc","Jeden Monat ein Premium-Item gratis","Un cosmétique premium offert chaque mois","Un cosmetico premium in regalo ogni mese","Kosmetik premium gratis setiap bulan","عنصر تجميلي مميز مجاني كل شهر"],
"Eldiven, şort, çerçeve ya da giriş efekti; seçtiğin hediye sende kalır": ["Gloves, shorts, a frame or a walkout effect; your pick stays yours","Guantes, pantalón, marco o efecto de entrada; lo que elijas es tuyo para siempre","Luvas, calção, moldura ou efeito de entrada; o que escolher fica com você","Перчатки, шорты, рамка или эффект выхода — выбранное остаётся у тебя","Rękawice, spodenki, ramka lub efekt wejścia; wybrany zostaje z tobą","Handschuhe, Shorts, Rahmen oder Einlaufeffekt – deine Wahl bleibt dir","Gants, short, cadre ou effet d'entrée ; ton choix te reste","Guantoni, pantaloncini, cornice o effetto d'ingresso; la tua scelta resta tua","Sarung, celana, bingkai atau efek masuk; pilihanmu tetap milikmu","قفازات أو شورت أو إطار أو مؤثر دخول؛ ما تختاره يبقى لك"],
"Ayın Kulüp hediyesi hazır": ["This month's Club gift is ready","El regalo del Club de este mes está listo","O presente do Clube deste mês está pronto","Подарок Клуба за этот месяц готов","Prezent Klubu na ten miesiąc czeka","Das Club-Geschenk dieses Monats ist bereit","Le cadeau du Club de ce mois est prêt","Il regalo del Club di questo mese è pronto","Hadiah Klub bulan ini sudah siap","هدية النادي لهذا الشهر جاهزة"],
"Dokun ve bir premium kozmetik seç": ["Tap and pick a premium cosmetic","Toca y elige un cosmético premium","Toque e escolha um cosmético premium","Нажми и выбери премиум-предмет","Dotknij i wybierz kosmetyk premium","Tippe und wähle ein Premium-Item","Touche et choisis un cosmétique premium","Tocca e scegli un cosmetico premium","Ketuk dan pilih kosmetik premium","اضغط واختر عنصرًا مميزًا"],
"Hediyen dolabında!": ["Your gift is in your locker!","¡Tu regalo está en tu taquilla!","Seu presente está no armário!","Подарок уже в твоём шкафчике!","Prezent jest w twojej szafce!","Dein Geschenk ist im Spind!","Ton cadeau est dans ton vestiaire !","Il regalo è nel tuo armadietto!","Hadiahmu ada di lokermu!","هديتك في خزانتك!"],
"Ayın Kulüp hediyesi": ["This month's Club gift","Regalo del Club del mes","Presente do Clube do mês","Подарок Клуба месяца","Prezent Klubu miesiąca","Club-Geschenk des Monats","Cadeau du Club du mois","Regalo del Club del mese","Hadiah Klub bulan ini","هدية النادي لهذا الشهر"],
"Kuşandın. Üyeliğin bitse de bu kozmetik sende kalır.": ["Equipped. It stays yours even if your membership ends.","Equipado. Sigue siendo tuyo aunque termine tu suscripción.","Equipado. Continua seu mesmo se a assinatura acabar.","Надето. Останется у тебя, даже если подписка закончится.","Założone. Zostaje twoje, nawet gdy członkostwo się skończy.","Angelegt. Es bleibt deins, auch wenn die Mitgliedschaft endet.","Équipé. Il reste à toi même si ton abonnement prend fin.","Equipaggiato. Resta tuo anche se l'abbonamento finisce.","Terpasang. Tetap milikmu walau keanggotaan berakhir.","تم ارتداؤه. يبقى لك حتى لو انتهت عضويتك."],
"Her ay bir tane seçebilirsin. Seçtiğin kozmetik kalıcı olarak senin olur.": ["You can pick one every month. Your pick is yours to keep.","Puedes elegir uno cada mes. Lo que elijas es tuyo para siempre.","Você pode escolher um por mês. O escolhido é seu para sempre.","Можно выбрать один в месяц. Выбранное остаётся навсегда.","Możesz wybrać jeden co miesiąc. Wybrany zostaje na zawsze.","Du kannst jeden Monat eins wählen. Es gehört dir dauerhaft.","Tu peux en choisir un par mois. Il est à toi pour de bon.","Puoi sceglierne uno al mese. Resta tuo per sempre.","Kamu bisa memilih satu setiap bulan. Pilihanmu jadi milikmu selamanya.","يمكنك اختيار واحد كل شهر. يصبح ملكك دائمًا."],
"{0} benim olsun": ["Make {0} mine","Quiero {0}","Quero {0}","Забираю «{0}»","Biorę {0}","{0} soll meins sein","Je prends {0}","Voglio {0}","Ambil {0}","أريد {0}"],
"Bir kozmetik seç": ["Pick a cosmetic","Elige un cosmético","Escolha um cosmético","Выбери предмет","Wybierz kosmetyk","Wähle ein Item","Choisis un cosmétique","Scegli un cosmetico","Pilih kosmetik","اختر عنصرًا"],
}
JA = {
"Her ay 1 premium kozmetik hediye":"毎月プレミアムコスメを1つプレゼント",
"Eldiven, şort, çerçeve ya da giriş efekti; seçtiğin hediye sende kalır":"グローブ、ショーツ、フレーム、入場エフェクトから選択。選んだものはずっと手元に",
"Ayın Kulüp hediyesi hazır":"今月のクラブギフトが届いています","Dokun ve bir premium kozmetik seç":"タップしてプレミアムコスメを選ぼう",
"Hediyen dolabında!":"ギフトはロッカーに入りました！","Ayın Kulüp hediyesi":"今月のクラブギフト",
"Kuşandın. Üyeliğin bitse de bu kozmetik sende kalır.":"装備しました。会員期間が終わってもあなたのものです。",
"Her ay bir tane seçebilirsin. Seçtiğin kozmetik kalıcı olarak senin olur.":"毎月1つ選べます。選んだコスメはずっとあなたのもの。",
"{0} benim olsun":"{0}をもらう","Bir kozmetik seç":"コスメを選ぶ",
}
if __name__ == '__main__':
    assert all(len(v) == 10 for v in T.values()) and set(T) == set(JA)
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
