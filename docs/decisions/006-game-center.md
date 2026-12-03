# 006 Game Center sıralaması

Durum: kabul edildi, 2026-12-03

## Sorun
LinkedIn Tango'yu yayan şeylerden biri, aynı bulmacayı çözen tanıdıklarla süre karşılaştırması. Günün bulmacası zaten herkes için aynı; eksik olan sıralama. Kendi sunucumuz yok ve olmayacak.

## Seçenekler
**Altyapı:**
1. Kendi sunucumuz: Oracle VM, hesap, veritabanı. İnternetsiz ve hesapsız ilkesini bozar, kişisel veri sorumluluğu getirir.
2. **Game Center:** Apple'ın ücretsiz servisi, oyuncu zaten Apple hesabıyla girmiş durumda. Arkadaş sıralaması hazır geliyor.

**Kütüphane:**
1. `expo-game-center`: Hazır paket, kimlik doğrulama, sıralama, Expo Go için sahte uygulama. Depoya son yazma 2025 ortası; Expo 57 ile uyumu belirsiz.
2. `react-native-expo-game-kit`: 1.0.0, az indirilmiş.
3. **Kendi yerel modülümüz:** `create-expo-module --local` ile `modules/game-center`, Swift ile yaklaşık 80 satır GameKit kodu. Yalnızca gereken üç iş: giriş, skor gönderme, sıralama ekranını açma.

## Seçilen yol
Game Center ve kendi yerel modülümüz. Bakımı belirsiz bir pakete bağlı kalmayız, kod küçük ve satır satır anlatılabilir.

Sıralamalar, App Store Connect'te oluşturulur:
| Kimlik | Tür | Skor |
|---|---|---|
| `daily_time` | Günlük yenilenen | Günün bulmacası süresi saniye, düşük iyi; ipucu kullanılan çözüm gönderilmez |
| `total_stars` | Kalıcı | Seviyelerdeki toplam yıldız, yüksek iyi |

Akış:
- Game Center girişi uygulama açılınca değil, oyuncu ilk kez Sıralama düğmesine basınca istenir. Girmeyen oyuncu için hiçbir şey değişmez.
- Günün bulmacası ipucusuz çözülünce ve oyuncu Game Center'a girmişse süre gönderilir. Gönderim başarısız olursa sessizce geçilir; oyun internete bağlı değildir.
- Android ve web'de modül hiçbir şey yapmaz, Sıralama düğmesi görünmez.

## Bedel
- **Yerel değişiklik:** Game Center yetkisi uygulamaya girer, yeni EAS iOS derlemesi gerekir. Mac olmadığı için Swift hataları ancak EAS derlemesinde görülür; derlemeden önce `npx expo config --type introspect` ile yetkiler kontrol edilir, 1.1'deki push yetkisi dersi.
- **Gizlilik:** Mağazadaki veri toplanmıyor beyanı yayından önce yeniden değerlendirilir. Skorlar Apple'ın servisine gider, bizim sunucumuza değil.
- **Hile:** Skor telefondan gönderilir; saat oynatılarak ya da değiştirilmiş uygulamayla sahte süre gönderilebilir. Küçük bir oyunda kabul edilen risk; 10 saniyenin altındaki günlük süreler gönderilmez.
- Sıralama kimlikleri yayından sonra değiştirilemez.

## İsimler
- Modül: `modules/game-center`, JavaScript tarafı `src/services/gameCenter.ts`: `signIn`, `submitScore`, `showLeaderboard`.
- Yapılandırma eklentisi yetki için: `com.apple.developer.game-center`.
- Çeviri: `leaderboard.open` Sıralama.
