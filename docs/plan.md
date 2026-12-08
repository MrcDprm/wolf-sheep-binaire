# Koyun & Kurt 1.2 planı

Durum: onaylandı, 2026-12-03.

## Amaç

1.1'de oyunun kendisi tamam: 300 seviye, günün bulmacası, seri, istatistik, gerekçeli ipucu. 300 seviyeyi bitiren oyuncunun geri gelmesi için bir neden yok ve oyun dışarıya kendini anlatmıyor. 1.2 üç işi çözer:

1. **His:** Çözüm anı ve müzik. Oynamak elde iyi hissettirsin, videoda da iyi görünsün.
2. **Geri dönme nedeni:** Bitmeyen içerik, aylık rozet, koleksiyon ve büyüyen mera.
3. **Yayılma:** Metinle paylaşım ve Game Center sıralaması.

İlkeler değişmez: hesap yok, reklam yok, satın alma yok, kendi sunucumuz yok. Game Center tek dış servis ve Apple'ın kendi altyapısı.

## Kapsam ve iş sırası

Her madde ayrı branch ve ayrı PR. Sıra, küçük ve bağımsız işten büyüğe; her PR kendi başına yayınlanabilir durumda bırakır.

| # | Branch | İş | Karar kaydı | Boyut |
|---|---|---|---|---|
| 0 | `docs/v1-2-plan` | Bu plan ve karar kayıtları | hepsi | - |
| 0b | `chore/ci` | Yapıldı, PR #29: test, tip ve lint çalıştıran CI, PR şablonu, `main` için branch koruması | yok | S |
| 1 | `feat/solve-celebration` | Çözüm anı: satır satır dalga, koyun zıplar, kurt başını kaldırır, yün parçacıkları. Hareketi azalt açıksa yalnızca kısa bir parlama | yok | S |
| 2 | `feat/music` | Mera müziği döngüsü, taş koyunca yükselen notalar, Ayarlar'da Müzik ve Ses ayrı | 001 | S-M |
| 3 | `feat/share-text` | Günün bulmacası için metinle paylaşım | yok | S |
| 4 | `feat/monthly-badges` | Aylık rozetler: 10, 20 ve bütün gün; İstatistikler'de rozet rafı | 002 | S-M |
| 5 | `feat/free-play` | Serbest oyun: 6×6, 8×8, 10×10, üç zorluk, bitmeyen bulmaca | 003 | M |
| 6 | `feat/wool` | Yün hesabı: kazanılan yün kayıtlardan hesaplanır | 004 | S |
| 7 | `feat/meadow` | Mera ekranı: yünle alınan parçalar, sabit yerlerde | 004 | L |
| 8 | `feat/collection` | Koleksiyon: koyun ve kurt görünümleri, mevsim şapkası | 005 | M |
| 9 | `feat/game-center` | Game Center: günün bulmacası günlük sıralaması ve toplam yıldız sıralaması | 006 | M |
| 10 | `chore/release-1-2` | Sürüm 1.2.0, mağaza metinleri ve görselleri, takuzu ve binairo kelimeleri, derleme | yok | S |

### 1. Çözüm anı
- Tahta çözülünce sonuç penceresinden önce 1,3 saniyelik bir gösteri: satırlar yukarıdan aşağı sırayla hafifçe zıplar, her satırda koyunlar zıplar, kurtlar başını kaldırır, sonunda keçeden yün parçacıkları yükselir.
- `react-native-reanimated` zaten projede; yeni bağımlılık yok.
- Ekrana dokununca gösteri atlanır, sonuç penceresi hemen gelir.
- Hareketi azalt açıksa zıplama ve parçacık yok, tahta bir kez parlar.

### 2. Müzik ve dokunuş notaları
- Ayrıntı karar kaydı 001'de.
- Ayarlar'da Ses anahtarı ikiye ayrılır: Müzik ve Ses efektleri. Eski `soundEnabled` ayarı Ses efektleri olarak korunur; Müzik varsayılan açık, ses düzeyi düşük.
- Müzik menüde ve oyunda çalar, uygulama arka plana geçince durur. Telefonun sessiz anahtarına uyar.
- Taş koyunca kısa bir tel sesi; arka arkaya hızlı konan taşlarda notalar pentatonik dizide yükselir, 1,5 saniye ara verilince dizinin başına döner.

### 3. Metinle paylaşım
Günün bulmacası sonucunda mevcut görsel paylaşımın yanına Metin olarak paylaş düğmesi. Örnek:

```
Koyun & Kurt · 3 Aralık · Zor
⏱️ 01:23 · 💡 0 · 🔥 12 gün
🐑🐺🐑🐺🐑🐺
https://apps.apple.com/app/id6829908940
```

Bulmacanın cevabı metne girmez; altıncı satırdaki hayvan dizisi süsdür, her gün aynıdır. Metin `src/utils/shareText.ts` içinde saf fonksiyon, testli.

### 4-9
Karar kayıtlarında.

### 10. Yayın
- Mağaza açıklamasında takuzu, binairo, mantık bulmacası kelimeleri doğal cümle içinde. Tango hiçbir mağaza alanına girmez: başka bir uygulamanın adı, Apple 2.3.7 maddesiyle reddeder.
- Yeni ekran görüntüleri: mera, serbest oyun, koleksiyon, çözüm anı.
- App Privacy formu Game Center için gözden geçirilir.

## Ölçüler

- 8×8 ve 10×10 üretimi 2026-12-03'te Node'da ölçüldü. Zor için planlanan açık taş sayılarıyla, 6×6'da 11, 8×8'de 19, 10×10'da 30, her boyutta 30'ar bulmaca üretildi; hepsi en fazla 2 denemede ipucu motoruyla tahminsiz çözülebilir çıktı. 10×10'da ortanca 27 ms, en fazla 125 ms. Deneme sınırı ve sınır dolunca ne olacağı karar kaydı 003'te.
- 10×10 tahtada iPhone SE genişliğinde hücre yaklaşık 26 px olur. Dokunma alanı küçük ama kullanılabilir; 10×10 için hücreler arası boşluk 5 px'ten 3 px'e iner.

## Test ve deneme

- Saf mantık için Node testleri: yün hesabı, rozet, açılma koşulları, serbest oyun tohumu ve kayıt denetimi, paylaşım metni.
- Ekranlar Expo web önizlemesinde, port 8090.
- Game Center tek yerel değişiklik. Telefonda deneme için bir TestFlight derlemesi, yayın için bir derleme: toplam 2 iOS derlemesi. Derleme, iş bitince alınır; bir tarih beklenmez.

## Kayıt değişiklikleri

Yeni store'lar ayrı anahtarlarla eklenir, eski kayıtlara dokunulmaz:

| Store | Anahtar | İçerik |
|---|---|---|
| `useFreePlayStore` | `koyun-kurt-free-play` | Boyut ve zorluk başına çözülen sayısı, en iyi süre, yarım bulmacanın tohumu |
| `useMeadowStore` | `koyun-kurt-meadow` | Alınan mera parçalarının listesi |
| `useCollectionStore` | `koyun-kurt-collection` | Seçili koyun, seçili kurt, mevsim şapkası açık mı |
| `useSettingsStore` | mevcut | `musicEnabled` eklenir, `persistedData.ts` içindeki `SettingsData` ve `BOOLEAN_SETTINGS`'e de girer; `soundEnabled` anlamı korunur |

Her yeni store `safeJSONStorage` ve `persistedData.ts` tarzı alan alan denetimle yazılır.

Seviye numarası aralıkları, karar kaydı 003:
| Aralık | Ne |
|---|---|
| 1-300 | Sabit seviyeler; puan, unvan, yün ve toplam yıldız yalnızca bunlardan |
| 100000-199999 | Günün bulmacası, 100000 artı gün numarası |
| 200000 ve üstü | Serbest oyun, `FREE_PLAY_ID_BASE + boyut × 10000 + zorluk × 1000` |

## Build 6: TestFlight geri bildirimi

Durum: onaylandı, 2026-12-06.

1.2.0 build 5 TestFlight'ta denendi, incelemeye gönderilmedi. Yedi değişiklik istendi; hepsi build 6'da toplanır, 1.2.0 incelemeye build 6 ile gider. Sürüm numarası değişmez, yalnızca derleme numarası artar.

| # | Branch | İş | Karar kaydı | Yerel |
|---|---|---|---|---|
| 0 | `docs/v1-2-feedback` | Bu bölüm ve karar kayıtları 007-010 | hepsi | - |
| 1 | `feat/audio-engine` | `react-native-audio-api`'ye geçiş: notalar kaybolmaz, efektler ve müzik aynı motorda; `expo-audio` kalkar | 007 | evet |
| 2 | `feat/music-volume` | Dört kademeli müzik ayarı, eski ayardan geçiş | 008 | hayır |
| 3 | `feat/music-track` | İki aday parça dinletilir, seçilen üretilir; notalar alçak aralığa çekilir | 008 | hayır |
| 4 | `feat/numbered-free-play` | Numaralı serbest oyun, 10×10'un kaldırılması, kara koyun koşulu | 009 | hayır |
| 5 | `feat/leaderboards` | `free_play_level`, `total_stars`'ın kalkması, oyun içi Sıralama ekranı, GameKit `loadEntries` | 010 | evet |
| 6 | `fix/tap-response` | `onPressIn`, tahtalı ekranlarda yalnızca kenardan geri kaydırma; ölçümsüz yapıldı, aşağıya bakın | 007 | hayır |
| 7 | `chore/release-1-2-build-6` | Derleme numarası, README'ler, mağaza metinleri, 10×10'suz ekran görüntüleri, inceleme notu, `expo-dev-client`'ın kaldırılması | yok | - |

Sıra bilerek böyle: ses motoru önce gelir, çünkü müzik ayarı ve yeni parça onun ses düğümünü kullanır. Serbest oyun sıralamadan önce gelir, çünkü `free_play_level` onun seviye numarasını gönderir.

### Telefonda deneme
Ses gecikmesi ve dokunuş hızı Expo web önizlemesinde ölçülemez, telefon gerekir. Projede geliştirme derlemesi yoktu, `eas.json`'da geliştirme profili yoktu.

İlk seçilen yol geliştirme derlemesiydi, kullanıcı 2026-12-05'te seçti: `eas.json`'a `development` profili ve `expo-dev-client` eklendi, ses, dokunuş ve sıralama telefonda Metro üzerinden denenecekti.

2026-12-07'de bu yol bırakıldı. Aylık iOS derleme hakkı başka bir proje için gerekiyor; Koyun & Kurt için yalnızca bir derleme kaldı, o da build 6. Projede `expo-updates` yok, build 6'dan sonra düzeltme gönderilemez. Bu yüzden:
- Geliştirme derlemesi alınmaz. `development` profili ve `expo-dev-client` 7 numaralı PR'da kaldırılır; build 5'teki yapılandırmaya dönülür.
- 6 numaralı iş ölçüm beklemeden yapıldı, gerekçesi 007'de.
- Telefonda deneme son derlemenin kendisiyle, TestFlight'ta yapılır. Derlemeden önce bütün testler, tip ve lint denetimi, `npx expo config --type introspect` ile son yapılandırma ve iOS yerel iş akışında Release derlemesi geçmelidir.
- Build 6 Apple'ın yükleme denetiminden geçmedi, ITMS-90683: react-native-audio-api içinde kayıt kodu var ve Info.plist'te `NSMicrophoneUsageDescription` yoktu. Uygulama mikrofonu kullanmıyor ve izin istemiyor; metin kütüphanenin eklentisindeki `iosMicrophonePermission` ile eklendi, iOS yerel iş akışı artık metnin varlığını denetliyor. Yüklenen derleme numarası yeniden kullanılamadığı için son derleme build 7 oldu.
- TestFlight'ta bir sorun çıkarsa yeni derleme alınmaz; sorun 1.2.0'ı engelliyorsa sürüm incelemeye gönderilmez, engellemiyorsa sürüm notlarında belirtilmez ve bilinen sorun olarak kalır.

### App Store Connect işleri, kullanıcıda
- `total_stars` silinir, `free_play_level` oluşturulur: kalıcı, yüksek iyi, tam sayı, Türkçe ve İngilizce adlarıyla.
- İki sıralama 1.2.0 sürümüne eklenir, build 7 sürüme bağlanır.
- Mağaza metinlerinden ve inceleme notundan 10×10 ve toplam yıldız sıralaması çıkar; serbest oyun ekran görüntüsü yeniden alınır.

### Kayıt değişiklikleri
| Store | Anahtar | Değişiklik |
|---|---|---|
| `useFreePlayStore` | `koyun-kurt-free-play-v2` | Yeni biçim, karar kaydı 009; eski `koyun-kurt-free-play` açılışta silinir |
| `useSettingsStore` | mevcut | `musicEnabled` yerine `musicVolume`, eski değerden geçişle |

Seviye numarası aralığında serbest oyun artık `FREE_PLAY_ID_BASE + n`.
