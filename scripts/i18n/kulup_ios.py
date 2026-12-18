# iOS Kulüp yasal metni, kullanım koşulları bağlantısı, Arena'da rakip eşyası mağaza notu. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar.
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"Ödeme Apple Kimliği hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmedikçe otomatik yenilenir; Ayarlar > Apple Kimliği > Abonelikler'den istediğin zaman iptal edebilirsin.": [
"Payment is charged to your Apple ID account. The subscription renews automatically unless cancelled at least 24 hours before the end of the period; cancel anytime in Settings > Apple ID > Subscriptions.",
"El pago se carga a tu cuenta de Apple ID. La suscripción se renueva automáticamente salvo que la canceles al menos 24 horas antes de que acabe el periodo; cancela cuando quieras en Ajustes > ID de Apple > Suscripciones.",
"O pagamento é cobrado na sua conta Apple ID. A assinatura renova automaticamente, a menos que seja cancelada pelo menos 24 horas antes do fim do período; cancele quando quiser em Ajustes > ID Apple > Assinaturas.",
"Оплата списывается с учётной записи Apple ID. Подписка продлевается автоматически, если не отменить её минимум за 24 часа до конца периода; отменить можно в Настройки > Apple ID > Подписки.",
"Płatność pobierana jest z konta Apple ID. Subskrypcja odnawia się automatycznie, jeśli nie anulujesz jej co najmniej 24 godziny przed końcem okresu; anuluj w Ustawienia > Apple ID > Subskrypcje.",
"Die Zahlung wird deinem Apple-Account belastet. Das Abo verlängert sich automatisch, wenn es nicht mindestens 24 Stunden vor Ende des Zeitraums gekündigt wird; kündige jederzeit unter Einstellungen > Apple-Account > Abonnements.",
"Le paiement est débité de ton compte Apple. L'abonnement se renouvelle automatiquement sauf résiliation au moins 24 heures avant la fin de la période ; résilie à tout moment dans Réglages > Identifiant Apple > Abonnements.",
"Il pagamento viene addebitato sull'account Apple ID. L'abbonamento si rinnova automaticamente se non annullato almeno 24 ore prima della fine del periodo; annulla quando vuoi da Impostazioni > ID Apple > Abbonamenti.",
"Pembayaran ditagihkan ke akun Apple ID. Langganan diperpanjang otomatis kecuali dibatalkan minimal 24 jam sebelum periode berakhir; batalkan kapan saja di Pengaturan > ID Apple > Langganan.",
"يُخصم الدفع من حساب Apple ID. يتجدد الاشتراك تلقائيًا ما لم يُلغَ قبل 24 ساعة على الأقل من نهاية الفترة؛ ألغِه متى شئت من الإعدادات > Apple ID > الاشتراكات."],
"Kullanım Koşulları": ["Terms of Use","Términos de uso","Termos de uso","Условия использования","Warunki korzystania","Nutzungsbedingungen","Conditions d'utilisation","Termini d'uso","Ketentuan Penggunaan","شروط الاستخدام"],
"🛒 Bu eşyalar Dolap › Mağaza'da": ["🛒 Get these in Locker › Store","🛒 Están en Vestuario › Tienda","🛒 Disponíveis em Armário › Loja","🛒 Это есть в Шкафчике › Магазин","🛒 Znajdziesz je w Szafce › Sklep","🛒 Gibt's im Spind › Shop","🛒 Disponibles dans Vestiaire › Boutique","🛒 Li trovi in Armadietto › Negozio","🛒 Ada di Loker › Toko","🛒 متوفرة في الخزانة › المتجر"],
}
JA = {
"Ödeme Apple Kimliği hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmedikçe otomatik yenilenir; Ayarlar > Apple Kimliği > Abonelikler'den istediğin zaman iptal edebilirsin.":"お支払いはApple Accountに請求されます。期間終了の24時間前までに解約しない限り自動更新されます。設定 > Apple Account > サブスクリプションからいつでも解約できます。",
"Kullanım Koşulları":"利用規約",
"🛒 Bu eşyalar Dolap › Mağaza'da":"🛒 ロッカー › ショップで入手",
}
if __name__ == '__main__':
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
