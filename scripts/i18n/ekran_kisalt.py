# Kısa maç ekranları: açılır bölüm başlıkları. Sıra: en, es, pt, ru, pl, de, fr, it, id, ar. Japonca ayrı.
import importlib.util, json, pathlib
spec = importlib.util.spec_from_file_location('kat', pathlib.Path(__file__).with_name('katalog.py'))
kat = importlib.util.module_from_spec(spec); spec.loader.exec_module(kat)
T = {
"EK FIRSATLAR": ["EXTRA OFFERS","OFERTAS EXTRA","OFERTAS EXTRAS","ДОП. ВОЗМОЖНОСТИ","DODATKOWE OFERTY","EXTRA-ANGEBOTE","OFFRES BONUS","OFFERTE EXTRA","PENAWARAN EKSTRA","عروض إضافية"],
"MAÇ RAPORU VE ANALİZ": ["FIGHT REPORT & ANALYSIS","INFORME Y ANÁLISIS","RELATÓRIO E ANÁLISE","ОТЧЁТ И АНАЛИЗ БОЯ","RAPORT I ANALIZA WALKI","KAMPFBERICHT & ANALYSE","RAPPORT ET ANALYSE","REPORT E ANALISI","LAPORAN & ANALISIS","تقرير النزال وتحليله"],
"🎙️ Salon atmosferi": ["🎙️ Arena atmosphere","🎙️ Ambiente del recinto","🎙️ Clima da arena","🎙️ Атмосфера зала","🎙️ Atmosfera hali","🎙️ Hallenatmosphäre","🎙️ Ambiance de la salle","🎙️ Atmosfera dell'arena","🎙️ Suasana arena","🎙️ أجواء القاعة"],
"Salon atmosferini gizle": ["Hide arena atmosphere","Ocultar ambiente","Ocultar clima","Скрыть атмосферу","Ukryj atmosferę","Atmosphäre ausblenden","Masquer l'ambiance","Nascondi atmosfera","Sembunyikan suasana","إخفاء الأجواء"],
"Detayları gizle": ["Hide details","Ocultar detalles","Ocultar detalhes","Скрыть детали","Ukryj szczegóły","Details ausblenden","Masquer les détails","Nascondi dettagli","Sembunyikan detail","إخفاء التفاصيل"],
"Detaylar: tartı, face-off, hakem, plan radarı": ["Details: weigh-in, face-off, referee, plan radar","Detalles: pesaje, careo, árbitro, radar del plan","Detalhes: pesagem, encarada, árbitro, radar do plano","Детали: взвешивание, дуэль взглядов, рефери, радар плана","Szczegóły: ważenie, face-off, sędzia, radar planu","Details: Wiegen, Face-off, Ringrichter, Plan-Radar","Détails : pesée, face-à-face, arbitre, radar du plan","Dettagli: peso, faccia a faccia, arbitro, radar del piano","Detail: timbang, face-off, wasit, radar rencana","التفاصيل: الوزن، المواجهة، الحكم، رادار الخطة"],
}
JA = {"EK FIRSATLAR":"追加特典","MAÇ RAPORU VE ANALİZ":"試合レポートと分析","🎙️ Salon atmosferi":"🎙️ 会場の雰囲気","Salon atmosferini gizle":"雰囲気を隠す","Detayları gizle":"詳細を隠す","Detaylar: tartı, face-off, hakem, plan radarı":"詳細: 計量、フェイスオフ、レフェリー、プランレーダー"}
if __name__ == '__main__':
    kat.apply(T)
    p = pathlib.Path(__file__).parents[2] / 'src/i18n/ja.ts'
    s = p.read_text()
    add = ''.join('  ' + json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) + ',\n' for k, v in JA.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    i = s.rstrip().rfind('};')
    p.write_text(s[:i] + add + s[i:])
