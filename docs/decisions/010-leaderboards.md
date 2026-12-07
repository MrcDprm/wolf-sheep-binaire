# 010 Sıralamalar: ikinci ölçü ve oyun içi sıralama ekranı

Durum: kabul edildi, 2026-12-06. Karar kaydı 006'daki `total_stars` sıralamasının ve yalnızca Game Center ekranına dayanan gösterimin yerine geçer; giriş, gönderim ve günlük dönem kuralları 006'da kalır.

## Sorun
- `total_stars` anlamsız: 300 seviyenin en fazla 3 yıldızı var, herkes sonunda 900'e ulaşır ve sıralama eşitlerle dolar. Ölçünün bir tavanı olmamalı.
- Sıralama yalnızca Game Center'ın kendi ekranında görünüyor. Oyuncu kendi sırasını ve diğer oyuncuları oyunun içinde görmek istiyor.

`total_stars` App Store Connect'te oluşturuldu ama henüz yayında değil; silinebilir. Yayına çıkan sıralamanın kimliği değiştirilemez, bu yüzden karar şimdi verilmeli.

## Seçenekler
**İkinci ölçü:**
1. **En yüksek serbest oyun seviyesi, `free_play_level`:** 009'daki numaralı seviyelerle doğrudan bağlı. Sınırı yok, herkes aynı seviyeleri oynadığı için adil, oyuncuya anlaşılır.
2. Toplam kazanılan yün: Sınırı yok ama yün birkaç kaynaktan geliyor, oyuncu sıralamadaki sayının neyi ölçtüğünü anlamaz.
3. En uzun seri: Anlamlı ama takvimle sınırlı; yeni oyuncu hiçbir zaman yakalayamaz.

**Oyun içi ekran:**
1. Yalnızca Game Center ekranı, bugünkü gibi.
2. **Kendi ekranımız:** GameKit'ten sıralama satırları okunur, oyunun kendi görünümüyle gösterilir. Yerel modüle bir fonksiyon eklenir.

## Seçilen yol
İkinci ölçü seçenek 1, `free_play_level`; ekran seçenek 2.

**Sıralamalar:**
| Kimlik | Tür | Skor |
|---|---|---|
| `daily_time` | Günlük yenilenen, değişmez | Günün bulmacası süresi, 006'daki kurallarla |
| `free_play_level` | Kalıcı, yüksek iyi | Geçilen en yüksek serbest oyun seviyesi |

- `total_stars` App Store Connect'te silinir, uygulamadan ve kaynak koddan kalkar.
- Seviye geçilince yeni en yüksek seviye gönderilir; girişten sonra kayıtlı en yüksek seviye bir kez gönderilir, 006'daki toplu gönderim gibi.
- İpucu kullanılan seviye de sayılır; sıralama ilerlemeyi ölçüyor, hızı değil.

**Oyun içi Sıralama ekranı:**
- Yeni ekran `app/(game)/leaderboard.tsx`. Üstte iki sekme: Günün bulmacası ve Serbest oyun.
- Her sekmede bütün oyuncular arasından ilk 25 satır: sıra, Game Center takma adı, skor. Oyuncunun kendi satırı listede değilse altta ayrıca, kendi sırasıyla görünür. Toplam oyuncu sayısı başlıkta yazar.
- Skorlar oyunun kendi biçimiyle yazılır: süre 01:23, seviye Seviye 412. Game Center'ın biçimlendirmesine güvenilmez, iki dilde aynı görünsün.
- Takma adlar düz metin olarak gösterilir; dışarıdan gelen veri, başka hiçbir yerde kullanılmaz. Oyuncu fotoğrafları yüklenmez; her satırda takma adın ilk harfi.
- Ekranın altında Game Center'da aç düğmesi kalır: arkadaş sıralaması ve geçmiş dönemler orada.
- Durumlar: yükleniyor; Game Center'a girilmemiş, Game Center'a gir düğmesiyle, 006'daki akış; internet yok ya da GameKit hata verdi, Sıralama şu an yüklenemedi ve Tekrar dene; sıralamada henüz kimse yok.
- Menüdeki ve günün bulmacası sonucundaki Sıralama düğmeleri artık bu ekranı açar.
- Android ve web'de ekran ve düğmeler yine görünmez.

**Yerel modül:**
- `GameCenterKit.swift`'e `loadEntries(leaderboardID, count)` eklenir: `GKLeaderboard.loadLeaderboards(IDs:)`, ardından `loadEntries(for: .global, timeScope: .allTime, range: 1...count)`. Günlük sıralamada bu çağrı içinde bulunulan dönemin satırlarını verir.
- Dönen veri: satırlar ve oyuncunun kendi satırı, her biri `rank`, `displayName`, `score`, `isLocalPlayer`; toplam oyuncu sayısı.
- JavaScript tarafında istemciye `loadEntries` eklenir, sahte modülle test edilir; dönen her alan tür ve aralık bakımından denetlenir, bozuk satır atılır.

## Bedel
- **Yerel değişiklik:** yeni derleme gerekir. 007 de yerel değişiklik olduğu için ikisi aynı derlemeye girer. Swift kodu `ios-native.yml` ile her PR'da derlenir.
- İlk 25 satır için GameKit'e her ekran açılışında istek gider; ekran açıkken yeniden yüklenmez, sekme değişince bir kez yüklenir.
- Sahte skor riski 006'daki gibi kabul edilir. Serbest oyun seviyesi telefondan gönderildiği için değiştirilmiş uygulamayla şişirilebilir; küçük bir oyunda kabul edilir.
- App Store Connect işleri kullanıcıda: `total_stars` silinir, `free_play_level` oluşturulur, iki sıralama 1.2.0 sürümüne eklenir.
- Gizlilik beyanı değişmez: veri yine Apple'ın servisine gidiyor, uygulama başka oyuncuların takma adlarını yalnızca gösteriyor.

## İsimler
- Sıralama kimliği: `free_play_level`. Sabit `LEADERBOARD_IDS` içinde.
- İstemci: `submitTotalStars` yerine `submitFreePlayLevel`; yeni `loadEntries`.
- Saf fonksiyonlar, testli: `parseLeaderboardPage`, `formatLeaderboardScore`.
- Ekran: `app/(game)/leaderboard.tsx`; hook `useLeaderboardEntries`.
- Çeviri: `leaderboard.title`, `.tabDaily`, `.tabFreePlay`, `.you`, `.signIn`, `.loadFailed`, `.retry`, `.empty`, `.openGameCenter`, `.players`.

## Uygulamada, 2026-12-07
- Sıralama ekranına giden yerler: İstatistikler'deki günün bulmacası kartı, bugün çözüldüyse; günün bulmacası sonuç penceresi; serbest oyun sonuç penceresi. Son ikisi kendi sekmesini açar. İstatistikler'deki yıldız sıralaması düğmesi kalktı, yıldız sıralaması yok.
- Ekran açılınca Game Center'a girilmemişse giriş ekranı kendiliğinden açılmaz, Game Center'a gir düğmesi beklenir. Girişten sonra kayıtlı skorlar en fazla 3 saniye beklenerek gönderilir, sonra satırlar yüklenir. Game Center'da aç düğmesi de aynı girişi kullanır; iki düğmenin kilidi ortak.
- Çeviriye dört anahtar eklendi: `leaderboard.loading`, `.signInHint`, `.freePlay` ekran okuyucu adı için, `.player` tek oyuncu için. `leaderboard.stars` kalktı.
- Takma addan denetim karakterleri, yön işaretleri ve sıfır genişlikli karakterler silinir; 32 karakterden uzun ad kısaltılır. Eşit skorlu oyuncular aynı sırayı paylaşabilir, satır atılmaz.
- Girişten sonraki toplu gönderim ve açılıştaki sessiz giriş artık serbest oyun kaydının yüklenmesini bekler; yıldız kaydını beklemez.
- Oyuncu sayısı başlıkta değil listenin hemen üstünde yazar: başlık ekran adı olarak kalır, sayı hangi sekmenin listesine ait olduğu belli olsun diye listenin yanında.
- Girişten sonra iki sekme de yeniden yüklenir. Giriş Game Center'da aç düğmesiyle ya da açılıştaki sessiz girişle ekran açıkken olursa, girilmemiş görünen sekme bunu kısa aralıklarla yoklayıp kendiliğinden yüklenir.
- Satırlar istenmeden önce süren skor gönderimi en fazla 3 saniye beklenir: sonuç penceresinden gelen oyuncu yeni skorunu listede görür.
- Takma ad GameKit'in `alias` alanından okunur. `displayName` oyuncunun kendisi için Me, arkadaşları için gerçek adlarını verebilir.
- 999.999. seviye geçilince sıradaki seviye ilerlemediği için gönderilen skor bir eksik kalır. Bu sınıra ulaşılamaz, ayrıca bir kayıt tutulmadı.
