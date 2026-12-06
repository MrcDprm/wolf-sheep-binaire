# 003 Serbest oyun ve büyük tahtalar

Durum: kabul edildi, 2026-12-03. Boyut ve zorluk seçimi ile 10×10, karar kaydı 009 ile değişti.

## Sorun
300 seviye bitince oynanacak tek şey günün bulmacası kalıyor. Oyuncu ve uygulamayı bitiren biz aynı durumdayız. Ayrıca bütün seviyeler 6×6; deneyimli oyuncu için çeşit yok.

## Seçenekler
1. **Yeni sabit seviyeler:** 8×8 ve 10×10 için `generate-levels.ts` ile yeni sabit seviyeler. İçerik yine biter, uygulama boyutu büyür.
2. **Telefonda üretilen bitmeyen bulmaca:** Üretici zaten telefonda günün bulmacası için çalışıyor. Ölçüm: 10×10 Zor'da bir bulmaca ortanca 33 ms, en fazla 233 ms.
3. **İkisi birlikte.**

## Seçilen yol
Seçenek 2. Menüde yeni Serbest oyun girişi.

- Boyut: 6×6, 8×8, 10×10. Zorluk: Kolay, Orta, Zor. Süre sınırı yok, süre yalnızca kaydedilir.
- Açık taş sayısı, tahtadaki hücre oranıyla: Kolay yüzde 50, Orta yüzde 38, Zor yüzde 30. 6×6 Zor 11, 8×8 Zor 19, 10×10 Zor 30.
- Her bulmaca ipucu motoruyla tahminsiz çözülebilmeli; günün bulmacasındaki `solvableByLogic` ortak dosyaya taşınır.
- **Deneme sınırı:** Üretici en fazla 50 deneme yapar. Tahminsiz çözülebilen bulmaca çıkmazsa açık taş sayısı bir artırılır ve 50 deneme daha yapılır; bu, tahminsiz bir bulmaca bulunana kadar sürer. Tahmin gerektiren bulmaca hiçbir zaman verilmez. Tam açık tahta da tahminsiz çözülür, bu yüzden döngü her zaman biter.
- **Tohum:** Bulmaca bir tohumdan üretilir, tohum kaydedilir. Tohum `Date.now() >>> 0` ile alınan 32 bitlik işaretsiz tam sayıdır; `createRng` de tohumu bu şekilde kullanır, kayıt denetimi 0 ile 4294967295 arasını kabul eder. Yarım bulmaca için tahtanın kendisi değil boyut, zorluk ve tohum saklanır; açılışta aynı bulmaca yeniden üretilir. Kayıt küçük kalır ve bozuk kayıt yeni bulmacayla sonuçlanır, çökme olmaz.
- **Seviye numarası:** `FREE_PLAY_ID_BASE + boyut × 10000 + zorluk × 1000`, `FREE_PLAY_ID_BASE = 200000`. Zorluk numarası: Kolay 1, Orta 2, Zor 3. Örnek: 10×10 Zor 303000. Her boyut ve zorluk için tek yarım bulmaca olur; mevcut `useSavedGamesStore` bu numarayla çalışmaya devam eder.
- **Günlük numara aralığı kapatılır:** Bugün `isDailyLevelId` 100000 ve üstünü günlük sayıyor; `clearOldDailyGames` günün bulmacası ekranı her açıldığında günlük sayılan eski kayıtları siliyor. Bu haliyle yarım serbest oyunlar da silinirdi. `isDailyLevelId` 100000 ile 200000 arasıyla sınırlanır, serbest oyun için `isFreePlayLevelId` eklenir; ikisi için de sınır testleri yazılır.
- **Sonuç seviye kaydına yazılmaz:** Bugün oyun motoru günlük olmayan her sonucu `recordLevelResult` ile seviye kaydına yazıyor ve `setLastLevel` ile Devam et'i o seviyeye bağlıyor. `GameLevel`'a `dailyDate`'in yanına `freePlay` bilgisi eklenir; serbest oyunda bu iki çağrı yapılmaz, sonuç `useFreePlayStore`'a yazılır. Puan, unvan ve Devam et yalnızca 1-300 seviyelerden gelir.
- Çözünce Sonraki bulmaca düğmesi; yeni tohum alınır.
- İpucu, geri al, duraklat aynen çalışır. Yıldız yok; yün kazandırır, karar kaydı 004.

## Bedel
- 10×10'da hücre küçülür; boşluk 3 px'e iner. iPhone SE genişliğinde hücre yaklaşık 26 px.
- Klasik Binairo'da üçüncü bir kural var: aynı iki satır ya da sütun olamaz. Oyunumuz iki kuralla çalışıyor, tek çözüm üreticide garanti ediliyor; üçüncü kural eklenmez, oyuncu için kurallar aynı kalır.
- Ölçüm, 2026-12-03, Node: her boyutta Zor için 30'ar bulmaca üretildi, hepsi en fazla 2 denemede tahminsiz çözülebilir çıktı. Süreler 6×6 en fazla 5 ms, 8×8 en fazla 16 ms, 10×10 ortanca 27 ms ve en fazla 125 ms. İkinci ölçüm, 2026-12-04, Node: her boyut ve zorlukta 300'er bulmaca. 10×10 Zor ortanca 33 ms, yüzde 99'u 179 ms altında, en fazla 233 ms; 10×10 Orta en fazla 60 ms, 8×8 en fazla 27 ms, 6×6 en fazla 5 ms. Hiçbirinde açık taş artırmak gerekmedi. Üretim JavaScript iş parçacığında çalışır, en kötü durumda yavaş telefonda ekran bir an donabilir; bu kabul edilir. Telefon birkaç kat yavaş olabileceği için üretim ekran açıldıktan sonraki karede yapılır, bu sırada kısa bir yükleniyor görünümü gösterilir.

## İsimler
- Ekran: `app/(game)/free-play/index.tsx` seçim, `app/(game)/free-play/[key].tsx` oyun. Serbest oyunun iki ekranı aynı klasörde durur; adres yine `/free-play`.
- Motor: `src/engine/freePlay.ts`: `createFreePlayLevel(size, difficulty, seed)`, `freePlayLevelId`, `isFreePlayLevelId`, `FREE_PLAY_ID_BASE`, `FREE_PLAY_DIFFICULTY_NUMBER`.
- `GameLevel` alanı: `freePlay?: { size: BoardSize; difficulty: FreePlayDifficulty; seed: number }`.
- Tür: `BoardSize = 6 | 8 | 10`, `FreePlayDifficulty = 'easy' | 'medium' | 'hard'`.
- Store: `useFreePlayStore`, anahtar `koyun-kurt-free-play`: çözülen sayısı ve en iyi süre `${size}-${difficulty}` anahtarıyla, yarım bulmacanın tohumu.
