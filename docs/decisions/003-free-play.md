# 003 Serbest oyun ve büyük tahtalar

Durum: kabul edildi, 2026-12-03

## Sorun
300 seviye bitince oynanacak tek şey günün bulmacası kalıyor. Oyuncu ve uygulamayı bitiren biz aynı durumdayız. Ayrıca bütün seviyeler 6×6; deneyimli oyuncu için çeşit yok.

## Seçenekler
1. **Yeni sabit seviyeler:** 8×8 ve 10×10 için `generate-levels.ts` ile yeni sabit seviyeler. İçerik yine biter, uygulama boyutu büyür.
2. **Telefonda üretilen bitmeyen bulmaca:** Üretici zaten telefonda günün bulmacası için çalışıyor. Ölçüm: 10×10'da bir bulmaca en fazla 26 ms.
3. **İkisi birlikte.**

## Seçilen yol
Seçenek 2. Menüde yeni Serbest oyun girişi.

- Boyut: 6×6, 8×8, 10×10. Zorluk: Kolay, Orta, Zor. Süre sınırı yok, süre yalnızca kaydedilir.
- Açık taş sayısı, tahtadaki hücre oranıyla: Kolay yüzde 50, Orta yüzde 38, Zor yüzde 30. 6×6 Zor 11, 8×8 Zor 19, 10×10 Zor 30. Zor oranı uygulamadan önce ölçülür; ölçümde 10×10 için 30'a inilemezse en düşük güvenli sayı alınır.
- Her bulmaca ipucu motoruyla tahminsiz çözülebilmeli; günün bulmacasındaki `solvableByLogic` ortak dosyaya taşınır.
- **Tohum:** Bulmaca bir tohumdan üretilir, tohum kaydedilir. Yarım bulmaca için tahtanın kendisi değil boyut, zorluk ve tohum saklanır; açılışta aynı bulmaca yeniden üretilir. Kayıt küçük kalır ve bozuk kayıt yeni bulmacayla sonuçlanır, çökme olmaz.
- **Seviye numarası:** `200000 + boyut × 10000 + zorluk × 1000`. Her boyut ve zorluk için tek yarım bulmaca olur; mevcut `useSavedGamesStore` bu numarayla çalışmaya devam eder.
- Çözünce Sonraki bulmaca düğmesi; yeni tohum `Date.now()` ile.
- İpucu, geri al, duraklat aynen çalışır. Yıldız yok; yün kazandırır, karar kaydı 004.

## Bedel
- 10×10'da hücre küçülür; boşluk 3 px'e iner. iPhone SE genişliğinde hücre yaklaşık 26 px.
- Klasik Binairo'da üçüncü bir kural var: aynı iki satır ya da sütun olamaz. Oyunumuz iki kuralla çalışıyor, tek çözüm üreticide garanti ediliyor; üçüncü kural eklenmez, oyuncu için kurallar aynı kalır.
- Ölçüm Node'da yapıldı; telefonda ilk açılışta yavaşlık görülürse üretim bir sonraki kareye ertelenir ve kısa bir yükleniyor görünümü konur.

## İsimler
- Ekran: `app/(game)/free-play.tsx` seçim, `app/(game)/free-play/[key].tsx` oyun.
- Motor: `src/engine/freePlay.ts`: `createFreePlayLevel(size, difficulty, seed)`, `freePlayLevelId`.
- Tür: `BoardSize = 6 | 8 | 10`, `FreePlayDifficulty = 'easy' | 'medium' | 'hard'`.
- Store: `useFreePlayStore`, anahtar `koyun-kurt-free-play`: çözülen sayısı ve en iyi süre `${size}-${difficulty}` anahtarıyla, yarım bulmacanın tohumu.
