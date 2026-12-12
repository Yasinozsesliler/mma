// Android: oyun arka plana geçerken (reklam, satın alma, paylaşım ekranı) sistemin sakladığı ekran durumu çok büyüyünce
// "TransactionTooLargeException" ile uygulama çöküyor. Oyun kendi kaydını zaten tutuyor ve React Native bu durumu geri
// yüklemiyor; bu yüzden saklanan durum boşaltılır (MainActivity.onSaveInstanceState).
const { withMainActivity } = require('expo/config-plugins');

const MARK = '// YOL: saklanan ekran durumu boşaltılır';

module.exports = function withSmallSavedState(config) {
  return withMainActivity(config, (c) => {
    let src = c.modResults.contents;
    if (src.includes(MARK) || c.modResults.language !== 'kt') return c;
    if (!src.includes('import android.os.Bundle')) src = src.replace(/^(package [^\n]+\n)/, '$1\nimport android.os.Bundle\n');
    const method = `
  ${MARK}
  override fun onSaveInstanceState(outState: Bundle) {
    super.onSaveInstanceState(outState)
    outState.clear()
  }
`;
    // Sınıfın son kapanış parantezinden önce ekle
    const i = src.lastIndexOf('}');
    src = src.slice(0, i) + method + src.slice(i);
    c.modResults.contents = src;
    return c;
  });
};
