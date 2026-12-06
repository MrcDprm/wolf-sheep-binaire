# 006 Game Center sıralaması

Durum: kabul edildi, 2026-12-03. `total_stars` ve sıralamanın gösterimi, karar kaydı 010 ile değişti.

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
| `total_stars` | Kalıcı | Yalnızca 1-300 numaralı seviyelerdeki toplam yıldız, yüksek iyi; serbest oyun sayılmaz |

**Günlük sıralama ve saat dilimi:** Günün bulmacası telefonun yerel tarihiyle değişiyor, Game Center'ın günlük sıralaması ise dünyanın her yerinde aynı anda yenileniyor. Önlem almadan, farklı saat dilimindeki iki oyuncu bazı saatlerde farklı bulmacaların süresiyle aynı sıralamaya girerdi.
- Sıralamanın dönemi Türkiye saatiyle gece yarısı başlar, yani UTC 21:00, ve 1 gün sürer. Hedef kitle Türkiye ve Avrupa; Türkiye'deki oyuncu için dönem ile bulmaca hep aynı gündür.
- Süre yalnızca bulmacanın gün anahtarı, dönemin Türkiye saatine göre günüyle aynıysa gönderilir. Uygulama dönemin başlangıcını GameKit'ten okur, kendi saatine güvenmez.
- Skorun `context` alanına bulmacanın gün numarası yazılır; sıralamada yanlış güne ait bir skor görülürse ayırt edilebilir.
- Bedel: Türkiye saati yaz kış UTC+3 olduğu için dönem hep UTC 21:00'de başlar. Orta Avrupa'daki oyuncu yerel gece yarısından önceki son bir ya da iki saatte, İngiltere'deki oyuncu son iki ya da üç saatte çözdüğü süreyi gönderemez; Türkiye'den daha uzak saat dilimlerinde bu süre uzar. Oyun içinde hiçbir şey değişmez, o çözüm yalnızca sıralamaya girmez.

Akış:
- Game Center girişi uygulama açılınca değil, oyuncu ilk kez Sıralama düğmesine basınca istenir. Girmeyen oyuncu için hiçbir şey değişmez.
- GameKit girişi her açılışta yeniden ister; giriş yapılmadan skor gönderilemez. Sıralama'dan bir kez giren oyuncu için ayarlara `gameCenterSignedIn` yazılır. Sonraki açılışlarda bu oyuncu ekran açılmadan yeniden girer: GameKit giriş ekranı isterse ekran açılmaz, giriş yapılmamış sayılır. Böylece çözdüğü süreler Sıralama'yı açmasa da gider.
- Her girişten sonra kayıtlı toplam yıldız ve bugünün günlük süresi bir kez gönderilir: Sıralama'dan önce çözülen günün bulmacası da sıralamaya girer. Game Center her dönemde oyuncunun yalnızca en iyi skorunu tutar, aynı skorun yeniden gönderilmesi bir şey değiştirmez.
- Sıralama düğmesinde gönderim en fazla 3 saniye beklenir, sonra sıralama açılır ve gönderim arkada sürer: oyuncunun kendi skoru çoğunlukla görünür, yavaş ağda düğme ölü görünmez.
- Akış sürerken gelen basış yok sayılır. Kilit bütün Sıralama düğmeleri için ortaktır, Game Center ekranı iki kez açılmaz.
- GameKit'in giriş ekranı o an gösterilemezse, örneğin başka bir ekran açılıp kapanırken, giriş başarısız sayılır ve ekran saklanır; oyuncu düğmeye yeniden basınca o ekran gösterilir.
- Seviye bitince toplam yıldız gönderilir.
- Günün bulmacası ipucusuz çözülünce, oyuncu Game Center'a girmişse ve yukarıdaki gün denetimi geçerse süre gönderilir. Gönderim başarısız olursa sessizce geçilir; oyun internete bağlı değildir.
- Android ve web'de modül hiçbir şey yapmaz, Sıralama düğmesi görünmez.

## Bedel
- **Yerel değişiklik:** Game Center yetkisi uygulamaya girer, yeni EAS iOS derlemesi gerekir. Mac yok; Swift kodu her PR'da GitHub Actions'ın macOS makinesinde derlenir, iş akışı `.github/workflows/ios-native.yml`; depo public olduğu için ücretsiz. Derlemeden önce `npx expo config --type introspect` ile yetkiler kontrol edilir, 1.1'deki push yetkisi dersi.
- **Gizlilik:** Mağazadaki veri toplanmıyor beyanı yayından önce yeniden değerlendirilir. Skorlar Apple'ın servisine gider, bizim sunucumuza değil.
- **Hile:** Skor telefondan gönderilir; değiştirilmiş uygulamayla sahte süre gönderilebilir. Telefonun saati ileri alınarak sonraki günün bulmacası önceden çözülse de süresi gönderilmez, çünkü dönem GameKit'ten okunur. Küçük bir oyunda kalan risk kabul edilir; 10 saniyenin altındaki günlük süreler gönderilmez.
- Sıralama kimlikleri yayından sonra değiştirilemez.

## İsimler
- Modül: `modules/game-center`. `GameCenterKit.swift` GameKit kodu, `GameCenterModule.swift` Expo bağlantısı.
- JavaScript tarafı `src/services/gameCenter.ts`, yerel modülü `src/services/gameCenterClient.ts` içindeki istemciye bağlar. İstemci sahte modülle test edilir: `signIn`, `showLeaderboard`, `currentDailyPeriod`, `submitDailyTime`, `submitTotalStars`. Tek bir `submitScore` yerine iki ayrı gönderim: kuralları farklı, günlük sürenin gün denetimi istemcinin içinde kalır.
- Gün denetimi saf fonksiyon, testli: `src/utils/leaderboardDay.ts`: `canSubmitDaily(puzzleDayKey, periodStart)`, `dailyScore`, `dailyContext`.
- Yetki `app.json` içinde `ios.entitlements` ile: `com.apple.developer.game-center`. Tek bir anahtar için ayrı yapılandırma eklentisi gerekmez.
- Sıralama ekranı iOS 26'da `GKAccessPoint.trigger(leaderboardID:)` ile, öncesinde `GKGameCenterViewController` ile açılır. Eski ekran iOS 26'da kullanımdan kalktı ve bazı cihazlarda boş, kapatılması zor bir ekran açtığı bildirildi.
- Ayar: `gameCenterSignedIn`, mantıksal, varsayılan false; `persistedData.ts` içindeki `SettingsData` ve `BOOLEAN_SETTINGS`'e girer.
- Girişten sonra gönderilecekler saf fonksiyon, testli: `storedScores(completedLevels, dailyResults, today)`.
- Akışlar `src/services/leaderboardFlow.ts` içinde, bağımlılıklar dışarıdan verilir ve sahteleriyle test edilir: `createLeaderboardOpener` Sıralama düğmesi, `signInOnLaunch` açılıştaki sessiz giriş; bekleme süresi `SUBMIT_WAIT_MS`.
- Hook'lar yalnızca bağlantı yapar: `useLeaderboard` Sıralama düğmesi için tek, ortak açıcıyı verir; `useGameCenterSignIn` kök layout'ta kayıtlar yüklenince `signInOnLaunch`'ı çağırır.
- Çeviri: `leaderboard.open` Sıralama.
