# Android: Google ödeme penceresinden dönen oyuncuya ödeme yolu yardımı. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar. Japonca ayrı.
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"Ödeme yöntemin mi yok?": ["No payment method?","¿No tienes método de pago?","Sem forma de pagamento?","Нет способа оплаты?","Brak metody płatności?","Keine Zahlungsmethode?","Pas de moyen de paiement ?","Nessun metodo di pagamento?","Tidak punya metode pembayaran?","ليس لديك وسيلة دفع؟"],
"Google Play'de kayıtlı bir ödeme yöntemin yoksa kredi kartı olmadan da ödeyebilirsin:": ["If you have no payment method saved in Google Play, you can still pay without a credit card:","Si no tienes un método de pago en Google Play, también puedes pagar sin tarjeta de crédito:","Se você não tem forma de pagamento no Google Play, ainda pode pagar sem cartão de crédito:","Если в Google Play нет способа оплаты, можно заплатить и без кредитной карты:","Jeśli nie masz metody płatności w Google Play, możesz zapłacić bez karty kredytowej:","Wenn in Google Play keine Zahlungsmethode hinterlegt ist, kannst du auch ohne Kreditkarte zahlen:","Si tu n'as pas de moyen de paiement dans Google Play, tu peux payer sans carte bancaire :","Se non hai un metodo di pagamento su Google Play, puoi pagare anche senza carta di credito:","Jika tidak punya metode pembayaran di Google Play, kamu tetap bisa bayar tanpa kartu kredit:","إن لم تكن لديك وسيلة دفع في Google Play فيمكنك الدفع دون بطاقة ائتمان:"],
"• Hat faturana ya da TL bakiyene yansıt (Google Play'de operatör ödemesi, ör. Turkcell Paycell)": ["• Charge it to your phone bill or credit (carrier billing in Google Play, where available)","• Cárgalo a tu factura o saldo del móvil (pago por operador en Google Play, si está disponible)","• Cobre na conta ou crédito do celular (cobrança via operadora no Google Play, onde disponível)","• Оплати со счёта мобильного (оплата через оператора в Google Play, где доступна)","• Obciąż rachunek lub doładowanie telefonu (płatność przez operatora w Google Play, jeśli dostępna)","• Über die Handyrechnung oder das Guthaben zahlen (Mobilfunkabrechnung in Google Play, wo verfügbar)","• Facture-le sur ta facture ou ton crédit mobile (paiement opérateur dans Google Play, si disponible)","• Addebitalo sul conto o credito telefonico (pagamento tramite operatore su Google Play, se disponibile)","• Tagihkan ke pulsa atau tagihan ponsel (pembayaran operator di Google Play, jika tersedia)","• احسبها على فاتورة أو رصيد هاتفك (الدفع عبر المشغّل في Google Play حيث يتوفر)"],
"• Google Play hediye kodu kullan (marketlerde ve online satılır)": ["• Use a Google Play gift code (sold in stores and online)","• Usa un código de regalo de Google Play (se vende en tiendas y online)","• Use um código-presente do Google Play (vendido em lojas e online)","• Используй подарочный код Google Play (продаётся в магазинах и онлайн)","• Użyj kodu podarunkowego Google Play (w sklepach i online)","• Einen Google Play-Geschenkcode verwenden (im Handel und online erhältlich)","• Utilise un code cadeau Google Play (vendu en magasin et en ligne)","• Usa un codice regalo Google Play (in vendita nei negozi e online)","• Pakai kode hadiah Google Play (dijual di toko dan online)","• استخدم رمز هدية Google Play (يُباع في المتاجر وعبر الإنترنت)"],
"• Banka kartı ya da kredi kartı ekle": ["• Add a debit or credit card","• Añade una tarjeta de débito o crédito","• Adicione um cartão de débito ou crédito","• Добавь дебетовую или кредитную карту","• Dodaj kartę debetową lub kredytową","• Debit- oder Kreditkarte hinzufügen","• Ajoute une carte bancaire","• Aggiungi una carta di debito o di credito","• Tambahkan kartu debit atau kredit","• أضف بطاقة خصم أو ائتمان"],
"Ödeme yöntemlerini aç": ["Open payment methods","Abrir métodos de pago","Abrir formas de pagamento","Открыть способы оплаты","Otwórz metody płatności","Zahlungsmethoden öffnen","Ouvrir les moyens de paiement","Apri metodi di pagamento","Buka metode pembayaran","افتح وسائل الدفع"],
}
JA = {
"Ödeme yöntemin mi yok?":"お支払い方法がありませんか？",
"Google Play'de kayıtlı bir ödeme yöntemin yoksa kredi kartı olmadan da ödeyebilirsin:":"Google Playに支払い方法が未登録でも、クレジットカードなしで支払えます：",
"• Hat faturana ya da TL bakiyene yansıt (Google Play'de operatör ödemesi, ör. Turkcell Paycell)":"• 携帯料金と合算（Google Playのキャリア決済、対応地域のみ）",
"• Google Play hediye kodu kullan (marketlerde ve online satılır)":"• Google Playギフトコードを使う（店舗やオンラインで販売）",
"• Banka kartı ya da kredi kartı ekle":"• デビットカードまたはクレジットカードを追加",
"Ödeme yöntemlerini aç":"支払い方法を開く",
}
if __name__ == '__main__':
    assert all(len(v) == 10 for v in T.values()) and set(T) == set(JA)
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
